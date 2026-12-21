import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { useFormatters } from '@/hooks/useFormatters';
import type { DerivedToday } from '@/services/derive/deriveTraining';
import { cn } from '@/utils/cn';

function Kpi({ label, value, note, valueClass, noteClass }: { label: string; value: string; note: string; valueClass?: string; noteClass?: string }) {
  return (
    <Card className="flex flex-col gap-1 p-3.5">
      <span className="text-[13px] text-muted">{label}</span>
      <span className={cn('font-display text-[40px] leading-none font-bold', valueClass)}>{value}</span>
      <span className={cn('font-mono text-[11.5px]', noteClass ?? 'text-muted')}>{note}</span>
    </Card>
  );
}

/** This week and this month in four numbers. */
export function KpiGrid({ today, wide }: { today: DerivedToday; wide: boolean }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const { week, month } = today;
  // No change to show until this week has a workout: an empty Monday is not a 100% drop.
  const volumeChange = week.workouts && week.previousVolume ? week.volume / week.previousVolume - 1 : null;
  return (
    <section className={cn('grid gap-2.5', wide ? 'grid-cols-4' : 'grid-cols-2')}>
      <Kpi label={t('today.workouts')} value={String(week.workouts)} note={t('today.previous', { n: week.previousWorkouts })} />
      <Kpi
        label={t('today.records')}
        value={String(month.records)}
        valueClass="text-volt"
        note={t('today.monthCount', { month: previousMonthLabel(month.key, f.monthShort), n: month.previousRecords })}
      />
      <Kpi
        label={t('today.volume')}
        value={f.tonnes(week.volume)}
        note={volumeChange === null ? '–' : f.percent(volumeChange)}
        noteClass={volumeChange === null ? undefined : volumeChange < 0 ? 'text-down' : 'text-volt'}
      />
      <Kpi label={t('today.stalled')} value={String(today.stalled)} note={t('today.of', { n: today.inPlay })} />
    </section>
  );
}

/** 'YYYY-MM' → short name of the month before it. */
function previousMonthLabel(month: string, monthShort: (day: string) => string): string {
  const [year, m] = month.split('-').map(Number) as [number, number];
  const previous = m === 1 ? `${year - 1}-12` : `${year}-${String(m - 1).padStart(2, '0')}`;
  return monthShort(`${previous}-01`);
}
