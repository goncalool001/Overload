import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Anatomy } from '@/components/charts/Anatomy';
import { Radial } from '@/components/charts/Radial';
import { Card, Eyebrow, Panel, SectionTitle } from '@/components/ui/Card';
import { ScreenState } from '@/components/ui/ScreenState';
import { useFormatters } from '@/hooks/useFormatters';
import { useTraining } from '@/hooks/useTraining';
import { useWide } from '@/hooks/useWide';
import { MUSCLE_GROUPS, TARGET_SETS } from '@/services/calc/muscles';

/** Bars and heat cells saturate here. */
const FULL = 30;

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between">
        <SectionTitle>{title}</SectionTitle>
        {note && <span className="font-mono text-[12px] text-muted">{note}</span>}
      </div>
      {children}
    </section>
  );
}

/** Is everything trained evenly? Sets per muscle over the last 4 weeks, four ways. */
export function MusclesScreen() {
  const { t } = useTranslation();
  const f = useFormatters();
  const wide = useWide();
  const { training } = useTraining();
  if (!training?.totals.workouts) return <ScreenState />;

  const m = training.muscles;
  const max = Math.max(...Object.values(m.setsPerWeek));
  const upperShare = m.total ? Math.round((m.upper / m.total) * 100) : 0;
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  // Largest first; the order of MUSCLE_GROUPS breaks ties.
  const groups = [...MUSCLE_GROUPS].sort((a, b) => m.setsPerWeek[b] - m.setsPerWeek[a]);

  const header = (
    <header className="flex flex-col gap-1.5">
      <Eyebrow>{t('muscles.weeks4')}</Eyebrow>
      <h1 className="font-display text-[44px] leading-[0.95] font-bold">
        <span className="text-volt">{upperShare}%</span> {t('muscles.upper')}
      </h1>
    </header>
  );

  const anatomy = (
    <Section title={t('muscles.anatomy')} note={t('muscles.perMax')}>
      <Anatomy normalized={m.normalized} max={max} labels />
    </Section>
  );

  const split = (
    <Section title={t('muscles.split')} note={t('muscles.sets', { n: f.number(m.total, 0) })}>
      <div className="flex h-9 overflow-hidden rounded font-mono text-[13px] font-medium text-bg">
        <div
          className="flex min-w-10 items-center bg-chalk px-2.5"
          style={{ width: `${upperShare}%` }}
          data-tip={t('tip.upper')}
          data-tip-value={t('muscles.sets', { n: m.upper })}
          data-tip-note={t('tip.share', { n: upperShare })}
        >
          {m.upper}
        </div>
        <div
          className="flex min-w-10 flex-1 items-center justify-center bg-lower"
          data-tip={t('tip.legs')}
          data-tip-value={t('muscles.sets', { n: m.legs })}
          data-tip-note={t('tip.share', { n: 100 - upperShare })}
        >
          {m.legs}
        </div>
      </div>
    </Section>
  );

  const radial = (
    <Section title={t('muscles.radial')} note={t('muscles.radialNote', { n: TARGET_SETS.min })}>
      <Radial normalized={m.normalized} setsPerWeek={m.setsPerWeek} max={max} />
    </Section>
  );

  const bars = (
    <Section title={t('muscles.perWeek')} note={t('muscles.target', TARGET_SETS)}>
      <div className="grid grid-cols-[92px_minmax(0,1fr)_40px] items-center gap-x-2.5 font-mono text-[11.5px] text-muted">
        <span />
        <div className="relative h-3.5">
          <span className="absolute -translate-x-1/2" style={{ left: `${(TARGET_SETS.min / FULL) * 100}%` }}>
            {TARGET_SETS.min}
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: `${(TARGET_SETS.max / FULL) * 100}%` }}>
            {TARGET_SETS.max}
          </span>
        </div>
        <span />
      </div>
      {groups.map((g) => {
        const value = m.setsPerWeek[g];
        const onTarget = value >= TARGET_SETS.min && value <= TARGET_SETS.max;
        return (
          <div
            key={g}
            className="grid grid-cols-[92px_minmax(0,1fr)_40px] items-center gap-2.5"
            data-tip={t(`muscles.group.${g}`)}
            data-tip-value={t('tip.setsWeek', { n: f.number(value) })}
            data-tip-note={t(`tip.${value < TARGET_SETS.min ? 'below' : value > TARGET_SETS.max ? 'above' : 'onTarget'}`, TARGET_SETS)}
            data-tip-tone={onTarget ? 'up' : undefined}
          >
            <span className="text-[14px]">{t(`muscles.group.${g}`)}</span>
            <div className="relative h-4.5 rounded-xs bg-surface">
              <div
                className="absolute inset-y-0 bg-chalk opacity-[0.08]"
                style={{ left: `${(TARGET_SETS.min / FULL) * 100}%`, width: `${((TARGET_SETS.max - TARGET_SETS.min) / FULL) * 100}%` }}
              />
              <div
                className="absolute inset-y-[3px] left-0 rounded-xs"
                style={{ width: `${Math.min(value / FULL, 1) * 100}%`, background: onTarget ? '#C8F031' : '#6F6A61' }}
              />
            </div>
            <span className={`text-right font-mono text-[13px] ${onTarget ? 'text-volt' : 'text-muted'}`}>{f.number(value)}</span>
          </div>
        );
      })}
    </Section>
  );

  const heat = (
    <Section title={t('muscles.weeks12')}>
      <div className="grid grid-cols-[82px_repeat(12,minmax(0,1fr))] items-center gap-[3px]">
        {groups.map((g) => (
          <div key={g} className="contents">
            <span className="text-[12.5px] whitespace-nowrap">{t(`muscles.group.${g}`)}</span>
            {m.weeks.map((w) => {
              const value = w.sets[g];
              const week = `${Number(w.weekStart.slice(8))}/${Number(w.weekStart.slice(5, 7))}`;
              return (
                <div
                  key={w.weekStart}
                  data-tip={t(`muscles.group.${g}`)}
                  data-tip-value={t('muscles.sets', { n: f.number(value) })}
                  data-tip-note={t('tip.weekOf', { week })}
                  className="h-5 rounded-xs"
                  style={{ background: value === 0 ? '#171716' : `rgba(200, 240, 49, ${(0.15 + 0.85 * Math.min(value / FULL, 1)).toFixed(2)})` }}
                />
              );
            })}
          </div>
        ))}
        <span />
        {m.weeks.map((w, i) => (
          <span key={w.weekStart} className="text-center font-mono text-[9.5px] text-muted">
            {i % 4 === 0 ? `${Number(w.weekStart.slice(8))}/${Number(w.weekStart.slice(5, 7))}` : ''}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 text-[12px] text-muted">
        <span>0</span>
        <div className="h-2 w-30 rounded-xs bg-linear-to-r from-surface to-volt" />
        <span>{t('muscles.legend', { n: FULL })}</span>
      </div>
    </Section>
  );

  const insight = m.insight && (
    <Card className="flex flex-col gap-2 p-4">
      <p className="font-display text-[22px] leading-[1.05] font-bold">
        {m.insight.type === 'legs'
          ? t('muscles.legsInsight', { n: plain(Math.round(m.insight.setsPerWeek * 10) / 10) })
          : t('muscles.lowInsight', { name: t(`muscles.group.${m.insight.group}`), n: plain(Math.round(m.insight.setsPerWeek * 10) / 10) })}
      </p>
    </Card>
  );

  if (!wide) {
    return (
      <>
        {header}
        {anatomy}
        {split}
        {radial}
        {bars}
        {heat}
        {insight}
      </>
    );
  }
  return (
    <>
      {header}
      <div className="grid grid-cols-12 items-start gap-5 *:min-w-0">
        <div className="col-span-4">
          <Panel wide>{anatomy}</Panel>
        </div>
        <div className="col-span-4">
          <Panel wide>{radial}</Panel>
        </div>
        <div className="col-span-4">
          <Panel wide>{bars}</Panel>
        </div>
        <div className="col-span-8">
          <Panel wide>{heat}</Panel>
        </div>
        <div className="col-span-4 flex flex-col gap-5">
          <Panel wide>{split}</Panel>
          {insight}
        </div>
      </div>
    </>
  );
}
