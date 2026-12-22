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
  variant?: 'default' | 'primary' | 'secondary' | 'accent';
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
      container: 'bg-white border border-[#e3e6e2] shadow-sm hover:shadow-md',
      icon: 'bg-[#edf0ee] text-primary',
      title: 'text-[#8a938c]',
      value: 'text-[#14201a]',
      subtitle: 'bg-[#f6f7f5] text-[#5c665f]',
    },
    primary: {
      container: 'bg-primary text-white shadow-lg',
      icon: 'bg-white/20 text-white',
      title: 'text-white/80',
      value: 'text-white',
      subtitle: 'bg-white/20 text-white/80',
    },
    secondary: {
      container: 'bg-[#e4562e] text-white shadow-lg',
      icon: 'bg-white/20 text-white',
      title: 'text-white/80',
      value: 'text-white',
      subtitle: 'bg-white/20 text-white/80',
    },
    accent: {
      container: 'bg-primary text-white shadow-lg',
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
        <div className={`p-3 ${styles.icon}`}>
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
          <span className={`text-xs font-medium flex items-center px-2 py-1 ${
            trend.value > 0 
              ? 'bg-[#e6f0ea] text-[#2f7d4f]' 
              : 'bg-[#f4e3e3] text-[#a33636]'
          }`}>
            {trend.value > 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
        )}

        {subtitle && (
          <span className={`text-xs font-medium px-2 py-1 ${styles.subtitle}`}>
            {subtitle}
          </span>
        )}
      </div>

      {/* Progress Bar */}
      {progress !== undefined && (
        <div className="mt-4">
          <div className="w-full bg-black/10 h-1.5 overflow-hidden">
            <div 
              className="bg-white/80 h-1.5 transition-all duration-500" 
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
