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

/** 'true' / 'false' filter; anything else (including absent) means "don't filter". */
function parseTriState(value?: string): boolean | undefined {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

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
    @Query('verifiedEmail') verifiedEmail?: string,
    @Query('hasPhone') hasPhone?: string,
    @Query('hasWebsite') hasWebsite?: string,
    @Query('hasSocial') hasSocial?: string,
    @Query('minRating') minRating?: string,
    @Query('minReviews') minReviews?: string,
    @Query('jobId') jobId?: string,
    @Query('country') country?: string,
    @Query('sort') sort?: string,
    @Query('priority') priority?: string,
  ) {
    return this.leadsService.findAll(req.user.organizationId, {
      page: parseInt(page || '1'),
      limit: parseInt(limit || '50'),
      search,
      // Absent means "either" — only an explicit true/false filters.
      hasEmail: parseTriState(hasEmail),
      verifiedEmail: parseTriState(verifiedEmail) === true,
      hasPhone: parseTriState(hasPhone),
      hasWebsite: parseTriState(hasWebsite),
      hasSocial: parseTriState(hasSocial),
      minRating: minRating ? parseFloat(minRating) : undefined,
      minReviews: minReviews ? parseInt(minReviews) : undefined,
      jobId,
      country,
      sort: sort === 'quality' || sort === 'priority' ? sort : 'recent',
      priority: priority
        ? priority.split(',').map((p) => p.trim()).filter((p) => ['A', 'B', 'C', 'no_footprint', 'off_target'].includes(p))
        : undefined,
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
