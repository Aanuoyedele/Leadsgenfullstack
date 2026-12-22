'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check, Loader2, MapPin } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

const CAPABILITIES = [
  'Search businesses by keyword and location',
  'Pull phone numbers, websites and emails',
  'Find Instagram, WhatsApp and other socials',
  'Export your list to CSV or Excel',
];

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Landing-page "Create free account" links here with ?mode=register.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mode') === 'register') {
      setIsLogin(false);
    }
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = isLogin
        ? await login(formData.email, formData.password)
        : await register(formData.email, formData.password, formData.name);

      if (result.success) {
        router.push('/dashboard');
      } else {
        setError(result.error || 'Authentication failed');
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (toLogin: boolean) => {
    setIsLogin(toLogin);
    setError('');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[var(--primary)] px-14 py-12">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-[var(--secondary)] flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
          <div className="leading-none">
            <div className="text-white text-xl font-semibold tracking-wide">LEADGEN</div>
            <div className="text-white/50 text-[10px] tracking-[0.18em] mt-1">
              BUSINESS LEAD DISCOVERY
            </div>
          </div>
        </div>

        <div className="max-w-md">
          <h1 className="display-title text-white text-5xl xl:text-[3.4rem]">
            Find the businesses
            <br />
            worth calling.
          </h1>
          <p className="text-white/65 mt-6 leading-relaxed">
            Search Google Maps by trade and location, then get the contact details
            and social profiles you need to reach out.
          </p>

          <ul className="mt-10 space-y-3.5">
            {CAPABILITIES.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Check
                  className="w-4 h-4 text-[var(--secondary)] mt-0.5 shrink-0"
                  strokeWidth={3}
                />
                <span className="text-white/80 text-[0.9375rem]">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-white/35 text-xs">
          © {new Date().getFullYear()} LeadGen
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-6 py-12 lg:px-16 bg-[var(--background)]">
        <div className="w-full max-w-[420px]">
          <Link
            href="/"
            className="inline-flex items-center gap-2 eyebrow text-[var(--muted-foreground)] hover:text-[var(--primary)] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to website
          </Link>

          {/* Mobile brand mark */}
          <div className="flex lg:hidden items-center gap-3 mt-8">
            <div className="w-10 h-10 bg-[var(--primary)] flex items-center justify-center">
              <MapPin className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
            <span className="text-lg font-semibold tracking-wide text-[var(--primary)]">
              LEADGEN
            </span>
          </div>

          <h2 className="display-title text-[var(--primary)] text-[2.75rem] mt-8">
            {isLogin ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-[var(--muted-foreground)] mt-3">
            {isLogin
              ? 'Sign in to your workspace to pick up where you left off.'
              : 'Set up a workspace and run your first search.'}
          </p>

          {/* Mode tabs */}
          <div className="tab-switcher mt-8" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => switchMode(true)}
              className={`tab-btn flex-1 ${isLogin ? 'active' : ''}`}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => switchMode(false)}
              className={`tab-btn flex-1 ${!isLogin ? 'active' : ''}`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 border border-[rgba(163,54,54,0.3)] bg-[var(--error-soft)] px-4 py-3 text-sm text-[var(--error)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {!isLogin && (
              <div>
                <label htmlFor="name" className="field-label block mb-2">
                  Full name
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  className="input-field"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="field-label block mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@email.com"
                required
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label block mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                required
                minLength={8}
                className="input-field"
              />
              {!isLogin && (
                <p className="text-xs text-[var(--muted-foreground)] mt-2">
                  At least 8 characters.
                </p>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isLogin ? 'Signing in' : 'Creating account'}
                </>
              ) : isLogin ? (
                'Log in'
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-[var(--muted-foreground)] mt-8">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(!isLogin)}
              className="text-[var(--secondary-hover)] font-semibold hover:underline"
            >
              {isLogin ? 'Create one' : 'Log in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
