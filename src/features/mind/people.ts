// Data for the Deal with people skills. Design: claude/mind-skill-dearman-give-fast.md (project).

export type Priority = 'obj' | 'rel' | 'self';
export const PRIORITIES: { id: Priority; label: string; skill: string }[] = [
  { id: 'obj', label: 'Getting what I want', skill: 'DEARMAN' },
  { id: 'rel', label: 'Keeping the relationship', skill: 'GIVE' },
  { id: 'self', label: 'Keeping my self-respect', skill: 'FAST' },
];
export const TALK_FEELINGS = ['frustrated', 'hurt', 'worried', 'overwhelmed', 'disappointed', 'stressed', 'left out', 'anxious', 'angry', 'sad'];
export const CONFIDENCE = ['Stand or sit up tall', 'Eye contact, or look at their forehead', 'Steady, even voice', "Don't trail off at the end of sentences"];
const ATTACK = ['stupid', 'ridiculous', 'always', 'never', 'lazy', 'selfish', "you're so", 'or else', "or i'll", 'whatever', 'you never', 'you always', 'pathetic', 'crazy'];

export const CHECKS: Record<'give' | 'fast', { name: string; cue: string }[]> = {
  give: [
    { name: 'Gentle', cue: 'No attacks, threats or judging. Watch your tone.' },
    { name: 'Interested', cue: "Listen. Ask one real question. Don't interrupt." },
    { name: 'Validate', cue: 'Say what makes sense about their side: "I get that..."' },
    { name: 'Easy manner', cue: 'Light touch. A little humor or a smile where it fits.' },
  ],
  fast: [
    { name: 'Fair', cue: 'Fair to you AND to them.' },
    { name: 'No extra apologies', cue: "Don't apologize for asking, for having needs, or for existing." },
    { name: 'Stick to your values', cue: "Don't give up what matters to you just to keep the peace." },
    { name: 'Truthful', cue: 'No exaggerating, no excuses, no white lies.' },
  ],
};

/** Words that can sound like an attack (GIVE: Gentle). */
export function attackWords(text: string): string[] {
  const low = ` ${text.toLowerCase().replace(/[’‘]/g, "'")} `;
  return ATTACK.filter((w) => low.includes(w));
}
/** How many times the script apologizes (FAST: no extra apologies). */
export const sorryCount = (text: string) => (text.toLowerCase().match(/sorry|apologi/g) ?? []).length;

export interface Talk {
  describe: string;
  feelings: string[];
  feelOwn: string;
  assertType: 'asking for' | 'saying no to';
  assert: string;
  reinforce: string;
  question: string;
  validate: string;
}

const sentence = (s: string) => {
  const t = s.trim().replace(/\.+$/, '');
  return t ? `${t}.` : '';
};

/** The text message, in order: validate, describe, express, assert, reinforce, question. */
export function buildScript(t: Talk): string {
  const feel = [...t.feelings, t.feelOwn.trim()].filter(Boolean).join(' and ');
  const v = t.validate.trim().replace(/^i get that\s*/i, '');
  return [
    v ? sentence(`I get that ${v}`) : '',
    sentence(t.describe),
    feel ? `I feel ${feel}.` : '',
    t.assert.trim() ? sentence(`I'm ${t.assertType} ${t.assert.trim()}`) : '',
    sentence(t.reinforce),
    t.question.trim() ? t.question.trim().replace(/\?*$/, '?') : '',
  ]
    .filter(Boolean)
    .join(' ');
}
