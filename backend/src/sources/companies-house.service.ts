import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntityType } from '../common/compliance';
import { sicCodesForKeywords } from './sic-codes';
import { DecisionMaker, LeadSource, SourceLead, SourceSearchOptions, sleep } from './source.types';

const BASE = 'https://api.company-information.service.gov.uk';
const PAGE_SIZE = 100;
/** Hard ceiling on pages walked per job (100 companies each). */
const MAX_PAGES = 20;
/** Limit is 600 requests per 5 minutes; this keeps well under it. */
const REQUEST_GAP_MS = 550;

/**
 * UK Companies House: newly incorporated companies filtered by industry (SIC)
 * and registered-office location, with their current directors.
 *
 * Free API key: https://developer.company-information.service.gov.uk/
 * Sent as the username of HTTP Basic auth with an empty password.
 */
@Injectable()
export class CompaniesHouseService implements LeadSource {
  private readonly logger = new Logger(CompaniesHouseService.name);
  private readonly apiKey: string;
  readonly needsContactMatch = true;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('COMPANIES_HOUSE_API_KEY') || '';
  }

  assertConfigured(): void {
    if (!this.apiKey) {
      throw new Error(
        'COMPANIES_HOUSE_API_KEY is not set. Get a free key at ' +
          'https://developer.company-information.service.gov.uk/ and add it to backend/.env.',
      );
    }
  }

  private async get(path: string): Promise<any> {
    const auth = Buffer.from(`${this.apiKey}:`).toString('base64');
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Basic ${auth}` } });
      if (res.status === 429) {
        // Rate-limited: the window is 5 minutes, so back off generously.
        await sleep(30_000);
        continue;
      }
      if (res.status === 404) return null;
      if (res.status === 401) throw new Error('Companies House rejected the API key (401).');
      if (!res.ok) throw new Error(`Companies House ${path} failed: HTTP ${res.status}`);
      return res.json();
    }
    throw new Error('Companies House rate limit kept failing after retries.');
  }

  async *search(options: SourceSearchOptions): AsyncGenerator<SourceLead[]> {
    this.assertConfigured();

    const sic = sicCodesForKeywords(options.keywords);
    if (sic.length === 0) {
      throw new Error(
        `Could not map "${options.keywords.join(', ')}" to UK industry codes. ` +
          'Use a common category (e.g. restaurants, plumbers, dentists) or enter 5-digit SIC codes.',
      );
    }

    const days = options.incorporatedWithinDays ?? 90;
    const from = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

    for (let page = 0; page < MAX_PAGES; page++) {
      const params = new URLSearchParams({
        company_status: 'active',
        incorporated_from: from,
        size: String(PAGE_SIZE),
        start_index: String(page * PAGE_SIZE),
      });
      if (options.location.trim()) params.set('location', options.location.trim());
      sic.forEach((code) => params.append('sic_codes', code));

      const data = await this.get(`/advanced-search/companies?${params.toString()}`);
      const items: any[] = data?.items ?? [];
      if (items.length === 0) return;

      // Newest first: brand-new companies are the ones still without a website.
      items.sort((a, b) => String(b.date_of_creation).localeCompare(String(a.date_of_creation)));

      const batch: SourceLead[] = [];
      for (const item of items) {
        await sleep(REQUEST_GAP_MS);
        const directors = await this.directors(item.company_number).catch((err) => {
          this.logger.warn(`Officers lookup failed for ${item.company_number}: ${err.message}`);
          return [] as DecisionMaker[];
        });
        batch.push(this.toLead(item, directors));
      }
      yield batch;

      if (items.length < PAGE_SIZE) return;
      await sleep(REQUEST_GAP_MS);
    }
  }

  private async directors(companyNumber: string): Promise<DecisionMaker[]> {
    const data = await this.get(`/company/${encodeURIComponent(companyNumber)}/officers?items_per_page=20`);
    return (data?.items ?? [])
      .filter((o: any) => !o.resigned_on && /director|member/i.test(o.officer_role ?? ''))
      .slice(0, 5)
      .map((o: any) => ({
        name: formatOfficerName(o.name),
        role: humanRole(o.officer_role),
        appointedOn: o.appointed_on,
      }));
  }

  private toLead(item: any, directors: DecisionMaker[]): SourceLead {
    const a = item.registered_office_address ?? {};
    const address = [a.address_line_1, a.address_line_2, a.locality, a.region, a.postal_code]
      .filter(Boolean)
      .join(', ');

    return {
      name: titleCase(item.company_name),
      sourceId: item.company_number,
      sourceUrl: `https://find-and-update.company-information.service.gov.uk/company/${item.company_number}`,
      category: (item.sic_codes ?? []).join(', ') || undefined,
      address: address || undefined,
      postcode: a.postal_code,
      entityType: entityTypeFromCompanyType(item.company_type),
      registrationNumber: item.company_number,
      incorporatedOn: item.date_of_creation,
      decisionMakers: directors,
      rawData: item,
    };
  }
}

function entityTypeFromCompanyType(type?: string): EntityType {
  if (!type) return 'other';
  // Limited partnerships are not corporate bodies, so PECR treats them as individuals.
  if (/partnership/.test(type) && type !== 'llp') return 'partnership';
  return 'company';
}

/** "SMITH, John Michael" -> "John Michael Smith". */
function formatOfficerName(raw?: string): string {
  if (!raw) return '';
  const [surname, rest] = raw.split(',').map((s) => s.trim());
  return titleCase(rest ? `${rest} ${surname}` : surname);
}

function humanRole(role?: string): string | undefined {
  if (!role) return undefined;
  return role.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function titleCase(s?: string): string {
  if (!s) return '';
  return s
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\bLtd\b/g, 'Ltd')
    .replace(/\b(Plc|Llp)\b/g, (m) => m.toUpperCase());
}
