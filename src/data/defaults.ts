import type {
  BodyCheckIn,
  DailyLog,
  DailyLogFields,
  FeelItemId,
  FeelUpdate,
  SleepFactor,
  SickDay,
  ChronicEntry,
  AreaPart,
  SickSymptom,
  GutTag,
  Feeling,
  FollowUpKey,
  GoalPrefsRecord,
  WaterDay,
  WaterSettingsRecord,
  Level,
  BodyPartId,
  MovementEntry,
  LiftLog,
  MovementPrefsRecord,
  DayLevel,
  WorkoutEquipment,
  SavedWorkout,
  RunSession,
  RunSoreSpot,
  MindPrefsRecord,
  MindSession,
  MindHelped,
  MindDetails,
  LifeMap,
  JournalEntry,
  Reminder,
  ReminderLogEntry,
  ReminderPrefsRecord,
  ReminderSchedule,
  MealEntry,
  MealFeel,
  SavedMeal,
  FoodPrefsRecord,
  QuoteDayRecord,
  QuoteFavoriteRecord,
  QuotePrefsRecord,
  Rating,
  SpotCheckIn,
  SpotId,
  UserSettings,
  WorkoutRecord,
  ZoneId,
} from './types';
import { SICK_SYMPTOM_IDS, SLEEP_FACTOR_IDS } from './types';

/** Bump this when the shape of stored records changes, and add a migration. */
export const SCHEMA_VERSION = 13;

/** The only user for now. Replaced by a real account id once logins exist. */
export const LOCAL_USER_ID = 'local-user';

/** A common general starting point. Changeable in Settings. */
export const DEFAULT_WATER_GOAL_CUPS = 8;

/** CDC: adults need 7 or more hours. Changeable under the Sleep goal's Adjust. */
export const DEFAULT_SLEEP_TARGET_HOURS = 7;

export function emptyDailyLogFields(): DailyLogFields {
  return {
    sleepHours: null,
    bedtime: '',
    wakeTime: '',
    sleepFactors: [],
    sick: null,
    chronic: {},
    cpapHours: null,
    meals: '',
    waterCups: 0,
    movementMinutes: null,
    movementWhat: '',
    wins: '',
    notes: '',
    focus: '',
    smartRead: {},
    bloat: null,
    stiffness: null,
    mood: null,
    feel: {},
    gutTags: [],
    feelUpdates: [],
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
    bedtime: asHHMM(raw.bedtime),
    wakeTime: asHHMM(raw.wakeTime),
    sleepFactors: Array.isArray(raw.sleepFactors)
      ? [...new Set(raw.sleepFactors.filter((f): f is SleepFactor => SLEEP_FACTOR_IDS.includes(f as SleepFactor)))]
      : [],
    sick: normalizeSick(raw.sick),
    chronic: normalizeChronic(raw.chronic),
    cpapHours: asNumberOrNull(raw.cpapHours),
    meals: asString(raw.meals),
    waterCups: asNumberOrNull(raw.waterCups) ?? 0,
    movementMinutes: asNumberOrNull(raw.movementMinutes),
    movementWhat: asString(raw.movementWhat),
    wins: asString(raw.wins),
    notes: asString(raw.notes),
    focus: asString(raw.focus),
    smartRead: isRecord(raw.smartRead)
      ? Object.fromEntries(Object.entries(raw.smartRead).filter(([, v]) => typeof v === 'string')) as Record<string, string>
      : {},
    bloat: asRating(raw.bloat),
    stiffness: asRating(raw.stiffness),
    mood: asRating(raw.mood),
    feel: asFeelScores(raw.feel),
    gutTags: asGutTags(raw.gutTags),
    feelUpdates: Array.isArray(raw.feelUpdates)
      ? raw.feelUpdates.filter(isRecord).map((u): FeelUpdate => {
          const out: FeelUpdate = { at: asString(u.at), scores: asFeelScores(u.scores) };
          if (Array.isArray(u.gutTags)) out.gutTags = asGutTags(u.gutTags);
          if (typeof u.note === 'string' && u.note) out.note = u.note;
          return out;
        })
      : [],
  };
}

export const FEEL_ITEM_IDS: readonly FeelItemId[] = [
  'mood', 'energy', 'stress', 'gut', 'sleep', 'motivation', 'focus', 'connection', 'stiffness',
];
export const GUT_TAG_IDS: readonly GutTag[] = ['bloated', 'gassy', 'upset'];

function asFeelScores(v: unknown): Partial<Record<FeelItemId, Rating>> {
  if (!isRecord(v)) return {};
  const out: Partial<Record<FeelItemId, Rating>> = {};
  for (const id of FEEL_ITEM_IDS) {
    const r = asRating(v[id]);
    if (r !== null) out[id] = r;
  }
  return out;
}

function asGutTags(v: unknown): GutTag[] {
  return Array.isArray(v) ? GUT_TAG_IDS.filter((t) => v.includes(t)) : [];
}

function asFeelItems(v: unknown): FeelItemId[] | null {
  if (!Array.isArray(v)) return null;
  return [...new Set(v)].filter((x): x is FeelItemId => FEEL_ITEM_IDS.includes(x as FeelItemId));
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
    feelItems: null,
    tutorialsSeen: {},
    sleepTargetHours: DEFAULT_SLEEP_TARGET_HOURS,
    sleepWakeBy: '',
    sleepWindDownMin: 0,
    sickSince: '',
    chronicSpots: [],
    chronicDaily: true,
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
    feelItems: asFeelItems(raw.feelItems),
    tutorialsSeen: isRecord(raw.tutorialsSeen)
      ? Object.fromEntries(
          Object.entries(raw.tutorialsSeen).filter((kv): kv is [string, string] => typeof kv[1] === 'string'),
        )
      : {},
    sleepTargetHours: (() => {
      const h = asNumberOrNull(raw.sleepTargetHours);
      return h !== null && h >= 4 && h <= 12 ? h : base.sleepTargetHours;
    })(),
    sleepWakeBy: asHHMM(raw.sleepWakeBy),
    sleepWindDownMin: [0, 30, 45, 60].includes(Number(raw.sleepWindDownMin)) ? Number(raw.sleepWindDownMin) : 0,
    sickSince: typeof raw.sickSince === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.sickSince) ? raw.sickSince : '',
    chronicSpots: Array.isArray(raw.chronicSpots)
      ? raw.chronicSpots
          .filter((x): x is Record<string, unknown> => isRecord(x) && !!asString(x.id) && !!asString(x.label))
          .map((x) => ({ id: asString(x.id).slice(0, 60), label: asString(x.label).slice(0, 40) }))
          .slice(0, 20)
      : base.chronicSpots,
    chronicDaily: typeof raw.chronicDaily === 'boolean' ? raw.chronicDaily : base.chronicDaily,
  };
}

function normalizeChronic(v: unknown): Record<string, ChronicEntry> {
  if (!isRecord(v)) return {};
  const out: Record<string, ChronicEntry> = {};
  for (const [k, e] of Object.entries(v)) {
    if (!isRecord(e)) continue;
    const pain = asNumberOrNull(e.pain);
    out[k.slice(0, 60)] = {
      pain: pain !== null && pain >= 0 && pain <= 10 ? Math.round(pain) : null,
      flare: e.flare === true,
      helped: Array.isArray(e.helped) ? e.helped.filter((h): h is string => typeof h === 'string').slice(0, 12) : [],
      note: asString(e.note).slice(0, 300),
    };
  }
  return out;
}

function normalizeSick(v: unknown): SickDay | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  const symptoms = Array.isArray(r.symptoms) ? [...new Set(r.symptoms.filter((x): x is SickSymptom => SICK_SYMPTOM_IDS.includes(x as SickSymptom)))] : [];
  const level = r.level === 'mild' || r.level === 'moderate' || r.level === 'bad' ? r.level : '';
  return { symptoms, level, better: r.better === true };
}

/** "HH:MM" (24h) or ''. */
function asHHMM(v: unknown): string {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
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
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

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
    ...(normalizeParts(raw.parts).length ? { parts: normalizeParts(raw.parts) } : {}),
  };
}

const AREA_PARTS: AreaPart[] = ['upper', 'mid', 'lower', 'left', 'right'];
function normalizeParts(v: unknown): AreaPart[] {
  return Array.isArray(v) ? [...new Set(v.filter((p): p is AreaPart => AREA_PARTS.includes(p as AreaPart)))] : [];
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

// ---------- Water ----------

/** mL in one US fluid ounce (same number as src/features/water/water.ts). */
export const ML_PER_OZ = 29.5735;
/** The old daily-log water counter used 8 oz cups. */
const OLD_CUP_ML = 8 * ML_PER_OZ;

export function waterSettingsId(userId: string): string {
  return `waterSettings:${userId}`;
}

export function waterDayId(userId: string, date: string): string {
  return `${userId}:${date}`;
}

/** Clean up imported water settings. Returns null if it can't be used. */
export function normalizeWaterSettings(
  raw: Record<string, unknown>,
  userId: string,
): WaterSettingsRecord | null {
  const unit = raw.unit === 'ml' ? 'ml' : raw.unit === 'oz' ? 'oz' : null;
  const cupSize = asNumberOrNull(raw.cupSize);
  const goalCups = asNumberOrNull(raw.goalCups);
  if (!unit || !cupSize || cupSize <= 0 || !goalCups || goalCups <= 0) return null;
  const now = new Date().toISOString();
  return {
    id: waterSettingsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    unit,
    cupSize,
    goalCups,
  };
}

/** Clean up an imported water day. Returns null if it can't be used. */
export function normalizeWaterDay(raw: Record<string, unknown>, userId: string): WaterDay | null {
  const date = asString(raw.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const entries = (Array.isArray(raw.entries) ? raw.entries : []).flatMap((e) => {
    if (!isRecord(e)) return [];
    const amountMl = asNumberOrNull(e.amountMl);
    const at = asString(e.at);
    return amountMl && amountMl > 0 && at ? [{ at, amountMl }] : [];
  });
  const now = new Date().toISOString();
  return {
    id: waterDayId(userId, date),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    entries,
  };
}

/**
 * Turn the old daily-log water counter (whole cups) into water days.
 * The old counter didn't record times, so each cup gets the time the log
 * was last saved. Cups were 8 oz.
 */
export function waterDayFromOldLog(log: {
  userId: string;
  date: string;
  waterCups?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}): WaterDay | null {
  const cups = Math.round(asNumberOrNull(log.waterCups) ?? 0);
  if (cups <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(log.date)) return null;
  const now = new Date().toISOString();
  const at = asString(log.updatedAt) || now;
  return {
    id: waterDayId(log.userId, log.date),
    userId: log.userId,
    createdAt: asString(log.createdAt) || now,
    updatedAt: now,
    date: log.date,
    entries: Array.from({ length: cups }, () => ({ at, amountMl: OLD_CUP_ML })),
  };
}

/** Water settings carried over from the old "Daily water goal" setting (8 oz cups). */
export function waterSettingsFromOld(userId: string, waterGoalCups: unknown): WaterSettingsRecord | null {
  const goal = asNumberOrNull(waterGoalCups);
  if (!goal || goal <= 0) return null;
  const now = new Date().toISOString();
  return { id: waterSettingsId(userId), userId, createdAt: now, updatedAt: now, unit: 'oz', cupSize: 8, goalCups: goal };
}

// ---------- Other spots (knees, feet, and so on) ----------

export const SPOT_ID_LIST: readonly SpotId[] = ['head', 'elbows', 'wrists', 'hands', 'knees', 'ankles', 'feet'];

export function spotCheckInId(userId: string, date: string, spot: SpotId): string {
  return `${userId}:${date}:spot:${spot}`;
}

/** Clean up an imported spot check-in. Returns null if it can't be used. */
export function normalizeSpotCheckIn(raw: Record<string, unknown>, userId: string): SpotCheckIn | null {
  const spot = raw.spot as SpotId;
  if (!SPOT_ID_LIST.includes(spot)) return null;
  // Same answers as a body check-in, so reuse that cleanup.
  const asZone = normalizeBodyCheckIn({ ...raw, zone: 'neck' }, userId);
  if (!asZone) return null;
  return {
    id: spotCheckInId(userId, asZone.date, spot),
    userId,
    createdAt: asZone.createdAt,
    updatedAt: asZone.updatedAt,
    date: asZone.date,
    spot,
    fine: asZone.fine,
    feel: asZone.feel,
    followUps: asZone.followUps,
    savedAt: asZone.savedAt,
    ...(asZone.parts ? { parts: asZone.parts } : {}),
  };
}

// ---------- Movement ----------

export const BODY_PART_ID_LIST: readonly BodyPartId[] = [
  'chest', 'upper-back', 'lats', 'shoulders', 'biceps', 'triceps', 'forearms', 'neck',
  'abs', 'obliques', 'lower-back',
  'glutes', 'hips', 'quads', 'hamstrings', 'calves',
];
const isBodyPart = (v: unknown): v is BodyPartId => BODY_PART_ID_LIST.includes(v as BodyPartId);

export function movementPrefsId(userId: string): string {
  return `movementPrefs:${userId}`;
}

/** Clean up an imported movement entry. Returns null if it can't be used. */
export function normalizeMovementEntry(raw: Record<string, unknown>, userId: string): MovementEntry | null {
  const date = asString(raw.date);
  const type = raw.type === 'cardio' || raw.type === 'weights' || raw.type === 'stretch' ? raw.type : null;
  const minutes = asNumberOrNull(raw.minutes);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !type || minutes === null || minutes <= 0) return null;
  const bodyParts = type === 'cardio' ? [] : [...new Set(Array.isArray(raw.bodyParts) ? raw.bodyParts.filter(isBodyPart) : [])];
  const activity = type === 'cardio' ? asString(raw.activity).trim() : '';
  if (type === 'cardio' ? !activity : bodyParts.length === 0) return null;
  const moveId = asString(raw.moveId);
  const lifts = type === 'weights' ? normalizeLifts(raw.lifts) : [];
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    type,
    activity,
    minutes: Math.round(minutes),
    bodyParts,
    source: raw.source === 'move' ? 'move' : 'today',
    ...(moveId ? { moveId } : {}),
    ...(lifts.length ? { lifts } : {}),
  };
}

/** Tracked sets: keep moves with at least one set of 1+ reps. Weight is lb or null. */
function normalizeLifts(raw: unknown): LiftLog[] {
  if (!Array.isArray(raw)) return [];
  const out: LiftLog[] = [];
  for (const l of raw) {
    if (!l || typeof l !== 'object') continue;
    const r = l as Record<string, unknown>;
    const moveId = asString(r.moveId);
    const sets = (Array.isArray(r.sets) ? r.sets : [])
      .map((x) => {
        const o = (x ?? {}) as Record<string, unknown>;
        const reps = asNumberOrNull(o.reps);
        const weight = asNumberOrNull(o.weight);
        return reps !== null && reps >= 1 ? { reps: Math.round(reps), weight: weight !== null && weight > 0 ? weight : null } : null;
      })
      .filter((x): x is LiftLog['sets'][number] => x !== null);
    if (moveId && sets.length) out.push({ moveId, sets });
  }
  return out;
}

/** Clean up imported movement settings. Returns null if it can't be used. */
export function normalizeMovementPrefs(raw: Record<string, unknown>, userId: string): MovementPrefsRecord | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const customCardio = Array.isArray(raw.customCardio) ? raw.customCardio : [];
  const routineSwaps: Record<string, string> = {};
  if (isRecord(raw.routineSwaps)) {
    for (const [k, v] of Object.entries(raw.routineSwaps)) if (typeof v === 'string' && v) routineSwaps[k] = v;
  }
  const dl = raw.dayLevel;
  const dayLevel =
    isRecord(dl) && /^\d{4}-\d{2}-\d{2}$/.test(asString(dl.date)) && (dl.level === 0 || dl.level === 1 || dl.level === 2)
      ? { date: asString(dl.date), level: dl.level as DayLevel }
      : null;
  return {
    id: movementPrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    customCardio: stringList(customCardio.map((x) => (typeof x === 'string' ? x.trim() : x))),
    routineSwaps,
    dayLevel,
    equipment: Array.isArray(raw.equipment)
      ? [...new Set(raw.equipment.filter((e): e is WorkoutEquipment => e === 'band' || e === 'dumbbells' || e === 'gym'))]
      : null,
    runner:
      isRecord(raw.runner) &&
      typeof raw.runner.week === 'number' &&
      raw.runner.week >= 1 &&
      /^\d{4}-\d{2}-\d{2}$/.test(asString(raw.runner.since))
        ? { week: Math.min(9, Math.round(raw.runner.week)), since: asString(raw.runner.since) }
        : null,
    wgerPicks: isRecord(raw.wgerPicks)
      ? Object.fromEntries(
          Object.entries(raw.wgerPicks).filter(
            (kv): kv is [string, number] => typeof kv[1] === 'number' && Number.isInteger(kv[1]) && kv[1] >= 0,
          ),
        )
      : {},
  };
}

const RUN_SORE: RunSoreSpot[] = ['knees', 'shins', 'calves', 'feet', 'hips', 'back'];

/** Clean up an imported run session. Returns null if it can't be used. */
export function normalizeRunSession(raw: Record<string, unknown>, userId: string): RunSession | null {
  const date = asString(raw.date);
  const week = asNumberOrNull(raw.week);
  const minutes = asNumberOrNull(raw.minutes);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !week || week < 1 || minutes === null || minutes < 0) return null;
  const session = asNumberOrNull(raw.session);
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    week: Math.min(9, Math.round(week)),
    session: session && session >= 1 && session <= 3 ? Math.round(session) : null,
    mode: raw.mode === 'elliptical' ? 'elliptical' : 'run',
    plannedMinutes: Math.max(0, Math.round(asNumberOrNull(raw.plannedMinutes) ?? minutes)),
    minutes: Math.round(minutes),
    completed: raw.completed !== false,
    effort: raw.effort === 'easy' || raw.effort === 'hard' ? raw.effort : 'okay',
    sore: Array.isArray(raw.sore) ? [...new Set(raw.sore.filter((x): x is RunSoreSpot => RUN_SORE.includes(x as RunSoreSpot)))] : [],
  };
}

// ---------- Mind ----------

export function mindPrefsId(userId: string): string {
  return `mindPrefs:${userId}`;
}

const isHelped = (v: unknown): v is MindHelped => v === 'yes' || v === 'little' || v === 'no';

/** Clean up imported Mind settings. Returns null if it can't be used. */
export function normalizeMindPrefs(raw: Record<string, unknown>, userId: string): MindPrefsRecord | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const answers: Record<string, string[]> = {};
  if (isRecord(raw.starterAnswers)) {
    for (const [k, v] of Object.entries(raw.starterAnswers)) {
      if (Array.isArray(v)) answers[k] = v.filter((x): x is string => typeof x === 'string' && x !== '');
    }
  }
  const skillSettings: Record<string, Record<string, string | number | boolean>> = {};
  if (isRecord(raw.skillSettings)) {
    for (const [k, v] of Object.entries(raw.skillSettings)) {
      if (!isRecord(v)) continue;
      const clean: Record<string, string | number | boolean> = {};
      for (const [f, x] of Object.entries(v)) {
        if (typeof x === 'string' || typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) clean[f] = x;
      }
      skillSettings[k] = clean;
    }
  }
  return {
    id: mindPrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    starterSeen: raw.starterSeen === true,
    starterAnswers: answers,
    starterKit: Array.isArray(raw.starterKit)
      ? [...new Set(raw.starterKit.filter((x): x is string => typeof x === 'string' && x !== ''))].slice(0, 8)
      : [],
    vibrate: raw.vibrate !== false,
    skillSettings,
    lifeMap: normalizeLifeMap(raw.lifeMap),
  };
}

const strList = (v: unknown, max = 40, len = 120): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim().slice(0, len)))].slice(0, max) : [];

/** Clean up a saved Life Map. null if there isn't one. */
export function normalizeLifeMap(raw: unknown): LifeMap | null {
  if (!isRecord(raw)) return null;
  const weeks: LifeMap['weeks'] = {};
  if (isRecord(raw.weeks)) {
    for (const [k, w] of Object.entries(raw.weeks)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !isRecord(w)) continue;
      const feel = w.feel === 'bigger' || w.feel === 'same' || w.feel === 'smaller' ? w.feel : '';
      weeks[k] = { move: asString(w.move).slice(0, 200), done: w.done === true, feel };
    }
  }
  const toward = Array.isArray(raw.toward)
    ? raw.toward
        .filter(isRecord)
        .map((t) => ({ text: asString(t.text).trim().slice(0, 200), source: asString(t.source).slice(0, 40) || 'Mine' }))
        .filter((t, i, a) => t.text && a.findIndex((x) => x.text === t.text) === i)
        .slice(0, 60)
    : [];
  const r = Array.isArray(raw.reflections) ? raw.reflections : [];
  return {
    values: strList(raw.values),
    struggles: strList(raw.struggles),
    away: strList(raw.away),
    toward,
    setupDone: raw.setupDone === true,
    weeks,
    shrink: raw.shrink !== false,
    reflections: [0, 1, 2].map((i) => asString(r[i]).slice(0, 1000)) as [string, string, string],
    dismissed: strList(raw.dismissed, 200, 200),
  };
}

/** Clean up an imported Mind session. Returns null if it can't be used. */
export function normalizeMindSession(raw: Record<string, unknown>, userId: string): MindSession | null {
  const date = asString(raw.date);
  const skillId = asString(raw.skillId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !skillId) return null;
  const minutes = asNumberOrNull(raw.minutes);
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    skillId,
    minutes: minutes && minutes > 0 ? Math.round(minutes) : 0,
    completed: raw.completed !== false,
    helped: isHelped(raw.helped) ? raw.helped : null,
    feelings: Array.isArray(raw.feelings)
      ? [...new Set(raw.feelings.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim().slice(0, 40)))].slice(0, 20)
      : [],
    note: asString(raw.note).trim().slice(0, 2000),
    details: normalizeMindDetails(raw.details),
  };
}

/** Keep only plain labels, numbers, and short lists of them. */
export function normalizeMindDetails(raw: unknown): MindDetails {
  const out: MindDetails = {};
  if (!isRecord(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') out[k] = v.slice(0, 300);
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (Array.isArray(v)) {
      if (v.every((x) => typeof x === 'number' && Number.isFinite(x))) out[k] = (v as number[]).slice(0, 200);
      else out[k] = v.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 100)).slice(0, 50);
    }
  }
  return out;
}

const MOODS = ['Good', 'Okay', 'Low', 'Rough'] as const;

/** Clean up a journal entry. Returns null if it can't be used. */
export function normalizeJournalEntry(raw: Record<string, unknown>, userId: string): JournalEntry | null {
  const date = asString(raw.date);
  const text = asString(raw.text).slice(0, 20000);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !text.trim()) return null;
  const now = new Date().toISOString();
  const mood = MOODS.find((m) => m === raw.mood) ?? '';
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    kind: raw.kind === 'prompt' ? 'prompt' : 'free',
    prompt: asString(raw.prompt).slice(0, 300),
    text,
    mood,
  };
}

/** Clean up an imported saved workout. Returns null if it can't be used. */
export function normalizeSavedWorkout(raw: Record<string, unknown>, userId: string): SavedWorkout | null {
  const name = asString(raw.name).trim();
  const steps = Array.isArray(raw.steps)
    ? raw.steps
        .filter(isRecord)
        .map((st) => ({ moveId: asString(st.moveId), dose: asString(st.dose) }))
        .filter((st) => st.moveId)
    : [];
  if (!name || steps.length === 0) return null;
  const level = raw.level === 0 || raw.level === 2 ? raw.level : 1;
  const minutes = asNumberOrNull(raw.minutes);
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    name: name.slice(0, 60),
    level,
    minutes: minutes && minutes > 0 ? Math.round(minutes) : 20,
    steps,
  };
}

// ---------- Food ----------

export function foodPrefsId(userId: string): string {
  return `foodPrefs:${userId}`;
}

const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export const FOOD_TAGS = [
  'protein', 'veggies', 'fruit', 'whole-grains',
  'dairy', 'gluten', 'fried', 'sugar', 'spicy', 'beans', 'onion-garlic',
  'processed', 'salty', 'fizzy', 'sweeteners', 'alcohol', 'caffeine',
] as const;
const PORTIONS = ['light', 'regular', 'big'] as const;
const FEELS = ['good', 'bloated', 'sluggish', 'heartburn', 'gassy', 'meh'] as const;
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  list.includes(v as T) ? (v as T) : null;
const listOf = <T extends string>(list: readonly T[], v: unknown): T[] =>
  Array.isArray(v) ? list.filter((x) => v.includes(x)) : [];
const tidyName = (v: unknown) => asString(v).trim().replace(/\s+/g, ' ');

/** Grams of protein: a whole number from 1 to 300, or null. */
export function cleanGrams(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  const g = Math.round(n);
  return g >= 1 && g <= 300 ? g : null;
}

/**
 * Clean up a meal entry (new, imported, or stored). Meals logged before
 * Dec 4, 2026 had protein yes/some/nah and one "sat" answer; those turn into
 * a protein tag and a one-item feel list. Returns null if it can't be used.
 */
export function normalizeMealEntry(raw: Record<string, unknown>, userId: string): MealEntry | null {
  const date = asString(raw.date);
  const slot = oneOf(SLOTS, raw.slot);
  const name = tidyName(raw.name);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !slot || !name) return null;
  const tags = listOf(FOOD_TAGS, raw.tags);
  if (!Array.isArray(raw.tags) && (raw.protein === 'yes' || raw.protein === 'some')) tags.push('protein');
  let feel: MealFeel[] | null;
  if (Array.isArray(raw.feel)) feel = listOf(FEELS, raw.feel);
  else if (raw.feel === undefined && oneOf(FEELS, raw.sat)) feel = [raw.sat as MealFeel];
  else feel = null;
  if (feel && feel.length === 0) feel = null;
  const now = new Date().toISOString();
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    date,
    slot,
    name,
    tags,
    portion: oneOf(PORTIONS, raw.portion) ?? 'regular',
    proteinGrams: cleanGrams(raw.proteinGrams),
    feel,
  };
}

/** Clean up food settings. Old saved meals were plain names; they get no tags. */
export function normalizeFoodPrefs(raw: Record<string, unknown>, userId: string): FoodPrefsRecord | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const list = Array.isArray(raw.savedMeals) ? raw.savedMeals : [];
  const seen = new Set<string>();
  const savedMeals: SavedMeal[] = [];
  for (const item of list) {
    const r: Record<string, unknown> = typeof item === 'string' ? { name: item } : isRecord(item) ? item : {};
    const name = tidyName(r.name);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    savedMeals.push({ name, tags: listOf(FOOD_TAGS, r.tags), proteinGrams: cleanGrams(r.proteinGrams) });
  }
  return {
    id: foodPrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    savedMeals,
    open: raw.open === true,
    avoid: listOf(FOOD_TAGS, raw.avoid),
  };
}

// ---------- Reminders ----------

export const reminderPrefsId = (userId: string) => `reminderPrefs:${userId}`;
export const reminderLogId = (userId: string, reminderId: string, occurrence: string) =>
  `${userId}:${reminderId}:${occurrence}`;

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

function normalizeSchedule(raw: unknown): ReminderSchedule | null {
  if (!isRecord(raw)) return null;
  if (raw.type === 'once') {
    const at = asString(raw.at);
    return Number.isNaN(new Date(at).getTime()) ? null : { type: 'once', at };
  }
  const time = asString(raw.time);
  if (!HM.test(time)) return null;
  const days = Array.isArray(raw.days)
    ? [...new Set(raw.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : [0, 1, 2, 3, 4, 5, 6];
  return { type: 'daily', time, days };
}

/** Clean up a reminder. Returns null if it can't be used. */
export function normalizeReminder(raw: Record<string, unknown>, userId: string): Reminder | null {
  const title = asString(raw.title).trim().slice(0, 80);
  const schedule = normalizeSchedule(raw.schedule);
  if (!title || !schedule) return null;
  const now = new Date().toISOString();
  const kind = raw.kind === 'checkin' || raw.kind === 'followup' ? raw.kind : 'custom';
  const link = asString(raw.link);
  return {
    id: asString(raw.id) || newId(),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    kind,
    title,
    body: asString(raw.body).slice(0, 300),
    link: link.startsWith('/') ? link.slice(0, 200) : '',
    schedule,
    enabled: raw.enabled !== false,
    bugMe: raw.bugMe !== false,
    source: asString(raw.source).slice(0, 60),
  };
}

/** Clean up a reminder log entry. Returns null if it can't be used. */
export function normalizeReminderLogEntry(raw: Record<string, unknown>, userId: string): ReminderLogEntry | null {
  const reminderId = asString(raw.reminderId);
  const occurrence = asString(raw.occurrence);
  const status = raw.status === 'done' || raw.status === 'skipped' || raw.status === 'snoozed' ? raw.status : null;
  if (!reminderId || !occurrence || !status) return null;
  const snooze = asString(raw.snoozeUntil);
  const now = new Date().toISOString();
  return {
    id: reminderLogId(userId, reminderId, occurrence),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    reminderId,
    occurrence,
    status,
    snoozeUntil: status === 'snoozed' && !Number.isNaN(new Date(snooze).getTime()) ? snooze : null,
  };
}

export const DEFAULT_NAG_EVERY_MIN = 15;
export const DEFAULT_NAG_MAX_TIMES = 4;

const clampInt = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fallback;

/** Clean up "Bug me" settings. */
export function normalizeReminderPrefs(raw: Record<string, unknown>, userId: string): ReminderPrefsRecord {
  const now = new Date().toISOString();
  return {
    id: reminderPrefsId(userId),
    userId,
    createdAt: asString(raw.createdAt) || now,
    updatedAt: asString(raw.updatedAt) || now,
    nagEveryMin: clampInt(raw.nagEveryMin, 5, 120, DEFAULT_NAG_EVERY_MIN),
    nagMaxTimes: clampInt(raw.nagMaxTimes, 1, 10, DEFAULT_NAG_MAX_TIMES),
  };
}
