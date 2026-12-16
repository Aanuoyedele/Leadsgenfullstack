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
  RefreshCw,
  MapPin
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

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-[#e6f0ea] text-[#2f7d4f] border-[#cfe2d6]';
      case 'running':
        return 'bg-[#edf0ee] text-primary border-[#dfe4e0]';
      case 'paused':
        return 'bg-[#f3ecd9] text-[#9a6f16] border-[#e8dcb8]';
      case 'failed':
        return 'bg-[#f4e3e3] text-[#a33636] border-[#e8cfcf]';
      case 'canceled':
        return 'bg-[#f6f7f5] text-[#5c665f] border-[#e3e6e2]';
      default:
        return 'bg-[#f6f7f5] text-[#5c665f] border-[#e3e6e2]';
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
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <p className="text-sm text-[#8a938c] font-medium">History</p>
          <h1 className="text-2xl font-bold text-[#14201a]">Search History</h1>
        </div>
        
        <button 
          onClick={loadJobs}
          className="mt-4 md:mt-0 px-6 py-3 bg-white border border-[#e3e6e2] font-medium hover:bg-[#f6f7f5] hover:border-primary/30 transition-all flex items-center gap-2 text-[#5c665f]"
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
              className="bg-white border border-[#e3e6e2] p-5 hover:border-primary/30 transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg text-[#14201a]">
                      {job.keywords.join(', ')}
                    </h3>
                    <span className={`px-3 py-1 text-xs font-medium capitalize border ${getStatusStyles(job.status)}`}>
                      {job.status}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-[#5c665f]">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      {new Date(job.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {job.status === 'running' && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-[#5c665f]">Progress</span>
                        <span className="text-primary font-semibold">{job.progress}%</span>
                      </div>
                      <div className="h-2 bg-[#f6f7f5] overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all"
                          style={{ width: `${job.progress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="text-center md:text-right bg-[#f6f7f5] px-4 py-3">
                    <div className="text-2xl font-bold text-[#14201a]">{job.leadsFound}</div>
                    <div className="text-xs text-[#8a938c]">leads found</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {job.status === 'running' && (
                      <button
                        onClick={() => handlePause(job.id)}
                        className="p-2.5 bg-[#f3ecd9] text-[#9a6f16] hover:bg-[#e8dcb8] transition-all"
                        title="Pause"
                      >
                        <Pause className="w-5 h-5" />
                      </button>
                    )}
                    
                    {job.status === 'paused' && (
                      <button
                        onClick={() => handleResume(job.id)}
                        className="p-2.5 bg-[#e6f0ea] text-[#2f7d4f] hover:bg-[#cfe2d6] transition-all"
                        title="Resume"
                      >
                        <Play className="w-5 h-5" />
                      </button>
                    )}

                    {(job.status === 'running' || job.status === 'paused' || job.status === 'queued') && (
                      <button
                        onClick={() => handleCancel(job.id)}
                        className="p-2.5 bg-[#f4e3e3] text-[#a33636] hover:bg-[#e8cfcf] transition-all"
                        title="Cancel"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}

                    {job.status === 'completed' && job.leadsFound > 0 && (
                      <button
                        onClick={() => handleExport(job.id)}
                        className="p-2.5 bg-[#f6f0e6] text-[#a7824b] hover:bg-[#ece0cc] transition-all"
                        title="Export"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    )}

                    <button
                      onClick={() => router.push(`/explore?jobId=${job.id}`)}
                      className="p-2.5 bg-[#edf0ee] text-primary hover:bg-[#dfe4e0] transition-all"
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
        <div className="text-center py-20 bg-white border border-[#e3e6e2]">
          <div className="w-20 h-20 mx-auto bg-[#edf0ee] rounded-full flex items-center justify-center mb-4">
            <Clock className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-xl font-semibold text-[#14201a] mb-2">No search history</h3>
          <p className="text-[#5c665f] mb-6">
            Your completed searches will appear here.
          </p>
          <button
            onClick={() => router.push('/search/new')}
            className="px-6 py-3 bg-primary text-white font-medium transition-all"
          >
            Start Your First Search
          </button>
        </div>
      )}
    </div>
  );
}
