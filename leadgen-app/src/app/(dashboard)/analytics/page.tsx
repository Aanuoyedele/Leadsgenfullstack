'use client';

import { 
  BarChart3, 
  Users, 
  Mail, 
  Phone, 
  Globe, 
  Map,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown
} from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#94a3b8] font-medium">Insights</p>
          <h1 className="text-2xl font-bold text-[#1e1b4b]">Analytics & Reports</h1>
        </div>
        
        <button className="bg-white border border-[#e8eef7] rounded-xl px-4 py-2.5 text-sm font-medium text-[#64748b] hover:border-[#6366f1]/30 transition-all flex items-center gap-2">
          Last 7 Days
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Leads', value: '12,450', change: '+12%', trend: 'up', icon: Users, color: 'bg-[#ede9fe] text-[#6366f1]' },
          { label: 'Emails Found', value: '8,203', change: '+5%', trend: 'up', icon: Mail, color: 'bg-[#fce7f3] text-[#ec4899]' },
          { label: 'Phones Found', value: '10,100', change: '+8%', trend: 'up', icon: Phone, color: 'bg-[#dcfce7] text-[#22c55e]' },
          { label: 'Websites', value: '11,500', change: '-2%', trend: 'down', icon: Globe, color: 'bg-[#fef3c7] text-[#f59e0b]' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[#e8eef7] p-6 rounded-2xl hover:shadow-lg hover:shadow-purple-500/5 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className={`flex items-center text-xs font-semibold px-2 py-1 rounded-full ${
                stat.trend === 'up' 
                  ? 'text-[#22c55e] bg-[#dcfce7]' 
                  : 'text-[#ef4444] bg-[#fee2e2]'
              }`}>
                {stat.change}
                {stat.trend === 'up' ? <ArrowUpRight className="w-3 h-3 ml-0.5" /> : <ArrowDownRight className="w-3 h-3 ml-0.5" />}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-[#1e1b4b] mb-1">{stat.value}</h3>
            <p className="text-sm text-[#64748b]">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Lead Quality Chart (CSS Bar Chart) */}
        <div className="lg:col-span-2 bg-white border border-[#e8eef7] p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-semibold text-lg text-[#1e1b4b]">Lead Quality Distribution</h3>
            <BarChart3 className="w-5 h-5 text-[#94a3b8]" />
          </div>

          <div className="h-64 flex items-end justify-between gap-4 px-2">
            {[
              { label: 'High', value: 85, color: 'from-[#6366f1] to-[#8b5cf6]' },
              { label: 'Good', value: 65, color: 'from-[#ec4899] to-[#f472b6]' },
              { label: 'Average', value: 45, color: 'from-[#f59e0b] to-[#fbbf24]' },
              { label: 'Low', value: 20, color: 'from-[#94a3b8] to-[#cbd5e1]' },
              { label: 'Bad', value: 10, color: 'from-[#ef4444] to-[#f87171]' },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-2 flex-1 group">
                <div className="w-full bg-[#f8fafc] rounded-t-xl relative h-64 flex items-end overflow-hidden">
                  <div 
                    className={`w-full bg-gradient-to-t ${bar.color} opacity-80 group-hover:opacity-100 transition-all duration-500 rounded-t-xl relative`}
                    style={{ height: `${bar.value}%` }}
                  >
                     <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#1e1b4b] text-white text-xs py-1 px-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                        {bar.value}%
                     </div>
                  </div>
                </div>
                <span className="text-sm font-medium text-[#64748b]">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Categories */}
        <div className="bg-white border border-[#e8eef7] p-6 rounded-2xl">
          <h3 className="font-semibold text-lg text-[#1e1b4b] mb-6">Top Categories</h3>
          <div className="space-y-6">
            {[
              { name: 'Restaurants', count: '4,200', color: 'bg-gradient-to-r from-[#6366f1] to-[#8b5cf6]', width: 84 },
              { name: 'Technology', count: '3,150', color: 'bg-gradient-to-r from-[#ec4899] to-[#f472b6]', width: 63 },
              { name: 'Healthcare', count: '2,800', color: 'bg-gradient-to-r from-[#22c55e] to-[#4ade80]', width: 56 },
              { name: 'Real Estate', count: '1,900', color: 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24]', width: 38 },
              { name: 'Consulting', count: '1,100', color: 'bg-gradient-to-r from-[#64748b] to-[#94a3b8]', width: 22 },
            ].map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-[#1e1b4b]">{cat.name}</span>
                  <span className="text-[#64748b]">{cat.count}</span>
                </div>
                <div className="h-2 bg-[#f1f5f9] rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${cat.color}`} style={{ width: `${cat.width}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Map Coverage Placeholder */}
      <div className="bg-white border border-[#e8eef7] p-6 rounded-2xl relative overflow-hidden">
         <div className="flex items-center justify-between mb-6 relative z-10">
           <div>
             <h3 className="font-semibold text-lg text-[#1e1b4b]">Geographic Coverage</h3>
             <p className="text-sm text-[#64748b]">Global lead distribution</p>
           </div>
           <Map className="w-5 h-5 text-[#94a3b8]" />
         </div>
         
         <div className="aspect-[2/1] bg-gradient-to-br from-[#f8fafc] to-[#ede9fe] rounded-xl relative flex items-center justify-center border border-[#e8eef7]">
            <div className="absolute inset-0 opacity-30" style={{ 
               backgroundImage: 'radial-gradient(circle at center, #6366f1 1px, transparent 1px)', 
               backgroundSize: '20px 20px' 
            }} />
            <div className="text-center z-10">
               <div className="w-16 h-16 mx-auto bg-[#ede9fe] rounded-full flex items-center justify-center mb-3">
                 <Globe className="w-8 h-8 text-[#6366f1]" />
               </div>
               <p className="text-[#1e1b4b] font-medium">Interactive Map Visualization</p>
               <p className="text-xs text-[#94a3b8] mt-1">Available in Pro plan</p>
            </div>
         </div>
      </div>
    </div>
  );
}
