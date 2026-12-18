import { Outlet } from 'react-router';
import { BottomNav } from '@/components/shell/BottomNav';
import { Sidebar } from '@/components/shell/Sidebar';
import { useWide } from '@/hooks/useWide';

/** Sidebar on the web layout, bottom bar on the mobile one. */
export function AppLayout() {
  return useWide() ? (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 px-10 pt-8 pb-12">
        <Outlet />
      </main>
    </div>
  ) : (
    <>
      <main className="mx-auto flex min-h-screen max-w-160 flex-col gap-5.5 px-4 pt-5 pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </>
  );
}
