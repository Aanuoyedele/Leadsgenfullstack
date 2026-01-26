'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Search, 
  History,
  Download,
  Settings,
  Zap,
  MoreVertical
} from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/explore', label: 'Explore Leads', icon: Search },
  { href: '/history', label: 'Search History', icon: History },
  { href: '/exports', label: 'My Exports', icon: Download },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  user?: {
    name: string;
    email: string;
    avatar?: string;
    plan: string;
    credits: number;
  };
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-card border-r border-border hidden md:flex flex-col fixed h-full z-20">
      {/* Logo */}
      <div className="p-6 flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white">
          <Zap className="w-4 h-4" />
        </div>
        <span className="text-xl font-bold tracking-tight">
          LeadGen<span className="text-primary">.ai</span>
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
                isActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Plan Card */}
      <div className="p-4 border-t border-border">
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-4 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-secondary/20 rounded-full blur-xl -mr-4 -mt-4" />
          <h4 className="font-semibold text-sm mb-1">{user?.plan || 'Pro'} Plan</h4>
          <p className="text-xs text-gray-400 mb-3">{user?.credits?.toLocaleString() || '2,450'} credits left</p>
          <div className="w-full bg-gray-700 rounded-full h-1.5 mb-3">
            <div 
              className="bg-secondary h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${((user?.credits || 2450) / 5000) * 100}%` }}
            />
          </div>
          <button className="w-full py-1.5 text-xs font-medium bg-white text-gray-900 rounded-lg hover:bg-gray-100 transition">
            Manage Plan
          </button>
        </div>

        {/* User Info */}
        <div className="mt-4 flex items-center space-x-3 px-2 cursor-pointer hover:bg-muted/50 rounded-lg py-2 transition">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center text-white font-semibold text-sm">
            {user?.name?.charAt(0) || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name || 'Alex Morgan'}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email || 'alex@example.com'}</p>
          </div>
          <MoreVertical className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    </aside>
  );
}
