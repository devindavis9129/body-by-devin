/**
 * wger: open source exercise data (names, muscles, equipment, images).
 * Docs: https://wger.readthedocs.io/en/latest/api/api.html
 *
 * Each exercise, translation, and image has its own author and license
 * (usually CC BY-SA). We keep all of them and build an attribution line
 * that must be shown with the exercise (SourceBadge does this via `attribution`).
 * Image credits are kept per image; show them under any image you display.
 */
import { data } from '../data';
import type { Citation } from '../content/types';
import {
  DAY,
  arr,
  cachedFetch,
  createRateLimiter,
  htmlToText,
  isObj,
  num,
  str,
  type ServiceDeps,
} from './core';

const BASE = 'https://wger.de';
const SOURCE_ID = 'wger';
/** wger's id for English. */
const ENGLISH = 2;

export interface WgerLicense {
  /** e.g. "Creative Commons Attribution Share Alike 4". */
  name: string;
  /** e.g. "CC-BY-SA 4". */
  shortName: string;
  url: string;
}

export interface WgerImage {
  url: string;
  isMain: boolean;
  author: string;
  license: WgerLicense | null;
  /** Ready-to-show credit, e.g. "Photo: Jane Doe, CC-BY-SA 4". */
  credit: string;
}

export interface WgerExercise extends Citation {
  id: number;
  name: string;
  /** Plain text (wger's HTML is stripped, never rendered). */
  description: string;
  category: string;
  muscles: string[];
  musclesSecondary: string[];
  equipment: string[];
  images: WgerImage[];
  /** Author of the exercise text, as wger lists it. */
  author: string;
  license: WgerLicense | null;
}

/** A lighter result from search. Call getExercise(id) for the full details. */
export interface WgerSearchHit extends Citation {
  id: number;
  name: string;
  category: string;
}

function parseLicense(raw: unknown, fallbackTitle = ''): WgerLicense | null {
  if (isObj(raw)) {
    const name = str(raw.full_name) || str(raw.short_name);
    if (!name) return null;
    return { name, shortName: str(raw.short_name) || name, url: str(raw.url) };
  }
  return fallbackTitle ? { name: fallbackTitle, shortName: fallbackTitle, url: '' } : null;
}

function names(list: unknown): string[] {
  return arr(list)
    .map((m) => (isObj(m) ? str(m.name_en) || str(m.name) : ''))
    .filter(Boolean);
}

function exerciseUrl(id: number) {
  return `${BASE}/en/exercise/${id}/view-base`;
}

export function buildAttribution(name: string, author: string, license: WgerLicense | null): string {
  const by = author ? ` by ${author}` : ' by wger contributors';
  const lic = license ? `, ${license.shortName}` : '';
  return `"${name}"${by}${lic}, via wger.de`;
}

export function parseExercise(raw: unknown): WgerExercise | null {
  if (!isObj(raw)) return null;
  const id = num(raw.id);
  if (id === null) return null;

  // Newer wger versions call the text "translations"; older ones "exercises".
  const texts = arr(raw.translations).length ? arr(raw.translations) : arr(raw.exercises);
  const english =
    texts.find((t) => isObj(t) && num(t.language) === ENGLISH) ?? texts.find(isObj);
  const text = isObj(english) ? english : {};
  const name = str(text.name);
  if (!name) return null;

  // License: the exercise's license object, or the text's license title.
  // Author: the text's author first, then the exercise's.
  const license = parseLicense(raw.license, str(text.license_title));
  const author = str(text.license_author) || str(raw.license_author);

  const images: WgerImage[] = arr(raw.images)
    .filter(isObj)
    .map((img) => {
      // Images carry their own license title/link and author; fall back to the exercise's license.
      const title = str(img.license_title);
      const imgLicense: WgerLicense | null = title
        ? { name: title, shortName: title, url: str(img.license_object_url) }
        : license;
      const imgAuthor = str(img.license_author);
      return {
        url: str(img.image),
        isMain: img.is_main === true,
        author: imgAuthor,
        license: imgLicense,
        credit: `Photo: ${imgAuthor || 'wger contributors'}${imgLicense ? `, ${imgLicense.shortName}` : ''}`,
      };
    })
    .filter((img) => img.url.startsWith('https://'));

  return {
    id,
    name,
    description: htmlToText(str(text.description)),
    category: isObj(raw.category) ? str(raw.category.name) : '',
    muscles: names(raw.muscles),
    musclesSecondary: names(raw.muscles_secondary),
    equipment: names(raw.equipment),
    images,
    author,
    license,
    sourceIds: [SOURCE_ID],
    sourceUrl: exerciseUrl(id),
    attribution: buildAttribution(name, author, license),
  };
}

export function createWgerService(deps: ServiceDeps) {
  // wger has no published hard limit; be polite anyway.
  const politeness = createRateLimiter({ deps, sourceId: SOURCE_ID, name: 'minute', max: 60, windowMs: 60_000 });

  return {
    /** Browse exercises. Filters use wger's ids for category, muscle, and equipment. */
    async listExercises(
      opts: { category?: number; muscle?: number; equipment?: number; limit?: number; offset?: number } = {},
    ): Promise<{ total: number; exercises: WgerExercise[] }> {
      const url = new URL(`${BASE}/api/v2/exerciseinfo/`);
      url.searchParams.set('language', String(ENGLISH));
      url.searchParams.set('limit', String(Math.min(100, Math.max(1, opts.limit ?? 20))));
      url.searchParams.set('offset', String(Math.max(0, opts.offset ?? 0)));
      if (opts.category) url.searchParams.set('category', String(opts.category));
      if (opts.muscle) url.searchParams.set('muscles', String(opts.muscle));
      if (opts.equipment) url.searchParams.set('equipment', String(opts.equipment));
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `wger:list:${url.search}`,
        url: url.toString(),
        ttlMs: 30 * DAY,
        limiters: [politeness],
        parse: (json) => {
          if (!isObj(json)) throw new Error('bad shape');
          const exercises = arr(json.results)
            .map(parseExercise)
            .filter((e): e is WgerExercise => e !== null);
          return { total: num(json.count) ?? exercises.length, exercises };
        },
      });
    },

    /** Full details for one exercise, including author, license, and image credits. */
    async getExercise(id: number): Promise<WgerExercise> {
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `wger:exercise:${id}`,
        url: `${BASE}/api/v2/exerciseinfo/${encodeURIComponent(String(id))}/`,
        ttlMs: 30 * DAY,
        limiters: [politeness],
        parse: (json) => {
          const ex = parseExercise(json);
          if (!ex) throw new Error('bad shape');
          return ex;
        },
      });
    },

    /** Search exercises by name, e.g. "hip bridge". */
    async searchExercises(term: string): Promise<WgerSearchHit[]> {
      const q = term.trim().toLowerCase();
      if (q.length < 2) return [];
      const url = new URL(`${BASE}/api/v2/exercise/search/`);
      url.searchParams.set('term', q);
      url.searchParams.set('language', 'en');
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `wger:search:${q}`,
        url: url.toString(),
        ttlMs: 7 * DAY,
        limiters: [politeness],
        parse: (json) => {
          if (!isObj(json)) throw new Error('bad shape');
          return arr(json.suggestions).flatMap((s): WgerSearchHit[] => {
            if (!isObj(s) || !isObj(s.data)) return [];
            const id = num(s.data.base_id) ?? num(s.data.id);
            const name = str(s.data.name) || str(s.value);
            if (id === null || !name) return [];
            return [
              {
                id,
                name,
                category: str(s.data.category),
                sourceIds: [SOURCE_ID],
                sourceUrl: exerciseUrl(id),
              },
            ];
          });
        },
      });
    },
  };
}

/** The app's wger service. Screens use this, never fetch() directly. */
export const wger = createWgerService({
  store: data,
  fetch: (...args) => fetch(...args),
});
