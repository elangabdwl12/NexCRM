import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

/** Endpoint sederhana untuk mengecek server hidup: GET /api/health */
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return { status: 'ok', time: new Date().toISOString() };
  }
}
