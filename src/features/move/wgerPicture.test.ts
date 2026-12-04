import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { data } from '../../data';
import type { WgerExercise } from '../../services/wger';
import { getMove, wgerTerm } from './library';
import { chooseMatch, mainImage } from './wgerPicture';

const ex = (id: number, images: { url: string; isMain?: boolean }[]): WgerExercise =>
  ({
    id, name: `Ex ${id}`, description: '', category: '', muscles: [], musclesSecondary: [], equipment: [], author: '',
    license: null, sourceIds: ['wger'], images: images.map((i) => ({ url: i.url, isMain: !!i.isMain, author: '', license: null, credit: 'Photo' })),
  }) as WgerExercise;

describe('wger pictures', () => {
  const results = [ex(1, []), ex(2, [{ url: 'https://a/2.png' }, { url: 'https://a/2m.png', isMain: true }]), ex(3, [{ url: 'https://a/3.png' }])];

  it('shows the first match that has a picture, using its main image', () => {
    const m = chooseMatch(results, undefined)!;
    expect(m.id).toBe(2);
    expect(mainImage(m).url).toBe('https://a/2m.png');
  });

  it('respects a picked match, and "No picture"', () => {
    expect(chooseMatch(results, 3)?.id).toBe(3);
    expect(chooseMatch(results, 0)).toBeNull();
    expect(chooseMatch(results, 99)).toBeNull();
  });

  it('searches by a better term when the name would not find it', () => {
    expect(wgerTerm(getMove('rdl')!)).toBe('romanian deadlift');
    expect(wgerTerm(getMove('cossack-squat')!)).toBe('cossack squat');
    expect(wgerTerm(getMove('figure-4')!)).toBe('Figure-4 stretch');
  });

  it('remembers picks per move', async () => {
    await data.saveMovementPrefs({ wgerPicks: { rdl: 123, 'figure-4': 0 } });
    expect((await data.getMovementPrefs())?.wgerPicks).toEqual({ rdl: 123, 'figure-4': 0 });
  });
});
