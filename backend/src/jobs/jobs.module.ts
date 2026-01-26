import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { CreditsModule } from '../credits/credits.module';
import { QUEUES } from '../workers/queues';

@Module({
  imports: [
    CreditsModule,
    BullModule.registerQueue({
      name: QUEUES.SCRAPE,
    }),
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
