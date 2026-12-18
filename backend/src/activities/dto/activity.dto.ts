import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ActivityType } from '../../generated/prisma/client.js';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

export class CreateActivityDto {
  @IsEnum(ActivityType, { message: 'Jenis aktivitas tidak valid' })
  type!: ActivityType;

  @IsString()
  @MinLength(2, { message: 'Judul minimal 2 karakter' })
  @MaxLength(150)
  subject!: string;

  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsDateString({}, { message: 'Tanggal tidak valid' }) date?: string;
  @IsOptional() @IsUUID() leadId?: string;
  @IsOptional() @IsUUID() customerId?: string;
}

export class ActivityQueryDto extends ListQueryDto {
  @IsOptional() @IsEnum(ActivityType) type?: ActivityType;
  @IsOptional() @IsUUID() leadId?: string;
  @IsOptional() @IsUUID() customerId?: string;
}
