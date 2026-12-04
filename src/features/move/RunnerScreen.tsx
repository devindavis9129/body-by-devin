// Runner: the walk-to-run plan. Shows this week, the next run, heads-ups
// if you're running a lot, and recent runs.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { data, useMovementPrefs, useRunSessions } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import {
  EFFORTS,
  PLAN_WEEKS,
  RUNNER_CITATION,
  RUNS_PER_WEEK,
  SORE_SPOTS,
  describeSession,
  extraRunFor,
  loadCheck,
  runSeconds,
  sessionPhases,
  totalSeconds,
  weekStatus,
  type RunMode,
} from './runner';
import { setRunnerWeek } from './data';
import './move.css';

/** True when knees were flagged on today's body check-in. */
function useKneesSore(today: string): boolean {
  const [sore, setSore] = useState(false);
  useEffect(() => {
    let active = true;
    data
      .getSpotCheckIns(today)
      .then((list) => {
        if (active) setSore(list.some((s) => s.spot === 'knees' && !s.fine && Object.keys(s.feel).length > 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [today]);
  return sore;
}

export function RunnerScreen() {
  const today = todayISO();
  const prefs = useMovementPrefs();
  const sessions = useRunSessions();
  const kneesSore = useKneesSore(today);
  const navigate = useNavigate();
  const [modePick, setModePick] = useState<RunMode | null>(null);
  const [showPlan, setShowPlan] = useState(false);

  if (prefs === undefined || sessions === undefined) return <PageHeader title="Runner" back backTo="/move" />;
  const runner = prefs?.runner ?? null;

  if (!runner) {
    return (
      <>
        <PageHeader title="Runner" subtitle="Walk to 30 minutes of running" back backTo="/move" />
        <div className="stack">
          <section className="card">
            <h2 className="card__title">How it works</h2>
            <ul className="move-bullets">
              <li>9 weeks, 3 runs a week, with a rest day between runs.</li>
              <li>Every run starts and ends with a 5-minute walk. In between, you switch between running and walking.</li>
              <li>The runs get longer each week, until you run 30 minutes without stopping.</li>
              <li>Knees not having it? Do any session on the elliptical instead.</li>
              <li>Go at a pace where you could still talk. Stop if something hurts.</li>
            </ul>
            <p className="card__hint">If you're worried about your health, check with your doctor before you start.</p>
            <button type="button" className="btn btn--primary btn--block" onClick={() => setRunnerWeek(1, today)}>
              Start week 1
            </button>
            <SourceBadge {...RUNNER_CITATION} />
          </section>
        </div>
      </>
    );
  }

  const status = weekStatus(sessions, runner);
  const check = loadCheck(sessions, today, kneesSore);
  const mode: RunMode = modePick ?? (check.suggestElliptical ? 'elliptical' : 'run');
  const go = (week: number, session: number, extra = false) =>
    navigate(`/move/run/go?week=${week}&session=${session}&mode=${mode}${extra ? '&extra=1' : ''}`);
  const extra = extraRunFor(status);
  const next = status.next;
  const phases = next ? sessionPhases(runner.week, next) : null;

  return (
    <>
      <PageHeader title="Runner" subtitle={`Week ${runner.week} of ${PLAN_WEEKS}`} back backTo="/move" />
      <div className="stack">
        {check.notes.length > 0 && (
          <section className="notice notice--heads" role="status" aria-label="Heads up">
            <ul className="move-bullets">
              {check.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="card">
          <h2 className="card__title">This week</h2>
          <div className="run-dots" aria-label={`${status.done.length} of ${RUNS_PER_WEEK} runs done`}>
            {[1, 2, 3].map((n) => (
              <span key={n} className={`run-dot ${status.done.includes(n) ? 'is-done' : ''}`}>
                {status.done.includes(n) ? '✓' : n}
              </span>
            ))}
          </div>

          {next && phases ? (
            <>
              <p className="run-next">
                <strong>
                  Run {next} of {RUNS_PER_WEEK}
                </strong>{' '}
                · about {Math.round(totalSeconds(phases) / 60)} min
              </p>
              <p className="card__hint">
                5 min warm-up walk, then {describeSession(runner.week, next, mode).toLowerCase()}, then a 5 min cool-down walk.{' '}
                {Math.round(runSeconds(phases) / 60)} min of {mode === 'elliptical' ? 'pushing' : 'running'} in all.
              </p>
              <div className="segmented" role="radiogroup" aria-label="Run or elliptical">
                {(['run', 'elliptical'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    className={`segmented__opt ${mode === m ? 'is-active' : ''}`}
                    onClick={() => setModePick(m)}
                  >
                    {m === 'run' ? 'Run' : 'Elliptical today'}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn--primary btn--block" onClick={() => go(runner.week, next)}>
                Start run {next}
              </button>
            </>
          ) : (
            <>
              <p className="run-next">
                <strong>Week {runner.week} done.</strong>{' '}
                {status.advice === 'repeat'
                  ? `It felt hard ${status.hardCount} times, so repeating this week is a good call.`
                  : runner.week === PLAN_WEEKS
                    ? 'You ran 30 minutes. That\'s the whole plan!'
                    : 'Nice work. Ready for the next week?'}
              </p>
              <div className="move-actions">
                {runner.week < PLAN_WEEKS && (
                  <button
                    type="button"
                    className={`btn ${status.advice === 'move-on' ? 'btn--primary' : ''}`}
                    onClick={() => setRunnerWeek(runner.week + 1, today)}
                  >
                    Move to week {runner.week + 1}
                  </button>
                )}
                <button
                  type="button"
                  className={`btn ${status.advice === 'repeat' ? 'btn--primary' : ''}`}
                  onClick={() => setRunnerWeek(runner.week, today)}
                >
                  Repeat week {runner.week}
                </button>
              </div>
            </>
          )}

          <button type="button" className="link-btn" onClick={() => go(extra.week, extra.session, true)}>
            Extra run (optional): repeat week {extra.week}, run {extra.session}
          </button>
        </section>

        <section className="card">
          <button type="button" className="move-row move-row--button" aria-expanded={showPlan} onClick={() => setShowPlan(!showPlan)}>
            <span className="move-row__name">The plan</span>
            <span className="move-row__sub">{showPlan ? 'Hide' : 'See all 9 weeks'}</span>
          </button>
          {showPlan && (
            <ol className="run-plan">
              {Array.from({ length: PLAN_WEEKS }, (_, i) => i + 1).map((w) => (
                <li key={w} className={w === runner.week ? 'is-current' : ''}>
                  <span className="move-row__name">Week {w}</span>
                  <span className="move-row__sub">
                    {[1, 2, 3]
                      .map((s) => describeSession(w, s))
                      .filter((d, i, all) => all.indexOf(d) === i)
                      .join(' · then ')}
                  </span>
                  {w !== runner.week && (
                    <button type="button" className="link-btn" onClick={() => setRunnerWeek(w, today)}>
                      Switch to week {w}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
          <SourceBadge {...RUNNER_CITATION} />
        </section>

        {sessions.length > 0 && (
          <section className="card">
            <h2 className="card__title">Recent runs</h2>
            <ul className="move-list">
              {sessions.slice(0, 8).map((s) => (
                <li key={s.id} className="run-log">
                  <span className="move-row__name">
                    {s.date.slice(5).replace('-', '/')} · {s.mode === 'elliptical' ? 'Elliptical' : 'Run'} · {s.minutes} min
                  </span>
                  <span className="move-row__sub">
                    {s.session ? `Week ${s.week}, run ${s.session}` : `Extra (week ${s.week})`} ·{' '}
                    {EFFORTS.find((e) => e.id === s.effort)?.label}
                    {!s.completed ? ' · ended early' : ''}
                    {s.sore.length ? ` · sore: ${s.sore.map((x) => SORE_SPOTS.find((o) => o.id === x)?.label).join(', ')}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Link to="/move" className="link-btn">
          Back to Move
        </Link>
      </div>
    </>
  );
}
