/**
 * Lead fit scoring.
 *
 * A score answers "how good a prospect is this *for what I sell*", so it is
 * computed against a profile rather than as a generic completeness check.
 * Every point awarded comes with a human-readable reason, so a user can see why
 * a lead ranks where it does — deliberately a plain, inspectable rule set
 * rather than a model score.
 *
 * Profiles:
 *  - no_website       sell new websites: no site is the core qualifier (the default ICP)
 *  - website_upgrade  sell redesigns: a site with visible problems is the qualifier
 *  - marketing        sell ads/SEO/social: established, already-investing businesses
 *  - general          no particular offer: established and reachable
 */
import type { ScoringProfile } from './job-filters';

export interface ScoreInput {
  website?: string | null;
  rating?: unknown;
  reviewCount?: number | null;
  phone?: string | null;
  email?: string | null;
  emailStatus?: string | null;
  emailType?: string | null;
  socialCount?: number;
  signals?: {
    reachable?: boolean;
    https?: boolean;
    mobileFriendly?: boolean;
    copyrightYear?: number;
    hasAdPixel?: boolean;
    hasAnalytics?: boolean;
    hasBooking?: boolean;
    platform?: string;
  } | null;
}

export interface ScoreReason {
  label: string;
  points: number;
}

export interface LeadScore {
  score: number;
  profile: ScoringProfile;
  reasons: ScoreReason[];
}

export function computeLeadScore(input: ScoreInput, profile: ScoringProfile = 'no_website'): LeadScore {
  const reasons: ScoreReason[] = [];
  const add = (points: number, label: string) => {
    if (points !== 0) reasons.push({ label, points });
  };

  const hasSite = !!input.website;
  const signals = input.signals ?? undefined;
  const siteDown = hasSite && signals?.reachable === false;

  // ── Offer fit ───────────────────────────────────────────────────────────
  switch (profile) {
    case 'no_website':
      if (!hasSite) add(35, 'No website');
      else if (siteDown) add(25, 'Website is down or unreachable');
      break;

    case 'website_upgrade': {
      if (!hasSite) {
        add(10, 'No website (could pitch a new one)');
        break;
      }
      if (siteDown) {
        add(30, 'Website is down or unreachable');
        break;
      }
      if (!signals) break; // not crawled yet
      let problems = 0;
      const problem = (pts: number, label: string) => {
        problems += pts;
        add(pts, label);
      };
      if (signals.mobileFriendly === false) problem(15, 'Site is not mobile-friendly');
      if (signals.https === false) problem(10, 'Site has no HTTPS');
      const year = new Date().getFullYear();
      if (signals.copyrightYear && signals.copyrightYear <= year - 3) {
        problem(10, `Site looks dated (© ${signals.copyrightYear})`);
      }
      if (signals.platform === 'godaddy' || signals.platform === 'wix') {
        problem(5, `Built on a DIY site builder (${signals.platform})`);
      }
      if (problems === 0) add(-10, 'Site looks modern');
      break;
    }

    case 'marketing':
      if (hasSite && !siteDown) add(10, 'Has a working website');
      if (signals?.hasAdPixel) add(10, 'Already pays for ads (budget proven)');
      else if (hasSite && signals && !siteDown) add(6, 'No ad tracking (room to grow)');
      if (signals?.hasBooking) add(5, 'Takes bookings/orders online');
      break;

    case 'general':
      if (hasSite && !siteDown) add(10, 'Has a working website');
      break;
  }

  // ── Established business ────────────────────────────────────────────────
  const reviews = input.reviewCount ?? 0;
  const rating = input.rating != null ? Number(input.rating) : NaN;
  const reviewWeight = profile === 'marketing' || profile === 'general' ? 1.4 : 1;
  const reviewPts = reviews >= 100 ? 15 : reviews >= 30 ? 12 : reviews >= 10 ? 8 : reviews >= 1 ? 4 : 0;
  add(Math.round(reviewPts * reviewWeight), `${reviews} Google review${reviews === 1 ? '' : 's'}`);

  if (!Number.isNaN(rating) && reviews >= 5) {
    if (rating >= 4.5) add(5, `Rated ${rating.toFixed(1)}★`);
    else if (rating >= 4.0) add(3, `Rated ${rating.toFixed(1)}★`);
    else if (rating < 3.5) add(-5, `Low rating (${rating.toFixed(1)}★)`);
  }

  // ── Reachability ────────────────────────────────────────────────────────
  if (input.email) {
    const personal = input.emailType !== 'role';
    switch (input.emailStatus) {
      case 'valid':
        add(personal ? 20 : 15, personal ? 'Verified personal email' : 'Verified email (generic inbox)');
        break;
      case 'invalid':
        add(0, 'Email bounces');
        break;
      case 'risky':
        add(6, 'Email found (unverified domain)');
        break;
      default:
        add(10, 'Email found');
    }
  }
  if (input.phone) add(12, 'Phone number');
  if ((input.socialCount ?? 0) > 0) add(8, 'Active on social media');

  const raw = reasons.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));

  // Biggest contributors first.
  reasons.sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  return { score, profile, reasons };
}
