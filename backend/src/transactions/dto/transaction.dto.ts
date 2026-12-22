import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { TransactionStatus } from '../../generated/prisma/client.js';
import { MAX_AMOUNT, MAX_AMOUNT_MESSAGE } from '../../common/utils/limits.js';
import { ListQueryDto } from '../../common/dto/pagination.dto.js';

export class CreateTransactionDto {
  @IsUUID('all', { message: 'Pelanggan wajib dipilih' })
  customerId!: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Jumlah harus berupa angka' })
  @Min(1, { message: 'Jumlah minimal Rp 1' })
  @Max(MAX_AMOUNT, { message: MAX_AMOUNT_MESSAGE })
  amount!: number;

  @IsDateString({}, { message: 'Tanggal jatuh tempo tidak valid' })
  dueDate!: string;

  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @IsEnum(TransactionStatus) status?: TransactionStatus;
}

export class UpdateTransactionDto {
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(MAX_AMOUNT, { message: MAX_AMOUNT_MESSAGE }) amount?: number;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @IsEnum(TransactionStatus, { message: 'Status tidak valid' }) status?: TransactionStatus;
}

export class TransactionQueryDto extends ListQueryDto {
  @IsOptional() @IsEnum(TransactionStatus) status?: TransactionStatus;
  @IsOptional() @IsUUID() customerId?: string;
}
