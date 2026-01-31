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
  Filter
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
  enrichmentStatus: string;
  placeId?: string;
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId');
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [filters, setFilters] = useState({
    hasEmail: false,
    hasPhone: false,
    minRating: 0,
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
        hasPhone: filters.hasPhone || undefined,
        minRating: filters.minRating || undefined,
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
        <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <p className="text-sm text-[#94a3b8] font-medium">Leads</p>
          <h1 className="text-2xl font-bold text-[#1e1b4b]">Explore Leads</h1>
        </div>
        
        <button 
          onClick={handleExport}
          className="mt-4 md:mt-0 px-6 py-3 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2"
        >
          <Download className="w-5 h-5" />
          Export All
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-[#e8eef7] rounded-2xl p-5 mb-6 shadow-sm">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#94a3b8]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search leads by name, address, or category..."
              className="w-full pl-12 pr-4 py-3 bg-[#f8fafc] border border-[#e8eef7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366f1]/30 focus:border-[#6366f1] transition-all"
            />
          </div>
          
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasEmail: !f.hasEmail }))}
              className={`px-4 py-3 rounded-xl border transition-all flex items-center gap-2 font-medium text-sm ${
                filters.hasEmail
                  ? 'bg-[#6366f1] text-white border-[#6366f1] shadow-lg shadow-purple-500/20'
                  : 'bg-white border-[#e8eef7] text-[#64748b] hover:border-[#6366f1]/50 hover:text-[#6366f1]'
              }`}
            >
              <Mail className="w-4 h-4" />
              Has Email
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasPhone: !f.hasPhone }))}
              className={`px-4 py-3 rounded-xl border transition-all flex items-center gap-2 font-medium text-sm ${
                filters.hasPhone
                  ? 'bg-[#6366f1] text-white border-[#6366f1] shadow-lg shadow-purple-500/20'
                  : 'bg-white border-[#e8eef7] text-[#64748b] hover:border-[#6366f1]/50 hover:text-[#6366f1]'
              }`}
            >
              <Phone className="w-4 h-4" />
              Has Phone
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Apply
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
        </div>
      ) : leads.length > 0 ? (
        <>
          <div className="text-sm text-[#64748b] mb-4">
            Showing {leads.length} of {pagination.total} leads
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="bg-white border border-[#e8eef7] rounded-2xl p-5 hover:shadow-lg hover:shadow-purple-500/5 hover:border-[#6366f1]/30 transition-all card-hover"
              >
                <div className="flex items-start justify-between mb-3">
                  <button 
                    onClick={() => {
                      const query = encodeURIComponent(`${lead.name} ${lead.address || ''}`);
                      window.open(`https://www.google.com/maps/search/${query}`, '_blank');
                    }}
                    className="font-semibold text-lg leading-tight line-clamp-2 text-left text-[#1e1b4b] hover:text-[#6366f1] transition group"
                  >
                    {lead.name}
                    <ExternalLink className="w-3.5 h-3.5 inline-block ml-1 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                  {lead.aiScore && (
                    <span className={`px-2 py-1 text-xs font-medium rounded-full shrink-0 ml-2 ${
                      lead.aiScore >= 80
                        ? 'bg-[#dcfce7] text-[#22c55e]'
                        : lead.aiScore >= 60
                        ? 'bg-[#fef3c7] text-[#f59e0b]'
                        : 'bg-[#f1f5f9] text-[#64748b]'
                    }`}>
                      {lead.aiScore}%
                    </span>
                  )}
                </div>
                
                <div className="space-y-2 text-sm text-[#64748b] mb-4">
                  {lead.category && (
                    <div className="text-[#6366f1] font-medium">{lead.category}</div>
                  )}
                  {lead.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{lead.address}</span>
                    </div>
                  )}
                  {lead.rating && (
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-[#f59e0b]" />
                      <span>{Number(lead.rating).toFixed(1)} ({lead.reviewCount || 0} reviews)</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#dcfce7] text-[#22c55e] rounded-lg text-sm font-medium hover:bg-[#bbf7d0] transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {lead.phone}
                    </a>
                  )}
                  {lead.email && (
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#ede9fe] text-[#6366f1] rounded-lg text-sm font-medium hover:bg-[#ddd6fe] transition"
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
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#fce7f3] text-[#ec4899] rounded-lg text-sm font-medium hover:bg-[#fbcfe8] transition"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-[#e8eef7] flex items-center justify-between">
                  <span className={`text-xs font-medium ${
                    lead.enrichmentStatus === 'enriched' ? 'text-[#22c55e]' : 'text-[#94a3b8]'
                  }`}>
                    {lead.enrichmentStatus === 'enriched' ? '✓ Enriched' : 'Pending enrichment'}
                  </span>
                  <button 
                    onClick={() => setSelectedLead(lead)}
                    className="text-[#6366f1] text-sm font-medium hover:underline flex items-center gap-1"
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
                className="p-2 rounded-xl border border-[#e8eef7] hover:bg-[#f8fafc] hover:border-[#6366f1]/30 disabled:opacity-50 transition-all"
              >
                <ChevronLeft className="w-5 h-5 text-[#64748b]" />
              </button>
              <span className="px-4 py-2 text-sm text-[#64748b]">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.pages}
                className="p-2 rounded-xl border border-[#e8eef7] hover:bg-[#f8fafc] hover:border-[#6366f1]/30 disabled:opacity-50 transition-all"
              >
                <ChevronRight className="w-5 h-5 text-[#64748b]" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-20 bg-white border border-[#e8eef7] rounded-2xl">
          <div className="w-20 h-20 mx-auto bg-[#ede9fe] rounded-full flex items-center justify-center mb-4">
            <Search className="w-10 h-10 text-[#6366f1]" />
          </div>
          <h3 className="text-xl font-semibold text-[#1e1b4b] mb-2">No leads found</h3>
          <p className="text-[#64748b] mb-6">
            {searchTerm ? 'Try adjusting your search or filters.' : 'Start a search to collect leads.'}
          </p>
          <button
            onClick={() => router.push('/search/new')}
            className="px-6 py-3 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all"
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
        <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
      </div>
    }>
      <ExploreContent />
    </Suspense>
  );
}
