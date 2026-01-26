'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  Clock, 
  Download,
  Play,
  Pause,
  X,
  Eye,
  Loader2,
  RefreshCw
} from 'lucide-react';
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-success/10 text-success';
      case 'running':
        return 'bg-primary/10 text-primary';
      case 'paused':
        return 'bg-warning/10 text-warning';
      case 'failed':
        return 'bg-red-500/10 text-red-500';
      case 'canceled':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1">Search History</h1>
          <p className="text-muted-foreground">
            View and manage your past scraping jobs.
          </p>
        </div>
        
        <button 
          onClick={loadJobs}
          className="mt-4 md:mt-0 px-6 py-3 bg-muted/50 border border-border font-medium rounded-xl hover:bg-muted transition flex items-center gap-2"
        >
          <RefreshCw className="w-5 h-5" />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : jobs.length > 0 ? (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="bg-card border border-border rounded-2xl p-5 hover:border-primary/20 transition"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">
                      {job.keywords.join(', ')}
                    </h3>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full capitalize ${getStatusColor(job.status)}`}>
                      {job.status}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Search className="w-4 h-4" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {new Date(job.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {job.status === 'running' && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span>Progress</span>
                        <span className="text-primary font-medium">{job.progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all rounded-full"
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
                  <div className="text-center md:text-right">
                    <div className="text-2xl font-bold">{job.leadsFound}</div>
                    <div className="text-xs text-muted-foreground">leads found</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {job.status === 'running' && (
                      <button
                        onClick={() => handlePause(job.id)}
                        className="p-2 bg-warning/10 text-warning rounded-lg hover:bg-warning/20 transition"
                        title="Pause"
                      >
                        <Pause className="w-5 h-5" />
                      </button>
                    )}
                    
                    {job.status === 'paused' && (
                      <button
                        onClick={() => handleResume(job.id)}
                        className="p-2 bg-success/10 text-success rounded-lg hover:bg-success/20 transition"
                        title="Resume"
                      >
                        <Play className="w-5 h-5" />
                      </button>
                    )}

                    {(job.status === 'running' || job.status === 'paused' || job.status === 'queued') && (
                      <button
                        onClick={() => handleCancel(job.id)}
                        className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition"
                        title="Cancel"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}

                    {job.status === 'completed' && job.leadsFound > 0 && (
                      <button
                        onClick={() => handleExport(job.id)}
                        className="p-2 bg-secondary/10 text-secondary rounded-lg hover:bg-secondary/20 transition"
                        title="Export"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    )}

                    <button
                      onClick={() => router.push(`/explore?jobId=${job.id}`)}
                      className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition"
                      title="View Leads"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <Clock className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No search history</h3>
          <p className="text-muted-foreground mb-6">
            Your completed searches will appear here.
          </p>
          <button
            onClick={() => router.push('/search/new')}
            className="px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
          >
            Start Your First Search
          </button>
        </div>
      )}
    </div>
  );
}
