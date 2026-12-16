/**
 * Shared social-profile matching.
 *
 * Used in two places:
 *  - enrichment, to pull profiles out of a scraped page
 *  - the scrape processor, to detect when a business's "website" from Google
 *    Places is actually a social profile rather than a real site
 *
 * That second case matters: a business whose only web presence is an Instagram
 * page is a business *without* a website, which is the opposite of how it would
 * be classified if the URL were stored blindly.
 */

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'tiktok'
  | 'linkedin'
  | 'twitter'
  | 'youtube';

export type SocialLinks = Partial<Record<SocialPlatform, string>>;

interface Matcher {
  key: SocialPlatform;
  pattern: RegExp;
  /** Reserved paths that look like handles but are not profiles. */
  blocked?: string[];
}

export const SOCIAL_MATCHERS: Matcher[] = [
  {
    key: 'instagram',
    pattern: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})/i,
    blocked: ['p', 'reel', 'reels', 'tv', 'explore', 'stories', 'accounts', 'about', 'developer', 'legal', 'directory', 'share'],
  },
  {
    key: 'facebook',
    pattern: /(?:https?:\/\/)?(?:www\.|web\.|m\.)?(?:facebook|fb)\.com\/([A-Za-z0-9.\-]{2,50})/i,
    blocked: ['sharer', 'share', 'plugins', 'tr', 'dialog', 'pages', 'events', 'photo', 'permalink', 'login', 'profile.php'],
  },
  {
    key: 'tiktok',
    pattern: /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9._]{1,30})/i,
  },
  {
    key: 'linkedin',
    pattern: /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in)\/([A-Za-z0-9._\-]{2,60})/i,
  },
  {
    key: 'twitter',
    pattern: /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]{1,15})/i,
    blocked: ['share', 'intent', 'home', 'hashtag', 'i', 'search', 'privacy', 'tos'],
  },
  {
    key: 'youtube',
    pattern: /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(@[A-Za-z0-9._\-]{1,40}|(?:c|channel|user)\/[A-Za-z0-9._\-]{1,40})/i,
  },
  {
    key: 'whatsapp',
    pattern: /(?:https?:\/\/)?(?:wa\.me\/(\d{6,20})|(?:api|web|chat)\.whatsapp\.com\/(?:send\?phone=)?(\d{6,20}))/i,
  },
];

/**
 * If the URL is a social profile, returns its platform and normalised URL.
 * Returns null for ordinary websites.
 */
export function classifySocialUrl(
  url: string | null | undefined,
): { platform: SocialPlatform; url: string } | null {
  if (!url) return null;
  const cleaned = url.replace(/&amp;/g, '&').trim();

  for (const matcher of SOCIAL_MATCHERS) {
    const hit = cleaned.match(matcher.pattern);
    if (!hit) continue;

    const handle = (hit[1] || hit[2] || '').replace(/\/$/, '');
    if (!handle) continue;
    if (matcher.blocked?.includes(handle.toLowerCase())) continue;

    return {
      platform: matcher.key,
      url:
        matcher.key === 'whatsapp'
          ? `https://wa.me/${handle}`
          : `https://${hit[0].replace(/^https?:\/\//i, '')}`,
    };
  }

  return null;
}

/** True when the URL is a real website rather than a social profile. */
export function isRealWebsite(url: string | null | undefined): boolean {
  return Boolean(url) && classifySocialUrl(url) === null;
}

/**
 * Extracts every social profile it can find, preferring href/content attributes
 * in raw markup (where these links actually live) over bare text URLs.
 */
export function extractSocialLinks(html: string, text = ''): SocialLinks {
  const candidates: string[] = [];

  const attrRegex = /(?:href|content|data-href|data-url)\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(html)) !== null) {
    candidates.push(match[1]);
  }

  const bareRegex =
    /(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|tiktok\.com|linkedin\.com|twitter\.com|x\.com|youtube\.com|wa\.me)\/[^\s"'<>)\]]+/gi;
  candidates.push(...(text.match(bareRegex) || []));

  const found: SocialLinks = {};
  for (const candidate of candidates) {
    const hit = classifySocialUrl(candidate);
    if (hit && !found[hit.platform]) {
      found[hit.platform] = hit.url;
    }
  }
  return found;
}
