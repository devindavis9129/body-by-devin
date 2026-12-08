/**
 * Data model for Body By Devin.
 *
 * Every stored record extends BaseRecord, so every record carries a userId.
 * Right now there is only one user ("local-user"), but when logins arrive
 * the same shapes work unchanged.
 */

/** A calendar date in the user's local time, formatted "YYYY-MM-DD". */
export type ISODate = string;

/** Fields every stored record has. */
export interface BaseRecord {
  /** Unique id for this record. */
  id: string;
  /** Who this record belongs to. */
  userId: string;
  /** ISO timestamp, set once when the record is first saved. */
  createdAt: string;
  /** ISO timestamp, updated on every save. */
  updatedAt: string;
}

/** A 1 to 5 rating. null means "not set yet". */
export type Rating = 1 | 2 | 3 | 4 | 5;

/** One day's log. There is at most one per user per date. */
export interface DailyLog extends BaseRecord {
  date: ISODate;
  /** Total hours slept. With the Sleep goal on, worked out from bedtime and wake time. */
  sleepHours: number | null;
  /** Sleep goal: when you went to bed last night and woke up today, "HH:MM" 24h. '' = not set. Added Dec 5, 2026. */
  bedtime: string;
  wakeTime: string;
  /** Sleep goal: what might have affected last night's sleep. */
  sleepFactors: SleepFactor[];
  /** Sick that day ("I'm sick" switch, Dec 6, 2026). null = not sick. */
  sick: SickDay | null;
  /** Chronic pain check, by chronic spot id (Dec 8, 2026). */
  chronic: Record<string, ChronicEntry>;
  /** No longer shown in the app (removed Dec 2026). Kept so older logs and backups still load. */
  cpapHours: number | null;
  /** Free text: what I ate today. */
  meals: string;
  /** Cups of water (1 cup = 8 oz). */
  waterCups: number;
  movementMinutes: number | null;
  /** Free text: what kind of movement. */
  movementWhat: string;
  wins: string;
  /** Old Notes box (cut Dec 5, 2026). Kept so old days still show it. */
  notes: string;
  /** Old "My intention" box (cut Dec 5, 2026). Kept so old days still show it. */
  focus: string;
  /**
   * Smart entry: the text each box had the last time Enter read it, by box
   * (e.g. { notes: '...' }), so Enter only looks at new text, even after reopening.
   */
  smartRead: Record<string, string>;
  /** Lower is better. */
  bloat: Rating | null;
  /** Lower is better. */
  stiffness: Rating | null;
  /** Higher is better. */
  mood: Rating | null;
  /**
   * How I feel scores (Feel better goal, src/features/feel-better).
   * mood, stiffness and bloat above are kept in step with these so older readers still work.
   */
  feel: Partial<Record<FeelItemId, Rating>>;
  /** Extra detail for the Gut score. */
  gutTags: GutTag[];
  /** "Something changed?" entries, oldest first. The day's first log stays as is. */
  feelUpdates: FeelUpdate[];
}

/** Chronic pain (src/features/chronic). One entry per chronic spot per day. */
export interface ChronicEntry {
  /** 0 (none) to 10 (worst). null = not rated yet. */
  pain: number | null;
  flare: boolean;
  helped: string[];
  note: string;
}
/** A spot someone tracks as chronic. Built-in ids like "lower-back", or "c:<name>" for their own. */
export interface ChronicSpot {
  id: string;
  label: string;
}

/** "I'm sick" (src/features/sick). */
export type SickSymptom = 'cold' | 'fever' | 'stomach' | 'headache' | 'aches' | 'wiped' | 'other';
export const SICK_SYMPTOM_IDS: SickSymptom[] = ['cold', 'fever', 'stomach', 'headache', 'aches', 'wiped', 'other'];
export type SickLevel = 'mild' | 'moderate' | 'bad';
export interface SickDay {
  symptoms: SickSymptom[];
  level: SickLevel | '';
  /** Picked "Getting better" that morning. */
  better: boolean;
}

/** Things that might have affected a night's sleep (Sleep goal, src/features/sleep). */
export type SleepFactor = 'caffeine' | 'alcohol' | 'screens' | 'ate-late' | 'stressed' | 'pain' | 'woke-up';
export const SLEEP_FACTOR_IDS: SleepFactor[] = ['caffeine', 'alcohol', 'screens', 'ate-late', 'stressed', 'pain', 'woke-up'];

// ---------- How I feel (written by src/features/feel-better) ----------

/** Things the How I feel card can track. All are 1 to 5. */
export type FeelItemId =
  | 'mood' | 'energy' | 'stress' | 'gut' | 'sleep'
  | 'motivation' | 'focus' | 'connection' | 'stiffness';

export type GutTag = 'bloated' | 'gassy' | 'upset';

/** A later change to the day's scores, with an optional note. */
export interface FeelUpdate {
  /** ISO time it was added. */
  at: string;
  /** Only the items that changed. */
  scores: Partial<Record<FeelItemId, Rating>>;
  /** Set when gut changed. */
  gutTags?: GutTag[];
  note?: string;
}

/** The editable parts of a DailyLog (everything but bookkeeping fields). */
export type DailyLogFields = Omit<DailyLog, keyof BaseRecord | 'date'>;

export type ThemePreference = 'system' | 'light' | 'dark';

/** App settings. One record per user. */
export interface UserSettings extends BaseRecord {
  /** When the user accepted the first-launch screen. null = not yet. */
  onboardedAt: string | null;
  /** Daily water goal in cups. */
  waterGoalCups: number;
  theme: ThemePreference;
  /** Items shown in the How I feel card, in order. null = the defaults. */
  feelItems: FeelItemId[] | null;
  /** First-time tab tutorials already seen: tutorial id -> ISO time. */
  tutorialsSeen: Record<string, string>;
  /** Sleep goal (Dec 5, 2026): hours to aim for, optional "wake by" time ("HH:MM" or ''), wind-down reminder minutes before bed (0 = off). */
  sleepTargetHours: number;
  sleepWakeBy: string;
  sleepWindDownMin: number;
  /** Date the "I'm sick" switch went on ("YYYY-MM-DD"), or '' when not sick. Added Dec 6, 2026. */
  sickSince: string;
  /** Ease chronic pain goal (Dec 8, 2026): the spots tracked, and whether Today asks every day. */
  chronicSpots: ChronicSpot[];
  chronicDaily: boolean;
}

/** The settings a screen can change. */
export type SettingsPatch = Partial<Omit<UserSettings, keyof BaseRecord>>;

// ---------- Body Map (shared with Tracker and Check-ins features) ----------

export type ZoneId =
  | 'neck' | 'shoulders' | 'chest' | 'arms' | 'back' | 'core'
  | 'hips' | 'glutes' | 'quads' | 'hamstrings' | 'calves';

export type Feeling = 'stiff' | 'sore' | 'pain';
export type Level = 'mild' | 'moderate' | 'bad';
export type FollowUpKey = 'kind' | 'where' | 'long' | 'move' | 'nerve';

/** One body check-in for one zone on one day. A re-check-in replaces the earlier one. */
export interface BodyCheckIn extends BaseRecord {
  /** Always `${userId}:${date}:${zone}`. */
  id: string;
  date: ISODate;
  zone: ZoneId;
  fine: boolean;
  feel: Partial<Record<Feeling, Level>>;
  /** Index of the chosen answer for each follow-up question. */
  followUps: Partial<Record<FollowUpKey, number>>;
  /** ISO time the user tapped Save. */
  savedAt: string;
  /** Which part, when the area has parts: back → upper/mid/lower, hips etc. → left/right. Added Dec 8, 2026. */
  parts?: AreaPart[];
}

/** Finer parts of a body map area or spot (Dec 8, 2026). */
export type AreaPart = 'upper' | 'mid' | 'lower' | 'left' | 'right';

/** Spots that aren't Body Map areas (they stay near-white on the figure). */
export type SpotId = 'head' | 'elbows' | 'wrists' | 'hands' | 'knees' | 'ankles' | 'feet';

/** How one of those spots feels on one day. Same answers as a body check-in. */
export interface SpotCheckIn extends BaseRecord {
  /** Always `${userId}:${date}:spot:${spot}`. */
  id: string;
  date: ISODate;
  spot: SpotId;
  fine: boolean;
  feel: Partial<Record<Feeling, Level>>;
  followUps: Partial<Record<FollowUpKey, number>>;
  savedAt: string;
  parts?: AreaPart[];
}

/** A workout. Written by the future workout check-in feature; the Body Map only reads these. */
export interface WorkoutRecord extends BaseRecord {
  date: ISODate;
  zones: ZoneId[];
  intensity?: 'light' | 'moderate' | 'hard';
  /** e.g. 'checkin-box', 'manual' */
  source: string;
}

/**
 * Daily Quote: which kinds of quotes this person wants. One per user.
 * interests/faiths hold the ids from src/features/daily-quote/interests.ts.
 */
export interface QuotePrefsRecord extends BaseRecord {
  interests: string[];
  faiths: string[];
  rotation: 'even';
}

/** Daily Quote: the quote shown on one local day. id is `${userId}:${date}`. */
export interface QuoteDayRecord extends BaseRecord {
  date: ISODate;
  quoteId: string;
  /** How many times "New one" was tapped that day. */
  skips: number;
}

/** Daily Quote: a saved favorite. id is `${userId}:${quoteId}`. */
export interface QuoteFavoriteRecord extends BaseRecord {
  quoteId: string;
}

/**
 * Your goals: which goal-based features are on. One per user.
 * Ids come from each feature's goal.ts (see src/features/goals).
 */
export interface GoalPrefsRecord extends BaseRecord {
  goals: string[];
}

/** Water: how this person measures water. One per user (id `waterSettings:<userId>`). */
export interface WaterSettingsRecord extends BaseRecord {
  /** How amounts are shown. */
  unit: 'oz' | 'ml';
  /** One cup, in `unit` (8 = 8 oz). */
  cupSize: number;
  /** Cups per day. */
  goalCups: number;
}

/** Water: one cup logged. */
export interface WaterEntry {
  /** ISO time it was logged. */
  at: string;
  /** Stored in mL so totals stay right if units or cup size change. */
  amountMl: number;
}

/** Water: the cups logged on one local day (id `<userId>:<date>`). */
export interface WaterDay extends BaseRecord {
  date: ISODate;
  entries: WaterEntry[];
}

// ---------- Movement (Today's Movement card, written by src/features/move) ----------

export type MovementType = 'cardio' | 'weights' | 'stretch';

/**
 * Body parts the Movement card can log. Finer than the Body Map's zones;
 * src/features/move/bodyParts.ts maps each one to a ZoneId.
 */
export type BodyPartId =
  | 'chest' | 'upper-back' | 'lats' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'neck'
  | 'abs' | 'obliques' | 'lower-back'
  | 'glutes' | 'hips' | 'quads' | 'hamstrings' | 'calves';

/** One thing done on one day: "Walk · 30 min" or "Weights · 20 min · Chest, Biceps". */
export interface MovementEntry extends BaseRecord {
  date: ISODate;
  type: MovementType;
  /** Cardio only: "Walk", "Run", "Bike", "Chores", or a custom name typed through Other. */
  activity: string;
  minutes: number;
  /** Weights and stretch only. Empty for cardio. */
  bodyParts: BodyPartId[];
  /** Where it was logged: the Today card, or the Move library. */
  source: 'today' | 'move';
  /** The Move library item it came from, when source is 'move'. */
  moveId?: string;
  /** Sets, reps and weight per move, when "Track sets" was on (weights lines only). Added Dec 5, 2026. */
  lifts?: LiftLog[];
}

/** One move's sets in a tracked workout. weight is in lb; null for bodyweight and band moves. */
export interface LiftLog {
  moveId: string;
  sets: { reps: number; weight: number | null }[];
}

/** Move tab day levels: 0 = floor (home yoga), 1 = middle (short home session), 2 = ceiling (gym). */
export type DayLevel = 0 | 1 | 2;

/** Movement settings. One per user (id `movementPrefs:<userId>`). */
export interface MovementPrefsRecord extends BaseRecord {
  /** Cardio picks added through Other, oldest first. */
  customCardio: string[];
  /**
   * Swaps kept for next time in Move tab routines.
   * Key `<routineId>:<level>:<step index>`, value: the move id used instead.
   */
  routineSwaps: Record<string, string>;
  /** The day level picked on the Move tab, for one date. null = use the suggestion. */
  dayLevel: { date: ISODate; level: DayLevel } | null;
  /** Equipment picked in the workout builder (no equipment is always allowed). null = never picked. */
  equipment: WorkoutEquipment[] | null;
  /** The Runner plan week you're on (1 to 9) and the date you started it. null = not started. */
  runner: { week: number; since: ISODate } | null;
  /** "How to" pictures picked from wger, by move id: a wger exercise id, or 0 for "no picture". */
  wgerPicks: Record<string, number>;
}

export type RunEffort = 'easy' | 'okay' | 'hard';
/** Spots that can get sore from running. */
export type RunSoreSpot = 'knees' | 'shins' | 'calves' | 'feet' | 'hips' | 'back';

/** One Runner session (Move tab). Trends reads these to spot too much running. */
export interface RunSession extends BaseRecord {
  date: ISODate;
  /** Plan week (1 to 9). */
  week: number;
  /** Plan session number (1 to 3), or null for an optional extra run. */
  session: number | null;
  mode: 'run' | 'elliptical';
  /** Minutes the plan called for, and minutes actually done. */
  plannedMinutes: number;
  minutes: number;
  /** False when ended early. */
  completed: boolean;
  effort: RunEffort;
  sore: RunSoreSpot[];
}

export type WorkoutEquipment = 'band' | 'dumbbells' | 'gym';

/** A workout built or edited on the Move tab and saved with a name. */
export interface SavedWorkout extends BaseRecord {
  name: string;
  level: DayLevel;
  /** About how long it takes, in minutes. */
  minutes: number;
  /** Moves from the Move library (src/features/move/library.ts), in order. */
  steps: { moveId: string; dose: string }[];
}

// ---------- Mind (Mind tab, written by src/features/mind) ----------

/** "Did that help?" at the end of a Mind skill. null = not answered. */
export type MindHelped = 'yes' | 'little' | 'no';

/** Mind settings. One per user (id `mindPrefs:<userId>`). */
export interface MindPrefsRecord extends BaseRecord {
  /** True once the starter questions were finished or skipped, so they don't open again. */
  starterSeen: boolean;
  /** Starter question answers (question id to picked option ids). Empty if skipped. */
  starterAnswers: Record<string, string[]>;
  /** Skill ids pinned as "Your starter kit", in order. */
  starterKit: string[];
  /** Vibration cues during skills. */
  vibrate: boolean;
  /** Last setup picks per skill (for example long exhale length and pace), so they stick. */
  skillSettings: Record<string, Record<string, string | number | boolean>>;
  /** Life Map (ACT Matrix). null until it's set up. Added Dec 2026. */
  lifeMap: LifeMap | null;
}

/** One week on the Life Map. Key is the Monday of that week (YYYY-MM-DD). */
export interface LifeMapWeek {
  /** This week's one toward move. */
  move: string;
  done: boolean;
  /** "The struggles feel...", the user's own weekly rating. */
  feel: '' | 'bigger' | 'same' | 'smaller';
}

/** Life Map: values (bottom right), struggles inside (bottom left), away moves (top left), toward moves (top right). */
export interface LifeMap {
  values: string[];
  struggles: string[];
  away: string[];
  /** Toward moves, with where each came from ("Solve it", "Mine"...). */
  toward: { text: string; source: string }[];
  /** First-time setup finished. */
  setupDone: boolean;
  weeks: Record<ISODate, LifeMapWeek>;
  /** Optional: struggles box grows or shrinks with the weekly rating. */
  shrink: boolean;
  /** "Reflection and growth" answers (latest). */
  reflections: [string, string, string];
  /** Inbox suggestions the user waved off, so they don't come back. */
  dismissed: string[];
}

/** One use of a Mind skill. Trends reads counts and ratings only, never what was typed. */
export interface MindSession extends BaseRecord {
  date: ISODate;
  /** Skill id, for example "lx" (long exhale). */
  skillId: string;
  /** Minutes spent, rounded (0 for under 30 seconds). */
  minutes: number;
  /** False when ended early. */
  completed: boolean;
  helped: MindHelped | null;
  /** Feeling chips picked during the skill (e.g. Dropping anchor: "Anxious"). Empty if none. */
  feelings: string[];
  /** What was typed during the skill (one line, or a short summary for longer skills like Solve it). Private: never shown in Trends. */
  note: string;
  /**
   * Skill-specific picks, e.g. urge surfing's { urge, spot, wave: [ratings], waveSec: [seconds], outcome }
   * or STOP's { move, wants: [...] }. Labels and numbers for Trends; typed text goes in `note`.
   */
  details: MindDetails;
}

export type MindDetails = Record<string, string | number | boolean | string[] | number[]>;

/** Journal (Mind tab). Private writing; Trends only ever counts entries and mood tags. */
export interface JournalEntry extends BaseRecord {
  date: ISODate;
  kind: 'free' | 'prompt';
  /** The prompt, for prompted entries. */
  prompt: string;
  text: string;
  /** Optional mood tag. */
  mood: '' | 'Good' | 'Okay' | 'Low' | 'Rough';
}

// ---------- Food (Today's Food card, written by src/features/food) ----------

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
/** What was in a meal. The first four are the good stuff; the rest are common culprits. */
export type FoodTag =
  | 'protein'
  | 'veggies'
  | 'fruit'
  | 'whole-grains'
  | 'dairy'
  | 'gluten'
  | 'fried'
  | 'sugar'
  | 'spicy'
  | 'beans'
  | 'onion-garlic'
  | 'processed'
  | 'salty'
  | 'fizzy'
  | 'sweeteners'
  | 'alcohol'
  | 'caffeine';
export type Portion = 'light' | 'regular' | 'big';
/** How it felt afterward. 'meh' only appears on meals logged before Dec 4, 2026. */
export type MealFeel = 'good' | 'bloated' | 'sluggish' | 'heartburn' | 'gassy' | 'meh';

/** One meal or snack logged on one day: "Bison burger at Logan's · Lunch · Big · protein, gluten". */
export interface MealEntry extends BaseRecord {
  date: ISODate;
  slot: MealSlot;
  /** What it was, as tapped from a saved meal or typed. */
  name: string;
  tags: FoodTag[];
  portion: Portion;
  /** Optional. null = not tracked for this meal. */
  proteinGrams: number | null;
  /** null = "Ask me later" (the card asks an hour after eating). */
  feel: MealFeel[] | null;
}

/** A meal saved for one-tap logging. Its tags and grams fill in when tapped. */
export interface SavedMeal {
  name: string;
  tags: FoodTag[];
  proteinGrams: number | null;
}

/** Food settings. One per user (id `foodPrefs:<userId>`). */
export interface FoodPrefsRecord extends BaseRecord {
  /** Meals saved for one-tap logging, oldest first. The Food tab edits these. */
  savedMeals: SavedMeal[];
  /** Whether the Food card on Today was left open. */
  open: boolean;
  /** Tags the Food tab's recipe list skips. */
  avoid: FoodTag[];
}

// ---------- Reminders (written by src/features/reminders) ----------

export type ReminderKind = 'checkin' | 'custom' | 'followup';
/** Daily: "HH:MM" (24h) on picked weekdays (0 = Sunday). Once: an ISO timestamp. */
export type ReminderSchedule =
  | { type: 'daily'; time: string; days: number[] }
  | { type: 'once'; at: string };

/** One reminder: a check-in, one the user made, or a check-back from another feature. */
export interface Reminder extends BaseRecord {
  kind: ReminderKind;
  title: string;
  body: string;
  /** In-app route it opens, e.g. "/today". '' = none. */
  link: string;
  schedule: ReminderSchedule;
  enabled: boolean;
  /** Keep nudging until it's marked done (uses the "Bug me" settings). */
  bugMe: boolean;
  /** Where it came from, e.g. "mind:solve-it". '' for check-ins and custom ones. */
  source: string;
}

export type ReminderStatus = 'done' | 'skipped' | 'snoozed';

/** What happened to one go of a reminder. id `<userId>:<reminderId>:<occurrence>`. */
export interface ReminderLogEntry extends BaseRecord {
  reminderId: string;
  /** The local date for daily reminders, "once" for one-time ones. */
  occurrence: string;
  status: ReminderStatus;
  /** When a snoozed reminder comes back. */
  snoozeUntil: string | null;
}

/** "Bug me" settings. One per user (id `reminderPrefs:<userId>`). */
export interface ReminderPrefsRecord extends BaseRecord {
  nagEveryMin: number;
  /** Total nudges, counting the first one. */
  nagMaxTimes: number;
}

/** The shape of an exported backup file. */
export interface BackupFile {
  app: 'body-by-devin';
  /** Version of this backup file format. */
  backupVersion: 1;
  /** Version of the data model the records follow. */
  schemaVersion: number;
  exportedAt: string;
  data: {
    dailyLogs: DailyLog[];
    settings: UserSettings[];
    /** Added in schema version 2. Older backups don't have these. */
    bodyCheckIns: BodyCheckIn[];
    workouts: WorkoutRecord[];
    /** Added in schema version 3. Older backups don't have these. */
    quotePrefs: QuotePrefsRecord[];
    quoteDays: QuoteDayRecord[];
    quoteFavorites: QuoteFavoriteRecord[];
    /** Added in schema version 4. */
    goalPrefs: GoalPrefsRecord[];
    /** Added in schema version 5. Older backups get water days from dailyLogs.waterCups. */
    waterSettings: WaterSettingsRecord[];
    waterDays: WaterDay[];
    /** Added in schema version 6. */
    spotCheckIns: SpotCheckIn[];
    /** Added in schema version 7. Older backups keep the movement data on the device. */
    movementEntries: MovementEntry[];
    movementPrefs: MovementPrefsRecord[];
    /** Added in schema version 8. Older backups keep the food data on the device. */
    mealEntries: MealEntry[];
    foodPrefs: FoodPrefsRecord[];
    /** Added in schema version 9. Older backups keep saved workouts on the device. */
    savedWorkouts: SavedWorkout[];
    /** Added in schema version 10. Older backups keep runs on the device. */
    runSessions: RunSession[];
    /** Added in schema version 11. Older backups keep Mind data on the device. */
    mindPrefs: MindPrefsRecord[];
    mindSessions: MindSession[];
    /** Added in schema version 12. Older backups keep the journal on the device. */
    journalEntries: JournalEntry[];
    /** Added in schema version 13. Older backups keep reminders on the device. */
    reminders: Reminder[];
    reminderLog: ReminderLogEntry[];
    reminderPrefs: ReminderPrefsRecord[];
  };
}

/**
 * A saved copy of data pulled from an outside source (USDA, Open Food Facts,
 * wger), so the app works offline and makes fewer requests. Not included in
 * backups, since it can always be pulled again.
 */
export interface CachedRecord<T = unknown> extends BaseRecord {
  /** What this is, e.g. "fdc:food:171688". Unique per user. */
  key: string;
  /** Which trusted source it came from (id from src/content/sources.ts). */
  sourceId: string;
  /** ISO timestamp of when it was pulled. */
  fetchedAt: string;
  /** Epoch ms after which it should be refreshed (still used if offline). */
  expiresAt: number;
  payload: T;
}

/** Names of the record collections, used for change notifications. */
export type CollectionName =
  | 'dailyLogs'
  | 'settings'
  | 'bodyCheckIns'
  | 'workouts'
  | 'quotePrefs'
  | 'quoteDays'
  | 'quoteFavorites'
  | 'goalPrefs'
  | 'waterSettings'
  | 'waterDays'
  | 'spotCheckIns'
  | 'movementEntries'
  | 'movementPrefs'
  | 'mealEntries'
  | 'foodPrefs'
  | 'savedWorkouts'
  | 'runSessions'
  | 'mindPrefs'
  | 'mindSessions'
  | 'journalEntries'
  | 'reminders'
  | 'reminderLog'
  | 'reminderPrefs';
