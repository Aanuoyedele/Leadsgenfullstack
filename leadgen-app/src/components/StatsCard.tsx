'use client';

import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    label: string;
  };
  variant?: 'default' | 'primary' | 'secondary';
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
  const baseClasses = "rounded-2xl p-6 relative group overflow-hidden transition-all duration-200";
  
  const variantClasses = {
    default: "bg-card border border-border shadow-sm hover:shadow-md",
    primary: "gradient-primary text-white shadow-lg shadow-primary/20",
    secondary: "bg-secondary text-white shadow-lg shadow-secondary/20",
  };

  return (
    <div className={`${baseClasses} ${variantClasses[variant]}`}>
      {/* Background Icon */}
      <div className={`absolute right-0 top-0 p-6 transition-opacity ${
        variant === 'default' ? 'opacity-10 group-hover:opacity-20' : 'opacity-20 group-hover:opacity-30'
      }`}>
        <Icon className="w-16 h-16" />
      </div>

      {/* Content */}
      <div className="flex items-center space-x-4 mb-4">
        <div className={`p-3 rounded-xl ${
          variant === 'default' 
            ? 'bg-muted/50 text-muted-foreground' 
            : 'bg-white/20 backdrop-blur-sm text-white'
        }`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-sm font-medium ${
          variant === 'default' ? 'text-muted-foreground' : 'text-white/80'
        }`}>
          {title}
        </span>
      </div>

      <div className="flex items-baseline space-x-2">
        <h3 className="text-3xl font-bold">{value.toLocaleString()}</h3>
        
        {trend && (
          <span className={`text-xs font-medium flex items-center px-1.5 py-0.5 rounded-full ${
            trend.value > 0 
              ? 'bg-success/20 text-success' 
              : 'bg-error/20 text-error'
          }`}>
            <span className="material-icons-outlined text-[10px] mr-0.5">
              {trend.value > 0 ? 'trending_up' : 'trending_down'}
            </span>
            {trend.value > 0 ? '+' : ''}{trend.value}%
          </span>
        )}

        {subtitle && (
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
            variant === 'default' 
              ? 'bg-muted/50 text-muted-foreground' 
              : 'bg-white/20 text-white/80'
          }`}>
            {subtitle}
          </span>
        )}
      </div>

      {/* Progress Bar */}
      {progress !== undefined && (
        <div className="mt-4 w-full bg-black/20 rounded-full h-1">
          <div 
            className="bg-white/80 h-1 rounded-full animate-pulse transition-all duration-500" 
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
