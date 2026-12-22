import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
    });
  }

  /**
   * Serverless Postgres (Neon) suspends when idle and takes a few seconds to
   * wake, which makes the first connect fail. Retry with backoff, and never let
   * a cold database abort startup — otherwise the host just crash-loops while
   * the database is busy waking up.
   */
  private keepAlive?: NodeJS.Timeout;

  /**
   * Optional ping that stops Neon suspending the branch after ~5 idle minutes.
   *
   * OFF by default: a ping every 4 minutes keeps the compute running 24/7,
   * which uses up Neon's free monthly compute hours. withRetry() already
   * handles the few-second wake-up after a quiet spell. Set DB_KEEPALIVE=true
   * only on a paid plan where always-on compute is wanted.
   */
  private startKeepAlive() {
    if (process.env.DB_KEEPALIVE !== 'true') return;
    const intervalMs = 4 * 60 * 1000;
    this.keepAlive = setInterval(() => {
      this.$queryRaw`SELECT 1`.catch((error) => {
        const message = error instanceof Error ? error.message.split('\n')[0] : 'unknown';
        this.logger.warn(`Keep-alive ping failed: ${message}`);
      });
    }, intervalMs);

    // Don't hold the event loop open on shutdown.
    this.keepAlive.unref?.();
  }

  /**
   * Runs a query, retrying once on a transient connection error. Covers the case
   * where the branch suspended between requests and the first attempt loses the
   * race with the wake-up.
   */
  async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const transient =
        message.includes("Can't reach database server") ||
        message.includes('Connection closed') ||
        message.includes('Timed out');

      if (!transient) throw error;

      this.logger.warn('Transient database error — retrying once after wake.');
      return operation();
    }
  }

  async onModuleInit() {
    const maxAttempts = 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.$connect();
        this.logger.log('📦 Prisma connected to database');
        this.startKeepAlive();
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message.split('\n')[0] : 'unknown error';

        if (attempt === maxAttempts) {
          this.logger.error(
            `Database unreachable after ${maxAttempts} attempts (${message}). ` +
              'Starting anyway — /health will report database:down until it recovers.',
          );
          // Keep pinging: the branch may come back without a restart.
          this.startKeepAlive();
          return;
        }

        const delayMs = 2000 * attempt;
        this.logger.warn(
          `Database connect attempt ${attempt}/${maxAttempts} failed (${message}). ` +
            `Retrying in ${delayMs}ms — the instance may be waking.`,
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  async onModuleDestroy() {
    if (this.keepAlive) clearInterval(this.keepAlive);
    await this.$disconnect();
  }

  // Helper for tenant-scoped queries
  forOrganization(organizationId: string) {
    return {
      where: { organizationId },
    };
  }
}
