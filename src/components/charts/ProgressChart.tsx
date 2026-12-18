import { useTranslation } from 'react-i18next';
import { progressGeometry, type ChartPoint } from '@/components/charts/progressGeometry';
import { useFormatters } from '@/hooks/useFormatters';

const MONO = 'JetBrains Mono, monospace';

interface Props {
  series: ChartPoint[];
  /** Decimals for the values: 1 for kg, 0 for reps and volume. */
  digits?: number;
}

/** One dot per session: grey, Volt on a new best, with the best-so-far step line. */
export function ProgressChart({ series, digits = 1 }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const g = progressGeometry(series);
  if (!g) return null;

  return (
    <section className="flex flex-col gap-2 rounded border border-border bg-surface px-2.5 pt-3 pb-2">
      <svg
        viewBox="0 0 330 172"
        width="100%"
        className="max-w-150 self-center"
        role="img"
        aria-label={t('chart.aria', { from: f.number(series[0]!.value, digits), to: f.number(g.best, digits) })}
      >
        {g.stall && (
          <>
            <rect x={g.stall.x} y="4" width={g.stall.width} height="146" fill="#ECE8DF" fillOpacity="0.06" />
            <text x={g.stall.x + g.stall.width / 2} y="144" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fill="#A39E93">
              {t('chart.weeks', { n: g.stall.weeks })}
            </text>
          </>
        )}
        <g stroke="#2B2A27" strokeWidth="1">
          {g.yTicks.map((tick) => (
            <line key={tick.value} x1="28" x2="324" y1={tick.y} y2={tick.y} />
          ))}
        </g>
        <g fontFamily={MONO} fontSize="9.5" fill="#A39E93" textAnchor="end">
          {g.yTicks.map((tick) => (
            <text key={tick.value} x="22" y={tick.y + 3}>
              {tick.value >= 1000 ? `${f.number(tick.value / 1000, tick.value % 1000 ? 1 : 0)}k` : f.number(tick.value, Number.isInteger(tick.value) ? 0 : 1)}
            </text>
          ))}
        </g>
        <g fontFamily={MONO} fontSize="9.5" fill="#A39E93" textAnchor="middle">
          {g.xTicks.map((tick) => (
            <text key={tick.day} x={tick.x} y="166">
              {f.monthShort(tick.day)}
            </text>
          ))}
        </g>
        <path d={g.path} fill="none" stroke="#C8F031" strokeWidth="1.8" />
        {g.points.map((p) => (
          <circle key={p.key} cx={p.x} cy={p.y} r={p.highlight ? 3.4 : 2.6} fill={p.highlight ? '#C8F031' : '#6F6A61'}>
            <title>{`${f.day(p.date)} · ${f.number(p.value, digits)}`}</title>
          </circle>
        ))}
        <text x="316" y={Math.max(9, g.points.at(-1)!.y - 8.6)} textAnchor="end" fontFamily={MONO} fontSize="11" fontWeight="500" fill="#ECE8DF">
          {f.number(g.best, digits)}
        </text>
      </svg>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 px-1 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-[7px] rounded-full bg-subtle" />
          {t('chart.session')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-volt" />
          {t('chart.record')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 bg-volt" />
          {t('chart.best')}
        </span>
      </div>
    </section>
  );
}
