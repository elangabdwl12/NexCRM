import { IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator';
import { AuditAction, AuditEntity } from '../../generated/prisma/client.js';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

/** Query halaman Riwayat: ?entityType=LEAD&action=UPDATE&actorId=...&search=...&page=1 */
export class AuditQueryDto extends ListQueryDto {
  @IsOptional()
  @IsEnum(AuditEntity)
  entityType?: AuditEntity;

  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;

  @IsOptional()
  @IsUUID()
  actorId?: string;
}

export class AuditEntityParamDto {
  @IsIn(['LEAD', 'CUSTOMER'])
  type!: 'LEAD' | 'CUSTOMER';

  @IsUUID()
  id!: string;
}
