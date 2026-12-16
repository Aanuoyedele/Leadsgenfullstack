/**
 * Cold-email rules per market, recorded on each lead so the user can see
 * before contacting a business whether it is safe to email. This is guidance
 * built from public rules, not legal advice.
 *
 *   ok                 Business email to this entity is permitted (still needs
 *                      sender identity + unsubscribe).
 *   consent_required   Needs prior consent: UK sole traders and partnerships
 *                      are "individual subscribers" under PECR.
 *   published_only     Only email an address the business itself published,
 *                      and only about its business (Canada CASL, Australia Spam Act).
 *   check_entity       UK lead whose legal form is unknown: confirm it is a
 *                      limited company before emailing.
 */
export type ContactRestriction = 'ok' | 'consent_required' | 'published_only' | 'check_entity';

export type EntityType = 'company' | 'sole_trader' | 'partnership' | 'trust' | 'other';

const COMPANY_SUFFIX = /\b(ltd|limited|plc|llp|l\.l\.p|inc|incorporated|corp|corporation|llc|pty|gmbh|co\.)\b\.?/i;

/** Best-effort legal form from a trading name ("Smith Plumbing Ltd" is a company). */
export function entityTypeFromName(name: string | null | undefined): EntityType | null {
  if (!name) return null;
  return COMPANY_SUFFIX.test(name) ? 'company' : null;
}

export function contactRestrictionFor(
  country: string | null | undefined,
  entityType: EntityType | null | undefined,
): ContactRestriction {
  switch ((country || '').toUpperCase()) {
    case 'GB':
      if (entityType === 'sole_trader' || entityType === 'partnership') return 'consent_required';
      if (entityType) return 'ok';
      return 'check_entity';
    case 'CA':
    case 'AU':
      return 'published_only';
    default:
      return 'ok';
  }
}
