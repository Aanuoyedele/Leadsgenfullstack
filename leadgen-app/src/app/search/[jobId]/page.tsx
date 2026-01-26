'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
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
  Download,
  ExternalLink
} from 'lucide-react';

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
  place_id?: string;
  status?: string;
  enriched?: boolean;
}

interface JobStatus {
  id: string;
  keywords: string[];
  location: string;
  status: 'running' | 'paused' | 'completed' | 'failed';
  leadsFound: number;
  estimatedLeads: number;
  progress: number;
  leads: Lead[];
}

export default function ActiveSearchPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = use(params);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Poll for updates
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch(`/api/search?jobId=${jobId}`);
        const data = await response.json();

        if (data.success) {
          setJob(data.data);
          
          // Stop polling if completed or failed
          if (data.data.status === 'completed' || data.data.status === 'failed') {
            return true; // Stop
          }
        } else {
          setError(data.error || 'Failed to fetch job status');
        }
      } catch (err) {
        console.error('Network error:', err);
        setError('Connection lost');
      } finally {
        setLoading(false);
      }
      return false; // Continue
    };

    fetchStatus();
    const interval = setInterval(async () => {
      const shouldStop = await fetchStatus();
      if (shouldStop) clearInterval(interval);
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId]);

  const togglePause = async () => {
    if (!job) return;
    const newStatus = job.status === 'running' ? 'paused' : 'running';
    
    // Optimistic update
    setJob(prev => prev ? { ...prev, status: newStatus } : null);

    try {
      await fetch('/api/search', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: newStatus })
      });
    } catch (err) {
      console.error('Failed to toggle status:', err);
      // Revert on error
      setJob(prev => prev ? { ...prev, status: job.status } : null);
    }
  };

  const handleExport = async () => {
    if (!job || job.leads.length === 0) return;
    setIsExporting(true);

    try {
      const response = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          leads: job.leads,
          format: 'csv',
          filename: `leads-${job.keywords[0]}-${job.location}`
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leads-${job.keywords[0]?.replace(/\s+/g, '_')}-${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Failed to export leads');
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
                  : 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-900'
              }`}>
                {job.status.toUpperCase()}
              </span>
            </h1>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <MapPin className="w-4 h-4" />
              {job.location}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {job.status === 'completed' ? null : (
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
            disabled={isExporting || job.leads.length === 0}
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
                  {job.leads.filter(l => l.email || l.phone).length}
                </div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider">Contact Info</div>
              </div>
            </div>
          </div>

          {/* Map Preview (Placeholder) */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden aspect-video relative">
             <div className="absolute inset-0 bg-muted/30 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <span className="text-sm">Map View Loading...</span>
                </div>
             </div>
          </div>
        </div>

        {/* Right Panel: Live Feed */}
        <div className="lg:col-span-2">
           <div className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col h-[calc(100vh-12rem)]">
              <div className="p-4 border-b border-border flex items-center justify-between bg-card">
                 <h3 className="font-semibold flex items-center gap-2">
                   <div className={`w-2 h-2 rounded-full ${job.status === 'running' ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                   Live Results Feed
                 </h3>
                 <span className="text-xs text-muted-foreground">Auto-scrolling</span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                 {job.leads.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                       <Loader2 className="w-8 h-8 animate-spin mb-4" />
                       <p>Waiting for first lead...</p>
                    </div>
                 ) : (
                    job.leads.slice().reverse().map((lead) => (
                       <div key={lead.id} className="p-4 bg-background border border-border rounded-xl hover:shadow-md transition-all animate-in fade-in slide-in-from-bottom-4 duration-500">
                          <div className="flex justify-between items-start mb-2">
                             <div>
                                <a 
                                  href={lead.place_id ? `https://www.google.com/maps/place/?q=place_id:${lead.place_id}` : `https://www.google.com/maps/search/${encodeURIComponent(lead.name + ' ' + lead.address)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-lg hover:text-secondary hover:underline flex items-center gap-2 group"
                                >
                                  {lead.name}
                                  <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </a>
                                <p className="text-sm text-muted-foreground">{lead.category} • {lead.address}</p>
                             </div>
                             {lead.rating && (
                                <div className="flex items-center gap-1 bg-yellow-500/10 text-yellow-600 px-2 py-1 rounded text-xs font-bold">
                                   <StarIcon className="w-3 h-3 fill-current" />
                                   {lead.rating}
                                </div>
                             )}
                          </div>
                          
                          <div className="flex gap-4 text-sm mt-3 flex-wrap">
                             {lead.phone ? (
                               <a href={`tel:${lead.phone}`} className="flex items-center gap-1.5 text-secondary hover:underline hover:text-blue-700">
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
                               <a href={`mailto:${lead.email}`} className="flex items-center gap-1.5 text-secondary hover:underline hover:text-blue-700">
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
                               <a href={lead.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-secondary hover:underline hover:text-blue-700">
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
