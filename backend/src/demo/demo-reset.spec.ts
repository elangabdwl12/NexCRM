import { isAuthorizedCron } from './demo-reset.controller.js';

describe('isAuthorizedCron', () => {
  const env = { DEMO_MODE: 'true', CRON_SECRET: 'rahasia-cron' } as NodeJS.ProcessEnv;

  it('mengizinkan Vercel Cron dengan secret yang benar', () => {
    expect(isAuthorizedCron('Bearer rahasia-cron', env)).toBe(true);
  });

  it('menolak tanpa secret, secret salah, atau di luar mode demo', () => {
    expect(isAuthorizedCron(undefined, env)).toBe(false);
    expect(isAuthorizedCron('Bearer salah', env)).toBe(false);
    expect(isAuthorizedCron('Bearer rahasia-cron', { ...env, DEMO_MODE: 'false' })).toBe(false);
    expect(isAuthorizedCron('Bearer ', { DEMO_MODE: 'true' } as NodeJS.ProcessEnv)).toBe(false);
  });
});
