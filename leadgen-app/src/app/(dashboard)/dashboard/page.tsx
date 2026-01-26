'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  TrendingUp, 
  Users, 
  Search, 
  Download, 
  Plus,
  ArrowRight,
  Loader2
} from 'lucide-react';
import StatsCard from '@/components/StatsCard';
import ActivityTable from '@/components/ActivityTable';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

interface Stats {
  totalJobs: number;
  totalLeads: number;
  availableCredits: number;
  reservedCredits: number;
}

interface Job {
  id: string;
  keywords: string[];
  location: string;
  status: string;
  leadsFound: number;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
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
      const [statsResult, jobsResult] = await Promise.all([
        api.getOrganizationStats(),
        api.getJobs(1, 5),
      ]);

      if (statsResult.data) {
        setStats(statsResult.data);
      }

      if (jobsResult.data) {
        setRecentJobs(jobsResult.data.jobs);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Convert jobs to activity format matching RecentActivity type
  const activityData = (recentJobs || []).map((job) => ({
    id: job.id,
    taskName: job.keywords?.join(', ') || 'Search Job',
    taskId: job.id.slice(0, 8),
    icon: 'coffee' as const,
    iconColor: 'orange' as const,
    leadsFound: job.leadsFound || 0,
    status: (job.status === 'completed' ? 'done' : job.status === 'running' ? 'scraping' : job.status === 'failed' ? 'failed' : 'pending') as 'done' | 'scraping' | 'failed' | 'pending',
    lastRun: job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'N/A',
  }));

  return (
    <div className="p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}! 👋
          </h1>
          <p className="text-muted-foreground">
            Here&apos;s what&apos;s happening with your leads today.
          </p>
        </div>
        
        <button 
          onClick={() => router.push('/search/new')}
          className="mt-4 md:mt-0 px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-orange-600 transition flex items-center gap-2 shadow-lg shadow-orange-500/20"
        >
          <Plus className="w-5 h-5" />
          New Search
        </button>
      </div>

      {/* Stats Cards - Clickable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div onClick={() => router.push('/explore')} className="cursor-pointer hover:scale-[1.02] transition-transform">
          <StatsCard
            title="Total Leads"
            value={stats?.totalLeads?.toLocaleString() || '0'}
            subtitle="+12%"
            icon={Users}
            variant="default"
          />
        </div>
        <div onClick={() => router.push('/history')} className="cursor-pointer hover:scale-[1.02] transition-transform">
          <StatsCard
            title="Active Jobs"
            value={stats?.totalJobs?.toString() || '0'}
            subtitle="Live"
            icon={Search}
            variant="default"
          />
        </div>
        <div onClick={() => router.push('/billing')} className="cursor-pointer hover:scale-[1.02] transition-transform">
          <StatsCard
            title="Available Credits"
            value={stats?.availableCredits?.toLocaleString() || '0'}
            subtitle={stats?.reservedCredits ? `${stats.reservedCredits} reserved` : undefined}
            icon={TrendingUp}
            variant="primary"
          />
        </div>
        <div onClick={() => router.push('/history')} className="cursor-pointer hover:scale-[1.02] transition-transform">
          <StatsCard
            title="Exports"
            value="0"
            subtitle="This month"
            icon={Download}
            variant="default"
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <button 
          onClick={() => router.push('/search/new')}
          className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-2xl hover:border-primary/40 transition group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-1">Start New Search</h3>
              <p className="text-sm text-muted-foreground">Find leads by location</p>
            </div>
            <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <button 
          onClick={() => router.push('/explore')}
          className="p-6 bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-2xl hover:border-secondary/40 transition group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-1">Explore Leads</h3>
              <p className="text-sm text-muted-foreground">Browse all your leads</p>
            </div>
            <ArrowRight className="w-5 h-5 text-secondary group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        <button 
          onClick={() => router.push('/history')}
          className="p-6 bg-gradient-to-br from-success/10 to-success/5 border border-success/20 rounded-2xl hover:border-success/40 transition group"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-1">Export Data</h3>
              <p className="text-sm text-muted-foreground">Download as CSV/Excel</p>
            </div>
            <ArrowRight className="w-5 h-5 text-success group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      </div>

      {/* Recent Activity */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Recent Activity</h2>
          <button 
            onClick={() => router.push('/history')}
            className="text-primary text-sm font-medium hover:underline"
          >
            View All
          </button>
        </div>
        
        {activityData.length > 0 ? (
          <ActivityTable 
            activities={activityData} 
            onRowClick={(activity) => router.push(`/explore?jobId=${activity.id}`)}
          />
        ) : (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No activity yet</h3>
            <p className="text-muted-foreground mb-6">
              Start your first search to see activity here.
            </p>
            <button 
              onClick={() => router.push('/search/new')}
              className="px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
            >
              Start Searching
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
