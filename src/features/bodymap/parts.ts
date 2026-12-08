// Finer parts of body map areas and spots (Dec 8, 2026). The map keeps its big areas;
// tapping one that has parts asks which: Back → Upper / Mid / Lower, Hips → Left / Right.
import type { AreaPart, SpotId, ZoneId } from './types';

const LR: AreaPart[] = ['left', 'right'];
export const PARTS_OF: Partial<Record<ZoneId | SpotId, AreaPart[]>> = {
  back: ['upper', 'mid', 'lower'],
  shoulders: LR,
  arms: LR,
  hips: LR,
  glutes: LR,
  quads: LR,
  hamstrings: LR,
  calves: LR,
  elbows: LR,
  wrists: LR,
  hands: LR,
  knees: LR,
  ankles: LR,
  feet: LR,
};

export const PART_LABEL: Record<AreaPart, string> = { upper: 'Upper', mid: 'Mid', lower: 'Lower', left: 'Left', right: 'Right' };

/** Singular names so "Left hip" reads right. */
const SINGULAR: Partial<Record<ZoneId | SpotId, string>> = {
  shoulders: 'shoulder', arms: 'arm', hips: 'hip', glutes: 'glute', quads: 'quad', hamstrings: 'hamstring', calves: 'calf',
  elbows: 'elbow', wrists: 'wrist', hands: 'hand', knees: 'knee', ankles: 'ankle', feet: 'foot',
};

/** "Lower back", "Left hip", "Upper and lower back", "Both knees", or the plain name. */
export function partName(area: ZoneId | SpotId, plain: string, parts: AreaPart[] | undefined): string {
  if (!parts?.length) return plain;
  if (area === 'back') {
    const order = (['upper', 'mid', 'lower'] as AreaPart[]).filter((p) => parts.includes(p));
    if (order.length === 3) return 'Whole back';
    return `${order.map((p, i) => (i === 0 ? PART_LABEL[p] : PART_LABEL[p].toLowerCase())).join(' and ')} back`;
  }
  const one = SINGULAR[area] ?? plain.toLowerCase();
  if (parts.includes('left') && parts.includes('right')) return `Both ${plain.toLowerCase()}`;
  return `${parts.includes('left') ? 'Left' : 'Right'} ${one}`;
}
