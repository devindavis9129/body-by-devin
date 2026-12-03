import { afterEach, describe, expect, it } from 'vitest';
import { freshStore, httpError, mockFetch } from '../test/helpers';
import { createWgerService, parseExercise } from './wger';

const stores: ReturnType<typeof freshStore>[] = [];
const store = () => {
  const s = freshStore();
  stores.push(s);
  return s;
};
afterEach(async () => Promise.all(stores.splice(0).map((s) => s.destroy())));

// Shape of wger's /exerciseinfo/ (names and people are made up for the test).
const EXERCISE = {
  id: 42,
  category: { id: 9, name: 'Legs' },
  muscles: [{ id: 8, name: 'Gluteus maximus', name_en: 'Glutes' }],
  muscles_secondary: [{ id: 11, name: 'Biceps femoris', name_en: 'Hamstrings' }],
  equipment: [{ id: 4, name: 'Gym mat' }],
  license: {
    id: 2,
    full_name: 'Creative Commons Attribution Share Alike 4',
    short_name: 'CC-BY-SA 4',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.en',
  },
  license_author: 'Exercise Author',
  images: [
    {
      image: 'https://wger.de/media/exercise-images/42/bridge.png',
      is_main: true,
      license_title: 'CC-BY-SA 3',
      license_object_url: 'https://creativecommons.org/licenses/by-sa/3.0/',
      license_author: 'Photo Person',
    },
    { image: 'javascript:alert(1)', is_main: false },
  ],
  translations: [
    { name: 'Brücke', language: 1, description: '<p>Deutsch</p>' },
    {
      name: 'Glute Bridge',
      language: 2,
      description: '<p>Lie on your back.</p><p>Lift your hips &amp; squeeze.</p><script>x</script>',
      license_author: 'Text Author',
    },
  ],
};

describe('wger service', () => {
  it('keeps English name, author, license, and builds the attribution', () => {
    const ex = parseExercise(EXERCISE)!;
    expect(ex).toMatchObject({
      id: 42,
      name: 'Glute Bridge',
      category: 'Legs',
      muscles: ['Glutes'],
      musclesSecondary: ['Hamstrings'],
      equipment: ['Gym mat'],
      author: 'Text Author',
      license: { shortName: 'CC-BY-SA 4' },
      sourceIds: ['wger'],
      sourceUrl: 'https://wger.de/en/exercise/42/view-base',
    });
    expect(ex.attribution).toBe('"Glute Bridge" by Text Author, CC-BY-SA 4, via wger.de');
  });

  it('strips HTML from descriptions so it is never rendered as code', () => {
    const ex = parseExercise(EXERCISE)!;
    expect(ex.description).not.toMatch(/<|>/);
    expect(ex.description).toContain('Lift your hips & squeeze.');
  });

  it('keeps each image credit and drops unsafe image links', () => {
    const ex = parseExercise(EXERCISE)!;
    expect(ex.images).toHaveLength(1);
    expect(ex.images[0]).toMatchObject({
      author: 'Photo Person',
      license: { shortName: 'CC-BY-SA 3' },
      credit: 'Photo: Photo Person, CC-BY-SA 3',
    });
  });

  it('reads older wger replies that use "exercises" instead of "translations"', () => {
    const { translations, ...rest } = EXERCISE;
    const ex = parseExercise({ ...rest, exercises: translations })!;
    expect(ex.name).toBe('Glute Bridge');
  });

  it('gets one exercise and caches it with a userId', async () => {
    const s = store();
    const fetch = mockFetch(EXERCISE);
    const wger = createWgerService({ store: s, fetch });
    await wger.getExercise(42);
    const again = await wger.getExercise(42);
    expect(fetch.count()).toBe(1);
    expect(again.name).toBe('Glute Bridge');
    expect((await s.getCached('wger:exercise:42'))?.userId).toBe('local-user');
    expect(fetch.urls()[0]).toBe('https://wger.de/api/v2/exerciseinfo/42/');
  });

  it('lists exercises with filters', async () => {
    const fetch = mockFetch({ count: 1, results: [EXERCISE, { id: 7 }] });
    const wger = createWgerService({ store: store(), fetch });
    const { total, exercises } = await wger.listExercises({ category: 9, limit: 10 });
    expect(total).toBe(1);
    expect(exercises.map((e) => e.name)).toEqual(['Glute Bridge']);
    const url = new URL(fetch.urls()[0]);
    expect(url.searchParams.get('category')).toBe('9');
    expect(url.searchParams.get('language')).toBe('2');
  });

  it('searches by name, with full credits on each result', async () => {
    const fetch = mockFetch({ count: 1, results: [EXERCISE] });
    const wger = createWgerService({ store: store(), fetch });
    const hits = await wger.searchExercises('  Bridge ');
    expect(hits).toEqual([
      expect.objectContaining({ id: 42, name: 'Glute Bridge', sourceIds: ['wger'], attribution: expect.stringContaining('Text Author') }),
    ]);
    const url = new URL(fetch.urls()[0]);
    expect(url.pathname).toBe('/api/v2/exerciseinfo/');
    expect(url.searchParams.get('name__search')).toBe('bridge');
  });

  it('turns server trouble into a plain message', async () => {
    const wger = createWgerService({ store: store(), fetch: mockFetch(httpError(500)) });
    await expect(wger.getExercise(1)).rejects.toMatchObject({ kind: 'bad-response' });
  });
});
