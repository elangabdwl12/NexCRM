import { expect, test } from '@playwright/test';
import { AUTH, expectToast, openMenu, unique } from './helpers.js';

test.use({ storageState: AUTH.admin });

test('lead yang dipindah ke "Deal" otomatis menjadi pelanggan', async ({ page }) => {
  const name = unique('Pipeline E2E');
  const company = unique('PT Pipeline');
  await page.goto('/');
  await openMenu(page, 'Pipeline');

  // Tambah lead langsung dari kolom "Baru"
  await page.getByRole('button', { name: 'Tambah lead di Baru' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Nama kontak *').fill(name);
  await form.getByLabel('Perusahaan').fill(company);
  await form.getByRole('button', { name: 'Simpan' }).click();
  await expectToast(page, 'Lead ditambahkan');

  const baru = page.getByRole('region', { name: 'Kolom Baru' }).or(page.getByLabel('Kolom Baru'));
  await expect(baru.getByText(company)).toBeVisible();

  // Pindahkan ke Deal lewat menu kartu (alternatif keyboard untuk drag & drop)
  await page.getByRole('button', { name: `Pindahkan ${name}` }).click();
  await page.getByRole('menuitem', { name: 'Deal' }).click();
  await expectToast(page, `${name} deal! Otomatis ditambahkan ke pelanggan.`);
  await expect(page.getByLabel('Kolom Deal').getByText(company)).toBeVisible();

  // Muncul di daftar pelanggan
  await openMenu(page, 'Pelanggan');
  await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible();
});
