import { IsOptional, IsUUID, Matches } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Query laporan: ?from=2026-12-01&to=2026-12-31&ownerId=... */
export class ReportQueryDto {
  @IsOptional()
  @Matches(DATE, { message: 'Format tanggal harus YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(DATE, { message: 'Format tanggal harus YYYY-MM-DD' })
  to?: string;

  /** Filter per sales (hanya berlaku untuk Admin/Manajer). */
  @IsOptional()
  @IsUUID()
  ownerId?: string;
}
