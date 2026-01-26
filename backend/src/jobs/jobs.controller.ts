import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JobsService } from './jobs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateJobDto } from './dto/create-job.dto';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobsController {
  constructor(private jobsService: JobsService) {}

  @Post()
  async create(@Request() req: any, @Body() dto: CreateJobDto) {
    return this.jobsService.create(
      req.user.organizationId,
      req.user.userId,
      dto,
    );
  }

  @Get()
  async findAll(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.jobsService.findAll(
      req.user.organizationId,
      parseInt(page || '1'),
      parseInt(limit || '20'),
    );
  }

  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.jobsService.findOne(req.user.organizationId, id);
  }

  @Get(':id/leads')
  async getLeads(
    @Request() req: any,
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.jobsService.getLeads(
      req.user.organizationId,
      id,
      parseInt(page || '1'),
      parseInt(limit || '50'),
    );
  }

  @Post(':id/pause')
  async pause(@Request() req: any, @Param('id') id: string) {
    return this.jobsService.pause(req.user.organizationId, id);
  }

  @Post(':id/resume')
  async resume(@Request() req: any, @Param('id') id: string) {
    return this.jobsService.resume(req.user.organizationId, id);
  }

  @Delete(':id')
  async cancel(@Request() req: any, @Param('id') id: string) {
    return this.jobsService.cancel(req.user.organizationId, id);
  }
}
