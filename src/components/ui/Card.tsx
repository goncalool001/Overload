import type { ComponentProps } from 'react';
import { cn } from '@/utils/cn';

/** A surface panel: 4 px corners, 1 px outline, no shadow. */
export function Card({ className, as: Tag = 'div', ...props }: ComponentProps<'div'> & { as?: 'div' | 'article' | 'section' }) {
  return <Tag className={cn('rounded border border-border bg-surface', className)} {...props} />;
}

/** Web panels wrap a section in a roomier card; on mobile the section stands bare. */
export function Panel({ wide, children }: { wide: boolean; children: React.ReactNode }) {
  return wide ? <Card className="flex flex-col gap-4 p-5">{children}</Card> : <>{children}</>;
}

export function SectionTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('font-display text-[22px] leading-tight font-bold', className)} {...props} />;
}

/** Small caps line above a headline: "DEZEMBRO", "4 SEMANAS". */
export function Eyebrow({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('font-mono text-[12px] tracking-[0.08em] text-muted uppercase', className)} {...props} />;
}
