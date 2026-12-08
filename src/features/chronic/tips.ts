// Ease chronic pain: "What helps" and "When to call a doctor" per spot (Dec 8, 2026).
// All in our own words from claude/trusted-sources.md (Chronic pain section).
// General info, not a diagnosis. No diet claims.
import type { Citation } from '../../content/types';

export type TipGroup = 'back' | 'neck' | 'shoulder' | 'hip' | 'knee' | 'head' | 'other';

export interface PainTips {
  group: TipGroup;
  title: string;
  helps: string[];
  /** Call a doctor or provider. */
  call: string[];
  /** Get help right away (911 or the ER). */
  now: string[];
  cite: Citation;
}

const MEDLINE = (page: string): Citation => ({ sourceIds: ['medlineplus'], sourceUrl: `https://medlineplus.gov/ency/${page}` });

/** For every spot: what the research says about long-term pain in general. */
export const GENERAL: { helps: string[]; cite: Citation } = {
  helps: [
    'Keep moving as much as the pain lets you. Ease back into things slowly instead of stopping.',
    'Yoga, tai chi, mindfulness, and relaxation practice may help a little with day-to-day pain.',
    'If pain is shaping your days, a doctor or physical therapist can help build a plan.',
  ],
  cite: { sourceIds: ['nccih-pain', 'niams-back'], sourceUrl: 'https://www.nccih.nih.gov/health/providers/digest/mind-and-body-approaches-for-chronic-pain' },
};

export const TIPS: Record<TipGroup, PainTips> = {
  back: {
    group: 'back',
    title: 'Back',
    helps: [
      'Heat can ease it. Cold packs help with pain, warmth helps blood flow.',
      'For back pain that sticks around, exercise, yoga, tai chi, and mindfulness have the best support.',
      'Sitting a long time? Get up and change position often. On long drives, stop and walk around.',
      'Sleep on your side with a pillow between your knees, or on your back with one under your knees.',
      'Carry less at once and make an extra trip.',
    ],
    call: [
      "It's not getting better after a few weeks",
      'Tingling or numbness',
      "Severe pain that treatment isn't helping",
      'Pain after a fall or injury',
    ],
    now: ['Trouble peeing, weakness or numbness in your legs, a fever, or weight loss you can\'t explain, along with the back pain'],
    cite: { sourceIds: ['niams-back', 'acp-lbp'], sourceUrl: 'https://www.niams.nih.gov/community-outreach-initiative/understanding-muscle-health/living-with-back-pain' },
  },
  neck: {
    group: 'neck',
    title: 'Neck',
    helps: ['Heat or ice can ease it.', 'For neck pain that keeps coming back, ask about physical therapy to learn stretches and strength moves that fit you.'],
    call: ["A new flare isn't easing after a week of self-care", 'Numbness, tingling, or weakness in your arm or hand'],
    now: ['Neck, jaw, or arm pain with shortness of breath, sweating, or feeling sick to your stomach (possible heart attack signs)'],
    cite: MEDLINE('article/003025.htm'),
  },
  shoulder: {
    group: 'shoulder',
    title: 'Shoulder',
    helps: [
      'Stretching and strength work for the shoulder and rotator cuff help. A provider or physical therapist can show you which moves.',
      'If it tends to flare after exercise, ice it afterward.',
      "Don't carry a bag or backpack on just one shoulder.",
    ],
    call: ['Pain still there after 2 to 4 weeks of home care', 'Swelling, or red or blue skin around the shoulder', 'Trouble moving it, or pain even when someone else moves your arm'],
    now: ['Sudden shoulder pain with chest pressure, especially on the left side (possible heart attack sign)'],
    cite: MEDLINE('article/003171.htm'),
  },
  hip: {
    group: 'hip',
    title: 'Hip',
    helps: [
      "Try not to stand in one spot for long. When you do, keep your weight even on both legs and stand on something cushioned if you can.",
      "Sleep on the side that doesn't hurt, with a pillow between your legs.",
      'Ease off whatever sets it off.',
    ],
    call: ["A new flare isn't easing after a week of home care", 'A fever or rash with it', 'Pain in both hips and other joints'],
    now: ["You can't move your hip or put weight on that leg"],
    cite: MEDLINE('article/003179.htm'),
  },
  knee: {
    group: 'knee',
    title: 'Knee',
    helps: ['Sleep with a pillow under or between your knees.', 'Ease off whatever sets it off, then build back up slowly.'],
    call: [
      "A new flare isn't easing after a few days of home care",
      'Fever, redness, warmth, or a lot of swelling around the knee',
      'Your knee buckles, clicks, or locks',
      'Pain, swelling, numbness, or a bluish color in the calf below it',
    ],
    now: ["You can't put weight on it, or it's very painful even when resting"],
    cite: MEDLINE('article/003187.htm'),
  },
  head: {
    group: 'head',
    title: 'Head',
    helps: ['Notice what comes before a bad day. Worth noticing on Trends can spot patterns once you have a few weeks of ratings.'],
    call: ['Your headaches change pattern or start feeling different'],
    now: [
      'A sudden, explosive headache, or the worst you\'ve ever had (even if you get headaches a lot)',
      'A headache with fever, stiff neck, and throwing up',
      'A headache after a head injury, or right after hard exercise',
    ],
    cite: MEDLINE('patientinstructions/000424.htm'),
  },
  other: {
    group: 'other',
    title: 'Other spots',
    helps: ['Ease off whatever sets it off, then build back up slowly.'],
    call: ['It keeps getting worse, or something new shows up', 'Swelling, redness, warmth, or a fever', 'Numbness, tingling, or weakness', 'Pain after a fall or injury'],
    now: [],
    cite: { sourceIds: ['medlineplus'] },
  },
};

const GROUP_OF: Record<string, TipGroup> = {
  'upper-back': 'back', 'mid-back': 'back', 'lower-back': 'back',
  neck: 'neck',
  'shoulder-l': 'shoulder', 'shoulder-r': 'shoulder',
  'hip-l': 'hip', 'hip-r': 'hip',
  'knee-l': 'knee', 'knee-r': 'knee',
  head: 'head',
};

export const tipGroupOf = (spotId: string): TipGroup => GROUP_OF[spotId] ?? 'other';

/** One tips block per kind of spot, in the order the spots are listed. */
export function tipsFor(spotIds: string[]): PainTips[] {
  return [...new Set(spotIds.map(tipGroupOf))].map((g) => TIPS[g]);
}

/** A rough pain day: any spot at 7+ or a flare-up. */
export const isRoughPainDay = (entries: { pain: number | null; flare: boolean }[]) => entries.some((e) => e.flare || (e.pain ?? 0) >= 7);

/** Mind skills for a rough pain day, with the why in plain words. */
export const PAIN_SKILLS: { id: string; why: string }[] = [
  { id: 'lx', why: 'Slow breathing to take the edge off' },
  { id: 'bs', why: 'Notice the pain without fighting it' },
  { id: 'da', why: 'Stay steady when it spikes' },
  { id: 'solve', why: 'Plan a lighter day around it' },
];
