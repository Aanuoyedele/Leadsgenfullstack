'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, Bell, User, CalendarDays, Plus } from 'lucide-react';

/** Desktop top bar: search pill, icon buttons, date pill and the primary action. */
export default function Topbar() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <header className="hidden lg:flex items-center gap-3 pb-4">
      <form
        className="relative w-full min-w-0 max-w-[380px]"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(q.trim() ? `/explore?search=${encodeURIComponent(q.trim())}` : '/explore');
        }}
        role="search"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search leads"
          aria-label="Search leads"
          className="h-11 w-full rounded-full border-0 bg-white pl-11 pr-4 text-[14px] text-[#141a16] placeholder:text-black/35 outline-none ring-1 ring-black/[0.04] focus:ring-2 focus:ring-[var(--primary)]/30"
        />
      </form>

      <div className="ml-auto flex items-center gap-2.5">
        <Link
          href="/history"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black/60 ring-1 ring-black/[0.04] hover:text-black"
          aria-label="Search activity"
          title="Search activity"
        >
          <Bell className="h-[18px] w-[18px]" />
        </Link>
        <Link
          href="/settings"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black/60 ring-1 ring-black/[0.04] hover:text-black"
          aria-label="Account settings"
          title="Account settings"
        >
          <User className="h-[18px] w-[18px]" />
        </Link>
        <span className="hidden xl:flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[13px] text-black/70 ring-1 ring-black/[0.04]">
          <CalendarDays className="h-4 w-4 text-black/45" />
          {today}
        </span>
        <Link
          href="/search/new"
          className="flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-[12px] bg-[var(--primary)] px-5 text-[14px] font-medium text-white transition hover:bg-[var(--primary-hover)]"
        >
          <Plus className="h-4 w-4" />
          New search
        </Link>
      </div>
    </header>
  );
}
