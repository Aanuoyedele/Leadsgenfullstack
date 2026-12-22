export interface DashboardJob {
  id: string;
  keywords: string[];
  location: string;
  country: string;
  source: string;
  status: string;
  progress: number;
  leadsFound: number;
  leadsEnriched: number;
  createdAt: string;
}

export interface DashboardData {
  credits: { unlimited: boolean; available: number };
  leads: {
    total: number;
    withPhone: number;
    withEmail: number;
    verifiedEmail: number;
    noWebsite: number;
    enriched: number;
    pendingEnrichment: number;
  };
  month: { leads: number; enriched: number };
  jobs: { total: number; completed: number; active: number; paused: number; failed: number };
  trend: { days: { date: string; leads: number }[]; thisWeek: number; lastWeek: number };
  coverage: { label: string; leads: number; phoneRate: number; emailRate: number }[];
  niches: { label: string; count: number }[];
  avgFit: number;
  recentJobs: DashboardJob[];
  recentLeads: { id: string; name: string; category: string | null; aiScore: number | null; website: string | null; createdAt: string }[];
  calendar: { year: number; month: number; today: number; searchesByDay: Record<string, number> };
}
