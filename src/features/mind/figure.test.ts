import { describe, expect, it } from 'vitest';
import { TRAPS, fixesFor, flagWords, lowerFirst, solveScore, unhookLayers, factSteps, involvesSomeone } from './figure';

describe('thought record', () => {
  it('has 10 traps, each with a definition, example and try line', () => {
    expect(TRAPS).toHaveLength(10);
    for (const t of TRAPS) expect(t.def && t.example && t.tryLine).toBeTruthy();
  });

  it('unhooks in three layers and keeps "I" capitalized', () => {
    expect(lowerFirst("I'm going to get fired.")).toBe("I'm going to get fired.");
    expect(lowerFirst('Nobody likes me')).toBe('nobody likes me');
    expect(unhookLayers('Nobody likes me')).toEqual([
      'Nobody likes me',
      "I'm having the thought that nobody likes me",
      "I notice I'm having the thought that nobody likes me",
    ]);
  });
});

describe('check the facts', () => {
  it('flags judgment words a camera could not see, as whole words only', () => {
    expect(flagWords('She was rude and never texts back')).toEqual(['never', 'rude']);
    expect(flagWords("He doesn’t care")).toEqual(["doesn't care"]);
    expect(flagWords('She didn\'t text back for 4 hours.')).toEqual([]);
    expect(flagWords('crude')).toEqual([]);
  });

  it('asks 3 questions in quick and 5 in full', () => {
    expect(factSteps('quick')).toHaveLength(3);
    expect(factSteps('full')).toHaveLength(5);
  });
});

describe('solve it', () => {
  it('lets a harder option that fits your values beat an easy one that does not', () => {
    const easy = solveScore({ text: 'a', effort: 'easy', payoff: 'little', values: 'no' });
    const hard = solveScore({ text: 'b', effort: 'hard', payoff: 'lot', values: 'yes' });
    expect(hard).toBeGreaterThan(easy);
    expect(involvesSomeone('Talk to them')).toBe(true);
    expect(involvesSomeone('Wait and see')).toBe(false);
  });
});

describe('chain analysis', () => {
  it('only suggests skills that are built', () => {
    expect(fixesFor('thought', new Set(['tr', 'da']))).toEqual(['tr', 'da']);
    expect(fixesFor('feeling', new Set(['lx']))).toEqual(['lx']);
    expect(fixesFor('beh', new Set(['tr']))).toEqual([]);
  });
});
