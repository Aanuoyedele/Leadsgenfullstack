import { Controller, Post, Req, Res, Headers, RawBodyRequest, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FastifyRequest, FastifyReply } from 'fastify';
import Stripe from 'stripe';
import { BillingService } from './billing.service';

@Controller('webhooks')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);
  private stripe: Stripe | null = null;

  constructor(
    private configService: ConfigService,
    private billingService: BillingService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey, { apiVersion: '2025-02-24.acacia' });
    }
  }

  @Post('stripe')
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<FastifyRequest>,
    @Res() res: FastifyReply,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!this.stripe) {
      this.logger.error('Stripe not configured');
      return res.status(500).send({ error: 'Stripe not configured' });
    }

    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.error('Webhook secret not configured');
      return res.status(500).send({ error: 'Webhook secret not configured' });
    }

    let event: Stripe.Event;

    try {
      // Get raw body for signature verification
      const rawBody = req.rawBody;
      if (!rawBody) {
        return res.status(400).send({ error: 'No body' });
      }

      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch (err) {
      this.logger.error('Webhook signature verification failed:', err);
      return res.status(400).send({ error: 'Invalid signature' });
    }

    try {
      await this.billingService.handleWebhook(event);
      return res.status(200).send({ received: true });
    } catch (err) {
      this.logger.error('Webhook processing failed:', err);
      return res.status(500).send({ error: 'Processing failed' });
    }
  }
}
