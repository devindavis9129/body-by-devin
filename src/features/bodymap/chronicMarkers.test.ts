import { describe, expect, it } from 'vitest';
import { markerSpots, onlyOn } from './chronicMarkers';

describe('chronic pain markers', () => {
  it('puts your right hip on the viewer\'s left from the front and right from the back', () => {
    expect(markerSpots('hip-r', 'front')[0].x).toBeLessThan(100);
    expect(markerSpots('hip-r', 'back')[0].x).toBeGreaterThan(100);
  });
  it('shows back spots only from the back, both-side spots twice, own spots nowhere', () => {
    expect(markerSpots('lower-back', 'front')).toEqual([]);
    expect(markerSpots('lower-back', 'back')).toHaveLength(1);
    expect(markerSpots('ankles', 'front')).toHaveLength(2);
    expect(markerSpots('c:tailbone', 'front')).toEqual([]);
    expect(onlyOn('lower-back')).toBe('back');
    expect(onlyOn('knee-l')).toBeNull();
  });
});
