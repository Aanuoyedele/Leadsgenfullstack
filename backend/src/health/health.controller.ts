import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  /**
   * Render pings this to decide whether the instance is live, and any hit here
   * also wakes a free-tier instance that has spun down. Deliberately unauthenticated.
   */
  @Get()
  async check() {
    const startedAt = Date.now();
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
      uptimeSeconds: Math.round(process.uptime()),
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    };
  }
}
