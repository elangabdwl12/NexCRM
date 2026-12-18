import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ReportsService } from './reports.service.js';
import { ReportQueryDto } from './dto/report-query.dto.js';

/**
 * GET /api/reports/sales         ringkasan laporan (JSON)
 * GET /api/reports/sales/export  unduh CSV transaksi lunas
 */
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('sales')
  sales(@CurrentUser() user: AuthUser, @Query() query: ReportQueryDto) {
    return this.reports.sales(user, query);
  }

  @Get('sales/export')
  async export(@CurrentUser() user: AuthUser, @Query() query: ReportQueryDto, @Res() res: Response) {
    const { csv, filename } = await this.reports.salesCsv(user, query);
    // Header ini membuat browser mengunduh file, bukan menampilkannya.
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }
}
