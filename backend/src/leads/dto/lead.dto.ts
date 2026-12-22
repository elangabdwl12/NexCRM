import { Type } from 'class-transformer';
import { IsEmail, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { LeadStage } from '../../generated/prisma/client.js';
import { MAX_AMOUNT, MAX_AMOUNT_MESSAGE } from '../../common/utils/limits.js';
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
  @MaxLength(254)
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
  @Max(MAX_AMOUNT, { message: MAX_AMOUNT_MESSAGE })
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

/** Lewati validasi hanya jika field tidak dikirim; null tetap divalidasi (dan ditolak) untuk kolom wajib. */
const sent = (_: unknown, v: unknown) => v !== undefined;

// Semua kolom pada update bersifat opsional. Kolom teks opsional boleh null = dikosongkan.
export class UpdateLeadDto {
  @ValidateIf(sent) @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(100) company?: string | null;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) @MaxLength(254) email?: string | null;
  @IsOptional() @IsString() @MaxLength(30) phone?: string | null;
  @IsOptional() @IsString() @MaxLength(50) source?: string | null;
  @ValidateIf(sent) @Type(() => Number) @IsNumber() @Min(0) @Max(MAX_AMOUNT, { message: MAX_AMOUNT_MESSAGE }) value?: number;
  @IsOptional() @IsEnum(LeadStage) stage?: LeadStage;
  @IsOptional() @IsString() @MaxLength(2000) notes?: string | null;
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
