'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Search, 
  Download,
  MapPin,
  Star,
  Phone,
  Mail,
  Globe,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Share2,
  MailCheck
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import LeadDetailsModal from '@/components/LeadDetailsModal';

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
  aiScore?: number;
  qualityScore?: number;
  scoreReasons?: Array<{ label: string; points: number }> | null;
  emailStatus?: 'valid' | 'risky' | 'invalid' | 'unknown' | null;
  emailType?: 'personal' | 'role' | null;
  enrichmentStatus: string;
  placeId?: string;
  enrichments?: Array<{ socialLinks?: Record<string, string> | null }>;
}

type WebsiteFilter = 'any' | 'without' | 'with';

const WEBSITE_OPTIONS: Array<{ value: WebsiteFilter; label: string }> = [
  { value: 'without', label: 'No website' },
  { value: 'with', label: 'Has website' },
  { value: 'any', label: 'All' },
];

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId');
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [filters, setFilters] = useState<{
    hasEmail: boolean;
    verifiedEmail: boolean;
    hasPhone: boolean;
    hasSocial: boolean;
    /** 'any' | 'without' | 'with' — 'without' is the ICP. */
    website: WebsiteFilter;
    sort: 'recent' | 'quality';
  }>({
    hasEmail: false,
    verifiedEmail: false,
    hasPhone: false,
    hasSocial: false,
    website: 'any',
    sort: 'quality',
  });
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
      loadLeads();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, pagination.page, filters, jobId]);

  const loadLeads = async () => {
    setIsLoading(true);
    try {
      const result = await api.getLeads({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm || undefined,
        hasEmail: filters.hasEmail || undefined,
        verifiedEmail: filters.verifiedEmail || undefined,
        hasPhone: filters.hasPhone || undefined,
        hasSocial: filters.hasSocial || undefined,
        hasWebsite:
          filters.website === 'any' ? undefined : filters.website === 'with',
        sort: filters.sort,
        jobId: jobId || undefined,
      });

      if (result.data) {
        setLeads(result.data.leads);
        setPagination((prev) => ({
          ...prev,
          ...result.data!.pagination,
        }));
      }
    } catch (error) {
      console.error('Failed to load leads:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination((prev) => ({ ...prev, page: 1 }));
    loadLeads();
  };

  const handleExport = async () => {
    const result = await api.createExport('csv');
    if (result.data) {
      alert('Export started! Check the Exports page for download.');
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
          <p className="text-sm text-[#8a938c] font-medium">Leads</p>
          <h1 className="text-2xl font-bold text-[#14201a]">Explore Leads</h1>
        </div>
        
        <button 
          onClick={handleExport}
          className="mt-4 md:mt-0 px-6 py-3 bg-primary text-white font-semibold transition-all flex items-center gap-2"
        >
          <Download className="w-5 h-5" />
          Export All
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-[#e3e6e2] p-5 mb-6 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8a938c]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search leads by name, address, or category..."
              className="w-full pl-12 pr-4 py-3 bg-[#f6f7f5] border border-[#e3e6e2] focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
          </div>
          
          <button type="submit" className="btn-primary shrink-0">
            <Filter className="w-4 h-4" />
            Search
          </button>
        </form>

        {/* Website is the primary qualifier for this product, so it leads. */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-4 pt-4 border-t border-[var(--border)]">
          <div className="flex items-center gap-3">
            <span className="eyebrow text-[var(--muted-foreground)]">Website</span>
            <div className="tab-switcher">
              {WEBSITE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setFilters((f) => ({ ...f, website: option.value }));
                    setPagination((p) => ({ ...p, page: 1 }));
                  }}
                  className={`tab-btn ${filters.website === option.value ? 'active' : ''}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {([
              { key: 'hasPhone' as const, label: 'Has phone', Icon: Phone },
              { key: 'hasEmail' as const, label: 'Has email', Icon: Mail },
              { key: 'verifiedEmail' as const, label: 'Verified email', Icon: MailCheck },
              { key: 'hasSocial' as const, label: 'Has socials', Icon: Share2 },
            ]).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilters((f) => ({ ...f, [key]: !f[key] }));
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                aria-pressed={filters[key]}
                className={`px-3 py-2 border text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition ${
                  filters[key]
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'bg-[var(--card)] border-[var(--border-strong)] text-[var(--muted-foreground)] hover:border-[var(--primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 ml-auto">
            <span className="eyebrow text-[var(--muted-foreground)]">Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => {
                setFilters((f) => ({ ...f, sort: e.target.value as 'recent' | 'quality' }));
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="border border-[var(--border-strong)] bg-[var(--card)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--primary)]"
            >
              <option value="quality">Best prospects</option>
              <option value="recent">Most recent</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : leads.length > 0 ? (
        <>
          <div className="text-sm text-[#5c665f] mb-4">
            Showing {leads.length} of {pagination.total} leads
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white border border-[#e3e6e2] p-5 hover:border-primary/30 transition-all card-hover"
              >
                <div className="flex items-start justify-between mb-3">
                  <button 
                    onClick={() => {
                      const query = encodeURIComponent(`${lead.name} ${lead.address || ''}`);
                      window.open(`https://www.google.com/maps/search/${query}`, '_blank');
                    }}
                    className="font-semibold text-lg leading-tight line-clamp-2 text-left text-[#14201a] hover:text-primary transition group"
                  >
                    {lead.name}
                    <ExternalLink className="w-3.5 h-3.5 inline-block ml-1 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                  {lead.qualityScore !== undefined && (
                    <span
                      title={
                        lead.scoreReasons?.length
                          ? lead.scoreReasons
                              .slice(0, 4)
                              .map((r) => `${r.points > 0 ? '+' : ''}${r.points} ${r.label}`)
                              .join('\n')
                          : 'Prospect score (refines once the lead is enriched)'
                      }
                      className={`px-2 py-1 text-xs font-semibold shrink-0 ml-2 tabular-nums border ${
                        lead.qualityScore >= 70
                          ? 'bg-[#e6f0ea] text-[#2f7d4f] border-[rgba(47,125,79,0.25)]'
                          : lead.qualityScore >= 45
                          ? 'bg-[#f3ecd9] text-[#9a6f16] border-[rgba(154,111,22,0.25)]'
                          : 'bg-[#f6f7f5] text-[#5c665f] border-[var(--border)]'
                      }`}
                    >
                      {lead.qualityScore}
                    </span>
                  )}
                </div>

                {/* The qualifier that matters most for outreach */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span
                    className={
                      lead.website ? 'badge-accent' : 'badge-brand'
                    }
                  >
                    {lead.website ? 'Has website' : 'No website'}
                  </span>
                  {lead.email && lead.emailStatus === 'valid' && (
                    <span className="badge-success px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                      {lead.emailType === 'role' ? 'Email ✓ (generic)' : 'Email ✓'}
                    </span>
                  )}
                  {lead.email && lead.emailStatus === 'risky' && (
                    <span className="badge-pending px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                      Email unverified
                    </span>
                  )}
                  {(() => {
                    const socials = lead.enrichments?.[0]?.socialLinks;
                    const count = socials ? Object.keys(socials).length : 0;
                    return count > 0 ? (
                      <span className="badge-accent">
                        {count} social{count > 1 ? 's' : ''}
                      </span>
                    ) : null;
                  })()}
                </div>
                
                <div className="space-y-2 text-sm text-[#5c665f] mb-4">
                  {lead.category && (
                    <div className="text-primary font-medium">{lead.category}</div>
                  )}
                  {lead.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{lead.address}</span>
                    </div>
                  )}
                  {lead.rating && (
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-[#9a6f16]" />
                      <span>{Number(lead.rating).toFixed(1)} ({lead.reviewCount || 0} reviews)</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e6f0ea] text-[#2f7d4f] text-sm font-medium hover:bg-[#cfe2d6] transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {lead.phone}
                    </a>
                  )}
                  {lead.email && (
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#edf0ee] text-primary text-sm font-medium hover:bg-[#dfe4e0] transition"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email
                    </a>
                  )}
                  {lead.website && (
                    <a
                      href={lead.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f6f0e6] text-[#a7824b] text-sm font-medium hover:bg-[#ece0cc] transition"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-[#e3e6e2] flex items-center justify-between">
                  <span className={`text-xs font-medium ${
                    lead.enrichmentStatus === 'enriched' ? 'text-[#2f7d4f]' : 'text-[#8a938c]'
                  }`}>
                    {lead.enrichmentStatus === 'enriched' ? '✓ Enriched' : 'Pending enrichment'}
                  </span>
                  <button 
                    onClick={() => setSelectedLead(lead)}
                    className="text-primary text-sm font-medium hover:underline flex items-center gap-1"
                  >
                    View Details
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                disabled={pagination.page === 1}
                className="p-2 border border-[#e3e6e2] hover:bg-[#f6f7f5] hover:border-primary/30 disabled:opacity-50 transition-all"
              >
                <ChevronLeft className="w-5 h-5 text-[#5c665f]" />
              </button>
              <span className="px-4 py-2 text-sm text-[#5c665f]">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.pages}
                className="p-2 border border-[#e3e6e2] hover:bg-[#f6f7f5] hover:border-primary/30 disabled:opacity-50 transition-all"
              >
                <ChevronRight className="w-5 h-5 text-[#5c665f]" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-20 bg-white border border-[#e3e6e2]">
          <div className="w-20 h-20 mx-auto bg-[#edf0ee] rounded-full flex items-center justify-center mb-4">
            <Search className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-xl font-semibold text-[#14201a] mb-2">No leads found</h3>
          <p className="text-[#5c665f] mb-6">
            {searchTerm ? 'Try adjusting your search or filters.' : 'Start a search to collect leads.'}
          </p>
          <button
            onClick={() => router.push('/search/new')}
            className="px-6 py-3 bg-primary text-white font-medium transition-all"
          >
            Start Searching
          </button>
        </div>
      )}

      {/* Lead Details Modal */}
      <LeadDetailsModal
        lead={selectedLead}
        isOpen={!!selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    }>
      <ExploreContent />
    </Suspense>
  );
}
