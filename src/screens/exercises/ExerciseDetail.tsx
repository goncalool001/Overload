import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProgressChart } from '@/components/charts/ProgressChart';
import { metricSeries, type Metric } from '@/components/charts/progressGeometry';
import { ExerciseFigure, ExerciseThumb } from '@/components/media/ExerciseMedia';
import { Card, SectionTitle } from '@/components/ui/Card';
import { KIND_COLOR } from '@/constants/kinds';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useRunHeadline } from '@/screens/TodayScreen';
import type { ExerciseSession } from '@/services/calc/records';
import type { DerivedExercise } from '@/services/derive/deriveTraining';
import { cn } from '@/utils/cn';
import { equipmentOf } from '@/utils/exercise';

const METRICS: Metric[] = ['e1rm', 'weight', 'volume', 'reps'];
const PREVIEW = 8;

function Header({ exercise, wide, image }: { exercise: DerivedExercise; wide: boolean; image?: string }) {
  const { t } = useTranslation();
  const equipment = equipmentOf(exercise.name);
  const chip = 'rounded-[3px] border border-border px-2 py-[3px] text-[12.5px]';
  return (
    <header className="flex flex-col gap-2.5">
      {!wide && (
        <Link to={ROUTES.exercises} className="flex min-h-11 items-center gap-1.5 text-[15px] text-muted">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {t('exercises.back')}
        </Link>
      )}
      <div className="flex items-center gap-4">
        {wide && <ExerciseThumb src={image} className="size-18" />}
        <div className="flex min-w-0 flex-col gap-2.5">
          <h1 className="font-display text-[40px] leading-[0.95] font-bold">{exercise.name}</h1>
          <div className="flex flex-wrap gap-2">
            {exercise.muscles && <span className={chip}>{t(`muscle.${exercise.muscles.primary}`)}</span>}
            <span className="rounded-[3px] px-2 py-[3px] text-[12.5px] font-semibold text-bg" style={{ background: KIND_COLOR[exercise.kind] }}>
              {t(`kind.${exercise.kind}`)}
            </span>
            {equipment && <span className={chip}>{t(`equipment.${equipment}`)}</span>}
          </div>
        </div>
      </div>
    </header>
  );
}

function Progress({ exercise, headlined = true }: { exercise: DerivedExercise; headlined?: boolean }) {
  const { t } = useTranslation();
  const bodyWeight = useTraining().training?.bodyWeight ?? null;
  const f = useFormatters();
  const headline = useRunHeadline();
  // Top weight first: it is the number the owner follows most.
  const [metric, setMetric] = useState<Metric>('weight');
  // Bodyweight exercises have no 1RM and no load: their chart falls back to reps over the whole timeline.
  const sessions = exercise.run?.sessions ?? exercise.timeline;
  const wanted = exercise.run || metric !== 'e1rm' ? metric : 'reps';
  const shown = metricSeries(sessions, wanted).length ? wanted : 'reps';
  const series = metricSeries(sessions, shown);
  return (
    <>
      {headlined && exercise.run && (
        <section className="flex flex-col gap-1.5">
          <h2 className="font-display text-[32px] leading-none font-bold">
            {exercise.addedLoadOnly ? t('exercises.load') : '1RM'}{' '}
            <span className="text-volt">{exercise.addedLoadOnly ? `${f.signed(exercise.run.best - exercise.run.from)} kg` : headline(exercise.run).change}</span>{' '}
            {headline(exercise.run).since}
          </h2>
          <p className="font-mono text-[13px] text-muted">
            {f.number(exercise.run.from)} → {f.kg(exercise.run.best)} · {t('exercises.records', { count: exercise.run.records })}
            {bodyWeight && !exercise.addedLoadOnly ? ` · ${t('exercises.relative', { n: f.number(exercise.run.best / bodyWeight, 2) })}` : ''}
          </p>
        </section>
      )}
      <div role="tablist" aria-label={t('chart.metric')} className="grid grid-cols-4 overflow-hidden rounded border border-border">
        {METRICS.map((m, i) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={shown === m}
            disabled={m === 'e1rm' && !exercise.run}
            onClick={() => setMetric(m)}
            className={cn(
              'h-10 cursor-pointer text-[13.5px] disabled:cursor-default disabled:text-quiet',
              i > 0 && 'border-l border-border',
              shown === m && 'bg-chalk font-semibold text-bg',
            )}
          >
            {t(`chart.${m}`)}
          </button>
        ))}
      </div>
      <ProgressChart series={series} digits={shown === 'e1rm' || shown === 'weight' ? 1 : 0} unit={shown === 'reps' ? t('tip.reps') : 'kg'} />
    </>
  );
}

/** The web's strip of numbers: where the exercise stands, and the next load to try. */
function Stats({ exercise }: { exercise: DerivedExercise }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const headline = useRunHeadline();
  const bodyWeight = useTraining().training?.bodyWeight ?? null;
  const { run, next } = exercise;
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  const topWeight = Math.max(0, ...metricSeries(run?.sessions ?? exercise.timeline, 'weight').map((p) => p.value));
  // One row: the boxes share the width, the next load gets a little more for its sets.
  const box = 'flex min-w-0 flex-1 flex-col gap-1 rounded border border-border bg-surface p-3.5';
  const label = 'truncate text-[13px] text-muted';
  const value = 'font-display text-[28px] leading-none font-bold whitespace-nowrap';
  const note = 'font-mono text-[11.5px] text-muted';
  return (
    <section className="flex gap-2.5">
      {run && (
        <div className={box}>
          <span className={label}>{exercise.addedLoadOnly ? t('exercises.load') : t('chart.e1rm')}</span>
          <span className={value}>{f.kg(run.best)}</span>
          <span className="font-mono text-[11.5px] text-volt">
            {exercise.addedLoadOnly ? `${f.signed(run.best - run.from)} kg` : headline(run).change} {headline(run).since}
          </span>
        </div>
      )}
      {topWeight > 0 && (
        <div className={box}>
          <span className={label}>{t('chart.weight')}</span>
          <span className={value}>{plain(topWeight)} kg</span>
        </div>
      )}
      {run && (
        <div className={box}>
          <span className={label}>{t('today.records')}</span>
          <span className={cn(value, run.records > 0 && 'text-volt')}>{run.records}</span>
          <span className={note}>{headline(run).since}</span>
        </div>
      )}
      {run && bodyWeight && !exercise.addedLoadOnly && (
        <div className={box}>
          <span className={label}>{t('exercises.relativeLabel')}</span>
          <span className={value}>{f.number(run.best / bodyWeight, 2)}×</span>
          <span className={note}>{f.kg(bodyWeight)}</span>
        </div>
      )}
      {next && (
        <div className="flex min-w-0 flex-[1.5] flex-col gap-1 rounded border border-volt p-3.5">
          <span className="text-[13px] text-volt">{t('exercises.next')}</span>
          <span className={value}>
            {plain(next.weight_kg)} × {next.reps.join(' · ')}
          </span>
          <span className={note}>kg × reps</span>
        </div>
      )}
    </section>
  );
}

function NextLoad({ exercise }: { exercise: DerivedExercise }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const next = exercise.next;
  if (!next) return null;
  const weight = f.kg(next.weight_kg, Number.isInteger(next.weight_kg) ? 0 : 1);
  return (
    <section className="flex flex-col gap-2 rounded border border-volt p-4">
      <p className="font-mono text-[11.5px] tracking-[0.08em] text-volt uppercase">{t('exercises.next')}</p>
      <p className="font-display text-[34px] leading-none font-bold">
        {weight} × {next.reps.join(' · ')}
      </p>
    </section>
  );
}

function RepRecords({ exercise }: { exercise: DerivedExercise }) {
  const { t } = useTranslation();
  const f = useFormatters();
  if (!exercise.repRecords.length) return null;
  const last = exercise.timeline.at(-1)!.date;
  const cell = 'border-b border-border py-2.5';
  const head = 'border-b border-border py-1.5 font-medium';
  return (
    <section className="flex flex-col gap-2">
      <SectionTitle>{t('exercises.repRecords')}</SectionTitle>
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className="text-left text-[12px] text-muted">
            <th className={head}>{t('exercises.reps')}</th>
            <th className={cn(head, 'text-right')}>{t('exercises.bestWeight')}</th>
            <th className={cn(head, 'text-right')}>{t('exercises.since')}</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {exercise.repRecords.map((r) => (
            <tr key={r.reps}>
              <td className={cell}>{r.reps}</td>
              {/* Volt when it was set in the latest session. */}
              <td
                className={cn(cell, 'text-right', r.date === last && 'text-volt')}
                data-tip={r.date === last ? t('exercises.newInLast') : undefined}
                data-tip-tone={r.date === last ? 'up' : undefined}
              >
                {f.kg(r.weight_kg, Number.isInteger(r.weight_kg) ? 0 : 1)}
              </td>
              <td className={cn(cell, 'text-right text-muted')}>{f.day(r.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Sessions({ exercise }: { exercise: DerivedExercise }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const [all, setAll] = useState(false);
  const sessions = [...exercise.timeline].reverse();
  const first = exercise.timeline[0];
  const compact = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  const setsOf = (s: ExerciseSession) =>
    s.sets
      .filter((set) => set.type !== 'warmup')
      .map((set) =>
        set.reps ? `${set.weight_kg ? compact(set.weight_kg) : ''}×${set.reps}` : set.duration_seconds ? `${Math.round(set.duration_seconds / 60)} min` : '–',
      )
      .join(' · ');
  const rpeOf = (s: ExerciseSession) => {
    const values = s.sets.filter((set) => set.type !== 'warmup' && set.rpe !== null).map((set) => compact(set.rpe!));
    return values.length ? `RPE ${values.join(' · ')}` : '';
  };
  return (
    <section className="flex flex-col gap-1">
      <SectionTitle className="mb-1.5">{t('exercises.sessions')}</SectionTitle>
      {(all ? sessions : sessions.slice(0, PREVIEW)).map((s) => {
        const color = !s.delta || Math.abs(s.delta) < 0.05 ? 'text-muted' : s.delta > 0 ? 'text-volt' : 'text-down';
        return (
          <div key={s.workoutId} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 border-b border-border py-2.5 font-mono">
            <span className="text-[13px] text-muted">{f.day(s.date)}</span>
            <span className="text-[14px]">{setsOf(s)}</span>
            <span className={cn('text-right text-[14px]', color)}>{s.top ? f.number(s.top.e1rm) : ''}</span>
            <span />
            <span className="text-[11.5px] text-muted">{rpeOf(s)}</span>
            <span className={cn('text-right text-[11.5px]', color)}>{s.delta === null ? (s === first ? t('exercises.new') : '') : f.signed(s.delta)}</span>
          </div>
        );
      })}
      {!all && sessions.length > PREVIEW && (
        <button type="button" onClick={() => setAll(true)} className="flex min-h-11 cursor-pointer items-center text-[14.5px] font-semibold text-volt">
          {t('exercises.showAll', { n: sessions.length })}
        </button>
      )}
    </section>
  );
}

/** Everything about one exercise: how it evolved and what to try next. */
export function ExerciseDetail({ exercise, wide, image }: { exercise: DerivedExercise; wide: boolean; image?: string }) {
  if (!wide) {
    return (
      <>
        <Header exercise={exercise} wide={false} />
        <ExerciseFigure src={image} name={exercise.name} />
        <Progress exercise={exercise} />
        <NextLoad exercise={exercise} />
        <RepRecords exercise={exercise} />
        <Sessions exercise={exercise} />
      </>
    );
  }
  // The web leads with the chart: a compact header, a strip of numbers, the chart full width, then the detail.
  return (
    <>
      <Header exercise={exercise} wide image={image} />
      <Stats exercise={exercise} />
      <Progress exercise={exercise} headlined={false} />
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-5">
        <Card className="flex min-w-0 flex-col gap-4 p-5">
          <Sessions exercise={exercise} />
        </Card>
        {exercise.repRecords.length > 0 && (
          <Card className="flex min-w-0 flex-col gap-4 p-5">
            <RepRecords exercise={exercise} />
          </Card>
        )}
      </div>
    </>
  );
}
