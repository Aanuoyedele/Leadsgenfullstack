'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Download, MapPin, Star, Phone, Mail, Globe, ExternalLink, Share2, MailCheck, CalendarCheck } from 'lucide-react';
import Link from 'next/link';
import { Page, PageHeader, Panel, EmptyState, PageLoader, Pager, AVATAR_COLORS } from '@/components/dashboard/ui';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import LeadDetailsModal from '@/components/LeadDetailsModal';
import WhatsAppButton from '@/components/WhatsAppButton';
import { PRIORITY, PRIORITY_FILTERS, WEBSITE_NEED, BOOKING_PLATFORM, type Priority, type ResearchFields } from '@/components/research';

interface Lead extends ResearchFields {
  country?: string | null;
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
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') ?? '');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [filters, setFilters] = useState<{
    hasEmail: boolean;
    verifiedEmail: boolean;
    hasPhone: boolean;
    hasSocial: boolean;
    /** 'any' | 'without' | 'with' — 'without' is the ICP. */
    website: WebsiteFilter;
    sort: 'recent' | 'quality' | 'priority';
    priority: Priority[];
  }>({
    hasEmail: false,
    verifiedEmail: false,
    hasPhone: false,
    hasSocial: false,
    website: 'any',
    sort: 'quality',
    priority: [],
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
        priority: filters.priority.length ? filters.priority : undefined,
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

  if (authLoading) return <PageLoader />;

  const toggles = [
    { key: 'hasPhone' as const, label: 'Has phone', Icon: Phone },
    { key: 'hasEmail' as const, label: 'Has email', Icon: Mail },
    { key: 'verifiedEmail' as const, label: 'Verified email', Icon: MailCheck },
    { key: 'hasSocial' as const, label: 'Has socials', Icon: Share2 },
  ];

  return (
    <Page>
      <PageHeader
        eyebrow={jobId ? 'Leads from one search' : 'Leads'}
        title="Explore"
        accent="leads"
        description={pagination.total ? `${pagination.total.toLocaleString()} leads match your filters` : undefined}
        actions={
          <>
            {jobId && (
              <Link href="/explore" className="btn-outline">
                Show all leads
              </Link>
            )}
            <button type="button" onClick={handleExport} className="btn-primary">
              <Download className="h-4 w-4" />
              Export all
            </button>
          </>
        }
      />

      {/* Search & filters */}
      <Panel>
        <form onSubmit={handleSearch} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, address or category"
              className="input-field !rounded-full !pl-11"
            />
          </div>
          <button type="submit" className="btn-primary shrink-0 md:!px-6">
            Search
          </button>
        </form>

        {/* Website is the primary qualifier for this product, so it leads. */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-black/[0.05] pt-4">
          <div className="tab-switcher w-full sm:w-auto">
            {WEBSITE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setFilters((f) => ({ ...f, website: option.value }));
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className={`tab-btn flex-1 whitespace-nowrap sm:flex-none ${filters.website === option.value ? 'active' : ''}`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {toggles.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilters((f) => ({ ...f, [key]: !f[key] }));
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                aria-pressed={filters[key]}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  filters[key]
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[#f1f3ef] text-black/60 hover:text-black'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <span className="text-[12px] text-black/50">Priority</span>
            {PRIORITY_FILTERS.map(({ value, label }) => {
              const on = filters.priority.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  title={PRIORITY[value].hint}
                  aria-pressed={on}
                  onClick={() => {
                    setFilters((f) => ({
                      ...f,
                      priority: on ? f.priority.filter((p) => p !== value) : [...f.priority, value],
                    }));
                    setPagination((p) => ({ ...p, page: 1 }));
                  }}
                  className={`min-w-9 rounded-full px-3 py-2 text-[12px] font-medium transition ${
                    on ? 'bg-[#141a16] text-white' : 'bg-[#f1f3ef] text-black/60 hover:text-black'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 sm:ml-auto">
            <span className="text-[12px] text-black/50">Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => {
                setFilters((f) => ({ ...f, sort: e.target.value as 'recent' | 'quality' | 'priority' }));
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="rounded-full border-0 bg-[#f1f3ef] px-3.5 py-2 text-[13px] text-[#141a16] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
            >
              <option value="quality">Best prospects</option>
              <option value="priority">Research priority</option>
              <option value="recent">Most recent</option>
            </select>
          </label>
        </div>
      </Panel>

      {/* Results */}
      {isLoading ? (
        <PageLoader />
      ) : leads.length > 0 ? (
        <>
          <p className="px-1 text-[13px] text-black/50">
            Showing {leads.length} of {pagination.total.toLocaleString()} leads
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {leads.map((lead, i) => {
              const socials = lead.enrichments?.[0]?.socialLinks;
              const socialCount = socials ? Object.keys(socials).length : 0;
              const score = lead.qualityScore;
              return (
                <Panel key={lead.id} as="article" className="card-hover flex flex-col">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[16px] font-semibold text-white"
                      style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                    >
                      {lead.name.trim().charAt(0).toUpperCase() || '?'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setSelectedLead(lead)}
                        className="line-clamp-2 text-left text-[15px] font-medium leading-snug text-[#141a16] hover:text-[var(--primary)]"
                      >
                        {lead.name}
                      </button>
                      {lead.tradingName && (
                        <p className="mt-0.5 truncate text-[12px] text-black/65" title={lead.tradingName}>
                          Trades as <span className="font-medium text-[#141a16]">{lead.tradingName}</span>
                        </p>
                      )}
                      {lead.category && <p className="mt-0.5 truncate text-[12px] capitalize text-black/50">{lead.category}</p>}
                    </div>
                    {score !== undefined && (
                      <span
                        title={
                          lead.scoreReasons?.length
                            ? lead.scoreReasons
                                .slice(0, 4)
                                .map((r) => `${r.points > 0 ? '+' : ''}${r.points} ${r.label}`)
                                .join('\n')
                            : 'Prospect score (refines once the lead is enriched)'
                        }
                        className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-[13px] font-semibold tabular-nums ${
                          score >= 70
                            ? 'bg-[rgba(55,95,68,0.1)] text-[#375F44]'
                            : score >= 45
                              ? 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]'
                              : 'bg-[#f1f3ef] text-black/55'
                        }`}
                      >
                        {score}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {lead.priority && (
                      <span
                        title={PRIORITY[lead.priority].hint}
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${PRIORITY[lead.priority].cls}`}
                      >
                        {PRIORITY[lead.priority].label}
                      </span>
                    )}
                    {lead.websiteNeed && lead.websiteNeed !== 'unknown' ? (
                      <span className={lead.websiteNeed === 'has_website' ? 'badge-accent' : 'badge-brand'}>
                        {WEBSITE_NEED[lead.websiteNeed] ?? lead.websiteNeed}
                      </span>
                    ) : (
                      <span className={lead.website ? 'badge-accent' : 'badge-brand'}>
                        {lead.website ? 'Has website' : 'No website'}
                      </span>
                    )}
                    {lead.email && lead.emailStatus === 'valid' && (
                      <span className="badge-success">{lead.emailType === 'role' ? 'Email ✓ (generic)' : 'Email ✓'}</span>
                    )}
                    {lead.email && lead.emailStatus === 'risky' && <span className="badge-pending">Email unverified</span>}
                    {socialCount > 0 && (
                      <span className="badge-accent">
                        {socialCount} social{socialCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-[13px] text-black/55">
                    {lead.address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="line-clamp-2">{lead.address}</span>
                      </p>
                    )}
                    {lead.rating && (
                      <p className="flex items-center gap-2">
                        <Star className="h-3.5 w-3.5 text-[#E4562E]" />
                        {Number(lead.rating).toFixed(1)} · {lead.reviewCount || 0} reviews
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {lead.phone && (
                      <a
                        href={`tel:${lead.phone}`}
                        className="flex items-center gap-1.5 rounded-full bg-[rgba(55,95,68,0.1)] px-3 py-1.5 text-[12px] font-medium text-[#375F44] hover:bg-[rgba(55,95,68,0.16)]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {lead.phone}
                      </a>
                    )}
                    <WhatsAppButton phone={lead.phone} country={lead.country} address={lead.address} name={lead.tradingName || lead.name} />
                    {lead.email && (
                      <a
                        href={`mailto:${lead.email}`}
                        className="flex items-center gap-1.5 rounded-full bg-[#f1f3ef] px-3 py-1.5 text-[12px] font-medium text-black/65 hover:text-black"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    )}
                    {lead.bookingUrl && (
                      <a
                        href={lead.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-full bg-[#f1f3ef] px-3 py-1.5 text-[12px] font-medium text-black/65 hover:text-black"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        {BOOKING_PLATFORM[lead.bookingPlatform || 'other'] ?? 'Booking page'}
                      </a>
                    )}
                    {lead.website && (
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-full bg-[rgba(228,86,46,0.1)] px-3 py-1.5 text-[12px] font-medium text-[#E4562E] hover:bg-[rgba(228,86,46,0.16)]"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Website
                      </a>
                    )}
                  </div>

                  {lead.pitchAngle && lead.priority && ['A', 'B', 'C'].includes(lead.priority) && (
                    <p className="mt-3 line-clamp-2 rounded-[12px] bg-[#f6f7f4] px-3 py-2 text-[12px] leading-snug text-black/65" title={lead.pitchAngle}>
                      <span className="font-medium text-[#375F44]">Pitch: </span>
                      {lead.pitchAngle}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <span
                      className={`flex items-center gap-1.5 text-[12px] ${
                        lead.enrichmentStatus === 'enriched' ? 'text-[#375F44]' : 'text-black/45'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${lead.enrichmentStatus === 'enriched' ? 'bg-[#375F44]' : 'bg-black/25'}`} />
                      {lead.enrichmentStatus === 'enriched' ? 'Enriched' : 'Pending enrichment'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const query = encodeURIComponent(`${lead.name} ${lead.address || ''}`);
                          window.open(`https://www.google.com/maps/search/${query}`, '_blank');
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#f1f3ef] text-black/55 hover:text-black"
                        aria-label="Open in Google Maps"
                        title="Open in Google Maps"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLead(lead)}
                        className="h-9 rounded-[12px] bg-[#141a16] px-3.5 text-[12px] font-medium text-white hover:bg-black"
                      >
                        View details
                      </button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>

          <Pager page={pagination.page} pages={pagination.pages} onChange={(page) => setPagination((p) => ({ ...p, page }))} />
        </>
      ) : (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No leads found"
          body={searchTerm ? 'Try adjusting your search or filters.' : 'Start a search to collect leads.'}
          action={
            <Link href="/search/new" className="btn-primary">
              Start searching
            </Link>
          }
        />
      )}

      <LeadDetailsModal lead={selectedLead} isOpen={!!selectedLead} onClose={() => setSelectedLead(null)} />
    </Page>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ExploreContent />
    </Suspense>
  );
}
