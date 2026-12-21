import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Card, Eyebrow } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { KIND_COLOR } from '@/constants/kinds';
import { exercisePath } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { WEEKLY_TARGET } from '@/services/calc/consistency';
import type { DerivedWorkout } from '@/services/derive/deriveTraining';
import { cn } from '@/utils/cn';
import { addDays, daysBetween, weekStart } from '@/utils/date';

/** 'YYYY-MM' shifted by a number of months. */
const shiftMonth = (month: string, by: number): string => {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

function Arrow({ label, disabled, onClick, d }: { label: string; disabled: boolean; onClick: () => void; d: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 cursor-pointer items-center justify-center rounded border border-border disabled:cursor-default disabled:text-quiet"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}

function Calendar({ month, workouts, today }: { month: string; workouts: DerivedWorkout[]; today: string }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const first = `${month}-01`;
  const days = daysBetween(first, `${shiftMonth(month, 1)}-01`);
  const lead = daysBetween(weekStart(first), first);
  const workoutOn = new Map(workouts.map((w) => [w.date, w]));
  return (
    <section className="flex flex-col gap-1.5">
      <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-quiet" aria-hidden="true">
        {t('workouts.weekdays')
          .split(' ')
          .map((d, i) => (
            <span key={i}>{d}</span>
          ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = addDays(first, i);
          const workout = workoutOn.get(date);
          const kind = workout?.kind;
          return (
            <div
              key={date}
              data-tip={f.weekday(date)}
              data-tip-value={workout ? workout.title : date <= today ? t('today.rest') : undefined}
              data-tip-note={
                workout
                  ? [t('workouts.minutes', { n: workout.minutes }), t('workouts.sets', { count: workout.sets }), workout.records ? t('workouts.records', { count: workout.records }) : null]
                      .filter(Boolean)
                      .join(' · ')
                  : undefined
              }
              data-tip-color={kind ? KIND_COLOR[kind] : undefined}
              data-tip-tone={workout?.records ? 'up' : undefined}
              className={cn(
                'flex h-10.5 flex-col justify-between rounded-[3px] border p-1',
                date === today ? 'border-chalk' : 'border-border',
                kind && 'bg-surface',
              )}
            >
              <span className={cn('font-mono text-[11px] leading-none', date > today ? 'text-full' : kind ? 'text-chalk' : 'text-quiet')}>{i + 1}</span>
              <span className="h-1 rounded-xs" style={{ background: kind ? KIND_COLOR[kind] : 'transparent' }} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Stat({ label, value, volt }: { label: string; value: number; volt?: boolean }) {
  return (
    <Card className="flex flex-col gap-0.5 p-3">
      <span className="text-[12.5px] text-muted">{label}</span>
      <span className={cn('font-display text-[32px] leading-none font-bold', volt && 'text-volt')}>{value}</span>
    </Card>
  );
}

function WorkoutCard({ workout }: { workout: DerivedWorkout }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const compact = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  return (
    <Card as="article" className="flex flex-col gap-2.5 p-3.5">
      <div className="flex items-baseline justify-between">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-xs" style={{ background: KIND_COLOR[workout.kind] }} />
          <span className="font-display text-[22px] leading-tight font-bold">{workout.title}</span>
        </div>
        <span className="font-mono text-[12px] text-muted">{f.weekday(workout.date)}</span>
      </div>
      <div className="flex flex-wrap gap-x-3.5 font-mono text-[12px] text-muted">
        <span>{t('workouts.minutes', { n: workout.minutes })}</span>
        <span>{t('workouts.sets', { count: workout.sets })}</span>
        <span>{f.tonnes(workout.volume)}</span>
        <span className={workout.records ? 'text-volt' : undefined}>{t('workouts.records', { count: workout.records })}</span>
      </div>
      <div className="flex flex-col">
        {workout.rows.map((r) => {
          // The best set: the one behind the 1RM, else the most reps, else the time spent.
          const working = r.sets.filter((s) => s.type !== 'warmup');
          const reps = Math.max(0, ...working.map((s) => s.reps ?? 0));
          const seconds = working.reduce((sum, s) => sum + (s.duration_seconds ?? 0), 0);
          const best = r.top ? `${compact(r.top.weight_kg)} × ${r.top.reps}` : reps ? `× ${reps}` : seconds ? t('workouts.minutes', { n: Math.round(seconds / 60) }) : '–';
          const flat = r.delta !== null && Math.abs(r.delta) < 0.05;
          return (
            <Link key={r.exercise} to={exercisePath(r.exercise)} className="grid grid-cols-[minmax(0,1fr)_74px_52px] items-baseline gap-2 border-t border-border py-[7px]">
              <span className="truncate text-[14px]" data-tip={r.exercise}>
                {r.exercise}
              </span>
              <span className="text-right font-mono text-[13px]">{best}</span>
              <span className={cn('text-right font-mono text-[12px]', r.delta === null || flat ? 'text-muted' : r.delta > 0 ? 'text-volt' : 'text-down')}>
                {r.delta === null ? (r.isNew ? t('workouts.new') : '') : f.signed(r.delta)}
              </span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

/** The diary: a month at a glance, then each session against the last time. */
export function WorkoutsScreen() {
  const { t } = useTranslation();
  const f = useFormatters();
  const wide = useWide();
  const { training, today } = useTraining();
  const [chosen, setChosen] = useState<string | null>(null);
  if (!training?.totals.workouts) return <ScreenState />;

  const current = today.slice(0, 7);
  const month = chosen ?? current;
  const earliest = training.workouts.at(-1)!.date.slice(0, 7);
  const inMonth = training.workouts.filter((w) => w.date.startsWith(month));

  const header = (
    <header className="flex items-end justify-between">
      <div className="flex flex-col gap-1.5">
        <Eyebrow>
          {f.month(`${month}-01`)}
          {month.slice(0, 4) === current.slice(0, 4) ? '' : ` ${month.slice(0, 4)}`}
        </Eyebrow>
        <h1 className="font-display text-[44px] leading-[0.95] font-bold">{t('workouts.title')}</h1>
      </div>
      <div className="flex gap-2">
        <Arrow label={t('workouts.previousMonth')} disabled={month <= earliest} onClick={() => setChosen(shiftMonth(month, -1))} d="M15 5l-7 7 7 7" />
        <Arrow label={t('workouts.nextMonth')} disabled={month >= current} onClick={() => setChosen(shiftMonth(month, 1))} d="M9 5l7 7-7 7" />
      </div>
    </header>
  );
  const calendar = <Calendar month={month} workouts={inMonth} today={today} />;
  const stats = (
    <section className="grid grid-cols-3 gap-2.5">
      <Stat label={t('workouts.count')} value={inMonth.length} />
      <Stat label={t('workouts.streak', { n: WEEKLY_TARGET })} value={training.today.weekStreak} volt />
      <Stat label={t('workouts.records')} value={training.recordsByMonth[month] ?? 0} />
    </section>
  );
  const cards = inMonth.length ? inMonth.map((w) => <WorkoutCard key={w.id} workout={w} />) : <p className="text-[14px] text-muted">{t('workouts.none')}</p>;

  if (!wide) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        {calendar}
        {stats}
        <section className="flex flex-col gap-3">{cards}</section>
      </div>
    );
  }
  return (
    <>
      {header}
      <div className="grid grid-cols-12 items-start gap-5 *:min-w-0">
        <div className="col-span-4 flex flex-col gap-5">
          <Card className="p-5">{calendar}</Card>
          {stats}
        </div>
        <section className="col-span-8 grid grid-cols-2 items-start gap-4 *:min-w-0">{cards}</section>
      </div>
    </>
  );
}
