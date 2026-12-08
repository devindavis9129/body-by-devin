// Storage for the Body Map, behind a small interface.
// Backed by the app's shared data layer (src/data), so check-ins get a userId,
// are included in backups, and move to the cloud along with everything else.
import { data } from '../../data';
import { BODY_PART_ZONE } from '../move/bodyParts';
import { sickDates } from '../sick/sick';
import type { BodyCheckIn, SpotCheckIn, WorkoutRecord, ZoneId } from './types';

/** What the Body Map needs to save when you tap "Save check-in". */
export type CheckInInput = Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt' | 'parts'>;

export interface BodyMapStore {
  /** Body check-ins for one user on one local day. */
  getCheckIns(userId: string, date: string): Promise<BodyCheckIn[]>;
  /** Save (or replace) one zone's check-in for the day. */
  saveCheckIn(userId: string, entry: CheckInInput): Promise<BodyCheckIn>;
  /** Workouts on or after `sinceDate`. Written by the future workout check-in box. */
  getWorkouts(userId: string, sinceDate: string): Promise<WorkoutRecord[]>;
  /** Optional: other spots (knees, feet...) for one day. */
  getSpotCheckIns?(userId: string, date: string): Promise<SpotCheckIn[]>;
  saveSpotCheckIn?(userId: string, entry: Omit<CheckInInput, 'zone'> & { spot: SpotCheckIn['spot'] }): Promise<SpotCheckIn>;
  /** Optional: stretches on or after `sinceDate`, as body map zones. */
  getStretches?(userId: string, sinceDate: string): Promise<{ date: string; zones: ZoneId[] }[]>;
  /** Optional: days marked sick ("I'm sick"), so they don't count toward "neglected". */
  getSickDates?(userId: string): Promise<Set<string>>;
  /** Optional: get told when check-ins or workouts change, so the map stays current. */
  subscribe?(onChange: () => void): () => void;
}

/** Guard: the data layer only ever holds the signed-in user's data. */
function checkUser(userId: string) {
  if (userId !== data.getUserId()) throw new Error('Body Map: userId does not match the current user.');
}

export const bodyMapStore: BodyMapStore = {
  async getCheckIns(userId, date) {
    checkUser(userId);
    return data.getBodyCheckIns(date);
  },
  async saveCheckIn(userId, entry) {
    checkUser(userId);
    return data.saveBodyCheckIn(entry);
  },
  async getWorkouts(userId, sinceDate) {
    checkUser(userId);
    return data.listWorkouts(sinceDate);
  },
  async getSpotCheckIns(userId, date) {
    checkUser(userId);
    return data.getSpotCheckIns(date);
  },
  async saveSpotCheckIn(userId, entry) {
    checkUser(userId);
    return data.saveSpotCheckIn(entry);
  },
  async getStretches(userId, sinceDate) {
    checkUser(userId);
    const entries = await data.listMovementEntries();
    return entries
      .filter((e) => e.type === 'stretch' && e.date >= sinceDate)
      .map((e) => ({ date: e.date, zones: [...new Set(e.bodyParts.map((p) => BODY_PART_ZONE[p]))] }));
  },
  async getSickDates(userId) {
    checkUser(userId);
    return sickDates(await data.listDailyLogs());
  },
  subscribe(onChange) {
    return data.subscribe((c) => {
      if (c === 'bodyCheckIns' || c === 'workouts' || c === 'spotCheckIns' || c === 'movementEntries') onChange();
    });
  },
};
