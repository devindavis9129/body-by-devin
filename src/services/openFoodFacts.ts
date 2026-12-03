/**
 * Open Food Facts: packaged foods and barcodes.
 * Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 *
 * ⚠️ LICENSE REVIEW NEEDED BEFORE ANY PUBLIC LAUNCH ⚠️
 * The database is under the Open Database License (ODbL), which is
 * "share-alike": if we publish a database built from it, that database may
 * have to be shared under the same license. Fine for a personal beta (per
 * claude/trusted-sources.md), but have someone review how we store and
 * share this data before other people use the app.
 * Product photos are under a separate license (CC BY-SA), so we don't keep them.
 *
 * Their limits: 100 product lookups/minute, 10 searches/minute.
 * They ask apps to identify themselves with a User-Agent, but browsers don't
 * let websites set that header. When this becomes a native app (Capacitor),
 * add a User-Agent like "BodyByDevin/<version>" with a generic contact.
 */
import { data } from '../data';
import type { Citation } from '../content/types';
import {
  DAY,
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

const BASE = 'https://world.openfoodfacts.org';
const SOURCE_ID = 'open-food-facts';
const MINUTE = 60_000;

/** Must be shown with any Open Food Facts data (SourceBadge shows it via `attribution`). */
export const OFF_ATTRIBUTION =
  'Food data from Open Food Facts (openfoodfacts.org), available under the Open Database License (ODbL).';

const FIELDS = 'code,product_name,brands,quantity,serving_size,nutriments';

export interface OffProduct extends Citation {
  barcode: string;
  name: string;
  brand: string;
  quantity: string;
  servingSize: string;
  /** Per 100 g (or 100 ml for drinks). */
  nutrients: NutrientsPer100g;
}

function parseProduct(raw: unknown): OffProduct | null {
  if (!isObj(raw)) return null;
  const barcode = str(raw.code);
  const name = str(raw.product_name);
  if (!barcode || !name) return null;
  const n = isObj(raw.nutriments) ? raw.nutriments : {};
  const sodiumG = num(n.sodium_100g);
  return {
    barcode,
    name,
    brand: str(raw.brands).split(',')[0]?.trim() ?? '',
    quantity: str(raw.quantity),
    servingSize: str(raw.serving_size),
    nutrients: {
      energyKcal: num(n['energy-kcal_100g']),
      proteinG: num(n.proteins_100g),
      fiberG: num(n.fiber_100g),
      carbsG: num(n.carbohydrates_100g),
      sugarsG: num(n.sugars_100g),
      fatG: num(n.fat_100g),
      sodiumMg: sodiumG === null ? null : Math.round(sodiumG * 1000 * 10) / 10,
    },
    sourceIds: [SOURCE_ID],
    sourceUrl: `${BASE}/product/${encodeURIComponent(barcode)}`,
    attribution: OFF_ATTRIBUTION,
  };
}

/** Barcodes are 8 to 14 digits (EAN-8, UPC-A, EAN-13, GTIN-14). */
export function isValidBarcode(code: string): boolean {
  return /^\d{8,14}$/.test(code.trim());
}

export function createOpenFoodFactsService(deps: ServiceDeps) {
  // Stay a little under their published limits.
  const productLimit = createRateLimiter({ deps, sourceId: SOURCE_ID, name: 'product', max: 90, windowMs: MINUTE });
  const searchLimit = createRateLimiter({ deps, sourceId: SOURCE_ID, name: 'search', max: 9, windowMs: MINUTE });

  return {
    /** Look up a packaged food by its barcode. */
    async getProduct(barcode: string): Promise<OffProduct> {
      const code = barcode.trim();
      if (!isValidBarcode(code)) {
        throw new ServiceError('not-found', "That doesn't look like a barcode. It should be 8 to 14 numbers.");
      }
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `off:product:${code}`,
        url: `${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`,
        ttlMs: 14 * DAY,
        limiters: [productLimit],
        parse: (json) => {
          if (isObj(json) && json.status === 0) {
            throw new ServiceError('not-found', "Open Food Facts doesn't have that product yet.");
          }
          const product = isObj(json) ? parseProduct(json.product) : null;
          if (!product) throw new Error('bad shape');
          return product;
        },
      });
    },

    /** Search packaged foods by name, e.g. "greek yogurt". */
    async searchProducts(query: string, opts: { pageSize?: number } = {}): Promise<OffProduct[]> {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const pageSize = Math.min(50, Math.max(1, opts.pageSize ?? 20));
      const url = new URL(`${BASE}/cgi/search.pl`);
      url.searchParams.set('search_terms', q);
      url.searchParams.set('search_simple', '1');
      url.searchParams.set('action', 'process');
      url.searchParams.set('json', '1');
      url.searchParams.set('page_size', String(pageSize));
      url.searchParams.set('fields', FIELDS);
      return cachedFetch({
        deps,
        sourceId: SOURCE_ID,
        key: `off:search:${pageSize}:${q}`,
        url: url.toString(),
        ttlMs: 7 * DAY,
        limiters: [searchLimit],
        parse: (json) => {
          if (!isObj(json)) throw new Error('bad shape');
          return arr(json.products).map(parseProduct).filter((p): p is OffProduct => p !== null);
        },
      });
    },
  };
}

/** The app's Open Food Facts service. Screens use this, never fetch() directly. */
export const openFoodFacts = createOpenFoodFactsService({
  store: data,
  fetch: (...args) => fetch(...args),
});
