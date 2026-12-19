import { IsEmail, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

export class CreateCustomerDto {
  @IsString()
  @MinLength(2, { message: 'Nama minimal 2 karakter' })
  @MaxLength(100)
  name!: string;

  @IsOptional() @IsString() @MaxLength(100) company?: string;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) @MaxLength(254) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsUUID() ownerId?: string;
}

/** Kolom teks opsional boleh null = dikosongkan. Nama wajib, jadi null ditolak. */
export class UpdateCustomerDto {
  @ValidateIf((_, v) => v !== undefined) @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(100) company?: string | null;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) @MaxLength(254) email?: string | null;
  @IsOptional() @IsString() @MaxLength(30) phone?: string | null;
  @IsOptional() @IsString() @MaxLength(300) address?: string | null;
  @IsOptional() @IsUUID() ownerId?: string;
}

export class CustomerQueryDto extends ListQueryDto {}
