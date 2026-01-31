'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Shield
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

type DataSource = 'google_places' | 'yellowpages' | 'bbb';

interface FormData {
  keywords: string[];
  location: string;
  estimatedLeads: number;
  source: DataSource;
}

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
    color: 'from-[#4285f4] to-[#34a853]',
  },
  {
    value: 'yellowpages',
    label: 'Yellow Pages',
    description: 'Traditional business directory',
    icon: Building2,
    color: 'from-[#fbbf24] to-[#f59e0b]',
    comingSoon: true,
  },
  {
    value: 'bbb',
    label: 'BBB',
    description: 'Accredited & trusted businesses',
    icon: Shield,
    color: 'from-[#2563eb] to-[#1d4ed8]',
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
  
  const [formData, setFormData] = useState<FormData>({
    keywords: [],
    location: '',
    estimatedLeads: 50,
    source: 'google_places',
  });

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
        {},
        formData.estimatedLeads,
        formData.source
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

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition ${
                s === step
                  ? 'bg-primary text-white'
                  : s < step
                  ? 'bg-success text-white'
                  : 'bg-muted text-muted-foreground'
              }`}>
                {s < step ? '✓' : s}
              </div>
              {s < 4 && (
                <div className={`w-16 h-1 mx-2 rounded ${
                  s < step ? 'bg-success' : 'bg-muted'
                }`} />
              )}
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-8">
          {/* Step 1: Data Source */}
          {step === 1 && (
            <div>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Globe className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Choose Data Source</h2>
                <p className="text-muted-foreground">
                  Select where to find your leads.
                </p>
              </div>

              <div className="space-y-3 mb-6">
                {DATA_SOURCES.map((source) => {
                  const Icon = source.icon;
                  const isSelected = formData.source === source.value;
                  const isDisabled = source.comingSoon;
                  return (
                    <button
                      key={source.value}
                      onClick={() => !isDisabled && setFormData(prev => ({ ...prev, source: source.value }))}
                      disabled={isDisabled}
                      className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-4 text-left ${
                        isDisabled
                          ? 'border-border bg-muted/30 cursor-not-allowed opacity-60'
                          : isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${source.color} flex items-center justify-center text-white ${isDisabled ? 'opacity-50' : ''}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{source.label}</p>
                          {source.comingSoon && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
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
                className="w-full py-3.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2"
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
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Tag className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">What are you looking for?</h2>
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
                  className="w-full px-4 py-3 bg-muted/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {formData.keywords.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {formData.keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="px-4 py-2 bg-primary/10 text-primary rounded-full flex items-center gap-2"
                    >
                      {keyword}
                      <button
                        onClick={() => removeKeyword(keyword)}
                        className="hover:text-red-500 transition"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-3">Popular categories:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => addKeyword(cat)}
                      disabled={formData.keywords.includes(cat)}
                      className="px-3 py-1.5 bg-muted/50 border border-border rounded-lg text-sm hover:border-primary/50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="px-6 py-3.5 bg-muted/50 font-medium rounded-xl hover:bg-muted transition flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={formData.keywords.length === 0}
                  className="flex-1 py-3.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
                <div className="w-16 h-16 bg-secondary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <MapPin className="w-8 h-8 text-secondary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Where should we search?</h2>
                <p className="text-muted-foreground">
                  Enter a city, region, or country.
                </p>
              </div>

              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., Lagos, Nigeria"
                className="w-full px-4 py-3 bg-muted/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary mb-6"
              />

              <div className="mb-6">
                <label className="text-sm text-muted-foreground mb-2 block">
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

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="px-6 py-3.5 bg-muted/50 font-medium rounded-xl hover:bg-muted transition flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!formData.location.trim()}
                  className="flex-1 py-3.5 bg-secondary text-white font-semibold rounded-xl hover:bg-secondary/90 transition flex items-center justify-center gap-2 disabled:opacity-50"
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
                <div className="w-16 h-16 bg-success/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-success" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Ready to start!</h2>
                <p className="text-muted-foreground">
                  Review your search settings.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 text-sm flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  {error}
                </div>
              )}

              <div className="bg-muted/30 rounded-xl p-6 mb-6 space-y-4">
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
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Est. Leads:</span>
                  <span className="font-medium">~{formData.estimatedLeads}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-4">
                  <span className="text-muted-foreground">Credits to reserve:</span>
                  <span className="font-bold text-primary">{formData.estimatedLeads}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-3.5 bg-muted/50 font-medium rounded-xl hover:bg-muted transition flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="flex-1 py-3.5 bg-success text-white font-semibold rounded-xl hover:bg-green-600 transition flex items-center justify-center gap-2 disabled:opacity-50"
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
        </div>
      </div>
    </div>
  );
}
