import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import type { Insight } from '@/services/calc/insights';

/** The one sentence worth reading today, and where to act on it. */
export function InsightCard({ insight }: { insight: Insight | null }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const text = !insight
    ? t('insight.allGood')
    : insight.type === 'kindStalled'
      ? t('insight.kindStalled', { kind: t(`kind.${insight.kind}`), month: f.month(insight.since) })
      : t('insight.stalled', { count: insight.count });
  return (
    <Card className="flex flex-col gap-2 p-4">
      <p className="font-display text-[24px] leading-[1.05] font-bold">{text}</p>
      {insight && (
        <Link to={`${ROUTES.exercises}?estado=parados`} className="flex min-h-11 items-center text-[14.5px] font-semibold text-volt hover:text-[#DAFF5C]">
          {t('today.seeStalled')}
        </Link>
      )}
    </Card>
  );
}
