import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';

// Core Modules
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrganizationsModule } from './organizations/organizations.module';

// Feature Modules
import { JobsModule } from './jobs/jobs.module';
import { LeadsModule } from './leads/leads.module';
import { ExportsModule } from './exports/exports.module';
import { BillingModule } from './billing/billing.module';
import { CreditsModule } from './credits/credits.module';

// Workers
import { WorkersModule } from './workers/workers.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // BullMQ Queues (Upstash Redis with TLS)
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        tls: process.env.REDIS_HOST?.includes('upstash') ? {} : undefined,
      },
    }),

    // Core
    HealthModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    OrganizationsModule,

    // Features
    JobsModule,
    LeadsModule,
    ExportsModule,
    BillingModule,
    CreditsModule,

    // Workers
    WorkersModule,
  ],
})
export class AppModule {}
