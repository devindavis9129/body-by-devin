// Food card on Today (and on past days). A few taps per meal: which meal,
// what it was (saved meals or + New), protein, and how it sat.
// Recipes and ideas live in the Food tab.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDailyLogs, useFoodPrefs, useMealEntries, type MealEntry, type MealSat, type ProteinLevel } from '../../data';
import { todayISO } from '../../lib/dates';
import { TextInput } from '../../ui/fields';
import { CloseIcon } from '../../ui/icons';
import {
  PROTEIN_LABELS,
  SAT_LABELS,
  SLOTS,
  SLOT_LABELS,
  draftProblem,
  freshDraft,
  matchSaved,
  mealToAsk,
  nextSat,
  nodText,
  satTag,
  slotForHour,
  tally,
  type Draft,
} from './food';
import { logMeal, rateMeal, removeMeal, saveMeal, unsaveMeal } from './data';
import './FoodCard.css';

const PROTEINS: ProteinLevel[] = ['yes', 'some', 'nah'];
const SATS: MealSat[] = ['good', 'meh', 'bloated'];

export function FoodCard({ date }: { date: string }) {
  const all = useMealEntries();
  const prefs = useFoodPrefs();
  const logs = useDailyLogs();
  const [draft, setDraft] = useState<Draft>(() => freshDraft(slotForHour(new Date().getHours())));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nod, setNod] = useState<{ text: string; entry: MealEntry; savedNew: boolean } | null>(null);
  const [editing, setEditing] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  // Check the clock every minute, so "how'd it sit?" shows up an hour after eating.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Oldest first, so the day reads top to bottom.
  const meals = useMemo(() => (all ?? []).filter((m) => m.date === date).reverse(), [all, date]);
  const saved = prefs?.savedMeals ?? [];
  // With nothing saved yet, the typing box is the only way in, so it starts open.
  const typing = draft.isNew || saved.length === 0;
  const ask = mealToAsk(meals, date, now, skipped);

  // Days logged before this card existed kept meals in one text box.
  const oldText = meals.length === 0 ? (logs?.find((l) => l.date === date)?.meals.trim() ?? '') : '';

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  };

  const add = async () => {
    const d = { ...draft, isNew: typing };
    const problem = draftProblem(d);
    if (problem) return setError(problem);
    const name = typing ? matchSaved(d.newText, saved) : d.meal!;
    setBusy(true);
    try {
      const entry = await logMeal({ date, slot: d.slot, name, protein: d.protein!, sat: d.sat });
      const savedNew = typing && d.keep ? await saveMeal(name) : false;
      setNod({ text: nodText([...meals, entry], savedNew), entry, savedNew });
      setDraft(freshDraft(d.slot));
    } catch {
      setError("Couldn't save that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!nod) return;
    setNod(null);
    await removeMeal(nod.entry.id);
    if (nod.savedNew) await unsaveMeal(nod.entry.name);
  };

  if (all === undefined) return <section className="card food food--loading" aria-hidden="true" />;

  return (
    <section className="card food" aria-labelledby={`food-${date}`}>
      <div className="food__head">
        <h2 className="card__title" id={`food-${date}`}>
          Food
        </h2>
        {meals.length > 0 && <span className="food__tally">{tally(meals)}</span>}
      </div>

      {ask && (
        <div className="food__ask" role="group" aria-label={`How did ${ask.name} sit?`}>
          <p className="food__ask-q">
            Quick one: how'd <strong>{ask.name}</strong> sit?
          </p>
          <div className="food__picks">
            {SATS.map((s) => (
              <button
                key={s}
                type="button"
                className={`food__pick ${s === 'bloated' ? 'food__pick--bad' : ''}`}
                onClick={() => rateMeal(ask.id, s)}
              >
                {SAT_LABELS[s]}
              </button>
            ))}
            <button type="button" className="link-btn food__ask-skip" onClick={() => setSkipped((k) => [...k, ask.id])}>
              Not now
            </button>
          </div>
        </div>
      )}

      <div className="food__form">
        <div className="field">
          <span className="field__label">Which meal?</span>
          <div className="food__picks" role="radiogroup" aria-label="Which meal">
            {SLOTS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={draft.slot === s}
                className={`food__pick ${draft.slot === s ? 'is-on' : ''}`}
                onClick={() => change({ slot: s })}
              >
                {SLOT_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="food__label-row">
            <span className="field__label">{editing ? 'Tap a meal to take it off your list' : "What'd you have?"}</span>
            {saved.length > 0 && (
              <button type="button" className="link-btn" onClick={() => setEditing((e) => !e)}>
                {editing ? 'Done' : 'Edit'}
              </button>
            )}
          </div>
          {editing && saved.length > 0 && (
            <div className="food__picks">
              {saved.map((m) => (
                <button
                  key={m}
                  type="button"
                  className="food__pick food__pick--remove"
                  aria-label={`Take ${m} off your saved meals`}
                  onClick={() => {
                    if (draft.meal === m) change({ meal: null });
                    if (saved.length === 1) setEditing(false);
                    void unsaveMeal(m);
                  }}
                >
                  {m} <CloseIcon size={16} />
                </button>
              ))}
            </div>
          )}
          {!editing && saved.length > 0 && (
            <div className="food__picks">
              {saved.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={!typing && draft.meal === m}
                  className={`food__pick ${!typing && draft.meal === m ? 'is-on' : ''}`}
                  onClick={() => change({ meal: draft.meal === m ? null : m, isNew: false })}
                >
                  {m}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={draft.isNew}
                className={`food__pick food__pick--new ${draft.isNew ? 'is-on' : ''}`}
                onClick={() => change({ isNew: !draft.isNew, meal: null })}
              >
                + New
              </button>
            </div>
          )}
          {!editing && typing && (
            <div className="food__new">
              <TextInput
                label={saved.length > 0 ? 'New meal' : 'Type it once, tap it next time'}
                value={draft.newText}
                onChange={(v) => change({ newText: v })}
                placeholder="Turkey wrap and an apple"
                onEnter={add}
              />
              <label className="food__keep">
                <input type="checkbox" checked={draft.keep} onChange={(e) => change({ keep: e.target.checked })} />
                Save it for next time
              </label>
            </div>
          )}
        </div>

        <div className="field">
          <span className="field__label">Protein in it?</span>
          <div className="food__picks" role="radiogroup" aria-label="Protein in it">
            {PROTEINS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={draft.protein === p}
                className={`food__pick ${p !== 'nah' ? 'food__pick--warm' : ''} ${draft.protein === p ? 'is-on' : ''}`}
                onClick={() => change({ protein: p })}
              >
                {PROTEIN_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field__label">How'd it sit?</span>
          <div className="food__picks" role="radiogroup" aria-label="How it sat">
            {SATS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={draft.sat === s}
                className={`food__pick ${s === 'bloated' ? 'food__pick--bad' : ''} ${draft.sat === s ? 'is-on' : ''}`}
                onClick={() => change({ sat: draft.sat === s ? null : s })}
              >
                {SAT_LABELS[s]}
              </button>
            ))}
            <button
              type="button"
              role="radio"
              aria-checked={draft.sat === null}
              className={`food__pick food__pick--warm ${draft.sat === null ? 'is-on' : ''}`}
              onClick={() => change({ sat: null })}
            >
              Ask me later
            </button>
          </div>
          <p className="card__hint food__hint">Not sure yet? Pick Ask me later and I'll check back in an hour.</p>
        </div>

        {error && (
          <p className="food__error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn btn--primary btn--block" onClick={add} disabled={busy}>
          Log it
        </button>
      </div>

      {nod && (
        <div className="food__nod" role="status">
          <span>{nod.text}</span>
          <button type="button" className="link-btn" onClick={undo}>
            Undo
          </button>
        </div>
      )}

      <div className="food__today">
        <span className="field__label">{date === todayISO() ? 'Today so far' : 'That day'}</span>
        {meals.length === 0 && !oldText && <p className="card__hint food__empty">Nothing yet. First tap is the hardest one.</p>}
        {oldText && <p className="card__hint food__empty">Logged before the update: {oldText}</p>}
        {meals.length > 0 && (
          <ul className="food__list">
            {meals.map((m) => (
              <li key={m.id} className="food__entry">
                <div className="food__entry-text">
                  <span className="food__entry-title">{m.name}</span>
                  <span className="food__entry-sub">
                    {SLOT_LABELS[m.slot]} · protein: {PROTEIN_LABELS[m.protein].toLowerCase()}
                  </span>
                </div>
                <button
                  type="button"
                  className={`food__tag ${m.sat === null ? 'is-later' : ''} ${m.sat === 'bloated' ? 'is-bad' : ''}`}
                  aria-label={`${m.name}: ${satTag(m.sat)} Tap to change.`}
                  onClick={() => rateMeal(m.id, nextSat(m.sat))}
                >
                  {satTag(m.sat)}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Remove ${m.name}`}
                  onClick={() => {
                    if (nod?.entry.id === m.id) setNod(null);
                    void removeMeal(m.id);
                  }}
                >
                  <CloseIcon size={20} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to="/food" className="food__ideas">
        Want ideas? Open the Food tab
      </Link>
    </section>
  );
}
