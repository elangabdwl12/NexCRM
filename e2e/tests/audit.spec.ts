import { expect, test } from '@playwright/test';
import { AUTH, expectToast, openMenu, unique } from './helpers.js';

test.describe('Audit log (Riwayat)', () => {
  test.use({ storageState: AUTH.admin });

  test('perubahan lead tercatat otomatis di detail lead dan halaman Riwayat', async ({ page }) => {
    const name = unique('Lead Audit');
    await page.goto('/');
    await openMenu(page, 'Leads');

    // Buat lead lalu ubah perusahaannya.
    await page.getByRole('button', { name: 'Tambah lead' }).click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Nama kontak *').fill(name);
    await form.getByLabel('Perusahaan').fill('PT Sebelum');
    await form.getByRole('button', { name: 'Simpan' }).click();
    await expectToast(page, 'Lead ditambahkan');

    await page.getByPlaceholder('Cari nama, perusahaan, email').fill(name);
    const row = page.getByRole('row').filter({ hasText: name });
    await row.getByRole('button', { name: `Ubah ${name}` }).click();
    await form.getByLabel('Perusahaan').fill('PT Sesudah');
    await form.getByRole('button', { name: 'Simpan' }).click();
    await expectToast(page, 'Lead diperbarui');

    // Panel riwayat di halaman detail lead.
    await row.getByRole('link', { name }).click();
    const history = page.getByRole('region', { name: 'Riwayat perubahan' });
    await expect(history.getByText('mengubah lead')).toBeVisible();
    await expect(history.getByText('PT Sesudah')).toBeVisible();
    await expect(history.getByText('membuat lead')).toBeVisible();

    // Halaman Riwayat (Admin/Manajer).
    await openMenu(page, 'Riwayat');
    await expect(page.getByRole('heading', { name: 'Riwayat', exact: true })).toBeVisible();
    await page.getByPlaceholder('Cari nama data, invoice, email').fill(name);
    const list = page.getByRole('list', { name: 'Daftar riwayat' });
    await expect(list.getByText('mengubah lead')).toBeVisible();
    await expect(list.getByRole('link', { name }).first()).toBeVisible();
  });
});

test.describe('Audit log untuk Sales', () => {
  test.use({ storageState: AUTH.sales });

  test('Sales tidak melihat menu Riwayat dan dilarang membuka API-nya', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('complementary', { name: 'Navigasi utama' }).getByRole('link', { name: 'Riwayat' })).toHaveCount(0);
    const res = await page.request.get('/api/audit-logs');
    expect(res.status()).toBe(403);
  });
});
