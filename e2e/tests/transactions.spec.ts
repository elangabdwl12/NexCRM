import { expect, test } from '@playwright/test';
import { AUTH, expectToast, openMenu } from './helpers.js';

test.use({ storageState: AUTH.admin });

test('membuat transaksi lalu menandainya lunas', async ({ page }) => {
  const desc = `Transaksi E2E ${Date.now().toString(36)}`;
  await page.goto('/');
  await openMenu(page, 'Transaksi');

  await page.getByRole('button', { name: 'Buat transaksi' }).click();
  const form = page.getByRole('dialog');
  const customer = form.getByLabel('Pelanggan *');
  await expect(customer.locator('option').nth(1)).toBeAttached(); // daftar pelanggan sudah dimuat
  await customer.selectOption({ index: 1 });
  await form.getByLabel('Jumlah (Rp) *').fill('7500000');
  await form.getByLabel('Jatuh tempo *').fill('2030-01-31');
  await form.getByLabel('Status').selectOption({ label: 'Menunggu' });
  await form.getByLabel('Keterangan').fill(desc);
  await form.getByRole('button', { name: 'Simpan' }).click();
  await expectToast(page, 'Transaksi dibuat');

  const row = page.getByRole('row').filter({ hasText: desc });
  await expect(row).toContainText('Menunggu');
  await row.getByRole('button', { name: /^Tandai .* lunas$/ }).click();
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  if (await confirm.isVisible()) await confirm.getByRole('button', { name: /Tandai lunas|Ya/ }).click();
  await expectToast(page, 'Transaksi ditandai lunas');
  await expect(row).toContainText('Lunas');
});
