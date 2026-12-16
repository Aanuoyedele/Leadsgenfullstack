import { Injectable, Logger } from '@nestjs/common';
import { promises as dns } from 'dns';
import { isRoleEmail } from '../../common/email-extract';

/**
 * valid   — well-formed, and the domain publishes mail servers (MX)
 * risky   — domain exists but has no MX (mail may still work via its A record),
 *           or it is a disposable-address provider
 * invalid — domain does not exist, or explicitly refuses mail (null MX)
 * unknown — DNS lookup failed or timed out; nothing can be concluded
 *
 * This checks the domain, not the mailbox. Confirming a specific mailbox needs
 * an SMTP handshake, which is slow, often blocked on port 25, and is what paid
 * verification services exist for.
 */
export type EmailStatus = 'valid' | 'risky' | 'invalid' | 'unknown';

export interface EmailVerification {
  email: string;
  status: EmailStatus;
  type: 'personal' | 'role';
  freeProvider: boolean;
  reason: string;
}

const FREE_PROVIDERS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'hotmail.com',
  'hotmail.co.uk', 'outlook.com', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'aol.com',
  'proton.me', 'protonmail.com', 'gmx.com', 'zoho.com', 'yandex.com', 'mail.com',
]);

const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org',
  'yopmail.com', 'trashmail.com', 'getnada.com', 'sharklasers.com', 'dispostable.com',
]);

const DNS_TIMEOUT_MS = 5000;

@Injectable()
export class EmailVerifyService {
  private readonly logger = new Logger(EmailVerifyService.name);
  /** Domain verdicts are shared by every address on that domain. */
  private readonly domainCache = new Map<string, { status: EmailStatus; reason: string; at: number }>();
  private readonly cacheTtlMs = 6 * 60 * 60 * 1000;

  async verify(email: string): Promise<EmailVerification> {
    const normalized = email.trim().toLowerCase();
    const domain = normalized.split('@')[1] ?? '';
    const base = {
      email: normalized,
      type: (isRoleEmail(normalized) ? 'role' : 'personal') as 'role' | 'personal',
      freeProvider: FREE_PROVIDERS.has(domain),
    };

    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/.test(normalized)) {
      return { ...base, status: 'invalid', reason: 'Malformed address' };
    }
    if (DISPOSABLE.has(domain)) {
      return { ...base, status: 'risky', reason: 'Disposable email provider' };
    }
    if (FREE_PROVIDERS.has(domain)) {
      // Major providers always accept mail; no need to spend a DNS lookup.
      return { ...base, status: 'valid', reason: 'Major email provider' };
    }

    const verdict = await this.checkDomain(domain);
    return { ...base, ...verdict };
  }

  /** Verifies all, valid first, keeping the caller's ranking within each status. */
  async verifyAll(emails: string[]): Promise<EmailVerification[]> {
    const results = await Promise.all(emails.slice(0, 10).map((e) => this.verify(e)));
    const order: Record<EmailStatus, number> = { valid: 0, unknown: 1, risky: 2, invalid: 3 };
    return results
      .map((r, i) => ({ r, i }))
      .sort((a, b) => order[a.r.status] - order[b.r.status] || a.i - b.i)
      .map(({ r }) => r);
  }

  private async checkDomain(domain: string): Promise<{ status: EmailStatus; reason: string }> {
    const cached = this.domainCache.get(domain);
    if (cached && Date.now() - cached.at < this.cacheTtlMs) {
      return { status: cached.status, reason: cached.reason };
    }

    const verdict = await this.lookup(domain);
    // Do not cache transient failures.
    if (verdict.status !== 'unknown') {
      this.domainCache.set(domain, { ...verdict, at: Date.now() });
    }
    return verdict;
  }

  private async lookup(domain: string): Promise<{ status: EmailStatus; reason: string }> {
    try {
      const mx = await this.withTimeout(dns.resolveMx(domain));
      // RFC 7505 "null MX": the domain explicitly accepts no mail.
      if (mx.length === 1 && (mx[0].exchange === '' || mx[0].exchange === '.')) {
        return { status: 'invalid', reason: 'Domain does not accept email' };
      }
      if (mx.length > 0) return { status: 'valid', reason: 'Domain accepts email' };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOTFOUND') return { status: 'invalid', reason: 'Domain does not exist' };
      if (code !== 'ENODATA') {
        this.logger.debug(`MX lookup for ${domain} failed: ${code ?? (error as Error).message}`);
        return { status: 'unknown', reason: 'Could not check domain' };
      }
    }

    // No MX: mail falls back to the domain's own address record, if any.
    try {
      const a = await this.withTimeout(dns.resolve4(domain));
      if (a.length > 0) return { status: 'risky', reason: 'Domain has no mail server record' };
    } catch {
      /* fall through */
    }
    return { status: 'invalid', reason: 'Domain has no mail servers' };
  }

  private withTimeout<T>(p: Promise<T>): Promise<T> {
    return Promise.race([
      p,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' })), DNS_TIMEOUT_MS),
      ),
    ]);
  }
}
