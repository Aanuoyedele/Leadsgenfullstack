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
  orange: 'bg-[#f3ecd9] text-[#9a6f16]',
  blue: 'bg-[#edf0ee] text-primary',
  red: 'bg-[#f4e3e3] text-[#a33636]',
  purple: 'bg-[#edf0ee] text-primary',
  green: 'bg-[#e6f0ea] text-[#2f7d4f]',
  pink: 'bg-[#fcece6] text-[#e4562e]',
};

const statusBadgeMap: Record<string, string> = {
  done: 'bg-[#e6f0ea] text-[#2f7d4f] border-[#cfe2d6]',
  scraping: 'bg-[#edf0ee] text-primary border-[#dfe4e0]',
  failed: 'bg-[#f4e3e3] text-[#a33636] border-[#e8cfcf]',
  pending: 'bg-[#f3ecd9] text-[#9a6f16] border-[#e8dcb8]',
};

export default function ActivityTable({ activities, onViewAll, onRowClick }: ActivityTableProps) {
  return (
    <div className="bg-white shadow-sm border border-[#e3e6e2] overflow-hidden">
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-[#e3e6e2]">
        <h2 className="text-lg font-bold text-[#14201a]">Recent Activity</h2>
        {onViewAll && (
          <button 
            onClick={onViewAll}
            className="text-sm font-medium text-primary hover:text-primary transition"
          >
            View All
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f6f7f5] text-xs uppercase text-[#5c665f] font-medium tracking-wider">
              <th className="px-6 py-4">Task Name</th>
              <th className="px-6 py-4">Leads Found</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Last Run</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e3e6e2]">
            {(activities || []).map((activity) => {
              const Icon = iconMap[activity.icon] || Coffee;
              const isActive = activity.status === 'scraping';
              
              return (
                <tr 
                  key={activity.id} 
                  onClick={() => onRowClick?.(activity)}
                  className={`hover:bg-[#f6f7f5] transition-colors group cursor-pointer ${
                    isActive ? 'bg-[#edf0ee]/30' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 flex items-center justify-center ${
                        iconColorMap[activity.iconColor] || iconColorMap.purple
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#14201a]">{activity.taskName}</p>
                        <p className="text-xs text-[#8a938c]">ID: #{activity.taskId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-[#14201a] flex items-center gap-2">
                      {activity.status === 'scraping' ? (
                        <>
                          {activity.leadsFound}...
                          <Loader2 className="w-3 h-3 animate-spin text-primary" />
                        </>
                      ) : (
                        activity.leadsFound
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-3 py-1 text-xs font-medium border ${
                      statusBadgeMap[activity.status] || statusBadgeMap.pending
                    }`}>
                      {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-[#5c665f]">
                    {activity.lastRun}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-[#8a938c] hover:text-primary opacity-0 group-hover:opacity-100 transition-all">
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
      <div className="px-6 py-4 border-t border-[#e3e6e2] flex items-center justify-between bg-[#f6f7f5]">
        <span className="text-xs text-[#5c665f]">
          Showing {activities.length} of {activities.length} tasks
        </span>
        <div className="flex space-x-1">
          <button className="p-2 hover:bg-[#e3e6e2] text-[#5c665f] disabled:opacity-50 transition">
            <ChevronRight className="w-4 h-4 rotate-180" />
          </button>
          <button className="p-2 hover:bg-[#e3e6e2] text-[#5c665f] transition">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
