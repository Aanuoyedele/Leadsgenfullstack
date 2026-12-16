import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface HunterContact {
  email: string;
  firstName?: string;
  lastName?: string;
  position?: string;
  /** personal | generic */
  type?: string;
  confidence?: number;
}

const BASE = 'https://api.hunter.io/v2';

/**
 * Hunter.io: named people and their work emails for a company domain. Used
 * during enrichment when the website crawl found no personal address. Each
 * call spends a Hunter credit, so it runs at most once per lead and only when
 * HUNTER_API_KEY is set.
 *
 * API key: https://hunter.io/api-keys (free plan includes monthly searches).
 */
@Injectable()
export class HunterService {
  private readonly logger = new Logger(HunterService.name);
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('HUNTER_API_KEY') || '';
  }

  get enabled(): boolean {
    return !!this.apiKey;
  }

  /** People Hunter knows at this domain, best first. */
  async domainSearch(domain: string): Promise<HunterContact[]> {
    if (!this.enabled) return [];
    const data = await this.call(`/domain-search?domain=${encodeURIComponent(domain)}&limit=10`);
    const emails: any[] = data?.data?.emails ?? [];
    return emails
      .map((e) => ({
        email: String(e.value).toLowerCase(),
        firstName: e.first_name ?? undefined,
        lastName: e.last_name ?? undefined,
        position: e.position ?? undefined,
        type: e.type ?? undefined,
        confidence: e.confidence ?? undefined,
      }))
      .sort((a, b) => (b.type === 'personal' ? 1 : 0) - (a.type === 'personal' ? 1 : 0) || (b.confidence ?? 0) - (a.confidence ?? 0));
  }

  /** A specific person's address, e.g. a director from Companies House. */
  async emailFinder(domain: string, fullName: string): Promise<HunterContact | null> {
    if (!this.enabled) return null;
    const data = await this.call(
      `/email-finder?domain=${encodeURIComponent(domain)}&full_name=${encodeURIComponent(fullName)}`,
    );
    const d = data?.data;
    if (!d?.email) return null;
    return {
      email: String(d.email).toLowerCase(),
      firstName: d.first_name ?? undefined,
      lastName: d.last_name ?? undefined,
      position: d.position ?? undefined,
      type: 'personal',
      confidence: d.score ?? undefined,
    };
  }

  private async call(path: string): Promise<any> {
    try {
      const sep = path.includes('?') ? '&' : '?';
      const res = await fetch(`${BASE}${path}${sep}api_key=${encodeURIComponent(this.apiKey)}`);
      if (!res.ok) {
        // Out of credits or a bad key should not fail the whole enrichment.
        this.logger.warn(`Hunter ${path.split('?')[0]} returned HTTP ${res.status}`);
        return null;
      }
      return res.json();
    } catch (err) {
      this.logger.warn(`Hunter request failed: ${(err as Error).message}`);
      return null;
    }
  }
}
