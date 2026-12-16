import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { extractSocialLinks } from '../../common/social-links';
import { extractEmails, rankEmails } from '../../common/email-extract';

/** Observable facts about a business's site, used by lead scoring. */
export interface WebsiteSignals {
  reachable: boolean;
  https: boolean;
  /** Has a responsive viewport meta tag. Missing = almost certainly not mobile-friendly. */
  mobileFriendly: boolean;
  /** Latest year in a © notice, if any. An old year suggests a neglected site. */
  copyrightYear?: number;
  /** Facebook/Meta pixel, Google Ads or TikTok pixel — they already pay for traffic. */
  hasAdPixel: boolean;
  hasAnalytics: boolean;
  /** Online booking/ordering already in place. */
  hasBooking: boolean;
  /** Site builder, when recognisable. */
  platform?: string;
}

export interface EnrichmentResult {
  emails: string[];
  phones: string[];
  socialLinks: Record<string, string>;
  summary?: string;
  niche?: string;
  source: 'regex' | 'openai' | 'combined' | 'web_search';
  pagesCrawled: string[];
  signals?: WebsiteSignals;
  raw?: any;
}

interface FetchedPage {
  url: string;
  html: string;
  text: string;
}

/** Pages that most often carry contact details. Ordered by usefulness. */
const CONTACT_PATH_PATTERNS = [
  /contact|get-?in-?touch|reach-?us|enquir|inquir/i,
  /about|who-?we-?are|our-?story/i,
  /team|staff|people|leadership|management|founder|owner/i,
  /impressum|imprint|legal-notice/i,
];
const MAX_EXTRA_PAGES = 3;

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
      const home = await this.fetchPage(websiteUrl);
      if (!home) {
        return { ...this.emptyResult(), signals: this.unreachableSignals(websiteUrl) };
      }

      // Emails sit on /contact or /about far more often than on the homepage.
      const extraUrls = this.findContactPages(home);
      const extraPages = (await Promise.all(extraUrls.map((u) => this.fetchPage(u)))).filter(
        (p): p is FetchedPage => p !== null,
      );
      const pages = [home, ...extraPages];

      const allHtml = pages.map((p) => p.html).join('\n');
      const allText = pages.map((p) => p.text).join('\n');

      const emails = rankEmails(extractEmails(allHtml, allText), websiteUrl);
      const phones = this.extractPhones(allText);
      const socialLinks = extractSocialLinks(allHtml, allText);
      const signals = this.detectSignals(home);
      const pagesCrawled = pages.map((p) => p.url);

      if (emails.length > 0 || !this.openai) {
        return { emails, phones, socialLinks, source: 'regex', pagesCrawled, signals };
      }

      // Nothing found by pattern: let the model read the text. Contact pages go
      // first so they survive truncation.
      const aiText = [...extraPages, home].map((p) => p.text).join('\n').slice(0, 12000);
      const ai = await this.extractWithAI(aiText);

      // Only keep AI emails that literally appear in the crawled text — a model
      // asked for an email will happily construct a plausible one.
      const haystack = allText.toLowerCase();
      const groundedEmails = ai.emails.filter((e) => haystack.includes(e.toLowerCase()));

      return {
        emails: rankEmails(groundedEmails, websiteUrl),
        phones: phones.length > 0 ? phones : ai.phones,
        socialLinks: { ...ai.socialLinks, ...socialLinks },
        summary: ai.summary,
        niche: ai.niche,
        source: 'combined',
        pagesCrawled,
        signals,
        raw: ai.raw,
      };
    } catch (error) {
      this.logger.error(`Enrichment failed for ${websiteUrl}:`, error);
      return this.emptyResult();
    }
  }

  // Returns both the raw markup and the stripped text. Social profiles and
  // mailto: links live in attributes, which tag-stripping would discard, so
  // extractors need the markup while the AI prompt wants readable text.
  private async fetchPage(url: string): Promise<FetchedPage | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LeadGenBot/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(10000),
        redirect: 'follow',
      });

      if (!response.ok) return null;
      const type = response.headers.get('content-type') || '';
      if (type && !type.includes('html')) return null;

      const html = (await response.text()).slice(0, 300000);
      const text = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#64;|&commat;/gi, '@')
        .replace(/\s+/g, ' ')
        .slice(0, 50000);

      // response.url is the post-redirect address, which is what relative links resolve against.
      return { url: response.url || url, html, text };
    } catch (error) {
      this.logger.debug(`Failed to fetch ${url}: ${(error as Error).message}`);
      return null;
    }
  }

  /** Same-site links whose path looks like a contact/about/team page. */
  private findContactPages(home: FetchedPage): string[] {
    let base: URL;
    try {
      base = new URL(home.url);
    } catch {
      return [];
    }
    const host = base.hostname.replace(/^www\./, '');

    const candidates = new Map<string, number>();
    for (const m of home.html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      let url: URL;
      try {
        url = new URL(m[1], base);
      } catch {
        continue;
      }
      if (!/^https?:$/.test(url.protocol)) continue;
      if (url.hostname.replace(/^www\./, '') !== host) continue;
      if (/\.(pdf|jpe?g|png|gif|svg|webp|zip|docx?)$/i.test(url.pathname)) continue;

      const linkText = m[2].replace(/<[^>]+>/g, ' ');
      const haystack = `${url.pathname} ${linkText}`;
      const rank = CONTACT_PATH_PATTERNS.findIndex((re) => re.test(haystack));
      if (rank === -1) continue;

      url.hash = '';
      const key = url.toString();
      if (key === home.url) continue;
      if (!candidates.has(key) || candidates.get(key)! > rank) candidates.set(key, rank);
    }

    return [...candidates.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, MAX_EXTRA_PAGES)
      .map(([url]) => url);
  }

  private extractPhones(text: string): string[] {
    const phoneRegex = /(?:\+?1[-.\s]?)?(?:\(?[0-9]{3}\)?[-.\s]?)?[0-9]{3}[-.\s]?[0-9]{4}/g;
    return [...new Set(text.match(phoneRegex) || [])];
  }

  private detectSignals(home: FetchedPage): WebsiteSignals {
    const html = home.html;
    const lower = html.toLowerCase();

    const years = [...home.text.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?((?:19|20)\d{2})/gi)]
      .map((m) => parseInt(m[1], 10))
      .filter((y) => y <= new Date().getFullYear());
    const copyrightYear = years.length ? Math.max(...years) : undefined;

    const platform =
      /wix\.com|wixstatic/.test(lower) ? 'wix'
      : /squarespace/.test(lower) ? 'squarespace'
      : /cdn\.shopify|shopify\.com/.test(lower) ? 'shopify'
      : /wp-content|wp-includes/.test(lower) ? 'wordpress'
      : /webflow/.test(lower) ? 'webflow'
      : /godaddy|websitebuilder/.test(lower) ? 'godaddy'
      : undefined;

    return {
      reachable: true,
      https: home.url.startsWith('https://'),
      mobileFriendly: /<meta[^>]+name=["']viewport["']/i.test(html),
      copyrightYear,
      hasAdPixel: /fbq\(|connect\.facebook\.net\/[^"']*fbevents|googleadservices|gtag\([^)]*['"]AW-|analytics\.tiktok\.com/.test(
        lower,
      ),
      hasAnalytics: /googletagmanager\.com|google-analytics\.com|gtag\(|plausible\.io|hotjar/.test(lower),
      hasBooking: /calendly|acuityscheduling|booksy|fresha|setmore|squareup\.com\/appointments|opentable|resy\.com|simplybook|vagaro|mindbody|book-?now|book an appointment|order online/.test(
        lower,
      ),
      platform,
    };
  }

  private unreachableSignals(url: string): WebsiteSignals {
    return {
      reachable: false,
      https: url.startsWith('https://'),
      mobileFriendly: false,
      hasAdPixel: false,
      hasAnalytics: false,
      hasBooking: false,
    };
  }

  private async extractWithAI(content: string): Promise<{
    emails: string[];
    phones: string[];
    socialLinks: Record<string, string>;
    summary?: string;
    niche?: string;
    raw?: any;
  }> {
    const empty = { emails: [], phones: [], socialLinks: {} };
    if (!this.openai) return empty;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You extract contact details from website text. Return a JSON object with:
- emails: array of email addresses that appear in the text (never invent one)
- phones: array of phone numbers that appear in the text
- socialLinks: object of {facebook, instagram, twitter, linkedin} URLs that appear in the text
- summary: 1-2 sentence description of the business
- niche: short business category/niche`,
          },
          { role: 'user', content: content },
        ],
        temperature: 0,
        max_tokens: 500,
      });

      const parsed = JSON.parse(response.choices[0]?.message?.content || '{}');
      const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

      return {
        emails: strings(parsed.emails),
        phones: strings(parsed.phones),
        socialLinks: parsed.socialLinks && typeof parsed.socialLinks === 'object' ? parsed.socialLinks : {},
        summary: typeof parsed.summary === 'string' ? parsed.summary : undefined,
        niche: typeof parsed.niche === 'string' ? parsed.niche : undefined,
        raw: { model: response.model, usage: response.usage },
      };
    } catch (error) {
      this.logger.error('AI extraction failed:', error);
      return empty;
    }
  }

  private emptyResult(): EnrichmentResult {
    return {
      emails: [],
      phones: [],
      socialLinks: {},
      source: 'regex',
      pagesCrawled: [],
    };
  }
}
