import type { CookieOptions } from 'express';

/** Nama cookie yang menyimpan token login. */
export const AUTH_COOKIE = 'nexcrm_token';

/**
 * Token disimpan di cookie httpOnly:
 * - httpOnly: JavaScript di browser TIDAK bisa membacanya, jadi token aman
 *   walaupun ada celah XSS (berbeda dengan localStorage).
 * - sameSite 'lax': cookie tidak ikut terkirim pada request POST/PATCH/DELETE
 *   dari situs lain, sehingga mencegah serangan CSRF.
 * - secure: di production cookie hanya dikirim lewat HTTPS.
 */
export function authCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000, // 1 hari, sama dengan JWT_EXPIRES_IN default
  };
}
