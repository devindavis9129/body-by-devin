// Breathing paces and timing for long-exhale breathing (and later STOP, TIPP, alternate nostril).
// Design: claude/mind-skill-long-exhale.md (project).

export type PaceId = 'easy' | 'std' | 'deep' | 'sigh' | 'custom';
export type PhaseKind = 'in' | 'sip' | 'hold' | 'out';
export type Side = 'L' | 'R';
export interface Phase {
  kind: PhaseKind;
  seconds: number;
  /** Alternate nostril only: which side is open. */
  side?: Side;
}
export interface Custom {
  in: number;
  hold: number;
  out: number;
}

export const PACES: Record<PaceId, { name: string; sub: string; hint: string; phases: Phase[] | null }> = {
  easy: { name: 'Easy', sub: '3 in · 5 out', hint: 'Good for starting out or when breathing feels tight.', phases: [{ kind: 'in', seconds: 3 }, { kind: 'out', seconds: 5 }] },
  std: { name: 'Standard', sub: '4 in · 6 out', hint: 'About 6 breaths a minute. A solid default.', phases: [{ kind: 'in', seconds: 4 }, { kind: 'out', seconds: 6 }] },
  deep: { name: 'Deep', sub: '4 in · 2 hold · 7 out', hint: 'Slower, with a short pause at the top.', phases: [{ kind: 'in', seconds: 4 }, { kind: 'hold', seconds: 2 }, { kind: 'out', seconds: 7 }] },
  sigh: {
    name: 'Sigh',
    sub: '2 in · sip · 6 out',
    hint: 'Two breaths in through your nose (the second is a small top-up), then a long slow breath out through your mouth.',
    phases: [{ kind: 'in', seconds: 2 }, { kind: 'sip', seconds: 1 }, { kind: 'out', seconds: 6 }],
  },
  custom: { name: 'Custom', sub: 'your numbers', hint: 'Set your own counts. Keep the out-breath at least as long as the in.', phases: null },
};
export const PACE_ORDER: PaceId[] = ['easy', 'std', 'deep', 'sigh', 'custom'];

export const CUSTOM_LIMITS: Record<keyof Custom, [number, number]> = { in: [2, 8], hold: [0, 7], out: [3, 12] };
export const DEFAULT_CUSTOM: Custom = { in: 4, hold: 0, out: 6 };
export const LENGTHS = [1, 3, 5] as const;

export const WORD: Record<PhaseKind, string> = { in: 'In', sip: 'Sip more', hold: 'Hold', out: 'Out' };
export const CUE: Record<PhaseKind, string> = {
  in: 'Breathe in through your nose.',
  sip: 'One more small sip of air on top.',
  hold: 'Soft hold. No straining.',
  out: 'Slow and easy, all the way out.',
};

export function clampCustom(c: Partial<Custom>): Custom {
  const out = { ...DEFAULT_CUSTOM };
  for (const k of ['in', 'hold', 'out'] as const) {
    const v = c[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(CUSTOM_LIMITS[k][1], Math.max(CUSTOM_LIMITS[k][0], Math.round(v)));
  }
  return out;
}

export function phasesFor(pace: PaceId, custom: Custom): Phase[] {
  const p = PACES[pace].phases;
  if (p) return p;
  const c = clampCustom(custom);
  return [
    { kind: 'in', seconds: c.in },
    ...(c.hold > 0 ? [{ kind: 'hold' as const, seconds: c.hold }] : []),
    { kind: 'out', seconds: c.out },
  ];
}

/**
 * Alternate nostril: one round is in left, out right, in right, out left
 * (as in the 2017 pilot study). A hold, if the pace has one, comes after each in-breath.
 */
export function nostrilPhases(base: Phase[]): Phase[] {
  const get = (k: PhaseKind) => base.find((p) => p.kind === k)?.seconds ?? 0;
  const i = get('in');
  const h = get('hold');
  const o = get('out');
  const out: Phase[] = [];
  for (const [a, b] of [['L', 'R'], ['R', 'L']] as const) {
    out.push({ kind: 'in', seconds: i, side: a });
    if (h) out.push({ kind: 'hold', seconds: h, side: a });
    out.push({ kind: 'out', seconds: o, side: b });
  }
  return out;
}

export const SIDE_CUE: Record<string, string> = {
  inL: 'Thumb closes your right side. Breathe in through the left.',
  inR: 'Breathe in through the right.',
  holdL: 'Close both sides gently. Soft hold.',
  holdR: 'Close both sides gently. Soft hold.',
  outR: 'Ring finger closes the left. Breathe out through the right.',
  outL: 'Thumb closes the right. Breathe out through the left.',
};

/** Circle size at the end of each phase (hold keeps the size it had). */
export function targetScale(kind: PhaseKind, pace: PaceId, current: number): number {
  if (kind === 'hold') return current;
  if (kind === 'in') return pace === 'sigh' ? 0.9 : 1;
  if (kind === 'sip') return 1.1;
  return 0.42;
}

/** Smooth in and out. */
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function mmss(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
