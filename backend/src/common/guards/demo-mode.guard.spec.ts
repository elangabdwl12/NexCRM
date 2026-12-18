import { ForbiddenException } from '@nestjs/common';
import { DemoModeGuard } from './demo-mode.guard.js';

describe('DemoModeGuard', () => {
  afterEach(() => delete process.env.DEMO_MODE);

  it('mengizinkan aksi saat bukan mode demo', () => {
    expect(new DemoModeGuard().canActivate()).toBe(true);
  });

  it('memblokir aksi saat DEMO_MODE=true', () => {
    process.env.DEMO_MODE = 'true';
    expect(() => new DemoModeGuard().canActivate()).toThrow(ForbiddenException);
  });
});
