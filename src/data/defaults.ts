import type { DailyLog, DailyLogFields, Rating, UserSettings } from './types';

/** Bump this when the shape of stored records changes, and add a migration. */
export const SCHEMA_VERSION = 1;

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
  };
}
