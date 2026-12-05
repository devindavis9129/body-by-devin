/**
 * First-time tab tutorials. ALL the wording lives here, so it can be
 * edited in one place. One tutorial per bottom-nav tab, shown the first
 * time that tab is opened.
 *
 * - kind 'card': one pop-up card.
 * - kind 'spotlight': dims the screen and points at real things on it.
 *   Each step's `target` matches a `data-tutorial="..."` attribute.
 *   If a target isn't on screen, that step is skipped.
 */

export interface TutorialStep {
  text: string;
  /** data-tutorial value to highlight (spotlight only). */
  target?: string;
}

export interface Tutorial {
  id: string;
  /** Tab path it belongs to. Shows only on this exact path. */
  path: string;
  /** Name shown in Settings. */
  label: string;
  kind: 'card' | 'spotlight';
  steps: TutorialStep[];
}

export const TUTORIALS: Tutorial[] = [
  {
    id: 'today',
    path: '/today',
    label: 'Today',
    kind: 'spotlight',
    steps: [
      {
        target: 'today-header',
        text: "This is home base. Log what you can, skip what you can't. No streaks to break.",
      },
      {
        target: 'today-bodymap',
        text: "Tap a spot on the body map to log how it feels. Colors fade so you can see what you've been ignoring. Looking at you, core.",
      },
      {
        target: 'today-cards',
        text: 'Your goal cards live down here. Add or remove them anytime.',
      },
    ],
  },
  {
    id: 'trends',
    path: '/trends',
    label: 'Trends',
    kind: 'spotlight',
    steps: [
      { target: 'trends-chips', text: 'Flip between Feel, Food, Move, and Mind up here.' },
      {
        target: 'trends-why',
        text: 'Worth noticing is where the app connects the dots for you. Give it a couple weeks of logs.',
      },
    ],
  },
  {
    id: 'move',
    path: '/move',
    label: 'Move',
    kind: 'card',
    steps: [
      {
        text: "Every routine has a floor, middle, and ceiling version. Pick based on the day you're having, not the day you wish you were having.",
      },
    ],
  },
  {
    id: 'food',
    path: '/food',
    label: 'Food',
    kind: 'card',
    steps: [
      {
        text: "Log a meal with quick taps, no calorie math. Tag the good stuff and the usual suspects. Not sure how it sat yet? We'll ask later.",
      },
    ],
  },
  {
    id: 'mind',
    path: '/mind',
    label: 'Mind',
    kind: 'card',
    steps: [
      {
        text: "Pick how your head's doing up top and the tools below will match it. Every skill walks you through step by step. Help is always one tap away at 988.",
      },
    ],
  },
  {
    id: 'reminders',
    path: '/reminders',
    label: 'Reminders',
    kind: 'card',
    steps: [
      {
        text: "Set when you want a nudge and how pushy it should be. 'Bug me' means it keeps asking until you answer.",
      },
    ],
  },
];

/** The tutorial to show on this path, if it hasn't been seen yet. */
export function pendingTutorial(path: string, seen: Record<string, string>): Tutorial | null {
  return TUTORIALS.find((t) => t.path === path && !seen[t.id]) ?? null;
}
