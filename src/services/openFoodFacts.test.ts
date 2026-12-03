import { afterEach, describe, expect, it } from 'vitest';
import { freshStore, mockFetch } from '../test/helpers';
import { createOpenFoodFactsService, isValidBarcode, OFF_ATTRIBUTION } from './openFoodFacts';

const stores: ReturnType<typeof freshStore>[] = [];
const store = () => {
  const s = freshStore();
  stores.push(s);
  return s;
};
afterEach(async () => Promise.all(stores.splice(0).map((s) => s.destroy())));

const PRODUCT_REPLY = {
  status: 1,
  code: '0012345678905',
  product: {
    code: '0012345678905',
    product_name: 'Plain Greek Yogurt',
    brands: 'Example Dairy, Other Brand',
    quantity: '32 oz',
    serving_size: '170 g',
    nutriments: {
      'energy-kcal_100g': 59,
      proteins_100g: 10.2,
      carbohydrates_100g: 3.6,
      sugars_100g: 3.2,
      fat_100g: 0.4,
      fiber_100g: 0,
      sodium_100g: 0.036,
    },
  },
};

describe('Open Food Facts service', () => {
  it('looks up a barcode and always carries the ODbL attribution', async () => {
    const fetch = mockFetch(PRODUCT_REPLY);
    const off = createOpenFoodFactsService({ store: store(), fetch });
    const p = await off.getProduct('0012345678905');
    expect(p).toMatchObject({
      name: 'Plain Greek Yogurt',
      brand: 'Example Dairy',
      nutrients: { proteinG: 10.2, energyKcal: 59, sodiumMg: 36, fiberG: 0 },
      sourceIds: ['open-food-facts'],
      sourceUrl: 'https://world.openfoodfacts.org/product/0012345678905',
      attribution: OFF_ATTRIBUTION,
    });
    expect(OFF_ATTRIBUTION).toMatch(/Open Database License/);
    expect(fetch.urls()[0]).toContain('/api/v2/product/0012345678905.json');
  });

  it('caches lookups (with a userId) so the second one is offline-friendly', async () => {
    const s = store();
    const fetch = mockFetch(PRODUCT_REPLY);
    const off = createOpenFoodFactsService({ store: s, fetch });
    await off.getProduct('0012345678905');
    await off.getProduct('0012345678905');
    expect(fetch.count()).toBe(1);
    expect((await s.getCached('off:product:0012345678905'))?.userId).toBe('local-user');
  });

  it('says plainly when a product is unknown', async () => {
    const off = createOpenFoodFactsService({ store: store(), fetch: mockFetch({ status: 0, status_verbose: 'product not found' }) });
    await expect(off.getProduct('12345678')).rejects.toMatchObject({ kind: 'not-found' });
  });

  it('rejects things that are not barcodes without a request', async () => {
    const fetch = mockFetch();
    const off = createOpenFoodFactsService({ store: store(), fetch });
    await expect(off.getProduct('abc')).rejects.toMatchObject({ kind: 'not-found' });
    expect(fetch.count()).toBe(0);
    expect(isValidBarcode('12345678')).toBe(true);
    expect(isValidBarcode('1234')).toBe(false);
  });

  it('searches products by name and skips unnamed ones', async () => {
    const fetch = mockFetch({ products: [PRODUCT_REPLY.product, { code: '1' }] });
    const off = createOpenFoodFactsService({ store: store(), fetch });
    const results = await off.searchProducts('Greek Yogurt');
    expect(results.map((r) => r.name)).toEqual(['Plain Greek Yogurt']);
    expect(new URL(fetch.urls()[0]).searchParams.get('search_terms')).toBe('greek yogurt');
  });

  it('stays under their 10 searches per minute', async () => {
    const replies = Array.from({ length: 10 }, () => ({ products: [] }));
    const off = createOpenFoodFactsService({ store: store(), fetch: mockFetch(...replies) });
    for (let i = 0; i < 9; i++) await off.searchProducts(`food ${i}`);
    await expect(off.searchProducts('one more')).rejects.toMatchObject({ kind: 'rate-limited' });
  });
});

describe('busy servers', () => {
  it('tries once more when Open Food Facts is busy', async () => {
    const { httpError } = await import('../test/helpers');
    const fetch = mockFetch(httpError(503), { products: [PRODUCT_REPLY.product] });
    const off = createOpenFoodFactsService({ store: store(), fetch, retryDelayMs: 0 });
    expect(await off.searchProducts('yogurt')).toHaveLength(1);
    expect(fetch.count()).toBe(2);
  });

  it('says it is busy, in plain words, if the retry fails too', async () => {
    const { httpError } = await import('../test/helpers');
    const off = createOpenFoodFactsService({ store: store(), fetch: mockFetch(httpError(503), httpError(503)), retryDelayMs: 0 });
    await expect(off.searchProducts('yogurt')).rejects.toThrow(/busy right now/);
  });
});
