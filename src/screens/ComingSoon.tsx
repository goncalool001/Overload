import { useTranslation } from 'react-i18next';

/** Placeholder for a screen that is not built yet. */
export function ComingSoon({ label }: { label: string }) {
  const { t } = useTranslation();
  return <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t(label)}</h1>;
}
