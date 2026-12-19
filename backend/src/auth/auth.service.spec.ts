import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';

/**
 * Unit test: database diganti "mock" (tiruan) agar test cepat
 * dan tidak bergantung pada PostgreSQL.
 */
describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  let prisma: { user: { findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> } };
  let audit: { log: ReturnType<typeof vi.fn> };
  let service: AuthService;

  beforeEach(async () => {
    prisma = { user: { findUnique: vi.fn(), update: vi.fn() } };
    audit = { log: vi.fn() };
    service = new AuthService(prisma as never, jwt, audit as never);
  });

  it('login berhasil mengembalikan token dan data user', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      name: 'Sari',
      email: 'sari@nexcrm.id',
      role: 'SALES',
      isActive: true,
      passwordHash: await bcrypt.hash('rahasia123', 4),
    });

    const result = await service.login({ email: 'Sari@NexCRM.id', password: 'rahasia123' });

    expect(result.user).toEqual({ id: 'u1', name: 'Sari', email: 'sari@nexcrm.id', role: 'SALES' });
    const payload = jwt.verify(result.accessToken);
    expect(payload.sub).toBe('u1');
    expect(payload.role).toBe('SALES');
  });

  it('password salah ditolak', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      isActive: true,
      passwordHash: await bcrypt.hash('rahasia123', 4),
    });
    await expect(service.login({ email: 'sari@nexcrm.id', password: 'salah123' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('login gagal dicatat di audit log tanpa menyimpan password', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', isActive: true, passwordHash: await bcrypt.hash('rahasia123', 4) });
    await expect(service.login({ email: 'Sari@nexcrm.id', password: 'salah123' }, '1.2.3.4')).rejects.toThrow();
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOGIN_FAILED', entityLabel: 'sari@nexcrm.id', actor: null, ip: '1.2.3.4' }),
    );
    expect(JSON.stringify(audit.log.mock.calls)).not.toContain('salah123');
  });

  it('email tidak terdaftar ditolak dengan pesan yang sama', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'x@nexcrm.id', password: 'apa saja' })).rejects.toThrow(
      'Email atau password salah',
    );
  });

  it('user nonaktif tidak bisa login', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      isActive: false,
      passwordHash: await bcrypt.hash('rahasia123', 4),
    });
    await expect(service.login({ email: 'sari@nexcrm.id', password: 'rahasia123' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  describe('ganti password', () => {
    const stored = async () => ({
      id: 'u1', name: 'Sari', email: 'sari@nexcrm.id', role: 'SALES',
      passwordHash: await bcrypt.hash('lama1234', 4),
    });

    it('menolak jika password lama salah', async () => {
      prisma.user.findUnique.mockResolvedValue(await stored());
      await expect(service.changePassword('u1', { currentPassword: 'salah123', newPassword: 'baru12345' })).rejects.toThrow(
        'Password lama salah',
      );
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('menyimpan hash baru, mencatat waktu ganti, dan memberi token baru', async () => {
      const user = await stored();
      prisma.user.findUnique.mockResolvedValue(user);
      prisma.user.update.mockImplementation(async ({ data }) => ({ ...user, ...data }));

      const token = await service.changePassword('u1', { currentPassword: 'lama1234', newPassword: 'baru12345' });

      const data = prisma.user.update.mock.calls[0]![0].data;
      expect(await bcrypt.compare('baru12345', data.passwordHash)).toBe(true);
      expect(data.passwordChangedAt.getMilliseconds()).toBe(0);
      // Token baru tetap sah: dibuat di detik yang sama atau setelah passwordChangedAt
      expect(jwt.verify(token).iat * 1000).toBeGreaterThanOrEqual(data.passwordChangedAt.getTime());
    });
  });
});
