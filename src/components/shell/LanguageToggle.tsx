import { useTranslation } from 'react-i18next';
import { useUiStore, type Language } from '@/store/uiStore';
import { cn } from '@/utils/cn';

const LANGUAGES: { code: Language; label: string; name: string }[] = [
  { code: 'pt-PT', label: 'PT', name: 'Português' },
  { code: 'en-GB', label: 'EN', name: 'English' },
];

/** PT | EN. Each language names itself, so it can be found from either side. */
export function LanguageToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  return (
    <div role="group" aria-label={t('data.language')} className={cn('grid grid-cols-2 overflow-hidden rounded border border-border', className)}>
      {LANGUAGES.map(({ code, label, name }, i) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={name}
          aria-pressed={language === code}
          onClick={() => setLanguage(code)}
          className={cn('h-9 min-w-11 cursor-pointer px-3 font-mono text-[12px]', i > 0 && 'border-l border-border', language === code ? 'bg-chalk font-medium text-bg' : 'text-muted hover:text-chalk')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
