/**
 * Lead research rules, modelled on manual desk research of UK beauty companies
 * (Companies House list → booking pages, socials, directories).
 *
 * Ground rules carried over from that research:
 *  - Public business channels only: booking pages, business social profiles,
 *    directories. Never record directors' personal details or home addresses.
 *  - A residential registered office is a home, not a salon: it is never shown
 *    as the trading address.
 *  - Possible adult services are not researched at all.
 *  - "Probable" matches (address or name only) must be checked before pitching.
 */

export type Priority = 'A' | 'B' | 'C' | 'no_footprint' | 'off_target';
export type WebsiteNeed = 'no_website' | 'booking_page_only' | 'weak_website' | 'has_website' | 'unknown';
export type MatchConfidence = 'confirmed' | 'probable_address' | 'probable_name' | 'unconfirmed' | 'none';
export type TradingStatus = 'trading' | 'likely_trading' | 'new_no_footprint' | 'unclear';
export type RegisteredAddressType =
  | 'shop'
  | 'business_unit'
  | 'residential'
  | 'virtual_office'
  | 'overseas'
  | 'unknown';
export type BookingPlatform = 'fresha' | 'treatwell' | 'booksy' | 'vagaro' | 'setmore' | 'other';

export interface ResearchDetails {
  /** One-line "why this lead" summary. */
  note?: string;
  /** What was found, in plain sentences. */
  evidence?: string;
  /** Where we looked. */
  sources?: string[];
  companyStatus?: string;
  companyNotes?: string;
  reviews?: string;
  hours?: string;
  /** Set when the lead is skipped on principle (e.g. possible adult services). */
  skipReason?: string;
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  A: 'A: trading, clear website need, reachable',
  B: 'B: trading, weaker match, reach or need',
  C: 'C: new company to watch',
  no_footprint: 'No footprint found online',
  off_target: 'Off-target',
};

/* ── Booking platforms ─────────────────────────────────────────────────── */

const BOOKING_HOSTS: Array<[RegExp, BookingPlatform]> = [
  [/(^|\.)fresha\.com$/i, 'fresha'],
  [/(^|\.)treatwell\.[a-z.]+$/i, 'treatwell'],
  [/(^|\.)mytreatwell\.[a-z.]+$/i, 'treatwell'],
  [/(^|\.)booksy\.com$/i, 'booksy'],
  [/(^|\.)vagaro\.com$/i, 'vagaro'],
  [/(^|\.)setmore\.com$/i, 'setmore'],
  [/(^|\.)(square\.site|squareup\.com)$/i, 'other'],
  [/(^|\.)(timely\.(com|nz)|gettimely\.com|phorest\.com|salonized\.com|simplybook\.(me|it))$/i, 'other'],
];

export function bookingPlatformOf(url: string | null | undefined): BookingPlatform | null {
  if (!url) return null;
  try {
    const host = new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
    for (const [re, platform] of BOOKING_HOSTS) if (re.test(host)) return platform;
  } catch {
    /* not a URL */
  }
  return null;
}

/** A "website" that is really a booking-platform page is not a website. */
export function isBookingPage(url: string | null | undefined): boolean {
  return bookingPlatformOf(url) !== null;
}

/* ── Registered address type ───────────────────────────────────────────── */

/**
 * Well-known UK formation-agent / virtual-office addresses. A company
 * registered here is not trading from the address.
 */
const VIRTUAL_OFFICE_PATTERNS: RegExp[] = [
  /128\s+city\s+road/i,
  /160\s+city\s+road/i, // Kemp House
  /kemp\s+house/i,
  /86[-–\s]+90\s+paul\s+street/i,
  /20[-–\s]+22\s+wenlock\s+road/i,
  /71[-–\s]+75\s+shelton\s+street/i,
  /27\s+old\s+gloucester\s+street/i,
  /85\s+great\s+portland\s+street/i,
  /167[-–\s]+169\s+great\s+portland\s+street/i,
  /beacon\s+house,?\s+113\s+kingsway/i,
  /124\s+city\s+road/i,
  /3rd\s+floor,?\s+207\s+regent\s+street/i,
  /suite\s+\w+,?\s+\d+\s+[a-z ]+,?\s+london/i,
  /\b(po\s+box|virtual\s+office|registered\s+office\s+services)\b/i,
];

export function looksLikeVirtualOffice(address: string | null | undefined): boolean {
  if (!address) return false;
  return VIRTUAL_OFFICE_PATTERNS.some((re) => re.test(address));
}

/**
 * Best-effort type for a registered office. Only the cheap, certain signals are
 * decided here; research can refine it (e.g. "terraced homes" from listings).
 */
export function classifyRegisteredAddress(
  registered: string | null | undefined,
  tradingAddress?: string | null,
): RegisteredAddressType {
  if (!registered) return 'unknown';
  if (looksLikeVirtualOffice(registered)) return 'virtual_office';
  if (tradingAddress && sameStreetAddress(registered, tradingAddress)) return 'shop';
  if (/\b(unit|studio|workshop|works|business\s+(centre|center|park)|enterprise\s+centre)\b/i.test(registered)) {
    return 'business_unit';
  }
  if (/\b(flat|apartment|apt)\b/i.test(registered)) return 'residential';
  return 'unknown';
}

function sameStreetAddress(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const postcode = (s: string) =>
    (s.toUpperCase().match(/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/) || [''])[0].replace(/\s/g, '');
  const houseNumber = (s: string) => (s.match(/\b\d+[a-z]?\b/i) || [''])[0].toLowerCase();

  const pa = postcode(a);
  const pb = postcode(b);
  if (pa && pb) {
    // Same postcode and same house number = same premises.
    return pa === pb && houseNumber(a) !== '' && houseNumber(a) === houseNumber(b);
  }
  return norm(a) === norm(b);
}

/* ── Website need ──────────────────────────────────────────────────────── */

export interface WebsiteSignalsLite {
  https?: boolean;
  mobileFriendly?: boolean;
  copyrightYear?: number | null;
  builder?: string | null;
  reachable?: boolean;
}

/** Template builders that usually mean a thin, self-made site. */
const WEAK_BUILDERS = /vagaro|godaddy|wix|weebly|jimdo|site123|webnode|mozello|strikingly/i;

export function deriveWebsiteNeed(input: {
  website?: string | null;
  bookingUrl?: string | null;
  signals?: WebsiteSignalsLite | null;
  /** Research says the site is broken, empty or dead. */
  weakSite?: boolean;
}): WebsiteNeed {
  const site = input.website && !isBookingPage(input.website) ? input.website : null;
  if (!site) return input.bookingUrl || isBookingPage(input.website) ? 'booking_page_only' : 'no_website';
  const s = input.signals;
  const thisYear = new Date().getFullYear();
  const weak =
    input.weakSite ||
    s?.reachable === false ||
    s?.https === false ||
    s?.mobileFriendly === false ||
    (typeof s?.copyrightYear === 'number' && s.copyrightYear < thisYear - 3) ||
    (s?.builder ? WEAK_BUILDERS.test(s.builder) : false);
  return weak ? 'weak_website' : 'has_website';
}

/* ── Priority ──────────────────────────────────────────────────────────── */

export interface PriorityInput {
  offTarget?: boolean;
  tradingStatus: TradingStatus;
  websiteNeed: WebsiteNeed;
  matchConfidence: MatchConfidence;
  registeredAddressType: RegisteredAddressType;
  incorporatedOn?: Date | null;
  /** Any public business contact route: phone, email, Instagram DM, booking page. */
  reachable: boolean;
}

const NEEDS_SITE: WebsiteNeed[] = ['no_website', 'booking_page_only', 'weak_website'];

export function derivePriority(p: PriorityInput): Priority {
  if (p.offTarget) return 'off_target';

  const trading = p.tradingStatus === 'trading' || p.tradingStatus === 'likely_trading';
  const strongMatch = p.matchConfidence === 'confirmed' || p.matchConfidence === 'probable_address';

  if (trading) {
    if (
      p.tradingStatus === 'trading' &&
      NEEDS_SITE.includes(p.websiteNeed) &&
      p.reachable &&
      strongMatch
    ) {
      return 'A';
    }
    if (NEEDS_SITE.includes(p.websiteNeed) || p.websiteNeed === 'unknown') return 'B';
    // Trading with a decent website: not a website lead.
    return 'off_target';
  }

  // New company, no footprint yet, but registered somewhere it could trade from.
  const ageDays = p.incorporatedOn ? (Date.now() - p.incorporatedOn.getTime()) / 86_400_000 : Infinity;
  if (ageDays <= 365 && (p.registeredAddressType === 'shop' || p.registeredAddressType === 'business_unit')) {
    return 'C';
  }
  return 'no_footprint';
}

/* ── Off-target / unsuitable ───────────────────────────────────────────── */

const ADULT_HINTS = /\b(fantasy|erotic|escort|adult|sensual|tantric|happy\s*ending|xxx|nuru)\b/i;

/** Names that suggest adult services: never research or pitch these. */
export function looksAdult(name: string | null | undefined): boolean {
  return !!name && ADULT_HINTS.test(name);
}

/* ── Pitch angle fallback ──────────────────────────────────────────────── */

/** Template pitch when no AI is available; built only from known facts. */
export function fallbackPitch(input: {
  websiteNeed: WebsiteNeed;
  bookingPlatform?: BookingPlatform | null;
  category?: string | null;
  area?: string | null;
  reviews?: string | null;
}): string {
  const where = input.area ? ` in ${input.area}` : '';
  const kind = input.category || 'business';
  const platform = input.bookingPlatform
    ? input.bookingPlatform.charAt(0).toUpperCase() + input.bookingPlatform.slice(1)
    : 'a booking platform';
  switch (input.websiteNeed) {
    case 'booking_page_only':
      return `Well-reviewed ${kind}${where} relying on a ${platform} page: an own-domain site that keeps ${platform} booking, shows reviews and ranks on Google locally.`;
    case 'no_website':
      return `${kind.charAt(0).toUpperCase() + kind.slice(1)}${where} with no website: a branded site with online booking, Google Business Profile setup and local SEO.`;
    case 'weak_website':
      return `${kind.charAt(0).toUpperCase() + kind.slice(1)}${where} on a weak or broken site: a clean rebuild with location, hours, price list, gallery and working booking.`;
    default:
      return `Launch package if they start trading: simple site, booking and Google Business Profile.`;
  }
}
