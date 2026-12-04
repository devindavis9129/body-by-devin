// Trends tab. Food patterns are the first section; mood, sleep, stiffness, and
// energy come from the Trends chat later.
import { useMealEntries } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { FoodTrends } from './FoodTrends';
import './trends.css';

export function TrendsScreen() {
  const goals = useGoals();
  const meals = useMealEntries();
  const foodOn = isGoalOn(goals ?? null, PLANNED_GOAL_IDS.eatBetter) || (meals?.length ?? 0) > 0;

  return (
    <>
      <PageHeader title="Trends" subtitle="What your logs are showing" />
      <div className="stack">
        <h2 className="trends-section">Food</h2>
        {foodOn ? (
          <FoodTrends />
        ) : (
          <section className="card">
            <p className="card__hint trends-empty">
              Turn on Eat better in Settings, Your goals, then log meals on Today. Patterns show up here.
            </p>
          </section>
        )}
        <section className="card">
          <h2 className="card__title">More coming</h2>
          <p className="card__hint trends-empty">Mood, sleep, stiffness, and energy trends are next.</p>
        </section>
      </div>
    </>
  );
}
