import { Injectable, Logger } from '@nestjs/common';
import { YellowPagesService, DirectoryLead, ScrapeOptions } from './yellowpages.service';
import { BBBService } from './bbb.service';

export type DataSource = 'google_places' | 'yellowpages' | 'bbb';

export interface DirectoryScraperInterface {
  scrape(options: ScrapeOptions): Promise<DirectoryLead[]>;
}

@Injectable()
export class DirectoryFactoryService {
  private readonly logger = new Logger(DirectoryFactoryService.name);

  constructor(
    private yellowPagesService: YellowPagesService,
    private bbbService: BBBService,
  ) {}

  /**
   * Get the appropriate scraper service based on source
   */
  getScraper(source: DataSource): DirectoryScraperInterface | null {
    switch (source) {
      case 'yellowpages':
        return this.yellowPagesService;
      case 'bbb':
        return this.bbbService;
      case 'google_places':
        // Google Places is handled by the existing PlacesService
        return null;
      default:
        this.logger.warn(`Unknown source: ${source}`);
        return null;
    }
  }

  /**
   * Check if source is a directory (vs Google Places)
   */
  isDirectorySource(source: string): boolean {
    return ['yellowpages', 'bbb'].includes(source);
  }

  /**
   * Get all available sources
   */
  getAvailableSources(): { value: DataSource; label: string; description: string }[] {
    return [
      {
        value: 'google_places',
        label: 'Google Maps',
        description: 'Business listings from Google Maps with rich data',
      },
      {
        value: 'yellowpages',
        label: 'Yellow Pages',
        description: 'Traditional business directory with phone numbers',
      },
      {
        value: 'bbb',
        label: 'Better Business Bureau',
        description: 'Accredited businesses with trust ratings',
      },
    ];
  }

  /**
   * Scrape from a directory source
   */
  async scrapeDirectory(source: DataSource, options: ScrapeOptions): Promise<DirectoryLead[]> {
    const scraper = this.getScraper(source);
    
    if (!scraper) {
      throw new Error(`No scraper available for source: ${source}`);
    }
    
    this.logger.log(`Starting ${source} scrape for: ${options.keywords.join(', ')} in ${options.location}`);
    
    const leads = await scraper.scrape(options);
    
    this.logger.log(`${source} scrape completed: ${leads.length} leads found`);
    
    return leads;
  }
}
