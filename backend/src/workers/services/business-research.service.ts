import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { classifySocialUrl, SocialLinks } from '../../common/social-links';
import {
  bookingPlatformOf,
  BookingPlatform,
  isBookingPage,
  looksAdult,
  MatchConfidence,
  RegisteredAddressType,
  TradingStatus,
} from '../../common/research';

export interface BusinessResearchInput {
  name: string;
  category?: string | null;
  /** For registry leads this is the registered office; for map leads, the shop. */
  address?: string | null;
  isRegistry: boolean;
  countryName?: string | null;
  registrationNumber?: string | null;
  incorporatedOn?: Date | null;
  website?: string | null;
}

/** Facts found by research. Everything is optional: absence means "not found". */
export interface BusinessResearchResult {
  skipped?: string;
  tradingName?: string;
  tradingAddress?: string;
  phone?: string;
  email?: string;
  website?: string;
  websiteWeak?: boolean;
  bookingUrl?: string;
  bookingPlatform?: BookingPlatform;
  socialLinks: SocialLinks;
  reviews?: string;
  hours?: string;
  tradingStatus?: TradingStatus;
  matchConfidence?: MatchConfidence;
  registeredAddressType?: RegisteredAddressType;
  offTarget?: boolean;
  offTargetReason?: string;
  note?: string;
  evidence?: string;
  pitchAngle?: string;
  sources: string[];
}

const TRADING: TradingStatus[] = ['trading', 'likely_trading', 'new_no_footprint', 'unclear'];
const MATCH: MatchConfidence[] = ['confirmed', 'probable_address', 'probable_name', 'unconfirmed', 'none'];
const ADDRESS: RegisteredAddressType[] = ['shop', 'business_unit', 'residential', 'virtual_office', 'overseas', 'unknown'];

/**
 * Desk research for one business, the way a person would do it: search the
 * company name and address, look for booking pages (Fresha, Treatwell, Booksy,
 * Vagaro), business social profiles and directory listings, and judge whether
 * the business needs a website.
 *
 * The model only relays what search results show. Every URL it returns is
 * re-validated (booking hosts, social patterns), and anything that is not a
 * public business channel is dropped. Directors and home addresses are never
 * requested or stored.
 */
@Injectable()
export class BusinessResearchService {
  private readonly logger = new Logger(BusinessResearchService.name);
  private openai: OpenAI | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) this.openai = new OpenAI({ apiKey });
  }

  get isEnabled(): boolean {
    return this.openai !== null;
  }

  async research(input: BusinessResearchInput): Promise<BusinessResearchResult> {
    const empty: BusinessResearchResult = { socialLinks: {}, sources: [] };

    if (looksAdult(input.name)) {
      return {
        ...empty,
        skipped: 'Possible adult services: not researched',
        offTarget: true,
        offTargetReason: 'Possible adult services: do not pitch',
      };
    }
    if (!this.openai) {
      return { ...empty, skipped: 'OPENAI_API_KEY is not configured: research is disabled.' };
    }

    let raw: any;
    try {
      raw = await this.ask(input);
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0] : 'unknown';
      this.logger.warn(`Research failed for "${input.name}": ${message}`);
      return { ...empty, skipped: message };
    }
    if (!raw || typeof raw !== 'object') return { ...empty, skipped: 'No usable research result' };

    return this.sanitise(raw, input);
  }

  private async ask(input: BusinessResearchInput): Promise<unknown> {
    const facts = [
      `Name: ${input.name}`,
      input.category && `Category: ${input.category}`,
      input.address && `${input.isRegistry ? 'Registered office' : 'Address'}: ${input.address}`,
      input.countryName && `Country: ${input.countryName}`,
      input.registrationNumber && `Company number: ${input.registrationNumber}`,
      input.incorporatedOn && `Incorporated: ${input.incorporatedOn.toISOString().slice(0, 10)}`,
      input.website && `Known website: ${input.website}`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await this.openai!.responses.create({
      model: 'gpt-4o',
      tools: [{ type: 'web_search' }],
      input: `You research small businesses for a web-design agency that pitches websites.

BUSINESS
${facts}

${input.isRegistry
  ? 'This is a company from the official register. The registered office may be an accountant, a virtual office or a home, not where it trades. Find out what it trades as and where, if anywhere.'
  : 'This business came from a maps listing, so the address is where it trades.'}

Search the web: the name, the name plus area, the address, and booking platforms (Fresha, Treatwell, Booksy, Vagaro, Setmore), Instagram, Facebook, TikTok, Google and directories.

RULES
- Use public business channels only: booking pages, business social profiles, directories, the business's own site.
- Never include directors' or owners' names, personal phone numbers, or home addresses.
- If the name suggests adult services, stop and set offTarget true.
- Only report URLs that actually appeared in search results. Never guess or construct one.
- If a salon at the registered address was found but no page names this company, matchConfidence is "probable_address". If only the name matches, "probable_name".
- If the business is not a fit for a website pitch (not a real local business, a foreign business with the same name, an IT company, a product brand with a good store), set offTarget true and say why.

Return ONLY one JSON object, no prose, with these keys (omit what you could not find):
{
  "tradingName": string,
  "tradingAddress": string (public shop/salon address only),
  "phone": string (business line shown publicly),
  "email": string (business email shown publicly),
  "website": string (own domain, not a booking page),
  "websiteWeak": boolean (site broken, dead, empty sections, template, no contact details),
  "bookingUrl": string (Fresha/Treatwell/Booksy/Vagaro/Setmore page),
  "instagram": string, "facebook": string, "tiktok": string,
  "reviews": string (e.g. "Fresha 5.0 (2,206 reviews), latest a few days old"),
  "hours": string,
  "tradingStatus": "trading" | "likely_trading" | "new_no_footprint" | "unclear",
  "matchConfidence": "confirmed" | "probable_address" | "probable_name" | "unconfirmed" | "none",
  "registeredAddressType": "shop" | "business_unit" | "residential" | "virtual_office" | "overseas" | "unknown",
  "offTarget": boolean, "offTargetReason": string,
  "note": string (one line: why this is or isn't a good website lead),
  "evidence": string (2-4 plain sentences on what you found and what you couldn't confirm),
  "pitchAngle": string (one sentence: what website/SEO work to pitch, based only on what you found),
  "sources": string[] (where you looked, short labels like "Fresha venue page", "web search (name, address)")
}`,
    });

    const text = (response.output_text || '').trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }

  /** Keep only well-formed values; anything doubtful is dropped, never guessed. */
  private sanitise(raw: any, input: BusinessResearchInput): BusinessResearchResult {
    const str = (v: unknown, max = 600) =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
    const url = (v: unknown) => {
      const s = str(v, 500);
      if (!s) return undefined;
      try {
        const u = new URL(s.startsWith('http') ? s : `https://${s}`);
        return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined;
      } catch {
        return undefined;
      }
    };
    const oneOf = <T extends string>(v: unknown, allowed: T[]) =>
      typeof v === 'string' && (allowed as string[]).includes(v) ? (v as T) : undefined;

    const out: BusinessResearchResult = { socialLinks: {}, sources: [] };

    out.tradingName = str(raw.tradingName, 160);
    out.phone = str(raw.phone, 40);
    const email = str(raw.email, 160);
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) out.email = email.toLowerCase();

    // The registered office of a registry lead is not a trading address unless
    // research found the shop there; a home address must never be surfaced.
    out.registeredAddressType = oneOf(raw.registeredAddressType, ADDRESS);
    const trading = str(raw.tradingAddress, 240);
    if (trading && !(input.isRegistry && out.registeredAddressType === 'residential' && sameText(trading, input.address))) {
      out.tradingAddress = trading;
    }

    // Website vs booking page: a booking-platform link is never "the website".
    const site = url(raw.website);
    const booking = url(raw.bookingUrl);
    if (site && isBookingPage(site)) {
      out.bookingUrl = booking ?? site;
    } else {
      out.website = site;
      if (booking && isBookingPage(booking)) out.bookingUrl = booking;
    }
    if (out.bookingUrl) out.bookingPlatform = bookingPlatformOf(out.bookingUrl) ?? undefined;
    out.websiteWeak = raw.websiteWeak === true ? true : undefined;

    for (const key of ['instagram', 'facebook', 'tiktok']) {
      const candidate = str(raw[key], 300);
      if (!candidate) continue;
      const normalised = candidate.startsWith('@') ? `https://www.${key}.com/${candidate.slice(1)}` : candidate;
      const classified = classifySocialUrl(normalised);
      if (classified) out.socialLinks[classified.platform] = classified.url;
    }

    out.reviews = str(raw.reviews, 200);
    out.hours = str(raw.hours, 200);
    out.tradingStatus = oneOf(raw.tradingStatus, TRADING);
    out.matchConfidence = oneOf(raw.matchConfidence, MATCH);
    out.offTarget = raw.offTarget === true ? true : undefined;
    out.offTargetReason = str(raw.offTargetReason, 300);
    out.note = str(raw.note, 300);
    out.evidence = str(raw.evidence, 1200);
    out.pitchAngle = str(raw.pitchAngle, 400);
    out.sources = Array.isArray(raw.sources)
      ? raw.sources.filter((s: unknown) => typeof s === 'string').map((s: string) => s.slice(0, 120)).slice(0, 10)
      : [];

    return out;
  }
}

function sameText(a?: string | null, b?: string | null) {
  if (!a || !b) return false;
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return n(a) === n(b);
}
