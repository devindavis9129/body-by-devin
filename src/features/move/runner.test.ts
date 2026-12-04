import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data, type RunSession } from '../../data';
import { saveRun, setRunnerWeek } from './data';
import {
  PLAN,
  describeSession,
  extraRunFor,
  loadCheck,
  phaseAt,
  runSeconds,
  sessionPhases,
  totalSeconds,
  weekStatus,
} from './runner';

const run = (p: Partial<RunSession>): RunSession => ({
  id: Math.random().toString(), userId: 'u', createdAt: p.date ?? '', updatedAt: '', date: '2026-12-04',
  week: 1, session: 1, mode: 'run', plannedMinutes: 30, minutes: 30, completed: true, effort: 'okay', sore: [], ...p,
});

describe('runner plan', () => {
  it('has 9 weeks of 3 runs that build up to 30 minutes of running without stopping', () => {
    expect(PLAN).toHaveLength(9);
    PLAN.forEach((w) => expect(w).toHaveLength(3));
    const last = sessionPhases(9, 3);
    expect(last.map((p) => p.kind)).toEqual(['warmup', 'run', 'cooldown']);
    expect(last[1].seconds).toBe(30 * 60);
  });

  it('never shortens the longest run from one session to the next, and stays under 45 minutes', () => {
    let prev = 0;
    const longest = (ps: ReturnType<typeof sessionPhases>) => Math.max(...ps.filter((p) => p.kind === 'run').map((p) => p.seconds));
    for (let w = 1; w <= 9; w++) {
      for (let s = 1; s <= 3; s++) {
        const phases = sessionPhases(w, s);
        expect(longest(phases), `week ${w} run ${s}`).toBeGreaterThanOrEqual(prev);
        expect(runSeconds(phases)).toBeGreaterThanOrEqual(8 * 60);
        expect(totalSeconds(phases)).toBeLessThanOrEqual(45 * 60);
        expect(phases[0]).toEqual({ kind: 'warmup', seconds: 300 });
        expect(phases.at(-1)).toEqual({ kind: 'cooldown', seconds: 300 });
        prev = longest(phases);
      }
    }
  });

  it('describes sessions in plain words', () => {
    expect(describeSession(1, 1)).toBe('Run 1 min, walk 1.5 min, 8 times');
    expect(describeSession(7, 1)).toBe('Run 20 min');
    expect(describeSession(1, 1, 'elliptical')).toBe('Push 1 min, easy 1.5 min, 8 times');
  });

  it('knows which phase a moment falls in', () => {
    const phases = sessionPhases(1, 1);
    expect(phaseAt(phases, 0)).toEqual({ index: 0, left: 300, done: false });
    expect(phaseAt(phases, 330)).toEqual({ index: 1, left: 30, done: false });
    expect(phaseAt(phases, totalSeconds(phases)).done).toBe(true);
  });
});

describe('runner progress', () => {
  const runner = { week: 2, since: '2026-12-01' };

  it('counts plan runs done this week and finds the next one', () => {
    const s = weekStatus([run({ week: 2, session: 1, date: '2026-12-01' }), run({ week: 2, session: null }), run({ week: 1, session: 2 })], runner);
    expect(s).toMatchObject({ done: [1], next: 2, advice: null });
  });

  it('suggests repeating a week that felt hard, and moving on otherwise', () => {
    const easy = [1, 2, 3].map((n) => run({ week: 2, session: n }));
    expect(weekStatus(easy, runner).advice).toBe('move-on');
    const hard = [run({ week: 2, session: 1, effort: 'hard' }), run({ week: 2, session: 2, effort: 'hard' }), run({ week: 2, session: 3 })];
    expect(weekStatus(hard, runner).advice).toBe('repeat');
    // Repeating starts the count over.
    expect(weekStatus(hard, { week: 2, since: '2026-12-05' }).next).toBe(1);
  });

  it('makes extra runs repeat something easier', () => {
    expect(extraRunFor({ week: 3, done: [], next: 1, hardCount: 0, advice: null })).toEqual({ week: 2, session: 3 });
    expect(extraRunFor({ week: 3, done: [1, 2], next: 3, hardCount: 0, advice: null })).toEqual({ week: 3, session: 1 });
    expect(extraRunFor({ week: 1, done: [], next: 1, hardCount: 0, advice: null })).toEqual({ week: 1, session: 1 });
  });

  it('flags too much running and suggests the elliptical for sore knees', () => {
    const many = ['2026-12-04', '2026-12-03', '2026-12-02', '2026-12-01', '2026-11-30'].map((date) => run({ date }));
    expect(loadCheck(many, '2026-12-05').notes.join(' ')).toMatch(/5 runs in the last 7 days/);
    const hard = [run({ date: '2026-12-03', effort: 'hard', sore: ['knees'] }), run({ date: '2026-12-01', effort: 'hard' })];
    const check = loadCheck(hard, '2026-12-04');
    expect(check.notes.join(' ')).toMatch(/last 2 runs felt hard/);
    expect(check.notes.join(' ')).toMatch(/ran yesterday/);
    expect(check.suggestElliptical).toBe(true);
    expect(loadCheck([], '2026-12-04', true).suggestElliptical).toBe(true);
    expect(loadCheck([], '2026-12-04')).toEqual({ notes: [], suggestElliptical: false });
  });

  it('saves runs, logs them to Today, and backs them up', async () => {
    await setRunnerWeek(1, '2026-12-04');
    expect((await data.getMovementPrefs())?.runner).toEqual({ week: 1, since: '2026-12-04' });
    await saveRun({ date: '2026-12-04', week: 1, session: 1, mode: 'elliptical', plannedMinutes: 30, minutes: 28, completed: false, effort: 'hard', sore: ['knees'] });
    expect(await data.listRunSessions()).toHaveLength(1);
    expect((await data.listMovementEntries())[0]).toMatchObject({ type: 'cardio', activity: 'Elliptical', minutes: 28 });
    expect((await data.exportAll()).data.runSessions).toHaveLength(1);
  });
});
