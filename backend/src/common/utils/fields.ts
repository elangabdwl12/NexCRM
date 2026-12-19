import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

/**
 * Email disimpan huruf kecil agar pencarian & cek duplikat konsisten.
 * - undefined → field tidak diubah
 * - null      → field dikosongkan (pengguna menghapus isinya di form edit)
 */
export function normalizeEmail(email: string | null | undefined): string | null | undefined {
  if (email === undefined || email === null) return email;
  return email.trim().toLowerCase();
}

/**
 * Admin/Manajer boleh memilih pemilik data, tetapi pemiliknya harus pengguna yang ada dan masih aktif.
 * Tanpa cek ini, data bisa "dititipkan" ke akun nonaktif dan tidak terlihat oleh sales mana pun.
 */
export async function assertActiveOwner(prisma: PrismaService, ownerId: string): Promise<void> {
  const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { isActive: true } });
  if (!owner?.isActive) throw new BadRequestException('Pemilik yang dipilih tidak ditemukan atau sudah nonaktif');
}
