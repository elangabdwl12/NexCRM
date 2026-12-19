import { expect, test } from '@playwright/test';
import { AUTH, expectToast, openMenu } from './helpers.js';

test.use({ storageState: AUTH.manajer });

test('Manajer melihat laporan penjualan dan mengunduh CSV', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard Penjualan' })).toBeVisible();

  await openMenu(page, 'Laporan');
  await expect(page.getByRole('heading', { name: 'Laporan Penjualan' })).toBeVisible();
  await expect(page.getByText('Pendapatan', { exact: true }).first()).toBeVisible(); // kartu KPI terisi
  await expect(page.getByLabel('Sales')).toContainText('Andi Pratama'); // filter per sales tersedia

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Ekspor CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  await expectToast(page, 'Laporan diunduh');
});
