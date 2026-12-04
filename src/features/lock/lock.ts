// The optional 4-digit PIN that locks the whole app (Devin, Dec 4).
// Kept in this browser's local storage, NOT in backups: restoring a backup never brings
// back an old PIN, and "forgot my PIN" can always be fixed by erasing and restoring.
// The PIN itself is never stored, only a salted SHA-256 hash of it.

export type LockAfter = 0 | 60 | 300;
export interface LockConfig {
  hash: string;
  salt: string;
  /** Seconds away from the app before it locks again. */
  after: LockAfter;
  /** Face ID or fingerprint (phone app only, for later). */
  bio: boolean;
}
export interface Tries {
  bad: number;
  /** Epoch ms until which the keypad is paused. */
  until: number;
}

const KEY = 'bbd-lock';
const TRIES = 'bbd-lock-tries';
const CHANGE = 'bbd-lock-change';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown): void {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage can be blocked (private mode). The lock just stays off.
  }
}

export function getLock(): LockConfig | null {
  const c = read<LockConfig>(KEY);
  if (!c || typeof c.hash !== 'string' || typeof c.salt !== 'string') return null;
  const after: LockAfter = c.after === 0 || c.after === 300 ? c.after : 60;
  return { hash: c.hash, salt: c.salt, after, bio: c.bio === true };
}
export function setLock(c: LockConfig | null): void {
  write(KEY, c);
  if (!c) write(TRIES, null);
  window.dispatchEvent(new Event(CHANGE));
}
/** Ask the lock screen to show now ("Lock now"). */
export function lockNow(): void {
  window.dispatchEvent(new Event(`${CHANGE}:now`));
}
export const onLockChange = (fn: () => void) => {
  window.addEventListener(CHANGE, fn);
  return () => window.removeEventListener(CHANGE, fn);
};
export const onLockNow = (fn: () => void) => {
  window.addEventListener(`${CHANGE}:now`, fn);
  return () => window.removeEventListener(`${CHANGE}:now`, fn);
};

export const isPin = (p: string) => /^\d{4}$/.test(p);

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function newSalt(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return hex(a.buffer);
}
export async function hashPin(pin: string, salt: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pin}`)));
}
export async function makeLock(pin: string, after: LockAfter = 60): Promise<LockConfig> {
  const salt = newSalt();
  return { hash: await hashPin(pin, salt), salt, after, bio: false };
}
export async function checkPin(pin: string, c: LockConfig): Promise<boolean> {
  return (await hashPin(pin, c.salt)) === c.hash;
}

// ---------- Wrong tries ----------
export function getTries(): Tries {
  return read<Tries>(TRIES) ?? { bad: 0, until: 0 };
}
/** After every 5 wrong tries: 30 seconds, then 60, 120... */
export function afterWrong(t: Tries, now: number): Tries {
  const bad = t.bad + 1;
  return { bad, until: bad % 5 === 0 ? now + 30000 * 2 ** (bad / 5 - 1) : t.until };
}
export function saveTries(t: Tries | null): void {
  write(TRIES, t);
}

/** Lock again after being away at least `after` seconds. */
export const shouldRelock = (hiddenAt: number, now: number, after: LockAfter) => now - hiddenAt >= after * 1000;
