// Move tab home: day level, "For you today", Build a workout, My workouts, and routines.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMovementPrefs, useRunSessions, useSavedWorkouts, type DayLevel } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { ZONES } from '../bodymap';
import { buildWorkout, seedFor } from './builder';
import { LEVEL_HINTS, LEVEL_LABELS, ROUTINES, getMove, type Routine } from './library';
import { saveDayLevel } from './data';
import { PLAN_WEEKS, RUNS_PER_WEEK, weekStatus } from './runner';
import { suggest } from './suggest';
import { useMoveContext } from './useMoveContext';
import { LevelPicker } from './LevelPicker';
import './move.css';

const zonesLine = (r: Routine) => r.zones.slice(0, 3).map((z) => ZONES[z]).join(' · ');

export function MoveHome() {
  const today = todayISO();
  const ctx = useMoveContext(today);
  const prefs = useMovementPrefs();
  const saved = useSavedWorkouts();
  const runs = useRunSessions();
  const [shuffle, setShuffle] = useState(0);
  const s = useMemo(() => (ctx ? suggest(ctx) : null), [ctx]);

  if (!s || prefs === undefined) return <PageHeader title="Move" />;

  const picked = prefs?.dayLevel?.date === today ? prefs.dayLevel.level : null;
  const level: DayLevel = picked ?? s.level;
  const fresh = buildWorkout({
    goals: s.goals,
    minutes: 20,
    level,
    equipment: prefs?.equipment ?? [],
    avoid: s.avoid,
    seed: seedFor(today, shuffle),
  });
  const runner = prefs?.runner ?? null;
  const runStatus = runner && runs ? weekStatus(runs, runner) : null;
  const preview = fresh.steps
    .slice(0, 4)
    .map((st) => getMove(st.moveId)?.name)
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <PageHeader title="Move" subtitle="Ideas, routines, and your workouts" />
      <div className="stack">
        <section className="card">
          <h2 className="card__title">What kind of day?</h2>
          <LevelPicker value={level} onChange={(l) => saveDayLevel(today, l)} label="Kind of day" />
          <p className="card__hint move-hint">
            {LEVEL_HINTS[level]}
            {picked === null ? ' · suggested for today' : picked !== s.level ? ` · suggested: ${LEVEL_LABELS[s.level]}` : ''}
          </p>
        </section>

        <section className="card">
          <h2 className="card__title">For you today</h2>
          <ul className="move-reasons" aria-label="Why this one">
            {s.reasons.map((r) => (
              <li key={r} className="chip">
                {r}
              </li>
            ))}
          </ul>
          <Link to="/move/build?today=1" state={{ shuffle }} className="move-row move-row--featured">
            <span>
              <span className="move-row__name">{fresh.name}</span>
              <span className="move-row__sub">
                {LEVEL_LABELS[level]} · about {fresh.minutes} min · {preview}
                {fresh.steps.length > 4 ? '...' : ''}
              </span>
            </span>
            <ChevronRightIcon />
          </Link>
          <div className="move-actions">
            <button type="button" className="btn" onClick={() => setShuffle((n) => n + 1)}>
              Shuffle
            </button>
            <Link to="/move/build?today=1" state={{ shuffle }} className="btn">
              Open and edit
            </Link>
          </div>
        </section>

        <Link to="/move/build" className="btn btn--primary btn--block">
          Build a workout
        </Link>

        <section className="card">
          <h2 className="card__title">Runner</h2>
          <Link to="/move/run" className="move-row">
            <span>
              <span className="move-row__name">Walk to 30 minutes of running</span>
              <span className="move-row__sub">
                {!runner
                  ? '9 weeks, 3 runs a week. Elliptical works too.'
                  : runStatus?.next
                    ? `Week ${runner.week} of ${PLAN_WEEKS} · next: run ${runStatus.next} of ${RUNS_PER_WEEK}`
                    : `Week ${runner.week} done · pick what's next`}
              </span>
            </span>
            <ChevronRightIcon />
          </Link>
        </section>

        {saved && saved.length > 0 && (
          <section className="card">
            <h2 className="card__title">My workouts</h2>
            <ul className="move-list">
              {saved.map((w) => (
                <li key={w.id}>
                  <Link to={`/move/w/${w.id}`} className="move-row">
                    <span>
                      <span className="move-row__name">{w.name}</span>
                      <span className="move-row__sub">
                        {LEVEL_LABELS[w.level]} · about {w.minutes} min · {w.steps.length} moves
                      </span>
                    </span>
                    <ChevronRightIcon />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card">
          <h2 className="card__title">Routines</h2>
          <ul className="move-list">
            {ROUTINES.map((r) => (
              <li key={r.id}>
                <Link to={`/move/${r.id}?level=${level}`} className="move-row">
                  <span>
                    <span className="move-row__name">{r.name}</span>
                    <span className="move-row__sub">
                      {r.blurb} · {zonesLine(r)}
                    </span>
                  </span>
                  <ChevronRightIcon />
                </Link>
              </li>
            ))}
          </ul>
          <p className="card__hint move-hint">Open one to check off moves, swap any you want, or edit a copy to save as your own.</p>
        </section>
      </div>
    </>
  );
}
