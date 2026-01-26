'use client';

import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Mail, 
  Phone, 
  Globe, 
  Map,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Analytics & Insights</h1>
          <p className="text-muted-foreground">Track the performance and quality of your lead generation.</p>
        </div>
        
        <select className="bg-card border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
          <option>Last 7 Days</option>
          <option>Last 30 Days</option>
          <option>This Month</option>
          <option>All Time</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Leads', value: '12,450', change: '+12%', trend: 'up', icon: Users },
          { label: 'Emails Found', value: '8,203', change: '+5%', trend: 'up', icon: Mail },
          { label: 'Phones Found', value: '10,100', change: '+8%', trend: 'up', icon: Phone },
          { label: 'Websites', value: '11,500', change: '-2%', trend: 'down', icon: Globe },
        ].map((stat) => (
          <div key={stat.label} className="bg-card border border-border p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <stat.icon className="w-5 h-5" />
              </div>
              <span className={`flex items-center text-xs font-medium ${stat.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                {stat.change}
                {stat.trend === 'up' ? <ArrowUpRight className="w-3 h-3 ml-1" /> : <ArrowDownRight className="w-3 h-3 ml-1" />}
              </span>
            </div>
            <h3 className="text-2xl font-bold mb-1">{stat.value}</h3>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Lead Quality Chart (CSS Bar Chart) */}
        <div className="lg:col-span-2 bg-card border border-border p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-semibold text-lg">Lead Quality Distribution</h3>
            <BarChart3 className="w-5 h-5 text-muted-foreground" />
          </div>

          <div className="h-64 flex items-end justify-between gap-4 px-2">
            {[
              { label: 'High', value: 85, height: '85%' },
              { label: 'Good', value: 65, height: '65%' },
              { label: 'Average', value: 45, height: '45%' },
              { label: 'Low', value: 20, height: '20%' },
              { label: 'Bad', value: 10, height: '10%' },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-2 flex-1 group">
                <div className="w-full bg-muted/30 rounded-t-xl relative h-64 flex items-end overflow-hidden">
                  <div 
                    className="w-full bg-secondary opacity-80 group-hover:opacity-100 transition-all duration-500 rounded-t-xl relative"
                    style={{ height: bar.height }}
                  >
                     <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                        {bar.value}%
                     </div>
                  </div>
                </div>
                <span className="text-sm font-medium text-muted-foreground">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Categories */}
        <div className="bg-card border border-border p-6 rounded-2xl">
          <h3 className="font-semibold text-lg mb-6">Top Categories</h3>
          <div className="space-y-6">
            {[
              { name: 'Restaurants', count: '4,200', color: 'bg-orange-500' },
              { name: 'Technology', count: '3,150', color: 'bg-blue-500' },
              { name: 'Healthcare', count: '2,800', color: 'bg-green-500' },
              { name: 'Real Estate', count: '1,900', color: 'bg-purple-500' },
              { name: 'Consulting', count: '1,100', color: 'bg-gray-500' },
            ].map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium">{cat.name}</span>
                  <span className="text-muted-foreground">{cat.count}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${cat.color}`} style={{ width: `${(parseInt(cat.count.replace(',', '')) / 5000) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Map Coverage Placeholder */}
      <div className="bg-card border border-border p-6 rounded-2xl relative overflow-hidden">
         <div className="flex items-center justify-between mb-6 relative z-10">
           <div>
             <h3 className="font-semibold text-lg">Geographic Coverage</h3>
             <p className="text-sm text-muted-foreground">Global lead distribution</p>
           </div>
           <Map className="w-5 h-5 text-muted-foreground" />
         </div>
         
         <div className="aspect-[2/1] bg-muted/30 rounded-xl relative flex items-center justify-center border border-border/50">
            <div className="absolute inset-0 opacity-20" style={{ 
               backgroundImage: 'radial-gradient(circle at center, #3b82f6 1px, transparent 1px)', 
               backgroundSize: '20px 20px' 
            }} />
            <div className="text-center z-10">
               <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-50" />
               <p className="text-muted-foreground font-medium">Interactive Map Visualization</p>
               <p className="text-xs text-muted-foreground/70">Available in Pro plan</p>
            </div>
         </div>
      </div>
    </div>
  );
}
