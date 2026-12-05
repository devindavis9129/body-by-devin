// Move tab: pieces shared by routines, built workouts, and saved workouts.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SourceBadge } from '../../content/SourceBadge';
import { todayISO } from '../../lib/dates';
import { Stepper } from '../../ui/fields';
import { CheckIcon, CloseIcon } from '../../ui/icons';
import { BODY_PART_LABELS } from './bodyParts';
import { AREA_LABELS, AREA_ORDER, EQUIPMENT_LABELS, LIBRARY_CITATION, type Move, type MoveArea } from './library';
import { logLines, swapOptions } from './routine';
import { TYPE_LABELS } from './movement';
import { logMovement } from './data';
import { WgerPicture } from './WgerPicture';
import { useMovementEntries, type LiftLog } from '../../data';
import { isTrackable, isTracking, liftHistory, progressNudge, setTracking, setsLabel, startingSets, usesWeight, type SetRow } from './lifts';

const kindLabel = (mv: Move) => (mv.kind === 'stretch' ? 'Stretch' : 'Strength');
const LEVEL_WORD = ['Easier', 'Medium', 'Harder'] as const;

export interface StepRowData {
  key: string | number;
  move: Move;
  dose: string;
  swapped?: boolean;
}

/** The list of moves: check off, How to, Swap, and (when editing) move up/down or remove. */
export function StepList({
  steps,
  skipped,
  onToggle,
  onSwap,
  editing = false,
  onMove,
  onRemove,
  showKeep = false,
}: {
  steps: StepRowData[];
  skipped: Set<string | number>;
  onToggle: (key: string | number) => void;
  /** Called with the new move; `keep` is true when "use every time" was ticked (routines only). */
  onSwap: (key: string | number, mv: Move, keep: boolean) => void;
  editing?: boolean;
  onMove?: (index: number, dir: -1 | 1) => void;
  onRemove?: (index: number) => void;
  /** Show "Use this swap every time" (routines only). */
  showKeep?: boolean;
}) {
  const [howTo, setHowTo] = useState<string | number | null>(null);
  const [swapping, setSwapping] = useState<string | number | null>(null);

  return (
    <ul className="move-steps">
      {steps.map((st, i) => {
        const off = skipped.has(st.key);
        return (
          <li key={st.key} className="move-step">
            <div className="move-step__main">
              {editing ? (
                <div className="move-order">
                  <button type="button" className="icon-btn" aria-label={`Move ${st.move.name} up`} disabled={i === 0} onClick={() => onMove?.(i, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Move ${st.move.name} down`}
                    disabled={i === steps.length - 1}
                    onClick={() => onMove?.(i, 1)}
                  >
                    ↓
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={`move-check ${off ? '' : 'is-on'}`}
                  aria-pressed={!off}
                  aria-label={`${st.move.name}: ${off ? 'skipped' : 'done'}`}
                  onClick={() => onToggle(st.key)}
                >
                  {!off && <CheckIcon size={18} />}
                </button>
              )}
              <div className={`move-step__text ${off && !editing ? 'is-off' : ''}`}>
                <span className="move-step__name">{st.move.name}</span>
                <span className="move-step__sub">
                  {st.dose} · {kindLabel(st.move)}
                  {st.move.equipment !== 'none' ? ` · ${EQUIPMENT_LABELS[st.move.equipment]}` : ''}
                  {st.swapped ? ' · swapped' : ''}
                </span>
                <button
                  type="button"
                  className="link-btn move-step__howto"
                  aria-expanded={howTo === st.key}
                  onClick={() => setHowTo(howTo === st.key ? null : st.key)}
                >
                  {howTo === st.key ? 'Hide how to' : 'How to'}
                </button>
              </div>
              {editing ? (
                <button type="button" className="icon-btn" aria-label={`Remove ${st.move.name}`} onClick={() => onRemove?.(i)}>
                  <CloseIcon size={20} />
                </button>
              ) : (
                <button
                  type="button"
                  className="move-swap-btn"
                  onClick={() => setSwapping(swapping === st.key ? null : st.key)}
                  aria-expanded={swapping === st.key}
                >
                  Swap
                </button>
              )}
            </div>
            {howTo === st.key && <HowTo move={st.move} />}
            {swapping === st.key && !editing && (
              <MovePicker
                title={`Swap ${st.move.name}`}
                current={st.move}
                showKeep={showKeep}
                onClose={() => setSwapping(null)}
                onPick={(mv, keep) => {
                  setSwapping(null);
                  onSwap(st.key, mv, keep);
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function HowTo({ move }: { move: Move }) {
  return (
    <div className="move-howto">
      <ul>
        {move.howTo.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <WgerPicture move={move} />
      <p className="move-howto__parts">
        Works: {move.parts.map((p) => BODY_PART_LABELS[p]).join(', ')} · {LEVEL_WORD[move.difficulty]}
      </p>
      <SourceBadge {...LIBRARY_CITATION} />
    </div>
  );
}

/**
 * Pick a move: to swap (same area or a different one) or to add (any area).
 * `exclude` hides moves already in the workout.
 */
export function MovePicker({
  title,
  current,
  onPick,
  onClose,
  showKeep = false,
  exclude = [],
}: {
  title: string;
  /** The move being swapped. Leave out when adding. */
  current?: Move;
  onPick: (mv: Move, keep: boolean) => void;
  onClose: () => void;
  showKeep?: boolean;
  exclude?: string[];
}) {
  const [mode, setMode] = useState<'same' | 'other'>(current ? 'same' : 'other');
  const [area, setArea] = useState<MoveArea>(AREA_ORDER.find((a) => a !== current?.area) ?? 'hips');
  const [keep, setKeep] = useState(false);
  const from = mode === 'same' && current ? current.area : area;
  const options = swapOptions(current, from).filter((mv) => !exclude.includes(mv.id));

  return (
    <div className="move-swap" role="group" aria-label={title}>
      <div className="move-swap__head">
        <span className="field__label">{title}</span>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon size={20} />
        </button>
      </div>
      {current && (
        <div className="segmented" role="radiogroup" aria-label="Swap with">
          {(['same', 'other'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              className={`segmented__opt ${mode === m ? 'is-active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m === 'same' ? `Same area (${AREA_LABELS[current.area]})` : 'Different area'}
            </button>
          ))}
        </div>
      )}
      {(mode === 'other' || !current) && (
        <div className="movement__picks">
          {AREA_ORDER.filter((a) => a !== current?.area).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={area === a}
              className={`pick ${area === a ? 'is-on' : ''}`}
              onClick={() => setArea(a)}
            >
              {AREA_LABELS[a]}
            </button>
          ))}
        </div>
      )}
      {showKeep && (
        <label className="move-keep">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          Use this swap every time I do this version
        </label>
      )}
      <ul className="move-swap__list">
        {options.map((mv) => (
          <li key={mv.id}>
            <button type="button" className="move-swap__opt" onClick={() => onPick(mv, keep)}>
              <span className="move-step__name">{mv.name}</span>
              <span className="move-step__sub">
                {kindLabel(mv)} · {mv.dose} · {LEVEL_WORD[mv.difficulty]}
                {mv.equipment !== 'none' ? ` · ${EQUIPMENT_LABELS[mv.equipment]}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "This adds to Today": the split preview, total minutes, and Log this. */
export function LogCard({
  done,
  estimate,
  moveId,
  doses = {},
}: {
  done: Move[];
  estimate: number;
  moveId: string;
  /** Planned dose per move id (falls back to the move's own dose). */
  doses?: Record<string, string>;
}) {
  const [minutes, setMinutes] = useState<number | null>(null);
  const [tracking, setTrackingState] = useState(() => isTracking(moveId));
  const [sets, setSets] = useState<Record<string, SetRow[]>>({});
  const entries = useMovementEntries();
  const doseOf = (mv: Move) => doses[mv.id] ?? mv.dose;
  const trackable = useMemo(
    () => done.filter((mv, i) => isTrackable(mv, doses[mv.id] ?? mv.dose) && done.findIndex((x) => x.id === mv.id) === i),
    [done, doses],
  );
  const rowsFor = (mv: Move) => sets[mv.id] ?? startingSets(mv, doseOf(mv), liftHistory(entries ?? [], mv.id));
  const [logged, setLogged] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = minutes ?? estimate;
  const lines = logLines(done, total);

  const logIt = async () => {
    if (lines.length === 0) return;
    setBusy(true);
    setError(false);
    try {
      const date = todayISO();
      const lifts: LiftLog[] = tracking ? trackable.map((mv) => ({ moveId: mv.id, sets: rowsFor(mv) })) : [];
      for (const line of lines) {
        await logMovement({
          date,
          type: line.type,
          activity: '',
          minutes: line.minutes,
          bodyParts: line.bodyParts,
          moveId,
          ...(line.type === 'weights' && lifts.length ? { lifts } : {}),
        });
      }
      setLogged(lines.map((l) => `${TYPE_LABELS[l.type]} · ${l.minutes} min`).join(' and '));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-label="Log this">
      <h2 className="card__title">This adds to Today</h2>
      {lines.length === 0 ? (
        <p className="card__hint">Check at least one move.</p>
      ) : (
        <ul className="move-preview">
          {lines.map((l) => (
            <li key={l.type}>
              <strong>{TYPE_LABELS[l.type]}</strong> · {l.minutes} min · {l.bodyParts.map((p) => BODY_PART_LABELS[p]).join(', ')}
            </li>
          ))}
        </ul>
      )}
      {trackable.length > 0 && (
        <label className="move-keep">
          <input
            type="checkbox"
            checked={tracking}
            onChange={(e) => {
              setTrackingState(e.target.checked);
              setTracking(moveId, e.target.checked);
            }}
          />
          Track sets, reps and weight
        </label>
      )}
      {tracking &&
        trackable.map((mv) => {
          const history = liftHistory(entries ?? [], mv.id);
          return (
            <SetTracker
              key={mv.id}
              move={mv}
              rows={rowsFor(mv)}
              last={history[0] ? setsLabel(history[0].sets) : null}
              nudge={progressNudge(mv, doseOf(mv), history)}
              onChange={(rows) => setSets((all) => ({ ...all, [mv.id]: rows }))}
            />
          );
        })}
      <Stepper
        label="Total minutes"
        value={total}
        onChange={(v) => setMinutes(v ?? 5)}
        step={5}
        min={5}
        max={600}
        unit="min"
        allowEmpty={false}
      />
      <button type="button" className="btn btn--primary btn--block" onClick={logIt} disabled={busy || lines.length === 0}>
        Log this
      </button>
      {error && (
        <p className="notice notice--error" role="alert">
          Couldn't save that. Try again.
        </p>
      )}
      {logged && (
        <p className="notice notice--ok" role="status">
          Added to Today: {logged}. <Link to="/today">See Today</Link>
        </p>
      )}
    </section>
  );
}

/** One move's sets: reps (and lb for dumbbell and gym moves), add or remove a set. */
function SetTracker({
  move,
  rows,
  last,
  nudge,
  onChange,
}: {
  move: Move;
  rows: SetRow[];
  last: string | null;
  nudge: string | null;
  onChange: (rows: SetRow[]) => void;
}) {
  const weighted = usesWeight(move);
  const edit = (i: number, patch: Partial<SetRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v)));
  return (
    <div className="move-sets" role="group" aria-label={`${move.name} sets`}>
      <div className="move-sets__head">
        <span className="move-step__name">{move.name}</span>
        <span className="move-step__sub">{last ? `Last time: ${last}` : 'First time tracking this one'}</span>
      </div>
      {nudge && <p className="move-sets__nudge">{nudge}</p>}
      {rows.map((r, i) => (
        <div key={i} className="move-sets__row">
          <span className="move-sets__n">Set {i + 1}</span>
          <label className="move-sets__field">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              value={r.reps || ''}
              onChange={(e) => edit(i, { reps: num(e.target.value) ?? 0 })}
              aria-label={`Set ${i + 1} reps`}
            />
            reps
          </label>
          {weighted && (
            <label className="move-sets__field">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={1000}
                step={2.5}
                value={r.weight ?? ''}
                placeholder="0"
                onChange={(e) => edit(i, { weight: num(e.target.value) || null })}
                aria-label={`Set ${i + 1} weight in pounds`}
              />
              lb
            </label>
          )}
        </div>
      ))}
      <div className="move-sets__actions">
        <button type="button" className="link-btn" onClick={() => onChange([...rows, { ...rows[rows.length - 1] }])}>
          + Add a set
        </button>
        {rows.length > 1 && (
          <button type="button" className="link-btn" onClick={() => onChange(rows.slice(0, -1))}>
            Remove last set
          </button>
        )}
      </div>
    </div>
  );
}
