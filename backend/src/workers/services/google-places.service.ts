import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address?: string;
  /** Nearby Search returns `vicinity` instead of `formatted_address`. */
  vicinity?: string;
  rating?: number;
  user_ratings_total?: number;
  types?: string[];
  geometry?: {
    location: {
      lat: number;
      lng: number;
    };
  };
  opening_hours?: {
    open_now?: boolean;
  };
  /** OPERATIONAL | CLOSED_TEMPORARILY | CLOSED_PERMANENTLY */
  business_status?: string;
  /**
   * Set when the result came from Places API (New), which returns website and
   * phone with the search result, so no paid Details call is needed.
   */
  contactKnown?: boolean;
  website?: string;
  phone?: string;
}

/** Places API (New) is not enabled for this key; use the legacy endpoints. */
class NewApiUnavailable extends Error {}

const NEW_SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
const NEW_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.websiteUri',
  'places.internationalPhoneNumber',
  'places.nationalPhoneNumber',
  'places.businessStatus',
  'places.rating',
  'places.userRatingCount',
  'places.location',
  'places.types',
  'nextPageToken',
].join(',');

/** Places (New) wants CLDR region codes; our country config holds ccTLDs. */
function regionCode(region?: string): string | undefined {
  if (!region) return undefined;
  return region.toLowerCase() === 'uk' ? 'GB' : region.toUpperCase();
}

function fromNewApi(p: any): PlaceResult {
  return {
    place_id: p.id,
    name: p.displayName?.text ?? '',
    formatted_address: p.formattedAddress,
    rating: p.rating,
    user_ratings_total: p.userRatingCount,
    types: p.types,
    geometry: p.location
      ? { location: { lat: p.location.latitude, lng: p.location.longitude } }
      : undefined,
    business_status: p.businessStatus,
    contactKnown: true,
    website: p.websiteUri || undefined,
    phone: p.internationalPhoneNumber || p.nationalPhoneNumber || undefined,
  };
}

interface PlaceDetails {
  phone?: string;
  website?: string;
  email?: string;
}

export interface Viewport {
  northeast: { lat: number; lng: number };
  southwest: { lat: number; lng: number };
}

export interface GridCell {
  lat: number;
  lng: number;
  radius: number;
}

/** Google returns at most 3 pages (60 results) per query. */
const MAX_PAGES = 3;
/** A next_page_token only becomes valid a short time after it is issued. */
const PAGE_TOKEN_DELAY_MS = 2000;

@Injectable()
export class GooglePlacesService {
  private readonly logger = new Logger(GooglePlacesService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://maps.googleapis.com/maps/api/place';
  /** Flips to false the first time Places API (New) refuses this key. */
  private newApiEnabled = true;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_PLACES_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.error(
        'GOOGLE_PLACES_API_KEY is not set — scrape jobs will fail rather than ' +
          'write placeholder leads. Set it in backend/.env.',
      );
    }
  }

  private assertConfigured(): void {
    if (!this.apiKey) {
      throw new Error(
        'GOOGLE_PLACES_API_KEY is not configured. Set it in backend/.env and restart the API.',
      );
    }
  }

  // Google signals auth/quota problems in the JSON body with HTTP 200, so the
  // status field is the only reliable check. ZERO_RESULTS is a valid empty result.
  private assertOkStatus(data: any, context: string): void {
    if (data.status === 'OK' || data.status === 'ZERO_RESULTS') return;
    throw new Error(
      `Google Places ${context} failed: ${data.status}` +
        (data.error_message ? ` — ${data.error_message}` : ''),
    );
  }

  /**
   * Walks every result page for a query, yielding one page at a time so the
   * caller can stop as soon as it has enough leads (each page costs a request).
   *
   * A fresh next_page_token returns INVALID_REQUEST until Google has prepared
   * the page, so that status is retried after a pause rather than treated as
   * a failure.
   */
  private async *paginate(firstUrl: string, context: string): AsyncGenerator<PlaceResult[]> {
    let url: string | null = firstUrl;

    for (let page = 0; url && page < MAX_PAGES; page++) {
      let data: any;
      for (let attempt = 0; attempt < 4; attempt++) {
        const response = await fetch(url);
        data = await response.json();
        if (page > 0 && data.status === 'INVALID_REQUEST') {
          await this.delay(PAGE_TOKEN_DELAY_MS);
          continue;
        }
        break;
      }

      // A page token that never became valid just ends pagination; the pages
      // already returned are still good.
      if (page > 0 && data.status === 'INVALID_REQUEST') return;
      this.assertOkStatus(data, context);

      yield (data.results || []) as PlaceResult[];

      if (!data.next_page_token) return;
      await this.delay(PAGE_TOKEN_DELAY_MS);
      // Re-send the original parameters alongside the token. Text Search
      // rejects a bare pagetoken with INVALID_REQUEST indefinitely (verified
      // against this API key); Nearby Search accepts either form.
      url = `${firstUrl}&pagetoken=${encodeURIComponent(data.next_page_token)}`;
    }
  }

  /**
   * "<query> in <location>", all pages (up to 60 results). `region` (a ccTLD
   * such as "uk") biases ambiguous names: "Manchester" means the UK one.
   */
  async *textSearchPages(query: string, location: string, region?: string): AsyncGenerator<PlaceResult[]> {
    this.assertConfigured();
    const viaNew = this.withNewApi({ textQuery: `${query} in ${location}`, regionCode: regionCode(region) });
    if (viaNew) {
      try {
        yield* viaNew;
        return;
      } catch (err) {
        if (!(err instanceof NewApiUnavailable)) throw err;
      }
    }
    let url = `${this.baseUrl}/textsearch/json?query=${encodeURIComponent(
      `${query} in ${location}`,
    )}&key=${this.apiKey}`;
    if (region) url += `&region=${encodeURIComponent(region)}`;
    yield* this.paginate(url, 'text search');
  }

  private withNewApi(body: Record<string, unknown>): AsyncGenerator<PlaceResult[]> | null {
    return this.newApiEnabled ? this.searchTextNew(body) : null;
  }

  /**
   * Places API (New) Text Search, up to 3 pages of 20. Returns website and
   * phone inline, and includes service-area businesses (cleaners, handymen,
   * mobile trades with no shopfront), which are prime no-website prospects.
   */
  private async *searchTextNew(body: Record<string, unknown>): AsyncGenerator<PlaceResult[]> {
    let pageToken: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await fetch(NEW_SEARCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask': NEW_FIELD_MASK,
        },
        body: JSON.stringify({
          pageSize: 20,
          languageCode: 'en',
          ...body,
          includePureServiceAreaBusinesses: true,
          ...(pageToken ? { pageToken } : {}),
        }),
      });
      const data: any = await res.json().catch(() => ({}));

      if (!res.ok) {
        const status = data?.error?.status;
        if (page === 0 && (status === 'PERMISSION_DENIED' || res.status === 403)) {
          this.newApiEnabled = false;
          this.logger.warn('Places API (New) is not enabled for this key; using the legacy API.');
          throw new NewApiUnavailable();
        }
        throw new Error(`Google Places (New) search failed: ${status ?? res.status} ${data?.error?.message ?? ''}`);
      }

      yield (data.places ?? []).map(fromNewApi);
      pageToken = data.nextPageToken;
      if (!pageToken) return;
    }
  }

  /**
   * Finds the Maps listing for a business known only by name and address
   * (e.g. from a company registry). Returns null unless the top candidate's
   * name genuinely matches, so a registry company is never merged with an
   * unrelated business nearby.
   */
  async findPlace(name: string, address: string | undefined, region?: string): Promise<PlaceResult | null> {
    this.assertConfigured();
    const input = [name, address].filter(Boolean).join(', ');

    const viaNew = this.newApiEnabled
      ? this.searchTextNew({ textQuery: input, regionCode: regionCode(region), pageSize: 5 })
      : null;
    if (viaNew) {
      try {
        const first = await viaNew.next();
        await viaNew.return(undefined);
        const candidates = (first.value as PlaceResult[] | undefined) ?? [];
        return candidates.slice(0, 5).find((c) => namesMatch(name, c.name)) ?? null;
      } catch (err) {
        if (!(err instanceof NewApiUnavailable)) throw err;
      }
    }

    const fields = 'place_id,name,formatted_address,business_status,rating,user_ratings_total,geometry,types';
    let url =
      `${this.baseUrl}/findplacefromtext/json?input=${encodeURIComponent(input)}` +
      `&inputtype=textquery&fields=${fields}&key=${this.apiKey}`;
    if (region) url += `&region=${encodeURIComponent(region)}`;

    const response = await fetch(url);
    const data = await response.json();
    this.assertOkStatus(data, 'find place');
    const candidate: PlaceResult | undefined = data.candidates?.[0];
    if (!candidate || !namesMatch(name, candidate.name)) return null;
    return candidate;
  }

  /**
   * Keyword search strictly inside one circle. Used to tile a large area: a
   * single city-wide query tops out at 60 results, which are mostly the biggest
   * and most-contacted businesses, while each small cell surfaces its own 60.
   */
  async *nearbyKeywordPages(keyword: string, cell: GridCell, region?: string): AsyncGenerator<PlaceResult[]> {
    this.assertConfigured();
    // The cell circle covers a roughly square tile; restrict to that tile.
    const half = cell.radius / Math.SQRT2;
    const dLat = half / 111_320;
    const dLng = half / (111_320 * Math.cos((cell.lat * Math.PI) / 180));
    const viaNew = this.withNewApi({
      textQuery: keyword,
      regionCode: regionCode(region),
      locationRestriction: {
        rectangle: {
          low: { latitude: cell.lat - dLat, longitude: cell.lng - dLng },
          high: { latitude: cell.lat + dLat, longitude: cell.lng + dLng },
        },
      },
    });
    if (viaNew) {
      try {
        yield* viaNew;
        return;
      } catch (err) {
        if (!(err instanceof NewApiUnavailable)) throw err;
      }
    }
    yield* this.nearbyKeywordPagesLegacy(keyword, cell);
  }

  private nearbyKeywordPagesLegacy(keyword: string, cell: GridCell): AsyncGenerator<PlaceResult[]> {
    const url =
      `${this.baseUrl}/nearbysearch/json?location=${cell.lat},${cell.lng}` +
      `&radius=${Math.round(cell.radius)}&keyword=${encodeURIComponent(keyword)}&key=${this.apiKey}`;
    return this.paginate(url, 'nearby search');
  }

  /**
   * Resolves a free-text location to its bounding box. Needs the Geocoding API
   * enabled on the same key; when it is not, returns null and the caller
   * simply skips the grid pass.
   */
  async geocodeViewport(location: string, region?: string): Promise<Viewport | null> {
    this.assertConfigured();
    try {
      let url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        location,
      )}&key=${this.apiKey}`;
      if (region) url += `&region=${encodeURIComponent(region)}`;
      const data = await (await fetch(url)).json();
      if (data.status !== 'OK') {
        this.logger.warn(
          `Geocoding "${location}" returned ${data.status}` +
            (data.error_message ? ` — ${data.error_message}` : '') +
            '. Grid search disabled for this job.',
        );
        return null;
      }
      const geometry = data.results?.[0]?.geometry;
      return geometry?.bounds ?? geometry?.viewport ?? null;
    } catch (error) {
      this.logger.warn(`Geocoding "${location}" failed: ${(error as Error).message}`);
      return null;
    }
  }

  /**
   * Splits a viewport into roughly square cells, centre-first so the densest
   * part of a city is searched before the outskirts. Cell count is capped to
   * bound API spend; the cap also caps how fine the grid gets for huge areas
   * (a whole country is not worth tiling street by street).
   */
  /**
   * Fallback area for grid search when geocoding is unavailable: the box
   * around where the text search's results actually are. The outer 10% on
   * each side is trimmed so one far-off result cannot stretch the box, then
   * it is padded and widened to at least ~10 km so the grid reaches beyond
   * the dense centre that the top-ranked results cluster in.
   */
  static viewportFromPoints(points: Array<{ lat: number; lng: number }>): Viewport | null {
    if (points.length < 5) return null;
    const pick = (vals: number[], q: number) => {
      const sorted = [...vals].sort((a, b) => a - b);
      return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
    };
    const lats = points.map((p) => p.lat);
    const lngs = points.map((p) => p.lng);
    let s = pick(lats, 0.1), n = pick(lats, 0.9), w = pick(lngs, 0.1), e = pick(lngs, 0.9);

    const midLat = (s + n) / 2;
    const minLatSpan = 10 / 111.32;
    const minLngSpan = 10 / (111.32 * Math.cos((midLat * Math.PI) / 180));
    const latPad = Math.max((n - s) * 0.25, (minLatSpan - (n - s)) / 2, 0);
    const lngPad = Math.max((e - w) * 0.25, (minLngSpan - (e - w)) / 2, 0);
    s -= latPad; n += latPad; w -= lngPad; e += lngPad;

    return { northeast: { lat: n, lng: e }, southwest: { lat: s, lng: w } };
  }

  static buildGrid(viewport: Viewport, maxCells = 16): GridCell[] {
    const { northeast: ne, southwest: sw } = viewport;
    const midLat = (ne.lat + sw.lat) / 2;
    const kmPerDegLat = 111.32;
    const kmPerDegLng = 111.32 * Math.cos((midLat * Math.PI) / 180);

    const heightKm = Math.abs(ne.lat - sw.lat) * kmPerDegLat;
    const widthKm = Math.abs(ne.lng - sw.lng) * kmPerDegLng;

    // Aim for ~5 km cells, but never more than the cap allows.
    const targetKm = Math.max(5, Math.sqrt((heightKm * widthKm) / maxCells));
    const rows = Math.max(1, Math.min(Math.round(heightKm / targetKm), maxCells));
    const cols = Math.max(1, Math.min(Math.round(widthKm / targetKm), Math.floor(maxCells / rows)));

    // A city that fits in one cell gains nothing over the plain text search.
    if (rows * cols <= 1) return [];

    const cellHkm = heightKm / rows;
    const cellWkm = widthKm / cols;
    // Circle that covers the whole rectangle (half its diagonal), in metres.
    const radius = Math.min(50000, (Math.sqrt(cellHkm ** 2 + cellWkm ** 2) / 2) * 1000);

    const cells: GridCell[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          lat: sw.lat + ((r + 0.5) * (ne.lat - sw.lat)) / rows,
          lng: sw.lng + ((c + 0.5) * (ne.lng - sw.lng)) / cols,
          radius,
        });
      }
    }

    const centre = { lat: midLat, lng: (ne.lng + sw.lng) / 2 };
    const dist = (p: GridCell) => (p.lat - centre.lat) ** 2 + (p.lng - centre.lng) ** 2;
    return cells.sort((a, b) => dist(a) - dist(b));
  }

  async getDetails(placeId: string): Promise<PlaceDetails | null> {
    this.assertConfigured();

    try {
      const fields = 'formatted_phone_number,website,international_phone_number';
      const url = `${this.baseUrl}/details/json?place_id=${placeId}&fields=${fields}&key=${this.apiKey}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.result) {
        return {
          phone: data.result.formatted_phone_number || data.result.international_phone_number,
          website: data.result.website,
        };
      }

      return null;
    } catch (error) {
      this.logger.error('Details fetch failed:', error);
      return null;
    }
  }

  async nearbySearch(
    lat: number,
    lng: number,
    radius: number,
    type?: string,
  ): Promise<PlaceResult[]> {
    this.assertConfigured();

    let url = `${this.baseUrl}/nearbysearch/json?location=${lat},${lng}&radius=${radius}&key=${this.apiKey}`;
    if (type) {
      url += `&type=${type}`;
    }

    const response = await fetch(url);
    const data = await response.json();
    this.assertOkStatus(data, 'nearby search');

    return data.results || [];
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

const NAME_NOISE = new Set([
  'ltd', 'limited', 'plc', 'llp', 'llc', 'inc', 'pty', 'co', 'company', 'corp', 'the', 'and', 'services', 'group', 'uk',
]);

function nameTokens(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 && !NAME_NOISE.has(t)),
  );
}

/** Most of the registered name's distinctive words appear in the listing name. */
export function namesMatch(registered: string, listing: string): boolean {
  const a = nameTokens(registered);
  const b = nameTokens(listing);
  if (a.size === 0 || b.size === 0) return false;
  let shared = 0;
  a.forEach((t) => b.has(t) && shared++);
  return shared / Math.min(a.size, b.size) >= 0.6;
}
