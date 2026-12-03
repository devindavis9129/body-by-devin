// Water tracker: types, defaults, and the math behind the card.
// Amounts are stored in mL so totals stay right if someone changes units or cup size later.

export type WaterUnit = "oz" | "ml";

export interface WaterSettings {
  userId: string;
  unit: WaterUnit;       // how amounts are shown
  cupSize: number;       // in the chosen unit (8 = 8 oz)
  goalCups: number;      // cups per day
  updatedAt: string;     // ISO time
}

export interface WaterEntry {
  at: string;            // ISO time the cup was logged
  amountMl: number;
}

export interface WaterDayRecord {
  userId: string;
  date: string;          // YYYY-MM-DD
  entries: WaterEntry[];
}

// What the shared data layer needs to provide for this feature.
export interface WaterStore {
  getSettings(userId: string): Promise<WaterSettings | null>;
  saveSettings(settings: WaterSettings): Promise<void>;
  getDay(userId: string, date: string): Promise<WaterDayRecord | null>;
  saveDay(record: WaterDayRecord): Promise<void>;
}

export const OZ_TO_ML = 29.5735;

export function defaultWaterSettings(userId: string): WaterSettings {
  return { userId, unit: "oz", cupSize: 8, goalCups: 8, updatedAt: new Date().toISOString() };
}

export function toMl(amount: number, unit: WaterUnit): number {
  return unit === "oz" ? amount * OZ_TO_ML : amount;
}

export function fromMl(ml: number, unit: WaterUnit): number {
  return unit === "oz" ? ml / OZ_TO_ML : ml;
}

export function emptyDay(userId: string, date: string): WaterDayRecord {
  return { userId, date, entries: [] };
}

export function addCup(day: WaterDayRecord, s: WaterSettings, now = new Date()): WaterDayRecord {
  return { ...day, entries: [...day.entries, { at: now.toISOString(), amountMl: toMl(s.cupSize, s.unit) }] };
}

export function undoLastCup(day: WaterDayRecord): WaterDayRecord {
  return { ...day, entries: day.entries.slice(0, -1) };
}

export interface WaterProgress {
  cups: number;          // cups so far today (rounded to 0.1)
  goalCups: number;
  totalAmount: number;   // in the chosen unit, rounded
  goalAmount: number;
  extraCups: number;     // cups past the goal (0 until goal is hit)
  goalHit: boolean;
}

export function getProgress(day: WaterDayRecord, s: WaterSettings): WaterProgress {
  const totalMl = day.entries.reduce((sum, e) => sum + e.amountMl, 0);
  const cupMl = toMl(s.cupSize, s.unit);
  const cups = Math.round((totalMl / cupMl) * 10) / 10;
  return {
    cups,
    goalCups: s.goalCups,
    totalAmount: Math.round(fromMl(totalMl, s.unit)),
    goalAmount: Math.round(s.cupSize * s.goalCups),
    extraCups: Math.max(0, Math.round((cups - s.goalCups) * 10) / 10),
    goalHit: cups >= s.goalCups,
  };
}

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
