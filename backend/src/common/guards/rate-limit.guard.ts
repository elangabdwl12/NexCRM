import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

/**
 * Rate limiting sederhana: membatasi jumlah request per IP dalam satu jendela waktu.
 * Mencegah serangan tebak password (brute force) dan banjir request.
 *
 * Catatan: data hitungan disimpan di memori server. Cukup untuk satu server / demo.
 * Untuk banyak server sekaligus, simpan hitungan di Redis agar semua server berbagi data.
 */
export interface RateLimitOptions {
  limit: number; // maksimal request
  ttl: number; // panjang jendela waktu (milidetik)
}

export const RATE_LIMIT_KEY = 'rateLimit';
export const DEFAULT_RATE_LIMIT: RateLimitOptions = { limit: 120, ttl: 60_000 };

/** Pasang batas yang lebih ketat di endpoint tertentu, contoh: @RateLimit({ limit: 5, ttl: 60_000 }) */
export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const custom = this.reflector.get<RateLimitOptions | undefined>(RATE_LIMIT_KEY, context.getHandler());
    const { limit, ttl } = custom ?? DEFAULT_RATE_LIMIT;
    const request = context.switchToHttp().getRequest<Request>();

    // Endpoint dengan batas khusus dihitung terpisah dari batas umum.
    const scope = custom ? `${context.getClass().name}.${context.getHandler().name}` : 'global';
    return this.hit(`${request.ip}:${scope}`, limit, ttl);
  }

  /** Catat satu request. Melempar 429 jika batas terlampaui. Dipisah agar mudah dites. */
  hit(key: string, limit: number, ttl: number, now = Date.now()): boolean {
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + ttl });
      this.cleanup(now);
      return true;
    }
    entry.count += 1;
    if (entry.count > limit) {
      throw new HttpException('Terlalu banyak permintaan, coba lagi dalam 1 menit', HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }

  /** Hapus catatan yang sudah kedaluwarsa agar memori tidak terus bertambah. */
  private cleanup(now: number) {
    if (this.hits.size < 10_000) return;
    for (const [key, entry] of this.hits) if (entry.resetAt <= now) this.hits.delete(key);
  }
}
