'use client';

import { useState, useEffect } from 'react';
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
  ChevronRight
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

export default function ExplorePage() {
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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1">Explore Leads</h1>
          <p className="text-muted-foreground">
            Browse and filter all your collected leads.
          </p>
        </div>
        
        <button 
          onClick={handleExport}
          className="mt-4 md:mt-0 px-6 py-3 bg-secondary text-white font-semibold rounded-xl hover:bg-blue-600 transition flex items-center gap-2"
        >
          <Download className="w-5 h-5" />
          Export All
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-6">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search leads by name, address, or category..."
              className="w-full pl-12 pr-4 py-3 bg-muted/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasEmail: !f.hasEmail }))}
              className={`px-4 py-3 rounded-xl border transition flex items-center gap-2 ${
                filters.hasEmail
                  ? 'bg-primary text-white border-primary'
                  : 'bg-muted/30 border-border hover:border-primary/50'
              }`}
            >
              <Mail className="w-4 h-4" />
              Has Email
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, hasPhone: !f.hasPhone }))}
              className={`px-4 py-3 rounded-xl border transition flex items-center gap-2 ${
                filters.hasPhone
                  ? 'bg-primary text-white border-primary'
                  : 'bg-muted/30 border-border hover:border-primary/50'
              }`}
            >
              <Phone className="w-4 h-4" />
              Has Phone
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : leads.length > 0 ? (
        <>
          <div className="text-sm text-muted-foreground mb-4">
            Showing {leads.length} of {pagination.total} leads
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="bg-card border border-border rounded-2xl p-5 hover:border-primary/30 transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <button 
                    onClick={() => {
                      const query = encodeURIComponent(`${lead.name} ${lead.address || ''}`);
                      window.open(`https://www.google.com/maps/search/${query}`, '_blank');
                    }}
                    className="font-semibold text-lg leading-tight line-clamp-2 text-left hover:text-primary transition group"
                  >
                    {lead.name}
                    <ExternalLink className="w-3.5 h-3.5 inline-block ml-1 opacity-0 group-hover:opacity-100 transition" />
                  </button>
                  {lead.aiScore && (
                    <span className={`px-2 py-1 text-xs font-medium rounded-full shrink-0 ml-2 ${
                      lead.aiScore >= 80
                        ? 'bg-success/10 text-success'
                        : lead.aiScore >= 60
                        ? 'bg-warning/10 text-warning'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {lead.aiScore}%
                    </span>
                  )}
                </div>
                
                <div className="space-y-2 text-sm text-muted-foreground mb-4">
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
                      <Star className="w-4 h-4 text-yellow-500" />
                      <span>{Number(lead.rating).toFixed(1)} ({lead.reviewCount || 0} reviews)</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-success/10 text-success rounded-lg text-sm"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {lead.phone}
                    </a>
                  )}
                  {lead.email && (
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg text-sm"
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
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Website
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className={`text-xs ${
                    lead.enrichmentStatus === 'enriched' ? 'text-success' : 'text-muted-foreground'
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
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="px-4 py-2 text-sm">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.pages}
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <Search className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No leads found</h3>
          <p className="text-muted-foreground mb-6">
            {searchTerm ? 'Try adjusting your search or filters.' : 'Start a search to collect leads.'}
          </p>
          <button
            onClick={() => router.push('/search/new')}
            className="px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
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
