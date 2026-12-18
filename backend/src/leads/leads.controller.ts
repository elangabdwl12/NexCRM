import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator.js';
import { LeadsService } from './leads.service.js';
import { CreateLeadDto, LeadQueryDto, UpdateLeadDto, UpdateStageDto } from './dto/lead.dto.js';

/**
 * Endpoint lead (prospek):
 * GET    /api/leads           daftar + pencarian + filter
 * GET    /api/leads/board     data papan kanban
 * GET    /api/leads/:id       detail + riwayat aktivitas
 * POST   /api/leads           tambah
 * PATCH  /api/leads/:id       ubah
 * PATCH  /api/leads/:id/stage pindah tahap
 * DELETE /api/leads/:id       hapus
 */
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: LeadQueryDto) {
    return this.leads.findAll(user, query);
  }

  @Get('board')
  board(@CurrentUser() user: AuthUser) {
    return this.leads.board(user);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.leads.findOne(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateLeadDto) {
    return this.leads.create(user, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLeadDto) {
    return this.leads.update(user, id, dto);
  }

  @Patch(':id/stage')
  updateStage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStageDto,
  ) {
    return this.leads.updateStage(user, id, dto.stage);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.leads.remove(user, id);
  }
}
