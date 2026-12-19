import { expect, test as setup } from '@playwright/test';
import { AUTH } from './helpers.js';

/**
 * Login sekali per role lewat halaman login, lalu simpan cookie sesinya.
 * Test lain memakai sesi ini, jadi tidak perlu login berulang kali
 * (login dibatasi 5 kali per menit oleh rate limiter).
 */
const accounts = [
  { role: 'Admin', button: 'Admin', name: 'Admin NexCRM', file: AUTH.admin },
  { role: 'Manajer', button: 'Manajer', name: 'Rahmat Hidayat', file: AUTH.manajer },
  { role: 'Sales', button: 'Sales', name: 'Andi Pratama', file: AUTH.sales },
];

for (const acc of accounts) {
  setup(`login sebagai ${acc.role}`, async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: acc.button, exact: true }).click();
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page.getByRole('heading', { name: 'Dashboard Penjualan' })).toBeVisible();
    await expect(page.getByRole('banner').getByText(acc.name)).toBeVisible();
    await page.context().storageState({ path: acc.file });
  });
}
