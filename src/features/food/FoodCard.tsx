// Food card on Today (and on past days). Collapsible. Per meal: which meal,
// what it was (saved meals or + New), what was in it, portion, optional
// protein grams, and how it felt. Recipes and ideas live in the Food tab.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useDailyLogs,
  useSettings,
  useFoodPrefs,
  useMealEntries,
  type FoodTag,
  type MealEntry,
  type MealFeel,
} from '../../data';
import { todayISO } from '../../lib/dates';
import { TextInput } from '../../ui/fields';
import { CloseIcon } from '../../ui/icons';
import {
  CULPRIT_TAGS,
  FEELS,
  FEEL_LABELS,
  GOOD_TAGS,
  GRAM_PICKS,
  PORTIONS,
  PORTION_LABELS,
  SLOTS,
  SLOT_LABELS,
  TAG_LABELS,
  draftProblem,
  feelTag,
  feltOff,
  findSaved,
  freshDraft,
  gramsValue,
  matchSaved,
  mealToAsk,
  nodText,
  slotForHour,
  summary,
  toggleFeel,
  toggleTag,
  type Draft,
} from './food';
import { logMeal, rateMeal, removeMeal, saveMeal, setFoodCardOpen, unsaveMeal } from './data';
import './FoodCard.css';
import './citrus.css';

/** A row of tap-to-toggle chips. */
function Chips<T extends string>(props: {
  items: T[];
  label: (v: T) => string;
  on: (v: T) => boolean;
  onTap: (v: T) => void;
  tone?: (v: T) => string;
  group: string;
}) {
  return (
    <div className="food__picks" role="group" aria-label={props.group}>
      {props.items.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={props.on(v)}
          className={`food__pick ${props.tone?.(v) ?? ''} ${props.on(v) ? 'is-on' : ''}`}
          onClick={() => props.onTap(v)}
        >
          {props.label(v)}
        </button>
      ))}
    </div>
  );
}

const feelTone = (f: MealFeel) => (f === 'good' ? '' : 'food__pick--bad');

/** "How'd it feel?" for a meal already logged: pick any, then Save. */
function FeelAsk({ meal, onClose, lead }: { meal: MealEntry; onClose: () => void; lead: string }) {
  const [picked, setPicked] = useState<MealFeel[]>(meal.feel ?? []);
  return (
    <div className="food__ask" role="group" aria-label={`How did ${meal.name} feel?`}>
      <p className="food__ask-q">
        {lead} <strong>{meal.name}</strong>?
      </p>
      <Chips
        group="How it felt"
        items={FEELS}
        label={(f) => FEEL_LABELS[f]}
        on={(f) => picked.includes(f)}
        onTap={(f) => setPicked((p) => toggleFeel(p, f))}
        tone={feelTone}
      />
      <div className="food__ask-actions">
        <button
          type="button"
          className="btn btn--primary"
          disabled={picked.length === 0}
          onClick={() => {
            void rateMeal(meal.id, picked);
            onClose();
          }}
        >
          Save
        </button>
        <button type="button" className="link-btn food__ask-skip" onClick={onClose}>
          Not now
        </button>
      </div>
    </div>
  );
}

export function FoodCard({ date }: { date: string }) {
  const all = useMealEntries();
  const prefs = useFoodPrefs();
  const logs = useDailyLogs();
  const settings = useSettings();
  const [draft, setDraft] = useState<Draft>(() => freshDraft(slotForHour(new Date().getHours())));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nod, setNod] = useState<{ text: string; entry: MealEntry; savedNew: boolean } | null>(null);
  const [editing, setEditing] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [rerate, setRerate] = useState<string | null>(null);
  const [openNow, setOpenNow] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Check the clock every minute, so "how'd it feel?" shows up an hour after eating.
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
  // Remembers how it was left (saved in food settings).
  const open = openNow ?? prefs?.open ?? false;

  // Days logged before this card existed kept meals in one text box.
  const oldText = meals.length === 0 ? (logs?.find((l) => l.date === date)?.meals.trim() ?? '') : '';

  const setOpen = (v: boolean) => {
    setOpenNow(v);
    void setFoodCardOpen(v);
  };

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  };

  const pickSaved = (name: string) => {
    if (draft.meal === name) return change({ meal: null });
    const s = findSaved(saved, name);
    // A saved meal fills in what was in it last time. Change anything before logging.
    change({
      meal: name,
      isNew: false,
      tags: s?.tags.length ? s.tags : draft.tags,
      grams: s?.proteinGrams ? String(s.proteinGrams) : draft.grams,
    });
  };

  const add = async () => {
    const d = { ...draft, isNew: typing };
    const problem = draftProblem(d);
    if (problem) return setError(problem);
    const name = typing ? matchSaved(d.newText, saved) : d.meal!;
    const proteinGrams = d.tags.includes('protein') ? gramsValue(d.grams) : null;
    setBusy(true);
    try {
      const entry = await logMeal({ date, slot: d.slot, name, tags: d.tags, portion: d.portion, proteinGrams, feel: d.feel });
      const savedNew = await saveMeal({ name, tags: d.tags, proteinGrams }, typing && d.keep);
      setNod({ text: nodText([...meals, entry], savedNew, !!settings?.sickSince), entry, savedNew });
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

  if (all === undefined) return <section className="card food citrus food--loading" aria-hidden="true" />;

  const tagChips = (items: FoodTag[], group: string, tone: string) => (
    <Chips
      group={group}
      items={items}
      label={(t) => TAG_LABELS[t]}
      on={(t) => draft.tags.includes(t)}
      onTap={(t) => change({ tags: toggleTag(draft.tags, t) })}
      tone={() => tone}
    />
  );

  return (
    <section className={open ? 'card food citrus' : 'card food citrus food--closed'} aria-labelledby={`food-${date}`}>
      <div className="food__head">
        <button type="button" className="food__toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <h2 className="card__title" id={`food-${date}`}>
            Food
          </h2>
          <span className="food__chevron" aria-hidden="true" />
        </button>
        <span className="food__summary">{summary(meals)}</span>
      </div>

      {ask && rerate !== ask.id && (
        <FeelAsk
          key={ask.id}
          meal={ask}
          lead="Quick one: how'd you feel after"
          onClose={() => setSkipped((k) => [...k, ask.id])}
        />
      )}

      {!open && (
        <button type="button" className="btn btn--block food__open" onClick={() => setOpen(true)}>
          + Log a meal
        </button>
      )}

      {open && (
        <>
          <div className="food__form">
            <div className="field">
              <span className="field__label">Which meal?</span>
              <Chips
                group="Which meal"
                items={SLOTS}
                label={(s) => SLOT_LABELS[s]}
                on={(s) => draft.slot === s}
                onTap={(s) => change({ slot: s })}
              />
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
                      key={m.name}
                      type="button"
                      className="food__pick food__pick--remove"
                      aria-label={`Take ${m.name} off your saved meals`}
                      onClick={() => {
                        if (draft.meal === m.name) change({ meal: null });
                        if (saved.length === 1) setEditing(false);
                        void unsaveMeal(m.name);
                      }}
                    >
                      {m.name} <CloseIcon size={16} />
                    </button>
                  ))}
                </div>
              )}
              {!editing && saved.length > 0 && (
                <div className="food__picks">
                  {saved.map((m) => (
                    <button
                      key={m.name}
                      type="button"
                      aria-pressed={!typing && draft.meal === m.name}
                      className={`food__pick ${!typing && draft.meal === m.name ? 'is-on' : ''}`}
                      onClick={() => pickSaved(m.name)}
                    >
                      {m.name}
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
                  />
                  <label className="food__keep">
                    <input type="checkbox" checked={draft.keep} onChange={(e) => change({ keep: e.target.checked })} />
                    Save it for next time
                  </label>
                </div>
              )}
            </div>

            <div className="field">
              <span className="field__label">What was in it?</span>
              <span className="food__sub">The good stuff</span>
              {tagChips(GOOD_TAGS, 'The good stuff', 'food__pick--good')}
              <span className="food__sub">Common culprits</span>
              {tagChips(CULPRIT_TAGS, 'Common culprits', 'food__pick--warm')}
            </div>

            {draft.tags.includes('protein') && (
              <div className="field">
                <span className="field__label">
                  Protein grams <span className="food__optional">(optional)</span>
                </span>
                <div className="food__grams">
                  {GRAM_PICKS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={draft.grams === String(g)}
                      className={`food__pick ${draft.grams === String(g) ? 'is-on' : ''}`}
                      onClick={() => change({ grams: draft.grams === String(g) ? '' : String(g) })}
                    >
                      {g}
                    </button>
                  ))}
                  <input
                    className="food__gram-input"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={300}
                    placeholder="Other"
                    aria-label="Protein grams, other amount"
                    value={GRAM_PICKS.map(String).includes(draft.grams) ? '' : draft.grams}
                    onChange={(e) => change({ grams: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="field">
              <span className="field__label">Portion</span>
              <Chips
                group="Portion"
                items={PORTIONS}
                label={(p) => PORTION_LABELS[p]}
                on={(p) => draft.portion === p}
                onTap={(p) => change({ portion: p })}
              />
            </div>

            <div className="field">
              <span className="field__label">How'd it feel? Pick any.</span>
              <div className="food__picks" role="group" aria-label="How it felt">
                {FEELS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={!!draft.feel?.includes(f)}
                    className={`food__pick ${feelTone(f)} ${draft.feel?.includes(f) ? 'is-on' : ''}`}
                    onClick={() => {
                      const next = toggleFeel(draft.feel ?? [], f);
                      change({ feel: next.length ? next : null });
                    }}
                  >
                    {FEEL_LABELS[f]}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={draft.feel === null}
                  className={`food__pick food__pick--warm ${draft.feel === null ? 'is-on' : ''}`}
                  onClick={() => change({ feel: null })}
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
        </>
      )}

      {(open || meals.length > 0) && (
        <div className="food__today">
          <span className="field__label">{date === todayISO() ? 'Today so far' : 'That day'}</span>
          {meals.length === 0 && !oldText && <p className="card__hint food__empty">Nothing yet. First tap is the hardest one.</p>}
          {oldText && <p className="card__hint food__empty">Logged before the update: {oldText}</p>}
          {meals.length > 0 && (
            <ul className="food__list">
              {meals.map((m) => (
                <li key={m.id} className="food__entry">
                  <div className="food__entry-row">
                    <div className="food__entry-text">
                      <span className="food__entry-title">{m.name}</span>
                      <span className="food__entry-sub">
                        {[
                          SLOT_LABELS[m.slot],
                          PORTION_LABELS[m.portion],
                          m.tags.map((t) => TAG_LABELS[t]).join(', '),
                          m.proteinGrams ? `${m.proteinGrams} g protein` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <button
                        type="button"
                        className={`food__tag ${m.feel === null ? 'is-later' : ''} ${feltOff(m.feel) ? 'is-bad' : ''}`}
                        aria-label={`${m.name}: ${feelTag(m.feel)} Tap to change.`}
                        onClick={() => setRerate(rerate === m.id ? null : m.id)}
                      >
                        {feelTag(m.feel)}
                      </button>
                    </div>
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
                  </div>
                  {rerate === m.id && (
                    <FeelAsk meal={m} lead="How'd you feel after" onClose={() => setRerate(null)} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {open && (
        <Link to="/food" className="food__ideas">
          Want ideas? Open the Food tab
        </Link>
      )}
    </section>
  );
}
