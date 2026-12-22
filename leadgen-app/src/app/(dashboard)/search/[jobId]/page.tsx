'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Loader2, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  AlertCircle,
  Pause,
  Play,
  Download
} from 'lucide-react';
import { api } from '@/lib/api';
import WhatsAppButton from '@/components/WhatsAppButton';
import { Page, PageHeader, Panel, PanelTitle, StatusPill, EmptyState, AVATAR_COLORS } from '@/components/dashboard/ui';
import { BarcodeBars } from '@/components/dashboard/charts';

interface Lead {
  country?: string | null;
  tradingName?: string | null;
  id: string;
  name: string;
  category: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  placeId?: string;
  source?: string;
  sourceUrl?: string;
  enrichmentStatus?: string;
}

interface JobStatus {
  id: string;
  keywords: string[];
  location: string;
  source: string;
  status: 'pending' | 'queued' | 'running' | 'paused' | 'completed' | 'failed' | 'canceled';
  leadsFound: number;
  estimatedLeads: number;
  progress: number;
  createdAt: string;
  completedAt?: string;
}

export default function ActiveSearchPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Fetch job and leads
  const fetchJob = async () => {
    try {
      const jobResult = await api.getJob(jobId);
      if (jobResult.data) {
        setJob(jobResult.data);
        
        // Fetch leads for this job
        const leadsResult = await api.getJobLeads(jobId, 1, 100);
        if (leadsResult.data) {
          setLeads(leadsResult.data.leads);
        }
        
        // Return true if job is complete (stop polling)
        return jobResult.data.status === 'completed' || 
               jobResult.data.status === 'failed' ||
               jobResult.data.status === 'canceled';
      } else {
        setError(jobResult.error || 'Failed to fetch job');
        return true; // Stop polling on error
      }
    } catch (err) {
      console.error('Network error:', err);
      setError('Connection lost');
      return true;
    } finally {
      setLoading(false);
    }
  };

  // Poll for updates
  useEffect(() => {
    fetchJob();
    const interval = setInterval(async () => {
      const shouldStop = await fetchJob();
      if (shouldStop) clearInterval(interval);
    }, 3000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const togglePause = async () => {
    if (!job) return;
    
    try {
      if (job.status === 'running') {
        await api.pauseJob(jobId);
        setJob(prev => prev ? { ...prev, status: 'paused' } : null);
      } else if (job.status === 'paused') {
        await api.resumeJob(jobId);
        setJob(prev => prev ? { ...prev, status: 'running' } : null);
      }
    } catch (err) {
      console.error('Failed to toggle status:', err);
    }
  };

  const handleExport = async () => {
    if (!job || leads.length === 0) return;
    setIsExporting(true);

    try {
      // Create export job via backend
      const result = await api.createExport('csv', jobId);
      if (result.data) {
        // Poll for export completion and then download
        // For now, create a simple CSV client-side
        const csvContent = [
          ['Name', 'Category', 'Address', 'Phone', 'Email', 'Website', 'Rating', 'Source'].join(','),
          ...leads.map(lead => [
            `"${lead.name}"`,
            `"${lead.category || ''}"`,
            `"${lead.address || ''}"`,
            `"${lead.phone || ''}"`,
            `"${lead.email || ''}"`,
            `"${lead.website || ''}"`,
            lead.rating || '',
            `"${lead.source || 'google_places'}"`
          ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leads-${job.keywords[0]?.replace(/\s+/g, '_')}-${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to download export');
    } finally {
      setIsExporting(false);
    }
  };

  if (loading && !job) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-[13px] text-black/50">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
        Loading search…
      </div>
    );
  }

  if (error || !job) {
    return (
      <Page>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title="Something went wrong"
          body={error || 'Search not found'}
          action={
            <Link href="/dashboard" className="btn-primary">
              Back to dashboard
            </Link>
          }
        />
      </Page>
    );
  }

  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'yellowpages': return 'Yellow Pages';
      case 'bbb': return 'BBB';
      case 'companies_house': return 'Companies House';
      case 'abn_lookup': return 'ABN Lookup';
      case 'foursquare': return 'Foursquare';
      default: return 'Google Maps';
    }
  };

  const withContact = leads.filter((l) => l.email || l.phone).length;
  const noWebsite = leads.filter((l) => !l.website).length;
  const live = job.status === 'running' || job.status === 'queued';

  return (
    <Page>
      <PageHeader
        eyebrow={`${getSourceLabel(job.source)} · ${job.location}`}
        title={job.keywords.join(', ')}
        actions={
          <>
            <Link href="/history" className="btn-outline">
              <ArrowLeft className="h-4 w-4" />
              History
            </Link>
            {(job.status === 'running' || job.status === 'paused') && (
              <button type="button" onClick={togglePause} className="btn-outline">
                {job.status === 'running' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {job.status === 'running' ? 'Pause' : 'Resume'}
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting || leads.length === 0}
              className="btn-primary"
            >
              {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Export CSV
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 [&>*]:min-w-0">
        <div className="space-y-4 xl:col-span-4">
          {/* Progress */}
          <Panel>
            <PanelTitle title="Progress" action={<StatusPill status={job.status} />} />
            <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">
              {job.progress}
              <span className="text-[20px] text-black/40">%</span>
            </p>
            <div className="mt-5">
              <BarcodeBars value={job.progress} total={100} color="#375F44" />
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-black/55">
              <span>
                Found <b className="font-semibold text-[#141a16]">{job.leadsFound}</b>
              </span>
              <span>
                Target <b className="font-semibold text-[#141a16]">~{job.estimatedLeads}</b>
              </span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                { label: 'Leads', value: job.leadsFound },
                { label: 'With contact', value: withContact },
                { label: 'No website', value: noWebsite },
              ].map((m) => (
                <div key={m.label} className="rounded-[14px] bg-[#f6f7f4] px-3 py-2.5">
                  <p className="text-[18px] font-medium leading-tight tabular-nums text-[#141a16]">{m.value}</p>
                  <p className="text-[11px] text-black/45">{m.label}</p>
                </div>
              ))}
            </div>
          </Panel>

          {/* Details */}
          <Panel>
            <PanelTitle title="Search details" />
            <dl className="mt-2 divide-y divide-black/[0.05] text-[13px]">
              {[
                { label: 'Source', value: getSourceLabel(job.source) },
                { label: 'Keywords', value: job.keywords.join(', ') },
                { label: 'Location', value: job.location },
                {
                  label: 'Created',
                  value: new Date(job.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
                },
              ].map((row) => (
                <div key={row.label} className="flex justify-between gap-4 py-3">
                  <dt className="text-black/50">{row.label}</dt>
                  <dd className="text-right font-medium capitalize text-[#141a16]">{row.value}</dd>
                </div>
              ))}
            </dl>
            <Link href={`/explore?jobId=${job.id}`} className="btn-outline mt-3 w-full">
              Open in Leads
            </Link>
          </Panel>
        </div>

        {/* Leads */}
        <Panel className="flex flex-col !p-0 xl:col-span-8 xl:h-[calc(100vh-9rem)]">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <p className="flex items-center gap-2 text-[15px] text-black/70">
              <span className={`h-2 w-2 rounded-full ${live ? 'animate-pulse bg-[#E4562E]' : 'bg-black/20'}`} />
              Leads
              <span className="rounded-full bg-[#f1f3ef] px-2 py-0.5 text-[12px] tabular-nums text-black/60">{leads.length}</span>
            </p>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-3 sm:px-5 sm:pb-5">
            {leads.length === 0 ? (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-[13px] text-black/45">
                {live ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
                    Searching for leads…
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-6 w-6" />
                    No leads found
                  </>
                )}
              </div>
            ) : (
              leads.map((lead, i) => (
                <div key={lead.id} className="rounded-[16px] bg-[#f6f7f4] p-4 transition hover:bg-[#eef0ec]">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[14px] font-semibold text-white"
                      style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                    >
                      {lead.name.trim().charAt(0).toUpperCase() || '?'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium text-[#141a16]">{lead.name}</p>
                      <p className="line-clamp-1 text-[12px] text-black/50">
                        {[lead.category, lead.address].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    {lead.rating && (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-[#E4562E]">
                        <StarIcon className="h-3 w-3 fill-current" />
                        {Number(lead.rating).toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 pl-[52px] text-[12px]">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-[#375F44] hover:bg-[rgba(55,95,68,0.1)]">
                        <Phone className="h-3.5 w-3.5" />
                        {lead.phone}
                      </a>
                    ) : null}
                    {lead.phone ? (
                      <WhatsAppButton phone={lead.phone} country={lead.country} address={lead.address} name={lead.tradingName || lead.name} />
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-black/35">
                        <Phone className="h-3.5 w-3.5" />
                        No phone
                      </span>
                    )}
                    {lead.email ? (
                      <a href={`mailto:${lead.email}`} className="flex min-w-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-black/70 hover:text-black">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{lead.email}</span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full px-3 py-1 text-black/35">
                        <Mail className="h-3.5 w-3.5" />
                        No email
                      </span>
                    )}
                    {lead.website ? (
                      <a href={lead.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-[#E4562E] hover:bg-[rgba(228,86,46,0.1)]">
                        <Globe className="h-3.5 w-3.5" />
                        Website
                      </a>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full bg-[rgba(55,95,68,0.1)] px-3 py-1 font-medium text-[#375F44]">
                        <Globe className="h-3.5 w-3.5" />
                        No website
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </Page>
  );
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
