'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Mail, Building2, Infinity as InfinityIcon, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Page, PageHeader, Panel, PanelTitle, IconBubble, PageLoader } from '@/components/dashboard/ui';
import { BarcodeBars } from '@/components/dashboard/charts';

interface Credits {
  available: number;
  reserved: number;
  lifetime: number;
  unlimited?: boolean;
}

/**
 * Read-only by design. Integration keys (Google Places, OpenAI, Stripe) are read
 * from the server environment at boot — there is no endpoint to change them from
 * the browser, and pretending otherwise would be misleading.
 */
export default function SettingsPage() {
  const router = useRouter();
  const { user, organization, logout, isLoading: authLoading, isAuthenticated } = useAuth();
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

  if (authLoading || isLoading) return <PageLoader />;

  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  const account = [
    { label: 'Name', value: user?.name || '—', icon: <User className="h-4 w-4" /> },
    { label: 'Email', value: user?.email || '—', icon: <Mail className="h-4 w-4" /> },
    { label: 'Organization', value: organization?.name || '—', icon: <Building2 className="h-4 w-4" /> },
  ];

  const used = credits ? Math.max(credits.lifetime - credits.available, 0) : 0;

  return (
    <Page>
      <PageHeader eyebrow="Account" title="Your" accent="settings" description="Profile, plan and how integrations are configured." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 [&>*]:min-w-0">
        {/* Profile */}
        <Panel className="xl:col-span-7">
          <PanelTitle title="Profile" />
          <div className="mt-4 flex items-center gap-4 rounded-[16px] bg-[#f6f7f4] p-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[20px] font-semibold text-white">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[17px] font-medium text-[#141a16]">{user?.name || 'Your account'}</p>
              <p className="truncate text-[13px] text-black/50">{user?.email}</p>
            </div>
          </div>
          <dl className="mt-3 divide-y divide-black/[0.05]">
            {account.map((row) => (
              <div key={row.label} className="flex items-center gap-3 py-3.5">
                <IconBubble>{row.icon}</IconBubble>
                <dt className="text-[13px] text-black/55">{row.label}</dt>
                <dd className="ml-auto min-w-0 truncate text-right text-[14px] font-medium text-[#141a16]">{row.value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/auth/login');
            }}
            className="btn-outline mt-3 w-full sm:w-auto"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </Panel>

        {/* Plan */}
        <Panel className="flex flex-col xl:col-span-5">
          <PanelTitle
            title="Plan & credits"
            action={
              <IconBubble>
                <InfinityIcon className="h-4 w-4" />
              </IconBubble>
            }
          />
          {credits?.unlimited ? (
            <>
              <p className="mt-1 text-[34px] font-medium leading-none tracking-tight text-[#141a16]">Unlimited</p>
              <p className="mt-2 text-[13px] text-black/55">Searches on this account are never limited by credits.</p>
              <div className="mt-6">
                <BarcodeBars value={1} total={1} color="#375F44" />
              </div>
              <p className="mt-3 text-[12px] text-black/45">Admin plan · no metering</p>
            </>
          ) : (
            <>
              <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">
                {(credits?.available ?? 0).toLocaleString()}
                <span className="ml-1.5 text-[13px] font-normal text-black/45">credits left</span>
              </p>
              <div className="mt-6">
                <BarcodeBars value={credits?.available ?? 0} total={credits?.lifetime ?? 0} color="#375F44" />
              </div>
              <div className="mt-3 flex justify-between text-[12px] text-black/55">
                <span>
                  Used <b className="font-semibold text-[#141a16]">{used.toLocaleString()}</b>
                </span>
                <span>
                  Reserved <b className="font-semibold text-[#141a16]">{(credits?.reserved ?? 0).toLocaleString()}</b>
                </span>
              </div>
              <p className="mt-auto pt-4 text-[12px] text-black/45">One credit is consumed per lead stored.</p>
            </>
          )}
        </Panel>

        {/* Integrations */}
        <Panel className="xl:col-span-12">
          <PanelTitle
            title="Integrations"
            action={
              <IconBubble>
                <KeyRound className="h-4 w-4" />
              </IconBubble>
            }
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {['Google Places', 'OpenAI', 'Companies House', 'ABN Lookup', 'Foursquare', 'Hunter'].map((name) => (
              <span key={name} className="rounded-full border border-black/[0.06] px-3 py-1 text-[12px] text-black/60">
                {name}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[13px] text-[#141a16]">API keys are read from the server environment when the API starts.</p>
          <p className="mt-1 text-[13px] text-black/55">
            To change one, update the environment variable on the host and restart the API. They are deliberately not editable from the browser.
          </p>
        </Panel>
      </div>
    </Page>
  );
}
