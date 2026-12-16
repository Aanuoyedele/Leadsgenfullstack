import { EntityType } from '../common/compliance';

export interface DecisionMaker {
  name: string;
  role?: string;
  appointedOn?: string;
  email?: string;
}

/** A business from any non-Google source, normalised before it is saved. */
export interface SourceLead {
  name: string;
  /** Stable id at the source (company number, ABN, Foursquare id). */
  sourceId: string;
  sourceUrl?: string;
  category?: string;
  address?: string;
  postcode?: string;
  phone?: string;
  email?: string;
  website?: string;
  socialLinks?: Record<string, string>;
  latitude?: number;
  longitude?: number;
  entityType?: EntityType | null;
  registrationNumber?: string;
  incorporatedOn?: string;
  decisionMakers?: DecisionMaker[];
  rawData?: unknown;
}

export interface SourceSearchOptions {
  keywords: string[];
  location: string;
  country: string;
  /** Registry sources: only companies registered within this many days. */
  incorporatedWithinDays?: number;
}

export interface LeadSource {
  /** Throws with a clear message when the API key is missing. */
  assertConfigured(): void;
  /**
   * Yields batches so the caller can stop as soon as it has enough leads.
   * Registry sources do not return phone or website; the processor tries to
   * match those businesses on Google afterwards.
   */
  search(options: SourceSearchOptions): AsyncGenerator<SourceLead[]>;
  /** True when results carry no contact details and need a Google match. */
  readonly needsContactMatch: boolean;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
