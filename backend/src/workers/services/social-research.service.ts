import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { classifySocialUrl, SocialLinks, SocialPlatform } from '../../common/social-links';

export interface ResearchedLink {
  platform: SocialPlatform;
  url: string;
  /**
   * verified   — we fetched the page and the business name appears on it
   * unverified — the URL came from a real search result but the platform
   *              blocked our check (Instagram does this aggressively)
   */
  confidence: 'verified' | 'unverified';
}

export interface ResearchResult {
  links: ResearchedLink[];
  /** Populated when research could not run at all. */
  skippedReason?: string;
}

interface ResearchInput {
  name: string;
  address?: string | null;
  category?: string | null;
}

@Injectable()
export class SocialResearchService {
  private readonly logger = new Logger(SocialResearchService.name);
  private openai: OpenAI | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  get isEnabled(): boolean {
    return this.openai !== null;
  }

  /**
   * Finds social profiles for a business that has no website.
   *
   * Grounding is the whole point here. The model is given a web-search tool and
   * is only ever trusted to *relay* URLs that appeared in search results — every
   * returned URL is then re-checked against the platform patterns and, where the
   * platform allows it, fetched to confirm the business name is on the page.
   * A model asked to recall handles from memory would simply invent plausible
   * ones, which is worse than returning nothing.
   */
  async research(input: ResearchInput): Promise<ResearchResult> {
    if (!this.openai) {
      return {
        links: [],
        skippedReason: 'OPENAI_API_KEY is not configured — social research is disabled.',
      };
    }

    const query = [input.name, input.category, input.address].filter(Boolean).join(', ');

    let candidates: string[] = [];
    try {
      candidates = await this.searchForProfiles(query);
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : 'unknown';
      this.logger.warn(`Social research failed for "${input.name}": ${message}`);
      return { links: [], skippedReason: message };
    }

    const links: ResearchedLink[] = [];
    const seen = new Set<SocialPlatform>();

    for (const candidate of candidates) {
      const classified = classifySocialUrl(candidate);
      if (!classified || seen.has(classified.platform)) continue;

      const confidence = await this.verify(classified.url, input.name);
      seen.add(classified.platform);
      links.push({ ...classified, confidence });
    }

    return { links };
  }

  private async searchForProfiles(query: string): Promise<string[]> {
    const response = await this.openai!.responses.create({
      model: 'gpt-4o',
      tools: [{ type: 'web_search' }],
      input:
        `Find the official social media profiles for this business: ${query}.\n\n` +
        'Search the web. Return ONLY a JSON array of profile URLs you actually ' +
        'found in search results, e.g. ["https://instagram.com/handle"]. ' +
        'Include Instagram, Facebook, TikTok, LinkedIn, X or WhatsApp profile ' +
        'URLs that belong to this exact business. ' +
        'Do NOT guess or construct URLs. If you find none, return []. ' +
        'No prose, no code fences — just the JSON array.',
    });

    const text = (response.output_text || '').trim();
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return [];

    try {
      const parsed = JSON.parse(match[0]);
      return Array.isArray(parsed) ? parsed.filter((u) => typeof u === 'string') : [];
    } catch {
      return [];
    }
  }

  /**
   * Fetches the profile and looks for the business name. Platforms that gate
   * anonymous access (Instagram in particular) return a login wall, so a failed
   * check is reported as `unverified` rather than treated as a rejection.
   */
  private async verify(url: string, businessName: string): Promise<'verified' | 'unverified'> {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LeadGenBot/1.0)' },
        signal: AbortSignal.timeout(8000),
        redirect: 'follow',
      });

      if (!response.ok) return 'unverified';

      const body = (await response.text()).toLowerCase();
      const tokens = businessName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 3);

      if (tokens.length === 0) return 'unverified';

      const hits = tokens.filter((t) => body.includes(t)).length;
      return hits / tokens.length >= 0.5 ? 'verified' : 'unverified';
    } catch {
      return 'unverified';
    }
  }

  /** Flattens to the {platform: url} shape stored on LeadEnrichment.socialLinks. */
  static toSocialLinks(links: ResearchedLink[]): SocialLinks {
    const out: SocialLinks = {};
    for (const link of links) out[link.platform] = link.url;
    return out;
  }
}
