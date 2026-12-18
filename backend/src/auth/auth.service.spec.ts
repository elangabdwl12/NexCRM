import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

/**
 * Unit test: database diganti "mock" (tiruan) agar test cepat
 * dan tidak bergantung pada PostgreSQL.
 */
describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  let prisma: { user: { findUnique: ReturnType<typeof vi.fn> } };
  let service: AuthService;

  beforeEach(async () => {
    prisma = { user: { findUnique: vi.fn() } };
    service = new AuthService(prisma as never, jwt);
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
});
