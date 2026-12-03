// Spots that aren't Body Map areas. They stay near-white on the figure,
// so how they feel is listed under the map instead ("Other spots today").
import type { SpotId } from '../../data';

export const SPOTS: Record<SpotId, string> = {
  head: 'Head',
  elbows: 'Elbows',
  wrists: 'Wrists',
  hands: 'Hands',
  knees: 'Knees',
  ankles: 'Ankles',
  feet: 'Feet',
};
