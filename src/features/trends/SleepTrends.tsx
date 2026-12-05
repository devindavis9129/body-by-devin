// Trends: the Sleep section (Sleep goal, Dec 5, 2026). Hours vs target, wake-time steadiness,
// and what came up on rough nights. Patterns across days live in Worth noticing.
import { useMemo } from 'react';
import { useDailyLogs, useMealEntries, useSettings } from '../../data';
import { todayISO } from '../../lib/dates';
import { FACTOR_LABELS, formatHours, sleepView, steadyLine } from '../sleep/sleep';
import type { RangeDays } from './feelPatterns';

export function SleepTrends({ range }: { range: RangeDays }) {
  const logs = useDailyLogs();
  const meals = useMealEntries();
  const settings = useSettings();
  const today = todayISO();
  const target = settings?.sleepTargetHours ?? 7;

  const view = useMemo(() => (logs && meals ? sleepView(logs, meals, today, range, target) : null), [logs, meals, today, range, target]);
  if (!view) return <section className="card trends-loading" aria-hidden="true" />;
  if (view.nights === 0) {
    return (
      <section className="card">
        <p className="card__hint trends-empty">Log bedtime and wake time on Today. Your nights show up here.</p>
      </section>
    );
  }

  const steady = steadyLine(view.wakeSpreadMin);
  const pct = view.withHours ? (view.hitTarget / view.withHours) * 100 : 0;
  const factorMax = Math.max(1, ...view.factors.map((f) => f.all));

  return (
    <>
      <section className="card">
        <div className="trends-head">
          <h2 className="card__title">Hours</h2>
          <span className="trends-avg">
            {view.nights} {view.nights === 1 ? 'night' : 'nights'}
          </span>
        </div>
        {view.avgHours !== null ? (
          <>
            <p className="trends-runner__line">
              About {formatHours(view.avgHours)} a night · aiming for {target}+
            </p>
            <div className="trends-stack" role="img" aria-label={`${view.hitTarget} of ${view.withHours} nights hit ${target} hours`}>
              {view.hitTarget > 0 && <span className="trends-stack__good" style={{ flex: view.hitTarget }} />}
              {view.withHours - view.hitTarget > 0 && <span className="trends-stack__rough" style={{ flex: view.withHours - view.hitTarget }} />}
            </div>
            <p className="card__hint trends-note">
              Hit {target} h on {view.hitTarget} of {view.withHours} nights ({Math.round(pct)}%).
            </p>
          </>
        ) : (
          <p className="card__hint trends-empty">Add bedtime and wake time to see hours.</p>
        )}
        {steady && <p className="card__hint trends-note">{steady}</p>}
        {!steady && view.nights < 4 && <p className="card__hint trends-note">Wake-time steadiness shows after 4 nights with a wake time.</p>}
      </section>

      {view.factors.length > 0 && (
        <section className="card">
          <h2 className="card__title">What got in the way</h2>
          <ul className="trends-bars trends-note">
            {view.factors.map((f) => (
              <li key={f.factor} className="trends-bar trends-bar--wide">
                <span className="trends-bar__label">
                  {FACTOR_LABELS[f.factor]}
                  {f.rough > 0 && <span className="card__hint"> · {f.rough} rough</span>}
                </span>
                <span className="trends-bar__track">
                  <span className="trends-bar__fill trends-bar__fill--rough" style={{ width: `${(f.all / factorMax) * 100}%` }} />
                </span>
                <span className="trends-bar__num">{f.all}</span>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Nights each one came up (and how many of those you rated rough). Bigger patterns show in Worth noticing.</p>
        </section>
      )}
    </>
  );
}
