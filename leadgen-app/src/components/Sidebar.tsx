'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Search, 
  History,
  Download,
  Settings,
  BarChart3,
  Play,
  LogOut
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard },
  { href: '/explore', icon: Search },
  { href: '/analytics', icon: BarChart3 },
  { href: '/history', icon: History },
  { href: '/exports', icon: Download },
  { href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-20 bg-[#f6f7f5] hidden md:flex flex-col fixed h-full z-20 border-r border-[#e3e6e2]">
      {/* Logo */}
      <div className="p-4 flex items-center justify-center pt-6">
        <div className="w-12 h-12 bg-primary flex items-center justify-center text-white shadow-lg">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col items-center py-8 space-y-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative w-12 h-12 flex items-center justify-center transition-all duration-200 ${
                isActive 
                  ? 'bg-primary text-white shadow-lg' 
                  : 'text-[#8a938c] hover:bg-primary/10 hover:text-primary'
              }`}
            >
              <Icon className="w-5 h-5" />
              {isActive && (
                <div className="absolute -left-[2px] top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 flex flex-col items-center space-y-4 pb-6">
        {/* Play button */}
        <button className="w-12 h-12 bg-[#a7824b] flex items-center justify-center text-white shadow-lg transition-shadow">
          <Play className="w-5 h-5 fill-current" />
        </button>
        
        {/* User Avatar */}
        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white text-sm font-semibold cursor-pointer transition-shadow">
          A
        </div>
      </div>
    </aside>
  );
}
