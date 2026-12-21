import { useTranslation } from 'react-i18next';
import { BACK, FRONT } from '@/data/bodyModel';
import { useFormatters } from '@/hooks/useFormatters';
import type { MuscleGroup, MuscleSets } from '@/services/calc/muscles';

/** 0, 10, 20… below the maximum, then the maximum itself (dropping a round tick too close to it). */
const ticks = (max: number): number[] => {
  if (max <= 0) return [0];
  const round = Array.from({ length: Math.floor(max / 10) + 1 }, (_, i) => i * 10).filter((v) => max - v >= 3);
  return [...round, max];
};

const BODY = [0x2e, 0x2c, 0x28];
const VOLT = [0xc8, 0xf0, 0x31];
/** Volt at opacity `v` over the body colour, flattened so hairlines between pieces stay crisp. */
const lit = (v: number) => `rgb(${BODY.map((c, k) => Math.round(c + (VOLT[k]! - c) * v)).join(' ')})`;

interface Props {
  /** 0–1 per muscle group: the opacity of the Volt. */
  normalized: MuscleSets;
  /** Sets a week that the value 1 stands for. */
  max: number;
  /** Name the two views underneath ("frente", "costas"). */
  labels?: boolean;
}

/** Front and back of the body, each muscle lit by how much it was trained; every muscle has a tooltip. */
export function Anatomy({ normalized, max, labels = false }: Props) {
  const { t } = useTranslation();
  const f = useFormatters();
  const tip = (group: MuscleGroup) => ({
    'data-tip': t(`muscles.group.${group}`),
    'data-tip-value': t('tip.setsWeek', { n: f.number(normalized[group] * max) }),
    'data-tip-note': t('tip.ofMax', { n: Math.round(normalized[group] * 100) }),
    'data-tip-tone': normalized[group] === 1 ? 'up' : undefined,
  });
  const body = (pieces: typeof FRONT) => (
    <svg viewBox="0 0 100 200" className="h-auto w-full">
      {pieces.map(([group, points], i) => (
        <polygon key={i} points={points} fill={group ? lit(normalized[group]) : lit(0)} stroke="#0E0E0D" strokeWidth="0.3" {...(group ? tip(group) : {})} />
      ))}
    </svg>
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 rounded border border-border bg-surface px-3 pt-3 pb-2" role="img" aria-label={t('muscles.aria')}>
        {body(FRONT)}
        {body(BACK)}
        {labels && (
          <>
            <span className="text-center font-mono text-[10px] text-muted">{t('muscles.front')}</span>
            <span className="text-center font-mono text-[10px] text-muted">{t('muscles.rear')}</span>
          </>
        )}
      </div>
      <div className="flex items-start gap-2 font-mono text-[11.5px] text-muted">
        <div className="flex-1">
          <div className="h-2 rounded-xs bg-linear-to-r from-[#24231F] to-volt" />
          {/* The scale in sets a week: 0, 10, 20… up to the busiest muscle, which is full Volt. */}
          <div className="relative h-4">
            {ticks(max).map((v, i, all) => (
              <span
                key={v}
                className={i === 0 ? 'absolute left-0' : i === all.length - 1 ? 'absolute right-0' : 'absolute -translate-x-1/2'}
                style={i === 0 || i === all.length - 1 ? undefined : { left: `${(v / max) * 100}%` }}
              >
                {f.number(v, Number.isInteger(v) ? 0 : 1)}
              </span>
            ))}
          </div>
        </div>
        <span className="leading-none">{t('muscles.unit')}</span>
      </div>
    </>
  );
}
