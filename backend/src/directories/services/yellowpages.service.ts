import { Injectable, Logger } from '@nestjs/common';
import * as cheerio from 'cheerio';

export interface DirectoryLead {
  name: string;
  category?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  sourceId?: string;
  sourceUrl?: string;
  rawData?: any;
}

export interface ScrapeOptions {
  keywords: string[];
  location: string;
  maxResults?: number;
  filters?: Record<string, any>;
}

@Injectable()
export class YellowPagesService {
  private readonly logger = new Logger(YellowPagesService.name);
  private readonly baseUrl = 'https://www.yellowpages.com';
  private readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

  async scrape(options: ScrapeOptions): Promise<DirectoryLead[]> {
    const { keywords, location, maxResults = 50 } = options;
    const leads: DirectoryLead[] = [];
    
    try {
      const searchQuery = keywords.join(' ');
      const searchUrl = this.buildSearchUrl(searchQuery, location);
      
      this.logger.log(`Scraping Yellow Pages: ${searchQuery} in ${location}`);
      
      let page = 1;
      while (leads.length < maxResults && page <= 5) {
        const pageUrl = page === 1 ? searchUrl : `${searchUrl}&page=${page}`;
        const pageLeads = await this.scrapePage(pageUrl);
        
        if (pageLeads.length === 0) break;
        
        leads.push(...pageLeads);
        page++;
        
        // Rate limiting - wait between pages
        await this.delay(1500 + Math.random() * 1000);
      }
      
      this.logger.log(`Found ${leads.length} leads from Yellow Pages`);
      return leads.slice(0, maxResults);
    } catch (error) {
      this.logger.error('Yellow Pages scrape failed:', error);
      throw error;
    }
  }

  private buildSearchUrl(query: string, location: string): string {
    const encodedQuery = encodeURIComponent(query);
    const encodedLocation = encodeURIComponent(location);
    return `${this.baseUrl}/search?search_terms=${encodedQuery}&geo_location_terms=${encodedLocation}`;
  }

  private async scrapePage(url: string): Promise<DirectoryLead[]> {
    const leads: DirectoryLead[] = [];
    
    try {
      this.logger.log(`Fetching: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
          'Sec-Ch-Ua-Mobile': '?0',
          'Sec-Ch-Ua-Platform': '"Windows"',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'Upgrade-Insecure-Requests': '1',
        },
      });
      
      this.logger.log(`Response status: ${response.status}`);
      
      if (!response.ok) {
        this.logger.warn(`Yellow Pages returned ${response.status} - site may be blocking automated requests`);
        // Return empty for now - would need proxy/headless browser for production
        return leads;
      }
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      // Parse listing cards
      $('.result').each((_, element) => {
        try {
          const $el = $(element);
          
          const name = $el.find('.business-name span').text().trim() || 
                       $el.find('a.business-name').text().trim();
          
          if (!name) return;
          
          const lead: DirectoryLead = {
            name,
            category: $el.find('.categories a').first().text().trim(),
            address: this.extractAddress($el),
            phone: $el.find('.phones.phone').text().trim() || 
                   $el.find('[data-phone]').attr('data-phone'),
            website: $el.find('a.track-visit-website').attr('href'),
            rating: this.extractRating($el),
            reviewCount: this.extractReviewCount($el),
            sourceId: $el.attr('data-analytics') || undefined,
            sourceUrl: this.baseUrl + ($el.find('a.business-name').attr('href') || ''),
          };
          
          leads.push(lead);
        } catch (err) {
          this.logger.warn('Failed to parse listing:', err);
        }
      });
      
      return leads;
    } catch (error) {
      this.logger.error(`Failed to scrape page ${url}:`, error);
      return leads;
    }
  }

  private extractAddress($el: cheerio.Cheerio<any>): string {
    const street = $el.find('.street-address').text().trim();
    const locality = $el.find('.locality').text().trim();
    return [street, locality].filter(Boolean).join(', ');
  }

  private extractRating($el: cheerio.Cheerio<any>): number | undefined {
    const ratingClass = $el.find('.result-rating').attr('class');
    if (ratingClass) {
      const match = ratingClass.match(/rating-(\d)/);
      if (match) return parseInt(match[1], 10);
    }
    return undefined;
  }

  private extractReviewCount($el: cheerio.Cheerio<any>): number | undefined {
    const reviewText = $el.find('.count').text().trim();
    if (reviewText) {
      const match = reviewText.match(/\((\d+)\)/);
      if (match) return parseInt(match[1], 10);
    }
    return undefined;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
