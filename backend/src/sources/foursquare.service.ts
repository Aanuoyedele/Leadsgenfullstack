import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { classifySocialUrl } from '../common/social-links';
import { LeadSource, SourceLead, SourceSearchOptions, sleep } from './source.types';

const SEARCH_URL = 'https://places-api.foursquare.com/places/search';
const API_VERSION = '2025-06-17';
const PAGE_LIMIT = 50;
const MAX_PAGES = 5;
/** Only "Pro" fields, so requests stay on the cheaper billing tier. */
const FIELDS = [
  'fsq_place_id',
  'name',
  'categories',
  'location',
  'latitude',
  'longitude',
  'tel',
  'email',
  'website',
  'social_media',
  'date_closed',
  'link',
].join(',');

/**
 * Foursquare Places: business listings in every country, with phone, email,
 * website and social profiles. A second map source besides Google, so it
 * surfaces businesses Google ranks low or does not list.
 *
 * Service API key: https://foursquare.com/developers/ (Developer Console).
 */
@Injectable()
export class FoursquareService implements LeadSource {
  private readonly logger = new Logger(FoursquareService.name);
  private readonly apiKey: string;
  readonly needsContactMatch = false;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('FOURSQUARE_API_KEY') || '';
  }

  assertConfigured(): void {
    if (!this.apiKey) {
      throw new Error(
        'FOURSQUARE_API_KEY is not set. Create a Service API key in the Foursquare ' +
          'Developer Console (https://foursquare.com/developers/) and add it to backend/.env.',
      );
    }
  }

  async *search(options: SourceSearchOptions): AsyncGenerator<SourceLead[]> {
    this.assertConfigured();

    for (const keyword of options.keywords) {
      const params = new URLSearchParams({
        query: keyword,
        near: options.location,
        limit: String(PAGE_LIMIT),
        fields: FIELDS,
      });
      let url: string | null = `${SEARCH_URL}?${params.toString()}`;

      for (let page = 0; url && page < MAX_PAGES; page++) {
        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'X-Places-Api-Version': API_VERSION,
            Accept: 'application/json',
          },
        });
        if (res.status === 401) throw new Error('Foursquare rejected the API key (401).');
        if (res.status === 429) {
          await sleep(5000);
          page--;
          continue;
        }
        if (!res.ok) {
          const body = await res.text().catch(() => '');
          // An unknown "near" place is a user error, not a crash.
          if (res.status === 400) {
            this.logger.warn(`Foursquare search for "${keyword}" near "${options.location}": ${body}`);
            break;
          }
          throw new Error(`Foursquare search failed: HTTP ${res.status} ${body.slice(0, 200)}`);
        }

        const data = await res.json();
        const results: any[] = data.results ?? [];
        yield results.filter((p) => !p.date_closed).map((p) => this.toLead(p, keyword));

        // Paging uses an RFC 5988 Link header when more results exist.
        url = nextLink(res.headers.get('link'));
        if (url) await sleep(300);
      }
    }
  }

  private toLead(p: any, keyword: string): SourceLead {
    const loc = p.location ?? {};
    const address =
      loc.formatted_address ||
      [loc.address, loc.locality, loc.region, loc.postcode].filter(Boolean).join(', ');

    const socialLinks: Record<string, string> = {};
    const sm = p.social_media ?? {};
    if (sm.facebook_id) socialLinks.facebook = `https://www.facebook.com/${sm.facebook_id}`;
    if (sm.instagram) socialLinks.instagram = `https://www.instagram.com/${sm.instagram}`;
    if (sm.twitter) socialLinks.twitter = `https://x.com/${sm.twitter}`;

    // As with Google, the "website" is sometimes just a social profile.
    let website: string | undefined = p.website || undefined;
    const social = classifySocialUrl(website);
    if (social) {
      socialLinks[social.platform] = social.url;
      website = undefined;
    }

    return {
      name: p.name,
      sourceId: p.fsq_place_id,
      sourceUrl: p.link ? `https://foursquare.com${p.link}` : undefined,
      category: p.categories?.[0]?.name || keyword,
      address: address || undefined,
      postcode: loc.postcode,
      phone: p.tel || undefined,
      email: p.email || undefined,
      website,
      socialLinks,
      latitude: p.latitude,
      longitude: p.longitude,
      rawData: p,
    };
  }
}

function nextLink(header: string | null): string | null {
  if (!header) return null;
  const match = header.split(',').find((part) => /rel="?next"?/.test(part));
  return match?.match(/<([^>]+)>/)?.[1] ?? null;
}
