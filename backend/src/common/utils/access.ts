import { ForbiddenException } from '@nestjs/common';
import { Role } from '../../generated/prisma/client.js';
import { AuthUser } from '../decorators/current-user.decorator.js';

/**
 * Aturan hak akses data (dipakai di semua service):
 * - ADMIN dan MANAGER boleh melihat semua data.
 * - SALES hanya boleh melihat data miliknya (ownerId = id dirinya).
 */
export function canSeeAll(user: AuthUser): boolean {
  return user.role === Role.ADMIN || user.role === Role.MANAGER;
}

/** Filter `where` Prisma: kosong untuk admin/manajer, { ownerId } untuk sales. */
export function ownerFilter(user: AuthUser): { ownerId?: string } {
  return canSeeAll(user) ? {} : { ownerId: user.id };
}

/** Lempar 403 jika sales mencoba mengakses data milik orang lain. */
export function assertOwner(user: AuthUser, ownerId: string): void {
  if (!canSeeAll(user) && ownerId !== user.id) {
    throw new ForbiddenException('Data ini milik sales lain');
  }
}
