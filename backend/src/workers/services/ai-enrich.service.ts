import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

interface EnrichmentResult {
  emails: string[];
  phones: string[];
  socialLinks: Record<string, string>;
  summary?: string;
  niche?: string;
  score: number;
  source: 'regex' | 'openai' | 'combined';
  raw?: any;
}

@Injectable()
export class AIEnrichService {
  private readonly logger = new Logger(AIEnrichService.name);
  private openai: OpenAI | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async enrichFromWebsite(websiteUrl?: string): Promise<EnrichmentResult> {
    if (!websiteUrl) {
      return this.emptyResult();
    }

    try {
      // Fetch website content
      const content = await this.fetchWebsite(websiteUrl);
      if (!content) {
        return this.emptyResult();
      }

      // Extract with regex first (fast, free)
      const regexResult = this.extractWithRegex(content);

      // If we got good results, return them
      if (regexResult.emails.length > 0 || regexResult.phones.length > 0) {
        return {
          ...regexResult,
          score: this.calculateScore(regexResult),
          source: 'regex',
        };
      }

      // Fall back to AI if available and regex found nothing
      if (this.openai) {
        const aiResult = await this.extractWithAI(content);
        return {
          ...aiResult,
          source: 'openai',
        };
      }

      return regexResult;
    } catch (error) {
      this.logger.error(`Enrichment failed for ${websiteUrl}:`, error);
      return this.emptyResult();
    }
  }

  private async fetchWebsite(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LeadGenBot/1.0)',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return null;
      }

      const html = await response.text();
      // Strip HTML tags for text extraction
      return html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
                 .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
                 .replace(/<[^>]+>/g, ' ')
                 .replace(/\s+/g, ' ')
                 .slice(0, 50000);
    } catch (error) {
      this.logger.warn(`Failed to fetch ${url}:`, error);
      return null;
    }
  }

  private extractWithRegex(content: string): EnrichmentResult {
    // Email extraction
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = [...new Set(content.match(emailRegex) || [])].filter(
      (e) => !e.includes('example') && !e.includes('test') && !e.includes('wixpress'),
    );

    // Phone extraction (various formats)
    const phoneRegex = /(?:\+?1[-.\s]?)?(?:\(?[0-9]{3}\)?[-.\s]?)?[0-9]{3}[-.\s]?[0-9]{4}/g;
    const phones = [...new Set(content.match(phoneRegex) || [])];

    // Social links
    const socialLinks: Record<string, string> = {};

    const fbMatch = content.match(/(?:facebook\.com|fb\.com)\/[a-zA-Z0-9._-]+/i);
    if (fbMatch) socialLinks.facebook = `https://${fbMatch[0]}`;

    const igMatch = content.match(/instagram\.com\/[a-zA-Z0-9._-]+/i);
    if (igMatch) socialLinks.instagram = `https://${igMatch[0]}`;

    const twMatch = content.match(/(?:twitter\.com|x\.com)\/[a-zA-Z0-9._-]+/i);
    if (twMatch) socialLinks.twitter = `https://${twMatch[0]}`;

    const liMatch = content.match(/linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._-]+/i);
    if (liMatch) socialLinks.linkedin = `https://${liMatch[0]}`;

    return {
      emails,
      phones,
      socialLinks,
      score: this.calculateScore({ emails, phones, socialLinks }),
      source: 'regex',
    };
  }

  private async extractWithAI(content: string): Promise<EnrichmentResult> {
    if (!this.openai) {
      return this.emptyResult();
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are a data extraction assistant. Extract contact info from website content.
Return JSON with:
- emails: array of email addresses
- phones: array of phone numbers
- socialLinks: {facebook, instagram, twitter, linkedin} URLs
- summary: 1-2 sentence business description
- niche: business category/niche

Only return valid JSON, no other text.`,
          },
          {
            role: 'user',
            content: `Extract contact info:\n\n${content.slice(0, 5000)}`,
          },
        ],
        temperature: 0.1,
        max_tokens: 500,
      });

      const text = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(text);

      return {
        emails: parsed.emails || [],
        phones: parsed.phones || [],
        socialLinks: parsed.socialLinks || {},
        summary: parsed.summary,
        niche: parsed.niche,
        score: this.calculateScore(parsed),
        source: 'openai',
        raw: response,
      };
    } catch (error) {
      this.logger.error('AI extraction failed:', error);
      return this.emptyResult();
    }
  }

  private calculateScore(data: Partial<EnrichmentResult>): number {
    let score = 50;

    if (data.emails && data.emails.length > 0) score += 20;
    if (data.phones && data.phones.length > 0) score += 15;
    if (data.socialLinks) {
      score += Object.keys(data.socialLinks).length * 3;
    }

    return Math.min(100, score);
  }

  private emptyResult(): EnrichmentResult {
    return {
      emails: [],
      phones: [],
      socialLinks: {},
      score: 50,
      source: 'regex',
    };
  }
}
