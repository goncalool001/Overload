import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Anatomy } from '@/components/charts/Anatomy';
import { E1rmChart } from '@/components/charts/E1rmChart';
import { IconData, Logo } from '@/components/shell/icons';
import { ScopeSelect } from '@/components/shell/ScopeSelect';
import { Eyebrow, Panel, SectionTitle } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { exercisePath, ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { currentRun } from '@/services/calc/plateau';
import type { DerivedExercise } from '@/services/derive/deriveTraining';
import { DayStrip } from '@/screens/today/DayStrip';
import { InsightCard } from '@/screens/today/InsightCard';
import { KpiGrid } from '@/screens/today/KpiGrid';
import { RecordsList } from '@/screens/today/RecordsList';

/** "1RM ×2 desde março" once it has doubled, "1RM +33% desde março" before that. */
export function useRunHeadline() {
  const { t } = useTranslation();
  const f = useFormatters();
  return (run: NonNullable<DerivedExercise['run']>) => {
    const ratio = run.best / run.from;
    const month = f.month(run.since);
    return ratio >= 2
      ? t('chart.times', { n: f.number(ratio, ratio % 1 < 0.05 ? 0 : 1), month })
      : t('chart.change', { pct: f.percent(ratio - 1), month });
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
  const strip = <DayStrip strip={training.today.strip} />;
  const records = <RecordsList records={training.records.slice(0, 4)} />;
  const insight = <InsightCard insight={training.today.insight} />;

  if (!wide) {
    return (
      <>
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-[24px] font-bold tracking-[0.5px]">OVERLOAD</span>
          </div>
          <div className="flex gap-2">
            <ScopeSelect />
            <Link to={ROUTES.data} aria-label={t('nav.data')} className="flex size-9 items-center justify-center rounded border border-border text-muted">
              <IconData size={18} />
            </Link>
          </div>
        </header>
        {headline}
        <KpiGrid today={training.today} wide={false} />
        {strip}
        {records}
        {insight}
      </>
    );
  }

  // The web layout also features the exercise with the most records in its current run, and the muscle picture.
  // Weighted bodyweight lifts are left out: their 1RM is only the added load, so "×8" would mislead.
  const featured = training.exercises
    .filter((e) => e.run && e.standing.status !== 'idle' && !/\(weighted\)/i.test(e.name))
    .sort((a, b) => b.run!.records - a.run!.records)[0];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {headline}
        <ScopeSelect />
      </div>
      <div className="grid grid-cols-12 items-start gap-5 *:min-w-0">
        <div className="col-span-12">
          <KpiGrid today={training.today} wide />
        </div>
        <div className="col-span-5">
          <Panel wide>{strip}</Panel>
        </div>
        <div className="col-span-4">
          <Panel wide>{records}</Panel>
        </div>
        <div className="col-span-3">{insight}</div>
        {featured && (
          <div className="col-span-8">
            <Panel wide>
              <div className="flex items-baseline justify-between gap-3">
                <Link to={exercisePath(featured.name)}>
                  <SectionTitle>{featured.name}</SectionTitle>
                </Link>
                <span className="font-mono text-[12px] text-volt">{runHeadline(featured.run!)}</span>
              </div>
              <E1rmChart sessions={currentRun(featured.timeline)} />
            </Panel>
          </div>
        )}
        <div className={featured ? 'col-span-4' : 'col-span-5'}>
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
