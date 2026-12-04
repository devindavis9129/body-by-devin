import { describe, expect, it } from 'vitest';
import { ACCEPTS, SENSATIONS, TIPPS, URGE_TYPES, URGE_HURT, RA_WHAT, RA_HURT, offerDistraction, rateColor, wavePath } from './ride';

describe('ride it out data', () => {
  it('has the seven ACCEPTS letters in order', () => {
    expect(ACCEPTS.map((a) => a.letter).join('')).toBe('ACCEPTS');
  });

  it('keeps sensations strong but never painful (no ice in hand, rubber bands, or sour candy)', () => {
    const all = SENSATIONS.join(' ').toLowerCase();
    for (const bad of ['ice', 'rubber', 'snap', 'sour', 'pain']) expect(all).not.toContain(bad);
  });

  it('offers one TIPP skill at a time from four', () => {
    expect(TIPPS.map((t) => t.id)).toEqual(['temp', 'ex', 'pace', 'pmr']);
  });

  it('keeps the safety picks that open help boxes', () => {
    expect(URGE_TYPES).toContain(URGE_HURT);
    expect(RA_WHAT).toContain(RA_HURT);
  });
});

describe('urge wave', () => {
  it('offers a distraction at 8+, or when it has not dropped after a few check-ins', () => {
    expect(offerDistraction([])).toBe(false);
    expect(offerDistraction([{ t: 0, v: 8 }])).toBe(true);
    expect(offerDistraction([{ t: 0, v: 6 }, { t: 60, v: 5 }])).toBe(false);
    expect(offerDistraction([{ t: 0, v: 6 }, { t: 60, v: 7 }, { t: 120, v: 6 }])).toBe(true);
    expect(offerDistraction([{ t: 0, v: 6 }, { t: 60, v: 5 }, { t: 120, v: 3 }])).toBe(false);
  });

  it('draws higher ratings higher on the chart and keeps a 0 to 10 color scale', () => {
    const { y, line, area } = wavePath([{ t: 0, v: 3 }, { t: 30, v: 9 }]);
    expect(y(9)).toBeLessThan(y(3));
    expect(line.startsWith('M')).toBe(true);
    expect(area.endsWith('Z')).toBe(true);
    expect(rateColor(0)).not.toBe(rateColor(10));
  });
});
