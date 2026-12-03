import { afterEach, describe, expect, it } from 'vitest';
import { freshStore, mockFetch } from '../test/helpers';
import { createFdcService, FDC_HOURLY_BUDGET } from './fdc';
import { DAY } from './core';

const stores: ReturnType<typeof freshStore>[] = [];
const store = () => {
  const s = freshStore();
  stores.push(s);
  return s;
};
afterEach(async () => Promise.all(stores.splice(0).map((s) => s.destroy())));

// Shapes copied from FDC's documented formats (values are illustrative).
const SEARCH_REPLY = {
  foods: [
    {
      fdcId: 111,
      description: 'Lentils, mature seeds, cooked, boiled',
      dataType: 'SR Legacy',
      foodNutrients: [
        { nutrientNumber: '203', nutrientName: 'Protein', unitName: 'G', value: 9 },
        { nutrientNumber: '291', nutrientName: 'Fiber, total dietary', unitName: 'G', value: 7.9 },
        { nutrientNumber: '208', nutrientName: 'Energy', unitName: 'KCAL', value: 116 },
        { nutrientNumber: '307', nutrientName: 'Sodium, Na', unitName: 'MG', value: 2 },
      ],
    },
    { description: 'no id, skipped' },
  ],
};
const DETAIL_REPLY = {
  fdcId: 222,
  description: 'Oats, whole grain',
  dataType: 'Foundation',
  foodNutrients: [
    { nutrient: { number: '203', name: 'Protein', unitName: 'g' }, amount: 13.5 },
    { nutrient: { number: '268', name: 'Energy', unitName: 'kJ' }, amount: 1600 },
    { nutrient: { number: '958', name: 'Energy (Atwater Specific Factors)', unitName: 'kcal' }, amount: 382 },
  ],
};

describe('USDA FoodData Central service', () => {
  it('searches whole foods, reads nutrients, and cites USDA', async () => {
    const fetch = mockFetch(SEARCH_REPLY);
    const fdc = createFdcService({ store: store(), fetch, apiKey: 'TEST_KEY' });
    const foods = await fdc.searchFoods('  Lentils ');
    expect(foods).toHaveLength(1);
    expect(foods[0]).toMatchObject({
      fdcId: 111,
      nutrients: { proteinG: 9, fiberG: 7.9, energyKcal: 116, sodiumMg: 2, fatG: null },
      sourceIds: ['usda-fdc'],
      sourceUrl: 'https://fdc.nal.usda.gov/food-details/111/nutrients',
      attribution: expect.stringContaining('USDA Agricultural Research Service'),
    });
    const url = new URL(fetch.urls()[0]);
    expect(url.pathname).toBe('/fdc/v1/foods/search');
    expect(url.searchParams.get('query')).toBe('lentils');
    expect(url.searchParams.get('api_key')).toBe('TEST_KEY');
  });

  it('reads food details, picking kcal (not kJ) energy', async () => {
    const fdc = createFdcService({ store: store(), fetch: mockFetch(DETAIL_REPLY), apiKey: 'K' });
    const food = await fdc.getFood(222);
    expect(food.nutrients).toMatchObject({ proteinG: 13.5, energyKcal: 382 });
  });

  it('uses the saved copy instead of asking again, and saves it with a userId', async () => {
    const s = store();
    const fetch = mockFetch(DETAIL_REPLY);
    const fdc = createFdcService({ store: s, fetch, apiKey: 'K' });
    await fdc.getFood(222);
    await fdc.getFood(222);
    expect(fetch.count()).toBe(1);
    const cached = await s.getCached('fdc:food:222');
    expect(cached?.userId).toBe('local-user');
    expect(JSON.stringify(cached)).not.toContain('K&'); // the key is never stored
  });

  it('falls back to the saved copy when offline, even if old', async () => {
    let t = Date.now();
    const s = store();
    const fetch = mockFetch(DETAIL_REPLY, new TypeError('Failed to fetch'));
    const fdc = createFdcService({ store: s, fetch, apiKey: 'K', now: () => t });
    await fdc.getFood(222);
    t += 60 * DAY; // way past expiry
    const food = await fdc.getFood(222);
    expect(fetch.count()).toBe(2);
    expect(food.description).toBe('Oats, whole grain');
  });

  it('explains plainly when offline with nothing saved', async () => {
    const fdc = createFdcService({ store: store(), fetch: mockFetch(new TypeError('x')), apiKey: 'K' });
    await expect(fdc.getFood(1)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('says the key is missing without making a request', async () => {
    const fetch = mockFetch();
    const fdc = createFdcService({ store: store(), fetch, apiKey: '' });
    await expect(fdc.searchFoods('apple')).rejects.toMatchObject({ kind: 'missing-key' });
    expect(fetch.count()).toBe(0);
  });

  it(`stops at ${FDC_HOURLY_BUDGET} requests an hour (under USDA's 1,000)`, async () => {
    const s = store();
    const t = Date.now();
    const fdc = createFdcService({ store: s, fetch: mockFetch(), apiKey: 'K', now: () => t });
    // Pretend the budget is already used up this hour.
    await s.putCached({
      key: 'ratelimit:usda-fdc:hourly',
      sourceId: 'usda-fdc',
      payload: Array.from({ length: FDC_HOURLY_BUDGET }, () => t - 1000),
      ttlMs: 3_600_000,
    });
    await expect(fdc.getFood(5)).rejects.toMatchObject({ kind: 'rate-limited' });
  });
});
