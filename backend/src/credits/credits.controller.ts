import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { CreditsService } from './credits.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('credits')
@UseGuards(JwtAuthGuard)
export class CreditsController {
  constructor(private creditsService: CreditsService) {}

  @Get()
  async getBalance(@Request() req: any) {
    return this.creditsService.getBalance(req.user.organizationId);
  }

  @Get('transactions')
  async getTransactions(@Request() req: any) {
    return this.creditsService.getTransactions(req.user.organizationId);
  }
}
