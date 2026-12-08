// Body map: type (or dictate) what's going on, e.g. "hip's been tight since Tuesday and my lower back is sore".
// Reads key words on the phone. Nothing leaves the device, nothing typed is saved (Devin, Dec 5, 2026).
// The result is shown to confirm before it becomes a regular check-in.
import type { AreaPart, BodyCheckIn, Feeling, FollowUpKey, Level, SpotId, ZoneId } from './types';
import { PARTS_OF } from './parts';
import { isConcerning } from './logic';

export type Target = { zone: ZoneId } | { spot: SpotId };
export interface TypedItem {
  target: Target;
  /** Which part, when the words say so: "lower back" → lower, "left hip" → left. */
  parts?: AreaPart[];
  fine: boolean;
  feel: BodyCheckIn['feel'];
  followUps: BodyCheckIn['followUps'];
}

// Longest phrases first, so "back of my thigh" wins over "back" and "lower back" over "back".
const PARTS: [RegExp, Target][] = [
  [/\bback of (?:my |the )?(?:thighs?|legs?)\b|\bhamstrings?\b|\bhammies?\b|\bhammys?\b/, { zone: 'hamstrings' }],
  [/\bfront of (?:my |the )?thighs?\b|\bquads?\b|\bquadriceps\b|\bthighs?\b/, { zone: 'quads' }],
  [/\bhip flexors?\b|\bhips?\b|\bgroin\b/, { zone: 'hips' }],
  [/\b(?:lower|upper|mid|middle) back\b|\blats?\b|\bspine\b|\bback\b/, { zone: 'back' }],
  [/\bglutes?\b|\bbutt\b|\bbooty\b|\bbum\b/, { zone: 'glutes' }],
  [/\bcalf\b|\bcalves\b|\bshins?\b/, { zone: 'calves' }],
  [/\bshoulders?\b|\bdelts?\b|\brotator cuff\b/, { zone: 'shoulders' }],
  [/\bneck\b|\btraps?\b/, { zone: 'neck' }],
  [/\bchest\b|\bpecs?\b/, { zone: 'chest' }],
  [/\bbiceps?\b|\btriceps?\b|\bforearms?\b|\barms?\b/, { zone: 'arms' }],
  [/\bcore\b|\babs\b|\bobliques?\b|\bsides?\b/, { zone: 'core' }],
  [/\bknees?\b/, { spot: 'knees' }],
  [/\bankles?\b/, { spot: 'ankles' }],
  [/\bfeet\b|\bfoot\b|\bheels?\b|\btoes?\b|\barch(?:es)?\b/, { spot: 'feet' }],
  [/\bwrists?\b/, { spot: 'wrists' }],
  [/\belbows?\b/, { spot: 'elbows' }],
  [/\bhands?\b|\bfingers?\b|\bthumbs?\b/, { spot: 'hands' }],
  [/\bhead\b|\bheadache\b/, { spot: 'head' }],
];

const FEELS: [RegExp, Feeling][] = [
  [/\bhurts?\b|\bhurting\b|\bpain(?:ful)?\b|\bsharp\b|\bstabbing\b|\bshooting\b|\bthrobbing\b|\btweaked\b|\bpulled\b|\bstrained\b|\bsprained\b|\binjured\b|\btwinge\b|\bheadache\b/, 'pain'],
  [/\bsore\b|\bach(?:e|es|y|ing)\b|\btender\b|\bdoms\b|\bbeat up\b|\bworn out\b/, 'sore'],
  [/\btight\b|\bstiff\b|\blocked up\b|\btense\b|\bknot(?:s|ted)?\b|\bkinks?\b|\bcrampy\b|\bcramp(?:s|ing)?\b/, 'stiff'],
];
const FINE = /\b(?:fine|good|great|better|feels? ok(?:ay)?|no pain|all good)\b/;
const MILD = /\b(?:a little|a lil|a bit|slightly|kinda|kind of|sort of|little|mild(?:ly)?|minor|barely)\b/;
const BAD = /\b(?:really|very|super|so|killing|killin|terrible|awful|severe(?:ly)?|bad|badly|a lot|extremely|can'?t|cannot|unbearable)\b/;

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** Follow-up answers the words already give. Index matches FOLLOW_UPS options in logic.ts. */
function followUpsFrom(t: string, today: Date): Partial<Record<FollowUpKey, number>> {
  const fu: Partial<Record<FollowUpKey, number>> = {};
  if (/\bsharp\b|\bstabbing\b|\bshooting\b/.test(t)) fu.kind = 1;
  else if (/\bach(?:e|es|y|ing)\b|\bdull\b/.test(t)) fu.kind = 0;
  if (/\bjoint\b/.test(t)) fu.where = 1;
  else if (/\bmuscle\b/.test(t)) fu.where = 0;
  if (/\bfor (?:weeks|a month|months|a while)\b|\bover a week\b|\bsince last (?:week|month)\b|\b(?:two|2|three|3) weeks\b|\bfor a week\b/.test(t)) fu.long = 2;
  else if (/\bsince yesterday\b|\byesterday\b|\bfor (?:a few|a couple(?: of)?|couple|few|2|3|4|5|6|two|three|four|five|six) days\b|\ball week\b|\bthis week\b|\bsince the weekend\b/.test(t)) fu.long = 1;
  else if (/\btoday\b|\bthis morning\b|\bwoke up\b|\bjust now\b|\btonight\b/.test(t)) fu.long = 0;
  const since = /\bsince (sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t);
  if (since && fu.long === undefined) {
    const ago = (today.getDay() - WEEKDAYS.indexOf(since[1]) + 7) % 7 || 7;
    fu.long = ago >= 8 ? 2 : 1;
  }
  if (/\bwhen i (?:move|walk|bend|lift|turn|reach|run|squat|sit|stand)|\bto (?:move|walk|bend|lift|turn|reach|squat)\b|\bworse when\b|\bmoving it\b/.test(t)) fu.move = 1;
  if (/\bno (?:swelling|numbness|tingling)\b|\bnot (?:swollen|numb)\b/.test(t)) fu.nerve = 0;
  else if (/\bnumb|\btingl|\bpins and needles\b|\bswell|\bswollen\b|\bpuffy\b/.test(t)) fu.nerve = 1;
  return fu;
}

const key = (t: Target) => ('zone' in t ? `z:${t.zone}` : `s:${t.spot}`);

/**
 * Read typed text into check-ins. Clauses split on "and", "but", commas and periods; a clause with a body
 * part and no feeling borrows the next clause's feeling ("hip and lower back are tight"), then the one before.
 */
export function readTyped(text: string, today = new Date()): TypedItem[] {
  const t = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  const clauses = t
    .split(/[.,;!?\n]|\band\b|\bbut\b|\bplus\b|\balso\b|\bwhile\b/)
    .map((c) => c.trim())
    .filter(Boolean);

  type Parsed = { parts: Target[]; sub: Map<Target, AreaPart[]>; feel: BodyCheckIn['feel']; fine: boolean; fu: Partial<Record<FollowUpKey, number>> };
  const parsed: Parsed[] = clauses.map((c) => {
    let rest = ` ${c} `;
    const parts: Target[] = [];
    const sub = new Map<Target, AreaPart[]>();
    for (const [re, target] of PARTS) {
      const m = re.exec(rest);
      if (m) {
        parts.push(target);
        const area = ('zone' in target ? target.zone : target.spot) as ZoneId;
        const opts = PARTS_OF[area] ?? [];
        const found: AreaPart[] = [];
        const word = m[0].trim();
        const back = /^(upper|mid|middle|lower)\b/.exec(word);
        if (back && opts.includes('upper')) found.push(back[1] === 'middle' ? 'mid' : (back[1] as AreaPart));
        if (opts.includes('left')) {
          const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const side = new RegExp(`\\b(left|right|both)\\s+(?:\\w+\\s+)?${esc}`).exec(rest);
          if (side?.[1] === 'both') found.push('left', 'right');
          else if (side) found.push(side[1] as AreaPart);
        }
        if (found.length) sub.set(target, found);
        rest = rest.replace(new RegExp(re.source, 'g'), ' ');
      }
    }
    const level: Level = MILD.test(c) ? 'mild' : BAD.test(c) ? 'bad' : 'moderate';
    const feel: BodyCheckIn['feel'] = {};
    for (const [re, f] of FEELS) if (re.test(c)) feel[f] = level;
    const fine = Object.keys(feel).length === 0 && FINE.test(c);
    return { parts, sub, feel, fine, fu: followUpsFrom(c, today) };
  });

  const hasFeel = (p: Parsed) => p.fine || Object.keys(p.feel).length > 0;
  const whole = followUpsFrom(t, today);
  const out = new Map<string, TypedItem>();
  parsed.forEach((p, i) => {
    if (!p.parts.length) return;
    let src: Parsed | undefined = hasFeel(p) ? p : undefined;
    for (let j = i + 1; !src && j < parsed.length; j++) if (hasFeel(parsed[j])) src = parsed[j];
    for (let j = i - 1; !src && j >= 0; j--) if (hasFeel(parsed[j])) src = parsed[j];
    for (const target of p.parts) {
      const prev = out.get(key(target));
      const feel = { ...(prev?.feel ?? {}), ...(src?.feel ?? {}) };
      const fine = !Object.keys(feel).length && !!src?.fine;
      const followUps = isConcerning(feel) ? { ...whole, ...p.fu, ...(src?.fu ?? {}) } : {};
      const sub = [...new Set([...(prev?.parts ?? []), ...(p.sub.get(target) ?? [])])];
      out.set(key(target), { target, fine, feel, followUps, ...(sub.length ? { parts: sub } : {}) });
    }
  });
  return [...out.values()];
}

/** Ready to save: fine, or at least one feeling. */
export const isComplete = (i: TypedItem) => i.fine || Object.keys(i.feel).length > 0;
