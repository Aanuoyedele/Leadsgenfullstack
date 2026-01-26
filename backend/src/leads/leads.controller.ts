import {
  Controller,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { LeadsService } from './leads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('leads')
@UseGuards(JwtAuthGuard)
export class LeadsController {
  constructor(private leadsService: LeadsService) {}

  @Get()
  async findAll(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('hasEmail') hasEmail?: string,
    @Query('hasPhone') hasPhone?: string,
    @Query('minRating') minRating?: string,
    @Query('jobId') jobId?: string,
  ) {
    return this.leadsService.findAll(req.user.organizationId, {
      page: parseInt(page || '1'),
      limit: parseInt(limit || '50'),
      search,
      hasEmail: hasEmail === 'true',
      hasPhone: hasPhone === 'true',
      minRating: minRating ? parseFloat(minRating) : undefined,
      jobId,
    });
  }

  @Get('stats')
  async getStats(@Request() req: any) {
    return this.leadsService.getStats(req.user.organizationId);
  }

  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.leadsService.findOne(req.user.organizationId, id);
  }

  @Patch(':id')
  async update(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.leadsService.update(req.user.organizationId, id, body);
  }

  @Delete(':id')
  async delete(@Request() req: any, @Param('id') id: string) {
    return this.leadsService.delete(req.user.organizationId, id);
  }
}
