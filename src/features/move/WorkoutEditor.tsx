// A workout you can do, edit, and save: used for built workouts, edited
// copies of routines, and saved workouts.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { data, type DayLevel } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { TextInput } from '../../ui/fields';
import { estimateMinutes } from './builder';
import { LEVEL_LABELS, LIBRARY_CITATION, getMove, type Step } from './library';
import { LogCard, MovePicker, StepList, type StepRowData } from './parts';

export interface Draft {
  name: string;
  level: DayLevel;
  steps: Step[];
}

/** Steps get a stable key so check-offs survive reordering. */
interface KeyedStep extends Step {
  key: number;
  swapped?: boolean;
}

let nextKey = 1;
const keyed = (steps: Step[]): KeyedStep[] => steps.map((st) => ({ ...st, key: nextKey++ }));

export function WorkoutEditor({
  initial,
  savedId,
  startEditing = false,
  actions,
}: {
  initial: Draft;
  /** Set when this is a saved workout (Save updates it). */
  savedId?: string;
  startEditing?: boolean;
  /** Extra buttons next to Edit (Shuffle, Change goals...). */
  actions?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const [steps, setSteps] = useState<KeyedStep[]>(() => keyed(initial.steps));
  const [skipped, setSkipped] = useState<Set<string | number>>(new Set());
  const [editing, setEditing] = useState(startEditing);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState(initial.name);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rows: StepRowData[] = steps.flatMap((st) => {
    const move = getMove(st.moveId);
    return move ? [{ key: st.key, move, dose: st.dose, swapped: st.swapped }] : [];
  });
  const plain = steps.map(({ moveId, dose }) => ({ moveId, dose }));
  const estimate = estimateMinutes(plain);
  const done = rows.filter((r) => !skipped.has(r.key)).map((r) => r.move);
  const changed = () => setSaveMsg(null);

  const save = async (asNew: boolean) => {
    if (!name.trim()) return setSaveErr('Give it a name first.');
    if (steps.length === 0) return setSaveErr('Add at least one move.');
    setSaveErr(null);
    try {
      const saved = await data.saveWorkoutPlan({
        id: asNew ? undefined : savedId,
        name: name.trim(),
        level: initial.level,
        minutes: estimate,
        steps: plain,
      });
      setSaveMsg(`Saved as "${saved.name}". It's under My workouts on the Move tab.`);
      setEditing(false);
      if (saved.id !== savedId) navigate(`/move/w/${saved.id}`, { replace: true });
    } catch {
      setSaveErr("Couldn't save that. Try again.");
    }
  };

  return (
    <>
      <section className="card">
        <p className="card__hint move-hint">
          {LEVEL_LABELS[initial.level]} · about {estimate} min · {rows.length} moves
        </p>
        <div className="move-actions">
          <button
            type="button"
            className={`btn ${editing ? "btn--primary" : ""}`}
            onClick={() => {
              setEditing(!editing);
              setAdding(false);
            }}
          >
            {editing ? 'Done editing' : 'Edit'}
          </button>
          {!editing && actions}
        </div>

        {rows.length === 0 ? (
          <p className="card__hint">No moves yet. Tap Edit, then Add a move.</p>
        ) : (
          <StepList
            steps={rows}
            skipped={skipped}
            editing={editing}
            onToggle={(k) =>
              setSkipped((s) => {
                const next = new Set(s);
                if (next.has(k)) next.delete(k);
                else next.add(k);
                return next;
              })
            }
            onSwap={(k, mv) => {
              setSteps((all) => all.map((st) => (st.key === k ? { ...st, moveId: mv.id, dose: mv.dose, swapped: true } : st)));
              setSkipped((s) => {
                const next = new Set(s);
                next.delete(k);
                return next;
              });
              changed();
            }}
            onMove={(i, dir) => {
              setSteps((all) => {
                const next = [...all];
                [next[i], next[i + dir]] = [next[i + dir], next[i]];
                return next;
              });
              changed();
            }}
            onRemove={(i) => {
              setSteps((all) => all.filter((_, j) => j !== i));
              changed();
            }}
          />
        )}

        {editing &&
          (adding ? (
            <MovePicker
              title="Add a move"
              exclude={steps.map((st) => st.moveId)}
              onClose={() => setAdding(false)}
              onPick={(mv) => {
                setSteps((all) => [...all, ...keyed([{ moveId: mv.id, dose: mv.dose }])]);
                setAdding(false);
                changed();
              }}
            />
          ) : (
            <button type="button" className="btn btn--block" onClick={() => setAdding(true)}>
              Add a move
            </button>
          ))}
        <SourceBadge {...LIBRARY_CITATION} />
      </section>

      <LogCard done={done} estimate={estimate} moveId={savedId ? `saved:${savedId}` : 'built'} doses={Object.fromEntries(rows.map((r) => [r.move.id, r.dose]))} />

      <section className="card" aria-label="Save this workout">
        <h2 className="card__title">{savedId ? 'Saved workout' : 'Save this workout'}</h2>
        <TextInput label="Name" value={name} onChange={(v) => { setName(v); setSaveErr(null); changed(); }} placeholder="Desk day" />
        {saveErr && (
          <p className="notice notice--error" role="alert">
            {saveErr}
          </p>
        )}
        <div className="move-actions">
          <button type="button" className="btn btn--primary" onClick={() => save(false)}>
            {savedId ? 'Save changes' : 'Save'}
          </button>
          {savedId && (
            <button type="button" className="btn btn" onClick={() => save(true)}>
              Save as new
            </button>
          )}
        </div>
        {saveMsg && (
          <p className="notice notice--ok" role="status">
            {saveMsg}
          </p>
        )}
        {savedId &&
          (confirmDelete ? (
            <div className="move-actions">
              <span className="card__hint">Delete this workout?</span>
              <button
                type="button"
                className="btn btn--danger"
                onClick={async () => {
                  await data.deleteSavedWorkout(savedId);
                  navigate('/move', { replace: true });
                }}
              >
                Delete
              </button>
              <button type="button" className="btn btn" onClick={() => setConfirmDelete(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" className="link-btn" onClick={() => setConfirmDelete(true)}>
              Delete this workout
            </button>
          ))}
      </section>
    </>
  );
}
