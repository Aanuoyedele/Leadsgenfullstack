'use client';

import { ChevronRight, Coffee, Wrench, Dumbbell, UtensilsCrossed, Loader2, Search, MapPin } from 'lucide-react';
import type { RecentActivity } from '@/types';

interface ActivityTableProps {
  activities: RecentActivity[];
  onViewAll?: () => void;
  onRowClick?: (activity: RecentActivity) => void;
}

const iconMap: Record<string, React.ElementType> = {
  coffee: Coffee,
  plumbing: Wrench,
  fitness_center: Dumbbell,
  restaurant: UtensilsCrossed,
  search: Search,
  location: MapPin,
};

const iconColorMap: Record<string, string> = {
  orange: 'bg-[#ffedd5] text-[#f97316]',
  blue: 'bg-[#dbeafe] text-[#3b82f6]',
  red: 'bg-[#fee2e2] text-[#ef4444]',
  purple: 'bg-[#ede9fe] text-[#6366f1]',
  green: 'bg-[#dcfce7] text-[#22c55e]',
  pink: 'bg-[#fce7f3] text-[#ec4899]',
};

const statusBadgeMap: Record<string, string> = {
  done: 'bg-[#dcfce7] text-[#22c55e] border-[#bbf7d0]',
  scraping: 'bg-[#ede9fe] text-[#6366f1] border-[#ddd6fe]',
  failed: 'bg-[#fee2e2] text-[#ef4444] border-[#fecaca]',
  pending: 'bg-[#fef3c7] text-[#f59e0b] border-[#fde68a]',
};

export default function ActivityTable({ activities, onViewAll, onRowClick }: ActivityTableProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-[#e8eef7] overflow-hidden">
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-[#e8eef7]">
        <h2 className="text-lg font-bold text-[#1e1b4b]">Recent Activity</h2>
        {onViewAll && (
          <button 
            onClick={onViewAll}
            className="text-sm font-medium text-[#6366f1] hover:text-[#4f46e5] transition"
          >
            View All
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f8fafc] text-xs uppercase text-[#64748b] font-medium tracking-wider">
              <th className="px-6 py-4">Task Name</th>
              <th className="px-6 py-4">Leads Found</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Last Run</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8eef7]">
            {(activities || []).map((activity) => {
              const Icon = iconMap[activity.icon] || Coffee;
              const isActive = activity.status === 'scraping';
              
              return (
                <tr 
                  key={activity.id} 
                  onClick={() => onRowClick?.(activity)}
                  className={`hover:bg-[#f8fafc] transition-colors group cursor-pointer ${
                    isActive ? 'bg-[#ede9fe]/30' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        iconColorMap[activity.iconColor] || iconColorMap.purple
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1e1b4b]">{activity.taskName}</p>
                        <p className="text-xs text-[#94a3b8]">ID: #{activity.taskId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-[#1e1b4b] flex items-center gap-2">
                      {activity.status === 'scraping' ? (
                        <>
                          {activity.leadsFound}...
                          <Loader2 className="w-3 h-3 animate-spin text-[#6366f1]" />
                        </>
                      ) : (
                        activity.leadsFound
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                      statusBadgeMap[activity.status] || statusBadgeMap.pending
                    }`}>
                      {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-[#64748b]">
                    {activity.lastRun}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-[#94a3b8] hover:text-[#6366f1] opacity-0 group-hover:opacity-100 transition-all">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-[#e8eef7] flex items-center justify-between bg-[#f8fafc]">
        <span className="text-xs text-[#64748b]">
          Showing {activities.length} of {activities.length} tasks
        </span>
        <div className="flex space-x-1">
          <button className="p-2 rounded-lg hover:bg-[#e8eef7] text-[#64748b] disabled:opacity-50 transition">
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
          <button className="p-2 rounded-lg hover:bg-[#e8eef7] text-[#64748b] transition">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
