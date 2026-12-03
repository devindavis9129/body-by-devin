// Shared types for the Body Map feature.
// The stored records (BodyCheckIn, WorkoutRecord) live in the shared data layer
// so other features (Tracker, Check-ins, workouts) can read them too.
export type {
  ZoneId,
  Feeling,
  Level,
  FollowUpKey,
  BodyCheckIn,
  WorkoutRecord,
  SpotId,
  SpotCheckIn,
} from '../../data/types';

export type TrainStatus = 'none' | 'rest' | 'ready' | 'heads' | 'neg';
export type ZoneStatus = TrainStatus | 'hurt';
export type Build = 'm' | 'f';
export type View = 'front' | 'back';
