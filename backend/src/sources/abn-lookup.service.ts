import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntityType } from '../common/compliance';
import { LeadSource, SourceLead, SourceSearchOptions, sleep } from './source.types';

const BASE = 'https://abr.business.gov.au/json';
const MAX_RESULTS = 200;

const STATES = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'];
const CITY_STATE: Record<string, string> = {
  sydney: 'NSW', newcastle: 'NSW', wollongong: 'NSW',
  melbourne: 'VIC', geelong: 'VIC', ballarat: 'VIC',
  brisbane: 'QLD', 'gold coast': 'QLD', 'sunshine coast': 'QLD', cairns: 'QLD', townsville: 'QLD',
  perth: 'WA', adelaide: 'SA', hobart: 'TAS', launceston: 'TAS',
  canberra: 'ACT', darwin: 'NT',
  'new south wales': 'NSW', victoria: 'VIC', queensland: 'QLD', 'western australia': 'WA',
  'south australia': 'SA', tasmania: 'TAS', 'northern territory': 'NT',
};

/**
 * Australian Business Register (ABN Lookup): businesses whose registered
 * names contain the keyword, narrowed to a state or postcode, with legal
 * form and registration date from the ABN record.
 *
 * Free GUID: https://abr.business.gov.au/Tools/WebServicesAgreement
 * (the GUID arrives by email).
 */
@Injectable()
export class AbnLookupService implements LeadSource {
  private readonly logger = new Logger(AbnLookupService.name);
  private readonly guid: string;
  readonly needsContactMatch = true;

  constructor(config: ConfigService) {
    this.guid = config.get<string>('ABN_LOOKUP_GUID') || '';
  }

  assertConfigured(): void {
    if (!this.guid) {
      throw new Error(
        'ABN_LOOKUP_GUID is not set. Register free at ' +
          'https://abr.business.gov.au/Tools/WebServicesAgreement and add the emailed GUID to backend/.env.',
      );
    }
  }

  /** The JSON service always answers JSONP ("callback({...})"). */
  private async get(path: string): Promise<any> {
    const res = await fetch(`${BASE}/${path}&guid=${encodeURIComponent(this.guid)}`);
    if (!res.ok) throw new Error(`ABN Lookup ${path.split('?')[0]} failed: HTTP ${res.status}`);
    const text = await res.text();
    const json = text.slice(text.indexOf('(') + 1, text.lastIndexOf(')'));
    const data = JSON.parse(json);
    if (data.Message && /guid/i.test(data.Message)) {
      throw new Error(`ABN Lookup rejected the GUID: ${data.Message}`);
    }
    return data;
  }

  async *search(options: SourceSearchOptions): AsyncGenerator<SourceLead[]> {
    this.assertConfigured();

    const { state, postcode } = parseLocation(options.location);
    const cutoff = options.incorporatedWithinDays
      ? Date.now() - options.incorporatedWithinDays * 86_400_000
      : null;
    const seen = new Set<string>();

    for (const keyword of options.keywords) {
      for (const term of searchTerms(keyword)) {
        const data = await this.get(
          `MatchingNames.aspx?name=${encodeURIComponent(term)}&maxResults=${MAX_RESULTS}`,
        );
        const names: any[] = (data.Names ?? []).filter(
          (n: any) =>
            n.IsCurrent !== false &&
            (!state || n.State === state) &&
            (!postcode || n.Postcode === postcode) &&
            !seen.has(n.Abn),
        );

        const batch: SourceLead[] = [];
        for (const match of names) {
          seen.add(match.Abn);
          await sleep(250);
          const details = await this.get(`AbnDetails.aspx?abn=${match.Abn}`).catch((err) => {
            this.logger.warn(`ABN details failed for ${match.Abn}: ${err.message}`);
            return null;
          });
          if (details && details.AbnStatus && details.AbnStatus !== 'Active') continue;

          const registered = details?.AbnStatusEffectiveFrom;
          if (cutoff && registered && Date.parse(registered) < cutoff) continue;

          batch.push(this.toLead(match, details, keyword));
          if (batch.length >= 20) {
            yield batch.splice(0);
          }
        }
        if (batch.length) yield batch;
      }
    }
  }

  private toLead(match: any, details: any, keyword: string): SourceLead {
    // A registered business name is the trading name people search for; the
    // entity name is the legal owner (often a person for sole traders).
    const tradingName = details?.BusinessName?.[0] || match.Name || details?.EntityName;
    return {
      name: tradingName,
      sourceId: match.Abn,
      sourceUrl: `https://abr.business.gov.au/ABN/View?abn=${match.Abn}`,
      category: keyword,
      address: [match.State, match.Postcode, 'Australia'].filter(Boolean).join(' '),
      postcode: match.Postcode,
      entityType: entityType(details?.EntityTypeCode, details?.EntityTypeName),
      registrationNumber: `ABN ${match.Abn}`,
      incorporatedOn: details?.AbnStatusEffectiveFrom || undefined,
      // For sole traders the entity name is the owner, which is the person to contact.
      decisionMakers:
        details?.EntityTypeCode === 'IND' && details?.EntityName
          ? [{ name: details.EntityName, role: 'Owner' }]
          : [],
      rawData: { match, details },
    };
  }
}

function entityType(code?: string, name?: string): EntityType {
  if (code === 'IND') return 'sole_trader';
  const n = (name || '').toLowerCase();
  if (n.includes('partnership')) return 'partnership';
  if (n.includes('trust')) return 'trust';
  if (n.includes('company')) return 'company';
  return 'other';
}

function parseLocation(location: string): { state?: string; postcode?: string } {
  const lower = location.toLowerCase();
  const postcode = location.match(/\b\d{4}\b/)?.[0];
  const stateToken = STATES.find((s) => new RegExp(`\\b${s}\\b`, 'i').test(location));
  if (stateToken) return { state: stateToken, postcode };
  const city = Object.keys(CITY_STATE).find((c) => lower.includes(c));
  return { state: city ? CITY_STATE[city] : undefined, postcode };
}

/** "Plumbers" also searches "Plumber" and "Plumbing", which is how businesses name themselves. */
function searchTerms(keyword: string): string[] {
  const k = keyword.trim();
  const terms = new Set([k]);
  if (/ers$/i.test(k)) terms.add(k.replace(/ers$/i, 'ing'));
  if (/s$/i.test(k)) terms.add(k.replace(/s$/i, ''));
  return [...terms];
}
