import { Injectable, Module } from '@nestjs/common';
import { CompaniesHouseService } from './companies-house.service';
import { AbnLookupService } from './abn-lookup.service';
import { FoursquareService } from './foursquare.service';
import { HunterService } from './hunter.service';
import { LeadSource } from './source.types';

export const API_SOURCES = ['companies_house', 'abn_lookup', 'foursquare'] as const;
export type ApiSourceId = (typeof API_SOURCES)[number];

@Injectable()
export class LeadSourceRegistry {
  constructor(
    private companiesHouse: CompaniesHouseService,
    private abnLookup: AbnLookupService,
    private foursquare: FoursquareService,
  ) {}

  isApiSource(source: string): source is ApiSourceId {
    return (API_SOURCES as readonly string[]).includes(source);
  }

  get(source: ApiSourceId): LeadSource {
    switch (source) {
      case 'companies_house':
        return this.companiesHouse;
      case 'abn_lookup':
        return this.abnLookup;
      case 'foursquare':
        return this.foursquare;
    }
  }
}

@Module({
  providers: [CompaniesHouseService, AbnLookupService, FoursquareService, HunterService, LeadSourceRegistry],
  exports: [LeadSourceRegistry, HunterService],
})
export class SourcesModule {}
