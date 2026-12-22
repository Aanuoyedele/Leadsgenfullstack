'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  MapPin, 
  Tag, 
  Search, 
  ArrowRight, 
  ArrowLeft,
  Sparkles,
  Loader2,
  AlertCircle,
  Globe,
  Building2,
  Shield,
  Landmark,
  MapPinned,
  Scale
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Page, PageHeader, Panel } from '@/components/dashboard/ui';

type DataSource = 'google_places' | 'yellowpages' | 'bbb' | 'companies_house' | 'abn_lookup' | 'foursquare';

type CountryCode = 'NG' | 'GB' | 'US' | 'CA' | 'AU' | 'IE' | 'NZ' | 'AE';

// Mirrors backend/src/common/countries.ts.
const COUNTRIES: {
  code: CountryCode;
  name: string;
  flag: string;
  placeholder: string;
  sources: DataSource[];
  compliance: string;
}[] = [
  {
    code: 'NG', name: 'Nigeria', flag: '🇳🇬', placeholder: 'e.g., Lekki, Lagos',
    sources: ['google_places', 'foursquare'],
    compliance: 'Include your business details and an opt-out line in cold emails.',
  },
  {
    code: 'GB', name: 'United Kingdom', flag: '🇬🇧', placeholder: 'e.g., Manchester',
    sources: ['google_places', 'companies_house', 'foursquare'],
    compliance: 'UK PECR: you may cold-email limited companies and LLPs. Sole traders and partnerships need prior consent, so leads are tagged by legal form. Always include an unsubscribe option.',
  },
  {
    code: 'US', name: 'United States', flag: '🇺🇸', placeholder: 'e.g., Austin, TX',
    sources: ['google_places', 'foursquare', 'yellowpages', 'bbb'],
    compliance: 'CAN-SPAM: cold B2B email is allowed. Include your postal address, a truthful subject line and a working unsubscribe link.',
  },
  {
    code: 'CA', name: 'Canada', flag: '🇨🇦', placeholder: 'e.g., Toronto, ON',
    sources: ['google_places', 'foursquare'],
    compliance: 'CASL (strict): only email addresses the business published itself, only about its business, with your contact details and an unsubscribe link.',
  },
  {
    code: 'AU', name: 'Australia', flag: '🇦🇺', placeholder: 'e.g., Melbourne, VIC',
    sources: ['google_places', 'abn_lookup', 'foursquare'],
    compliance: 'Spam Act: only email published business addresses about relevant offers, identify yourself and include an unsubscribe option.',
  },
  {
    code: 'IE', name: 'Ireland', flag: '🇮🇪', placeholder: 'e.g., Dublin',
    sources: ['google_places', 'foursquare'],
    compliance: 'GDPR/ePrivacy: B2B email to corporate addresses is generally allowed with an opt-out; avoid personal addresses of sole traders.',
  },
  {
    code: 'NZ', name: 'New Zealand', flag: '🇳🇿', placeholder: 'e.g., Auckland',
    sources: ['google_places', 'foursquare'],
    compliance: 'Unsolicited Electronic Messages Act: only published business addresses, identify yourself and include an unsubscribe option.',
  },
  {
    code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', placeholder: 'e.g., Dubai',
    sources: ['google_places', 'foursquare'],
    compliance: 'Identify yourself clearly and honour opt-out requests.',
  },
];

const AGE_OPTIONS: { value: number; label: string }[] = [
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 3 months' },
  { value: 180, label: 'Last 6 months' },
  { value: 365, label: 'Last 12 months' },
  { value: 0, label: 'Any time' },
];

const REGISTRY_SOURCES: DataSource[] = ['companies_house', 'abn_lookup'];

type ScoringProfile = 'no_website' | 'website_upgrade' | 'marketing' | 'general';

interface QualityFilters {
  scoringProfile: ScoringProfile;
  website: 'any' | 'with' | 'without';
  minRating: number;
  minReviews: number;
  includeClosed: boolean;
  incorporatedWithinDays: number;
  matchGoogle: boolean;
}

interface FormData {
  keywords: string[];
  location: string;
  estimatedLeads: number;
  source: DataSource;
  country: CountryCode;
  filters: QualityFilters;
}

const SCORING_PROFILES: { value: ScoringProfile; label: string; hint: string }[] = [
  { value: 'no_website', label: 'New websites', hint: 'Ranks businesses with no website highest' },
  { value: 'website_upgrade', label: 'Website redesigns', hint: 'Ranks outdated or non-mobile sites highest' },
  { value: 'marketing', label: 'Marketing / ads / SEO', hint: 'Ranks established businesses that invest in growth' },
  { value: 'general', label: 'Something else', hint: 'Ranks established, easy-to-reach businesses' },
];

const WEBSITE_OPTIONS: { value: QualityFilters['website']; label: string }[] = [
  { value: 'any', label: 'Any' },
  { value: 'without', label: 'No website' },
  { value: 'with', label: 'Has website' },
];

const RATING_OPTIONS = [0, 3.5, 4, 4.5];
const REVIEW_OPTIONS = [0, 5, 10, 25, 50, 100];

// Trades that are mostly run by owner-operators who rely on calls, WhatsApp
// and social media, so a large share have no website even in the UK/US.
const NO_WEBSITE_NICHES = [
  'Cleaners',
  'Handyman',
  'Mobile mechanics',
  'Painters and decorators',
  'Landscapers',
  'Removals',
  'Carpet cleaning',
  'Barbers',
  'Nail salons',
  'Mobile hairdressers',
  'Dog groomers',
  'Tutors',
  'Tailors',
  'Takeaways',
  'Car wash',
  'Locksmiths',
];

const SUGGESTED_CATEGORIES = [
  'Restaurants',
  'Hotels',
  'Dentists',
  'Plumbers',
  'Real Estate Agents',
  'Gyms',
  'Auto Repair',
  'Salons',
  'Lawyers',
  'Accountants',
];

const DATA_SOURCES: { value: DataSource; label: string; description: string; icon: any; color: string; comingSoon?: boolean }[] = [
  {
    value: 'google_places',
    label: 'Google Maps',
    description: 'Rich data with reviews & ratings',
    icon: Globe,
    color: 'bg-[#4285f4]',
  },
  {
    value: 'companies_house',
    label: 'Companies House (UK)',
    description: 'Newly registered UK companies, with director names',
    icon: Landmark,
    color: 'bg-[#1d70b8]',
  },
  {
    value: 'abn_lookup',
    label: 'Business Register (Australia)',
    description: 'Registered Australian businesses, with legal form & owner',
    icon: Landmark,
    color: 'bg-[#00843d]',
  },
  {
    value: 'foursquare',
    label: 'Foursquare',
    description: 'Second map source with phone, email & social profiles',
    icon: MapPinned,
    color: 'bg-[#3333ff]',
  },
  {
    value: 'yellowpages',
    label: 'Yellow Pages',
    description: 'Traditional business directory',
    icon: Building2,
    color: 'bg-[#9a6f16]',
    comingSoon: true,
  },
  {
    value: 'bbb',
    label: 'BBB',
    description: 'Accredited & trusted businesses',
    icon: Shield,
    color: 'bg-primary',
    comingSoon: true,
  },
];

export default function NewSearchPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [unlimitedCredits, setUnlimitedCredits] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.getCredits().then((r) => setUnlimitedCredits(!!r.data?.unlimited));
  }, [isAuthenticated]);

  const [formData, setFormData] = useState<FormData>({
    keywords: [],
    location: '',
    estimatedLeads: 50,
    source: 'google_places',
    country: 'NG',
    filters: {
      scoringProfile: 'no_website',
      website: 'without',
      minRating: 0,
      minReviews: 0,
      includeClosed: false,
      incorporatedWithinDays: 90,
      matchGoogle: true,
    },
  });

  const country = COUNTRIES.find((c) => c.code === formData.country) ?? COUNTRIES[0];
  const availableSources = DATA_SOURCES.filter((s) => country.sources.includes(s.value));
  const isGoogle = formData.source === 'google_places';
  const isRegistry = REGISTRY_SOURCES.includes(formData.source);

  // Selling new websites only makes sense to businesses without one, so that
  // profile turns the "No website" filter on (and switching away turns it off).
  const selectProfile = (profile: ScoringProfile) =>
    setFormData((prev) => ({
      ...prev,
      filters: {
        ...prev.filters,
        scoringProfile: profile,
        website: profile === 'no_website' ? 'without' : prev.filters.website === 'without' ? 'any' : prev.filters.website,
      },
    }));

  const selectCountry = (code: CountryCode) => {
    const next = COUNTRIES.find((c) => c.code === code)!;
    setFormData((prev) => ({
      ...prev,
      country: code,
      source: next.sources.includes(prev.source) ? prev.source : 'google_places',
    }));
  };

  const setFilter = <K extends keyof QualityFilters>(key: K, value: QualityFilters[K]) =>
    setFormData((prev) => ({ ...prev, filters: { ...prev.filters, [key]: value } }));

  const addKeyword = (keyword: string) => {
    const trimmed = keyword.trim();
    if (trimmed && !formData.keywords.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        keywords: [...prev.keywords, trimmed],
      }));
    }
    setKeywordInput('');
  };

  const removeKeyword = (keyword: string) => {
    setFormData((prev) => ({
      ...prev,
      keywords: prev.keywords.filter((k) => k !== keyword),
    }));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword(keywordInput);
    }
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const result = await api.createJob(
        formData.keywords,
        formData.location,
        formData.source === 'yellowpages' || formData.source === 'bbb'
          ? {}
          : {
              scoringProfile: formData.filters.scoringProfile,
              website: formData.filters.website,
              ...((isGoogle || (isRegistry && formData.filters.matchGoogle)) && {
                includeClosed: formData.filters.includeClosed,
              }),
              ...(isGoogle && formData.filters.minRating > 0 && { minRating: formData.filters.minRating }),
              ...(isGoogle && formData.filters.minReviews > 0 && { minReviews: formData.filters.minReviews }),
              ...(isRegistry && {
                matchGoogle: formData.filters.matchGoogle,
                ...(formData.filters.incorporatedWithinDays > 0 && {
                  incorporatedWithinDays: formData.filters.incorporatedWithinDays,
                }),
              }),
            },
        formData.estimatedLeads,
        formData.source,
        formData.country
      );

      if (result.data) {
        router.push(`/search/${result.data.id}`);
      } else {
        setError(result.error || 'Failed to create job');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const STEPS = ['Source', 'Keywords', 'Location', 'Review'];

  return (
    <Page className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow={`Step ${step} of 4`}
        title="New"
        accent="search"
        description="Pick a market, say what you're after, and we'll collect the leads."
        actions={
          <Link href="/dashboard" className="btn-outline">
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
        }
      />

      {/* Progress */}
      <Panel className="!px-4 !py-3.5 sm:!px-6">
        <ol className="flex items-center">
          {STEPS.map((label, idx) => {
            const s = idx + 1;
            const done = s < step;
            const current = s === step;
            return (
              <li key={label} className={`flex items-center ${s < 4 ? 'flex-1' : ''}`}>
                <span className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition ${
                      current
                        ? 'bg-[var(--primary)] text-white ring-4 ring-[rgba(55,95,68,0.15)]'
                        : done
                          ? 'bg-[rgba(55,95,68,0.12)] text-[var(--primary)]'
                          : 'bg-[#f1f3ef] text-black/40'
                    }`}
                  >
                    {done ? '✓' : s}
                  </span>
                  <span className={`hidden text-[13px] sm:inline ${current ? 'font-medium text-[#141a16]' : 'text-black/45'}`}>{label}</span>
                </span>
                {s < 4 && (
                  <span className={`mx-2 h-[3px] flex-1 rounded-full sm:mx-3 ${done ? 'bg-[var(--primary)]' : 'bg-[#eef0ec]'}`} />
                )}
              </li>
            );
          })}
        </ol>
      </Panel>

      <Panel className="sm:!p-8">
          {/* Step 1: Data Source */}
          {step === 1 && (
            <div>
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Globe className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-[24px] font-medium tracking-tight mb-1.5">Choose Market & Source</h2>
                <p className="text-muted-foreground">
                  Pick the country to prospect in, then where to find leads.
                </p>
              </div>

              <div className="mb-6">
                <label htmlFor="country" className="text-[13px] font-medium text-[#141a16] mb-2 block">
                  Country
                </label>
                <select
                  id="country"
                  value={formData.country}
                  onChange={(e) => selectCountry(e.target.value as CountryCode)}
                  className="input-field"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 mb-6">
                {availableSources.map((source) => {
                  const Icon = source.icon;
                  const isSelected = formData.source === source.value;
                  const isDisabled = source.comingSoon;
                  return (
                    <button
                      key={source.value}
                      onClick={() => !isDisabled && setFormData(prev => ({ ...prev, source: source.value }))}
                      disabled={isDisabled}
                      className={`w-full p-4 rounded-[16px] border-2 transition-all flex items-center gap-4 text-left ${
                        isDisabled
                          ? 'border-transparent bg-[#f6f7f4] cursor-not-allowed opacity-60'
                          : isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-black/[0.06] hover:border-primary/40'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-[14px] ${source.color} flex items-center justify-center text-white ${isDisabled ? 'opacity-50' : ''}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{source.label}</p>
                          {source.comingSoon && (
                            <span className="badge-pending">
                              Coming Soon
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{source.description}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isDisabled ? 'border-muted-foreground/30' : isSelected ? 'border-primary bg-primary' : 'border-muted'
                      }`}>
                        {isSelected && !isDisabled && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setStep(2)}
                className="btn-primary w-full !py-3.5"
              >
                Continue
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Step 2: Categories */}
          {step === 2 && (
            <div>
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Tag className="w-6 h-6 text-primary" />
                </div>
                <h2 className="text-[24px] font-medium tracking-tight mb-1.5">What are you looking for?</h2>
                <p className="text-muted-foreground">
                  Add keywords or business categories to search.
                </p>
              </div>

              <div className="mb-6">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a keyword and press Enter..."
                  className="input-field"
                />
                {formData.source === 'companies_house' && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Categories are matched to UK industry (SIC) codes. You can also type 5-digit SIC codes directly, e.g. 56101.
                  </p>
                )}
                {formData.source === 'abn_lookup' && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Matches words in registered business names, so trade words work best (e.g. plumbing, dental, cafe).
                  </p>
                )}
              </div>

              {formData.keywords.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {formData.keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full pl-4 pr-1.5 py-1.5 bg-primary/10 text-primary text-sm flex items-center gap-2"
                    >
                      {keyword}
                      <button
                        onClick={() => removeKeyword(keyword)}
                        className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-primary/15 transition" aria-label={`Remove ${keyword}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-3">
                  {formData.filters.scoringProfile === 'no_website'
                    ? 'Trades where many businesses have no website:'
                    : 'Popular categories:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(formData.filters.scoringProfile === 'no_website' ? NO_WEBSITE_NICHES : SUGGESTED_CATEGORIES).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => addKeyword(cat)}
                      disabled={formData.keywords.includes(cat)}
                      className="rounded-full px-3.5 py-1.5 bg-[#f1f3ef] text-sm text-black/70 hover:bg-primary/10 hover:text-primary transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="btn-outline !py-3.5 !px-5"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={formData.keywords.length === 0}
                  className="btn-primary flex-1 !py-3.5"
                >
                  Continue
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Location */}
          {step === 3 && (
            <div>
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-4">
                  <MapPin className="w-6 h-6 text-secondary" />
                </div>
                <h2 className="text-[24px] font-medium tracking-tight mb-1.5">Where should we search?</h2>
                <p className="text-muted-foreground">
                  {formData.source === 'abn_lookup'
                    ? `A city, state (e.g. NSW) or postcode in ${country.name}.`
                    : formData.source === 'companies_house'
                    ? 'A town, city or postcode area of the registered office.'
                    : `A city or area in ${country.name}.`}
                </p>
              </div>

              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                placeholder={country.placeholder}
                className="input-field mb-6"
              />

              <div className="mb-6">
                <label className="text-[13px] font-medium text-[#141a16] mb-2 block">
                  Estimated leads to collect: <span className="text-foreground font-medium">{formData.estimatedLeads}</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={10}
                  value={formData.estimatedLeads}
                  onChange={(e) => setFormData((prev) => ({ ...prev, estimatedLeads: parseInt(e.target.value) }))}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>10</span>
                  <span>500</span>
                </div>
              </div>

              {formData.source !== 'yellowpages' && formData.source !== 'bbb' && (
                <div className="rounded-[18px] border border-black/[0.06] p-5 mb-6 space-y-5">
                  <div>
                    <p className="field-label mb-1">Lead quality</p>
                    <p className="text-xs text-muted-foreground">
                      Businesses that don&apos;t match are skipped before they cost a credit.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="scoring-profile" className="text-[13px] font-medium text-[#141a16] mb-2 block">
                      What are you selling?
                    </label>
                    <select
                      id="scoring-profile"
                      value={formData.filters.scoringProfile}
                      onChange={(e) => selectProfile(e.target.value as ScoringProfile)}
                      className="input-field"
                    >
                      {SCORING_PROFILES.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {SCORING_PROFILES.find((p) => p.value === formData.filters.scoringProfile)?.hint}
                    </p>
                  </div>

                  <div>
                    <span className="text-[13px] font-medium text-[#141a16] mb-2 block">Website</span>
                    <div className="tab-switcher" role="group" aria-label="Website filter">
                      {WEBSITE_OPTIONS.map((o) => (
                        <button
                          key={o.value}
                          type="button"
                          aria-pressed={formData.filters.website === o.value}
                          onClick={() => setFilter('website', o.value)}
                          className={`tab-btn flex-1 ${formData.filters.website === o.value ? 'active' : ''}`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isRegistry && (
                    <>
                      <div>
                        <label htmlFor="registered-within" className="text-[13px] font-medium text-[#141a16] mb-2 block">
                          Registered
                        </label>
                        <select
                          id="registered-within"
                          value={formData.filters.incorporatedWithinDays}
                          onChange={(e) => setFilter('incorporatedWithinDays', parseInt(e.target.value, 10))}
                          className="input-field"
                        >
                          {AGE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          New businesses usually still need a website, branding and marketing.
                        </p>
                      </div>
                      <label className="flex items-start gap-2 text-sm text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.filters.matchGoogle}
                          onChange={(e) => setFilter('matchGoogle', e.target.checked)}
                          className="accent-primary mt-0.5"
                        />
                        <span>
                          Look each business up on Google Maps for its phone, website and reviews
                          <span className="block text-xs">Uses your Google Places quota. Businesses not on Maps are still kept.</span>
                        </span>
                      </label>
                    </>
                  )}

                  {isGoogle && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="min-rating" className="text-[13px] font-medium text-[#141a16] mb-2 block">
                        Minimum rating
                      </label>
                      <select
                        id="min-rating"
                        value={formData.filters.minRating}
                        onChange={(e) => setFilter('minRating', parseFloat(e.target.value))}
                        className="input-field"
                      >
                        {RATING_OPTIONS.map((r) => (
                          <option key={r} value={r}>{r === 0 ? 'Any' : `${r.toFixed(1)}★ and up`}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="min-reviews" className="text-[13px] font-medium text-[#141a16] mb-2 block">
                        Minimum reviews
                      </label>
                      <select
                        id="min-reviews"
                        value={formData.filters.minReviews}
                        onChange={(e) => setFilter('minReviews', parseInt(e.target.value, 10))}
                        className="input-field"
                      >
                        {REVIEW_OPTIONS.map((r) => (
                          <option key={r} value={r}>{r === 0 ? 'Any' : `${r}+ reviews`}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  )}

                  {(isGoogle || (isRegistry && formData.filters.matchGoogle)) && (
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.filters.includeClosed}
                      onChange={(e) => setFilter('includeClosed', e.target.checked)}
                      className="accent-primary"
                    />
                    Include temporarily or permanently closed businesses
                  </label>
                  )}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="btn-outline !py-3.5 !px-5"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!formData.location.trim()}
                  className="btn-primary flex-1 !py-3.5"
                >
                  Continue
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Confirm */}
          {step === 4 && (
            <div>
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6 text-success" />
                </div>
                <h2 className="text-[24px] font-medium tracking-tight mb-1.5">Ready to start!</h2>
                <p className="text-muted-foreground">
                  Review your search settings.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-[14px] bg-red-50 text-red-600 text-sm flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  {error}
                </div>
              )}

              <div className="rounded-[18px] bg-[#f6f7f4] p-5 sm:p-6 mb-6 space-y-3.5 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Country:</span>
                  <span className="font-medium">{country.flag} {country.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Data Source:</span>
                  <span className="font-medium">
                    {DATA_SOURCES.find(s => s.value === formData.source)?.label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Keywords:</span>
                  <span className="font-medium text-right">{formData.keywords.join(', ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location:</span>
                  <span className="font-medium">{formData.location}</span>
                </div>
                {formData.source !== 'yellowpages' && formData.source !== 'bbb' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Selling:</span>
                      <span className="font-medium">
                        {SCORING_PROFILES.find((p) => p.value === formData.filters.scoringProfile)?.label}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground">Filters:</span>
                      <span className="font-medium text-right">
                        {[
                          formData.filters.website !== 'any' &&
                            WEBSITE_OPTIONS.find((o) => o.value === formData.filters.website)?.label,
                          isRegistry &&
                            AGE_OPTIONS.find((o) => o.value === formData.filters.incorporatedWithinDays)?.label,
                          isRegistry && formData.filters.matchGoogle && 'Google Maps lookup',
                          isGoogle && formData.filters.minRating > 0 && `${formData.filters.minRating.toFixed(1)}★+`,
                          isGoogle && formData.filters.minReviews > 0 && `${formData.filters.minReviews}+ reviews`,
                          (isGoogle || (isRegistry && formData.filters.matchGoogle)) &&
                            !formData.filters.includeClosed && 'Open businesses only',
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'None'}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Est. Leads:</span>
                  <span className="font-medium">~{formData.estimatedLeads}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-4">
                  <span className="text-muted-foreground">Credits:</span>
                  <span className="font-bold text-primary">
                    {unlimitedCredits ? 'Unlimited' : `${formData.estimatedLeads} reserved`}
                  </span>
                </div>
              </div>

              <div className="mb-6 p-4 rounded-[16px] border border-black/[0.06] text-sm flex gap-3">
                <Scale className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium mb-1">Cold email rules in {country.name}</p>
                  <p className="text-muted-foreground">{country.compliance}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="btn-outline !py-3.5 !px-5"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="btn-secondary flex-1 !py-3.5"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5" />
                      Start Search
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
      </Panel>
    </Page>
  );
}
