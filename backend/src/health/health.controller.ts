import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  /**
   * Liveness check for the platform. Deliberately unauthenticated.
   *
   * By default it does NOT touch the database: platform health checks run every
   * few seconds, and querying Neon on each one keeps the branch awake 24/7 and
   * burns the free-tier compute quota. Pass ?db=1 to check the database too.
   */
  @Get()
  async check(@Query('db') db?: string) {
    const startedAt = Date.now();
    const base = {
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    if (db !== '1' && db !== 'true') {
      return { status: 'ok', ...base };
    }

    let database = 'down';
    try {
      // Retry once: a suspended branch can lose the first attempt while waking.
      await this.prisma.withRetry(() => this.prisma.$queryRaw`SELECT 1`);
      database = 'up';
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      latencyMs: Date.now() - startedAt,
      ...base,
    };
  }
}
