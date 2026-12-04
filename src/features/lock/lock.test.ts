import { describe, expect, it } from 'vitest';
import { afterWrong, checkPin, isPin, makeLock, shouldRelock } from './lock';

describe('PIN lock', () => {
  it('stores a salted hash, never the PIN, and checks it', async () => {
    const c = await makeLock('4821');
    expect(JSON.stringify(c)).not.toContain('4821');
    expect(c.hash).toHaveLength(64);
    expect(await checkPin('4821', c)).toBe(true);
    expect(await checkPin('4812', c)).toBe(false);
    const c2 = await makeLock('4821');
    expect(c2.hash).not.toBe(c.hash);
  });

  it('only takes 4 digits', () => {
    expect(isPin('1234')).toBe(true);
    expect(isPin('123')).toBe(false);
    expect(isPin('12a4')).toBe(false);
  });

  it('pauses the keypad after every 5 wrong tries, 30 seconds and then doubling', () => {
    let t = { bad: 0, until: 0 };
    for (let i = 0; i < 4; i++) t = afterWrong(t, 1000);
    expect(t.until).toBe(0);
    t = afterWrong(t, 1000);
    expect(t).toEqual({ bad: 5, until: 31000 });
    for (let i = 0; i < 5; i++) t = afterWrong(t, 50000);
    expect(t).toEqual({ bad: 10, until: 110000 });
  });

  it('locks again only after the chosen time away', () => {
    expect(shouldRelock(0, 59000, 60)).toBe(false);
    expect(shouldRelock(0, 60000, 60)).toBe(true);
    expect(shouldRelock(0, 1, 0)).toBe(true);
  });
});
