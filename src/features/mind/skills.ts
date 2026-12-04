// The Mind skill library: every skill's name, section, and "Why this works" text.
// Wording was approved with Devin skill by skill (see claude/mind-skill-*.md in the project).
import type { SourceId } from '../../content/sources';

export type ShelfId = 'calm' | 'ride' | 'figure' | 'feelings' | 'people' | 'values';

export interface Shelf {
  id: ShelfId;
  title: string;
  /** One line under the title on the Mind home grid. */
  sub: string;
}

/** The six sections, in grid order (2 across, 3 down). */
export const SHELVES: Shelf[] = [
  { id: 'calm', title: 'Calm down', sub: 'Breathing and grounding' },
  { id: 'ride', title: 'Ride it out', sub: 'Get through a big wave' },
  { id: 'figure', title: 'Figure out what happened', sub: 'Sort it out and fix it' },
  { id: 'feelings', title: 'Feelings', sub: 'Understand and shift them' },
  { id: 'people', title: 'Deal with people', sub: 'Ask, say no, keep the peace' },
  { id: 'values', title: 'Live my values', sub: 'What matters to you' },
];

export interface Skill {
  id: string;
  title: string;
  shelf: ShelfId;
  /** Approach tag shown on the setup screen (DBT, CBT, ACT, MBRP, Breathing...). */
  kind: string;
  blurb: string;
  /** "Why this works", one paragraph per entry. */
  why: string[];
  /** "Learn more" links. */
  links: { url: string; label: string }[];
}

export const SKILLS: Skill[] = [
  {
    id: "lx",
    title: "Long-exhale breathing",
    shelf: "calm",
    kind: "Breathing",
    blurb: "Slow your breathing down. The long breath out does most of the work.",
    why: ["When you're stressed, your breathing speeds up and your body stays on alert. Slowing your breath on purpose helps your body shift back toward calm.", "A longer breath out is just an easy way to slow down. A few minutes can help, and practicing daily helps more."],
    links: [{ url: "https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know", label: "Relaxation techniques (NCCIH, NIH)" }, { url: "https://pubmed.ncbi.nlm.nih.gov/36630953/", label: "Stanford breathing study, 2023 (cyclic sighing)" }],
  },
  {
    id: "anb",
    title: "Alternate nostril breathing",
    shelf: "calm",
    kind: "Breathing",
    blurb: "Breathe in one side, out the other. Easy to follow, and it slows you right down.",
    why: ["Switching sides keeps your breathing slow and gives your mind one simple thing to follow.", "Slow breathing helps your body settle, and the focus gives racing thoughts a break."],
    links: [{ url: "https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know", label: "Relaxation techniques (NCCIH, NIH)" }, { url: "https://pubmed.ncbi.nlm.nih.gov/29159176/", label: "Alternate nostril breathing pilot study, 2017" }],
  },
  {
    id: "g",
    title: "5-4-3-2-1 grounding",
    shelf: "calm",
    kind: "Grounding",
    blurb: "Use your senses to get out of your head and back into the room.",
    why: ["Anxiety lives in the past or the future. Your senses only work right now.", "Naming what you see, feel and hear pulls your attention back to the present and gives racing thoughts less room."],
    links: [{ url: "https://health.clevelandclinic.org/54321-grounding-technique", label: "5-4-3-2-1 step by step (Cleveland Clinic)" }],
  },
  {
    id: "bs",
    title: "Body scan",
    shelf: "calm",
    kind: "Body scan",
    blurb: "Check in with your body from your feet up. Notice what is there. Nothing to fix.",
    why: ["Stress shows up in your body before your head catches on.", "Slowly checking in with each area helps you spot tension early and let some of it go. It's practice in noticing without having to fix anything."],
    links: [{ url: "https://www.uclahealth.org/programs/uclamindful/free-guided-meditations/weekly-meditations-talks/health-and-wellness-meditations", label: "Guided body scan audio (UCLA Mindful)" }, { url: "https://ggia.berkeley.edu/practice/body_scan_meditation", label: "Body scan guide (Greater Good, UC Berkeley)" }],
  },
  {
    id: "da",
    title: "Dropping anchor",
    shelf: "calm",
    kind: "ACT",
    blurb: "When a storm of thoughts and feelings hits. This won't stop the storm. It keeps you steady while it passes.",
    why: ["When a storm of thoughts and feelings hits, fighting it tends to make it louder.", "Dropping anchor doesn't stop the storm. It keeps you steady while it passes, so you can still choose what you do next."],
    links: [{ url: "https://www.actmindfully.com.au/free-stuff/", label: "Free ACT resources (Dr. Russ Harris)" }],
  },
  {
    id: "stop",
    title: "STOP",
    shelf: "ride",
    kind: "DBT",
    blurb: "For when a feeling is pushing you to act right now. Takes about a minute.",
    why: ["Strong feelings come with an urge to act right now.", "STOP puts a few seconds between the feeling and what you do, so you get to choose instead of react."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "tipp",
    title: "TIPP",
    shelf: "ride",
    kind: "DBT",
    blurb: "For when a feeling is at a 9 or 10. Works on your body first so your mind can catch up.",
    why: ["At a 9 or 10, your body's alarm is so loud that thinking skills can't get through.", "TIPP works on your body first. Cold water and slow breathing calm your heart, and exercise and muscle release burn off the alarm. Once your body comes down, your mind can catch up."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "acc",
    title: "ACCEPTS",
    shelf: "ride",
    kind: "DBT",
    blurb: "Too big to deal with right now? Buy some time until the wave drops, then come back to it.",
    why: ["Some feelings are too big to solve in the moment. ACCEPTS moves your attention somewhere else until the wave drops.", "It's a short-term tool: get through the moment, then come back to the problem when you can think."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "ra",
    title: "Radical acceptance",
    shelf: "ride",
    kind: "DBT",
    blurb: "Acceptance isn't approval and it isn't giving up. It's \"this is real\" plus \"now what?\"",
    why: ["Fighting reality doesn't change it. It just adds suffering on top of the pain.", "Accepting what's true, even when you hate it, frees up energy to deal with what comes next."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "urge",
    title: "Urge surfing",
    shelf: "ride",
    kind: "MBRP",
    blurb: "Urges rise, peak and fall like a wave. You don't have to fight it or feed it. Just ride it.",
    why: ["Urges feel like they'll keep building until you give in, but they don't. They rise, peak and fall like a wave.", "Every time you ride one out without acting on it, the next one gets a little easier to ride."],
    links: [{ url: "https://depts.washington.edu/abrc/mbrp/", label: "Mindfulness-Based Relapse Prevention (UW Addictive Behaviors Research Center)" }],
  },
  {
    id: "solve",
    title: "Solve it",
    shelf: "figure",
    kind: "CBT",
    blurb: "For when something can change. Pin it down, list options, pick one, take a small first step.",
    why: ["Stress piles up when a problem feels huge and shapeless.", "Breaking it into steps (what exactly is wrong, what you want, your options, one first move) makes it smaller and gets you moving. Checking how it went afterward is part of the skill."],
    links: [{ url: "https://www.veterantraining.va.gov/movingforward/", label: "Moving Forward: problem-solving course (VA, free)" }],
  },
  {
    id: "chain",
    title: "Chain analysis",
    shelf: "figure",
    kind: "DBT",
    blurb: "Something happened you want to understand. Walk back through it link by link, then find where to break the chain next time.",
    why: ["Behaviors that feel like they came out of nowhere almost never do. There's a chain: what made you vulnerable, what set it off, and the thoughts, feelings and urges in between.", "Seeing the links shows you where to step in next time. Understanding alone doesn't change it, so the last step is always picking a skill for a link."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "facts",
    title: "Check the facts",
    shelf: "figure",
    kind: "DBT",
    blurb: "Strong feeling? Separate what happened from the story you're telling yourself, then see if the feeling fits.",
    why: ["Strong feelings come with a story about what happened, and the story often isn't the whole picture.", "Separating what happened from what you think it means can turn the volume down, or confirm your feeling is right and point you to what to do about it."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "tr",
    title: "Thought record",
    shelf: "figure",
    kind: "CBT + ACT",
    blurb: "Catch the exact thought in your head, spot the trap, then challenge it or unhook from it.",
    why: ["CBT isn't about thinking happy thoughts. It's about thinking accurate ones.", "And sometimes you don't need to win the argument with a thought at all. Seeing it as just a thought, not a fact, makes it less sticky."],
    links: [{ url: "https://beckinstitute.org/", label: "Beck Institute (CBT)" }, { url: "https://www.actmindfully.com.au/free-stuff/", label: "Free ACT resources (Dr. Russ Harris)" }],
  },
  {
    id: "traps",
    title: "Thinking traps",
    shelf: "figure",
    kind: "CBT",
    blurb: "Swipe through the 10 most common thinking traps. Learn them when you're calm so you can spot them when you're not.",
    why: ["Thinking traps are mental shortcuts everyone's brain takes, especially under stress.", "Knowing them by name makes them easier to catch in the moment."],
    links: [{ url: "https://beckinstitute.org/", label: "Beck Institute (CBT)" }],
  },
  {
    id: "name",
    title: "Name the emotion",
    shelf: "feelings",
    kind: "DBT",
    blurb: "Not sure what you're feeling, or just 'bad'? Start with your body and find the exact word.",
    why: ["Naming a feeling, even just in your head, turns the volume down.", "The more exact the word, the better: 'disappointed' gives your brain more to work with than 'bad.'"],
    links: [{ url: "https://pubmed.ncbi.nlm.nih.gov/17576282/", label: "Putting feelings into words (UCLA study, 2007)" }],
  },
  {
    id: "opp",
    title: "Opposite action",
    shelf: "feelings",
    kind: "DBT + ACT",
    blurb: "For a feeling that doesn't fit the facts or is bigger than the situation. Find a move that pulls the other way.",
    why: ["Every feeling comes with an urge, and acting on the urge feeds the feeling.", "Doing the opposite, all the way, sends your brain a different signal and the feeling starts to shift. A smaller step in the right direction still counts."],
    links: [{ url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6467696/", label: "Opposite action study (2019)" }, { url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "please",
    title: "PLEASE",
    shelf: "feelings",
    kind: "DBT",
    blurb: "A quick check on the basics: pain or illness, eating, substances, sleep, and exercise. Pulls from what you've already logged.",
    why: ["Your body and your feelings run on the same battery.", "When you're short on sleep, food or movement, or you're sick, feelings hit harder and faster. Taking care of the basics doesn't fix everything, but it turns the volume back down."],
    links: [{ url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6605430/", label: "How sleep loss changes emotional reactions (2019)" }, { url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "abc",
    title: "ABC",
    shelf: "feelings",
    kind: "DBT",
    blurb: "Build in good stuff, not just handle bad moments: one good thing, one small win, and a plan for something hard coming up.",
    why: ["Feeling better isn't only about handling bad moments. It's also about building in good ones.", "Small pleasant things, small wins, and planning ahead for hard moments all make the next rough patch easier to ride."],
    links: [{ url: "https://pubmed.ncbi.nlm.nih.gov/32138802/", label: "Behavioral activation meta-analysis (2021)" }, { url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "wm",
    title: "Wise Mind",
    shelf: "feelings",
    kind: "DBT",
    blurb: "Stuck between what you feel and what makes sense? Give both a vote and find the middle.",
    why: ["When you're only in your feelings, everything feels urgent. When you're only in logic, you miss what matters to you.", "Wise mind is where both get a vote. Holding two true things at once, like 'I'm angry AND I love them,' takes the pressure off picking a side."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "ba",
    title: "Both/and",
    shelf: "feelings",
    kind: "DBT",
    blurb: "Turn 'but' into 'and.' Two things can be true at once.",
    why: ["'But' cancels out whatever came before it. 'And' lets both things stay true.", "Saying both out loud makes room for mixed feelings instead of forcing you to pick one."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "talk",
    title: "Plan a conversation",
    shelf: "people",
    kind: "DBT",
    blurb: "Need to ask for something, say no, or bring something up? Build what you'll say, step by step.",
    why: ["Hard conversations go sideways when feelings take the wheel. Planning ahead lets you decide what matters most: getting what you want, keeping the relationship, or keeping your self-respect.", "Having your words ready, and practicing them, makes it easier to stay steady when it's real."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "give",
    title: "GIVE check",
    shelf: "people",
    kind: "DBT",
    blurb: "30 seconds before a conversation where the relationship matters.",
    why: ["How you say it can matter as much as what you say.", "Being gentle, interested, validating and easygoing keeps the relationship intact even when you disagree."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "fast",
    title: "FAST check",
    shelf: "people",
    kind: "DBT",
    blurb: "30 seconds before a conversation where you want to keep your self-respect.",
    why: ["It's easy to give in, over-apologize or bend the truth to keep the peace.", "Staying fair, honest and true to your values means you walk away still respecting yourself, whatever the outcome."],
    links: [{ url: "https://www.abct.org/fact-sheets/dialectical-behavior-therapy/", label: "What is DBT? (ABCT fact sheet)" }],
  },
  {
    id: "map",
    title: "Life Map",
    shelf: "values",
    kind: "ACT",
    blurb: "See the big picture: what matters to you, what gets in the way, and the moves that pull you away or bring you back. In the app, this sits at the top of the Mind tab.",
    why: ["Hard thoughts and feelings will show up. That's being human. The question is what you do next.", "Away moves bring quick relief but often make the struggle bigger and pull you off course. Toward moves don't erase the hard stuff, but they keep you living by what matters, and over time the struggle tends to take up less room."],
    links: [{ url: "https://www.actmindfully.com.au/free-stuff/", label: "Free ACT resources (Dr. Russ Harris)" }],
  },
];

/**
 * Skills that work in the app so far. The rest show as "Coming soon" until
 * they're built (Mind is being moved over from the preview section by section).
 */
export const BUILT_SKILLS: ReadonlySet<string> = new Set(['lx', 'anb', 'g', 'bs', 'da', 'stop', 'tipp', 'acc', 'ra', 'urge', 'solve', 'chain', 'facts', 'tr', 'traps', 'name', 'opp', 'please', 'abc', 'wm', 'ba', 'talk', 'give', 'fast', 'map']);

/** Trusted sources behind each built skill's "Why this works" (see src/content/sources.ts). */
export const SKILL_SOURCES: Record<string, { sourceIds: SourceId[]; sourceUrl?: string }> = {
  lx: { sourceIds: ['nccih'], sourceUrl: 'https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know' },
  anb: { sourceIds: ['nccih'], sourceUrl: 'https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know' },
  g: { sourceIds: ['cleveland-clinic'], sourceUrl: 'https://health.clevelandclinic.org/54321-grounding-technique' },
  bs: { sourceIds: ['greater-good', 'ucla-mindful'], sourceUrl: 'https://ggia.berkeley.edu/practice/body_scan_meditation' },
  da: { sourceIds: ['act-harris'], sourceUrl: 'https://www.actmindfully.com.au/free-stuff/' },
  stop: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  tipp: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  acc: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  ra: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  urge: { sourceIds: ['uw-mbrp'], sourceUrl: 'https://depts.washington.edu/abrc/mbrp/' },
  solve: { sourceIds: ['va-moving-forward'], sourceUrl: 'https://www.veterantraining.va.gov/movingforward/' },
  chain: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  facts: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  tr: { sourceIds: ['beck', 'act-harris'], sourceUrl: 'https://beckinstitute.org/' },
  traps: { sourceIds: ['beck'], sourceUrl: 'https://beckinstitute.org/' },
  name: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  opp: { sourceIds: ['abct', 'linehan-dbt', 'act-harris'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  please: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  abc: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  wm: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  ba: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  talk: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  give: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  fast: { sourceIds: ['abct', 'linehan-dbt'], sourceUrl: 'https://www.abct.org/fact-sheets/dialectical-behavior-therapy/' },
  map: { sourceIds: ['act-harris'], sourceUrl: 'https://www.actmindfully.com.au/free-stuff/' },
  journal: { sourceIds: ['greater-good', 'va-whole-health'], sourceUrl: 'https://ggia.berkeley.edu/practice/expressive_writing' },
};

const byId = new Map(SKILLS.map((s) => [s.id, s]));

export function getSkill(id: string): Skill | undefined {
  return byId.get(id);
}

export function skillsOnShelf(shelf: ShelfId): Skill[] {
  return SKILLS.filter((s) => s.shelf === shelf);
}

export function getShelf(id: string): Shelf | undefined {
  return SHELVES.find((s) => s.id === id);
}
