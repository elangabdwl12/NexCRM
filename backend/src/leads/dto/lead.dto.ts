import { Type } from 'class-transformer';
import { IsEmail, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { LeadStage } from '../../generated/prisma/client.js';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

export class CreateLeadDto {
  @IsString()
  @MinLength(2, { message: 'Nama minimal 2 karakter' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  company?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Format email tidak valid' })
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  source?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Nilai harus berupa angka' })
  @Min(0, { message: 'Nilai tidak boleh negatif' })
  @Max(999_999_999_999_999)
  value?: number;

  @IsOptional()
  @IsEnum(LeadStage)
  stage?: LeadStage;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  /** Hanya Admin/Manajer yang boleh menentukan pemilik lead. */
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}

// Semua kolom pada update bersifat opsional.
export class UpdateLeadDto implements Partial<CreateLeadDto> {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(100) company?: string;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(50) source?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(999_999_999_999_999) value?: number;
  @IsOptional() @IsEnum(LeadStage) stage?: LeadStage;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
  @IsOptional() @IsUUID() ownerId?: string;
}

export class UpdateStageDto {
  @IsEnum(LeadStage, { message: 'Tahap tidak valid' })
  stage!: LeadStage;
}

export class LeadQueryDto extends ListQueryDto {
  @IsOptional()
  @IsEnum(LeadStage)
  stage?: LeadStage;

  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
