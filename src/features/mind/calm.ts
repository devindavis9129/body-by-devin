// Data for the Calm down skills (kept apart from the screens so they're easy to test).
import type { ZoneId } from '../../data';

export type Sense = 'see' | 'feel' | 'hear' | 'smell' | 'taste';
export type Step = { n: number; sense: Sense; tip: string };
export type GroundMode = 'full' | 'quick';

export const GROUND_STEPS: Record<GroundMode, Step[]> = {
  full: [
    { n: 5, sense: 'see', tip: 'Something you never noticed. A color. A shape.' },
    { n: 4, sense: 'feel', tip: 'Your feet on the floor. Your shirt. The air.' },
    { n: 3, sense: 'hear', tip: 'Close sounds, far sounds, your own breath.' },
    { n: 2, sense: 'smell', tip: "Can't find one? Bring a favorite smell to mind." },
    { n: 1, sense: 'taste', tip: 'A sip of something, or just what is in your mouth now.' },
  ],
  quick: [
    { n: 3, sense: 'see', tip: 'A color, a shape, something small.' },
    { n: 2, sense: 'hear', tip: 'Close sounds or far ones.' },
    { n: 1, sense: 'feel', tip: 'Your feet on the floor works.' },
  ],
};

export type ScanPart = ZoneId | 'feet' | 'face';
export type ScanLength = 'quick' | 'standard';
export type ScanMark = 'loose' | 'tight' | 'sore';

export const SCAN_AREAS: Record<ScanLength, { name: string; parts: ScanPart[] }[]> = {
  standard: [
    { name: 'Your feet', parts: ['feet'] },
    { name: 'Your calves', parts: ['calves'] },
    { name: 'Back of your thighs', parts: ['hamstrings'] },
    { name: 'Front of your thighs', parts: ['quads'] },
    { name: 'Your glutes', parts: ['glutes'] },
    { name: 'Your hips', parts: ['hips'] },
    { name: 'Your belly', parts: ['core'] },
    { name: 'Your back', parts: ['back'] },
    { name: 'Your chest', parts: ['chest'] },
    { name: 'Your arms and hands', parts: ['arms'] },
    { name: 'Your shoulders', parts: ['shoulders'] },
    { name: 'Your neck', parts: ['neck'] },
    { name: 'Your face and jaw', parts: ['face'] },
  ],
  quick: [
    { name: 'Feet and legs', parts: ['feet', 'calves', 'quads', 'hamstrings'] },
    { name: 'Hips and glutes', parts: ['hips', 'glutes'] },
    { name: 'Belly and back', parts: ['core', 'back'] },
    { name: 'Chest and arms', parts: ['chest', 'arms'] },
    { name: 'Shoulders and neck', parts: ['shoulders', 'neck'] },
  ],
};

const isZone = (p: ScanPart): p is ZoneId => p !== 'feet' && p !== 'face';

/** Body map areas marked Tight or Sore. Feet and face aren't body map areas, so they never log. */
export function scanToBodyMap(length: ScanLength, marks: Record<number, ScanMark>): { tight: ZoneId[]; sore: ZoneId[] } {
  const tight = new Set<ZoneId>();
  const sore = new Set<ZoneId>();
  for (const [i, m] of Object.entries(marks)) {
    if (m === 'loose') continue;
    for (const p of SCAN_AREAS[length][Number(i)]?.parts ?? []) if (isZone(p)) (m === 'tight' ? tight : sore).add(p);
  }
  return { tight: [...tight], sore: [...sore] };
}


export const ANCHOR_FEELINGS = ['Anxious', 'Angry', 'Sad', 'Shame', 'Overwhelmed', 'Racing thoughts', 'An urge', 'A memory', 'Numb'];
