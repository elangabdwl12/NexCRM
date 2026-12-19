import { expect, test } from '@playwright/test';
import { AUTH } from './helpers.js';

test.describe('Autentikasi', () => {
  test('password salah menampilkan pesan error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('admin@nexcrm.id');
    await page.getByLabel('Password').fill('passwordsalah1');
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page.getByRole('alert')).toHaveText('Email atau password salah');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('halaman yang butuh login mengarahkan ke /login', async ({ page }) => {
    await page.goto('/leads');
    await expect(page).toHaveURL(/\/login$/);
  });

  test.describe('dengan sesi Admin', () => {
    test.use({ storageState: AUTH.admin });

    test('keluar (logout) menghapus sesi', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('banner').getByRole('button', { name: 'Menu profil' }).click();
      await page.getByRole('menuitem', { name: 'Keluar' }).click();

      await expect(page).toHaveURL(/\/login$/);
      await page.goto('/customers');
      await expect(page).toHaveURL(/\/login$/);
    });
  });
});
