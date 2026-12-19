import { expect, test } from '@playwright/test';
import { AUTH } from './helpers.js';

const nav = (page: import('@playwright/test').Page) => page.getByRole('complementary', { name: 'Navigasi utama' });

test.describe('Hak akses per role', () => {
  test.describe('Sales', () => {
    test.use({ storageState: AUTH.sales });

    test('tidak melihat menu Pengguna dan tidak bisa membukanya lewat URL', async ({ page }) => {
      await page.goto('/');
      await expect(nav(page).getByRole('link', { name: 'Leads' })).toBeVisible();
      await expect(nav(page).getByRole('link', { name: 'Pengguna' })).toHaveCount(0);

      await page.goto('/users');
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('heading', { name: 'Dashboard Penjualan' })).toBeVisible();
    });

    test('API menolak Sales membuka daftar pengguna (403)', async ({ page }) => {
      await page.goto('/');
      const res = await page.request.get('/api/users');
      expect(res.status()).toBe(403);
    });
  });

  test.describe('Manajer', () => {
    test.use({ storageState: AUTH.manajer });

    test('bisa membuka halaman Pengguna', async ({ page }) => {
      await page.goto('/');
      await nav(page).getByRole('link', { name: 'Pengguna' }).click();
      await expect(page.getByRole('heading', { name: 'Pengguna' })).toBeVisible();
      await expect(page.getByRole('row').filter({ hasText: 'andi@nexcrm.id' })).toBeVisible();
    });
  });
});
