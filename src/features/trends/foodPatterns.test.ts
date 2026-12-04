import { describe, expect, it } from 'vitest';
import type { FoodTag, MealFeel, Portion } from '../../data';
import { daysBefore, portionPatterns, proteinWeek, tagPatterns, topCulprits, unratedCount } from './foodPatterns';

const today = '2026-12-10';
const meal = (tags: FoodTag[], feel: MealFeel[] | null, extra: { date?: string; portion?: Portion; proteinGrams?: number | null } = {}) => ({
  date: extra.date ?? today,
  tags,
  portion: extra.portion ?? ('regular' as Portion),
  proteinGrams: extra.proteinGrams ?? null,
  feel,
});

describe('food patterns', () => {
  it('counts back days across months', () => {
    expect(daysBefore('2026-12-03', 5)).toBe('2026-11-28');
  });

  it('needs 3 rated meals before calling a pattern', () => {
    const two = [meal(['dairy'], ['bloated']), meal(['dairy'], ['bloated']), meal(['dairy'], null)];
    expect(tagPatterns(two, today)).toEqual([]);
  });

  it('names the feeling when one covers every off meal, labels early reads', () => {
    const meals = [
      meal(['dairy', 'protein'], ['bloated']),
      meal(['dairy'], ['bloated', 'gassy']),
      meal(['dairy'], ['bloated']),
      meal(['dairy'], ['good']),
      meal(['dairy', 'protein'], ['bloated']),
    ];
    const p = tagPatterns(meals, today);
    expect(p[0]).toMatchObject({ text: 'Bloated after 4 of 5 dairy meals', kind: 'off', early: true });
  });

  it('says felt off when the feelings are mixed, and finds what sits well', () => {
    const meals = [
      ...[['bloated'], ['sluggish'], ['heartburn']].map((f) => meal(['fried'], f as MealFeel[])),
      ...Array.from({ length: 6 }, () => meal(['veggies'], ['good'])),
    ];
    const p = tagPatterns(meals, today);
    expect(p.map((x) => x.text)).toEqual(['Felt off after 3 of 3 fried meals', 'Felt good after 6 of 6 veggies meals']);
    expect(p[1].early).toBe(false);
  });

  it('ignores meals older than 30 days and portion patterns work the same way', () => {
    const old = Array.from({ length: 4 }, () => meal(['dairy'], ['bloated'], { date: '2026-10-01' }));
    expect(tagPatterns(old, today)).toEqual([]);
    const big = Array.from({ length: 3 }, () => meal(['protein'], ['sluggish'], { portion: 'big' }));
    expect(portionPatterns(big, today)[0].text).toBe('Sluggish after 3 of 3 big meals');
  });

  it('lists top culprits for the week and protein per day', () => {
    const meals = [
      meal(['fried', 'salty'], null),
      meal(['fried'], ['good'], { date: daysBefore(today, 2), proteinGrams: 30 }),
      meal(['protein'], null, { proteinGrams: 25 }),
      meal(['fried'], null, { date: daysBefore(today, 9) }),
    ];
    expect(topCulprits(meals, today).map((c) => [c.label, c.count])).toEqual([['Fried', 2], ['Salty', 1]]);
    const week = proteinWeek(meals, today);
    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ date: today, meals: 2, proteinMeals: 1, grams: 25 });
    expect(week[4].grams).toBe(30);
    expect(unratedCount(meals, today)).toBe(3);
  });
});
