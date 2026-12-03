/**
 * Shared plumbing for every outside data service (USDA, Open Food Facts, wger).
 *
 * Rules:
 * - Screens never call fetch() or these APIs directly. They call a service.
 * - Services never touch IndexedDB directly. They save through the data layer
 *   (DataStore.getCached / putCached), so every cached record has a userId.
 * - Only sources with canFetchData = true in src/content/sources.ts may have a service.
 */
import type { DataStore } from '../data/store';
import { getSource } from '../content/sources';

export interface ServiceDeps {
  store: DataStore;
  /** Swappable so tests can fake the network. */
  fetch: typeof fetch;
  /** Swappable clock for tests. */
  now?: () => number;
  /** Pause before retrying a busy server (default 1.5 s). Tests set this to 0. */
  retryDelayMs?: number;
}

export type ServiceErrorKind =
  | 'offline'
  | 'not-found'
  | 'rate-limited'
  | 'missing-key'
  | 'bad-response';

/** Errors with a plain-language message that's safe to show in the app. */
export class ServiceError extends Error {
  readonly kind: ServiceErrorKind;
  constructor(kind: ServiceErrorKind, message: string) {
    super(message);
    this.name = 'ServiceError';
    this.kind = kind;
  }
}

const BUSY = new Set([502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/**
 * Counts requests in a rolling time window, saved through the data layer so
 * the count survives closing the app. tryTake() returns false when the limit
 * is reached.
 */
export function createRateLimiter(opts: {
  deps: ServiceDeps;
  sourceId: string;
  /** Tells apart several limits for one source, e.g. "search" and "product". */
  name: string;
  max: number;
  windowMs: number;
}) {
  const key = `ratelimit:${opts.sourceId}:${opts.name}`;
  const now = () => (opts.deps.now ?? Date.now)();
  // Chain calls so two quick requests can't both read the same old count.
  let queue: Promise<unknown> = Promise.resolve();

  async function take(): Promise<boolean> {
    const t = now();
    const cached = await opts.deps.store.getCached<number[]>(key);
    const recent = (cached?.payload ?? []).filter((ts) => ts > t - opts.windowMs);
    if (recent.length >= opts.max) return false;
    recent.push(t);
    await opts.deps.store.putCached({
      key,
      sourceId: opts.sourceId,
      payload: recent,
      ttlMs: opts.windowMs,
    });
    return true;
  }

  return {
    tryTake(): Promise<boolean> {
      const next = queue.then(take, take);
      queue = next.catch(() => undefined);
      return next;
    },
  };
}

/**
 * Get JSON from a source, using the saved copy when it's fresh.
 * If the network fails or the limit is hit, falls back to an older saved copy.
 * `parse` turns the raw reply into the app's own shape; that's what gets saved.
 */
export async function cachedFetch<T>(opts: {
  deps: ServiceDeps;
  sourceId: string;
  key: string;
  /** A function is called only when a real request is needed (and may throw, e.g. missing key). */
  url: string | (() => string);
  ttlMs: number;
  parse: (json: unknown) => T;
  limiters?: { tryTake(): Promise<boolean> }[];
  init?: RequestInit;
}): Promise<T> {
  const { deps, sourceId, key } = opts;
  const source = getSource(sourceId);
  if (!source?.canFetchData) {
    throw new Error(`Source "${sourceId}" is not allowed to fetch data (see src/content/sources.ts).`);
  }
  const now = (deps.now ?? Date.now)();
  const cached = await deps.store.getCached<T>(key);
  if (cached && cached.expiresAt > now) return cached.payload;

  let url: string;
  try {
    url = typeof opts.url === 'function' ? opts.url() : opts.url;
  } catch (err) {
    if (cached) return cached.payload;
    throw err;
  }

  for (const limiter of opts.limiters ?? []) {
    if (!(await limiter.tryTake())) {
      if (cached) return cached.payload;
      throw new ServiceError(
        'rate-limited',
        `We've asked ${source.shortName} for a lot of data recently. Try again in a little while.`,
      );
    }
  }

  const request = () =>
    deps.fetch(url, { ...opts.init, headers: { Accept: 'application/json', ...opts.init?.headers } });
  let response: Response;
  try {
    response = await request();
    // Busy servers (502/503/504) often answer on a second try. Open Food Facts' search does this a lot.
    if (BUSY.has(response.status)) {
      await sleep(deps.retryDelayMs ?? 1500);
      response = await request();
    }
  } catch {
    if (cached) return cached.payload;
    throw new ServiceError('offline', `Couldn't reach ${source.shortName}. Check your connection and try again.`);
  }

  if (!response.ok) {
    if (cached) return cached.payload;
    if (BUSY.has(response.status)) {
      throw new ServiceError('bad-response', `${source.shortName} is busy right now. Try again in a minute.`);
    }
    if (response.status === 404) {
      throw new ServiceError('not-found', `${source.shortName} doesn't have that one.`);
    }
    if (response.status === 429) {
      throw new ServiceError('rate-limited', `${source.shortName} is busy right now. Try again in a little while.`);
    }
    if (response.status === 401 || response.status === 403) {
      throw new ServiceError('missing-key', `${source.shortName} turned down the request. The app's access key may be missing or wrong.`);
    }
    throw new ServiceError('bad-response', `${source.shortName} had a problem (${response.status}). Try again later.`);
  }

  let value: T;
  try {
    value = opts.parse(await response.json());
  } catch (err) {
    if (err instanceof ServiceError) throw err;
    if (cached) return cached.payload;
    throw new ServiceError('bad-response', `Got an answer from ${source.shortName} the app couldn't read.`);
  }
  await deps.store.putCached({ key, sourceId, payload: value, ttlMs: opts.ttlMs });
  return value;
}

// ---------- Small parsing helpers (outside data is never trusted) ----------

export function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
}

export function num(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

export function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

/** Turn an HTML snippet into plain text, so outside HTML is never rendered as code. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*(br|\/p|\/li|\/h\d)\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/** Nutrients per 100 g, shared by USDA and Open Food Facts. null = not listed. */
export interface NutrientsPer100g {
  energyKcal: number | null;
  proteinG: number | null;
  fiberG: number | null;
  carbsG: number | null;
  sugarsG: number | null;
  fatG: number | null;
  sodiumMg: number | null;
}
