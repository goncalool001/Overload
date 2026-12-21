import { useTranslation } from 'react-i18next';
import { BACK, FRONT } from '@/data/bodyModel';
import { useFormatters } from '@/hooks/useFormatters';
import type { MuscleGroup, MuscleSets } from '@/services/calc/muscles';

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
      <div className="flex items-center gap-2 font-mono text-[11.5px] text-muted">
        <span>0</span>
        <div className="h-2 flex-1 rounded-xs bg-linear-to-r from-[#24231F] to-volt" />
        <span>{t('muscles.scale', { n: f.number(max, Number.isInteger(max) ? 0 : 1) })}</span>
      </div>
      <p className="font-mono text-[10.5px] text-quiet">{t('muscles.credit')}</p>
    </>
  );
}
