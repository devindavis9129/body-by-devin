// Trends: the Movement section. Minutes by type, areas going stale, and the Runner plan.
import { useMemo } from 'react';
import { useMovementEntries, useMovementPrefs, useRunSessions, useWorkouts } from '../../data';
import { parseISODate, todayISO } from '../../lib/dates';
import { TYPE_LABELS } from '../move/movement';
import { EFFORTS, PLAN_WEEKS, SORE_SPOTS } from '../move/runner';
import { gettingStronger } from '../move/lifts';
import type { RangeDays } from './feelPatterns';
import { STALE_DAYS, WEEKLY_GOAL, minuteBars, runnerView, staleZones, weekMinutes } from './movePatterns';

const TYPES = ['cardio', 'weights', 'stretch'] as const;
const dayLabel = (d: string) => parseISODate(d).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
const dateLabel = (d: string) => parseISODate(d).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });

export function MoveTrends({ range }: { range: RangeDays }) {
  const entries = useMovementEntries();
  const workouts = useWorkouts();
  const sessions = useRunSessions();
  const prefs = useMovementPrefs();
  const today = todayISO();

  const view = useMemo(() => {
    if (!entries || !workouts || !sessions || prefs === undefined) return null;
    const bars = minuteBars(entries, today, range);
    const weekly = range !== 7;
    const max = Math.max(weekly ? WEEKLY_GOAL : 1, ...bars.map((b) => b.total));
    return {
      bars,
      weekly,
      max,
      week: weekMinutes(entries, today),
      stale: staleZones(workouts, entries, today),
      hasLogs: entries.length > 0 || workouts.length > 0,
      runner: runnerView(sessions, prefs?.runner ?? null, today, range),
      stronger: gettingStronger(entries, today),
    };
  }, [entries, workouts, sessions, prefs, today, range]);

  if (!view) return <section className="card trends-loading" aria-hidden="true" />;

  const pct = Math.min(100, (view.week / WEEKLY_GOAL) * 100);

  return (
    <>
      <section className="card">
        <div className="trends-head">
          <h2 className="card__title">Minutes moved</h2>
          <span className="trends-avg">
            {view.week} of {WEEKLY_GOAL} this week
          </span>
        </div>
        <div className="trends-goal" role="img" aria-label={`${view.week} of ${WEEKLY_GOAL} minutes in the last 7 days`}>
          <span className={`trends-goal__fill${view.week >= WEEKLY_GOAL ? ' is-hit' : ''}`} style={{ width: `${pct}%` }} />
        </div>

        <div
          className="trends-cols trends-cols--stacked"
          style={{ gridTemplateColumns: `repeat(${view.bars.length}, minmax(0, 1fr))` }}
          role="img"
          aria-label={view.bars.map((b) => `${view.weekly ? `Week of ${dateLabel(b.start)}` : dayLabel(b.start)}: ${b.total} minutes`).join(', ')}
        >
          {view.bars.map((b) => (
            <div key={b.start} className={`trends-col ${b.end === today ? 'is-today' : ''}`}>
              {!(view.weekly && view.bars.length > 6) && <span className="trends-col__num">{b.total || ''}</span>}
              <span className="trends-col__track">
                {view.weekly && <span className="trends-col__goal" style={{ bottom: `${(WEEKLY_GOAL / view.max) * 100}%` }} />}
                <span className="trends-col__stack" style={{ height: `${(b.total / view.max) * 100}%` }}>
                  {TYPES.map((t) => b.byType[t] > 0 && <span key={t} className={`trends-mv--${t}`} style={{ flex: b.byType[t] }} />)}
                </span>
              </span>
              <span className="trends-col__day">
                {view.weekly ? (view.bars.length > 6 && view.bars.indexOf(b) % 3 !== 0 ? '' : dateLabel(b.start)) : dayLabel(b.start)}
              </span>
            </div>
          ))}
        </div>
        <div className="trends-legend">
          {TYPES.map((t) => (
            <span key={t} className={`trends-legend__item trends-legend--${t}`}>
              {TYPE_LABELS[t]}
            </span>
          ))}
        </div>
        <p className="card__hint trends-note">
          {view.weekly
            ? `Each bar is a full week. The line is the 150-minute weekly guideline.`
            : `The guideline is 150 minutes a week, about 20 a day.`}
        </p>
      </section>

      <section className="card">
        <h2 className="card__title">Areas you've been skipping</h2>
        {!view.hasLogs ? (
          <p className="card__hint trends-empty">Log some movement on Today or the Move tab and this fills in.</p>
        ) : view.stale.length === 0 ? (
          <p className="card__hint trends-empty">Nothing's gone {STALE_DAYS}+ days without being worked or stretched. Nice.</p>
        ) : (
          <ul className="trends-patterns">
            {view.stale.map((z) => (
              <li key={z.zone} className="trends-pattern trends-pattern--off">
                <span>{z.label}</span>
                <span className="trends-early">{z.days == null ? 'Not yet' : `${z.days} days`}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="card__hint trends-note">
          Days since each area was worked or stretched. Flags at {STALE_DAYS}. The body map on Today has stretches for these.
        </p>
      </section>

      {view.runner && (
        <section className="card">
          <div className="trends-head">
            <h2 className="card__title">Runner</h2>
            <span className="trends-avg">
              Week {view.runner.week} of {PLAN_WEEKS}
            </span>
          </div>
          <div className="trends-goal" aria-hidden="true">
            <span className="trends-goal__fill" style={{ width: `${(view.runner.week / PLAN_WEEKS) * 100}%` }} />
          </div>
          {view.runner.runs === 0 ? (
            <p className="card__hint trends-note">No runs in the last {range} days.</p>
          ) : (
            <>
              <p className="trends-runner__line">
                {view.runner.runs} {view.runner.runs === 1 ? 'run' : 'runs'} in {range} days
                {range !== 7 && `, about ${view.runner.perWeek} a week`}.
              </p>
              <div className="trends-feel__counts">
                {EFFORTS.map((e) => (
                  <span key={e.id} className={`is-${e.id === 'easy' ? 'good' : e.id === 'okay' ? 'okay' : 'rough'}`}>
                    {view.runner!.effort[e.id]} {e.label.toLowerCase()}
                  </span>
                ))}
              </div>
              {view.runner.sore.length > 0 && (
                <p className="card__hint trends-note">
                  Sore after runs:{' '}
                  {view.runner.sore
                    .map((s) => `${SORE_SPOTS.find((x) => x.id === s.spot)?.label} ${s.count}x`)
                    .join(', ')}
                </p>
              )}
            </>
          )}
          {view.runner.notes.length > 0 && (
            <ul className="trends-summary__list trends-note">
              {view.runner.notes.map((n) => (
                <li key={n} className="trends-summary__line trends-summary__line--off">
                  {n}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {view.stronger.length > 0 && (
        <section className="card">
          <h2 className="card__title">Getting stronger</h2>
          <ul className="trends-feel">
            {view.stronger.map((r) => (
              <li key={r.moveId} className="trends-feel__row">
                <div className="trends-feel__head">
                  <span className="trends-feel__name">{r.name}</span>
                  <span className="trends-feel__logged">{r.logs} times</span>
                </div>
                <p className={`trends-runner__line ${r.dir === 'up' ? 'is-good' : ''}`}>
                  {r.first} → {r.latest}
                  {r.dir === 'up' ? ' ↑' : ''}
                </p>
              </li>
            ))}
          </ul>
          <p className="card__hint trends-note">Moves you've tracked 3+ times in the last 90 days, first time vs latest.</p>
        </section>
      )}
    </>
  );
}
