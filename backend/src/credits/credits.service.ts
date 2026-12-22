import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Admin emails with unlimited credits (no rate limiting)
const ADMIN_EMAILS = [
  'aanuoyedele96@gmail.com',
];

@Injectable()
export class CreditsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Check if an email belongs to an admin user with unlimited credits.
   */
  async isAdminUser(organizationId: string): Promise<boolean> {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        memberships: {
          where: { role: 'owner' },
          include: { user: true },
        },
      },
    });

    const ownerEmail = org?.memberships[0]?.user?.email;
    return ownerEmail ? ADMIN_EMAILS.includes(ownerEmail.toLowerCase()) : false;
  }

  async getBalance(organizationId: string) {
    // Check if admin - return huge credit balance
    const isAdmin = await this.isAdminUser(organizationId);
    if (isAdmin) {
      return {
        available: 999999,
        reserved: 0,
        lifetime: 999999,
        unlimited: true,
      };
    }

    const balance = await this.prisma.creditBalance.findUnique({
      where: { organizationId },
    });

    return {
      available: balance?.availableCredits || 0,
      reserved: balance?.reservedCredits || 0,
      lifetime: balance?.lifetimeCredits || 0,
      unlimited: false,
    };
  }

  async getTransactions(organizationId: string, limit = 50) {
    return this.prisma.creditTransaction.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Reserve credits before starting a job.
   * Returns true if successful, false if insufficient credits.
   * Admin users bypass credit checks.
   */
  async reserveCredits(organizationId: string, amount: number, jobId?: string): Promise<boolean> {
    if (amount <= 0) return true;

    // Admin users bypass credit checks
    const isAdmin = await this.isAdminUser(organizationId);
    if (isAdmin) {
      return true;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        // Atomic update with check
        const result = await tx.creditBalance.updateMany({
          where: {
            organizationId,
            availableCredits: { gte: amount },
          },
          data: {
            availableCredits: { decrement: amount },
            reservedCredits: { increment: amount },
          },
        });

        if (result.count === 0) {
          throw new Error('Insufficient credits');
        }

        // Log the reservation
        await tx.creditTransaction.create({
          data: {
            organizationId,
            amount: -amount,
            type: 'job_reserve',
            referenceId: jobId,
            description: `Reserved ${amount} credits for job`,
          },
        });
      });

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Finalize credits after job completion.
   * Deducts actual usage from reserved and refunds excess.
   */
  async finalizeCredits(
    organizationId: string,
    jobId: string,
    actualUsed: number,
    reserved: number,
  ): Promise<void> {
    // reserveCredits skips admins entirely, so there is nothing to settle;
    // settling anyway drives reservedCredits negative and inflates the balance.
    if (await this.isAdminUser(organizationId)) return;

    const refund = Math.max(0, reserved - actualUsed);

    await this.prisma.$transaction(async (tx) => {
      // Update balance: remove from reserved, add refund to available
      await tx.creditBalance.update({
        where: { organizationId },
        data: {
          reservedCredits: { decrement: reserved },
          availableCredits: { increment: refund },
        },
      });

      // Log finalization
      await tx.creditTransaction.create({
        data: {
          organizationId,
          amount: 0, // Net effect already applied via reservation
          type: 'job_finalize',
          referenceId: jobId,
          description: `Job completed: ${actualUsed} credits used, ${refund} refunded`,
        },
      });

      // If there was a refund, log it separately for clarity
      if (refund > 0) {
        await tx.creditTransaction.create({
          data: {
            organizationId,
            amount: refund,
            type: 'refund',
            referenceId: jobId,
            description: `Unused credits refunded`,
          },
        });
      }
    });
  }

  /**
   * Add credits (e.g., from subscription renewal or admin adjustment).
   */
  async addCredits(
    organizationId: string,
    amount: number,
    type: string,
    description: string,
    referenceId?: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.creditBalance.upsert({
        where: { organizationId },
        update: {
          availableCredits: { increment: amount },
          lifetimeCredits: { increment: amount },
        },
        create: {
          organizationId,
          availableCredits: amount,
          lifetimeCredits: amount,
        },
      });

      await tx.creditTransaction.create({
        data: {
          organizationId,
          amount,
          type,
          referenceId,
          description,
        },
      });
    });
  }

  /**
   * Check if organization has enough credits.
   */
  async hasCredits(organizationId: string, amount: number): Promise<boolean> {
    const balance = await this.prisma.creditBalance.findUnique({
      where: { organizationId },
      select: { availableCredits: true },
    });

    return (balance?.availableCredits || 0) >= amount;
  }
}
