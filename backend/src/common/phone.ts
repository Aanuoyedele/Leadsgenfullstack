import { parsePhoneNumberFromString, CountryCode as PhoneCountry } from 'libphonenumber-js';

/**
 * Formats a phone number in international form ("+44 20 7946 0958") using the
 * job's country to interpret local numbers. Anything that does not parse as a
 * valid number is returned trimmed but otherwise untouched, so no data is lost.
 */
export function formatPhone(raw: string | null | undefined, country?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const parsed = parsePhoneNumberFromString(trimmed, (country || 'NG').toUpperCase() as PhoneCountry);
  if (parsed && parsed.isValid()) return parsed.formatInternational();
  return trimmed;
}
