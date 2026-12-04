// Data for the "Figure out what happened" skills (kept apart from the screens so they're easy to test).
// Designs: claude/mind-skill-solve-it.md, -chain-analysis.md, -check-the-facts.md, -thought-record.md (project).
import { BUILT_SKILLS } from './skills';

// ---------- Thinking traps (our own wording) ----------
export interface Trap {
  name: string;
  def: string;
  example: string;
  tryLine: string;
}
export const TRAPS: Trap[] = [
  { name: 'All-or-nothing', def: 'Seeing things in only two boxes: total success or total failure.', example: "If I'm not perfect at this, I'm a failure.", tryLine: "Where's the middle ground?" },
  { name: 'Catastrophizing', def: 'Jumping straight to the worst possible outcome.', example: 'If I mess up this talk, my career is over.', tryLine: "What's most likely to happen?" },
  { name: 'Mind-reading', def: 'Assuming you know what someone else is thinking.', example: "They think I'm annoying.", tryLine: 'What would I need to ask to actually know?' },
  { name: 'Fortune-telling', def: 'Treating a bad prediction like a fact.', example: 'This is going to go badly.', tryLine: "I don't know how it'll go yet." },
  { name: 'Should statements', def: 'Rigid rules for yourself or others.', example: 'I should be over this by now.', tryLine: "It would help if... / I'd like to..." },
  { name: 'Labeling', def: 'Turning one action into your whole identity.', example: "I'm such an idiot.", tryLine: "I made a mistake. That's it." },
  { name: 'Personalizing', def: 'Blaming yourself for things outside your control.', example: "They're quiet. It must be something I did.", tryLine: 'What else could be going on for them?' },
  { name: 'Discounting the positive', def: 'Brushing off what went right.', example: "That doesn't count. Anyone could do it.", tryLine: 'What did I actually do well?' },
  { name: 'Emotional reasoning', def: 'Treating a feeling as proof.', example: 'I feel like a burden, so I must be one.', tryLine: "Feelings are real, but they aren't facts." },
  { name: 'Overgeneralizing', def: 'One bad thing becomes always or never.', example: 'This always happens to me.', tryLine: 'Is it really always?' },
];

/** "I'm having the thought that ..." keeps "I" capitalized and lowercases anything else. */
export function lowerFirst(t: string): string {
  const s = (t || '').trim();
  if (!s) return '...';
  return /^I\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
}

/** The three unhooking layers for the ACT path. */
export function unhookLayers(hot: string): string[] {
  const h = hot.trim() || 'Your thought';
  return [h, `I'm having the thought that ${lowerFirst(h)}`, `I notice I'm having the thought that ${lowerFirst(h)}`];
}

// ---------- Check the facts ----------
export const FACT_FEELINGS = ['Angry', 'Anxious', 'Sad', 'Hurt', 'Ashamed', 'Guilty', 'Jealous', 'Embarrassed', 'Afraid', 'Frustrated'];
const JUDGE = [
  'always', 'never', 'should', "shouldn't", 'rude', 'disrespectful', 'lazy', 'selfish', 'stupid', 'hates me', "doesn't care",
  "don't care", 'ruined', 'everyone', 'nobody', 'terrible', 'awful', 'ridiculous', 'on purpose',
];

/** Judgment words a camera couldn't see. A gentle flag, never a block. */
export function flagWords(text: string): string[] {
  const low = ` ${text.toLowerCase().replace(/[’‘]/g, "'")} `;
  return JUDGE.filter((w) => new RegExp(`[^a-z']${w.replace(/'/g, "'")}[^a-z']`).test(low));
}

export type FactQ = 'ev' | 'alt' | 'worst' | 'friend' | 'mind';
export const FACT_QUESTIONS: Record<FactQ, { q: string; fields: { label: string; ph: string }[] }> = {
  ev: { q: "What backs the story up? What doesn't?", fields: [{ label: 'For', ph: 'What supports it' }, { label: 'Against', ph: "What doesn't fit it" }] },
  alt: { q: 'What else could explain it?', fields: [{ label: 'Maybe', ph: 'Another possibility' }, { label: 'Or maybe', ph: 'One more' }] },
  worst: { q: 'Worst case, most likely, and could you handle it?', fields: [{ label: 'Worst case', ph: '' }, { label: 'Most likely', ph: '' }, { label: 'Could I handle it?', ph: '' }] },
  friend: { q: 'What would you tell a friend who said this?', fields: [{ label: "I'd tell them", ph: '' }] },
  mind: { q: 'Are you mind-reading or fortune-telling?', fields: [] },
};
export const factSteps = (len: 'quick' | 'full'): FactQ[] => (len === 'quick' ? ['ev', 'alt', 'friend'] : ['ev', 'alt', 'worst', 'friend', 'mind']);

// ---------- Chain analysis ----------
export const CHAIN_BEHAVIORS = ['Used', 'Drank', 'Blew up', 'Shut down', 'Skipped something', 'Ate past full', 'Spent', 'Hurt myself', 'Other'];
export const CHAIN_HURT = 'Hurt myself';
export const CHAIN_VULNERABLE = ['Poor sleep', 'Hungry', 'Sick or in pain', 'Stressed', 'Used something', 'Conflict', 'Lonely'];
export const CHAIN_AFTER = ['Relief', 'Calm', 'Numb', 'Rush', 'Shame', 'Guilt', 'Regret', 'Worse'];
export type LinkType = 'thought' | 'feeling' | 'body' | 'urge' | 'did' | 'event';
export const LINK_TYPES: { id: LinkType; label: string; color: string }[] = [
  { id: 'thought', label: 'Thought', color: 'var(--accent)' },
  { id: 'feeling', label: 'Feeling', color: '#e6a578' },
  { id: 'body', label: 'Body sensation', color: '#d6c27a' },
  { id: 'urge', label: 'Urge', color: '#f08c75' },
  { id: 'did', label: 'Something I did', color: '#a9c79a' },
  { id: 'event', label: 'Something that happened', color: 'var(--muted)' },
];
export type ChainPart = LinkType | 'vul' | 'prompt' | 'beh' | 'after';

/**
 * "Break the chain": skills that fit each kind of card. Only skills already built show
 * (Devin's call), so new ones appear here as they ship.
 */
const FIX_ALL: Partial<Record<ChainPart, string[]>> = {
  thought: ['tr', 'facts', 'da'],
  feeling: ['name', 'opp', 'da', 'lx'],
  body: ['tipp', 'lx'],
  urge: ['urge'],
  did: ['stop'],
  event: ['facts', 'ra', 'solve'],
  vul: ['please', 'solve'],
  prompt: ['stop', 'ra'],
};
export function fixesFor(part: ChainPart, built: ReadonlySet<string> = BUILT_SKILLS): string[] {
  return (FIX_ALL[part] ?? []).filter((id) => built.has(id));
}

// ---------- Solve it ----------
export const SOLVE_TYPES = ['A conversation', 'A situation', 'A habit', 'A plan'];
export const SOLVE_STARTERS = ['Talk to them', 'Ask for help', 'Set a limit', 'Wait and see', 'Change my part'];
export const SOLVE_WHEN = ['Now', 'Today', 'Tomorrow', 'This week'];
export const VALUES = ['Respect', 'Honesty', 'Family', 'Health', 'Peace', 'Fairness', 'Independence', 'Being a good friend', 'Being a good partner'];

export interface SolveOption {
  text: string;
  effort: '' | 'easy' | 'hard';
  payoff: '' | 'little' | 'lot';
  values: '' | 'yes' | 'no';
}
/** Easy +1, helps a lot +2, fits my values +3, not my values -2: a harder values move can beat an easy one. */
export function solveScore(o: SolveOption): number {
  return (o.effort === 'easy' ? 1 : 0) + (o.payoff === 'lot' ? 2 : 0) + (o.values === 'yes' ? 3 : o.values === 'no' ? -2 : 0);
}
/** Options that involve another person get a "Plan the conversation" nudge once that skill exists. */
export const involvesSomeone = (text: string) => /talk|limit|ask|tell|say/i.test(text);
