import { applyDecorators, CanActivate, ForbiddenException, Injectable, UseGuards } from '@nestjs/common';

/**
 * Mode demo (DEMO_MODE=true di .env server demo online).
 * Demo online dipakai banyak orang dengan akun yang sama. Tanpa pembatasan,
 * satu pengunjung bisa mengganti password atau menonaktifkan akun demo,
 * sehingga pengunjung lain tidak bisa login. Guard ini memblokir aksi tersebut.
 */
@Injectable()
export class DemoModeGuard implements CanActivate {
  canActivate(): boolean {
    if (process.env.DEMO_MODE === 'true') {
      throw new ForbiddenException('Fitur ini dinonaktifkan di demo online agar akun demo tetap bisa dipakai semua orang');
    }
    return true;
  }
}

/** Pasang di endpoint yang tidak boleh dijalankan di demo online. */
export const DemoLocked = () => applyDecorators(UseGuards(DemoModeGuard));
