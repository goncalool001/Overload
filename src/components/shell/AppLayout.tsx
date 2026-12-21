import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { BottomNav } from '@/components/shell/BottomNav';
import { Sidebar } from '@/components/shell/Sidebar';
import { Tooltips } from '@/components/ui/Tooltips';
import { useTranslation } from 'react-i18next';
import { db, isFirebaseConfigured } from '@/firebase';
import { useAuthUser } from '@/hooks/useAuthUser';
import { useWide } from '@/hooks/useWide';
import { LoginScreen } from '@/screens/LoginScreen';
import { connectUserData } from '@/services/firestore/userData';

/** Credits for what the app borrows, once, at the foot of every screen. */
function Credits() {
  const { t } = useTranslation();
  return <footer className="mt-auto pt-6 font-mono text-[10.5px] text-quiet">{t('credits')}</footer>;
}

/** Sidebar on the web layout, bottom bar on the mobile one; with Firebase, only once signed in. */
export function AppLayout() {
  const wide = useWide();
  const user = useAuthUser();
  const uid = user?.uid;
  useEffect(() => (uid && db ? connectUserData(db, uid) : undefined), [uid]);

  // Still checking the stored session: show nothing rather than flash the login.
  if (user === undefined) return null;
  if (isFirebaseConfigured && !user) return <LoginScreen />;

  return wide ? (
    <div className="flex min-h-screen">
      <Tooltips />
      <Sidebar />
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 px-10 pt-8 pb-12">
        <Outlet />
        <Credits />
      </main>
    </div>
  ) : (
    <>
      <Tooltips />
      <main className="mx-auto flex min-h-screen max-w-160 flex-col gap-5.5 px-4 pt-5 pb-24">
        <Outlet />
        <Credits />
      </main>
      <BottomNav />
    </>
  );
}
