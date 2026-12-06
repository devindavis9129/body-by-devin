// Trends: Worth noticing. What tends to go with feeling better or worse.
import { useState } from 'react';
import { INSIGHT_DAYS, MIN_EACH } from './insights';
import { useInsights } from './useInsights';
import { useDailyLogs } from '../../data';
import { todayISO } from '../../lib/dates';
import { daysBefore } from './foodPatterns';

const TOP = 5;

export function InsightTrends() {
  const insights = useInsights();
  const [all, setAll] = useState(false);
  const logs = useDailyLogs();
  const start = daysBefore(todayISO(), INSIGHT_DAYS);
  const sickDays = (logs ?? []).filter((l) => l.sick && l.date > start).length;

  if (!insights) return <section className="card trends-loading" aria-hidden="true" />;

  const shown = all ? insights : insights.slice(0, TOP);

  return (
    <section className="card">
      <h2 className="card__title">What goes with how you feel</h2>
      {insights.length === 0 ? (
        <p className="card__hint trends-empty">
          Nothing clear yet. This needs at least {MIN_EACH} days with something and {MIN_EACH} without it, with How I feel
          logged. Keep checking in and it'll start connecting the dots.
        </p>
      ) : (
        <ul className="trends-patterns">
          {shown.map((i) => (
            <li key={i.key} className={`trends-pattern trends-pattern--${i.kind}`}>
              <span>{i.text}</span>
            </li>
          ))}
        </ul>
      )}
      {insights.length > TOP && (
        <button type="button" className="trends-more" onClick={() => setAll(!all)}>
          {all ? 'Show top 5' : `Show all ${insights.length}`}
        </button>
      )}
      <p className="card__hint trends-note">
        Worth noticing, not proof. A day has a lot going on. Looks back {INSIGHT_DAYS} days no matter which range is picked.
        {sickDays > 0 && ` ${sickDays} sick ${sickDays === 1 ? 'day is' : 'days are'} left out.`}
      </p>
    </section>
  );
}
