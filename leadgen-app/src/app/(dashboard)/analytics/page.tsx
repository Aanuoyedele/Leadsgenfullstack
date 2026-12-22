'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, Mail, Phone, Sparkles, BarChart3, TrendingUp } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { AreaTrendChart } from '@/components/dashboard/charts';
import {
  Page,
  PageHeader,
  Panel,
  PanelTitle,
  IconBubble,
  StatCard,
  EmptyState,
  PageLoader,
  GREEN,
  ORANGE,
  SAGE,
  FOREST,
} from '@/components/dashboard/ui';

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

const STATUS_COLORS: Record<string, string> = {
  completed: GREEN,
  running: ORANGE,
  queued: SAGE,
  paused: '#C9876C',
  failed: '#B84A4A',
  canceled: '#B9BFB8',
};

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
      const [statsResult, jobsResult] = await Promise.all([api.getLeadStats(), api.getJobs(1, 100)]);
      if (statsResult.data) setLeadStats(statsResult.data);
      if (jobsResult.data) setJobs(jobsResult.data.jobs);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) return <PageLoader />;

  const total = leadStats?.total ?? 0;
  const withEmail = leadStats?.withEmail ?? 0;
  const withPhone = leadStats?.withPhone ?? 0;
  const enriched = leadStats?.enriched ?? 0;

  if (total === 0) {
    return (
      <Page>
        <PageHeader eyebrow="Insights" title="Lead" accent="analytics" />
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="Nothing to report yet"
          body="Analytics fill in once you have collected leads."
          action={
            <Link href="/search/new" className="btn-primary">
              Run a search
            </Link>
          }
        />
      </Page>
    );
  }

  // Oldest → newest, last 20 searches, for the yield curve.
  const timeline = [...jobs]
    .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    .slice(-20);
  const timelineValues = timeline.map((j) => j.leadsFound ?? 0);
  const timelineLabels = timeline.map((j) =>
    new Date(j.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  );
  const avgYield = timeline.length ? Math.round(timelineValues.reduce((s, v) => s + v, 0) / timeline.length) : 0;
  const best = timeline.length ? Math.max(...timelineValues) : 0;

  const topSearches = [...jobs]
    .filter((j) => (j.leadsFound ?? 0) > 0)
    .sort((a, b) => b.leadsFound - a.leadsFound)
    .slice(0, 6);
  const maxLeads = topSearches.length ? topSearches[0].leadsFound : 0;

  const statusCounts = Object.entries(
    jobs.reduce<Record<string, number>>((acc, job) => {
      acc[job.status] = (acc[job.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <Page>
      <PageHeader
        eyebrow="Insights"
        title="Lead"
        accent="analytics"
        description={`${total.toLocaleString()} leads across ${jobs.length} searches`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Leads"
          icon={<Users className="h-4 w-4" />}
          value={total}
          share={{ value: enriched, total }}
          color={GREEN}
          left={{ label: 'Enriched', value: enriched }}
          right={{ label: 'Pending', value: total - enriched }}
        />
        <StatCard
          title="With Phone"
          icon={<Phone className="h-4 w-4" />}
          value={withPhone}
          share={{ value: withPhone, total }}
          color={ORANGE}
          left={{ label: 'Rate %', value: leadStats?.phoneRate ?? 0 }}
          right={{ label: 'Missing', value: total - withPhone }}
        />
        <StatCard
          title="With Email"
          icon={<Mail className="h-4 w-4" />}
          value={withEmail}
          share={{ value: withEmail, total }}
          color={SAGE}
          left={{ label: 'Rate %', value: leadStats?.emailRate ?? 0 }}
          right={{ label: 'Missing', value: total - withEmail }}
        />
        <StatCard
          title="Enriched"
          icon={<Sparkles className="h-4 w-4" />}
          value={enriched}
          share={{ value: enriched, total }}
          color={FOREST}
          left={{ label: 'Done', value: enriched }}
          right={{ label: 'Queue', value: total - enriched }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 [&>*]:min-w-0">
        {/* Yield curve */}
        <Panel className="flex flex-col xl:col-span-8">
          <PanelTitle
            title="Leads per Search"
            hint={`Your last ${timeline.length} searches, oldest to newest`}
            action={
              <IconBubble>
                <TrendingUp className="h-4 w-4" />
              </IconBubble>
            }
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <div className="rounded-[14px] bg-[#f1f3ef] px-3.5 py-2">
              <p className="text-[18px] font-medium leading-tight tabular-nums">{avgYield}</p>
              <p className="text-[11px] text-black/50">Average per search</p>
            </div>
            <div className="rounded-[14px] bg-[#f1f3ef] px-3.5 py-2">
              <p className="text-[18px] font-medium leading-tight tabular-nums">{best}</p>
              <p className="text-[11px] text-black/50">Best search</p>
            </div>
          </div>
          <div className="mt-8 h-[220px]">
            <AreaTrendChart values={timelineValues} labels={timelineLabels} color={GREEN} />
          </div>
          <div className="mt-2 flex justify-between text-[10.5px] text-black/40">
            <span>{timelineLabels[0]}</span>
            <span>{timelineLabels[timelineLabels.length - 1]}</span>
          </div>
        </Panel>

        {/* Status mix */}
        <Panel className="flex flex-col xl:col-span-4">
          <PanelTitle title="Searches by Status" hint={`${jobs.length} searches in total`} />
          <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-[#eef0ec]">
            {statusCounts.map(([status, count]) => (
              <span
                key={status}
                title={`${status}: ${count}`}
                style={{ width: `${(count / Math.max(jobs.length, 1)) * 100}%`, background: STATUS_COLORS[status] ?? '#B9BFB8' }}
              />
            ))}
          </div>
          <ul className="mt-5 space-y-2">
            {statusCounts.map(([status, count]) => (
              <li key={status} className="flex items-center justify-between rounded-[14px] bg-[#f6f7f4] px-4 py-3">
                <span className="flex items-center gap-2 text-[13px] capitalize text-black/65">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[status] ?? '#B9BFB8' }} />
                  {status}
                </span>
                <span className="text-[15px] font-medium tabular-nums text-[#141a16]">{count}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Top searches */}
        {topSearches.length > 0 && (
          <Panel className="xl:col-span-12">
            <PanelTitle title="Top Searches" hint={`Your ${topSearches.length} highest-yielding searches`} />
            <div className="mt-5 space-y-3">
              {topSearches.map((job, i) => {
                const pct = maxLeads > 0 ? (job.leadsFound / maxLeads) * 100 : 0;
                return (
                  <Link
                    key={job.id}
                    href={`/search/${job.id}`}
                    className="flex items-center gap-4 rounded-[14px] p-1 transition hover:bg-[#f6f7f4]"
                  >
                    <div className="w-32 shrink-0 min-w-0 sm:w-56">
                      <p className="truncate text-[14px] capitalize text-[#141a16]">{job.keywords?.join(', ') || 'Untitled search'}</p>
                      <p className="truncate text-[12px] text-black/45">{job.location}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="relative h-7 overflow-hidden rounded-[8px]"
                        style={{
                          width: `${Math.max(pct, 3)}%`,
                          background:
                            i === 0
                              ? 'linear-gradient(90deg, #F2A488 0%, #E4562E 100%)'
                              : 'linear-gradient(90deg, #9CC3A4 0%, #375F44 100%)',
                        }}
                      >
                        <span
                          className="absolute inset-0 opacity-30"
                          style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.9) 0 1px, transparent 1px 5px)' }}
                        />
                      </div>
                    </div>
                    <span className="w-12 shrink-0 text-right text-[15px] font-medium tabular-nums text-[#141a16]">
                      {job.leadsFound.toLocaleString()}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Panel>
        )}
      </div>
    </Page>
  );
}
