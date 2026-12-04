// Trends: the Food section. Patterns from the Food card on Today.
import { useMemo } from 'react';
import { useMealEntries } from '../../data';
import { parseISODate, todayISO } from '../../lib/dates';
import {
  MIN_MEALS,
  PATTERN_DAYS,
  portionPatterns,
  proteinWeek,
  tagPatterns,
  topCulprits,
  unratedCount,
  type Pattern,
} from './foodPatterns';

function PatternList({ items, empty }: { items: Pattern[]; empty: string }) {
  if (items.length === 0) return <p className="card__hint trends-empty">{empty}</p>;
  return (
    <ul className="trends-patterns">
      {items.map((p) => (
        <li key={p.text} className={`trends-pattern trends-pattern--${p.kind}`}>
          <span>{p.text}</span>
          {p.early && <span className="trends-early">Early read</span>}
        </li>
      ))}
    </ul>
  );
}

const weekday = (date: string) => parseISODate(date).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);

export function FoodTrends() {
  const meals = useMealEntries();
  const today = todayISO();

  const view = useMemo(() => {
    if (!meals) return null;
    const patterns = [...tagPatterns(meals, today), ...portionPatterns(meals, today)];
    const week = proteinWeek(meals, today);
    const useGrams = week.some((d) => d.grams > 0);
    const value = (d: (typeof week)[number]) => (useGrams ? d.grams : d.proteinMeals);
    const max = Math.max(1, ...week.map(value));
    const logged = week.filter((d) => d.meals > 0);
    const avg = logged.length ? Math.round(logged.reduce((s, d) => s + value(d), 0) / logged.length) : 0;
    return {
      rough: patterns.filter((p) => p.kind === 'off'),
      well: patterns.filter((p) => p.kind === 'good'),
      culprits: topCulprits(meals, today),
      week,
      useGrams,
      value,
      max,
      avg,
      loggedDays: logged.length,
      unrated: unratedCount(meals, today),
    };
  }, [meals, today]);

  if (!view) return <section className="card trends-loading" aria-hidden="true" />;

  const notYet = `Not enough yet. A pattern needs ${MIN_MEALS} meals with the same thing in them, rated for how they felt.`;
  const culpritMax = Math.max(1, ...view.culprits.map((c) => c.count));

  return (
    <>
      <section className="card">
        <h2 className="card__title">What's been sitting rough</h2>
        <PatternList items={view.rough} empty={notYet} />
        {view.unrated > 0 && (
          <p className="card__hint trends-note">
            {view.unrated} {view.unrated === 1 ? 'meal is' : 'meals are'} still waiting on "How'd it feel?". Rate{' '}
            {view.unrated === 1 ? 'it' : 'them'} on Today to sharpen these.
          </p>
        )}
      </section>

      <section className="card">
        <h2 className="card__title">What's been sitting well</h2>
        <PatternList items={view.well} empty={notYet} />
      </section>

      <section className="card">
        <h2 className="card__title">Top culprits this week</h2>
        {view.culprits.length === 0 ? (
          <p className="card__hint trends-empty">No culprits logged in the last 7 days.</p>
        ) : (
          <ul className="trends-bars">
            {view.culprits.map((c) => (
              <li key={c.tag} className="trends-bar">
                <span className="trends-bar__label">{c.label}</span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill" style={{ width: `${(c.count / culpritMax) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{c.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="trends-head">
          <h2 className="card__title">Protein, last 7 days</h2>
          {view.loggedDays > 0 && (
            <span className="trends-avg">
              Avg {view.avg} {view.useGrams ? 'g' : view.avg === 1 ? 'meal' : 'meals'}/day
            </span>
          )}
        </div>
        <div className="trends-cols" role="img" aria-label={view.week.map((d) => `${weekday(d.date)} ${view.value(d)}`).join(', ')}>
          {view.week.map((d) => (
            <div key={d.date} className={`trends-col ${d.date === today ? 'is-today' : ''}`}>
              <span className="trends-col__num">{d.meals ? view.value(d) : ''}</span>
              <span className="trends-col__track">
                <span className="trends-col__fill" style={{ height: `${(view.value(d) / view.max) * 100}%` }} />
              </span>
              <span className="trends-col__day">{weekday(d.date)}</span>
            </div>
          ))}
        </div>
        <p className="card__hint trends-note">
          {view.useGrams
            ? 'Grams from meals where you tracked them. Meals without grams count as 0.'
            : 'Meals with protein in them. Add grams on the Food card to see grams here.'}
        </p>
      </section>

      <p className="card__hint trends-fine">
        Patterns, not proof. One meal has a lot in it, so look for what keeps showing up. Based on the last {PATTERN_DAYS}{' '}
        days.
      </p>
    </>
  );
}
