import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { progressGeometry, type ChartPoint } from '@/components/charts/progressGeometry';
import { useFormatters } from '@/hooks/useFormatters';

const MONO = 'JetBrains Mono, monospace';
const WIDTH = 330;
const HEIGHT = 172;
/** On a wide screen text and dots may grow this much, no more. */
const MAX_GROWTH = 1.2;

interface Props {
  series: ChartPoint[];
  /** Decimals for the values: 1 for kg, 0 for reps and volume. */
  digits?: number;
  /** After each value in the tooltips. */
  unit?: string;
}

/** One dot per session: grey, Volt on a new best, with the best-so-far step line. */
export function ProgressChart({ series, digits = 1, unit = 'kg' }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const g = progressGeometry(series);
  // The chart stretches to its box; text and dots must not. `k` is how much one unit of the
  // 330 × 172 drawing is enlarged on screen, and `px(n)` gives n units that read as about n pixels.
  const svg = useRef<SVGSVGElement>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setK(Math.min(width / WIDTH, height / HEIGHT));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [g !== null]);
  const px = (n: number) => (n * Math.min(Math.max(k, 1), MAX_GROWTH)) / Math.max(k, 1);
  if (!g) return null;
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);

  return (
    <section className="flex flex-col gap-2 rounded border border-border bg-surface px-2.5 pt-3 pb-2">
      <svg
        ref={svg}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width="100%"
        className="max-h-[360px] w-full self-center"
        role="img"
        aria-label={t('chart.aria', { from: f.number(series[0]!.value, digits), to: f.number(g.best, digits) })}
      >
        {g.stall && (
          <>
            <rect
              x={g.stall.x}
              y="4"
              width={g.stall.width}
              height="146"
              fill="#ECE8DF"
              fillOpacity="0.06"
              data-tip={t('tip.stall', { n: g.stall.weeks })}
              data-tip-note={`${f.day(g.stall.from)} → ${f.day(g.stall.to)}`}
            />
            <text x={g.stall.x + g.stall.width / 2} y={150 - px(6)} textAnchor="middle" fontFamily={MONO} fontSize={px(9.5)} fill="#A39E93">
              {t('chart.weeks', { n: g.stall.weeks })}
            </text>
          </>
        )}
        <g stroke="#2B2A27" strokeWidth={px(1)}>
          {g.yTicks.map((tick) => (
            <line key={tick.value} x1="28" x2="324" y1={tick.y} y2={tick.y} />
          ))}
        </g>
        <g fontFamily={MONO} fontSize={px(9.5)} fill="#A39E93" textAnchor="end">
          {g.yTicks.map((tick) => (
            <text key={tick.value} x="22" y={tick.y + px(3)}>
              {tick.value >= 1000 ? `${f.number(tick.value / 1000, tick.value % 1000 ? 1 : 0)}k` : f.number(tick.value, Number.isInteger(tick.value) ? 0 : 1)}
            </text>
          ))}
        </g>
        <g fontFamily={MONO} fontSize={px(9.5)} fill="#A39E93" textAnchor="middle">
          {g.xTicks.map((tick) => (
            <text key={tick.day} x={tick.x} y={HEIGHT - 6}>
              {f.monthShort(tick.day)}
            </text>
          ))}
        </g>
        <path d={g.path} fill="none" stroke="#C8F031" strokeWidth={px(1.8)} />
        {g.points.map((p, i) => {
          const set = p.set && p.set.reps ? `${p.set.weight_kg ? `${plain(p.set.weight_kg)} × ` : '× '}${p.set.reps}` : null;
          const record = p.highlight && i > 0;
          return (
            <circle
              key={p.key}
              cx={p.x}
              cy={p.y}
              r={px(p.highlight ? 3.4 : 2.6)}
              fill={p.highlight ? '#C8F031' : '#6F6A61'}
              // A wide transparent edge makes a small dot easy to hover.
              stroke="transparent"
              strokeWidth={px(8)}
              data-tip={f.weekday(p.date)}
              data-tip-value={`${f.number(p.value, digits)} ${unit}`}
              data-tip-note={[set, record ? t('tip.record') : i === 0 ? t('tip.start') : null].filter(Boolean).join(' · ') || undefined}
              data-tip-tone={record ? 'up' : undefined}
            />
          );
        })}
        <text x="316" y={Math.max(px(9), g.points.at(-1)!.y - px(8.6))} textAnchor="end" fontFamily={MONO} fontSize={px(11)} fontWeight="500" fill="#ECE8DF">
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
