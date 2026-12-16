'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

interface Credits {
  available: number;
  reserved: number;
  lifetime: number;
}

/**
 * Read-only by design. Integration keys (Google Places, OpenAI, Stripe) are read
 * from the server environment at boot — there is no endpoint to change them from
 * the browser, and pretending otherwise would be misleading.
 */
export default function SettingsPage() {
  const router = useRouter();
  const { user, organization, isLoading: authLoading, isAuthenticated } = useAuth();
  const [credits, setCredits] = useState<Credits | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isAuthenticated) {
      api
        .getCredits()
        .then((result) => {
          if (result.data) setCredits(result.data);
        })
        .finally(() => setIsLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  const account = [
    { label: 'Name', value: user?.name || '—' },
    { label: 'Email', value: user?.email || '—' },
    { label: 'Organization', value: organization?.name || '—' },
  ];

  const creditRows = [
    { label: 'Available', value: credits?.available ?? 0 },
    { label: 'Reserved', value: credits?.reserved ?? 0 },
    { label: 'Lifetime', value: credits?.lifetime ?? 0 },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-3xl">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="eyebrow text-[var(--muted-foreground)]">Account</p>
        <h1 className="display-title text-[var(--primary)] text-4xl mt-2">Settings</h1>
      </div>

      <section className="mt-10">
        <h2 className="eyebrow text-[var(--muted-foreground)]">Account</h2>
        <dl className="border border-[var(--border)] mt-4">
          {account.map((row) => (
            <div
              key={row.label}
              className="flex justify-between gap-4 p-4 border-b border-[var(--border)] last:border-b-0"
            >
              <dt className="text-sm text-[var(--muted-foreground)]">{row.label}</dt>
              <dd className="text-sm font-medium text-[var(--foreground)] text-right break-all">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="eyebrow text-[var(--muted-foreground)]">Credits</h2>
        <div className="grid grid-cols-3 border border-[var(--border)] mt-4">
          {creditRows.map((row) => (
            <div key={row.label} className="p-4 border-r border-[var(--border)] last:border-r-0">
              <p className="eyebrow text-[var(--muted-foreground)]">{row.label}</p>
              <p className="text-2xl font-semibold text-[var(--primary)] mt-1">
                {row.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--muted-foreground)] mt-2">
          One credit is consumed per lead stored.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="eyebrow text-[var(--muted-foreground)]">Integrations</h2>
        <div className="border border-[var(--border)] mt-4 p-5">
          <p className="text-sm text-[var(--foreground)]">
            Google Places, OpenAI and Stripe keys are read from the server environment
            when the API starts.
          </p>
          <p className="text-sm text-[var(--muted-foreground)] mt-2">
            To change one, update the environment variable on the host and restart the
            API. They are deliberately not editable from the browser.
          </p>
        </div>
      </section>
    </div>
  );
}
