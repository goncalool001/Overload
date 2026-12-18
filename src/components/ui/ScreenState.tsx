import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ROUTES } from '@/constants/routes';
import { useTraining } from '@/hooks/useTraining';

/** What a screen shows instead of its content: loading, failed, or nothing imported yet. */
export function ScreenState() {
  const { t } = useTranslation();
  const { isLoading, isError } = useTraining();
  if (isLoading) return <p className="font-mono text-[12px] text-muted">{t('status.loading')}</p>;
  if (isError) return <p className="font-mono text-[12px] text-down">{t('status.error')}</p>;
  return (
    <section className="flex flex-col gap-2">
      <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t('empty.title')}</h1>
      <p className="text-muted">{t('empty.body')}</p>
      <Link to={ROUTES.data} className="flex min-h-11 items-center text-[14.5px] font-semibold text-volt">
        {t('empty.cta')}
      </Link>
    </section>
  );
}
