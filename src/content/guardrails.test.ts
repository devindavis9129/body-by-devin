import { describe, expect, it } from 'vitest';
import { checkDoctorNudge, TALK_TO_A_DOCTOR_IF, CONTENT_RULES, type BloatEntry } from './guardrails';
import type { Rating } from '../data/types';

const days = (...scores: (number | null)[]): BloatEntry[] =>
  // Oldest first, ending today (2026-12-10).
  scores.map((s, i) => ({
    date: `2026-12-${String(10 - (scores.length - 1 - i)).padStart(2, '0')}`,
    bloat: s as Rating | null,
  }));

describe('doctor nudge', () => {
  it('stays quiet on normal days and with too little history', () => {
    expect(checkDoctorNudge({ logs: [] })).toBeNull();
    expect(checkDoctorNudge({ logs: days(2, 1, 2, 3, 2) })).toBeNull();
    expect(checkDoctorNudge({ logs: days(1, 5) })).toBeNull(); // not enough history to call it a spike
  });

  it('notices a sudden spike above the usual', () => {
    const n = checkDoctorNudge({ logs: days(1, 2, 1, 2, 5) });
    expect(n?.reasons).toEqual(['bloatSpike']);
    expect(n?.message).toMatch(/doctor/);
  });

  it('does not call it a spike when high is already usual for that stretch', () => {
    const n = checkDoctorNudge({ logs: days(4, 4, 3, 4, 4) });
    expect(n?.reasons).toEqual(['bloatPersistent']);
  });

  it('notices several high days in a row, ignoring unscored days', () => {
    const n = checkDoctorNudge({ logs: days(2, 4, null, 5, 4) });
    expect(n?.reasons).toContain('bloatPersistent');
  });

  it('speaks to logged symptoms first, gently', () => {
    const n = checkDoctorNudge({ logs: days(2, 2), symptoms: ['pain', 'weightLoss', 'pain'] });
    expect(n?.reasons).toEqual(['pain', 'weightLoss']);
    expect(n?.message).toContain("belly pain and weight loss you weren't trying for");
    expect(n?.message).not.toMatch(/emergency|danger|serious condition|diagnos/i);
  });

  it('always cites NIDDK and includes the full checklist', () => {
    const n = checkDoctorNudge({ logs: [], symptoms: ['diarrhea'] })!;
    expect(n.cite.sourceIds).toEqual(['niddk-gas']);
    expect(n.checklist).toBe(TALK_TO_A_DOCTOR_IF);
    const ids = TALK_TO_A_DOCTOR_IF.map((i) => i.id);
    for (const id of ['suddenChange', 'pain', 'constipation', 'diarrhea', 'weightLoss']) {
      expect(ids).toContain(id);
    }
    expect(CONTENT_RULES.join(' ')).toMatch(/No crash diets/);
  });
});
