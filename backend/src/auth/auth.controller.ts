import { Body, Controller, Get, HttpCode, Ip, Patch, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { ChangePasswordDto, UpdateProfileDto } from './dto/profile.dto.js';
import { AUTH_COOKIE, authCookieOptions } from './auth.cookie.js';
import { Public } from '../common/decorators/public.decorator.js';
import { RateLimit } from '../common/guards/rate-limit.guard.js';
import { DemoLocked } from '../common/guards/demo-mode.guard.js';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator.js';

/**
 * Controller = penerima request HTTP.
 * Tugasnya hanya menerima input dan memanggil service.
 * Logika bisnis ada di service.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * Login: token disimpan di cookie httpOnly (tidak dikirim di body),
   * sehingga JavaScript di browser tidak pernah memegang token.
   * @RateLimit: maksimal 5 percobaan login per menit per IP (mencegah tebak password).
   * passthrough: true → kita boleh mengatur cookie, tapi NestJS tetap mengirim nilai return.
   */
  @Public()
  @RateLimit({ limit: 5, ttl: 60_000 })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Ip() ip: string, @Res({ passthrough: true }) res: Response) {
    const { accessToken, user } = await this.auth.login(dto, ip);
    res.cookie(AUTH_COOKIE, accessToken, authCookieOptions());
    return { user };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    const { maxAge: _maxAge, ...options } = authCookieOptions();
    res.clearCookie(AUTH_COOKIE, options);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @DemoLocked()
  @Patch('profile')
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(user.id, dto);
  }

  @DemoLocked()
  @RateLimit({ limit: 5, ttl: 60_000 })
  @Patch('password')
  @HttpCode(200)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = await this.auth.changePassword(user.id, dto);
    res.cookie(AUTH_COOKIE, token, authCookieOptions());
    return { message: 'Password berhasil diganti' };
  }
}
