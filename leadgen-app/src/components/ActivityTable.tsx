'use client';

import { ChevronRight, Coffee, Wrench, Dumbbell, UtensilsCrossed, Loader2 } from 'lucide-react';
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
};

const iconColorMap: Record<string, string> = {
  orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
  blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  red: 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  green: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
};

const statusBadgeMap: Record<string, string> = {
  done: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-900',
  scraping: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-900',
  failed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-900',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-900',
};

export default function ActivityTable({ activities, onViewAll, onRowClick }: ActivityTableProps) {
  return (
    <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-border">
        <h2 className="text-lg font-bold">Recent Activity</h2>
        {onViewAll && (
          <button 
            onClick={onViewAll}
            className="text-sm font-medium text-secondary hover:text-blue-400 transition"
          >
            View All
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/30 text-xs uppercase text-muted-foreground font-medium tracking-wider">
              <th className="px-6 py-4 rounded-tl-lg">Task Name</th>
              <th className="px-6 py-4">Leads Found</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Last Run</th>
              <th className="px-6 py-4 rounded-tr-lg"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(activities || []).map((activity) => {
              const Icon = iconMap[activity.icon] || Coffee;
              const isActive = activity.status === 'scraping';
              
              return (
                <tr 
                  key={activity.id} 
                  onClick={() => onRowClick?.(activity)}
                  className={`hover:bg-muted/30 transition-colors group cursor-pointer ${
                    isActive ? 'bg-secondary/5' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        iconColorMap[activity.iconColor] || iconColorMap.blue
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{activity.taskName}</p>
                        <p className="text-xs text-muted-foreground">ID: #{activity.taskId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium flex items-center gap-2">
                      {activity.status === 'scraping' ? (
                        <>
                          {activity.leadsFound}...
                          <Loader2 className="w-3 h-3 animate-spin text-secondary" />
                        </>
                      ) : (
                        activity.leadsFound
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      statusBadgeMap[activity.status] || statusBadgeMap.pending
                    }`}>
                      {activity.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {activity.lastRun}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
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
      <div className="px-6 py-4 border-t border-border flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Showing {activities.length} of {activities.length} tasks
        </span>
        <div className="flex space-x-2">
          <button className="p-1 rounded-md hover:bg-muted text-muted-foreground disabled:opacity-50">
            <span className="material-icons-outlined text-sm">chevron_left</span>
          </button>
          <button className="p-1 rounded-md hover:bg-muted text-muted-foreground">
            <span className="material-icons-outlined text-sm">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
}
