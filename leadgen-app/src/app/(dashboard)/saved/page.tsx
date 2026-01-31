'use client';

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
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-sm text-[#94a3b8] font-medium">Collections</p>
          <h1 className="text-2xl font-bold text-[#1e1b4b]">Saved Lists</h1>
        </div>
        
        <button className="px-6 py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2">
          <FolderHeart className="w-5 h-5" />
          Create New List
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {savedLists.map((list) => (
          <div key={list.id} className="group bg-white border border-[#e8eef7] rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300">
            {/* Header Image */}
            <div className="h-40 bg-[#f8fafc] relative overflow-hidden">
               <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110" style={{ backgroundImage: `url(${list.image})` }} />
               <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent group-hover:from-black/50 transition-colors" />
               <div className="absolute top-4 right-4">
                 <button className="p-2 bg-white/10 backdrop-blur rounded-lg hover:bg-white/20 text-white transition">
                   <MoreVertical className="w-4 h-4" />
                 </button>
               </div>
               <div className="absolute bottom-4 left-4 text-white">
                 <div className="flex items-center gap-2 text-xs font-medium bg-[#6366f1]/80 backdrop-blur px-2.5 py-1 rounded-full mb-2 w-fit">
                    <Calendar className="w-3 h-3" />
                    {list.date}
                 </div>
                 <h3 className="font-bold text-xl">{list.name}</h3>
               </div>
            </div>

            {/* Content */}
            <div className="p-5">
              <div className="flex items-center gap-4 text-sm text-[#64748b] mb-4">
                 <div className="flex items-center gap-1.5">
                   <User className="w-4 h-4" />
                   {list.leads} Leads
                 </div>
                 <div className="w-px h-4 bg-[#e8eef7]" />
                 <div>{list.location}</div>
              </div>

              <div className="flex items-center justify-between mt-6">
                <span className="text-xs font-medium px-2.5 py-1 bg-[#ede9fe] rounded-lg text-[#6366f1]">
                  {list.category}
                </span>
                
                <Link 
                  href={`/explore?list=${list.id}`}
                  className="flex items-center gap-1 text-sm font-semibold text-[#6366f1] group-hover:translate-x-1 transition-transform"
                >
                  View Leads
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        ))}
        
        {/* Empty State / Add New Placeholder */}
        <button className="border-2 border-dashed border-[#e8eef7] rounded-2xl p-8 flex flex-col items-center justify-center text-[#94a3b8] hover:border-[#6366f1]/50 hover:bg-[#ede9fe]/20 transition-all group min-h-[280px]">
           <div className="w-16 h-16 rounded-full bg-[#f1f5f9] group-hover:bg-[#ede9fe] flex items-center justify-center mb-4 transition-colors">
              <FolderHeart className="w-8 h-8 text-[#94a3b8] group-hover:text-[#6366f1] transition-colors" />
           </div>
           <h3 className="font-semibold text-lg text-[#1e1b4b] mb-1">Create New List</h3>
           <p className="text-sm">Start a fresh collection</p>
        </button>
      </div>
    </div>
  );
}
