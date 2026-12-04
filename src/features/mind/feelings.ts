// Data for the Feelings skills (kept apart from the screens so they're easy to test).
// Designs: claude/mind-skill-name-the-emotion.md, -opposite-action.md, -please.md, -abc.md, -wise-mind.md (project).

// ---------- Feeling families (16, expanded at Devin's request) ----------
export interface Family {
  name: string;
  color: string;
  words: string[];
  /** What this feeling is usually telling you. */
  message: string;
}
export const FAMILIES: Family[] = [
  { name: 'Mad', color: '#f08c75', words: ['Irritated', 'Frustrated', 'Resentful', 'Jealous', 'Disrespected', 'Furious'], message: 'Something feels unfair, or something is in your way.' },
  { name: 'Sad', color: '#7fa3c9', words: ['Disappointed', 'Discouraged', 'Down', 'Grieving', 'Heartbroken', 'Hopeless'], message: "You lost something that mattered, or wanted something you didn't get." },
  { name: 'Anxious', color: '#d6c27a', words: ['Worried', 'Nervous', 'On edge', 'Dreading', 'Insecure', 'Panicky'], message: 'Your brain is scanning for what could go wrong.' },
  { name: 'Scared', color: '#e6a578', words: ['Afraid', 'Threatened', 'Unsafe', 'Terrified'], message: "You're sensing danger. Check if it's here now or might come." },
  { name: 'Hurt', color: '#c98fb0', words: ['Rejected', 'Left out', 'Let down', 'Unappreciated', 'Misunderstood', 'Betrayed'], message: 'Someone or something mattered to you, and it stung.' },
  { name: 'Ashamed', color: '#b08fc9', words: ['Embarrassed', 'Humiliated', 'Exposed', 'Not enough', 'Worthless'], message: 'You fear being rejected or seen as less.' },
  { name: 'Guilty', color: '#a3a07a', words: ['Regretful', 'Remorseful', 'Sorry', 'Responsible'], message: 'You may have gone against your own values. That points to what matters to you.' },
  { name: 'Lonely', color: '#8fa9b8', words: ['Isolated', 'Disconnected', 'Unseen', 'Abandoned', 'Homesick'], message: "You need connection. That's a real need, not a weakness." },
  { name: 'Overwhelmed', color: '#d9a05b', words: ['Stressed', 'Swamped', 'Stretched thin', 'Frazzled', 'Burned out'], message: "There's more on you than you can carry right now." },
  { name: 'Numb', color: '#9a96ad', words: ['Empty', 'Flat', 'Checked out', 'Detached', 'Blah'], message: 'Sometimes the mind turns the volume all the way down to protect you.' },
  { name: 'Disgusted', color: '#9cb07a', words: ['Grossed out', 'Repulsed', 'Appalled', 'Contempt'], message: 'Something feels wrong or crosses a line for you.' },
  { name: 'Happy', color: '#c6b6ea', words: ['Content', 'Relieved', 'Excited', 'Joyful', 'Grateful', 'Playful'], message: 'Something is going right. Worth noticing.' },
  { name: 'Connected', color: '#7fc9a8', words: ['Loved', 'Close', 'Accepted', 'Supported', 'Cared for'], message: 'Your need for connection is being met.' },
  { name: 'Peaceful', color: '#a9c79a', words: ['Calm', 'Safe', 'Settled', 'At ease', 'Grounded'], message: "Your body isn't on alert right now." },
  { name: 'Proud', color: '#c9b27f', words: ['Confident', 'Capable', 'Accomplished', 'Strong'], message: 'You did something that lines up with who you want to be.' },
  { name: 'Hopeful', color: '#9fd1c9', words: ['Optimistic', 'Motivated', 'Encouraged', 'Curious'], message: 'You can see a way forward.' },
];
export const familyOf = (word: string): Family | undefined => FAMILIES.find((f) => f.name === word || f.words.includes(word));

export const NAME_BODY = ['Chest', 'Stomach', 'Throat', 'Face', 'Hands', 'Shoulders'];
export const NAME_FEEL = ['Tight', 'Hot', 'Heavy', 'Shaky', 'Empty', 'Buzzing', 'Light', 'Warm'];
export const NAME_URGE = ['Yell', 'Hide', 'Cry', 'Run', 'Fix it', 'Shut down', 'Hold someone', 'Celebrate'];

export const listWords = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// ---------- Opposite action ----------
/** Families opposite action works with (the hard ones, plus Jealous). */
export const OPP_FAMILIES = ['Mad', 'Sad', 'Anxious', 'Scared', 'Hurt', 'Ashamed', 'Guilty', 'Lonely', 'Overwhelmed', 'Numb', 'Disgusted', 'Jealous'];
export const OPP_COLOR: Record<string, string> = { ...Object.fromEntries(FAMILIES.map((f) => [f.name, f.color])), Jealous: '#f08c75' };
export const OPP_URGES: Record<string, string[]> = {
  Mad: ['Yell', 'Attack', 'Say something mean', 'Break something', 'Hold a grudge'],
  Anxious: ['Avoid it', 'Escape', 'Cancel plans', 'Check over and over'],
  Scared: ['Avoid it', 'Escape', 'Freeze'],
  Sad: ['Withdraw', 'Stay in bed', 'Isolate'],
  Numb: ['Withdraw', 'Stay in bed', 'Zone out'],
  Lonely: ['Isolate', 'Withdraw'],
  Ashamed: ['Hide', 'Beat myself up', 'Over-apologize'],
  Guilty: ['Over-apologize', 'Beat myself up', 'Hide'],
  Hurt: ['Shut them out', 'Get back at them', 'Withdraw'],
  Overwhelmed: ['Quit', 'Shut down', 'Avoid it'],
  Disgusted: ['Push them away', 'Say something mean'],
  Jealous: ['Check up on them', 'Accuse'],
};
export const OPP_COMMON = ['Drink or use', 'Eat to cope', 'Scroll for hours', 'Hurt myself'];
export const OPP_HURT = 'Hurt myself';
/** Full opposite: [action, posture, face, voice, thoughts]. */
export const OPP_FULL: Record<string, [string, string, string, string, string]> = {
  Mad: ['Step away kindly, or do something kind.', 'Unclench your hands. Drop your shoulders.', 'Soften your face.', 'Keep your voice calm and even.', 'Try to see their side for a second.'],
  Anxious: ['Approach instead of avoiding. Do a small piece of the thing.', 'Stand tall, feet planted.', 'Relax your jaw and brow.', 'Steady, slow voice.', '"I can do hard things, a little at a time."'],
  Scared: ["Approach what's safe instead of avoiding it.", 'Stand tall, shoulders back.', 'Relaxed face, eyes up.', 'Steady voice.', '"This feels scary, and I\'m safe right now."'],
  Sad: ['Get active. One small thing.', 'Sit up or get up. Move your body.', 'Lift your face toward the light.', 'Say something out loud to someone.', '"Doing something small counts."'],
  Numb: ['Do one thing that wakes up your senses or your body.', 'Get upright and move.', 'Open your eyes wide, look around.', 'Hum or say something out loud.', '"Small sparks add up."'],
  Lonely: ['Reach out instead of pulling in.', 'Turn toward people, not away.', 'Soft, open face.', 'Warm voice.', '"Someone would want to hear from me."'],
  Ashamed: ['Stay visible. Tell someone safe.', 'Stand tall.', 'Eye contact.', 'Steady voice.', '"I did a thing. I am not the thing."'],
  Guilty: ["If it doesn't fit: stop apologizing and do the thing anyway.", 'Shoulders back.', 'Relaxed face.', 'Clear voice.', '"I didn\'t break my values here."'],
  Hurt: ['Stay open instead of shutting them out, or step back kindly.', 'Open posture, arms uncrossed.', 'Soft face.', 'Calm voice.', '"I can be hurt and still be kind."'],
  Overwhelmed: ['Do one tiny next thing instead of quitting it all.', 'Slow your body down.', 'Loosen your face.', 'Slow your speech.', '"One thing at a time."'],
  Disgusted: ['Take a breath and get curious instead of pushing away.', 'Open posture.', 'Neutral face.', 'Even voice.', '"What else is true here?"'],
  Jealous: ["Stop checking. Do something that's just yours.", 'Loose shoulders.', 'Relaxed face.', 'Easy voice.', '"Their stuff isn\'t a verdict on me."'],
};
export const ALL_THE_WAY = ['Action', 'Posture', 'Face', 'Voice', 'Thoughts'];
/** Values move examples: "family|value". */
export const VALUE_MOVES: Record<string, string> = {
  'Mad|Family': 'Tell them you need 10 minutes, then come back and talk.',
  'Mad|Respect': 'Say what bothered you once, calmly, then drop it for now.',
  'Anxious|Health': 'Go to the appointment and bring someone.',
  'Ashamed|Honesty': 'Tell one safe person what happened.',
  'Lonely|Being a good friend': 'Text one person "thinking of you."',
  'Sad|Health': 'A 10-minute walk outside.',
  'Hurt|Being a good partner': 'Say "that hurt" instead of going quiet.',
  'Overwhelmed|Peace': "Cross off one thing that doesn't really need doing.",
  'Guilty|Honesty': 'Make one honest repair, then let it be.',
};
/** Less harmful steps by urge (harm reduction, approved wording). */
export const LESS_HARM: Record<string, string[]> = {
  'Drink or use': ['Wait 20 minutes first.', 'A smaller amount.', 'Not alone.', 'Water or food in between.'],
  'Eat to cope': ['Eat sitting down, slowly, from a plate.', 'Pause halfway and check in.'],
  'Scroll for hours': ['Set a 15-minute timer.', 'Scroll somewhere other than bed.'],
  'Hurt myself': ['Put distance between you and anything you could use.', 'Be around someone, even in the same room.', 'Call or text 988.'],
  Yell: ["Write it in a text you don't send yet.", 'Walk it off, talk later.'],
  'Say something mean': ['Write it down instead of saying it.', '"I need a minute" and leave the room.'],
  Attack: ['Leave the room.', 'Squeeze something soft, hard.'],
  'Break something': ['Leave the room.', 'Rip up paper or a cardboard box.'],
  Isolate: ['One text.', 'Sit in the same room as someone.'],
  Withdraw: ['One text.', "Stay in the room, even if you don't talk."],
  'Stay in bed': ['Sit up and open the blinds.', 'Move to the couch.'],
  Quit: ['Pause it instead of quitting.', 'Sleep on it first.'],
  'Avoid it': ['Do the smallest possible piece.', 'Bring someone with you.'],
  Escape: ['Step out for 5 minutes, then come back.'],
  'Shut them out': ['"I need some space, I\'ll come back to this."'],
  'Get back at them': ['Write it down and sleep on it.'],
  Hide: ['Tell one person, even one sentence.'],
  'Beat myself up': ["Talk to yourself like you'd talk to a friend."],
  'Check up on them': ['Put the phone in another room for 30 minutes.'],
};
export const LESS_HARM_DEFAULT = ['Do half of the urge, later instead of now.', 'Do it with someone around.'];
export type OppTier = 'full' | 'values' | 'less';
/** Less harmful step comes first at 8+ or for drinking, using, or hurting yourself. All three always show. */
export function oppOrder(intensity: number | null, urge: string): OppTier[] {
  const high = (intensity ?? 0) >= 8 || urge === 'Drink or use' || urge === OPP_HURT;
  return high ? ['less', 'values', 'full'] : ['full', 'values', 'less'];
}

// ---------- Wise Mind / Both-and ----------
/** "I love him but he hurts me" becomes "I love him AND he hurts me". */
export function toAnd(t: string): string {
  return t.replace(/\s*,?\s+(but|however|yet)\s+/gi, ' AND ').replace(/\s+AND\s+AND\s+/g, ' AND ').trim();
}

// ---------- ABC ----------
export const GOOD_THINGS = ['Music', 'Get outside', 'A good meal', 'Call a friend', 'A hobby', 'Time with my pets', 'A show I like'];
export const SMALL_WINS = ["Finish something I've been avoiding", 'Learn something for 10 minutes', 'A Move routine one level up', 'Fix one thing'];
export const COPE_WHEN = ['Today', 'Tomorrow', 'This week', 'Later'];
/** The 8 rehearsal lines, personalized. */
export function copeLines(what: string, when: string, feelings: string[], skills: string[]): string[] {
  const fe = feelings.length ? listWords(feelings.map((x) => x.toLowerCase())) : 'the hard feeling';
  const sk = skills.length ? listWords(skills) : 'a skill';
  return [
    'Get comfortable. Take one slow breath.',
    `Picture yourself ${when === 'Later' ? 'later on' : when.toLowerCase()}: ${what.trim() || 'the hard thing'}.`,
    "Notice where you are. What you see. Who's there.",
    'Now the hard moment happens.',
    `You notice ${fe} showing up. Notice where you feel it in your body.`,
    `Now see yourself using ${sk}. Step by step.`,
    'See it going okay. Or see it going badly, and you handling it anyway.',
    "One more slow breath. You've practiced this.",
  ];
}

// ---------- PLEASE ----------
export type TileState = 'ok' | 'low' | 'unknown';
export interface PleaseInput {
  /** Local hour, 0 to 23. */
  hour: number;
  painOnMap: boolean;
  /** Answer to "Feeling sick or hurting today?" (null = not asked yet). */
  sick: boolean | null;
  /** Meals logged today, or null if the Food card has never been used. */
  meals: number | null;
  /** How I feel sleep score today (1 to 5), sleep hours, or the quick answer here. */
  sleepScore: number | null;
  sleepHours: number | null;
  sleepQuick: '' | 'Rough' | 'Okay' | 'Good';
  moveMinutes: number;
  waterCups: number;
  waterGoal: number;
  /** null = not answered; [] after "Skip". */
  substances: string[] | null;
  substancesSkipped: boolean;
}
export interface PleaseTile {
  key: 'pain' | 'food' | 'subs' | 'sleep' | 'move' | 'water';
  letter: string;
  name: string;
  state: TileState;
  detail: string;
  fix: string;
  /** Where the fix button goes, if anywhere. */
  to?: string;
  /** Word used in the "running low on..." line. Substances are never in that line. */
  word?: string;
}

/** Meals you'd expect to have logged by this hour. */
const mealsBy = (h: number) => (h < 11 ? 0 : h < 15 ? 1 : h < 20 ? 2 : 3);

export function pleaseTiles(p: PleaseInput): PleaseTile[] {
  const pain: TileState = p.painOnMap || p.sick === true ? 'low' : p.sick === false ? 'ok' : 'unknown';
  const food: TileState = p.meals === null ? 'unknown' : p.meals < mealsBy(p.hour) ? 'low' : 'ok';
  const sleepLow = (p.sleepScore !== null && p.sleepScore <= 2) || (p.sleepHours !== null && p.sleepHours < 6) || p.sleepQuick === 'Rough';
  const sleepKnown = p.sleepScore !== null || p.sleepHours !== null || p.sleepQuick !== '';
  const subsLow = !!p.substances && p.substances.some((s) => s !== 'None');
  const waterTarget = Math.floor(p.waterGoal * Math.min(1, Math.max(0, (p.hour - 7) / 13)) * 0.75);
  return [
    {
      key: 'pain', letter: 'PL', name: 'Pain or illness', state: pain, word: 'health',
      detail: p.painOnMap ? 'Pain on your body map today' : p.sick === true ? 'Sick or hurting today' : p.sick === false ? 'Body map clear, not sick' : 'Body map: no pain flagged. Feeling sick?',
      fix: 'Take care of it: meds as prescribed, rest, or call your doctor.',
    },
    {
      key: 'food', letter: 'E', name: 'Eating', state: food, word: 'food', to: '/today',
      detail: p.meals === null ? 'Not tracked' : `${p.meals} meal${p.meals === 1 ? '' : 's'} logged today`,
      fix: 'Eat something with protein.',
    },
    {
      key: 'subs', letter: 'A', name: 'Substances', state: p.substancesSkipped || p.substances === null ? 'unknown' : subsLow ? 'low' : 'ok',
      detail: p.substancesSkipped ? 'Skipped' : p.substances === null ? 'Not answered' : subsLow ? p.substances.filter((s) => s !== 'None').join(', ') : 'Nothing today',
      fix: 'Go easy on more today, and get some water and food in.',
    },
    {
      key: 'sleep', letter: 'S', name: 'Sleep', state: !sleepKnown ? 'unknown' : sleepLow ? 'low' : 'ok', word: 'sleep',
      detail: p.sleepScore !== null ? `How I feel: sleep ${p.sleepScore} of 5` : p.sleepHours !== null ? `${p.sleepHours} hours` : p.sleepQuick ? `Slept ${p.sleepQuick.toLowerCase()}` : 'Not logged',
      fix: 'Go easy on yourself today. Aim for an early night.',
    },
    {
      key: 'move', letter: 'E', name: 'Exercise', state: p.moveMinutes >= 10 ? 'ok' : p.hour >= 14 ? 'low' : 'unknown', word: 'movement', to: '/move',
      detail: `${p.moveMinutes} min of movement so far`,
      fix: 'A 10-minute walk counts.',
    },
    {
      key: 'water', letter: '+', name: 'Water', state: p.waterCups >= waterTarget ? 'ok' : 'low', word: 'water', to: '/water',
      detail: `${p.waterCups} of ${p.waterGoal} cups`,
      fix: 'Have a glass now.',
    },
  ];
}
