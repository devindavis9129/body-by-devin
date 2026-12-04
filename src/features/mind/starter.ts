// Starter questions: about needs and preferences, never symptoms. Picks 3 to 5 skills.
// Design: claude/mind-starter-questionnaire.md (project).
import { getSkill } from './skills';

export interface StarterQuestion {
  id: 'need' | 'when' | 'helps' | 'time' | 'exp' | 'skip';
  q: string;
  hint: string;
  multi: boolean;
  /** [option id, label, small line under it, picking it clears the others] */
  options: { id: string; label: string; sub?: string; only?: boolean }[];
}

export const STARTER_QUESTIONS: StarterQuestion[] = [
  {
    id: 'need',
    q: 'What brings you here?',
    hint: 'Pick any that fit.',
    multi: true,
    options: [
      { id: 'stress', label: 'Stress or worry' },
      { id: 'low', label: 'Feeling low' },
      { id: 'big', label: 'Big feelings or anger' },
      { id: 'urges', label: 'Urges', sub: 'drinking, using, other habits' },
      { id: 'over', label: 'Overthinking' },
      { id: 'people', label: 'People stuff' },
      { id: 'stuck', label: 'Feeling stuck or off track' },
      { id: 'tools', label: 'Just want some tools' },
    ],
  },
  {
    id: 'when',
    q: 'When do you want help most?',
    hint: 'Pick any that fit.',
    multi: true,
    options: [
      { id: 'now', label: 'In the moment' },
      { id: 'after', label: 'After something happens' },
      { id: 'before', label: 'Before something hard' },
    ],
  },
  {
    id: 'helps',
    q: 'What usually helps you?',
    hint: 'Pick any that fit.',
    multi: true,
    options: [
      { id: 'body', label: 'Body stuff', sub: 'breathing, moving, senses' },
      { id: 'think', label: 'Thinking it through' },
      { id: 'write', label: 'Writing it out' },
      { id: 'talk', label: 'Talking or planning' },
      { id: 'ns', label: 'Not sure yet', only: true },
    ],
  },
  {
    id: 'time',
    q: 'How much time do you usually have?',
    hint: 'Pick one.',
    multi: false,
    options: [
      { id: 'short', label: '1 to 2 minutes' },
      { id: 'mid', label: 'About 5' },
      { id: 'long', label: '10 or more' },
    ],
  },
  {
    id: 'exp',
    q: 'Done this kind of thing before?',
    hint: 'This changes how much we explain, not which skills you get.',
    multi: false,
    options: [
      { id: 'new', label: 'New to it' },
      { id: 'some', label: 'Heard of some' },
      { id: 'used', label: 'Have used DBT, CBT or ACT' },
    ],
  },
  {
    id: 'skip',
    q: 'Anything to skip?',
    hint: "We'll leave these out of your picks.",
    multi: true,
    options: [
      { id: 'breath', label: 'Breathing exercises feel bad' },
      { id: 'cold', label: "Cold water or hard exercise isn't OK for me" },
      { id: 'eyes', label: "I'd rather not close my eyes" },
      { id: 'none', label: 'Nothing', only: true },
    ],
  },
];

export type StarterAnswers = Record<string, string[]>;

/** Tap an option: toggles it, and handles "only" options like Nothing. */
export function toggleAnswer(q: StarterQuestion, current: string[], id: string): string[] {
  const opt = q.options.find((o) => o.id === id);
  if (!opt) return current;
  if (!q.multi) return current[0] === id ? [] : [id];
  if (current.includes(id)) return current.filter((x) => x !== id);
  if (opt.only) return [id];
  const onlyIds = new Set(q.options.filter((o) => o.only).map((o) => o.id));
  return [...current.filter((x) => !onlyIds.has(x)), id];
}

const W = {
  need: {
    stress: ['lx', 'g', 'da', 'solve'],
    low: ['opp', 'please', 'abc', 'map'],
    big: ['stop', 'tipp', 'name', 'opp', 'wm'],
    urges: ['urge', 'acc', 'stop'],
    over: ['facts', 'tr', 'da', 'g'],
    people: ['talk', 'give', 'fast'],
    stuck: ['map', 'solve', 'wm'],
    tools: ['lx', 'g', 'stop', 'name', 'map'],
  },
  when: {
    now: ['lx', 'g', 'stop', 'tipp', 'urge', 'acc', 'da', 'anb'],
    after: ['chain', 'facts', 'tr', 'solve', 'name', 'ra'],
    before: ['abc', 'talk', 'please', 'map'],
  },
  helps: {
    body: ['lx', 'anb', 'g', 'bs', 'tipp', 'da'],
    think: ['facts', 'tr', 'solve', 'wm', 'chain'],
    write: ['tr', 'chain', 'map', 'abc'],
    talk: ['talk', 'give', 'fast', 'solve'],
  },
} as const;

const NEED_WORDS: Record<string, string> = {
  stress: 'stress or worry', low: 'feeling low', big: 'big feelings', urges: 'urges',
  over: 'overthinking', people: 'people stuff', stuck: 'feeling stuck', tools: '',
};
const CTX_WORDS: Record<string, string> = {
  now: 'it works in the moment',
  after: 'it helps sort things out after',
  before: 'it helps you get ready for something hard',
  body: 'it works through your body',
  think: 'it walks you through thinking it out',
  write: 'you write it out',
  talk: 'it helps you plan what to say',
};

const QUICK = ['lx', 'g', 'stop', 'anb', 'tipp', 'da', 'give', 'fast', 'urge'];
const LONG = ['chain', 'tr', 'map', 'talk', 'bs', 'abc'];
const FALLBACK = ['lx', 'g', 'stop', 'name', 'solve'];
const HEAVY = ['stress', 'low', 'big', 'urges', 'over'];

export interface StarterPick {
  skillId: string;
  /** Why it was picked, e.g. "You said urges, and it works in the moment." */
  reason: string;
}

export interface StarterResult {
  picks: StarterPick[];
  /** Next best skills, for "Add another". */
  more: string[];
  /** Heavy answers: show the 988 box more clearly. */
  heavy: boolean;
}

/**
 * Score the answers and pick 3 to 5 skills, no more than 2 from one section.
 * Life Map is pinned on Mind home already, so it never goes in the kit.
 */
export function pickStarterKit(a: StarterAnswers): StarterResult {
  const need = a.need ?? [];
  const when = a.when ?? [];
  const helps = (a.helps ?? []).filter((x) => x !== 'ns');
  const skip = a.skip ?? [];
  const score = new Map<string, number>();
  const why = new Map<string, { need?: string; ctx?: string }>();
  const add = (id: string, n: number, kind: 'need' | 'ctx', word: string) => {
    score.set(id, (score.get(id) ?? 0) + n);
    const w = why.get(id) ?? {};
    if (w[kind] === undefined) w[kind] = word;
    why.set(id, w);
  };
  for (const v of need.length ? need : ['tools']) {
    for (const id of W.need[v as keyof typeof W.need] ?? []) add(id, 3, 'need', NEED_WORDS[v] ?? '');
  }
  if (need.includes('urges') && when.includes('after')) add('chain', 3, 'need', 'urges');
  for (const v of when) for (const id of W.when[v as keyof typeof W.when] ?? []) add(id, 2, 'ctx', CTX_WORDS[v]);
  for (const v of helps) for (const id of W.helps[v as keyof typeof W.helps] ?? []) add(id, 2, 'ctx', CTX_WORDS[v]);
  const bump = (ids: string[], n: number) => ids.forEach((id) => score.has(id) && score.set(id, score.get(id)! + n));
  if (a.time?.[0] === 'short') {
    bump(QUICK, 1);
    bump(LONG, -2);
  }
  if (a.time?.[0] === 'long') bump(LONG, 1);
  const out = new Set<string>(['map']);
  if (skip.includes('breath')) ['lx', 'anb'].forEach((id) => out.add(id));
  if (skip.includes('cold')) out.add('tipp');
  if (skip.includes('eyes')) bump(['bs'], -3);

  const ranked = [...score.entries()]
    .filter(([id, n]) => n > 0 && !out.has(id) && getSkill(id))
    .sort((x, y) => y[1] - x[1])
    .map(([id]) => id);
  const picks: string[] = [];
  const perShelf = new Map<string, number>();
  for (const id of ranked) {
    const shelf = getSkill(id)!.shelf;
    if ((perShelf.get(shelf) ?? 0) >= 2) continue;
    picks.push(id);
    perShelf.set(shelf, (perShelf.get(shelf) ?? 0) + 1);
    if (picks.length === 5) break;
  }
  for (const id of FALLBACK) if (picks.length < 3 && !picks.includes(id) && !out.has(id)) picks.push(id);

  const reason = (id: string) => {
    const w = why.get(id) ?? {};
    const a1 = w.need ? `You said ${w.need}` : w.need === '' ? 'You wanted some tools' : '';
    const b1 = w.ctx ?? '';
    if (a1 && b1) return `${a1}, and ${b1}.`;
    if (a1) return `${a1}.`;
    if (b1) return `${b1[0].toUpperCase()}${b1.slice(1)}.`;
    return 'A good all-around starter.';
  };
  const heavy = (need.includes('low') && need.includes('urges')) || need.filter((x) => HEAVY.includes(x)).length >= 4;
  return {
    picks: picks.map((id) => ({ skillId: id, reason: reason(id) })),
    more: ranked.filter((id) => !picks.includes(id)).slice(0, 4),
    heavy,
  };
}
