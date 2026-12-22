import { Controller, Get, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(private organizationsService: OrganizationsService) {}

  @Get('current')
  async getCurrent(@Request() req: any) {
    return this.organizationsService.findById(req.user.organizationId);
  }

  @Get('current/members')
  async getMembers(@Request() req: any) {
    return this.organizationsService.getMembers(req.user.organizationId);
  }

  @Get('current/stats')
  async getStats(@Request() req: any) {
    return this.organizationsService.getStats(req.user.organizationId);
  }

  @Get('current/dashboard')
  async getDashboard(@Request() req: any) {
    return this.organizationsService.getDashboard(req.user.organizationId);
  }

  @Patch('current')
  async updateSettings(@Request() req: any, @Body() body: { settings: Record<string, any> }) {
    return this.organizationsService.updateSettings(req.user.organizationId, body.settings);
  }
}
