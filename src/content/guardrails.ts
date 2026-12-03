/**
 * Safety guardrails. Based on NIDDK's "Gas in the Digestive Tract" guidance
 * on when to see a doctor, written in the app's own words (never copied).
 *
 * Nothing here diagnoses anything. It only suggests a check-in with a doctor,
 * gently, when the signs NIDDK points to show up.
 */
import type { Citation } from './types';
import type { ISODate, Rating } from '../data/types';

export const GUARDRAIL_CITATION: Citation = { sourceIds: ['niddk-gas'] };

/** Symptoms the tracker can let the user log later. */
export type RedFlagSymptom = 'suddenChange' | 'pain' | 'constipation' | 'diarrhea' | 'weightLoss';

/** "Talk to a doctor if..." (app's own words, based on NIDDK). */
export const TALK_TO_A_DOCTOR_IF: { id: RedFlagSymptom | 'bothersome'; text: string }[] = [
  { id: 'suddenChange', text: 'Your gas or bloating suddenly changes or feels different from your usual.' },
  { id: 'pain', text: 'It comes with belly pain.' },
  { id: 'constipation', text: "It comes with constipation (you're having trouble going)." },
  { id: 'diarrhea', text: 'It comes with diarrhea.' },
  { id: 'weightLoss', text: "You're losing weight without trying." },
  { id: 'bothersome', text: "It's bugging you enough that it gets in the way of your day." },
];

/** Short plain labels for symptoms, for use inside sentences. */
const SYMPTOM_LABEL: Record<RedFlagSymptom, string> = {
  suddenChange: 'a sudden change in how your belly feels',
  pain: 'belly pain',
  constipation: 'constipation',
  diarrhea: 'diarrhea',
  weightLoss: 'weight loss you weren\'t trying for',
};

/** House rules every content chat follows (from the trusted sources doc). */
export const CONTENT_RULES = [
  'Paraphrase in the app\'s own voice. Always show the source name and link.',
  'Never copy text or images from read-only sources.',
  'No crash diets, no extreme restriction, no medical diagnosis.',
  'Point to a doctor when NIDDK\'s red flags apply.',
] as const;

export interface DoctorNudge {
  /** Why the nudge fired. Handy for not repeating the same nudge. */
  reasons: ('bloatSpike' | 'bloatPersistent' | RedFlagSymptom)[];
  title: string;
  message: string;
  /** The full "talk to a doctor if" list, to show under a "Why?" link. */
  checklist: typeof TALK_TO_A_DOCTOR_IF;
  cite: Citation;
}

export interface BloatEntry {
  date: ISODate;
  bloat: Rating | null;
}

/** Tuning knobs, kept in one place. */
export const NUDGE_RULES = {
  /** A score this high or higher counts as "high". */
  highScore: 4,
  /** Today counts as a spike if it's at least this much above the usual. */
  spikeJump: 2,
  /** Need this many earlier scored days to know what "usual" is. */
  minBaselineDays: 3,
  /** How many earlier scored days make up "usual". */
  baselineDays: 14,
  /** High on this many of the last `persistentWindow` scored days = persistent. */
  persistentCount: 3,
  persistentWindow: 5,
} as const;

/**
 * Decide whether to show a gentle "check with your doctor" nudge.
 * Returns null when there's nothing to say (which is most of the time).
 *
 * Not wired into the tracker yet. The tracker will call it with recent logs
 * and any red-flag symptoms the user logs.
 */
export function checkDoctorNudge(input: {
  /** Recent daily logs, any order. Days without a bloat score are ignored. */
  logs: BloatEntry[];
  /** Red-flag symptoms the user logged recently. */
  symptoms?: RedFlagSymptom[];
}): DoctorNudge | null {
  const scored = input.logs
    .filter((l): l is BloatEntry & { bloat: Rating } => l.bloat !== null)
    .sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
  const symptoms = [...new Set(input.symptoms ?? [])];
  const reasons: DoctorNudge['reasons'] = [...symptoms];

  const latest = scored[0];
  if (latest) {
    const baseline = scored.slice(1, 1 + NUDGE_RULES.baselineDays);
    if (baseline.length >= NUDGE_RULES.minBaselineDays) {
      const usual = baseline.reduce((sum, l) => sum + l.bloat, 0) / baseline.length;
      if (latest.bloat >= NUDGE_RULES.highScore && latest.bloat - usual >= NUDGE_RULES.spikeJump) {
        reasons.push('bloatSpike');
      }
    }
    const recentHigh = scored
      .slice(0, NUDGE_RULES.persistentWindow)
      .filter((l) => l.bloat >= NUDGE_RULES.highScore).length;
    if (recentHigh >= NUDGE_RULES.persistentCount) reasons.push('bloatPersistent');
  }

  if (reasons.length === 0) return null;

  let message: string;
  if (symptoms.length > 0) {
    const list = joinWords(symptoms.map((s) => SYMPTOM_LABEL[s]));
    message = `You mentioned ${list}. That's worth running by your doctor, just to be safe. It's probably nothing serious, and checking is a smart move.`;
  } else if (reasons.includes('bloatSpike')) {
    message =
      "Your bloat jumped higher than your usual. One rough day happens to everyone. If it sticks around or feels different, it's worth a quick check with your doctor.";
  } else {
    message =
      "Your bloat has been on the high side for a few days. Not a reason to worry, but it's a good idea to mention it to your doctor.";
  }

  return {
    reasons,
    title: 'Maybe check in with your doctor',
    message,
    checklist: TALK_TO_A_DOCTOR_IF,
    cite: GUARDRAIL_CITATION,
  };
}

function joinWords(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
