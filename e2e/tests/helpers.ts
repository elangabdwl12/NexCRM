import { expect, type Page } from '@playwright/test';

/** File sesi login per role, dibuat oleh auth.setup.ts lalu dipakai ulang oleh test lain. */
export const AUTH = {
  admin: '.auth/admin.json',
  manajer: '.auth/manajer.json',
  sales: '.auth/sales.json',
} as const;

/** Nama unik per run, supaya data test mudah dikenali dan tidak bentrok. */
export const unique = (label: string) => `${label} ${Date.now().toString(36)}`;

/** Menunggu notifikasi (toast) berisi teks tertentu. */
export async function expectToast(page: Page, text: string | RegExp) {
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();
}

/** Navigasi lewat sidebar, seperti yang dilakukan pengguna. */
export async function openMenu(page: Page, label: string) {
  await page.getByRole('complementary', { name: 'Navigasi utama' }).getByRole('link', { name: label, exact: true }).click();
}
