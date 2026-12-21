import { useTranslation } from 'react-i18next';
import { SectionTitle } from '@/components/ui/Card';
import { KIND_COLOR, KINDS } from '@/constants/kinds';
import { useFormatters } from '@/hooks/useFormatters';
import type { DerivedToday } from '@/services/derive/deriveTraining';

/** The last 30 days, one cell a day, coloured by routine. */
export function DayStrip({ strip }: { strip: DerivedToday['strip'] }) {
  const { t } = useTranslation();
  const f = useFormatters();
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between">
        <SectionTitle>{t('today.days30')}</SectionTitle>
        <span className="font-mono text-[12px] text-muted">{t('today.workoutsCount', { count: strip.filter((d) => d.kind).length })}</span>
      </div>
      <div className="grid grid-cols-10 gap-1">
        {strip.map(({ date, kind }) => (
          <div
            key={date}
            data-tip={f.weekday(date)}
            data-tip-value={kind ? t(`kind.${kind}`) : t('today.rest')}
            data-tip-color={kind ? KIND_COLOR[kind] : undefined}
            className="flex aspect-square items-end rounded-[3px] border p-[3px]"
            style={kind ? { background: KIND_COLOR[kind], borderColor: KIND_COLOR[kind] } : { borderColor: 'var(--color-border)' }}
          >
            <span className={`font-mono text-[9.5px] leading-none ${kind ? 'text-bg' : 'text-quiet'}`}>
              {Number(date.slice(8))}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[12.5px] text-muted">
        {KINDS.map((kind) => (
          <span key={kind} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-xs" style={{ background: KIND_COLOR[kind] }} />
            {t(`kind.${kind}`)}
          </span>
        ))}
      </div>
    </section>
  );
}
