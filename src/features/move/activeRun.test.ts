import { beforeEach, describe, expect, it } from 'vitest';
import { clearActiveRun, loadActiveRun, saveActiveRun } from './activeRun';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  globalThis.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  } as Storage;
});

describe('run in progress survives the app closing', () => {
  const run = { url: '/move/run/go?week=2&session=1&mode=run', status: 'running' as const, clock: { startedAt: 1_000_000, pausedAt: 0, pausedTotal: 0 }, voice: true };

  it('comes back after a reopen', () => {
    saveActiveRun(run);
    expect(loadActiveRun(1_000_000 + 10 * 60_000)).toEqual(run);
  });
  it('drops a leftover more than 4 hours old', () => {
    saveActiveRun(run);
    expect(loadActiveRun(1_000_000 + 5 * 60 * 60_000)).toBeNull();
    expect(mem.size).toBe(0);
  });
  it('clears once the run is saved or left', () => {
    saveActiveRun(run);
    clearActiveRun();
    expect(loadActiveRun(1_000_001)).toBeNull();
  });
});
