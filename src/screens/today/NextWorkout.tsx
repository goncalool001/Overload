import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SectionTitle } from '@/components/ui/Card';
import { KIND_COLOR } from '@/constants/kinds';
import { exercisePath } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import type { DerivedExercise, DerivedToday } from '@/services/derive/deriveTraining';
import { cn } from '@/utils/cn';

/** The routine that usually comes next, exercise by exercise, with the load to try. */
export function NextWorkout({ next, exercises }: { next: NonNullable<DerivedToday['next']>; exercises: DerivedExercise[] }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const byName = new Map(exercises.map((e) => [e.name, e]));
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  return (
    <section className="flex flex-col gap-1">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2">
          <SectionTitle>{t('today.next')}</SectionTitle>
          <span className="rounded-[3px] px-2 py-[3px] text-[12.5px] font-semibold text-bg" style={{ background: KIND_COLOR[next.kind] }}>
            {t(`kind.${next.kind}`)}
          </span>
        </div>
        <span className="font-mono text-[12px] text-muted">{t('today.nextAsOn', { day: f.day(next.date) })}</span>
      </div>
      {next.exercises.map((name) => {
        const e = byName.get(name);
        // Bodyweight and cardio have no load to suggest: show the most reps of last time.
        const reps = Math.max(0, ...(e?.timeline.at(-1)?.sets.filter((s) => s.type !== 'warmup').map((s) => s.reps ?? 0) ?? []));
        const target = e?.next ? `${plain(e.next.weight_kg)} kg × ${e.next.reps.join(' · ')}` : reps ? `× ${reps}` : '–';
        return (
          <Link key={name} to={exercisePath(name)} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border py-2.5">
            <span className="truncate text-[15px] font-medium" data-tip={name}>
              {name}
            </span>
            <span className={cn('text-right font-mono text-[14px]', e?.next?.up && 'text-volt')} data-tip={e?.next?.up ? t('today.nextUp') : undefined}>
              {target}
            </span>
          </Link>
        );
      })}
    </section>
  );
}
