'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Search,
  BarChart3,
  History,
  Download,
  Bookmark,
  Settings,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Sparkline } from '@/components/dashboard/charts';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/explore', label: 'Leads', icon: Search },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/history', label: 'Search history', icon: History },
  { href: '/exports', label: 'Exports', icon: Download },
  { href: '/saved', label: 'Saved lists', icon: Bookmark },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <aside className="hidden lg:flex fixed inset-y-3 left-3 z-30 w-[248px] flex-col overflow-y-auto rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(20,26,22,0.04)]">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2 pt-1 pb-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[var(--primary)] text-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M2 12L12 17L22 12" stroke="#E4562E" strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-[17px] font-semibold tracking-tight text-[#141a16]">LeadGen</span>
      </Link>

      {/* Navigation */}
      <nav className="flex flex-col gap-1" aria-label="Main">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] transition-colors ${
                isActive
                  ? 'bg-[rgba(55,95,68,0.08)] font-medium text-[var(--primary)]'
                  : 'text-black/55 hover:bg-black/[0.03] hover:text-black/80'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        {/* User */}
        <div className="flex items-center gap-3 rounded-[14px] px-2 py-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[15px] font-semibold text-white">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-[#141a16]">{user?.name || 'Your account'}</p>
            <p className="truncate text-[11px] text-black/45">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/auth/login');
            }}
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-black/40 hover:bg-black/5 hover:text-black/70"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        {/* Promo card, as in the reference's "AI update" panel */}
        <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#e4efe6] via-[#eef5ef] to-[#fbe7df] p-4">
          <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/70 text-[var(--primary)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <p className="text-[15px] font-semibold leading-snug text-[#141a16]">
            No-website
            <br />
            finder
          </p>
          <p className="mt-2 text-[11px] font-medium text-black/60">Advantages</p>
          <p className="text-[11px] leading-snug text-black/55">
            Searches 8 countries and flags businesses that still have no site.
          </p>
          <div className="my-3 h-8">
            <Sparkline values={[4, 6, 5, 9, 7, 12, 10, 15, 13, 18]} />
          </div>
          <Link
            href="/search/new"
            className="flex w-full items-center justify-center rounded-[12px] bg-[#141a16] py-2.5 text-[13px] font-medium text-white transition hover:bg-black"
          >
            Start a search
          </Link>
        </div>
      </div>
    </aside>
  );
}
