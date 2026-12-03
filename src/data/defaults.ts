import type {
  BodyCheckIn,
  DailyLog,
  DailyLogFields,
  Feeling,
  FollowUpKey,
  GoalPrefsRecord,
  Level,
  QuoteDayRecord,
  QuoteFavoriteRecord,
  QuotePrefsRecord,
  Rating,
  UserSettings,
  WorkoutRecord,
  ZoneId,
} from './types';

/** Bump this when the shape of stored records changes, and add a migration. */
export const SCHEMA_VERSION = 4;

/** The only user for now. Replaced by a real account id once logins exist. */
export const LOCAL_USER_ID = 'local-user';

/** A common general starting point. Changeable in Settings. */
export const DEFAULT_WATER_GOAL_CUPS = 8;

export function emptyDailyLogFields(): DailyLogFields {
  return {
    sleepHours: null,
    cpapHours: null,
    meals: '',
    waterCups: 0,
    movementMinutes: null,
    movementWhat: '',
    wins: '',
    notes: '',
    focus: '',
    bloat: null,
    stiffness: null,
    mood: null,
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function asNumberOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function asRating(v: unknown): Rating | null {
  return v === 1 || v === 2 || v === 3 || v === 4 || v === 5 ? v : null;
}

/**
 * Fill in any missing or malformed fields with safe defaults.
 * Used when reading imported data, so older or partial records still load.
 */
export function normalizeDailyLog(raw: Record<string, unknown>, userId: string): DailyLog {
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date: asString(raw.date),
    sleepHours: asNumberOrNull(raw.sleepHours),
    cpapHours: asNumberOrNull(raw.cpapHours),
    meals: asString(raw.meals),
    waterCups: asNumberOrNull(raw.waterCups) ?? 0,
    movementMinutes: asNumberOrNull(raw.movementMinutes),
    movementWhat: asString(raw.movementWhat),
    wins: asString(raw.wins),
    notes: asString(raw.notes),
    focus: asString(raw.focus),
    bloat: asRating(raw.bloat),
    stiffness: asRating(raw.stiffness),
    mood: asRating(raw.mood),
  };
}

export function settingsId(userId: string): string {
  return `settings:${userId}`;
}

export function defaultSettings(userId: string): UserSettings {
  const now = new Date().toISOString();
  return {
    id: settingsId(userId),
    userId,
    createdAt: now,
    updatedAt: now,
    onboardedAt: null,
    waterGoalCups: DEFAULT_WATER_GOAL_CUPS,
    theme: 'system',
    bodyMapBuild: 'm',
  };
}

export function normalizeSettings(raw: Record<string, unknown>, userId: string): UserSettings {
  const base = defaultSettings(userId);
  const theme = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'system';
  const goal = asNumberOrNull(raw.waterGoalCups);
  return {
    ...base,
    createdAt: asString(raw.createdAt) || base.createdAt,
    updatedAt: asString(raw.updatedAt) || base.updatedAt,
    onboardedAt: asString(raw.onboardedAt) || null,
    waterGoalCups: goal && goal > 0 ? goal : base.waterGoalCups,
    theme,
    bodyMapBuild: raw.bodyMapBuild === 'f' ? 'f' : 'm',
  };
}

// ---------- Body Map ----------

export const ZONE_ID_LIST: readonly ZoneId[] = [
  'neck', 'shoulders', 'chest', 'arms', 'back', 'core',
  'hips', 'glutes', 'quads', 'hamstrings', 'calves',
];
const FEELINGS: readonly Feeling[] = ['stiff', 'sore', 'pain'];
const LEVELS: readonly Level[] = ['mild', 'moderate', 'bad'];
const FOLLOW_UP_KEYS: readonly FollowUpKey[] = ['kind', 'where', 'long', 'move', 'nerve'];

const isZone = (v: unknown): v is ZoneId => ZONE_ID_LIST.includes(v as ZoneId);
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function bodyCheckInId(userId: string, date: string, zone: ZoneId): string {
  return `${userId}:${date}:${zone}`;
}

/** Clean up an imported body check-in. Returns null if it can't be used. */
export function normalizeBodyCheckIn(raw: Record<string, unknown>, userId: string): BodyCheckIn | null {
  const date = asString(raw.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isZone(raw.zone)) return null;
  const feel: BodyCheckIn['feel'] = {};
  if (isRecord(raw.feel)) {
    for (const f of FEELINGS) {
      const lvl = raw.feel[f];
      if (LEVELS.includes(lvl as Level)) feel[f] = lvl as Level;
    }
  }
  const followUps: BodyCheckIn['followUps'] = {};
  if (isRecord(raw.followUps)) {
    for (const k of FOLLOW_UP_KEYS) {
      const v = asNumberOrNull(raw.followUps[k]);
      if (v !== null && v >= 0) followUps[k] = Math.floor(v);
    }
  }
  const now = new Date().toISOString();
  return {
    id: bodyCheckInId(userId, date, raw.zone),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    zone: raw.zone,
    fine: raw.fine === true,
    feel,
    followUps,
    savedAt: asString(raw.savedAt) || now,
  };
}

/** Clean up an imported workout. Returns null if it can't be used. */
export function normalizeWorkout(raw: Record<string, unknown>, userId: string): WorkoutRecord | null {
  const date = asString(raw.date);
  const zones = Array.isArray(raw.zones) ? raw.zones.filter(isZone) : [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || zones.length === 0) return null;
  const now = new Date().toISOString();
  const intensity =
    raw.intensity === 'light' || raw.intensity === 'moderate' || raw.intensity === 'hard'
      ? raw.intensity
      : undefined;
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    zones,
    ...(intensity ? { intensity } : {}),
    source: asString(raw.source) || 'import',
  };
}

// ---------- Daily Quote ----------

export function quotePrefsId(userId: string): string {
  return `quotePrefs:${userId}`;
}

export function quoteDayId(userId: string, date: string): string {
  return `${userId}:${date}`;
}

export function quoteFavoriteId(userId: string, quoteId: string): string {
  return `${userId}:${quoteId}`;
}

const stringList = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x !== ''))] : [];

/** Clean up imported quote preferences. Returns null if it can't be used. */
export function normalizeQuotePrefs(raw: Record<string, unknown>, userId: string): QuotePrefsRecord | null {
  const interests = stringList(raw.interests);
  if (interests.length === 0) return null;
  const now = new Date().toISOString();
  return {
    id: quotePrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    interests,
    faiths: stringList(raw.faiths),
    rotation: 'even',
  };
}

/** Clean up an imported quote day. Returns null if it can't be used. */
export function normalizeQuoteDay(raw: Record<string, unknown>, userId: string): QuoteDayRecord | null {
  const date = asString(raw.date);
  const quoteId = asString(raw.quoteId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !quoteId) return null;
  const skips = asNumberOrNull(raw.skips);
  const now = new Date().toISOString();
  return {
    id: quoteDayId(userId, date),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    quoteId,
    skips: skips !== null && skips >= 0 ? Math.floor(skips) : 0,
  };
}

/** Clean up an imported favorite. Returns null if it can't be used. */
export function normalizeQuoteFavorite(
  raw: Record<string, unknown>,
  userId: string,
): QuoteFavoriteRecord | null {
  const quoteId = asString(raw.quoteId);
  if (!quoteId) return null;
  const now = new Date().toISOString();
  return {
    id: quoteFavoriteId(userId, quoteId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    quoteId,
  };
}

// ---------- Goals ----------

export function goalPrefsId(userId: string): string {
  return `goalPrefs:${userId}`;
}

/** Clean up imported goal picks. Returns null if it can't be used. */
export function normalizeGoalPrefs(raw: Record<string, unknown>, userId: string): GoalPrefsRecord | null {
  if (!Array.isArray(raw.goals)) return null;
  const now = new Date().toISOString();
  return {
    id: goalPrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    goals: stringList(raw.goals),
  };
}
