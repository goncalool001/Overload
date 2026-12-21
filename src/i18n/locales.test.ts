import { describe, expect, it } from 'vitest';
import enGB from '@/locales/en-GB/translation.json';
import ptPT from '@/locales/pt-PT/translation.json';

/** Every key path of a translation file, plurals folded to their base key. */
const keys = (tree: object, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'object' && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k.replace(/_(one|other)$/, '')}`]));

describe('translations', () => {
  it('have the same keys in pt-PT and en-GB', () => {
    const pt = new Set(keys(ptPT));
    const en = new Set(keys(enGB));
    expect([...pt].filter((k) => !en.has(k))).toEqual([]);
    expect([...en].filter((k) => !pt.has(k))).toEqual([]);
  });

  it('leave no value empty', () => {
    const empty = (tree: object): boolean => Object.values(tree).some((v) => (typeof v === 'object' && v ? empty(v) : v === ''));
    expect(empty(ptPT)).toBe(false);
    expect(empty(enGB)).toBe(false);
  });
});
