import { defineConfig, devices } from '@playwright/test';
import { API_PORT, BACKEND_DIR, E2E_DATABASE_URL, FRONTEND_DIR, JWT_SECRET, WEB_PORT } from './env.js';

// Di Windows memakai Microsoft Edge yang sudah terpasang (tanpa unduh browser).
// Di sistem lain memakai Chromium bawaan Playwright (npx playwright install chromium).
const channel = process.env.E2E_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : undefined);

/**
 * Test end-to-end: Playwright menyalakan backend + frontend versi test,
 * lalu membuka browser sungguhan dan memakai aplikasi seperti manusia.
 */
export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  fullyParallel: false, // satu database dipakai bersama, jadi test berjalan berurutan
  workers: 1,
  retries: 0,
  timeout: 60_000, // laptop + dev server bisa lambat saat pertama kali membuka halaman
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/, use: { channel } },
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel }, dependencies: ['setup'] },
  ],
  webServer: [
    {
      name: 'backend',
      command: 'npx nest build && node dist/main.js',
      cwd: BACKEND_DIR,
      url: `http://localhost:${API_PORT}/api/health`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: E2E_DATABASE_URL,
        JWT_SECRET,
        PORT: String(API_PORT),
        FRONTEND_URL: `http://localhost:${WEB_PORT}`,
        DEMO_MODE: 'false',
      },
    },
    {
      name: 'frontend',
      // --bypass-lock: boleh jalan berdampingan dengan "npm run dev" yang sedang aktif.
      command: `npx vite --port ${WEB_PORT} --strictPort --bypass-lock`,
      cwd: FRONTEND_DIR,
      url: `http://localhost:${WEB_PORT}`,
      timeout: 120_000,
      reuseExistingServer: false,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
    },
  ],
});
