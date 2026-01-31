'use client';

import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
  };
  variant?: 'default' | 'primary' | 'secondary' | 'gradient';
  subtitle?: string;
  progress?: number;
}

export default function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  variant = 'default',
  subtitle,
  progress,
}: StatsCardProps) {
  const variantStyles = {
    default: {
      container: 'bg-white border border-[#e8eef7] shadow-sm hover:shadow-md',
      icon: 'bg-[#ede9fe] text-[#6366f1]',
      title: 'text-[#94a3b8]',
      value: 'text-[#1e1b4b]',
      subtitle: 'bg-[#f1f5f9] text-[#64748b]',
    },
    primary: {
      container: 'bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] text-white shadow-lg shadow-purple-500/20',
      icon: 'bg-white/20 text-white',
      title: 'text-white/80',
      value: 'text-white',
      subtitle: 'bg-white/20 text-white/80',
    },
    secondary: {
      container: 'bg-gradient-to-br from-[#ec4899] to-[#f472b6] text-white shadow-lg shadow-pink-500/20',
      icon: 'bg-white/20 text-white',
      title: 'text-white/80',
      value: 'text-white',
      subtitle: 'bg-white/20 text-white/80',
    },
    gradient: {
      container: 'bg-gradient-to-br from-[#4c1d95] to-[#6366f1] text-white shadow-lg shadow-purple-500/20',
      icon: 'bg-white/20 text-white',
      title: 'text-white/80',
      value: 'text-white',
      subtitle: 'bg-white/20 text-white/80',
    },
  };

  const styles = variantStyles[variant];

  return (
    <div className={`rounded-2xl p-6 relative group overflow-hidden transition-all duration-300 card-hover ${styles.container}`}>
      {/* Background Icon */}
      <div className={`absolute right-0 top-0 p-6 transition-opacity ${
        variant === 'default' ? 'opacity-5 group-hover:opacity-10' : 'opacity-10 group-hover:opacity-20'
      }`}>
        <Icon className="w-20 h-20" />
      </div>

      {/* Content */}
      <div className="flex items-center space-x-4 mb-4">
        <div className={`p-3 rounded-xl ${styles.icon}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-sm font-medium ${styles.title}`}>
          {title}
        </span>
      </div>

      <div className="flex items-baseline space-x-2">
        <h3 className={`text-3xl font-bold ${styles.value}`}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </h3>
        
        {trend && (
          <span className={`text-xs font-medium flex items-center px-2 py-1 rounded-full ${
            trend.value > 0 
              ? 'bg-[#dcfce7] text-[#22c55e]' 
              : 'bg-[#fee2e2] text-[#ef4444]'
          }`}>
            {trend.value > 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}

        {subtitle && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${styles.subtitle}`}>
            {subtitle}
          </span>
        )}
      </div>

      {/* Progress Bar */}
      {progress !== undefined && (
        <div className="mt-4">
          <div className="w-full bg-black/10 rounded-full h-1.5 overflow-hidden">
            <div 
              className="bg-white/80 h-1.5 rounded-full transition-all duration-500" 
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
