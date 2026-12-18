import { useTranslation } from 'react-i18next';
import { useUiStore, type Scope } from '@/store/uiStore';

const SCOPES: Scope[] = ['12w', 'goal', 'all'];

/** The scope pill: which stretch of history lists and charts look at. */
export function ScopeSelect() {
  const { t } = useTranslation();
  const scope = useUiStore((s) => s.scope);
  const setScope = useUiStore((s) => s.setScope);
  return (
    <label className="relative flex h-9 items-center rounded border border-border bg-surface font-mono text-[12px]">
      <span className="sr-only">{t('scope.label')}</span>
      <select
        value={scope}
        onChange={(e) => setScope(e.target.value as Scope)}
        className="h-full cursor-pointer appearance-none bg-transparent pr-7 pl-3 text-chalk outline-offset-2"
      >
        {SCOPES.map((s) => (
          <option key={s} value={s} className="bg-surface">
            {t(`scope.${s}`)}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3" aria-hidden="true">
        ▾
      </span>
    </label>
  );
}
