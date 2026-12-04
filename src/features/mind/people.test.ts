import { describe, expect, it } from 'vitest';
import { attackWords, buildScript, sorryCount } from './people';
import { emptyLifeMap, towardCount, towardInbox, weekKey } from './lifemap';
import type { MindSession } from '../../data';

describe('plan a conversation', () => {
  it('builds the text in order: validate, describe, express, assert, reinforce, question', () => {
    expect(
      buildScript({
        validate: "I get that you've been slammed at work",
        describe: 'The dishes have been in the sink since Monday.',
        feelings: ['frustrated'],
        feelOwn: '',
        assertType: 'asking for',
        assert: 'us to take turns each night',
        reinforce: "That way neither of us comes home to a mess",
        question: 'What would work for you',
      }),
    ).toBe(
      "I get that you've been slammed at work. The dishes have been in the sink since Monday. I feel frustrated. I'm asking for us to take turns each night. That way neither of us comes home to a mess. What would work for you?",
    );
  });

  it('spots attack words and extra apologies', () => {
    expect(attackWords('You never help and you always leave it')).toEqual(expect.arrayContaining(['never', 'always', 'you never', 'you always']));
    expect(attackWords('Can we take turns?')).toEqual([]);
    expect(sorryCount("Sorry, I'm so sorry to ask")).toBe(2);
  });
});

describe('life map', () => {
  const s = (p: Partial<MindSession>): MindSession =>
    ({ id: Math.random().toString(), userId: 'u', createdAt: '', updatedAt: '', date: '2026-12-02', skillId: 'solve', minutes: 1, completed: true, helped: null, feelings: [], note: '', details: {}, ...p }) as MindSession;

  it('weeks start on Monday', () => {
    expect(weekKey(new Date(2026, 11, 4))).toBe('2026-11-30');
    expect(weekKey(new Date(2026, 10, 30))).toBe('2026-11-30');
    expect(weekKey(new Date(2026, 11, 6))).toBe('2026-11-30');
  });

  it('collects toward moves from other skills, skipping ones already on the map or waved off', () => {
    const map = { ...emptyLifeMap(), toward: [{ text: 'Call mom', source: 'Mine' }], dismissed: ['Drink water'] };
    const inbox = towardInbox(
      [
        s({ skillId: 'solve', note: 'Problem: dishes\nDoing: Talk to them' }),
        s({ skillId: 'opp', note: 'Instead: Call mom', details: { level: 'values' } }),
        s({ skillId: 'opp', note: 'Instead: Wait 20 minutes first.', details: { level: 'less' } }),
        s({ skillId: 'da', note: 'Drink water' }),
        s({ skillId: 'abc', details: { part: 'A', pick: 'Music' } }),
        s({ skillId: 'solve', note: 'Doing: Never finished', completed: false }),
      ],
      map,
    );
    expect(inbox).toEqual([
      { text: 'Talk to them', source: 'Solve it' },
      { text: 'Music', source: 'ABC' },
    ]);
  });

  it('counts toward moves in a week, plus the checked-off weekly move', () => {
    const map = { ...emptyLifeMap(), weeks: { '2026-11-30': { move: 'Call mom', done: true, feel: '' as const } } };
    const list = [s({ date: '2026-12-01' }), s({ date: '2026-12-08' }), s({ skillId: 'lx', date: '2026-12-02' })];
    expect(towardCount(list, map, '2026-11-30')).toBe(2);
  });
});
