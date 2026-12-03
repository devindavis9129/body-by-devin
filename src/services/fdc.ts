/**
 * USDA FoodData Central: nutrients for whole foods.
 * License: public domain (CC0). We credit USDA Agricultural Research Service.
 * Limit: 1,000 requests per hour per key. We stop at 900 to leave room.
 * Docs: https://fdc.nal.usda.gov/api-guide
 *
 * Needs VITE_FDC_API_KEY (free from https://api.data.gov/signup).
 * Note: in a website, this key ends up visible in the app's code. That's
 * normal for this kind of free key. The worst case is someone else uses up
 * the hourly limit, and you can get a new key any time.
 */
import { data } from '../data';
import type { Citation } from '../content/types';
import {
  DAY,
  HOUR,
  ServiceError,
  arr,
  cachedFetch,
  createRateLimiter,
  isObj,
  num,
  str,
  type NutrientsPer100g,
  type ServiceDeps,
} from './core';

const BASE = 'https://api.nal.usda.gov/fdc/v1';
const SOURCE_ID = 'usda-fdc';
export const FDC_ATTRIBUTION = 'USDA Agricultural Research Service, FoodData Central';
export const FDC_HOURLY_BUDGET = 900;

/** Whole-food datasets (not brand-name products; Open Food Facts covers those). */
const WHOLE_FOOD_TYPES = ['Foundation', 'SR Legacy'];

export interface FdcFood extends Citation {
  fdcId: number;
  description: string;
  dataType: string;
  /** Per 100 g. */
  nutrients: NutrientsPer100g;
}

function cite(fdcId: number): Citation {
  return {
    sourceIds: [SOURCE_ID],
    sourceUrl: `https://fdc.nal.usda.gov/food-details/${fdcId}/nutrients`,
    attribution: FDC_ATTRIBUTION,
  };
}

/** USDA nutrient numbers. Search results and food details label them differently; both carry these. */
const NUTRIENT_NUMBERS: Record<keyof NutrientsPer100g, string[]> = {
  // 208 = Energy (kcal). Some Foundation foods only list Atwater energy (958, 957).
  energyKcal: ['208', '958', '957'],
  proteinG: ['203'],
  fiberG: ['291'],
  carbsG: ['205'],
  sugarsG: ['269'],
  fatG: ['204'],
  sodiumMg: ['307'],
};

function parseNutrients(list: unknown): NutrientsPer100g {
  const found = new Map<string, { value: number; unit: string }>();
  for (const n of arr(list)) {
    if (!isObj(n)) continue;
    const inner = isObj(n.nutrient) ? n.nutrient : {};
    const number = str(n.nutrientNumber) || str(inner.number);
    const value = num(n.value) ?? num(n.amount);
    const unit = (str(n.unitName) || str(inner.unitName)).toLowerCase();
    if (number && value !== null && !found.has(number)) found.set(number, { value, unit });
  }
  const pick = (numbers: string[], wantUnit?: string) => {
    for (const nr of numbers) {
      const hit = found.get(nr);
      if (hit && (!wantUnit || hit.unit === wantUnit || hit.unit === '')) return hit.value;
    }
    return null;
  };
  return {
    energyKcal: pick(NUTRIENT_NUMBERS.energyKcal, 'kcal'),
    proteinG: pick(NUTRIENT_NUMBERS.proteinG),
    fiberG: pick(NUTRIENT_NUMBERS.fiberG),
    carbsG: pick(NUTRIENT_NUMBERS.carbsG),
    sugarsG: pick(NUTRIENT_NUMBERS.sugarsG),
    fatG: pick(NUTRIENT_NUMBERS.fatG),
    sodiumMg: pick(NUTRIENT_NUMBERS.sodiumMg),
  };
}

function parseFood(raw: unknown): FdcFood | null {
  if (!isObj(raw)) return null;
  const fdcId = num(raw.fdcId);
  const description = str(raw.description);
  if (fdcId === null || !description) return null;
  return {
    fdcId,
    description,
    dataType: str(raw.dataType),
    nutrients: parseNutrients(raw.foodNutrients),
    ...cite(fdcId),
  };
}

export function createFdcService(deps: ServiceDeps & { apiKey?: string }) {
  const hourly = createRateLimiter({ deps, sourceId: SOURCE_ID, name: 'hourly', max: FDC_HOURLY_BUDGET, windowMs: HOUR });
  const key = deps.apiKey?.trim();

  const withKey = (url: URL) => {
    if (!key) {
      throw new ServiceError(
        'missing-key',
        "Food lookups need a free USDA key, and it hasn't been added yet.",
      );
    }
    url.searchParams.set('api_key', key);
    return url.toString();
  };

  return {
    /** Search whole foods by name, e.g. "lentils". */
    async searchFoods(query: string, opts: { pageSize?: number } = {}): Promise<FdcFood[]> {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const pageSize = Math.min(50, Math.max(1, opts.pageSize ?? 20));
      const url = new URL(`${BASE}/foods/search`);
      url.searchParams.set('query', q);
      url.searchParams.set('pageSize', String(pageSize));
      url.searchParams.set('dataType', WHOLE_FOOD_TYPES.join(','));
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `fdc:search:${pageSize}:${q}`,
        // The key is added only on a real network request, and never saved in the cache key.
        url: () => withKey(url),
        ttlMs: 7 * DAY,
        limiters: [hourly],
        parse: (json) => {
          if (!isObj(json)) throw new Error('bad shape');
          return arr(json.foods).map(parseFood).filter((f): f is FdcFood => f !== null);
        },
      });
    },

    /** Full nutrient details for one food. */
    async getFood(fdcId: number): Promise<FdcFood> {
      const url = new URL(`${BASE}/food/${encodeURIComponent(String(fdcId))}`);
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `fdc:food:${fdcId}`,
        url: () => withKey(url),
        ttlMs: 30 * DAY,
        limiters: [hourly],
        parse: (json) => {
          const food = parseFood(json);
          if (!food) throw new Error('bad shape');
          return food;
        },
      });
    },
  };
}

/** The app's USDA service. Screens use this, never fetch() directly. */
export const fdc = createFdcService({
  store: data,
  fetch: (...args) => fetch(...args),
  apiKey: import.meta.env.VITE_FDC_API_KEY,
});
