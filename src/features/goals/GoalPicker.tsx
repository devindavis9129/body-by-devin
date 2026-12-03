import { useState } from 'react';
import { listGoals } from './registry';
import { MIN_GOALS, type GoalDefinition } from './types';
import './GoalPicker.css';

interface Props {
  userId: string;
  /** Goals already picked (empty on first launch). */
  initial: string[];
  /** "setup" shows step dots and Next; "settings" shows Save. */
  mode: 'setup' | 'settings';
  /** Setup step label, e.g. { step: 1, of: 3 }. */
  progress?: { step: number; of: number };
  onDone: (goals: string[]) => void;
}

export function GoalPicker({ userId, initial, mode, progress, onDone }: Props) {
  const goals = listGoals();
  const [picked, setPicked] = useState<string[]>(
    initial.filter((id) => goals.some((g) => g.id === id)),
  );
  const [adjusting, setAdjusting] = useState<GoalDefinition | null>(null);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const ready = picked.length >= MIN_GOALS;

  if (adjusting?.SettingsScreen) {
    const Screen = adjusting.SettingsScreen;
    return <Screen userId={userId} onDone={() => setAdjusting(null)} />;
  }

  return (
    <div className="gp">
      {mode === 'setup' && progress && (
        <p className="gp-step">
          Step {progress.step} of {progress.of}
        </p>
      )}
      <h1 className="gp-title">What do you want help with?</h1>
      <p className="gp-sub">
        Pick at least {MIN_GOALS}. You can change these anytime in Settings.
      </p>

      <ul className="gp-grid">
        {goals.map((g) => {
          const on = picked.includes(g.id);
          return (
            <li key={g.id}>
              <button
                type="button"
                className={`gp-card${on ? ' on' : ''}`}
                aria-pressed={on}
                onClick={() => toggle(g.id)}
              >
                <span className="gp-icon" aria-hidden>
                  {g.icon}
                </span>
                <span className="gp-label">{g.label}</span>
                <span className="gp-desc">{g.description}</span>
              </button>
              {on && g.SettingsScreen && (
                <button type="button" className="gp-adjust" onClick={() => setAdjusting(g)}>
                  Adjust
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="gp-next"
        disabled={!ready}
        onClick={() => onDone(picked)}
      >
        {mode === 'setup' ? 'Next' : 'Save'}
      </button>
      {!ready && <p className="gp-hint">Pick one to keep going.</p>}
    </div>
  );
}
