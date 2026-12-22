/* Builds wa.me links from the phone numbers stored on leads. */

/** Calling codes for the countries LeadGen searches (backend: src/common/countries.ts). */
const CALLING_CODES: Record<string, string> = {
  NG: '234',
  GB: '44',
  US: '1',
  CA: '1',
  AU: '61',
  IE: '353',
  NZ: '64',
  AE: '971',
};

/** Older leads have no country saved; their address usually ends with it. */
const ADDRESS_COUNTRIES: Array<[RegExp, string]> = [
  [/\bnigeria\b/i, 'NG'],
  [/\b(united kingdom|uk|england|scotland|wales|northern ireland)\b/i, 'GB'],
  [/\b(united states|usa)\b|\b[A-Z]{2} \d{5}(-\d{4})?\b/, 'US'],
  [/\bcanada\b/i, 'CA'],
  [/\baustralia\b/i, 'AU'],
  [/\bireland\b/i, 'IE'],
  [/\bnew zealand\b/i, 'NZ'],
  [/\b(united arab emirates|uae)\b/i, 'AE'],
];

export function countryFromAddress(address?: string | null): string | null {
  if (!address) return null;
  for (const [re, code] of ADDRESS_COUNTRIES) if (re.test(address)) return code;
  return null;
}

/**
 * Turns a stored phone number into the digits-only international form wa.me
 * expects (e.g. UK "07907 603113" -> "447907603113"). Returns null when the
 * number can't be made international, e.g. a local number with no country.
 */
export function toWhatsAppNumber(
  phone?: string | null,
  country?: string | null,
  address?: string | null,
): string | null {
  if (!phone) return null;
  country = country || countryFromAddress(address);
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  let intl: string;
  if (trimmed.startsWith('+')) {
    intl = digits;
  } else if (digits.startsWith('00')) {
    intl = digits.slice(2);
  } else {
    const code = country ? CALLING_CODES[country.toUpperCase()] : undefined;
    if (!code) return null;
    if (code === '1') {
      // North America: 10-digit national numbers, sometimes written with a leading 1.
      intl = digits.length === 11 && digits.startsWith('1') ? digits : `1${digits}`;
    } else if (digits.startsWith(code) && digits.length > code.length + 8) {
      // Already international but written without the "+".
      intl = digits;
    } else {
      // Drop the national trunk prefix (the leading 0) before adding the code.
      intl = code + digits.replace(/^0+/, '');
    }
  }

  // E.164 numbers are at most 15 digits; anything far shorter isn't dialable.
  return intl.length >= 8 && intl.length <= 15 ? intl : null;
}

/** wa.me link that opens a chat with the business, with an editable greeting. */
export function whatsAppLink(
  phone?: string | null,
  country?: string | null,
  name?: string | null,
  address?: string | null,
): string | null {
  const number = toWhatsAppNumber(phone, country, address);
  if (!number) return null;
  const greeting = name ? `Hi ${name}, ` : '';
  return `https://wa.me/${number}${greeting ? `?text=${encodeURIComponent(greeting)}` : ''}`;
}
