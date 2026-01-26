import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ExportsService } from './exports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('exports')
@UseGuards(JwtAuthGuard)
export class ExportsController {
  constructor(private exportsService: ExportsService) {}

  @Post()
  async create(
    @Request() req: any,
    @Body() body: { format: 'csv' | 'xlsx'; jobId?: string; listId?: string },
  ) {
    return this.exportsService.create(req.user.organizationId, req.user.userId, body);
  }

  @Get()
  async findAll(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.exportsService.findAll(
      req.user.organizationId,
      parseInt(page || '1'),
      parseInt(limit || '20'),
    );
  }

  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.exportsService.findOne(req.user.organizationId, id);
  }

  @Get(':id/download')
  async download(@Request() req: any, @Param('id') id: string) {
    return this.exportsService.getDownloadUrl(req.user.organizationId, id);
  }
}
