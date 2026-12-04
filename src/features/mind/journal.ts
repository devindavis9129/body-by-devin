// Journal data: prompts and how skill sessions show up as journal cards.
// Design: claude/mind-journal-and-lock.md (project).
import type { MindSession } from '../../data';
import { getSkill, type Skill } from './skills';

export const PROMPT_GROUPS: Record<string, string[]> = {
  'Get it out': [
    "What's taking up the most space in your head right now?",
    "What happened today that you're still carrying?",
    'What do you wish you could say, and to who?',
    "Write about something hard. Don't fix it, just get it out.",
  ],
  Gratitude: ['Three small things that went okay today.', 'Who made today a little easier?', "Something you'd miss if it were gone."],
  Values: ['What mattered to you today, and did you get to act on it?', 'When did you feel most like yourself this week?', 'One small move toward what matters tomorrow.'],
  'Be kind to yourself': [
    "What would you tell a friend going through this?",
    "What are you being hard on yourself about? What's a kinder way to say it?",
    "What did you handle today that you don't give yourself credit for?",
  ],
  'Look back': ["What's different from a month ago?", "What helped this week? What didn't?", "What's something you got through that you didn't think you would?"],
};
export const JOURNAL_MOODS = ['Good', 'Okay', 'Low', 'Rough'] as const;

/** A different prompt from the same group. */
export function nextPrompt(group: string, current: string, rand = Math.random): string {
  const list = (PROMPT_GROUPS[group] ?? PROMPT_GROUPS['Get it out']).filter((p) => p !== current);
  return list[Math.floor(rand() * list.length)] ?? current;
}

/** A skill session as a read-only journal card. Skills with nothing typed show what was done. */
export function sessionCard(s: MindSession): { title: string; text: string } | null {
  const sk = getSkill(s.skillId);
  if (!sk) return null;
  return { title: sk.title, text: s.note.trim() || `${s.completed ? 'Finished' : 'Did part of'} ${sk.title}.` };
}

/** "Why this works" for the journal, in the same shape as a skill. */
export const JOURNAL_INFO: Skill = {
  id: 'journal',
  title: 'Journal',
  shelf: 'values',
  kind: 'Writing',
  blurb: 'Just for you. Stays on your phone.',
  why: [
    'Putting feelings into words helps your brain turn a messy experience into a story it can file away, so it stops looping as much. Decades of research on expressive writing back this up.',
    "Writing about hard stuff can stir things up at first. That's normal. Write what you're ready for, and stop whenever you want.",
  ],
  links: [
    { url: 'https://ggia.berkeley.edu/practice/expressive_writing', label: 'Expressive writing (Greater Good, UC Berkeley)' },
    { url: 'https://greatergood.berkeley.edu/article/item/how_to_journal_through_your_struggles', label: 'How to journal through your struggles' },
    { url: 'https://www.va.gov/WHOLEHEALTHLIBRARY/docs/Therapeutic-Journaling.pdf', label: 'Therapeutic journaling (VA Whole Health)' },
  ],
};
