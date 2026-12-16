import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { CreditsService } from '../credits/credits.service';
import { QUEUES } from '../workers/queues';
import { CreateJobDto } from './dto/create-job.dto';

const CREDITS_PER_LEAD = 1; // 1 credit per lead
const DEFAULT_ESTIMATE = 50; // Default estimated leads

@Injectable()
export class JobsService {
  constructor(
    private prisma: PrismaService,
    private creditsService: CreditsService,
    @InjectQueue(QUEUES.SCRAPE) private scrapeQueue: Queue,
  ) {}

  async create(organizationId: string, userId: string, dto: CreateJobDto) {
    // Estimate credits needed
    const estimatedLeads = dto.estimatedLeads || DEFAULT_ESTIMATE;
    const creditsNeeded = estimatedLeads * CREDITS_PER_LEAD;

    // Check and reserve credits
    const hasCredits = await this.creditsService.reserveCredits(
      organizationId,
      creditsNeeded,
    );

    if (!hasCredits) {
      throw new BadRequestException(
        `Insufficient credits. Need ${creditsNeeded}, but you don't have enough available.`,
      );
    }

    // Create job record
    const source = dto.source || 'google_places';
    const job = await this.prisma.scrapeJob.create({
      data: {
        organizationId,
        userId,
        keywords: dto.keywords,
        location: dto.location,
        source,
        country: dto.country || 'NG',
        // Plain object copy: the validated DTO is a class instance, which
        // Prisma's JSON input type does not accept.
        filters: { ...(dto.filters || {}) },
        status: 'queued',
        estimatedLeads,
        creditsReserved: creditsNeeded,
      },
    });

    // Queue the job for processing
    await this.scrapeQueue.add(
      'scrape',
      {
        jobId: job.id,
        organizationId,
        keywords: dto.keywords,
        location: dto.location,
        source,
        country: dto.country || 'NG',
        filters: dto.filters,
      },
      {
        jobId: job.id,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    // Log usage
    await this.prisma.usageLog.create({
      data: {
        organizationId,
        userId,
        action: 'job_created',
        resourceType: 'scrape_job',
        resourceId: job.id,
        metadata: { keywords: dto.keywords, location: dto.location },
      },
    });

    return {
      id: job.id,
      status: job.status,
      estimatedLeads,
      creditsReserved: creditsNeeded,
    };
  }

  async findAll(organizationId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [jobs, total] = await Promise.all([
      this.prisma.scrapeJob.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          keywords: true,
          location: true,
          status: true,
          progress: true,
          leadsFound: true,
          leadsEnriched: true,
          creditsUsed: true,
          createdAt: true,
          completedAt: true,
        },
      }),
      this.prisma.scrapeJob.count({ where: { organizationId } }),
    ]);

    return {
      jobs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(organizationId: string, jobId: string) {
    const job = await this.prisma.scrapeJob.findFirst({
      where: { id: jobId, organizationId },
      include: {
        _count: { select: { leads: true } },
      },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  async getLeads(organizationId: string, jobId: string, page = 1, limit = 50) {
    // Verify job ownership
    const job = await this.prisma.scrapeJob.findFirst({
      where: { id: jobId, organizationId },
    });

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where: { jobId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.lead.count({ where: { jobId } }),
    ]);

    return {
      leads,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async pause(organizationId: string, jobId: string) {
    const job = await this.findOne(organizationId, jobId);

    if (job.status !== 'running' && job.status !== 'queued') {
      throw new BadRequestException('Job cannot be paused');
    }

    await this.prisma.scrapeJob.update({
      where: { id: jobId },
      data: { status: 'paused' },
    });

    return { success: true };
  }

  async resume(organizationId: string, jobId: string) {
    const job = await this.findOne(organizationId, jobId);

    if (job.status !== 'paused') {
      throw new BadRequestException('Job is not paused');
    }

    await this.prisma.scrapeJob.update({
      where: { id: jobId },
      data: { status: 'running' },
    });

    // Re-queue if needed
    await this.scrapeQueue.add(
      'scrape',
      {
        jobId: job.id,
        organizationId,
        keywords: job.keywords,
        location: job.location,
        source: job.source,
        country: job.country,
        filters: job.filters,
        resuming: true,
      },
      { jobId: `${job.id}-resume` },
    );

    return { success: true };
  }

  async cancel(organizationId: string, jobId: string) {
    const job = await this.findOne(organizationId, jobId);

    if (job.status === 'completed' || job.status === 'canceled') {
      throw new BadRequestException('Job cannot be canceled');
    }

    // Finalize credits (refund unused)
    await this.creditsService.finalizeCredits(
      organizationId,
      jobId,
      job.creditsUsed,
      job.creditsReserved,
    );

    await this.prisma.scrapeJob.update({
      where: { id: jobId },
      data: {
        status: 'canceled',
        completedAt: new Date(),
      },
    });

    return { success: true };
  }
}
