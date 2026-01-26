import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        creditBalance: true,
        subscription: {
          include: { plan: true },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  async getMembers(organizationId: string) {
    return this.prisma.membership.findMany({
      where: { organizationId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true,
            lastLoginAt: true,
          },
        },
      },
    });
  }

  async updateSettings(organizationId: string, settings: Record<string, any>) {
    return this.prisma.organization.update({
      where: { id: organizationId },
      data: { settings },
    });
  }

  async getStats(organizationId: string) {
    const [totalJobs, totalLeads, credits] = await Promise.all([
      this.prisma.scrapeJob.count({ where: { organizationId } }),
      this.prisma.lead.count({ where: { organizationId } }),
      this.prisma.creditBalance.findUnique({ where: { organizationId } }),
    ]);

    return {
      totalJobs,
      totalLeads,
      availableCredits: credits?.availableCredits || 0,
      reservedCredits: credits?.reservedCredits || 0,
    };
  }
}
