'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';

/** Phone-only top bar: brand on the left, the primary action on the right. */
export default function MobileHeader() {
  return (
    <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-white/90 px-4 py-3 backdrop-blur">
      <Link href="/dashboard" className="flex items-center gap-2" aria-label="LeadGen dashboard">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M2 12L12 17L22 12" stroke="#E4562E" strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">LeadGen</span>
      </Link>
      <Link
        href="/search/new"
        className="inline-flex items-center gap-1.5 rounded-[12px] bg-[var(--secondary)] px-3.5 py-2 text-[13px] font-semibold text-white active:scale-95 transition"
      >
        <Plus className="h-4 w-4" />
        New search
      </Link>
    </header>
  );
}
