import { HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimitGuard } from './rate-limit.guard.js';

describe('RateLimitGuard', () => {
  it('mengizinkan sampai batas, lalu menolak dengan 429', () => {
    const guard = new RateLimitGuard(new Reflector());
    for (let i = 0; i < 5; i++) expect(guard.hit('1.1.1.1:login', 5, 60_000, 1000)).toBe(true);
    expect(() => guard.hit('1.1.1.1:login', 5, 60_000, 1000)).toThrow(HttpException);
  });

  it('IP lain dan jendela waktu baru dihitung dari nol', () => {
    const guard = new RateLimitGuard(new Reflector());
    for (let i = 0; i < 5; i++) guard.hit('1.1.1.1:login', 5, 60_000, 1000);
    expect(guard.hit('2.2.2.2:login', 5, 60_000, 1000)).toBe(true);
    expect(guard.hit('1.1.1.1:login', 5, 60_000, 61_001)).toBe(true);
  });
});
