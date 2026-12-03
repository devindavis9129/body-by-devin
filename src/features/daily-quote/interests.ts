// Daily Quote feature: the interests a user can pick at setup.
// Every quote in the library gets tagged with one or more of these ids.

export type InterestId =
  | "fitness"
  | "recovery"
  | "mental-health"
  | "hustle"
  | "hip-hop"
  | "wholesome"
  | "stoic"
  | "rest"
  | "body-respect"
  | "humor"
  | "faith";

export interface Interest {
  id: InterestId;
  label: string;
  emoji: string;
  blurb: string;
}

export const INTERESTS: Interest[] = [
  { id: "fitness", label: "Fitness", emoji: "💪", blurb: "Training, movement, showing up" },
  { id: "recovery", label: "Recovery", emoji: "🌱", blurb: "One day at a time, growth, second chances" },
  { id: "mental-health", label: "Mental health", emoji: "🧠", blurb: "Head space, coping, hard days" },
  { id: "hustle", label: "Hustle", emoji: "🔥", blurb: "Drive and small wins, minus the burnout" },
  { id: "hip-hop", label: "Hip hop", emoji: "🎤", blurb: "Original lines with that energy" },
  { id: "wholesome", label: "Wholesome", emoji: "🌻", blurb: "Soft, kind, feel-good" },
  { id: "stoic", label: "Stoic / philosophy", emoji: "🏛️", blurb: "Old-school wisdom" },
  { id: "rest", label: "Rest & self-kindness", emoji: "🛌", blurb: "Permission to slow down" },
  { id: "body-respect", label: "Body respect", emoji: "🫶", blurb: "Your body as a partner, not a project" },
  { id: "humor", label: "Humor", emoji: "😂", blurb: "A laugh to start the day" },
  { id: "faith", label: "Faith / spiritual", emoji: "🙏", blurb: "Spiritual encouragement" },
];

export const MIN_INTERESTS = 3;

// Follow-up step, only shown if the user picks Faith / spiritual.
export type FaithId =
  | "christian"
  | "jewish"
  | "muslim"
  | "hindu"
  | "buddhist"
  | "sikh"
  | "taoist"
  | "spiritual"
  | "everything";

export interface Faith {
  id: FaithId;
  label: string;
  emoji: string;
}

export const FAITHS: Faith[] = [
  { id: "christian", label: "Christian", emoji: "✝️" },
  { id: "jewish", label: "Jewish", emoji: "✡️" },
  { id: "muslim", label: "Muslim", emoji: "☪️" },
  { id: "hindu", label: "Hindu", emoji: "🕉️" },
  { id: "buddhist", label: "Buddhist", emoji: "☸️" },
  { id: "sikh", label: "Sikh", emoji: "☬" },
  { id: "taoist", label: "Taoist", emoji: "☯️" },
  { id: "spiritual", label: "Spiritual, not religious", emoji: "✨" },
  { id: "everything", label: "A little of everything", emoji: "🌍" },
];

// Saved through the app's shared data layer (IndexedDB now, cloud later).
export interface QuotePrefs {
  userId: string;
  interests: InterestId[];
  faiths: FaithId[]; // empty unless Faith / spiritual is picked
  rotation: "even"; // later: "favorites" once hearts/skips exist
  updatedAt: string; // ISO time
}
