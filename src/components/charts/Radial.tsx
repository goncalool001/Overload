import { useTranslation } from 'react-i18next';
import { useFormatters } from '@/hooks/useFormatters';
import { TARGET_SETS, type MuscleGroup, type MuscleSets } from '@/services/calc/muscles';

/** Clockwise from the top, as the design lays the twelve axes out. */
const AXES: MuscleGroup[] = [
  'shoulders', 'biceps', 'triceps', 'back', 'chest', 'abs', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'forearms', 'traps',
];
const CX = 179;
const CY = 160;
const R = 100;

const at = (axis: number, radius: number) => {
  const angle = (axis * Math.PI * 2) / AXES.length;
  return { x: CX + radius * Math.sin(angle), y: CY - radius * Math.cos(angle) };
};
const ring = (radius: number) => AXES.map((_, i) => at(i, radius)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

interface Props {
  /** 0–1 per muscle group. */
  normalized: MuscleSets;
  setsPerWeek: MuscleSets;
  /** Sets a week that the value 1 stands for. */
  max: number;
}

/** The same 0–1 values as the anatomy, on a radar, with a dashed ring at the weekly target. */
export function Radial({ normalized, setsPerWeek, max }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const target = max > 0 ? Math.min(1, TARGET_SETS.min / max) : 0;
  const plain = (n: number) => f.number(n, Number.isInteger(n) ? 0 : 1);
  return (
    <div className="rounded border border-border bg-surface p-2">
      <svg viewBox="0 0 358 320" width="100%" role="img" aria-label={t('muscles.radialAria')}>
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <polygon key={r} points={ring(r * R)} fill="none" stroke="#2B2A27" strokeWidth="1" />
        ))}
        {AXES.map((g, i) => {
          const end = at(i, R);
          return <line key={g} x1={CX} y1={CY} x2={end.x} y2={end.y} stroke="#2B2A27" strokeWidth="1" />;
        })}
        {target > 0 && <polygon points={ring(target * R)} fill="none" stroke="#5F5B53" strokeWidth="1" strokeDasharray="3 3" />}
        <polygon
          points={AXES.map((g, i) => at(i, normalized[g] * R)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
          fill="#C8F031"
          fillOpacity="0.18"
          stroke="#C8F031"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {AXES.map((g, i) => {
          const dot = at(i, normalized[g] * R);
          const label = at(i, R + 18);
          const side = Math.sin((i * Math.PI * 2) / AXES.length);
          return (
            <g key={g}>
              {normalized[g] > 0 && (
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r="3"
                  fill="#C8F031"
                  stroke="transparent"
                  strokeWidth="8"
                  data-tip={t(`muscles.group.${g}`)}
                  data-tip-value={t('tip.setsWeek', { n: f.number(setsPerWeek[g]) })}
                  data-tip-note={t(`tip.${setsPerWeek[g] < TARGET_SETS.min ? 'below' : setsPerWeek[g] > TARGET_SETS.max ? 'above' : 'onTarget'}`, TARGET_SETS)}
                />
              )}
              <text
                x={label.x}
                y={label.y + 4}
                textAnchor={side > 0.1 ? 'start' : side < -0.1 ? 'end' : 'middle'}
                fontFamily="Barlow, sans-serif"
                fontSize="12"
                fill="#ECE8DF"
              >
                {t(`muscles.group.${g}`)}
              </text>
            </g>
          );
        })}
        <g fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#8A857B">
          {target > 0 && target < 0.9 && (
            <text x={CX + 4} y={CY - target * R - 4}>
              {TARGET_SETS.min}
            </text>
          )}
          {max > 0 && (
            <text x={CX + 4} y={CY - R - 4}>
              {plain(max)}
            </text>
          )}
        </g>
      </svg>
    </div>
  );
}
