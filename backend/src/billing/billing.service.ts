import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { CreditsService } from '../credits/credits.service';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe | null = null;

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
    private creditsService: CreditsService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey, { apiVersion: '2025-02-24.acacia' });
    }
  }

  async getSubscription(organizationId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId },
      include: { plan: true },
    });

    return subscription;
  }

  async getPlans() {
    return this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: 'asc' },
    });
  }

  async createCheckoutSession(organizationId: string, planId: string) {
    if (!this.stripe) {
      throw new Error('Stripe not configured');
    }

    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan || !plan.stripePriceId) {
      throw new NotFoundException('Plan not found');
    }

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: { subscription: true },
    });

    // Get or create Stripe customer
    let customerId = org?.subscription?.stripeCustomerId;
    if (!customerId) {
      const customer = await this.stripe.customers.create({
        metadata: { organizationId },
      });
      customerId = customer.id;
    }

    // Create checkout session
    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${this.configService.get('FRONTEND_URL')}/dashboard?checkout=success`,
      cancel_url: `${this.configService.get('FRONTEND_URL')}/billing?checkout=canceled`,
      metadata: { organizationId, planId },
    });

    return { url: session.url };
  }

  async createPortalSession(organizationId: string) {
    if (!this.stripe) {
      throw new Error('Stripe not configured');
    }

    const subscription = await this.prisma.subscription.findUnique({
      where: { organizationId },
    });

    if (!subscription?.stripeCustomerId) {
      throw new NotFoundException('No subscription found');
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${this.configService.get('FRONTEND_URL')}/billing`,
    });

    return { url: session.url };
  }

  async handleWebhook(event: Stripe.Event) {
    this.logger.log(`Processing webhook: ${event.type}`);

    // Store webhook event
    await this.prisma.webhookEvent.create({
      data: {
        source: 'stripe',
        eventType: event.type,
        payload: event as any,
      },
    });

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutComplete(event.data.object as Stripe.Checkout.Session);
        break;

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdate(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionCanceled(event.data.object as Stripe.Subscription);
        break;

      case 'invoice.paid':
        await this.handleInvoicePaid(event.data.object as Stripe.Invoice);
        break;

      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;

      default:
        this.logger.debug(`Unhandled event type: ${event.type}`);
    }

    // Mark as processed
    await this.prisma.webhookEvent.updateMany({
      where: { payload: { path: ['id'], equals: event.id } },
      data: { processed: true },
    });
  }

  private async handleCheckoutComplete(session: Stripe.Checkout.Session) {
    const organizationId = session.metadata?.organizationId;
    const planId = session.metadata?.planId;

    if (!organizationId || !planId) {
      this.logger.warn('Missing metadata in checkout session');
      return;
    }

    // Create or update subscription
    await this.prisma.subscription.upsert({
      where: { organizationId },
      update: {
        planId,
        stripeSubscriptionId: session.subscription as string,
        stripeCustomerId: session.customer as string,
        status: 'active',
      },
      create: {
        organizationId,
        planId,
        stripeSubscriptionId: session.subscription as string,
        stripeCustomerId: session.customer as string,
        status: 'active',
      },
    });

    this.logger.log(`Subscription created for org ${organizationId}`);
  }

  private async handleSubscriptionUpdate(subscription: Stripe.Subscription) {
    const sub = await this.prisma.subscription.findFirst({
      where: { stripeSubscriptionId: subscription.id },
    });

    if (!sub) {
      this.logger.warn(`Subscription not found: ${subscription.id}`);
      return;
    }

    await this.prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAt: subscription.cancel_at ? new Date(subscription.cancel_at * 1000) : null,
      },
    });
  }

  private async handleSubscriptionCanceled(subscription: Stripe.Subscription) {
    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: { status: 'canceled' },
    });
  }

  private async handleInvoicePaid(invoice: Stripe.Invoice) {
    // Find subscription and grant credits
    const subscription = await this.prisma.subscription.findFirst({
      where: { stripeSubscriptionId: invoice.subscription as string },
      include: { plan: true },
    });

    if (!subscription) {
      return;
    }

    // Add monthly credits
    const credits = subscription.plan.monthlyCredits;
    if (credits > 0) {
      await this.creditsService.addCredits(
        subscription.organizationId,
        credits,
        'subscription_grant',
        `Monthly credits from ${subscription.plan.name} plan`,
        subscription.id,
      );

      this.logger.log(`Granted ${credits} credits to org ${subscription.organizationId}`);
    }
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { stripeSubscriptionId: invoice.subscription as string },
    });

    if (subscription) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'past_due' },
      });
    }
  }
}
