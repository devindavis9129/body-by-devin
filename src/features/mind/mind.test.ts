import { describe, expect, it } from 'vitest';
import { STARTER_QUESTIONS, pickStarterKit, toggleAnswer } from './starter';
import { PACES, clampCustom, phasesFor, targetScale } from './breath';
import { SHELVES, SKILLS, SKILL_SOURCES, BUILT_SKILLS, getSkill } from './skills';
import { isSourceId } from '../../content/sources';

describe('mind skill library', () => {
  it('has 25 skills, each on a real shelf with why text and links', () => {
    expect(SKILLS).toHaveLength(25);
    const shelves = new Set(SHELVES.map((s) => s.id));
    for (const s of SKILLS) {
      expect(shelves.has(s.shelf)).toBe(true);
      expect(s.why.length).toBeGreaterThan(0);
      for (const l of s.links) expect(l.url).toMatch(/^https:\/\//);
    }
  });

  it('cites a trusted source for every built skill', () => {
    for (const id of BUILT_SKILLS) {
      expect(getSkill(id)).toBeDefined();
      expect(SKILL_SOURCES[id]?.sourceIds.length).toBeGreaterThan(0);
      for (const s of SKILL_SOURCES[id].sourceIds) expect(isSourceId(s)).toBe(true);
    }
  });
});

describe('starter questions', () => {
  const q = (id: string) => STARTER_QUESTIONS.find((x) => x.id === id)!;

  it('clears other picks when an "only" option like Nothing is tapped', () => {
    expect(toggleAnswer(q('skip'), ['breath', 'cold'], 'none')).toEqual(['none']);
    expect(toggleAnswer(q('skip'), ['none'], 'eyes')).toEqual(['eyes']);
    expect(toggleAnswer(q('time'), ['short'], 'long')).toEqual(['long']);
  });

  it('gives a basic kit when everything is skipped, without Life Map (pinned already)', () => {
    const r = pickStarterKit({});
    expect(r.picks.length).toBeGreaterThanOrEqual(3);
    expect(r.picks.length).toBeLessThanOrEqual(5);
    expect(r.picks.map((p) => p.skillId)).not.toContain('map');
    expect(r.heavy).toBe(false);
  });

  it('picks urge skills for urges in the moment, and leaves out skipped ones', () => {
    const r = pickStarterKit({ need: ['urges'], when: ['now', 'after'], skip: ['breath'] });
    const ids = r.picks.map((p) => p.skillId);
    expect(ids).toContain('urge');
    expect(ids).toContain('chain');
    expect(ids).not.toContain('lx');
    expect(r.picks.find((p) => p.skillId === 'urge')!.reason).toBe('You said urges, and it works in the moment.');
  });

  it('never takes more than 2 skills from one section', () => {
    const r = pickStarterKit({ need: ['stress', 'big', 'urges'], when: ['now'], helps: ['body'] });
    const per = new Map<string, number>();
    for (const p of r.picks) {
      const shelf = getSkill(p.skillId)!.shelf;
      per.set(shelf, (per.get(shelf) ?? 0) + 1);
    }
    expect(Math.max(...per.values())).toBeLessThanOrEqual(2);
  });

  it('shows the 988 box more clearly for heavy answers', () => {
    expect(pickStarterKit({ need: ['low', 'urges'] }).heavy).toBe(true);
    expect(pickStarterKit({ need: ['stress', 'low', 'big', 'over'] }).heavy).toBe(true);
    expect(pickStarterKit({ need: ['stress', 'people'] }).heavy).toBe(false);
  });
});

describe('breathing paces', () => {
  it('builds custom paces inside the limits, with no hold when hold is 0', () => {
    expect(clampCustom({ in: 20, hold: -1, out: 1 })).toEqual({ in: 8, hold: 0, out: 3 });
    expect(phasesFor('custom', { in: 4, hold: 0, out: 6 }).map((p) => p.kind)).toEqual(['in', 'out']);
    expect(phasesFor('deep', { in: 4, hold: 0, out: 6 })).toEqual(PACES.deep.phases);
  });

  it('grows on in, tops up on the sigh sip, holds still, and shrinks on out', () => {
    expect(targetScale('in', 'std', 0.42)).toBe(1);
    expect(targetScale('in', 'sigh', 0.42)).toBe(0.9);
    expect(targetScale('sip', 'sigh', 0.9)).toBe(1.1);
    expect(targetScale('hold', 'deep', 1)).toBe(1);
    expect(targetScale('out', 'std', 1)).toBe(0.42);
  });
});
