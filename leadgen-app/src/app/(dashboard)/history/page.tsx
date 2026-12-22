'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Download, Play, Pause, X, Eye, RefreshCw, MapPin, Plus } from 'lucide-react';
import Link from 'next/link';
import { Page, PageHeader, Panel, StatusPill, IconButton, EmptyState, PageLoader, Pager, AVATAR_COLORS } from '@/components/dashboard/ui';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

interface Job {
  id: string;
  keywords: string[];
  location: string;
  status: string;
  progress: number;
  leadsFound: number;
  leadsEnriched: number;
  creditsUsed: number;
  createdAt: string;
  completedAt?: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    if (isAuthenticated) {
      loadJobs();
    }
  }, [authLoading, isAuthenticated, pagination.page]);

  const loadJobs = async () => {
    setIsLoading(true);
    try {
      const result = await api.getJobs(pagination.page, pagination.limit);
      if (result.data) {
        setJobs(result.data.jobs);
        setPagination((prev) => ({
          ...prev,
          ...result.data!.pagination,
        }));
      }
    } catch (error) {
      console.error('Failed to load jobs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePause = async (jobId: string) => {
    await api.pauseJob(jobId);
    loadJobs();
  };

  const handleResume = async (jobId: string) => {
    await api.resumeJob(jobId);
    loadJobs();
  };

  const handleCancel = async (jobId: string) => {
    if (confirm('Are you sure you want to cancel this job? Credits will be refunded.')) {
      await api.cancelJob(jobId);
      loadJobs();
    }
  };

  const handleExport = async (jobId: string) => {
    const result = await api.createExport('csv', jobId);
    if (result.data) {
      alert('Export started! Check the Exports page for download.');
    }
  };

  if (authLoading) return <PageLoader />;

  return (
    <Page>
      <PageHeader
        eyebrow="History"
        title="Search"
        accent="history"
        description={pagination.total ? `${pagination.total} searches run so far` : undefined}
        actions={
          <>
            <button type="button" onClick={loadJobs} className="btn-outline">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
            <Link href="/search/new" className="btn-primary">
              <Plus className="h-4 w-4" />
              New search
            </Link>
          </>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : jobs.length > 0 ? (
        <>
          <Panel className="!p-2 sm:!p-3">
            <ul className="divide-y divide-black/[0.05]">
              {jobs.map((job, i) => {
                const enrichedPct = job.leadsFound > 0 ? Math.round((job.leadsEnriched / job.leadsFound) * 100) : 0;
                return (
                  <li key={job.id} className="flex flex-col gap-4 rounded-[16px] p-3 transition hover:bg-[#f6f7f4] md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[16px] font-semibold capitalize text-white"
                        style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                      >
                        {(job.keywords[0] || '?').charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/search/${job.id}`} className="truncate text-[15px] font-medium capitalize text-[#141a16] hover:text-[var(--primary)]">
                            {job.keywords.join(', ')}
                          </Link>
                          <StatusPill status={job.status} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-black/50">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(job.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {job.status === 'running' && (
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="progress-bar-container flex-1">
                              <div className="progress-bar-fill" style={{ width: `${job.progress}%` }} />
                            </div>
                            <span className="text-[12px] font-semibold tabular-nums text-[var(--primary)]">{job.progress}%</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 md:gap-5">
                      <div className="text-left md:text-right">
                        <p className="text-[22px] font-medium leading-none tabular-nums text-[#141a16]">{job.leadsFound.toLocaleString()}</p>
                        <p className="mt-1 text-[11px] text-black/45">leads · {enrichedPct}% enriched</p>
                      </div>
                      <div className="ml-auto flex items-center gap-2">
                        {job.status === 'running' && (
                          <IconButton label="Pause" onClick={() => handlePause(job.id)}>
                            <Pause className="h-4 w-4" />
                          </IconButton>
                        )}
                        {job.status === 'paused' && (
                          <IconButton label="Resume" tone="green" onClick={() => handleResume(job.id)}>
                            <Play className="h-4 w-4" />
                          </IconButton>
                        )}
                        {(job.status === 'running' || job.status === 'paused' || job.status === 'queued') && (
                          <IconButton label="Cancel" tone="red" onClick={() => handleCancel(job.id)}>
                            <X className="h-4 w-4" />
                          </IconButton>
                        )}
                        {job.status === 'completed' && job.leadsFound > 0 && (
                          <IconButton label="Export CSV" tone="orange" onClick={() => handleExport(job.id)}>
                            <Download className="h-4 w-4" />
                          </IconButton>
                        )}
                        <IconButton label="View leads" tone="dark" onClick={() => router.push(`/explore?jobId=${job.id}`)}>
                          <Eye className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Pager page={pagination.page} pages={pagination.pages} onChange={(page) => setPagination((p) => ({ ...p, page }))} />
        </>
      ) : (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No search history"
          body="Your searches will appear here."
          action={
            <Link href="/search/new" className="btn-primary">
              Start your first search
            </Link>
          }
        />
      )}
    </Page>
  );
}
