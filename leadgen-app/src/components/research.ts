/* Labels and styles for lead research fields (backend: src/common/research.ts). */

export type Priority = 'A' | 'B' | 'C' | 'no_footprint' | 'off_target';

export interface ResearchDetails {
  note?: string;
  evidence?: string;
  sources?: string[];
  companyStatus?: string;
  companyNotes?: string;
  reviews?: string;
  hours?: string;
  skipReason?: string;
}

export interface ResearchFields {
  tradingName?: string | null;
  tradingAddress?: string | null;
  registeredAddressType?: string | null;
  tradingStatus?: string | null;
  websiteNeed?: string | null;
  matchConfidence?: string | null;
  priority?: Priority | null;
  bookingUrl?: string | null;
  bookingPlatform?: string | null;
  pitchAngle?: string | null;
  research?: ResearchDetails | null;
  researchedAt?: string | null;
}

export const PRIORITY: Record<Priority, { short: string; label: string; hint: string; cls: string }> = {
  A: {
    short: 'A',
    label: 'Priority A',
    hint: 'Trading, clear website need, reachable',
    cls: 'bg-[#375F44] text-white',
  },
  B: {
    short: 'B',
    label: 'Priority B',
    hint: 'Trading, but a weaker match, reach or need',
    cls: 'bg-[rgba(55,95,68,0.14)] text-[#375F44]',
  },
  C: {
    short: 'C',
    label: 'Priority C',
    hint: 'New company to watch',
    cls: 'bg-[rgba(228,86,46,0.12)] text-[#E4562E]',
  },
  no_footprint: {
    short: '–',
    label: 'No footprint',
    hint: 'Nothing found online yet',
    cls: 'bg-black/[0.06] text-black/55',
  },
  off_target: {
    short: '×',
    label: 'Off-target',
    hint: 'Not a website lead',
    cls: 'bg-red-50 text-red-600',
  },
};

export const PRIORITY_FILTERS: Array<{ value: Priority; label: string }> = [
  { value: 'A', label: 'A' },
  { value: 'B', label: 'B' },
  { value: 'C', label: 'C' },
  { value: 'no_footprint', label: 'No footprint' },
  { value: 'off_target', label: 'Off-target' },
];

export const WEBSITE_NEED: Record<string, string> = {
  no_website: 'No website',
  booking_page_only: 'Booking page only',
  weak_website: 'Weak website',
  has_website: 'Has a decent website',
  unknown: 'Unknown',
};

export const MATCH_CONFIDENCE: Record<string, { label: string; warn: boolean }> = {
  confirmed: { label: 'Confirmed', warn: false },
  probable_address: { label: 'Probable (address match)', warn: true },
  probable_name: { label: 'Probable (name match)', warn: true },
  unconfirmed: { label: 'Unconfirmed (name only)', warn: true },
  none: { label: 'No trading match', warn: false },
};

export const TRADING_STATUS: Record<string, string> = {
  trading: 'Trading',
  likely_trading: 'Likely trading',
  new_no_footprint: 'New, no footprint',
  unclear: 'Unclear',
};

export const ADDRESS_TYPE: Record<string, string> = {
  shop: 'Shop or salon premises',
  business_unit: 'Business unit',
  residential: 'Residential',
  virtual_office: 'Virtual office',
  overseas: 'Overseas',
  unknown: 'Unknown',
};

export const BOOKING_PLATFORM: Record<string, string> = {
  fresha: 'Fresha',
  treatwell: 'Treatwell',
  booksy: 'Booksy',
  vagaro: 'Vagaro',
  setmore: 'Setmore',
  other: 'Booking page',
};
