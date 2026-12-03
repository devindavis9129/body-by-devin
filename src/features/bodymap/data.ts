// Storage for the Body Map, behind a small interface.
// Backed by the app's shared data layer (src/data), so check-ins get a userId,
// are included in backups, and move to the cloud along with everything else.
import { data } from '../../data';
import type { BodyCheckIn, SpotCheckIn, WorkoutRecord } from './types';

/** What the Body Map needs to save when you tap "Save check-in". */
export type CheckInInput = Pick<BodyCheckIn, 'date' | 'zone' | 'fine' | 'feel' | 'followUps' | 'savedAt'>;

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
  subscribe(onChange) {
    return data.subscribe((c) => {
      if (c === 'bodyCheckIns' || c === 'workouts' || c === 'spotCheckIns') onChange();
    });
  },
};
