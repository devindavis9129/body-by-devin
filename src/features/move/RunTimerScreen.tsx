// Runner timer: big countdown, what's next, then a quick "how did it feel?"
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { clearActiveRun, loadActiveRun, saveActiveRun } from './activeRun';
import type { RunEffort, RunSoreSpot } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { EFFORTS, SORE_SPOTS, clampWeek, phaseLabel, sessionPhases, totalSeconds, type RunMode } from './runner';
import { useRunTimer } from './useRunTimer';
import { saveRun } from './data';
import { pushStatus } from '../reminders';
import './move.css';

const mmss = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function RunTimerScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const week = clampWeek(Number(params.get('week')) || 1);
  const session = Math.min(3, Math.max(1, Number(params.get('session')) || 1));
  const mode: RunMode = params.get('mode') === 'elliptical' ? 'elliptical' : 'run';
  const extra = params.get('extra') === '1';
  const phases = useMemo(() => sessionPhases(week, session), [week, session]);
  const { pathname, search } = useLocation();
  const url = pathname + search;
  // A run the phone closed in the background comes back where it was (Dec 10).
  const [restore] = useState(() => {
    const run = loadActiveRun();
    return run && run.url === url ? run : null;
  });
  const [voice, setVoice] = useState(restore?.voice ?? true);
  const t = useRunTimer(phases, mode, voice, restore);

  // Keep the run on the phone while it's going, so it survives the app being closed.
  useEffect(() => {
    if (t.status === 'ready') return;
    saveActiveRun({ url, status: t.status, clock: t.clock, voice });
  }, [url, t.status, t.clock, voice]);
  // Leaving the screen inside the app (back, End and save) ends it for good.
  // A phone closing the app doesn't run this, so the saved run stays.
  useEffect(() => () => clearActiveRun(), []);
  const [effort, setEffort] = useState<RunEffort | null>(null);
  const [sore, setSore] = useState<RunSoreSpot[]>([]);
  const [error, setError] = useState<string | null>(null);

  const current = phases[t.index];
  const nextPhase = phases[t.index + 1];
  const finishedAll = t.elapsed >= t.total - 1;

  const save = async () => {
    if (!effort) return setError('Pick how it felt first.');
    try {
      await saveRun({
        date: todayISO(),
        week,
        session: extra ? null : session,
        mode,
        plannedMinutes: Math.round(totalSeconds(phases) / 60),
        minutes: Math.round(t.elapsed / 60),
        completed: finishedAll,
        effort,
        sore,
      });
      clearActiveRun();
      navigate('/move/run', { replace: true });
    } catch {
      setError("Couldn't save that. Try again.");
    }
  };

  const title = `Week ${week}, ${extra ? 'extra run' : `run ${session}`}`;

  if (t.status === 'done') {
    return (
      <>
        <PageHeader title={finishedAll ? 'Done!' : 'Ended early'} subtitle={title} />
        <div className="stack">
          <section className="card">
            <p className="run-next">
              <strong>{Math.round(t.elapsed / 60)} min</strong> {mode === 'elliptical' ? 'on the elliptical' : 'of walking and running'}.
              {finishedAll ? ' Every interval done.' : ' That still counts.'}
            </p>
            <div className="field">
              <span className="field__label">How did it feel?</span>
              <div className="segmented" role="radiogroup" aria-label="How it felt">
                {EFFORTS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    role="radio"
                    aria-checked={effort === e.id}
                    className={`segmented__opt ${effort === e.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setEffort(e.id);
                      setError(null);
                    }}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="field__label">Anything sore? (optional)</span>
              <div className="movement__picks">
                {SORE_SPOTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={sore.includes(s.id)}
                    className={`pick ${sore.includes(s.id) ? 'is-on' : ''}`}
                    onClick={() => setSore(sore.includes(s.id) ? sore.filter((x) => x !== s.id) : [...sore, s.id])}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p className="notice notice--error" role="alert">
                {error}
              </p>
            )}
            <button type="button" className="btn btn--primary btn--block" onClick={save}>
              Save run
            </button>
            <p className="card__hint">Saving also adds it to Today as cardio.</p>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={title} subtitle={mode === 'elliptical' ? 'Elliptical' : 'Walk and run'} back backTo="/move/run" />
      <div className="stack">
        <section className={`card run-timer run-timer--${current.kind}`} aria-live="polite">
          <p className="run-timer__label">{t.status === 'ready' ? 'Ready?' : phaseLabel(current.kind, mode)}</p>
          <p className="run-timer__clock">{mmss(t.status === 'ready' ? current.seconds : t.left)}</p>
          <p className="run-timer__next">
            {t.status === 'ready'
              ? `${Math.round(t.total / 60)} min total. Starts with a warm-up walk.`
              : nextPhase
                ? `Next: ${phaseLabel(nextPhase.kind, mode)} ${mmss(nextPhase.seconds)}`
                : 'Last stretch!'}
          </p>
          <div className="run-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((t.elapsed / t.total) * 100)}>
            <span style={{ width: `${(t.elapsed / t.total) * 100}%` }} />
          </div>
          <p className="run-timer__total">
            {mmss(t.elapsed)} of {mmss(t.total)}
          </p>
        </section>

        {t.status === 'ready' && (
          <button type="button" className="btn btn--primary btn--block run-big" onClick={t.start}>
            Start
          </button>
        )}
        {t.status === 'running' && (
          <button type="button" className="btn btn--primary btn--block run-big" onClick={t.pause}>
            Pause
          </button>
        )}
        {t.status === 'paused' && (
          <button type="button" className="btn btn--primary btn--block run-big" onClick={t.resume}>
            Resume
          </button>
        )}
        {t.status !== 'ready' && (
          <div className="move-actions">
            <button type="button" className="btn" onClick={t.skip}>
              Skip to next
            </button>
            <button type="button" className="btn" onClick={t.finish}>
              End run
            </button>
          </div>
        )}
        <label className="move-keep">
          <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} />
          Say "Run" and "Walk" out loud too
        </label>
        <p className="card__hint">
          {pushStatus() === 'on'
            ? 'A beep and a buzz mark each switch. Lock your phone if you want; Phone buzzes will still tell you when to switch (sometimes a few seconds late). Stop if something hurts.'
            : 'A beep and a buzz mark each switch. Keep the app open; the screen stays on while it runs. Want cues with the phone locked? Turn on Phone buzzes in Reminders. Stop if something hurts.'}
        </p>
      </div>
    </>
  );
}
