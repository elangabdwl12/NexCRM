import { expect, test } from '@playwright/test';
import { AUTH, expectToast, openMenu, unique } from './helpers.js';

test.use({ storageState: AUTH.admin });

test('Admin bisa menambah, mencari, mengubah, dan menghapus lead', async ({ page }) => {
  const name = unique('Lead E2E');
  await page.goto('/');
  await openMenu(page, 'Leads');
  await expect(page.getByRole('heading', { name: 'Leads' })).toBeVisible();

  // Tambah
  await page.getByRole('button', { name: 'Tambah lead' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Nama kontak *').fill(name);
  await form.getByLabel('Perusahaan').fill('PT Uji Otomatis');
  await form.getByLabel('Email').fill('bukan-email');
  await form.getByRole('button', { name: 'Simpan' }).click();
  await expect(form.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true'); // validasi input jalan
  await form.getByLabel('Email').fill('uji@otomatis.co.id');
  await form.getByLabel('Perkiraan nilai (Rp)').fill('25000000');
  await form.getByRole('button', { name: 'Simpan' }).click();
  await expectToast(page, 'Lead ditambahkan');
  await expect(form).toBeHidden();

  // Cari
  await page.getByPlaceholder('Cari nama, perusahaan, email').fill(name);
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  await expect(row).toContainText('PT Uji Otomatis');

  // Ubah
  await row.getByRole('button', { name: `Ubah ${name}` }).click();
  await form.getByLabel('Perusahaan').fill('PT Uji Diperbarui');
  await form.getByRole('button', { name: 'Simpan' }).click();
  await expectToast(page, 'Lead diperbarui');
  await expect(row).toContainText('PT Uji Diperbarui');

  // Hapus (dengan konfirmasi)
  await row.getByRole('button', { name: `Hapus ${name}` }).click();
  await page.getByRole('alertdialog').or(page.getByRole('dialog')).getByRole('button', { name: 'Hapus' }).click();
  await expectToast(page, 'Lead dihapus');
  await expect(page.getByText('Belum ada lead')).toBeVisible();
});
