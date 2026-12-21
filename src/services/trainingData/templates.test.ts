import { describe, expect, it } from 'vitest';
import { fromTemplates } from '@/services/trainingData/templates';
import type { HevyTemplate } from '@/types/hevy';

const template = (title: string, thumbnail_url?: string | null): HevyTemplate => ({
  id: title,
  title,
  type: 'weight_reps',
  primary_muscle_group: 'lats',
  secondary_muscle_groups: ['biceps'],
  equipment: 'machine',
  is_custom: false,
  thumbnail_url,
});

describe('fromTemplates', () => {
  it('maps each exercise to its muscles and, when Hevy has one, its image', () => {
    const info = fromTemplates([template('Lat Pulldown (Cable)', 'https://example.com/lat.jpg'), template('My Custom Row', null)]);
    expect(info.muscles['Lat Pulldown (Cable)']).toEqual({ primary: 'lats', secondary: ['biceps'] });
    expect(info.images).toEqual({ 'Lat Pulldown (Cable)': 'https://example.com/lat.jpg' });
  });
});
