import { Injectable, Logger } from '@nestjs/common';
import * as cheerio from 'cheerio';
import { DirectoryLead, ScrapeOptions } from './yellowpages.service';

@Injectable()
export class BBBService {
  private readonly logger = new Logger(BBBService.name);
  private readonly baseUrl = 'https://www.bbb.org';
  private readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

  async scrape(options: ScrapeOptions): Promise<DirectoryLead[]> {
    const { keywords, location, maxResults = 50 } = options;
    const leads: DirectoryLead[] = [];
    
    try {
      const searchQuery = keywords.join(' ');
      const searchUrl = this.buildSearchUrl(searchQuery, location);
      
      this.logger.log(`Scraping BBB: ${searchQuery} in ${location}`);
      
      let page = 1;
      while (leads.length < maxResults && page <= 5) {
        const pageUrl = page === 1 ? searchUrl : `${searchUrl}&page=${page}`;
        const pageLeads = await this.scrapePage(pageUrl);
        
        if (pageLeads.length === 0) break;
        
        leads.push(...pageLeads);
        page++;
        
        // Rate limiting - wait between pages
        await this.delay(2000 + Math.random() * 1500);
      }
      
      this.logger.log(`Found ${leads.length} leads from BBB`);
      return leads.slice(0, maxResults);
    } catch (error) {
      this.logger.error('BBB scrape failed:', error);
      throw error;
    }
  }

  private buildSearchUrl(query: string, location: string): string {
    // BBB URL format: /search?find_text=restaurants&find_loc=Austin%2C%20TX
    const encodedQuery = encodeURIComponent(query);
    const encodedLocation = encodeURIComponent(location);
    return `${this.baseUrl}/search?find_text=${encodedQuery}&find_loc=${encodedLocation}`;
  }

  private async scrapePage(url: string): Promise<DirectoryLead[]> {
    const leads: DirectoryLead[] = [];
    
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': this.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });
      
      if (!response.ok) {
        this.logger.warn(`BBB returned ${response.status}`);
        return leads;
      }
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      // Parse business listings
      $('[data-testid="search-result"]').each((_, element) => {
        try {
          const $el = $(element);
          
          const name = $el.find('[data-testid="business-name"]').text().trim() ||
                       $el.find('.bds-h4 a').text().trim() ||
                       $el.find('h3 a').text().trim();
          
          if (!name) return;
          
          const lead: DirectoryLead = {
            name,
            category: $el.find('[data-testid="categories"]').text().trim() ||
                     $el.find('.bds-body span').first().text().trim(),
            address: this.extractAddress($el),
            phone: $el.find('[data-testid="phone"]').text().trim() ||
                   $el.find('a[href^="tel:"]').text().trim(),
            website: $el.find('[data-testid="website"]').attr('href') ||
                     $el.find('a[rel="noopener noreferrer"]').attr('href'),
            rating: this.extractBBBRating($el),
            sourceUrl: this.baseUrl + ($el.find('a').first().attr('href') || ''),
          };
          
          // Clean up phone number
          if (lead.phone) {
            lead.phone = lead.phone.replace(/\D/g, '').replace(/^(\d{3})(\d{3})(\d{4})$/, '($1) $2-$3');
          }
          
          leads.push(lead);
        } catch (err) {
          this.logger.warn('Failed to parse BBB listing:', err);
        }
      });

      // Alternative selectors for different BBB page layouts
      if (leads.length === 0) {
        $('.search-result-item, .result-item').each((_, element) => {
          try {
            const $el = $(element);
            const name = $el.find('.business-name, .result-name').text().trim();
            
            if (!name) return;
            
            leads.push({
              name,
              category: $el.find('.category, .business-category').text().trim(),
              address: $el.find('.address, .location').text().trim(),
              phone: $el.find('.phone, a[href^="tel:"]').text().trim(),
              website: $el.find('a[href*="http"]').not('[href*="bbb.org"]').attr('href'),
              sourceUrl: this.baseUrl + ($el.find('a').first().attr('href') || ''),
            });
          } catch (err) {
            this.logger.warn('Failed to parse BBB alt listing:', err);
          }
        });
      }
      
      return leads;
    } catch (error) {
      this.logger.error(`Failed to scrape BBB page ${url}:`, error);
      return leads;
    }
  }

  private extractAddress($el: cheerio.Cheerio<any>): string {
    const addressParts = [];
    
    const street = $el.find('[data-testid="address-line1"]').text().trim();
    const city = $el.find('[data-testid="address-line2"]').text().trim();
    
    if (street) addressParts.push(street);
    if (city) addressParts.push(city);
    
    if (addressParts.length === 0) {
      const fullAddress = $el.find('.address, .bds-body').text().trim();
      if (fullAddress) return fullAddress;
    }
    
    return addressParts.join(', ');
  }

  private extractBBBRating($el: cheerio.Cheerio<any>): number | undefined {
    // BBB uses letter grades (A+, A, B+, etc.) - convert to numeric
    const gradeElement = $el.find('[data-testid="rating"], .rating-letter');
    const grade = gradeElement.text().trim().toUpperCase();
    
    const gradeMap: Record<string, number> = {
      'A+': 5.0,
      'A': 4.5,
      'A-': 4.2,
      'B+': 4.0,
      'B': 3.5,
      'B-': 3.2,
      'C+': 3.0,
      'C': 2.5,
      'C-': 2.2,
      'D+': 2.0,
      'D': 1.5,
      'F': 1.0,
    };
    
    return gradeMap[grade];
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
