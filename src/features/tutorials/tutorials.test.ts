import { expect, it } from 'vitest';
import { normalizeSettings } from '../../data/defaults';
import { pendingTutorial, TUTORIALS } from './tutorials';

it('has one tutorial per tab and no more than 3 steps each', () => {
  expect(TUTORIALS.map((t) => t.path).sort()).toEqual(
    ['/food', '/mind', '/move', '/reminders', '/today', '/trends'],
  );
  for (const t of TUTORIALS) expect(t.steps.length).toBeLessThanOrEqual(3);
});

it('shows only on the exact tab path, and only until seen', () => {
  expect(pendingTutorial('/food', {})?.id).toBe('food');
  expect(pendingTutorial('/food/saved', {})).toBeNull();
  expect(pendingTutorial('/food', { food: '2026-12-05T20:00:00Z' })).toBeNull();
  expect(pendingTutorial('/settings', {})).toBeNull();
});

it('keeps seen flags through a backup restore and drops junk', () => {
  const s = normalizeSettings({ tutorialsSeen: { today: '2026-12-05T20:00:00Z', bad: 3 } }, 'u');
  expect(s.tutorialsSeen).toEqual({ today: '2026-12-05T20:00:00Z' });
  expect(normalizeSettings({}, 'u').tutorialsSeen).toEqual({});
});
