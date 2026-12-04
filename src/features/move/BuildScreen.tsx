// Build a workout: pick goals (optional, up to 3), time, level, and equipment.
// Also opens edited copies of routines and today's suggested workout.
import { useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { data, useMovementPrefs, type BodyPartId, type DayLevel, type WorkoutEquipment } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { BODY_PART_GROUPS, BODY_PART_LABELS } from './bodyParts';
import {
  MAX_GOALS,
  QUICK_GOALS,
  TIME_OPTIONS,
  buildWorkout,
  seedFor,
  type BuildInput,
  type Goal,
  type QuickGoal,
} from './builder';
import { EQUIPMENT_LABELS, LEVEL_HINTS } from './library';
import { suggest } from './suggest';
import { useMoveContext } from './useMoveContext';
import { LevelPicker } from './LevelPicker';
import { WorkoutEditor, type Draft } from './WorkoutEditor';
import './move.css';

type GoalId = 'strength' | 'loosen' | QuickGoal;
const GOAL_CHOICES: { id: GoalId; label: string; hint: string }[] = [
  { id: 'strength', label: 'Build strength', hint: 'Pick the body parts' },
  { id: 'loosen', label: 'Loosen up', hint: 'Pick the body parts' },
  ...QUICK_GOALS.map((q) => ({ id: q.kind, label: q.label, hint: q.hint })),
];
const GEAR: WorkoutEquipment[] = ['band', 'dumbbells', 'gym'];

interface Form {
  picked: GoalId[];
  strengthParts: BodyPartId[];
  loosenParts: BodyPartId[];
  minutes: number;
  level: DayLevel;
  equipment: WorkoutEquipment[];
}

function toGoals(f: Form): Goal[] {
  return f.picked.map((id) =>
    id === 'strength'
      ? { kind: 'strength', parts: f.strengthParts }
      : id === 'loosen'
        ? { kind: 'loosen', parts: f.loosenParts }
        : { kind: id },
  );
}

function fromGoals(goals: Goal[], base: Form): Form {
  const f: Form = { ...base, picked: [], strengthParts: [], loosenParts: [] };
  for (const g of goals) {
    f.picked.push(g.kind);
    if (g.kind === 'strength') f.strengthParts = g.parts;
    if (g.kind === 'loosen') f.loosenParts = g.parts;
  }
  return f;
}

export function BuildScreen() {
  const location = useLocation();
  const [params] = useSearchParams();
  const state = (location.state ?? {}) as { draft?: Draft; editing?: boolean; shuffle?: number };
  const forToday = params.get('today') === '1';
  const today = todayISO();
  const ctx = useMoveContext(today);
  const prefs = useMovementPrefs();
  const suggestion = useMemo(() => (ctx ? suggest(ctx) : null), [ctx]);
  const title = state.draft ? 'Edit workout' : forToday ? 'For you today' : 'Build a workout';
  if (!suggestion || prefs === undefined) return <PageHeader title={title} back backTo="/move" />;

  const dayLevel = prefs?.dayLevel?.date === today ? prefs.dayLevel.level : suggestion.level;
  const base: Form = {
    picked: [],
    strengthParts: [],
    loosenParts: [],
    minutes: 20,
    level: dayLevel,
    equipment: prefs?.equipment ?? [],
  };
  return (
    <Builder
      title={title}
      suggestion={suggestion}
      initialForm={forToday ? fromGoals(suggestion.goals, base) : base}
      forToday={forToday}
      firstSeed={seedFor(today, state.shuffle ?? 0)}
      draft={state.draft}
      startEditing={state.editing}
    />
  );
}

function makeBuilt(f: Form, seed: number, avoid: BodyPartId[]) {
  const input: BuildInput = { goals: toGoals(f), minutes: f.minutes, level: f.level, equipment: f.equipment, avoid, seed };
  const result = buildWorkout(input);
  return { input, draft: { name: result.name, level: result.level, steps: result.steps } as Draft, missing: result.missing };
}

function Builder({
  title,
  suggestion,
  initialForm,
  forToday,
  firstSeed,
  draft,
  startEditing,
}: {
  title: string;
  suggestion: ReturnType<typeof suggest>;
  initialForm: Form;
  forToday: boolean;
  firstSeed: number;
  draft?: Draft;
  startEditing?: boolean;
}) {
  const [form, setForm] = useState<Form>(initialForm);
  const [built, setBuilt] = useState(() => (forToday ? makeBuilt(initialForm, firstSeed, suggestion.avoid) : null));
  const [showForm, setShowForm] = useState(!draft && !forToday);
  const [error, setError] = useState<string | null>(null);
  const state = { draft, editing: startEditing };

  const run = (f: Form, seed: number) => {
    const missingParts = f.picked.find(
      (id) => (id === 'strength' && f.strengthParts.length === 0) || (id === 'loosen' && f.loosenParts.length === 0),
    );
    if (missingParts) {
      setError(`Pick at least one body part for ${missingParts === 'strength' ? 'Build strength' : 'Loosen up'}.`);
      return;
    }
    setError(null);
    setBuilt(makeBuilt(f, seed, suggestion.avoid));
    setShowForm(false);
    data.saveMovementPrefs({ equipment: f.equipment });
  };

  const set = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError(null);
  };
  const toggleGoal = (id: GoalId) => {
    if (form.picked.includes(id)) set({ picked: form.picked.filter((g) => g !== id) });
    else if (form.picked.length < MAX_GOALS) set({ picked: [...form.picked, id] });
    else setError(`Up to ${MAX_GOALS} goals. Unpick one first.`);
  };

  return (
    <>
      <PageHeader title={title} back backTo="/move" />
      <div className="stack">
        {forToday && !showForm && (
          <section className="card">
            <h2 className="card__title">Why this one</h2>
            <ul className="move-reasons">
              {suggestion.reasons.map((r) => (
                <li key={r} className="chip">
                  {r}
                </li>
              ))}
            </ul>
          </section>
        )}

        {showForm && (
          <section className="card" aria-label="Build a workout">
            <div className="field">
              <span className="field__label">Goals (optional, up to {MAX_GOALS})</span>
              <p className="field__hint">Pick none for a balanced full-body workout.</p>
              <div className="move-goals">
                {GOAL_CHOICES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={form.picked.includes(g.id)}
                    className={`move-goal ${form.picked.includes(g.id) ? 'is-on' : ''}`}
                    onClick={() => toggleGoal(g.id)}
                  >
                    <span className="move-goal__label">{g.label}</span>
                    <span className="move-goal__hint">{g.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            {form.picked.includes('strength') && (
              <PartPicker
                label="Build strength in:"
                value={form.strengthParts}
                onChange={(strengthParts) => set({ strengthParts })}
              />
            )}
            {form.picked.includes('loosen') && (
              <PartPicker label="Loosen up:" value={form.loosenParts} onChange={(loosenParts) => set({ loosenParts })} />
            )}

            <div className="field">
              <span className="field__label">Time</span>
              <div className="segmented" role="radiogroup" aria-label="Time">
                {TIME_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={form.minutes === t}
                    className={`segmented__opt ${form.minutes === t ? 'is-active' : ''}`}
                    onClick={() => set({ minutes: t })}
                  >
                    {t} min
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field__label">Level</span>
              <LevelPicker value={form.level} onChange={(level) => set({ level })} label="Level" />
              <p className="field__hint">{LEVEL_HINTS[form.level]}</p>
            </div>

            <div className="field">
              <span className="field__label">What do you have?</span>
              <div className="movement__picks">
                {GEAR.map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-pressed={form.equipment.includes(e)}
                    className={`pick ${form.equipment.includes(e) ? 'is-on' : ''}`}
                    onClick={() =>
                      set({
                        equipment: form.equipment.includes(e)
                          ? form.equipment.filter((x) => x !== e)
                          : [...form.equipment, e],
                      })
                    }
                  >
                    {EQUIPMENT_LABELS[e]}
                  </button>
                ))}
              </div>
              <p className="field__hint">No-equipment moves are always included. This is remembered.</p>
            </div>

            {error && (
              <p className="notice notice--error" role="alert">
                {error}
              </p>
            )}
            <button type="button" className="btn btn--primary btn--block" onClick={() => run(form, Date.now())}>
              Build it
            </button>
          </section>
        )}

        {!showForm && (
          <div className="move-actions">
            <button type="button" className="btn" onClick={() => setShowForm(true)}>
              {built ? 'Change goals' : 'Build a new one instead'}
            </button>
          </div>
        )}

        {built && built.missing.length > 0 && (
          <p className="notice" role="status">
            Nothing fit for {built.missing.map((p) => BODY_PART_LABELS[p]).join(', ')} with this level and equipment. Try a
            higher level or add equipment.
          </p>
        )}

        {built ? (
          <WorkoutEditor
            key={built.input.seed + built.draft.name}
            initial={built.draft}
            actions={
              <button type="button" className="btn" onClick={() => run(form, built.input.seed + 1)}>
                Shuffle
              </button>
            }
          />
        ) : (
          state.draft && <WorkoutEditor initial={state.draft} startEditing={state.editing} />
        )}
      </div>
    </>
  );
}

function PartPicker({ label, value, onChange }: { label: string; value: BodyPartId[]; onChange: (v: BodyPartId[]) => void }) {
  const toggle = (p: BodyPartId) => onChange(value.includes(p) ? value.filter((x) => x !== p) : [...value, p]);
  return (
    <div className="field">
      <span className="field__label">{label}</span>
      {BODY_PART_GROUPS.map((g) => (
        <div key={g.label} className="movement__group" role="group" aria-label={g.label}>
          <span className="movement__group-label">{g.label}</span>
          <div className="movement__picks">
            {g.parts.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={value.includes(p)}
                className={`pick ${value.includes(p) ? 'is-on' : ''}`}
                onClick={() => toggle(p)}
              >
                {BODY_PART_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
