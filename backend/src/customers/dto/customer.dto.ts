import { IsEmail, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

export class CreateCustomerDto {
  @IsString()
  @MinLength(2, { message: 'Nama minimal 2 karakter' })
  @MaxLength(100)
  name!: string;

  @IsOptional() @IsString() @MaxLength(100) company?: string;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsUUID() ownerId?: string;
}

export class UpdateCustomerDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(100) company?: string;
  @IsOptional() @IsEmail({}, { message: 'Format email tidak valid' }) email?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsUUID() ownerId?: string;
}

export class CustomerQueryDto extends ListQueryDto {}
