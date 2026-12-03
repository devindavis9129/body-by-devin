// Body parts the Movement card can log, grouped the way the card shows them.
// Each one maps to a Body Map zone so the map can show what was worked.
import type { BodyPartId, ZoneId } from '../../data';

export interface BodyPartGroup {
  label: string;
  parts: BodyPartId[];
}

export const BODY_PART_GROUPS: BodyPartGroup[] = [
  { label: 'Upper', parts: ['chest', 'upper-back', 'lats', 'shoulders', 'biceps', 'triceps', 'forearms', 'neck'] },
  { label: 'Core', parts: ['abs', 'obliques', 'lower-back'] },
  { label: 'Lower', parts: ['glutes', 'hips', 'quads', 'hamstrings', 'calves'] },
];

export const BODY_PART_LABELS: Record<BodyPartId, string> = {
  chest: 'Chest',
  'upper-back': 'Upper back',
  lats: 'Lats',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  neck: 'Neck',
  abs: 'Abs',
  obliques: 'Obliques',
  'lower-back': 'Lower back',
  glutes: 'Glutes',
  hips: 'Hips',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

/** Which Body Map zone each body part lights up. */
export const BODY_PART_ZONE: Record<BodyPartId, ZoneId> = {
  chest: 'chest',
  'upper-back': 'back',
  lats: 'back',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  neck: 'neck',
  abs: 'core',
  obliques: 'core',
  'lower-back': 'back',
  glutes: 'glutes',
  hips: 'hips',
  quads: 'quads',
  hamstrings: 'hamstrings',
  calves: 'calves',
};
