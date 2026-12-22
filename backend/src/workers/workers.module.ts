import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUES } from './queues';
import { ScrapeProcessor } from './processors/scrape.processor';
import { EnrichProcessor } from './processors/enrich.processor';
import { ExportProcessor } from './processors/export.processor';
import { GooglePlacesService } from './services/google-places.service';
import { AIEnrichService } from './services/ai-enrich.service';
import { SocialResearchService } from './services/social-research.service';
import { BusinessResearchService } from './services/business-research.service';
import { EmailVerifyService } from './services/email-verify.service';
import { CreditsModule } from '../credits/credits.module';
import { DirectoriesModule } from '../directories/directories.module';
import { SourcesModule } from '../sources/sources.module';

@Module({
  imports: [
    CreditsModule,
    DirectoriesModule,
    SourcesModule,
    BullModule.registerQueue(
      { name: QUEUES.SCRAPE },
      { name: QUEUES.ENRICH },
      { name: QUEUES.EXPORT },
    ),
  ],
  providers: [
    ScrapeProcessor,
    EnrichProcessor,
    ExportProcessor,
    GooglePlacesService,
    AIEnrichService,
    SocialResearchService,
    BusinessResearchService,
    EmailVerifyService,
  ],
  exports: [GooglePlacesService, AIEnrichService, SocialResearchService],
})
export class WorkersModule {}
