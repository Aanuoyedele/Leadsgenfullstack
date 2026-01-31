import Sidebar from '@/components/Sidebar';
import MobileNav from '@/components/MobileNav';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#e8eef7] flex p-3">
      <Sidebar />
      <main className="flex-1 md:ml-20">
        <div className="bg-white rounded-[2rem] min-h-[calc(100vh-1.5rem)] shadow-xl shadow-purple-500/5 overflow-hidden">
          {children}
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
