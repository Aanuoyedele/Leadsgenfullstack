'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Logo } from './visuals';

const LINKS = [
  { href: '#sources', label: 'Sources' },
  { href: '#features', label: 'Features' },
  { href: '#leads', label: 'Leads' },
  { href: '#compliance', label: 'Compliance' },
  { href: '#analyst', label: 'AI Analyst' },
];

export default function LandingNav() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);

  const cta = isAuthenticated
    ? { href: '/dashboard', label: 'Open dashboard' }
    : { href: '/auth/login?mode=register', label: 'Start free' };

  return (
    <header className="relative z-30">
      <div className="mx-auto max-w-6xl px-5 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="LeadGen home">
          <Logo />
          <span className="font-semibold tracking-tight text-[17px]">LeadGen</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 rounded-[14px] border border-black/10 bg-white/80 p-1 text-[13px] shadow-sm">
          <a href="#top" className="rounded-[10px] bg-white px-3.5 py-1.5 shadow-sm font-medium">
            <span className="text-[var(--secondary)] mr-1">•</span>Home
          </a>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-[10px] px-3.5 py-1.5 text-black/70 hover:text-black">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4">
          {!isAuthenticated && (
            <Link href="/auth/login" className="text-[13px] text-black/70 hover:text-black">
              Sign in
            </Link>
          )}
          <Link href={cta.href} className="landing-btn landing-btn-dark">
            {cta.label}
            <span className="landing-btn-arrow">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden w-10 h-10 rounded-[12px] border border-black/10 bg-white flex items-center justify-center"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden absolute inset-x-3 top-16 rounded-[24px] border border-black/10 bg-white p-3 shadow-xl">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-[12px] px-4 py-3 text-[15px] hover:bg-black/5"
            >
              {l.label}
            </a>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-black/5 pt-3">
            {!isAuthenticated && (
              <Link href="/auth/login" className="rounded-[12px] border border-black/10 py-3 text-center text-sm font-medium">
                Sign in
              </Link>
            )}
            <Link
              href={cta.href}
              className={`rounded-[12px] bg-[var(--primary)] py-3 text-center text-sm font-medium text-white ${
                isAuthenticated ? 'col-span-2' : ''
              }`}
            >
              {cta.label}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
