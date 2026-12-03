import type { ComponentType } from 'react';

/** One goal a feature offers in the "Your goals" picker. */
export interface GoalDefinition {
  /** Stable id saved in GoalPrefs. Never rename once shipped. */
  id: string;
  /** Card title, e.g. "Drink more water". */
  label: string;
  /** Emoji or icon name shown on the card. */
  icon: string;
  /** One short line under the label. */
  description: string;
  /** Lower numbers show first in the picker. */
  order: number;
  /**
   * Optional settings screen. If set, the picker card shows an
   * "Adjust" link and Settings > Your goals links to it.
   */
  SettingsScreen?: ComponentType<{ userId: string; onDone: () => void }>;
  /** Runs once when the goal is first turned on (e.g. save defaults). */
  onEnable?: (userId: string) => Promise<void>;
}

/** Saved picks. One record per user. */
export interface GoalPrefs {
  userId: string;
  goals: string[];
  updatedAt: string; // ISO time
}

/** What the shared data layer must provide for goals. */
export interface GoalStore {
  getPrefs(userId: string): Promise<GoalPrefs | null>;
  savePrefs(prefs: GoalPrefs): Promise<void>;
}

/** Setup needs at least this many picks before "Next" unlocks. */
export const MIN_GOALS = 1;
