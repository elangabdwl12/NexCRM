import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../../generated/prisma/client.js';

/** Data user yang disimpan di dalam token JWT. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

/**
 * Mengambil user yang sedang login dari request.
 * Pemakaian di controller: `findAll(@CurrentUser() user: AuthUser)`
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
