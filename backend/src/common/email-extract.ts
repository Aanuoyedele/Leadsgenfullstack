/**
 * Email discovery and ranking for crawled pages.
 *
 * Sources, in addition to plain text:
 *  - mailto: hrefs (tag-stripped text loses these)
 *  - Cloudflare email protection (`data-cfemail` / `/cdn-cgi/l/email-protection#…`),
 *    which replaces every address on the page with an XOR-encoded hex string
 *  - "name [at] domain [dot] com" style obfuscation
 */

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;

/** Matches that look like emails but are asset names, tracking IDs or placeholders. */
const JUNK_PATTERNS = [
  /\.(png|jpe?g|gif|svg|webp|avif|ico|css|js|woff2?|ttf|mp4|pdf)$/i,
  /@\d+x\./i, // logo@2x.png
  /sentry|wixpress|sentry-next|ingest\.|@sentry/i,
  /^(?:example|test|user|name|your|you|email|someone|john\.?doe|jane\.?doe)@/i,
  /@(?:example|domain|yourdomain|email|test|sample|mysite|website)\.(?:com|org|net)$/i,
  /^[a-f0-9]{24,}@/i, // hashed tracking ids
  /@(?:godaddy|wix|squarespace|wordpress|shopify|mailchimp|hubspot)\.com$/i,
];

export const ROLE_LOCAL_PARTS = new Set([
  'info', 'contact', 'hello', 'hi', 'admin', 'administrator', 'office', 'mail', 'email',
  'sales', 'support', 'help', 'service', 'services', 'customerservice', 'care',
  'enquiries', 'enquiry', 'inquiries', 'inquiry', 'bookings', 'booking', 'reservations',
  'reception', 'frontdesk', 'team', 'marketing', 'billing', 'accounts', 'accounting',
  'finance', 'hr', 'jobs', 'careers', 'recruitment', 'press', 'media', 'webmaster',
  'noreply', 'no-reply', 'donotreply', 'orders', 'shop', 'store', 'general', 'feedback',
]);

export function isRoleEmail(email: string): boolean {
  const local = email.split('@')[0].toLowerCase().replace(/[._-]?\d+$/, '');
  return ROLE_LOCAL_PARTS.has(local);
}

function decodeCloudflare(hex: string): string | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length < 4 || hex.length % 2) return null;
  const key = parseInt(hex.slice(0, 2), 16);
  let out = '';
  for (let i = 2; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return out;
}

function deobfuscate(text: string): string {
  return text
    .replace(/\s*[\[({<]\s*at\s*[\])}>]\s*/gi, '@')
    .replace(/\s*[\[({<]\s*dot\s*[\])}>]\s*/gi, '.');
}

export function cleanEmail(raw: string): string | null {
  let e = raw.trim().toLowerCase();
  try {
    e = decodeURIComponent(e);
  } catch {
    /* keep as is */
  }
  e = e.replace(/^mailto:/, '').split('?')[0].replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  const m = e.match(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/);
  if (!m) return null;
  if (JUNK_PATTERNS.some((re) => re.test(e))) return null;
  return e;
}

export function extractEmails(html: string, text: string): string[] {
  const found: string[] = [];

  for (const m of html.matchAll(/mailto:([^"'?\s>]+)/gi)) found.push(m[1]);

  for (const m of html.matchAll(/data-cfemail\s*=\s*["']([0-9a-f]+)["']/gi)) {
    const d = decodeCloudflare(m[1]);
    if (d) found.push(d);
  }
  for (const m of html.matchAll(/email-protection#([0-9a-f]+)/gi)) {
    const d = decodeCloudflare(m[1]);
    if (d) found.push(d);
  }

  found.push(...(text.match(EMAIL_RE) || []));
  found.push(...(deobfuscate(text).match(EMAIL_RE) || []));

  const out = new Set<string>();
  for (const raw of found) {
    const e = cleanEmail(raw);
    if (e) out.add(e);
  }
  return [...out];
}

function registrableHost(url?: string | null): string | null {
  if (!url) return null;
  try {
    const host = new URL(url.startsWith('http') ? url : `https://${url}`).hostname.toLowerCase();
    return host.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Best first: on the business's own domain, then personal before role
 * addresses (a named person converts better than info@), then the rest.
 */
export function rankEmails(emails: string[], websiteUrl?: string | null): string[] {
  const host = registrableHost(websiteUrl);
  const score = (e: string) => {
    const domain = e.split('@')[1];
    const ownDomain = host && (domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`));
    return (ownDomain ? 0 : 2) + (isRoleEmail(e) ? 1 : 0);
  };
  return [...new Set(emails)].sort((a, b) => score(a) - score(b));
}
