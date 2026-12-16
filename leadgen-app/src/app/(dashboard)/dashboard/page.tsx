'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MapPin, Plus, ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import LeadsTrendChart, { TrendPoint } from '@/components/LeadsTrendChart';
import Link from 'next/link';

interface Stats {
  totalJobs: number;
  totalLeads: number;
  availableCredits: number;
  reservedCredits: number;
}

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

const STATUS_CLASS: Record<string, string> = {
  completed: 'badge-done',
  running: 'badge-scraping',
  queued: 'badge-pending',
  paused: 'badge-pending',
  failed: 'badge-failed',
  canceled: 'badge-failed',
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [leadStats, setLeadStats] = useState<LeadStats | null>(null);
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    if (isAuthenticated) {
      loadDashboardData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [statsResult, leadStatsResult, jobsResult] = await Promise.all([
        api.getOrganizationStats(),
        api.getLeadStats(),
        // Wide fetch so the trend has a real series; the list below slices it.
        api.getJobs(1, 100),
      ]);

      if (statsResult.data) setStats(statsResult.data);
      if (leadStatsResult.data) setLeadStats(leadStatsResult.data);
      if (jobsResult.data) setAllJobs(jobsResult.data.jobs);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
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

  const totalLeads = stats?.totalLeads ?? 0;
  const totalJobs = stats?.totalJobs ?? 0;
  const availableCredits = stats?.availableCredits ?? 0;
  const reservedCredits = stats?.reservedCredits ?? 0;

  const recentJobs = allJobs.slice(0, 6);

  const trendPoints: TrendPoint[] = allJobs.map((job) => ({
    date: job.createdAt,
    leads: job.leadsFound ?? 0,
    label: job.keywords?.join(', ') || 'Untitled search',
  }));

  const tiles = [
    { label: 'Total leads', value: totalLeads },
    { label: 'Searches run', value: totalJobs },
    { label: 'Credits available', value: availableCredits },
    { label: 'Credits reserved', value: reservedCredits },
  ];

  const coverage = leadStats
    ? [
        {
          label: 'With email',
          count: leadStats.withEmail,
          total: leadStats.total,
          rate: leadStats.emailRate,
        },
        {
          label: 'With phone',
          count: leadStats.withPhone,
          total: leadStats.total,
          rate: leadStats.phoneRate,
        },
        {
          label: 'Enriched',
          count: leadStats.enriched,
          total: leadStats.total,
          rate:
            leadStats.total > 0
              ? Math.round((leadStats.enriched / leadStats.total) * 100)
              : 0,
        },
      ]
    : [];

  return (
    <div className="p-6 lg:p-10 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="eyebrow text-[var(--muted-foreground)]">
            {user?.name ? `Signed in as ${user.name}` : 'Dashboard'}
          </p>
          <h1 className="display-title text-[var(--primary)] text-4xl mt-2">Overview</h1>
        </div>
        <Link href="/search/new" className="btn-primary">
          <Plus className="w-4 h-4" />
          New search
        </Link>
      </div>

      {/* Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] border-b-0 mt-8">
        {tiles.map((tile) => (
          <div
            key={tile.label}
            className="p-5 border-b border-r border-[var(--border)] last:border-r-0"
          >
            <p className="eyebrow text-[var(--muted-foreground)]">{tile.label}</p>
            <p className="text-3xl font-semibold text-[var(--primary)] mt-2 tabular-nums">
              {tile.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Trend — cumulative leads, derived from real job history */}
      <section className="mt-10">
        <LeadsTrendChart points={trendPoints} />
      </section>

      {/* Contact coverage — real counts from the leads table */}
      <section className="mt-10">
        <h2 className="eyebrow text-[var(--muted-foreground)]">Contact coverage</h2>

        {leadStats && leadStats.total > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[var(--border)] border border-[var(--border)] mt-4">
            {coverage.map((item) => (
              <div key={item.label} className="bg-[var(--card)] p-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[var(--foreground)]">
                    {item.label}
                  </span>
                  <span className="text-sm font-semibold text-[var(--primary)] tabular-nums">
                    {item.rate}%
                  </span>
                </div>
                <div className="progress-bar-container mt-3">
                  <div className="progress-bar-fill" style={{ width: `${item.rate}%` }} />
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-2 tabular-nums">
                  {item.count.toLocaleString()} of {item.total.toLocaleString()} leads
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)] mt-4">
            No leads yet. Coverage appears once your first search completes.
          </p>
        )}
      </section>

      {/* Recent searches */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="eyebrow text-[var(--muted-foreground)]">Recent searches</h2>
          {recentJobs.length > 0 && (
            <Link
              href="/history"
              className="text-sm text-[var(--secondary-hover)] font-medium hover:underline inline-flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {recentJobs.length > 0 ? (
          <div className="border border-[var(--border)] mt-4">
            {recentJobs.map((job) => (
              <Link
                key={job.id}
                href={`/search/${job.id}`}
                className="flex flex-wrap items-center gap-3 justify-between p-4 border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--primary-soft)] transition"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[var(--foreground)] truncate">
                    {job.keywords?.join(', ') || 'Untitled search'}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {job.location}
                    <span aria-hidden>·</span>
                    {formatDate(job.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className={STATUS_CLASS[job.status] || 'badge-brand'}>
                    {job.status}
                  </span>
                  <span className="text-sm tabular-nums text-[var(--foreground)] w-20 text-right">
                    {job.leadsFound.toLocaleString()} leads
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-[var(--border)] mt-4 p-10 text-center">
            <p className="text-[var(--foreground)] font-medium">No searches yet</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-1 mb-5">
              Run a search to start collecting leads.
            </p>
            <Link href="/search/new" className="btn-primary">
              <Plus className="w-4 h-4" />
              New search
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
