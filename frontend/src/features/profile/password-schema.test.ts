import { passwordSchema } from './profile-page';

const base = { currentPassword: 'lama1234', newPassword: 'baru12345', confirmPassword: 'baru12345' };
const errorsOf = (v: typeof base) => {
  const r = passwordSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('validasi ganti password', () => {
  it('menerima password yang memenuhi aturan', () => expect(errorsOf(base)).toEqual([]));
  it('menolak password tanpa angka', () =>
    expect(errorsOf({ ...base, newPassword: 'abcdefgh', confirmPassword: 'abcdefgh' })).toContain(
      'Password harus mengandung angka',
    ));
  it('menolak konfirmasi yang berbeda', () =>
    expect(errorsOf({ ...base, confirmPassword: 'lain12345' })).toContain('Konfirmasi password tidak sama'));
  it('menolak password baru yang sama dengan yang lama', () =>
    expect(errorsOf({ ...base, newPassword: 'lama1234', confirmPassword: 'lama1234' })).toContain(
      'Password baru harus berbeda dari password lama',
    ));
});
