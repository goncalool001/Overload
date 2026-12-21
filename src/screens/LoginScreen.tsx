import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/shell/icons';
import { LanguageToggle } from '@/components/shell/LanguageToggle';
import { auth } from '@/firebase';

/** The one way in: the Google account that owns the Hevy key. */
export function LoginScreen() {
  const { t } = useTranslation();
  const [error, setError] = useState(false);
  const signIn = () => {
    setError(false);
    signInWithPopup(auth!, new GoogleAuthProvider()).catch((e: { code?: string }) => {
      // Closing the popup is a choice, not an error.
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') setError(true);
    });
  };
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-7 px-6 text-center">
      <div className="flex items-center gap-3">
        <Logo size={48} />
        <h1 className="font-display text-[64px] leading-[0.85] font-bold">OVERLOAD</h1>
      </div>
      <p className="text-[18px] text-muted">Your strength, set by set.</p>
      <button type="button" onClick={signIn} className="h-11 cursor-pointer rounded bg-volt px-5 text-[15px] font-semibold text-bg hover:bg-[#DAFF5C]">
        {t('login.google')}
      </button>
      <LanguageToggle />
      {error && (
        <p role="alert" className="font-mono text-[12px] text-down">
          {t('login.failed')}
        </p>
      )}
    </main>
  );
}
