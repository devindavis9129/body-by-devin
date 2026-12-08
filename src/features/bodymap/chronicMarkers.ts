// Chronic pain spots on the body map (Dec 8, 2026). Small numbered markers
// showing today's 0 to 10, placed on the mannequin in the 200 x 400 viewBox.
// Front view: your left is on the viewer's right. Back view: the other way.
import type { View } from './types';

type Side = 'l' | 'r' | 'both' | 'mid';
interface Place { x: number; y: number; side: Side; views: View[] }

const PLACES: Record<string, Place> = {
  head: { x: 0, y: 22, side: 'mid', views: ['front', 'back'] },
  jaw: { x: 0, y: 36, side: 'mid', views: ['front'] },
  neck: { x: 0, y: 55, side: 'mid', views: ['front', 'back'] },
  'shoulder-l': { x: 40, y: 80, side: 'l', views: ['front', 'back'] },
  'shoulder-r': { x: 40, y: 80, side: 'r', views: ['front', 'back'] },
  elbows: { x: 45, y: 150, side: 'both', views: ['front', 'back'] },
  'wrists-hands': { x: 45, y: 212, side: 'both', views: ['front', 'back'] },
  'upper-back': { x: 0, y: 86, side: 'mid', views: ['back'] },
  'mid-back': { x: 0, y: 118, side: 'mid', views: ['back'] },
  'lower-back': { x: 0, y: 150, side: 'mid', views: ['back'] },
  'hip-l': { x: 22, y: 172, side: 'l', views: ['front', 'back'] },
  'hip-r': { x: 22, y: 172, side: 'r', views: ['front', 'back'] },
  'knee-l': { x: 14, y: 274, side: 'l', views: ['front', 'back'] },
  'knee-r': { x: 14, y: 274, side: 'r', views: ['front', 'back'] },
  ankles: { x: 12, y: 350, side: 'both', views: ['front', 'back'] },
  feet: { x: 13, y: 368, side: 'both', views: ['front'] },
};

export interface Marker { id: string; x: number; y: number }

/** Where a spot's markers go in this view. Own spots ("c:...") have no place. */
export function markerSpots(spotId: string, view: View): Marker[] {
  const p = PLACES[spotId];
  if (!p || !p.views.includes(view)) return [];
  // Your left side sits on the viewer's right from the front, left from the back.
  const leftSign = view === 'front' ? 1 : -1;
  const at = (sign: number) => ({ id: `${spotId}:${sign}`, x: 100 + sign * p.x, y: p.y });
  if (p.side === 'mid') return [at(0)];
  if (p.side === 'both') return [at(-1), at(1)];
  return [at(p.side === 'l' ? leftSign : -leftSign)];
}

/** Spots that only show from the other side, for a "flip to see" hint. */
export const onlyOn = (spotId: string): View | null => {
  const p = PLACES[spotId];
  return p && p.views.length === 1 ? p.views[0] : null;
};
