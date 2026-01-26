import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get('subscription')
  async getSubscription(@Request() req: any) {
    return this.billingService.getSubscription(req.user.organizationId);
  }

  @Get('plans')
  async getPlans() {
    return this.billingService.getPlans();
  }

  @Post('checkout')
  async createCheckout(@Request() req: any, @Body() body: { planId: string }) {
    return this.billingService.createCheckoutSession(req.user.organizationId, body.planId);
  }

  @Post('portal')
  async createPortal(@Request() req: any) {
    return this.billingService.createPortalSession(req.user.organizationId);
  }
}
