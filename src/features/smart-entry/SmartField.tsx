// Smart entry: a Today text box with an Enter button. Enter reads the new
// text and shows what it found, like "Hips: sore" or "+2 cups of water".
// Nothing is saved to the body map or water until the person taps Add.
import { useState } from 'react';
import { TextArea, TextInput } from '../../ui/fields';
import { data, useWaterSettings, type BodyCheckIn, type SpotCheckIn } from '../../data';
import { CheckInSheet, SPOTS, ZONES } from '../bodymap';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { parseEntry, type BoxKind, type Found } from './parse';
import { applyFound, labelFor, type PainTarget } from './apply';
import './SmartField.css';

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Text area rows. Leave out for a one-line box. */
  rows?: number;
  box?: BoxKind;
  /** The day this box belongs to (YYYY-MM-DD, local). */
  date: string;
  setBloat: (v: number) => void;
  /** What this box held the last time Enter read it (saved with the day's log). */
  read: string;
  onRead: (text: string) => void;
}

type State =
  | { step: 'idle' }
  | { step: 'found'; items: Found[]; on: boolean[] }
  | { step: 'none' }
  | { step: 'added'; text: string };

export function SmartField({
  label,
  value,
  onChange,
  placeholder,
  rows,
  box = 'other',
  date,
  setBloat,
  read,
  onRead,
}: Props) {
  const goals = useGoals() ?? null;
  const unit = useWaterSettings()?.unit ?? 'oz';
  const [state, setState] = useState<State>({ step: 'idle' });
  const [busy, setBusy] = useState(false);
  const [pain, setPain] = useState<{ target: PainTarget; existing?: BodyCheckIn } | null>(null);

  const enter = () => {
    // Only read what's new since the last Enter (remembered with the day's
    // log), so nothing gets added twice, even after closing the app.
    const fresh = read && value.startsWith(read) ? value.slice(read.length) : value;
    onRead(value);
    const waterOn = isGoalOn(goals, PLANNED_GOAL_IDS.water);
    const items = parseEntry(fresh, box).filter((f) => f.kind !== 'water' || waterOn);
    setState(items.length ? { step: 'found', items, on: items.map(() => true) } : { step: 'none' });
  };

  const add = async () => {
    if (state.step !== 'found') return;
    const chosen = state.items.filter((_, i) => state.on[i]);
    setBusy(true);
    try {
      const target = await applyFound(chosen, date, { setBloat });
      setState({ step: 'added', text: chosen.length === 1 ? 'Added.' : `Added ${chosen.length}.` });
      if (target) {
        // Pain: ask the same follow-up questions as tapping the area on the body map.
        const saved =
          target.kind === 'feel'
            ? (await data.getBodyCheckIns(date)).find((c) => c.zone === target.zone)
            : toCheckIn((await data.getSpotCheckIns(date)).find((c) => c.spot === target.spot));
        setPain({ target, existing: saved });
      }
    } catch (err) {
      console.error('Smart entry: add failed', err);
      setState({ step: 'added', text: "Couldn't add that. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const savePain = (draft: Pick<BodyCheckIn, 'fine' | 'feel' | 'followUps'>) => {
    if (!pain) return;
    const base = { date, ...draft, savedAt: new Date().toISOString() };
    const t = pain.target;
    const save =
      t.kind === 'feel' ? data.saveBodyCheckIn({ ...base, zone: t.zone }) : data.saveSpotCheckIn({ ...base, spot: t.spot });
    save.catch((err) => console.error('Smart entry: check-in save failed', err));
    setPain(null);
  };

  const field = {
    label,
    value,
    placeholder,
    onChange: (v: string) => {
      onChange(v);
      if (state.step !== 'found') setState({ step: 'idle' });
    },
  };

  return (
    <div className="se">
      {rows ? <TextArea {...field} rows={rows} /> : <TextInput {...field} onEnter={enter} />}
      <div className="se-row">
        <button type="button" className="se-enter" onClick={enter} disabled={!value.trim()}>
          Enter
        </button>
      </div>

      {state.step === 'found' && (
        <div className="se-found" role="status">
          <p className="se-title">Found in what you wrote. Tap to leave any out.</p>
          <div className="se-chips">
            {state.items.map((f, i) => (
              <button
                key={i}
                type="button"
                className={`se-chip${state.on[i] ? ' on' : ''}`}
                aria-pressed={state.on[i]}
                onClick={() => setState({ ...state, on: state.on.map((v, j) => (j === i ? !v : v)) })}
              >
                {labelFor(f, unit)}
              </button>
            ))}
          </div>
          <div className="se-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={add}
              disabled={busy || !state.on.some(Boolean)}
            >
              Add
            </button>
            <button type="button" className="btn" onClick={() => setState({ step: 'idle' })} disabled={busy}>
              Skip
            </button>
          </div>
        </div>
      )}
      {state.step === 'none' && (
        <p className="se-note" role="status">
          Saved. Nothing in there for the body map, water, or bloat.
        </p>
      )}
      {state.step === 'added' && (
        <p className="se-note" role="status">
          {state.text}
        </p>
      )}

      {pain && (
        // .bm gives the sheet the body map's colors.
        <div className="bm">
          <CheckInSheet
            zone={pain.target.kind === 'feel' ? pain.target.zone : undefined}
            name={pain.target.kind === 'feel' ? ZONES[pain.target.zone] : SPOTS[pain.target.spot]}
            existing={pain.existing}
            onClose={() => setPain(null)}
            onSave={savePain}
          />
        </div>
      )}
    </div>
  );
}

/** A spot check-in in the shape the check-in sheet reads (it only uses the answers). */
function toCheckIn(sp?: SpotCheckIn): BodyCheckIn | undefined {
  return sp && { ...sp, zone: 'neck' };
}
