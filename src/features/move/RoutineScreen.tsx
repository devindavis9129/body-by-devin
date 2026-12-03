// One routine: pick a version, check off moves, swap any of them, then log to Today.
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMovementPrefs, type DayLevel } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { Stepper } from '../../ui/fields';
import { CheckIcon, CloseIcon } from '../../ui/icons';
import { BODY_PART_LABELS } from './bodyParts';
import {
  AREA_LABELS,
  AREA_ORDER,
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  LIBRARY_CITATION,
  getRoutine,
  type Move,
  type MoveArea,
} from './library';
import { logLines, resolveSteps, swapKey, swapOptions } from './routine';
import { TYPE_LABELS } from './movement';
import { logMovement, resetSwaps, saveSwap } from './data';
import { LevelPicker } from './LevelPicker';
import './move.css';

const asLevel = (v: string | null): DayLevel => (v === '0' ? 0 : v === '2' ? 2 : 1);
const kindLabel = (mv: Move) => (mv.kind === 'stretch' ? 'Stretch' : 'Strength');

export function RoutineScreen() {
  const { routineId = '' } = useParams();
  const [params] = useSearchParams();
  const routine = getRoutine(routineId);
  const prefs = useMovementPrefs();
  const [level, setLevel] = useState<DayLevel>(asLevel(params.get('level')));
  // Per-visit state, reset when the version changes.
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [session, setSession] = useState<Record<number, string>>({});
  const [openHowTo, setOpenHowTo] = useState<number | null>(null);
  const [swapping, setSwapping] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [logged, setLogged] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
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
  const done = steps.filter((st) => !skipped.has(st.index));
  const total = minutes ?? version.minutes;
  const lines = logLines(done.map((st) => st.move), total);
  const hasSaved = Object.keys(saved).some((k) => k.startsWith(`${routine.id}:${level}:`));

  const changeLevel = (l: DayLevel) => {
    setLevel(l);
    setSkipped(new Set());
    setSession({});
    setSwapping(null);
    setOpenHowTo(null);
    setMinutes(null);
    setLogged(null);
    setError(false);
  };
  const toggle = (i: number) =>
    setSkipped((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const logIt = async () => {
    if (lines.length === 0) return;
    setBusy(true);
    setError(false);
    try {
      const date = todayISO();
      for (const line of lines) {
        await logMovement({ date, type: line.type, activity: '', minutes: line.minutes, bodyParts: line.bodyParts, moveId: routine.id });
      }
      setLogged(lines.map((l) => `${TYPE_LABELS[l.type]} · ${l.minutes} min`).join(' and '));
    } catch {
      setLogged(null);
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={routine.name} subtitle={routine.blurb} back backTo="/move" />
      <div className="stack">
        <section className="card">
          <LevelPicker value={level} onChange={changeLevel} label="Version" />
          <p className="card__hint move-hint">
            {LEVEL_LABELS[level]} version · about {version.minutes} min
          </p>

          <ul className="move-steps">
            {steps.map((st) => {
              const off = skipped.has(st.index);
              return (
                <li key={st.index} className="move-step">
                  <div className="move-step__main">
                    <button
                      type="button"
                      className={`move-check ${off ? '' : 'is-on'}`}
                      aria-pressed={!off}
                      aria-label={`${st.move.name}: ${off ? 'skipped' : 'done'}`}
                      onClick={() => toggle(st.index)}
                    >
                      {!off && <CheckIcon size={18} />}
                    </button>
                    <div className={`move-step__text ${off ? 'is-off' : ''}`}>
                      <span className="move-step__name">{st.move.name}</span>
                      <span className="move-step__sub">
                        {st.dose} · {kindLabel(st.move)}
                        {st.move.equipment !== 'none' ? ` · ${EQUIPMENT_LABELS[st.move.equipment]}` : ''}
                        {st.swapped ? ' · swapped' : ''}
                      </span>
                      <button
                        type="button"
                        className="link-btn move-step__howto"
                        aria-expanded={openHowTo === st.index}
                        onClick={() => setOpenHowTo(openHowTo === st.index ? null : st.index)}
                      >
                        {openHowTo === st.index ? 'Hide how to' : 'How to'}
                      </button>
                    </div>
                    <button
                      type="button"
                      className="move-swap-btn"
                      onClick={() => setSwapping(swapping === st.index ? null : st.index)}
                      aria-expanded={swapping === st.index}
                    >
                      Swap
                    </button>
                  </div>
                  {openHowTo === st.index && <HowTo move={st.move} />}
                  {swapping === st.index && (
                    <SwapPanel
                      current={st.move}
                      onClose={() => setSwapping(null)}
                      onPick={async (mv, keep) => {
                        setSession((s) => ({ ...s, [st.index]: mv.id }));
                        setSkipped((s) => {
                          const next = new Set(s);
                          next.delete(st.index);
                          return next;
                        });
                        setSwapping(null);
                        if (keep) await saveSwap(swapKey(routine.id, level, st.index), mv.id);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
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

        <section className="card" aria-label="Log this">
          <h2 className="card__title">This adds to Today</h2>
          {lines.length === 0 ? (
            <p className="card__hint">Check at least one move.</p>
          ) : (
            <ul className="move-preview">
              {lines.map((l) => (
                <li key={l.type}>
                  <strong>{TYPE_LABELS[l.type]}</strong> · {l.minutes} min ·{' '}
                  {l.bodyParts.map((p) => BODY_PART_LABELS[p]).join(', ')}
                </li>
              ))}
            </ul>
          )}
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
          {error && <p className="notice notice--error" role="alert">Couldn't save that. Try again.</p>}
          {logged && (
            <p className="notice notice--ok" role="status">
              Added to Today: {logged}. <Link to="/today">See Today</Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function HowTo({ move }: { move: Move }) {
  return (
    <div className="move-howto">
      <ul>
        {move.howTo.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="move-howto__parts">Works: {move.parts.map((p) => BODY_PART_LABELS[p]).join(', ')}</p>
      <SourceBadge {...LIBRARY_CITATION} />
    </div>
  );
}

function SwapPanel({
  current,
  onPick,
  onClose,
}: {
  current: Move;
  onPick: (mv: Move, keep: boolean) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'same' | 'other'>('same');
  const [area, setArea] = useState<MoveArea>(AREA_ORDER.find((a) => a !== current.area) ?? 'hips');
  const [keep, setKeep] = useState(false);
  const options = swapOptions(current, mode === 'same' ? current.area : area);

  return (
    <div className="move-swap" role="group" aria-label={`Swap ${current.name}`}>
      <div className="move-swap__head">
        <span className="field__label">Swap {current.name}</span>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon size={20} />
        </button>
      </div>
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
      {mode === 'other' && (
        <div className="movement__picks">
          {AREA_ORDER.filter((a) => a !== current.area).map((a) => (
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
      <label className="move-keep">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
        Use this swap every time I do this version
      </label>
      <ul className="move-swap__list">
        {options.map((mv) => (
          <li key={mv.id}>
            <button type="button" className="move-swap__opt" onClick={() => onPick(mv, keep)}>
              <span className="move-step__name">{mv.name}</span>
              <span className="move-step__sub">
                {kindLabel(mv)} · {mv.dose}
                {mv.equipment !== 'none' ? ` · ${EQUIPMENT_LABELS[mv.equipment]}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
