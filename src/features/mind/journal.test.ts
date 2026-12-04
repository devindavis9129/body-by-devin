import { describe, expect, it } from 'vitest';
import { PROMPT_GROUPS, nextPrompt, sessionCard } from './journal';
import type { MindSession } from '../../data';

describe('journal', () => {
  it('gives a different prompt from the same group', () => {
    const first = PROMPT_GROUPS.Gratitude[0];
    const next = nextPrompt('Gratitude', first, () => 0);
    expect(next).not.toBe(first);
    expect(PROMPT_GROUPS.Gratitude).toContain(next);
  });

  it('shows skill sessions as cards, with what was typed or what was done', () => {
    const base = { id: '1', userId: 'u', createdAt: '', updatedAt: '', date: '2026-12-04', minutes: 1, helped: null, feelings: [], details: {} } as const;
    expect(sessionCard({ ...base, skillId: 'tr', completed: true, note: 'Hot thought: x' } as MindSession)).toEqual({ title: 'Thought record', text: 'Hot thought: x' });
    expect(sessionCard({ ...base, skillId: 'lx', completed: false, note: '' } as MindSession)).toEqual({ title: 'Long-exhale breathing', text: 'Did part of Long-exhale breathing.' });
    expect(sessionCard({ ...base, skillId: 'nope', completed: true, note: '' } as MindSession)).toBeNull();
  });
});
