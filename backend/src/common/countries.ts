/**
 * Markets the app can prospect in. The country of a job drives Google's
 * region bias, phone formatting, which extra sources are offered, and the
 * cold-email rules recorded on each lead.
 */

export const COUNTRY_CODES = ['NG', 'GB', 'US', 'CA', 'AU', 'IE', 'NZ', 'AE'] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

export const DATA_SOURCES = [
  'google_places',
  'yellowpages',
  'bbb',
  'companies_house',
  'abn_lookup',
  'foursquare',
] as const;
export type DataSourceId = (typeof DATA_SOURCES)[number];

export interface CountryConfig {
  code: CountryCode;
  name: string;
  /** Google Places `region` parameter (a ccTLD, so the UK is "uk"). */
  googleRegion: string;
  /** Sources that make sense for this market, best first. */
  sources: DataSourceId[];
}

export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  NG: { code: 'NG', name: 'Nigeria', googleRegion: 'ng', sources: ['google_places', 'foursquare'] },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    googleRegion: 'uk',
    sources: ['google_places', 'companies_house', 'foursquare'],
  },
  US: {
    code: 'US',
    name: 'United States',
    googleRegion: 'us',
    sources: ['google_places', 'foursquare', 'yellowpages', 'bbb'],
  },
  CA: { code: 'CA', name: 'Canada', googleRegion: 'ca', sources: ['google_places', 'foursquare'] },
  AU: {
    code: 'AU',
    name: 'Australia',
    googleRegion: 'au',
    sources: ['google_places', 'abn_lookup', 'foursquare'],
  },
  IE: { code: 'IE', name: 'Ireland', googleRegion: 'ie', sources: ['google_places', 'foursquare'] },
  NZ: { code: 'NZ', name: 'New Zealand', googleRegion: 'nz', sources: ['google_places', 'foursquare'] },
  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    googleRegion: 'ae',
    sources: ['google_places', 'foursquare'],
  },
};

export function countryConfig(code?: string | null): CountryConfig {
  const upper = (code || 'NG').toUpperCase();
  return COUNTRIES[upper as CountryCode] ?? COUNTRIES.NG;
}
