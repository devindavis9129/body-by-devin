// One routine: pick a version, check off moves, swap any of them, then log to
// Today. "Edit a copy" opens it in the editor so you can change and save it.
import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMovementPrefs, type DayLevel } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { PageHeader } from '../../ui/PageHeader';
import { LEVEL_LABELS, LIBRARY_CITATION, getRoutine } from './library';
import { resolveSteps, swapKey } from './routine';
import { resetSwaps, saveSwap } from './data';
import { LevelPicker } from './LevelPicker';
import { LogCard, StepList } from './parts';
import './move.css';

const asLevel = (v: string | null): DayLevel => (v === '0' ? 0 : v === '2' ? 2 : 1);

export function RoutineScreen() {
  const { routineId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const routine = getRoutine(routineId);
  const prefs = useMovementPrefs();
  const [level, setLevel] = useState<DayLevel>(asLevel(params.get('level')));
  const [skipped, setSkipped] = useState<Set<string | number>>(new Set());
  const [session, setSession] = useState<Record<number, string>>({});
  const saved = useMemo(() => prefs?.routineSwaps ?? {}, [prefs]);

  if (!routine) {
    return (
      <>
        <PageHeader title="Move" back backTo="/move" />
        <p className="empty">That routine isn't here anymore.</p>
      </>
    );
  }

  const version = routine.versions[level];
  const steps = resolveSteps(routine, level, saved, session);
  const hasSaved = Object.keys(saved).some((k) => k.startsWith(`${routine.id}:${level}:`));

  return (
    <>
      <PageHeader title={routine.name} subtitle={routine.blurb} back backTo="/move" />
      <div className="stack">
        <section className="card">
          <LevelPicker
            value={level}
            label="Version"
            onChange={(l) => {
              setLevel(l);
              setSkipped(new Set());
              setSession({});
            }}
          />
          <p className="card__hint move-hint">
            {LEVEL_LABELS[level]} version · about {version.minutes} min
          </p>
          <div className="move-actions">
            <button
              type="button"
              className="btn"
              onClick={() =>
                navigate('/move/build', {
                  state: {
                    draft: {
                      name: `My ${routine.name.toLowerCase()}`,
                      level,
                      steps: steps.map((st) => ({ moveId: st.move.id, dose: st.dose })),
                    },
                    editing: true,
                  },
                })
              }
            >
              Edit a copy
            </button>
          </div>
          <StepList
            steps={steps.map((st) => ({ key: st.index, move: st.move, dose: st.dose, swapped: st.swapped }))}
            skipped={skipped}
            showKeep
            onToggle={(k) =>
              setSkipped((s) => {
                const next = new Set(s);
                if (next.has(k)) next.delete(k);
                else next.add(k);
                return next;
              })
            }
            onSwap={async (k, mv, keep) => {
              const i = Number(k);
              setSession((s) => ({ ...s, [i]: mv.id }));
              setSkipped((s) => {
                const next = new Set(s);
                next.delete(i);
                return next;
              });
              if (keep) await saveSwap(swapKey(routine.id, level, i), mv.id);
            }}
          />
          {hasSaved && (
            <button
              type="button"
              className="link-btn"
              onClick={async () => {
                setSession({});
                await resetSwaps(`${routine.id}:${level}:`);
              }}
            >
              Go back to the original moves
            </button>
          )}
          <SourceBadge {...LIBRARY_CITATION} />
        </section>

        <LogCard
          key={level}
          done={steps.filter((st) => !skipped.has(st.index)).map((st) => st.move)}
          estimate={version.minutes}
          moveId={routine.id}
          doses={Object.fromEntries(steps.map((st) => [st.move.id, st.dose]))}
        />
      </div>
    </>
  );
}
