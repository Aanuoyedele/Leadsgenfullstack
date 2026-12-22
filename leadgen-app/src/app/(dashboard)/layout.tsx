import Sidebar from '@/components/Sidebar';
import MobileNav from '@/components/MobileNav';
import MobileHeader from '@/components/MobileHeader';
import Topbar from '@/components/dashboard/Topbar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f1f3ef] font-[family-name:var(--font-outfit)]">
      <Sidebar />
      <MobileHeader />
      {/* min-w-0 stops wide children (charts, tables) from stretching the column past the screen. */}
      <main className="min-w-0 lg:ml-[264px] lg:p-3 lg:pl-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-3">
        <Topbar />
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
