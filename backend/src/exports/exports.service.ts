import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { QUEUES } from '../workers/queues';

@Injectable()
export class ExportsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUES.EXPORT) private exportQueue: Queue,
  ) {}

  async create(
    organizationId: string,
    userId: string,
    options: {
      format: 'csv' | 'xlsx';
      jobId?: string;
      listId?: string;
    },
  ) {
    // Create export record
    const exportRecord = await this.prisma.export.create({
      data: {
        organizationId,
        userId,
        format: options.format,
        jobId: options.jobId,
        listId: options.listId,
        status: 'pending',
      },
    });

    // Queue export job
    await this.exportQueue.add(
      'export',
      {
        exportId: exportRecord.id,
        organizationId,
        jobId: options.jobId,
        listId: options.listId,
        format: options.format,
      },
      { jobId: exportRecord.id },
    );

    return {
      id: exportRecord.id,
      status: 'pending',
    };
  }

  async findAll(organizationId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [exports, total] = await Promise.all([
      this.prisma.export.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.export.count({ where: { organizationId } }),
    ]);

    // Convert BigInt fields to numbers for JSON serialization
    const serializedExports = exports.map((exp) => ({
      ...exp,
      fileSizeBytes: exp.fileSizeBytes ? Number(exp.fileSizeBytes) : null,
    }));

    return {
      exports: serializedExports,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(organizationId: string, exportId: string) {
    const exportRecord = await this.prisma.export.findFirst({
      where: { id: exportId, organizationId },
    });

    if (!exportRecord) {
      throw new NotFoundException('Export not found');
    }

    // Convert BigInt fields for JSON serialization
    return {
      ...exportRecord,
      fileSizeBytes: exportRecord.fileSizeBytes ? Number(exportRecord.fileSizeBytes) : null,
    };
  }

  async getDownloadUrl(organizationId: string, exportId: string) {
    const exportRecord = await this.findOne(organizationId, exportId);

    if (exportRecord.status !== 'completed') {
      throw new NotFoundException('Export not ready');
    }

    // TODO: In production, return S3 signed URL
    return {
      url: exportRecord.fileUrl,
      expiresAt: exportRecord.expiresAt,
    };
  }
}
