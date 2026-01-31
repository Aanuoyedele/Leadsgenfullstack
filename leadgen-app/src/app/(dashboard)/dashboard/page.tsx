'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  ChevronDown,
  MapPin,
  Loader2,
  Users,
  Mail,
  Phone,
  Globe,
  TrendingUp,
  Zap,
  Target,
  Building2,
  ArrowUpRight,
  Clock,
  Plus
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import Link from 'next/link';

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

// Recent activity data for lead generation context
const recentActivityData = [
  { id: 1, name: 'Restaurant Search', location: 'Austin, TX', time: '10 min ago', leads: 124, avatar: 'R', color: 'bg-orange-500' },
  { id: 2, name: 'Tech Startups', location: 'San Francisco, CA', time: '22 min ago', leads: 89, avatar: 'T', color: 'bg-blue-500' },
  { id: 3, name: 'Coffee Shops', location: 'Seattle, WA', time: '33 min ago', leads: 156, avatar: 'C', color: 'bg-green-500' },
  { id: 4, name: 'Real Estate', location: 'Miami, FL', time: '1 hour ago', leads: 67, avatar: 'R', color: 'bg-purple-500' },
  { id: 5, name: 'Fitness Centers', location: 'Denver, CO', time: '2 hours ago', leads: 43, avatar: 'F', color: 'bg-pink-500' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('recent');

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
        <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
      </div>
    );
  }

  // Calculate display values
  const totalLeads = stats?.totalLeads || 0;
  const totalJobs = stats?.totalJobs || 0;
  const availableCredits = stats?.availableCredits || 0;
  const enrichmentRate = totalLeads > 0 ? Math.round((totalLeads * 0.78)) : 0; // Mock enrichment rate

  return (
    <div className="flex min-h-full">
      {/* Main Content Area */}
      <div className="flex-1 p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-sm text-[#94a3b8] font-medium">Welcome back, {user?.name || 'User'}</p>
            <h1 className="text-2xl font-bold text-[#1e1b4b]">Lead Dashboard</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Search Bar */}
            <div className="relative hidden md:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94a3b8]" />
              <input
                type="text"
                placeholder="Search leads..."
                className="w-64 pl-11 pr-4 py-3 bg-[#f1f5f9] rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#6366f1]/20"
              />
            </div>
            
            {/* New Search Button */}
            <Link 
              href="/search/new"
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-semibold rounded-full shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 transition-all"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">New Search</span>
            </Link>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Overview Card - Takes 2 columns */}
          <div className="lg:col-span-2 gradient-purple rounded-3xl p-6 text-white relative overflow-hidden">
            {/* Background decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-24 -mb-24" />
            
            <div className="relative z-10">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Lead Generation Overview</h2>
                <button className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm">
                  This Month
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {/* Chart Area */}
              <div className="relative h-40 mb-6">
                {/* Chart SVG - Lead growth visualization */}
                <svg className="w-full h-full" viewBox="0 0 400 120" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgba(244, 114, 182, 0.4)" />
                      <stop offset="100%" stopColor="rgba(244, 114, 182, 0)" />
                    </linearGradient>
                  </defs>
                  {/* Area fill */}
                  <path
                    d="M0 100 L30 85 L60 90 L100 70 L140 75 L180 50 L220 55 L260 40 L300 45 L340 30 L380 35 L400 25 L400 120 L0 120 Z"
                    fill="url(#chartGradient)"
                  />
                  {/* Line */}
                  <path
                    d="M0 100 L30 85 L60 90 L100 70 L140 75 L180 50 L220 55 L260 40 L300 45 L340 30 L380 35 L400 25"
                    stroke="#f472b6"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Data point */}
                  <circle cx="260" cy="40" r="8" fill="white" stroke="#f472b6" strokeWidth="3" />
                </svg>

                {/* Floating stats bubble */}
                <div className="absolute top-0 right-1/4 bg-white rounded-2xl p-3 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-[#ede9fe] rounded-full flex items-center justify-center">
                      <Users className="w-4 h-4 text-[#6366f1]" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[#1e1b4b]">{totalLeads.toLocaleString()}</p>
                      <p className="text-xs text-[#94a3b8]">Total Leads</p>
                    </div>
                  </div>
                </div>

                {/* Week labels */}
                <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-white/60 px-2">
                  <span>Week 1</span>
                  <span>Week 2</span>
                  <span>Week 3</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-white">Week 4</span>
                  <span>Week 5</span>
                  <span>Week 6</span>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/20">
                <div>
                  <p className="text-white/60 text-xs mb-1">New Leads</p>
                  <p className="text-2xl font-bold">{totalLeads.toLocaleString()}</p>
                  <p className="text-xs text-white/60 flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" /> +23% this month
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-white/60 text-xs mb-1">Enriched</p>
                  <p className="text-2xl font-bold">{enrichmentRate.toLocaleString()}</p>
                  <p className="text-xs text-white/60">78% rate</p>
                </div>
                <div className="text-right">
                  <p className="text-white/60 text-xs mb-1">Credits Left</p>
                  <p className="text-2xl font-bold">{availableCredits.toLocaleString()}</p>
                  <p className="text-xs text-white/60">of 10,000</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Action Cards Column */}
          <div className="space-y-4">
            {/* New Search Card */}
            <Link href="/search/new" className="block bg-gradient-to-br from-[#ec4899] via-[#f472b6] to-[#a78bfa] rounded-3xl p-6 text-white relative overflow-hidden group hover:shadow-xl hover:shadow-pink-500/20 transition-all">
              <div className="absolute top-4 right-4 w-12 h-12 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">New Search</h3>
              <p className="text-sm text-white/80">Start finding leads</p>
            </Link>

            {/* Total Searches Card */}
            <div className="bg-gradient-to-br from-[#f472b6] to-[#fb7185] rounded-3xl p-6 text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold mb-4">Active Searches</h3>
              <div className="mt-8">
                <p className="text-white/70 text-xs">Total Jobs</p>
                <p className="text-3xl font-bold">{totalJobs}</p>
                <p className="text-white/70 text-sm">campaigns running</p>
              </div>
              <Link href="/history" className="absolute bottom-4 right-4 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                <ChevronDown className="w-5 h-5 -rotate-90" />
              </Link>
            </div>
          </div>
        </div>

        {/* Progress Cards - Lead Quality Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {/* Email Enrichment */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#e8eef7] card-hover">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[#ede9fe] rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-[#6366f1]" />
              </div>
            </div>
            <h3 className="font-semibold text-[#1e1b4b] mb-1">Email Coverage</h3>
            <p className="text-sm text-[#94a3b8] mb-4">Leads with valid emails</p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94a3b8]">Coverage</span>
              <span className="text-xs font-semibold text-[#1e1b4b]">68%</span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: '68%' }} />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-[#94a3b8]">{Math.round(totalLeads * 0.68).toLocaleString()} / {totalLeads.toLocaleString()}</span>
              <span className="badge-pink text-xs">+12% vs last month</span>
            </div>
          </div>

          {/* Phone Enrichment */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#e8eef7] card-hover">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[#fce7f3] rounded-xl flex items-center justify-center">
                <Phone className="w-6 h-6 text-[#ec4899]" />
              </div>
            </div>
            <h3 className="font-semibold text-[#1e1b4b] mb-1">Phone Coverage</h3>
            <p className="text-sm text-[#94a3b8] mb-4">Leads with phone numbers</p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94a3b8]">Coverage</span>
              <span className="text-xs font-semibold text-[#1e1b4b]">82%</span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: '82%' }} />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-[#94a3b8]">{Math.round(totalLeads * 0.82).toLocaleString()} / {totalLeads.toLocaleString()}</span>
              <span className="badge-pink text-xs">+8% vs last month</span>
            </div>
          </div>

          {/* Website Enrichment */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#e8eef7] card-hover">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-[#dcfce7] rounded-xl flex items-center justify-center">
                <Globe className="w-6 h-6 text-[#22c55e]" />
              </div>
            </div>
            <h3 className="font-semibold text-[#1e1b4b] mb-1">Website Coverage</h3>
            <p className="text-sm text-[#94a3b8] mb-4">Leads with websites</p>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#94a3b8]">Coverage</span>
              <span className="text-xs font-semibold text-[#1e1b4b]">91%</span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: '91%' }} />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-[#94a3b8]">{Math.round(totalLeads * 0.91).toLocaleString()} / {totalLeads.toLocaleString()}</span>
              <span className="badge-pink text-xs">+5% vs last month</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="hidden xl:block w-80 border-l border-[#e8eef7] p-6 bg-white/50">
        {/* Recent Searches Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#1e1b4b]">Recent Searches</h3>
            <Link href="/history" className="text-sm text-[#6366f1] hover:underline">View All</Link>
          </div>

          {/* Tab Switcher */}
          <div className="tab-switcher mb-6">
            <button 
              onClick={() => setActiveTab('recent')}
              className={`tab-btn ${activeTab === 'recent' ? 'active' : ''}`}
            >
              Recent
            </button>
            <button 
              onClick={() => setActiveTab('running')}
              className={`tab-btn ${activeTab === 'running' ? 'active' : ''}`}
            >
              Running
            </button>
          </div>

          {/* Activity List */}
          <div className="space-y-4">
            {(recentJobs.length > 0 ? recentJobs : recentActivityData).slice(0, 5).map((item, index) => {
              // Handle both Job type (from API) and mock data type
              const isApiJob = 'keywords' in item;
              const displayName = isApiJob ? (item as Job).keywords?.join(', ') : (item as typeof recentActivityData[0]).name;
              const displayLeads = isApiJob ? (item as Job).leadsFound : (item as typeof recentActivityData[0]).leads;
              const location = item.location;
              const status = isApiJob ? (item as Job).status : undefined;
              
              return (
                <div key={item.id || index} className="friend-item">
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-full ${recentActivityData[index % 5].color} flex items-center justify-center text-white font-semibold text-sm`}>
                      <Building2 className="w-5 h-5" />
                    </div>
                    {status === 'running' && (
                      <div className="absolute -bottom-0.5 -right-0.5 online-indicator" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-[#1e1b4b] truncate">
                      {displayName}
                    </p>
                    <p className="text-xs text-[#94a3b8] truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {location}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#6366f1]">{displayLeads}</p>
                    <p className="text-xs text-[#94a3b8]">leads</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Stats Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#1e1b4b]">Quick Stats</h3>
            <Link href="/analytics" className="text-sm text-[#6366f1] hover:underline">Details</Link>
          </div>
          
          <div className="space-y-4">
            <div className="bg-[#f8fafc] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-[#ede9fe] rounded-lg flex items-center justify-center">
                    <Zap className="w-4 h-4 text-[#6366f1]" />
                  </div>
                  <span className="text-sm font-medium text-[#1e1b4b]">AI Enriched</span>
                </div>
                <span className="text-sm font-bold text-[#6366f1]">78%</span>
              </div>
              <div className="h-1.5 bg-[#e8eef7] rounded-full overflow-hidden">
                <div className="h-full w-[78%] bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] rounded-full" />
              </div>
            </div>

            <div className="bg-[#f8fafc] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-[#fce7f3] rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-[#ec4899]" />
                  </div>
                  <span className="text-sm font-medium text-[#1e1b4b]">Avg. Quality</span>
                </div>
                <span className="text-sm font-bold text-[#ec4899]">85/100</span>
              </div>
              <div className="h-1.5 bg-[#e8eef7] rounded-full overflow-hidden">
                <div className="h-full w-[85%] bg-gradient-to-r from-[#ec4899] to-[#f472b6] rounded-full" />
              </div>
            </div>

            <div className="bg-[#f8fafc] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-[#dcfce7] rounded-lg flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[#22c55e]" />
                  </div>
                  <span className="text-sm font-medium text-[#1e1b4b]">Avg. Time</span>
                </div>
                <span className="text-sm font-bold text-[#22c55e]">2.4 min</span>
              </div>
              <div className="h-1.5 bg-[#e8eef7] rounded-full overflow-hidden">
                <div className="h-full w-[65%] bg-gradient-to-r from-[#22c55e] to-[#4ade80] rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
