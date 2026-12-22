'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Search,
  Mail,
  CalendarDays,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  SlidersHorizontal,
  Radar,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { AreaTrendChart, BarcodeBars, DualLineChart, HatchedColumns } from '@/components/dashboard/charts';
import type { DashboardData, DashboardJob } from '@/components/dashboard/types';

const GREEN = '#375F44';
const ORANGE = '#E4562E';
const SAGE = '#6E9B78';
const FOREST = '#223B2A';
const AVATAR_COLORS = [GREEN, ORANGE, SAGE, '#C9876C', FOREST];

const STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: 'Completed', cls: 'bg-[rgba(55,95,68,0.1)] text-[#375F44]' },
  running: { label: 'Running', cls: 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]' },
  queued: { label: 'Queued', cls: 'bg-black/5 text-black/60' },
  paused: { label: 'Paused', cls: 'bg-black/5 text-black/60' },
  failed: { label: 'Failed', cls: 'bg-red-50 text-red-600' },
  canceled: { label: 'Canceled', cls: 'bg-black/5 text-black/50' },
};

const fmt = (n: number) => n.toLocaleString();
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/* ── Building blocks ───────────────────────────────────────────────────── */

function Card({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-[22px] bg-white p-5 shadow-[0_1px_2px_rgba(20,26,22,0.04)] ${className}`}>
      {children}
    </section>
  );
}

function IconBubble({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f3ef] text-black/60">
      {children}
    </span>
  );
}

function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((name, i) => (
        <span
          key={`${name}-${i}`}
          title={name}
          className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white"
          style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
      ))}
      {extra > 0 && (
        <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#f1f3ef] text-[10px] font-semibold text-black/60">
          +{extra}
        </span>
      )}
    </div>
  );
}

function StatCard({
  title,
  icon,
  value,
  share,
  color,
  left,
  right,
}: {
  title: string;
  icon: React.ReactNode;
  value: number;
  share: { value: number; total: number };
  color: string;
  left: { label: string; value: number };
  right: { label: string; value: number };
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-black/70">{title}</p>
        <IconBubble>{icon}</IconBubble>
      </div>
      <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">{fmt(value)}</p>
      <div className="mt-5">
        <BarcodeBars value={share.value} total={share.total} color={color} />
      </div>
      <div className="mt-3 flex items-center justify-between text-[12px]">
        <span className="flex items-center gap-1.5 text-black/55">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {left.label} <b className="font-semibold text-[#141a16] tabular-nums">{fmt(left.value)}</b>
        </span>
        <span className="flex items-center gap-1.5 text-black/55">
          <span className="h-2 w-2 rounded-full bg-[#dfe3dd]" />
          {right.label} <b className="font-semibold text-[#141a16] tabular-nums">{fmt(right.value)}</b>
        </span>
      </div>
    </Card>
  );
}

function Skeleton() {
  const block = 'rounded-[22px] bg-white/70 animate-pulse';
  return (
    <div className="space-y-4 p-4 lg:p-0" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${block} h-[178px]`} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 [&>*]:min-w-0">
        <div className="space-y-4 xl:col-span-8">
          <div className="grid gap-4 md:grid-cols-5">
            <div className={`${block} h-[330px] md:col-span-3`} />
            <div className={`${block} h-[330px] md:col-span-2`} />
          </div>
          <div className={`${block} h-[360px]`} />
        </div>
        <div className={`${block} h-[700px] xl:col-span-4`} />
      </div>
    </div>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────── */

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/auth/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let alive = true;
    api
      .getDashboard()
      .then((res) => {
        if (!alive) return;
        if (res.data) setData(res.data);
        else setError(res.error || 'Could not load the dashboard');
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Could not load the dashboard'));
    return () => {
      alive = false;
    };
  }, [isAuthenticated]);

  if (error && !data) {
    return (
      <div className="p-4 lg:p-0">
        <Card className="text-center">
          <p className="text-[15px] font-medium text-[#141a16]">Couldn&apos;t load your dashboard</p>
          <p className="mt-1 text-[13px] text-black/55">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-[12px] bg-[var(--primary)] px-4 py-2 text-[13px] font-medium text-white"
          >
            Try again
          </button>
        </Card>
      </div>
    );
  }

  if (!data) return <Skeleton />;

  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="space-y-4 p-4 lg:p-0">
      {/* Greeting replaces the desktop top bar on small screens */}
      <div className="lg:hidden">
        <p className="text-[13px] text-black/50">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
        <h1 className="text-[24px] font-medium tracking-tight text-[#141a16]">
          Your <span className="accent-serif">lead</span> overview
        </h1>
      </div>

      {/* Row 1: stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Leads"
          icon={<Users className="h-4 w-4" />}
          value={data.leads.total}
          share={{ value: data.leads.noWebsite, total: data.leads.total }}
          color={GREEN}
          left={{ label: 'No website', value: data.leads.noWebsite }}
          right={{ label: 'Has site', value: data.leads.total - data.leads.noWebsite }}
        />
        <StatCard
          title="Searches Run"
          icon={<Search className="h-4 w-4" />}
          value={data.jobs.total}
          share={{ value: data.jobs.completed, total: data.jobs.total }}
          color={ORANGE}
          left={{ label: 'Completed', value: data.jobs.completed }}
          right={{ label: 'Other', value: data.jobs.total - data.jobs.completed }}
        />
        <StatCard
          title="Emails Found"
          icon={<Mail className="h-4 w-4" />}
          value={data.leads.withEmail}
          share={{ value: data.leads.verifiedEmail, total: data.leads.withEmail }}
          color={SAGE}
          left={{ label: 'Verified', value: data.leads.verifiedEmail }}
          right={{ label: 'Unchecked', value: data.leads.withEmail - data.leads.verifiedEmail }}
        />
        <StatCard
          title="Leads This Month"
          icon={<CalendarDays className="h-4 w-4" />}
          value={data.month.leads}
          share={{ value: data.month.enriched, total: data.month.leads }}
          color={FOREST}
          left={{ label: 'Enriched', value: data.month.enriched }}
          right={{ label: 'Pending', value: data.month.leads - data.month.enriched }}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 [&>*]:min-w-0">
        <div className="space-y-4 xl:col-span-8">
          <div className="grid gap-4 md:grid-cols-5">
            <LeadTrendsCard data={data} />
            <CoverageCard data={data} />
          </div>
          <NicheCard data={data} />
        </div>
        <LatestSearchCard data={data} />
      </div>
    </div>
  );
}

/* ── Row 2: lead trends ────────────────────────────────────────────────── */

function LeadTrendsCard({ data }: { data: DashboardData }) {
  const { days, thisWeek, lastWeek } = data.trend;
  const values = days.map((d) => d.leads);
  const labels = days.map((d) =>
    new Date(`${d.date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  );
  const delta = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
  const up = delta === null ? thisWeek > 0 : delta >= 0;
  const n = Math.max(days.length - 1, 1);

  return (
    <Card className="flex flex-col md:col-span-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-black/70">Lead Trends</p>
        <span className="rounded-full bg-[#f1f3ef] px-3 py-1 text-[12px] text-black/60">Last 14 days</span>
      </div>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">{fmt(thisWeek)}</p>
            <span
              className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[12px] font-medium ${
                up ? 'bg-[rgba(55,95,68,0.1)] text-[#375F44]' : 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]'
              }`}
            >
              {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {delta === null ? (thisWeek > 0 ? 'New' : '0%') : `${Math.abs(delta)}%`}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-black/50">Leads this week vs {fmt(lastWeek)} last week</p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-[14px] bg-[#f1f3ef] px-3.5 py-2">
            <p className="text-[18px] font-medium leading-tight tabular-nums">{fmt(data.jobs.completed)}</p>
            <p className="text-[11px] text-black/50">Completed</p>
          </div>
          <div className="rounded-[14px] bg-[#f1f3ef] px-3.5 py-2">
            <p className="text-[18px] font-medium leading-tight tabular-nums">{fmt(data.jobs.active + data.jobs.paused)}</p>
            <p className="text-[11px] text-black/50">In progress</p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex-1 min-h-[160px]">
        <AreaTrendChart values={values} labels={labels} color={GREEN} />
      </div>
      <div className="relative mt-2 h-4 text-[10.5px] text-black/40">
        {labels.map((l, i) =>
          i % 2 === 0 || i === labels.length - 1 ? (
            <span
              key={l + i}
              className={`absolute whitespace-nowrap ${i === 0 ? '' : i === labels.length - 1 ? '-translate-x-full' : '-translate-x-1/2'} ${
                i % 4 !== 0 && i !== labels.length - 1 ? 'max-sm:hidden' : ''
              } ${i === labels.length - 2 ? 'hidden' : ''}`}
              style={{ left: `${(i / n) * 100}%` }}
            >
              {l}
            </span>
          ) : null,
        )}
      </div>
    </Card>
  );
}

/* ── Row 2: contact coverage ───────────────────────────────────────────── */

function CoverageCard({ data }: { data: DashboardData }) {
  const phoneRate = pct(data.leads.withPhone, data.leads.total);
  const emailRate = pct(data.leads.withEmail, data.leads.total);
  const series = data.coverage;
  const enough = series.length >= 2;

  return (
    <Card className="flex flex-col md:col-span-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-black/70">Contact Coverage</p>
        <IconBubble>
          <Radar className="h-4 w-4" />
        </IconBubble>
      </div>
      <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">
        {phoneRate}
        <span className="text-[20px] text-black/40">%</span>
      </p>
      <p className="mt-1 text-[12px] text-black/50">of leads have a phone number</p>

      <div className="mt-8 flex-1 min-h-[140px]">
        {enough ? (
          <DualLineChart a={series.map((s) => s.phoneRate)} b={series.map((s) => s.emailRate)} colorA={GREEN} colorB={ORANGE} />
        ) : (
          <div className="flex h-full items-center justify-center rounded-[14px] bg-[#f6f7f4] text-center text-[12px] text-black/45">
            Run a couple of searches to see coverage per search
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-black/55">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: GREEN }} />
          Phone <b className="font-semibold text-[#141a16]">{phoneRate}%</b>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: ORANGE }} />
          Email <b className="font-semibold text-[#141a16]">{emailRate}%</b>
        </span>
        {enough && <span className="ml-auto text-black/40">Last {series.length} searches</span>}
      </div>
    </Card>
  );
}

/* ── Row 3: leads by niche ─────────────────────────────────────────────── */

function NicheCard({ data }: { data: DashboardData }) {
  const items = data.niches;
  const total = data.leads.total;
  const shownTotal = items.reduce((s, i) => s + i.count, 0);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[15px] text-black/70">Leads by Niche</p>
          <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">{fmt(total)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/explore"
            className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#f1f3ef] text-black/60 hover:text-black"
            aria-label="Filter leads"
            title="Filter leads"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Link>
          <Link
            href="/search/new"
            className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#141a16] text-white hover:bg-black"
            aria-label="New search"
            title="New search"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {items.length > 0 ? (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {items.map((item, i) => (
              <span
                key={item.label}
                className="flex items-center gap-1.5 rounded-full border border-black/[0.06] px-3 py-1 text-[12px] capitalize text-black/60"
              >
                <span className="h-2 w-2 rounded-full" style={{ background: i === 0 ? ORANGE : GREEN }} />
                {item.label}
                <b className="font-semibold text-[#141a16]">{pct(item.count, total)}%</b>
              </span>
            ))}
            {total > shownTotal && (
              <span className="flex items-center gap-1.5 rounded-full border border-black/[0.06] px-3 py-1 text-[12px] text-black/50">
                Other <b className="font-semibold text-[#141a16]">{pct(total - shownTotal, total)}%</b>
              </span>
            )}
          </div>
          <div className="mt-6 h-[230px]">
            <HatchedColumns items={items} highlight={0} />
          </div>
        </>
      ) : (
        <div className="mt-6 flex h-[200px] items-center justify-center rounded-[14px] bg-[#f6f7f4] text-[13px] text-black/45">
          Your niches will show here after your first search
        </div>
      )}
    </Card>
  );
}

/* ── Right column: latest search ───────────────────────────────────────── */

function LatestSearchCard({ data }: { data: DashboardData }) {
  const latest: DashboardJob | undefined = data.recentJobs[0];
  const status = latest ? STATUS[latest.status] ?? STATUS.queued : null;

  // Last week + this week, Monday first, with searches per day.
  const calendar = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const job of data.recentJobs) {
      const k = dateKey(new Date(job.createdAt));
      counts[k] = (counts[k] ?? 0) + 1;
    }
    // The month tally covers every search this month, not just the 12 most recent.
    for (const [day, n] of Object.entries(data.calendar.searchesByDay)) {
      counts[dateKey(new Date(data.calendar.year, data.calendar.month - 1, Number(day)))] = n;
    }
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - 7);
    const todayKey = dateKey(now);
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const k = dateKey(d);
      return { key: k, day: d.getDate(), count: counts[k] ?? 0, today: k === todayKey, future: d > now };
    });
  }, [data]);

  const monthLabel = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const times = data.recentJobs.slice(0, 4);
  const enrichedPct = pct(data.leads.enriched, data.leads.total);
  const running = data.recentJobs.filter((j) => j.status === 'running' || j.status === 'queued');
  const awaiting = data.recentLeads.map((l) => l.name);

  return (
    <Card className="flex flex-col xl:col-span-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-black/70">Latest Search</p>
        <Link href="/history" className="flex items-center gap-0.5 text-[12px] text-black/50 hover:text-black">
          All searches <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {latest ? (
        <Link
          href={`/search/${latest.id}`}
          className="mt-3 flex items-center gap-3 rounded-[16px] bg-[#f6f7f4] p-3 transition hover:bg-[#eef0ec]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary)] text-[18px] font-semibold text-white capitalize">
            {(latest.keywords[0] || '?').charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium capitalize text-[#141a16]">{latest.keywords.join(', ')}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-black/50">
              <MapPin className="h-3 w-3 shrink-0" />
              {latest.location}
            </p>
          </div>
          {status && <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${status.cls}`}>{status.label}</span>}
        </Link>
      ) : (
        <div className="mt-3 rounded-[16px] bg-[#f6f7f4] p-4 text-[13px] text-black/50">No searches yet.</div>
      )}

      {latest && (
        <div className="mt-4 flex items-end justify-between">
          <p className="text-[30px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">
            {fmt(latest.leadsFound)}
            <span className="ml-1.5 text-[13px] font-normal text-black/45">leads found</span>
          </p>
          <p className="text-[12px] text-black/45">{fmt(latest.leadsEnriched)} enriched</p>
        </div>
      )}

      {/* Schedule grid */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-medium text-[#141a16]">Search activity</p>
          <p className="text-[12px] text-black/45">{monthLabel}</p>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-y-2 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} className="text-[11px] text-black/35">
              {d}
            </span>
          ))}
          {calendar.map((c) => (
            <div key={c.key} className="flex justify-center">
              <span
                title={`${c.count} search${c.count === 1 ? '' : 'es'}`}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full text-[13px] tabular-nums ${
                  c.count > 0
                    ? 'bg-[var(--primary)] font-medium text-white'
                    : c.future
                      ? 'text-black/25'
                      : 'bg-[#f1f3ef] text-black/60'
                } ${c.today ? 'ring-2 ring-[#E4562E] ring-offset-2' : ''}`}
              >
                {c.day}
                {c.count > 1 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E4562E] px-1 text-[9px] font-semibold text-white">
                    {c.count}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Time pills */}
      {times.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {times.map((job, i) => (
            <Link
              key={job.id}
              href={`/search/${job.id}`}
              title={`${job.keywords.join(', ')} · ${job.location}`}
              className={`rounded-full px-3 py-1.5 text-[12px] tabular-nums transition ${
                i === 0 ? 'bg-[#141a16] text-white' : 'border border-black/[0.08] text-black/60 hover:border-black/20'
              }`}
            >
              {new Date(job.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              {' · '}
              {new Date(job.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </Link>
          ))}
        </div>
      )}

      {/* Progress slider */}
      <div className="mt-6">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-black/55">Enrichment progress</span>
          <span className="font-semibold tabular-nums text-[#141a16]">{enrichedPct}%</span>
        </div>
        <div className="relative mt-2.5 h-2 rounded-full bg-[#eef0ec]">
          <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#9CC3A4] to-[#375F44]" style={{ width: `${enrichedPct}%` }} />
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#375F44] shadow"
            style={{ left: `${Math.min(Math.max(enrichedPct, 2), 98)}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-black/40">
          <span>{fmt(data.leads.enriched)} enriched</span>
          <span>{fmt(data.leads.total)} total</span>
        </div>
      </div>

      {/* Newest leads */}
      {data.recentLeads.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-medium text-[#141a16]">Newest leads</p>
            <Link href="/explore" className="text-[12px] text-black/45 hover:text-black">View all</Link>
          </div>
          <ul className="mt-2 divide-y divide-black/[0.05]">
            {data.recentLeads.slice(0, 3).map((lead, i) => (
              <li key={lead.id} className="flex items-center gap-3 py-2.5">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                  style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                >
                  {lead.name.trim().charAt(0).toUpperCase() || '?'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-[#141a16]">{lead.name}</p>
                  <p className="truncate text-[11px] capitalize text-black/45">
                    {lead.category || 'Business'}{lead.website ? '' : ' · No website'}
                  </p>
                </div>
                {lead.aiScore != null && (
                  <span className="shrink-0 rounded-full bg-[#f1f3ef] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-black/70">
                    {lead.aiScore}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Ongoing / awaiting */}
      <div className="mt-auto space-y-2 pt-6">
        <div className="flex items-center justify-between rounded-[16px] bg-[#f6f7f4] px-4 py-3">
          <div>
            <p className="text-[20px] font-medium leading-tight tabular-nums">{fmt(data.jobs.active)}</p>
            <p className="text-[12px] text-black/50">Running searches</p>
          </div>
          {running.length > 0 ? (
            <AvatarStack names={running.map((j) => j.keywords[0] || '?')} />
          ) : (
            <Link href="/search/new" className="rounded-[12px] bg-white px-3 py-1.5 text-[12px] font-medium text-[var(--primary)] ring-1 ring-black/[0.06]">
              Start one
            </Link>
          )}
        </div>
        <div className="flex items-center justify-between rounded-[16px] bg-[#f6f7f4] px-4 py-3">
          <div>
            <p className="text-[20px] font-medium leading-tight tabular-nums">{fmt(data.leads.pendingEnrichment)}</p>
            <p className="text-[12px] text-black/50">Awaiting enrichment</p>
          </div>
          {awaiting.length > 0 && <AvatarStack names={awaiting} />}
        </div>
      </div>
    </Card>
  );
}
