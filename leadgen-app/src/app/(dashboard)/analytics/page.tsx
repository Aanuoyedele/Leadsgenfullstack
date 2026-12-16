'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import LeadsTrendChart, { TrendPoint } from '@/components/LeadsTrendChart';

interface LeadStats {
  total: number;
  withEmail: number;
  withPhone: number;
  enriched: number;
  emailRate: number;
  phoneRate: number;
}

interface Job {
  id: string;
  keywords: string[];
  location: string;
  status: string;
  leadsFound: number;
  createdAt: string;
}

const BAR_COLOR = '#376044';

export default function AnalyticsPage() {
  const router = useRouter();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [leadStats, setLeadStats] = useState<LeadStats | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isAuthenticated) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  const load = async () => {
    setIsLoading(true);
    try {
      const [statsResult, jobsResult] = await Promise.all([
        api.getLeadStats(),
        api.getJobs(1, 100),
      ]);
      if (statsResult.data) setLeadStats(statsResult.data);
      if (jobsResult.data) setJobs(jobsResult.data.jobs);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  const total = leadStats?.total ?? 0;

  const tiles = [
    { label: 'Total leads', value: total },
    { label: 'With email', value: leadStats?.withEmail ?? 0, rate: leadStats?.emailRate },
    { label: 'With phone', value: leadStats?.withPhone ?? 0, rate: leadStats?.phoneRate },
    {
      label: 'Enriched',
      value: leadStats?.enriched ?? 0,
      rate: total > 0 ? Math.round(((leadStats?.enriched ?? 0) / total) * 100) : 0,
    },
  ];

  const trendPoints: TrendPoint[] = jobs.map((job) => ({
    date: job.createdAt,
    leads: job.leadsFound ?? 0,
    label: job.keywords?.join(', ') || 'Untitled search',
  }));

  // Top searches by yield — single series, so one colour for every bar.
  const topSearches = [...jobs]
    .filter((j) => (j.leadsFound ?? 0) > 0)
    .sort((a, b) => b.leadsFound - a.leadsFound)
    .slice(0, 8);
  const maxLeads = topSearches.length ? topSearches[0].leadsFound : 0;

  const statusCounts = jobs.reduce<Record<string, number>>((acc, job) => {
    acc[job.status] = (acc[job.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 lg:p-10 max-w-6xl">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="eyebrow text-[var(--muted-foreground)]">Insights</p>
        <h1 className="display-title text-[var(--primary)] text-4xl mt-2">Analytics</h1>
      </div>

      {total === 0 ? (
        <div className="border border-[var(--border)] mt-8 p-10 text-center">
          <p className="text-[var(--foreground)] font-medium">Nothing to report yet</p>
          <p className="text-sm text-[var(--muted-foreground)] mt-1 mb-5">
            Analytics fill in once you have collected leads.
          </p>
          <Link href="/search/new" className="btn-primary">
            Run a search
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] border-b-0 mt-8">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="p-5 border-b border-r border-[var(--border)] last:border-r-0"
              >
                <p className="eyebrow text-[var(--muted-foreground)]">{tile.label}</p>
                <p className="text-3xl font-semibold text-[var(--primary)] mt-2">
                  {tile.value.toLocaleString()}
                </p>
                {tile.rate !== undefined && (
                  <p className="text-xs text-[var(--muted-foreground)] mt-1 tabular-nums">
                    {tile.rate}% of all leads
                  </p>
                )}
              </div>
            ))}
          </div>

          <section className="mt-10">
            <LeadsTrendChart points={trendPoints} />
          </section>

          {topSearches.length > 0 && (
            <section className="mt-10 border border-[var(--border)] p-5">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">
                Leads by search
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-1 mb-5">
                Your {topSearches.length} highest-yielding searches
              </p>

              <div className="space-y-3">
                {topSearches.map((job) => {
                  const pct = maxLeads > 0 ? (job.leadsFound / maxLeads) * 100 : 0;
                  return (
                    <div key={job.id} className="flex items-center gap-4">
                      <div className="w-40 sm:w-56 shrink-0 min-w-0">
                        <p className="text-sm text-[var(--foreground)] truncate">
                          {job.keywords?.join(', ') || 'Untitled search'}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] truncate">
                          {job.location}
                        </p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div
                          className="h-4"
                          style={{
                            width: `${Math.max(pct, 2)}%`,
                            background: BAR_COLOR,
                            borderTopRightRadius: 4,
                            borderBottomRightRadius: 4,
                          }}
                        />
                      </div>
                      <span className="text-sm tabular-nums text-[var(--foreground)] w-14 text-right shrink-0">
                        {job.leadsFound.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="mt-10">
            <h2 className="eyebrow text-[var(--muted-foreground)]">Searches by status</h2>
            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-4 border border-[var(--border)] p-5">
              {Object.entries(statusCounts).map(([status, count]) => (
                <div key={status}>
                  <p className="text-2xl font-semibold text-[var(--primary)] tabular-nums">
                    {count}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)] capitalize">{status}</p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
