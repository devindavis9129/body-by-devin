// Daily Quote feature: quote library (signed off by Devin).
// No author = original line written for the app (shown with no credit).
import type { InterestId, FaithId } from "./interests";

export interface Quote {
  id: string;
  text: string;
  author?: string;
  source?: string;
  interests: InterestId[];
  faith?: FaithId; // only on Faith quotes
}

export const QUOTES: Quote[] = [
  {
    "id": "fitness-01",
    "text": "You don't have to crush it. You just have to show up and do the next rep.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-02",
    "text": "Ten minutes counts. Ten minutes always counts.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-03",
    "text": "Strong is built on boring days.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-04",
    "text": "Warm up like you mean it. Your joints are listening.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-05",
    "text": "Progress hides in the reps nobody claps for.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-06",
    "text": "Move today in a way future you will thank you for.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-07",
    "text": "The floor version is still the workout.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-08",
    "text": "Consistency beats intensity. Every single time.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-09",
    "text": "Showing up is the whole point.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "fitness-10",
    "text": "Your body keeps receipts. Give it good ones.",
    "interests": [
      "fitness"
    ]
  },
  {
    "id": "recovery-01",
    "text": "One day at a time is still a plan.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-02",
    "text": "Today only asks for today.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-03",
    "text": "A slip isn't starting over. You keep everything you learned.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-04",
    "text": "Healing isn't a straight line. Neither is any road worth taking.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-05",
    "text": "Asking for help is a strength move.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-06",
    "text": "Small honest choices add up to a new life.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-07",
    "text": "You can be a work in progress and proud at the same time.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-08",
    "text": "Recovery looks different on everybody. Yours counts.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-09",
    "text": "Rough morning? The day can still turn.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "recovery-10",
    "text": "Getting back up is the skill. Not never falling.",
    "interests": [
      "recovery"
    ]
  },
  {
    "id": "mental-health-01",
    "text": "Your brain doesn't always tell the truth. Check the facts before you believe it.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-02",
    "text": "Hard days are part of the data, not the verdict.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-03",
    "text": "Feelings are visitors. Let them come and go.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-04",
    "text": "Slow breath in. Slow breath out. You've got a second to spare.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-05",
    "text": "You've made it through every hard day so far.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-06",
    "text": "Say what you're feeling out loud. It gets smaller.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-07",
    "text": "Being gentle with yourself still counts as doing the work.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-08",
    "text": "You don't have to fix everything today. Pick one thing.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-09",
    "text": "Talking to someone isn't weakness. It's strategy.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "mental-health-10",
    "text": "Checking in with yourself is a skill. You're practicing it right now.",
    "interests": [
      "mental-health"
    ]
  },
  {
    "id": "hustle-01",
    "text": "Stack small wins. They compound.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-02",
    "text": "Show up, do the work, rest, repeat.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-03",
    "text": "You don't need motivation. You need a next step.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-04",
    "text": "Grind smart. Burnout doesn't pay overtime.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-05",
    "text": "Your pace is your pace. Keep it.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-06",
    "text": "Rested people build more.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-07",
    "text": "Do it imperfect. Just do it today.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-08",
    "text": "Big goals, small daily moves.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-09",
    "text": "Nobody's watching the early mornings. That's the point.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hustle-10",
    "text": "Win the morning, then give yourself some grace.",
    "interests": [
      "hustle"
    ]
  },
  {
    "id": "hip-hop-01",
    "text": "New day, same mission, better form.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-02",
    "text": "Hips loose, mind right, let's move.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-03",
    "text": "Built this body one rep at a time, no shortcuts on the timeline.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-04",
    "text": "Stay humble, stay hydrated, stay stretching.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-05",
    "text": "Small steps, big moves, quiet flex.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-06",
    "text": "I don't chase perfect, I chase progress.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-07",
    "text": "Pressure makes diamonds, but rest makes legends.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-08",
    "text": "Came in stiff, left loose. That's the remix.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-09",
    "text": "No days wasted, not even the rest days.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "hip-hop-10",
    "text": "Water in my hand, goals on my mind, peace in my chest.",
    "interests": [
      "hip-hop"
    ]
  },
  {
    "id": "wholesome-01",
    "text": "You're doing better than you think.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-02",
    "text": "Drink some water. Pet a dog if you can find one.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-03",
    "text": "Somebody is glad you exist today.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-04",
    "text": "Little things count. Sunshine, a good stretch, a warm meal.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-05",
    "text": "Be the reason someone smiles today. Including you.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-06",
    "text": "Your best looks different every day, and that's okay.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-07",
    "text": "Good morning to you and your whole body.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-08",
    "text": "Today is a fresh page.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-09",
    "text": "Go easy. You're new at today too.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "wholesome-10",
    "text": "Kindness is free. Spend it everywhere.",
    "interests": [
      "wholesome"
    ]
  },
  {
    "id": "stoic-01",
    "text": "Some things are under our control, while others are not under our control.",
    "interests": [
      "stoic"
    ],
    "author": "Epictetus",
    "source": "Enchiridion, Oldfather trans."
  },
  {
    "id": "stoic-02",
    "text": "We suffer more often in imagination than in reality.",
    "interests": [
      "stoic"
    ],
    "author": "Seneca",
    "source": "Letters, Gummere trans."
  },
  {
    "id": "stoic-03",
    "text": "Begin at once to live, and count each separate day as a separate life.",
    "interests": [
      "stoic"
    ],
    "author": "Seneca",
    "source": "Letters, Gummere trans."
  },
  {
    "id": "stoic-04",
    "text": "Everywhere means nowhere.",
    "interests": [
      "stoic"
    ],
    "author": "Seneca",
    "source": "Letters, Gummere trans."
  },
  {
    "id": "stoic-05",
    "text": "No longer talk at all about the kind of man that a good man ought to be, but be such.",
    "interests": [
      "stoic"
    ],
    "author": "Marcus Aurelius",
    "source": "Meditations, Long trans."
  },
  {
    "id": "stoic-06",
    "text": "The universe is transformation: life is opinion.",
    "interests": [
      "stoic"
    ],
    "author": "Marcus Aurelius",
    "source": "Meditations, Long trans."
  },
  {
    "id": "stoic-07",
    "text": "The journey of a thousand li commences with a single step.",
    "interests": [
      "stoic"
    ],
    "author": "Lao Tzu",
    "source": "Tao Te Ching, Legge trans."
  },
  {
    "id": "stoic-08",
    "text": "If one advances confidently in the direction of his dreams... he will meet with a success unexpected in common hours.",
    "interests": [
      "stoic"
    ],
    "author": "Henry David Thoreau",
    "source": "Walden"
  },
  {
    "id": "stoic-09",
    "text": "Finish every day and be done with it. You have done what you could.",
    "interests": [
      "stoic"
    ],
    "author": "Ralph Waldo Emerson",
    "source": "Letter to his daughter"
  },
  {
    "id": "stoic-10",
    "text": "All that we are is the result of what we have thought.",
    "interests": [
      "stoic"
    ],
    "author": "The Dhammapada",
    "source": "Müller trans."
  },
  {
    "id": "rest-01",
    "text": "Rest isn't a reward. It's maintenance.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-02",
    "text": "Rest days are part of the plan, not a break from it.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-03",
    "text": "Slow is still moving.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-04",
    "text": "Turn in a little early tonight. Tomorrow you will say thanks.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-05",
    "text": "A break is part of the plan, not a break from it.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-06",
    "text": "Your body whispers before it yells. Listen early.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-07",
    "text": "Be as patient with yourself as you'd be with a friend.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-08",
    "text": "Some days the win is just getting through. That counts.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-09",
    "text": "Stretch, breathe, unclench your jaw.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "rest-10",
    "text": "Doing less today can mean doing more this week.",
    "interests": [
      "rest"
    ]
  },
  {
    "id": "body-respect-01",
    "text": "Your body is a partner, not a project.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-02",
    "text": "Feed it, move it, rest it, thank it.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-03",
    "text": "Bloated days are still good days to be kind to yourself.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-04",
    "text": "Your body has carried you through everything so far.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-05",
    "text": "Strength and softness can live in the same body.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-06",
    "text": "Measure how you feel, not just how you look.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-07",
    "text": "Mobility today, freedom tomorrow.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-08",
    "text": "You don't have to love every part. Respect is enough to start.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-09",
    "text": "Talk to your body like it's on your team. It is.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "body-respect-10",
    "text": "Your body isn't behind. It's right where you are.",
    "interests": [
      "body-respect"
    ]
  },
  {
    "id": "humor-01",
    "text": "Your hamstrings called. They'd like a word.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-02",
    "text": "Stretch today, so 'oof' isn't the sound you make getting out of a chair.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-03",
    "text": "Hydrate like your houseplants depend on it. They don't, but you do.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-04",
    "text": "Today's goal: be at least as flexible as your plans.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-05",
    "text": "Leg day: when stairs become an extreme sport.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-06",
    "text": "The couch will still be there after your walk. It's very loyal.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-07",
    "text": "Your core is in there somewhere. Let's go say hi.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-08",
    "text": "'I had a granola bar' is not a meal plan. Go eat something real.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-09",
    "text": "You're one good stretch away from feeling 3% more human.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "humor-10",
    "text": "Bloat is temporary. Your excellent personality is permanent.",
    "interests": [
      "humor"
    ]
  },
  {
    "id": "faith-01",
    "text": "This is the day which the LORD hath made; we will rejoice and be glad in it.",
    "interests": [
      "faith"
    ],
    "author": "Psalm 118:24",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-02",
    "text": "Be still, and know that I am God.",
    "interests": [
      "faith"
    ],
    "author": "Psalm 46:10",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-03",
    "text": "They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.",
    "interests": [
      "faith"
    ],
    "author": "Isaiah 40:31",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-04",
    "text": "I can do all things through Christ which strengtheneth me.",
    "interests": [
      "faith"
    ],
    "author": "Philippians 4:13",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-05",
    "text": "His compassions fail not. They are new every morning: great is thy faithfulness.",
    "interests": [
      "faith"
    ],
    "author": "Lamentations 3:22-23",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-06",
    "text": "Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself.",
    "interests": [
      "faith"
    ],
    "author": "Matthew 6:34",
    "source": "KJV",
    "faith": "christian"
  },
  {
    "id": "faith-07",
    "text": "Weeping may tarry for the night, but joy cometh in the morning.",
    "interests": [
      "faith"
    ],
    "author": "Psalms 30:6",
    "source": "JPS 1917",
    "faith": "jewish"
  },
  {
    "id": "faith-08",
    "text": "Be strong and of good courage.",
    "interests": [
      "faith"
    ],
    "author": "Joshua 1:6",
    "source": "JPS 1917",
    "faith": "jewish"
  },
  {
    "id": "faith-09",
    "text": "Only to do justly, and to love mercy, and to walk humbly with thy God.",
    "interests": [
      "faith"
    ],
    "author": "Micah 6:8",
    "source": "JPS 1917",
    "faith": "jewish"
  },
  {
    "id": "faith-10",
    "text": "Lo! with hardship goeth ease.",
    "interests": [
      "faith"
    ],
    "author": "Quran 94:6",
    "source": "Pickthall",
    "faith": "muslim"
  },
  {
    "id": "faith-11",
    "text": "Allah tasketh not a soul beyond its scope.",
    "interests": [
      "faith"
    ],
    "author": "Quran 2:286",
    "source": "Pickthall",
    "faith": "muslim"
  },
  {
    "id": "faith-12",
    "text": "Verily in the remembrance of Allah do hearts find rest!",
    "interests": [
      "faith"
    ],
    "author": "Quran 13:28",
    "source": "Pickthall",
    "faith": "muslim"
  },
  {
    "id": "faith-13",
    "text": "Thy business is with the action only, never with its fruits; so let not the fruit of action be thy motive, nor be thou to inaction attached.",
    "interests": [
      "faith"
    ],
    "author": "Bhagavad Gita 2:47",
    "source": "Besant trans.",
    "faith": "hindu"
  },
  {
    "id": "faith-14",
    "text": "Let him raise the self by the Self and not let the self become depressed.",
    "interests": [
      "faith"
    ],
    "author": "Bhagavad Gita 6:5",
    "source": "Besant trans.",
    "faith": "hindu"
  },
  {
    "id": "faith-15",
    "text": "The higher Self of him who is Self-controlled and peaceful is uniform in cold and heat, pleasure and pain, as well as in honour and dishonour.",
    "interests": [
      "faith"
    ],
    "author": "Bhagavad Gita 6:7",
    "source": "Besant trans.",
    "faith": "hindu"
  },
  {
    "id": "faith-16",
    "text": "All that we are is the result of what we have thought: it is founded on our thoughts, it is made up of our thoughts.",
    "interests": [
      "faith"
    ],
    "author": "Dhammapada 1",
    "source": "Müller trans.",
    "faith": "buddhist"
  },
  {
    "id": "faith-17",
    "text": "Health is the greatest of gifts, contentedness the best riches; trust is the best of relationships, Nirvana the highest happiness.",
    "interests": [
      "faith"
    ],
    "author": "Dhammapada 204",
    "source": "Müller trans.",
    "faith": "buddhist"
  },
  {
    "id": "faith-18",
    "text": "Hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.",
    "interests": [
      "faith"
    ],
    "author": "Dhammapada 5",
    "source": "Müller trans.",
    "faith": "buddhist"
  },
  {
    "id": "faith-19",
    "text": "There is but one God whose name is True, the Creator, devoid of fear, devoid of enmity, immortal, unborn, self-existent, by the favour of the Guru.",
    "interests": [
      "faith"
    ],
    "author": "Guru Granth Sahib, Japji",
    "source": "Macauliffe trans.",
    "faith": "sikh"
  },
  {
    "id": "faith-20",
    "text": "He who understandeth God's order, O Nanak, is never guilty of egoism.",
    "interests": [
      "faith"
    ],
    "author": "Guru Granth Sahib, Japji",
    "source": "Macauliffe trans.",
    "faith": "sikh"
  },
  {
    "id": "faith-21",
    "text": "He who overcomes others is strong; he who overcomes himself is mighty.",
    "interests": [
      "faith"
    ],
    "author": "Tao Te Ching 33",
    "source": "Legge trans.",
    "faith": "taoist"
  },
  {
    "id": "faith-22",
    "text": "Man at his birth is supple and weak; at his death, firm and strong.",
    "interests": [
      "faith"
    ],
    "author": "Tao Te Ching 76",
    "source": "Legge trans.",
    "faith": "taoist"
  },
  {
    "id": "faith-23",
    "text": "The highest excellence is like (that of) water.",
    "interests": [
      "faith"
    ],
    "author": "Tao Te Ching 8",
    "source": "Legge trans.",
    "faith": "taoist"
  },
  {
    "id": "faith-24",
    "text": "Your body is the harp of your soul, And it is yours to bring forth sweet music from it or confused sounds.",
    "interests": [
      "faith"
    ],
    "author": "Kahlil Gibran",
    "source": "The Prophet",
    "faith": "spiritual"
  },
  {
    "id": "faith-25",
    "text": "Your daily life is your temple and your religion.",
    "interests": [
      "faith"
    ],
    "author": "Kahlil Gibran",
    "source": "The Prophet",
    "faith": "spiritual"
  },
  {
    "id": "faith-26",
    "text": "In the woods, is perpetual youth.",
    "interests": [
      "faith"
    ],
    "author": "Ralph Waldo Emerson",
    "source": "Nature",
    "faith": "spiritual"
  },
  {
    "id": "faith-27",
    "text": "Pray, breathe, then take the next step.",
    "interests": [
      "faith"
    ],
    "faith": "spiritual"
  }
];
