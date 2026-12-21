import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

/**
 * One tooltip for the whole app. Any element, SVG shapes included, opts in with
 * data-tip (the title) and optionally data-tip-value, data-tip-note,
 * data-tip-color (a swatch) and data-tip-tone ("up" or "down" colours the value).
 * It follows the pointer, keyboard focus and taps.
 */
interface Tip {
  title: string;
  value?: string;
  note?: string;
  color?: string;
  tone?: string;
  /** Anchor: the middle of the element's top edge, or of its bottom edge when there is no room above. */
  x: number;
  y: number;
  below: boolean;
}

const GAP = 8;
const MARGIN = 8;

const tipOf = (el: Element | null): Tip | null => {
  if (!el) return null;
  const data = (el as HTMLElement | SVGElement).dataset;
  const r = el.getBoundingClientRect();
  const below = r.top < 96;
  return { title: data.tip ?? '', value: data.tipValue, note: data.tipNote, color: data.tipColor, tone: data.tipTone, x: r.left + r.width / 2, y: below ? r.bottom : r.top, below };
};

export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const [shift, setShift] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current: Element | null = null;
    const show = (target: EventTarget | null) => {
      const el = target instanceof Element ? target.closest('[data-tip]') : null;
      if (el === current) return;
      current = el;
      setTip(tipOf(el));
    };
    const hide = () => {
      current = null;
      setTip(null);
    };
    const over = (e: PointerEvent) => show(e.target);
    // A tap has no hover: its tooltip stays until the next tap elsewhere or a scroll.
    const out = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!(e.relatedTarget instanceof Element && e.relatedTarget.closest('[data-tip]'))) hide();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'touch') show(e.target);
    };
    const focus = (e: FocusEvent) => show(e.target);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && hide();
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('pointerdown', down);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);

  // Keep the box inside the window once its width is known.
  useLayoutEffect(() => {
    const el = box.current;
    if (!tip || !el) return setShift(0);
    const half = el.offsetWidth / 2;
    setShift(Math.min(0, window.innerWidth - MARGIN - (tip.x + half)) + Math.max(0, MARGIN - (tip.x - half)));
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={box}
      role="tooltip"
      className={cn(
        'tooltip pointer-events-none fixed z-50 flex max-w-60 flex-col gap-0.5 rounded border border-[#5F5B53] bg-bg px-3 py-2 text-left',
        tip.below ? 'tooltip-below' : 'tooltip-above',
      )}
      style={{ left: tip.x + shift, top: tip.below ? tip.y + GAP : tip.y - GAP }}
    >
      <span className="flex items-center gap-1.5 text-[12.5px] leading-tight font-medium text-chalk">
        {tip.color && <span className="size-2.5 flex-none rounded-xs" style={{ background: tip.color }} />}
        {tip.title}
      </span>
      {tip.value && (
        <span className={cn('font-display text-[22px] leading-none font-bold', tip.tone === 'up' ? 'text-volt' : tip.tone === 'down' ? 'text-down' : 'text-chalk')}>
          {tip.value}
        </span>
      )}
      {tip.note && <span className="font-mono text-[11px] leading-snug text-muted">{tip.note}</span>}
    </div>
  );
}
