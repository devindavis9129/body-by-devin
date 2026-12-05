import { describe, expect, it } from 'vitest';
import { readTyped } from './textCheck';

const SAT = new Date(2026, 11, 5, 10); // Saturday

describe('typing into the body map', () => {
  it('reads a part, a feeling, a level and timing', () => {
    expect(readTyped("My hip's been really tight since Tuesday", SAT)).toEqual([
      { target: { zone: 'hips' }, fine: false, feel: { stiff: 'bad' }, followUps: { long: 1 } },
    ]);
  });

  it('splits two things and shares a feeling across "and"', () => {
    const out = readTyped('hip and lower back are a little stiff, left knee hurts when I walk', SAT);
    expect(out.map((i) => i.target)).toEqual([{ zone: 'hips' }, { zone: 'back' }, { spot: 'knees' }]);
    expect(out[0].feel).toEqual({ stiff: 'mild' });
    expect(out[1].feel).toEqual({ stiff: 'mild' });
    expect(out[2]).toMatchObject({ feel: { pain: 'moderate' }, followUps: { move: 1 } });
  });

  it('picks the right part for "back of my thigh"', () => {
    expect(readTyped('back of my thigh is sore', SAT)[0].target).toEqual({ zone: 'hamstrings' });
  });

  it('follow-ups only when it is pain or bad', () => {
    expect(readTyped('shoulder is sore today', SAT)[0].followUps).toEqual({});
    expect(readTyped('sharp pain in my shoulder, some tingling, for a few days', SAT)[0].followUps).toEqual({ kind: 1, long: 1, nerve: 1 });
  });

  it('fine, and nothing recognized', () => {
    expect(readTyped('neck feels fine now', SAT)[0]).toMatchObject({ target: { zone: 'neck' }, fine: true, feel: {} });
    expect(readTyped('long day at work', SAT)).toEqual([]);
  });
});
