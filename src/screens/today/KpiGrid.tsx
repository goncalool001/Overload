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

/** This month so far in four numbers, each against last month up to the same day. */
export function KpiGrid({ today, wide }: { today: DerivedToday; wide: boolean }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const { month } = today;
  // No change to show until this month has a workout: an empty first day is not a 100% drop.
  const volumeChange = month.workouts && month.previousVolume ? month.volume / month.previousVolume - 1 : null;
  const until = (n: number) => t('today.until', { day: f.day(month.previousUntil), n });
  return (
    <section className={cn('grid gap-2.5', wide ? 'grid-cols-4' : 'grid-cols-2')}>
      <Kpi label={t('today.workouts')} value={String(month.workouts)} note={until(month.previousWorkouts)} />
      <Kpi
        label={t('today.records')}
        value={String(month.records)}
        valueClass="text-volt"
        note={until(month.previousRecords)}
      />
      <Kpi
        label={t('today.volume')}
        value={f.tonnes(month.volume)}
        note={volumeChange === null ? '–' : f.percent(volumeChange)}
        noteClass={volumeChange === null ? undefined : volumeChange < 0 ? 'text-down' : 'text-volt'}
      />
      <Kpi label={t('today.stalled')} value={String(today.stalled)} note={t('today.of', { n: today.inPlay })} />
    </section>
  );
}

