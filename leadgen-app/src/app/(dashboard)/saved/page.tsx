'use client';

import { useState } from 'react';
import { FolderHeart, MoreVertical, Calendar, User, ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Mock data
const savedLists = [
  {
    id: '1',
    name: 'Austin Coffee Shops',
    leads: 124,
    date: '2024-03-10',
    location: 'Austin, TX',
    category: 'Cafe',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: '2',
    name: 'NYC Tech Startups',
    leads: 450,
    date: '2024-03-08',
    location: 'New York, NY',
    category: 'Technology',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=400',
  },
  {
    id: '3',
    name: 'Miami Real Estate',
    leads: 89,
    date: '2024-03-05',
    location: 'Miami, FL',
    category: 'Real Estate',
    image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&q=80&w=400',
  },
];

export default function SavedPage() {
  const [filter, setFilter] = useState('all');

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Saved Lists</h1>
          <p className="text-muted-foreground">Manage your curated collections of business leads.</p>
        </div>
        
        <button className="px-6 py-2.5 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition shadow-lg shadow-orange-500/20 flex items-center gap-2">
          <FolderHeart className="w-5 h-5" />
          Create New List
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {savedLists.map((list) => (
          <div key={list.id} className="group bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300">
            {/* Header Image */}
            <div className="h-40 bg-muted relative overflow-hidden">
               <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110" style={{ backgroundImage: `url(${list.image})` }} />
               <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
               <div className="absolute top-4 right-4">
                 <button className="p-2 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 text-white transition">
                   <MoreVertical className="w-4 h-4" />
                 </button>
               </div>
               <div className="absolute bottom-4 left-4 text-white">
                 <div className="flex items-center gap-2 text-xs font-medium bg-secondary/80 backdrop-blur px-2 py-1 rounded-full mb-2 w-fit">
                    <Calendar className="w-3 h-3" />
                    {list.date}
                 </div>
                 <h3 className="font-bold text-xl">{list.name}</h3>
               </div>
            </div>

            {/* Content */}
            <div className="p-5">
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                 <div className="flex items-center gap-1.5">
                   <User className="w-4 h-4" />
                   {list.leads} Leads
                 </div>
                 <div className="w-px h-4 bg-border" />
                 <div>{list.location}</div>
              </div>

              <div className="flex items-center justify-between mt-6">
                <span className="text-xs font-medium px-2.5 py-1 bg-muted rounded-md text-foreground/70 border border-border/50">
                  {list.category}
                </span>
                
                <Link 
                  href={`/explore?list=${list.id}`}
                  className="flex items-center gap-1 text-sm font-semibold text-primary group-hover:translate-x-1 transition-transform"
                >
                  View Leads
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        ))}
        
        {/* Empty State / Add New Placeholder */}
        <button className="border-2 border-dashed border-border rounded-2xl p-8 flex flex-col items-center justify-center text-muted-foreground hover:border-primary/50 hover:bg-primary/5 transition-all group">
           <div className="w-16 h-16 rounded-full bg-muted group-hover:bg-orange-100 flex items-center justify-center mb-4 transition-colors">
              <FolderHeart className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
           </div>
           <h3 className="font-semibold text-lg text-foreground mb-1">Create New List</h3>
           <p className="text-sm">Start a fresh collection</p>
        </button>
      </div>
    </div>
  );
}
