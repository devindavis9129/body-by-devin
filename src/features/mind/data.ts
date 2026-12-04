// Mind: connects the Mind screens to the shared data layer.
import { data, type MindDetails, type MindHelped } from '../../data';
import { todayISO } from '../../lib/dates';

let queue: Promise<unknown> = Promise.resolve();
/** Run saves one at a time so fast taps never step on each other. */
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

/** Finish (or skip, with no kit) the starter questions. */
export function saveStarter(answers: Record<string, string[]>, kit: string[]): Promise<unknown> {
  return inOrder(() => data.saveMindPrefs({ starterSeen: true, starterAnswers: answers, starterKit: kit }));
}

export function setVibrate(on: boolean): Promise<unknown> {
  return inOrder(() => data.saveMindPrefs({ vibrate: on }));
}

/** Remember a skill's setup picks (length, pace...) for next time. */
export function saveSkillSettings(skillId: string, picks: Record<string, string | number | boolean>): Promise<unknown> {
  return inOrder(async () => {
    const all = { ...((await data.getMindPrefs())?.skillSettings ?? {}) };
    all[skillId] = { ...all[skillId], ...picks };
    await data.saveMindPrefs({ skillSettings: all });
  });
}

/** Log one use of a skill. Returns the session id (for "Did that help?"). */
export async function logSession(
  skillId: string,
  ms: number,
  completed: boolean,
  extra: { feelings?: string[]; note?: string; details?: MindDetails } = {},
): Promise<string> {
  const s = await inOrder(() =>
    data.addMindSession({ date: todayISO(), skillId, minutes: Math.round(ms / 60000), completed, helped: null, ...extra }),
  );
  return s.id;
}

export function saveNote(sessionId: string, note: string): Promise<void> {
  return inOrder(() => data.setMindSessionNote(sessionId, note));
}

export function setHelped(sessionId: string, helped: MindHelped | null): Promise<void> {
  return inOrder(() => data.setMindSessionHelped(sessionId, helped));
}

/** A short buzz, if the phone can and vibration is on. */
export function buzz(on: boolean, ms = 35): void {
  if (!on) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Some browsers (iPhone Safari) don't vibrate. That's fine.
  }
}

/** Toggle one item in a list of picks. */
export const toggleIn = (list: string[], x: string): string[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

/** An on-device voice, or null. Online voices are skipped on purpose (local-first). */
export function localVoice(): SpeechSynthesisVoice | null {
  try {
    const v = window.speechSynthesis.getVoices().filter((x) => x.localService);
    return v.find((x) => /^en/i.test(x.lang)) ?? v[0] ?? null;
  } catch {
    return null;
  }
}


/** Save the whole Life Map. */
export function saveLifeMap(map: import('../../data').LifeMap): Promise<unknown> {
  return inOrder(() => data.saveMindPrefs({ lifeMap: map }));
}
