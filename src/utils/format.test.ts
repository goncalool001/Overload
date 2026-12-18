import { describe, expect, it } from 'vitest';
import { formatDay, formatMonth, formatMonthShort, formatNumber, formatPercent, formatSigned, formatWeekday } from '@/utils/format';

describe('format', () => {
  it('writes numbers the way the design does', () => {
    expect(formatNumber(102.19999, 'pt-PT')).toBe('102,2');
    expect(formatNumber(2512, 'pt-PT', 0)).toBe('2.512');
    expect(formatNumber(2512, 'en-GB', 0)).toBe('2,512');
  });

  it('signs deltas with a real minus and shows = for no change', () => {
    expect(formatSigned(2.43, 'pt-PT')).toBe('+2,4');
    expect(formatSigned(-1.4, 'pt-PT')).toBe('\u22121,4');
    expect(formatSigned(0.04, 'pt-PT')).toBe('=');
    expect(formatPercent(-0.451, 'pt-PT')).toBe('\u221245%');
    expect(formatPercent(1.02, 'en-GB')).toBe('+102%');
  });

  it('writes short dates without dots', () => {
    expect(formatDay('2026-12-15', 'pt-PT')).toBe('15 dez');
    expect(formatDay('2026-12-05', 'en-GB')).toBe('5 Dec');
    expect(formatWeekday('2026-12-16', 'pt-PT')).toBe('qua 16 dez');
    expect(formatMonth('2026-12-16', 'pt-PT')).toBe('dezembro');
    expect(formatMonthShort('2026-11-01', 'pt-PT')).toBe('nov');
  });
});
