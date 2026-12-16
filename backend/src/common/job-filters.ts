/**
 * Filters a scrape job applies *before* a lead is saved and charged for.
 *
 * Cheap checks (status, rating, reviews) run on the search result itself, so a
 * rejected business never costs a Place Details request. The website check
 * needs Details, so it runs after that call but still before the lead exists.
 */

export const SCORING_PROFILES = ['no_website', 'website_upgrade', 'marketing', 'general'] as const;
export type ScoringProfile = (typeof SCORING_PROFILES)[number];

export interface JobFilters {
  minRating?: number;
  minReviews?: number;
  /** 'without' = only businesses with no real website (social profiles don't count). */
  website?: 'any' | 'with' | 'without';
  /** Closed businesses are dropped unless this is explicitly true. */
  includeClosed?: boolean;
  /** Which kind of seller the lead score should rank for. */
  scoringProfile?: ScoringProfile;
  /** Registry sources (Companies House, ABN): only businesses registered this recently. */
  incorporatedWithinDays?: number;
  /** Registry sources: look each business up on Google to get phone, website, reviews. */
  matchGoogle?: boolean;
}

/** Job filters arrive as loose JSON (queue payload / DB column); coerce defensively. */
export function normalizeFilters(raw: unknown): Required<
  Omit<JobFilters, 'minRating' | 'minReviews' | 'incorporatedWithinDays'>
> &
  Pick<JobFilters, 'minRating' | 'minReviews' | 'incorporatedWithinDays'> {
  const f = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => {
    const n = typeof v === 'string' ? parseFloat(v) : (v as number);
    return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const website = f.website === 'with' || f.website === 'without' ? f.website : 'any';
  const scoringProfile = SCORING_PROFILES.includes(f.scoringProfile as ScoringProfile)
    ? (f.scoringProfile as ScoringProfile)
    : 'no_website';

  return {
    minRating: num(f.minRating),
    minReviews: num(f.minReviews),
    website,
    includeClosed: f.includeClosed === true,
    scoringProfile,
    incorporatedWithinDays: num(f.incorporatedWithinDays),
    matchGoogle: f.matchGoogle !== false,
  };
}

/** Pre-Details checks on a raw search result. Returns the rejection reason, or null to keep. */
export function rejectBySearchResult(
  place: { business_status?: string; rating?: number; user_ratings_total?: number },
  filters: ReturnType<typeof normalizeFilters>,
): string | null {
  if (!filters.includeClosed && place.business_status && place.business_status !== 'OPERATIONAL') {
    return 'closed';
  }
  if (filters.minRating && (place.rating ?? 0) < filters.minRating) return 'rating';
  if (filters.minReviews && (place.user_ratings_total ?? 0) < filters.minReviews) return 'reviews';
  return null;
}

/** Post-Details check. `realWebsite` must already exclude social-profile URLs. */
export function rejectByWebsite(
  realWebsite: string | null,
  filters: ReturnType<typeof normalizeFilters>,
): string | null {
  if (filters.website === 'with' && !realWebsite) return 'website';
  if (filters.website === 'without' && realWebsite) return 'website';
  return null;
}
