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

interface Lead {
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
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading search task...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md p-6 bg-card rounded-2xl border border-border">
          <AlertCircle className="w-12 h-12 text-error mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
          <p className="text-muted-foreground mb-6">{error || 'Job not found'}</p>
          <Link 
            href="/dashboard"
            className="inline-flex px-6 py-3 bg-secondary text-white rounded-xl hover:bg-blue-600 transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'yellowpages': return 'Yellow Pages';
      case 'bbb': return 'BBB';
      default: return 'Google Maps';
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="p-2 hover:bg-muted rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-3">
              {job.keywords.join(', ')}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                job.status === 'running' 
                  ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-900'
                  : job.status === 'completed'
                  ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-900'
                  : job.status === 'failed'
                  ? 'bg-red-100 text-red-800 border-red-200'
                  : 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900'
              }`}>
                {job.status.toUpperCase()}
              </span>
            </h1>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <MapPin className="w-4 h-4" />
              {job.location}
              <span className="text-xs px-2 py-0.5 bg-muted rounded">
                {getSourceLabel(job.source)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(job.status === 'running' || job.status === 'paused') && (
            <button 
              onClick={togglePause}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition text-sm font-medium"
            >
              {job.status === 'running' ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Resume
                </>
              )}
            </button>
          )}
          
          <button 
            onClick={handleExport}
            disabled={isExporting || leads.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-blue-600 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Export CSV
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto grid lg:grid-cols-3 gap-8">
        {/* Left Panel: Progress & Stats */}
        <div className="space-y-6">
          {/* Progress Card */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-semibold mb-4">Task Progress</h3>
            
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted-foreground">{job.progress}% Complete</span>
              <span className="font-medium">{job.leadsFound} / ~{job.estimatedLeads} Leads</span>
            </div>
            
            <div className="h-2 bg-muted rounded-full overflow-hidden mb-6">
              <div 
                className="h-full bg-secondary transition-all duration-500 ease-out"
                style={{ width: `${job.progress}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/30 rounded-xl text-center">
                <div className="text-2xl font-bold text-foreground mb-1">{job.leadsFound}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider">Leads Found</div>
              </div>
              <div className="p-4 bg-muted/30 rounded-xl text-center">
                <div className="text-2xl font-bold text-green-600 mb-1">
                  {leads.filter(l => l.email || l.phone).length}
                </div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider">With Contact</div>
              </div>
            </div>
          </div>

          {/* Source Info */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-semibold mb-4">Search Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Source</span>
                <span className="font-medium">{getSourceLabel(job.source)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Keywords</span>
                <span className="font-medium">{job.keywords.join(', ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">{new Date(job.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Leads List */}
        <div className="lg:col-span-2">
           <div className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col h-[calc(100vh-12rem)]">
              <div className="p-4 border-b border-border flex items-center justify-between bg-card">
                 <h3 className="font-semibold flex items-center gap-2">
                   <div className={`w-2 h-2 rounded-full ${job.status === 'running' ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                   Leads ({leads.length})
                 </h3>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                 {leads.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                       {job.status === 'running' || job.status === 'queued' ? (
                         <>
                           <Loader2 className="w-8 h-8 animate-spin mb-4" />
                           <p>Searching for leads...</p>
                         </>
                       ) : (
                         <>
                           <AlertCircle className="w-8 h-8 mb-4" />
                           <p>No leads found</p>
                         </>
                       )}
                    </div>
                 ) : (
                    leads.map((lead) => (
                       <div key={lead.id} className="p-4 bg-background border border-border rounded-xl hover:shadow-md transition-all">
                          <div className="flex justify-between items-start mb-2">
                             <div>
                                <span className="font-semibold text-lg">{lead.name}</span>
                                <p className="text-sm text-muted-foreground">
                                  {lead.category} • {lead.address}
                                </p>
                             </div>
                             {lead.rating && (
                                <div className="flex items-center gap-1 bg-yellow-500/10 text-yellow-600 px-2 py-1 rounded text-xs font-bold">
                                   <StarIcon className="w-3 h-3 fill-current" />
                                   {Number(lead.rating).toFixed(1)}
                                </div>
                             )}
                          </div>
                          
                          <div className="flex gap-4 text-sm mt-3 flex-wrap">
                             {lead.phone ? (
                               <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 text-secondary hover:underline">
                                  <Phone className="w-4 h-4" />
                                  {lead.phone}
                               </a>
                             ) : (
                               <div className="flex items-center gap-1.5 text-muted-foreground/50">
                                  <Phone className="w-4 h-4" />
                                  No Phone
                               </div>
                             )}

                             {lead.email ? (
                               <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 text-secondary hover:underline">
                                  <Mail className="w-4 h-4" />
                                  {lead.email}
                               </a>
                             ) : (
                               <div className="flex items-center gap-1.5 text-muted-foreground/50">
                                  <Mail className="w-4 h-4" />
                                  No Email
                               </div>
                             )}

                             {lead.website ? (
                               <a href={lead.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-secondary hover:underline">
                                  <Globe className="w-4 h-4" />
                                  Website
                               </a>
                             ) : (
                               <div className="flex items-center gap-1.5 text-muted-foreground/50">
                                  <Globe className="w-4 h-4" />
                                  No Web
                               </div>
                             )}
                          </div>
                       </div>
                    ))
                 )}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function StarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
       <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
