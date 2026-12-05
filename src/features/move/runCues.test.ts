import { describe, expect, it } from 'vitest';
import { upcomingCues } from './useRunTimer';
import type { Phase } from './runner';

const phases: Phase[] = [
  { kind: 'warmup', seconds: 300 },
  { kind: 'run', seconds: 90 },
  { kind: 'walk', seconds: 120 },
  { kind: 'cooldown', seconds: 300 },
];

describe('upcomingCues', () => {
  it('lists every switch still to come, then done', () => {
    const cues = upcomingCues(phases, 'run', 0, 1_000_000);
    expect(cues.map((c) => [c.title, c.body, (c.at - 1_000_000) / 1000])).toEqual([
      ['Run', 'For 1:30', 300],
      ['Walk', 'For 2:00', 390],
      ['Cool-down walk', 'For 5:00', 510],
      ['Done. Nice work.', 'Open the app to log how it felt.', 810],
    ]);
  });

  it('skips switches already passed', () => {
    const cues = upcomingCues(phases, 'elliptical', 400, 0);
    expect(cues.map((c) => c.title)).toEqual(['Easy cool-down', 'Done. Nice work.']);
    expect(cues[0].at).toBe(110_000);
  });
});
