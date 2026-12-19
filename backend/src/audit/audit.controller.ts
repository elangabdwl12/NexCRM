import { Controller, Get, Param, Query } from '@nestjs/common';
import { Role } from '../generated/prisma/client.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator.js';
import { AuditService } from './audit.service.js';
import { AuditEntityParamDto, AuditQueryDto } from './dto/audit.dto.js';

/**
 * Endpoint audit log (hanya baca; log tidak bisa diubah/dihapus lewat API):
 * GET /api/audit-logs                    semua catatan (Admin & Manajer)
 * GET /api/audit-logs/:type/:id          riwayat satu lead/pelanggan (pemilik data, Admin, Manajer)
 */
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER)
  findAll(@Query() query: AuditQueryDto) {
    return this.audit.findAll(query);
  }

  @Get(':type/:id')
  forEntity(@CurrentUser() user: AuthUser, @Param() params: AuditEntityParamDto) {
    return this.audit.forEntity(user, params.type, params.id);
  }
}
