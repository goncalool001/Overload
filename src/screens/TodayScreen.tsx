import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Anatomy } from '@/components/charts/Anatomy';
import { ProgressChart } from '@/components/charts/ProgressChart';
import { e1rmSeries } from '@/components/charts/progressGeometry';
import { IconData, Logo } from '@/components/shell/icons';
import { Eyebrow, Panel, SectionTitle } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { exercisePath, ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import type { DerivedExercise } from '@/services/derive/deriveTraining';
import { DayStrip } from '@/screens/today/DayStrip';
import { InsightCard } from '@/screens/today/InsightCard';
import { KpiGrid } from '@/screens/today/KpiGrid';
import { NextWorkout } from '@/screens/today/NextWorkout';
import { RecordsList } from '@/screens/today/RecordsList';

/** The run in words: "×2" once the 1RM has doubled, "+33%" before that, and "desde março". */
export function useRunHeadline() {
  const { t } = useTranslation();
  const f = useFormatters();
  return (run: NonNullable<DerivedExercise['run']>) => {
    const ratio = run.best / run.from;
    return {
      change: ratio >= 2 ? `×${f.number(ratio, ratio % 1 < 0.05 ? 0 : 1)}` : f.percent(ratio - 1),
      since: t('chart.since', { month: f.month(run.since) }),
    };
  };
}

export function TodayScreen() {
  const { t } = useTranslation();
  const f = useFormatters();
  const wide = useWide();
  const runHeadline = useRunHeadline();
  const { training, today } = useTraining();
  if (!training?.totals.workouts) return <ScreenState />;

  const { month } = training.today;
  const headline = (
    <section className="flex flex-col gap-1.5">
      <Eyebrow>{f.month(today)}</Eyebrow>
      <h1 className="font-display text-[44px] leading-[0.95] font-bold">
        <span className="text-volt">{month.records}</span> {t('today.records', { count: month.records })}
      </h1>
    </section>
  );
  const strip = <DayStrip strip={training.today.strip} workouts={training.workouts} />;
  const records = <RecordsList records={training.records.slice(0, 4)} />;
  const insight = <InsightCard insight={training.today.insight} />;
  const next = training.today.next && <NextWorkout next={training.today.next} exercises={training.exercises} />;

  if (!wide) {
    return (
      <>
        <header className="flex items-center justify-between">
          <Link to={ROUTES.today} className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-[24px] font-bold tracking-[0.5px]">OVERLOAD</span>
          </Link>
          <div className="flex gap-2">
            <Link to={ROUTES.data} aria-label={t('nav.data')} className="flex size-9 items-center justify-center rounded border border-border text-muted">
              <IconData size={18} />
            </Link>
          </div>
        </header>
        {headline}
        <KpiGrid today={training.today} wide={false} />
        {insight}
        {next}
        {strip}
        {records}
      </>
    );
  }

  // The web layout also charts the exercise behind the latest record, and shows the muscle picture.
  // A weighted lift without weigh-ins is skipped: its 1RM is only the added load, so "×8" would mislead.
  const byName = new Map(training.exercises.map((e) => [e.name, e]));
  const latest = training.records.find((r) => byName.get(r.exercise)?.run && !byName.get(r.exercise)!.addedLoadOnly);
  const featured = latest && byName.get(latest.exercise);
  return (
    <>
      {headline}
      {/* Two stacked columns rather than rows, so a short card never leaves a hole beside a tall one. */}
      <div className="grid grid-cols-12 items-start gap-5 *:min-w-0">
        <div className="col-span-12">
          <KpiGrid today={training.today} wide />
        </div>
        <div className="col-span-7 flex flex-col gap-5">
          {next && <Panel wide>{next}</Panel>}
        {featured && (
          <div>
            <Panel wide>
              <div className="flex items-baseline justify-between gap-3">
                <Link to={exercisePath(featured.name)}>
                  <SectionTitle>{featured.name}</SectionTitle>
                </Link>
                <span className="text-right font-mono text-[12px] text-muted">
                  {t('chart.lastRecord', { day: f.day(latest!.date) })} ·{' '}
                  <span className="text-volt">
                    1RM {runHeadline(featured.run!).change} {runHeadline(featured.run!).since}
                  </span>
                </span>
              </div>
              <ProgressChart series={e1rmSeries(featured.run!.sessions)} />
            </Panel>
          </div>
        )}
          <Panel wide>{records}</Panel>
        </div>
        <div className="col-span-5 flex flex-col gap-5">
          {insight}
          <Panel wide>{strip}</Panel>
          <Panel wide>
            <section className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                <SectionTitle>{t('muscles.last4')}</SectionTitle>
                <span className="font-mono text-[12px] text-muted">{t('muscles.perMax')}</span>
              </div>
              <Anatomy normalized={training.muscles.normalized} max={Math.max(...Object.values(training.muscles.setsPerWeek))} />
            </section>
          </Panel>
        </div>
      </div>
    </>
  );
}
