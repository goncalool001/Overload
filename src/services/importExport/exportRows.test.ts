import { describe, expect, it } from 'vitest';
import { deriveTraining } from '@/services/derive/deriveTraining';
import { parseCsv } from '@/services/importExport/csv';
import { exportRows, toCsv } from '@/services/importExport/exportRows';
import { workout } from '@/test/builders';

const workouts = [
  workout('2026-12-08', { 'Lat Pulldown (Cable)': '36x10w 73x10 73x8' }),
  workout('2026-12-15', { 'Lat Pulldown (Cable)': '73x12 50x8d', 'Pull Up, "strict"': 'x10' }),
];
const training = deriveTraining({ workouts, today: '2026-12-16', muscles: {} });
const rows = exportRows(workouts, training);

describe('exportRows', () => {
  it('writes one row per set, oldest first', () => {
    expect(rows).toHaveLength(6);
    expect(rows[0]).toMatchObject({ date: '2026-12-08', workout: 'Pull', kind: 'pull', exercise: 'Lat Pulldown (Cable)', set_type: 'warmup', weight_kg: 36, reps: 10 });
  });

  it('adds the estimated 1RM of working sets and the record flag of the session', () => {
    expect(rows.map((r) => r.e1rm_kg)).toEqual([null, 97.3, 92.5, 102.2, null, null]);
    expect(rows.map((r) => r.session_e1rm_kg)).toEqual([97.3, 97.3, 97.3, 102.2, 102.2, null]);
    expect(rows.map((r) => r.record)).toEqual([false, false, false, true, true, false]);
  });
});

describe('toCsv', () => {
  it('round-trips through the CSV reader, quotes included', () => {
    const [header, ...lines] = parseCsv(toCsv(rows));
    expect(header).toEqual(Object.keys(rows[0]!));
    expect(lines).toHaveLength(6);
    expect(lines[5]![3]).toBe('Pull Up, "strict"');
    expect(lines[3]!.slice(-3)).toEqual(['102.2', '102.2', 'true']);
  });

  it('is empty for no rows', () => {
    expect(toCsv([])).toBe('');
  });
});
