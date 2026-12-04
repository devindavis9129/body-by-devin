// One recipe, with "Log this" to drop it on Today's Food card.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFoodPrefs, type MealEntry, type MealSlot, type Portion } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { PORTIONS, PORTION_LABELS, SLOTS, SLOT_LABELS, TAG_LABELS, slotForHour } from './food';
import { logMeal, removeMeal, saveMeal, unsaveMeal } from './data';
import { NHLBI_CREDIT, findRecipe, recipeMeta } from './recipes';
import './food-tab.css';
import { useCitrus } from './useCitrus';

export function RecipeScreen() {
  useCitrus();
  const { id } = useParams();
  const r = findRecipe(id);
  const prefs = useFoodPrefs();
  const [slot, setSlot] = useState<MealSlot>(() => slotForHour(new Date().getHours()));
  const [portion, setPortion] = useState<Portion>('regular');
  const [done, setDone] = useState<{ entry: MealEntry; savedNew: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!r) {
    return (
      <>
        <PageHeader title="Recipe" back backTo="/food" />
        <section className="card">
          <p className="card__hint">That recipe isn't here anymore.</p>
          <Link to="/food">Back to Food</Link>
        </section>
      </>
    );
  }

  const log = async () => {
    setError(null);
    try {
      const entry = await logMeal({
        date: todayISO(),
        slot,
        name: r.name,
        tags: r.tags,
        portion,
        proteinGrams: r.proteinGrams,
        feel: null,
      });
      const known = prefs?.savedMeals.some((m) => m.name.toLowerCase() === r.name.toLowerCase());
      const savedNew = await saveMeal({ name: r.name, tags: r.tags, proteinGrams: r.proteinGrams }, !known);
      setDone({ entry, savedNew });
    } catch {
      setError("Couldn't log that. Try again.");
    }
  };

  const undo = async () => {
    if (!done) return;
    setDone(null);
    await removeMeal(done.entry.id);
    if (done.savedNew) await unsaveMeal(done.entry.name);
  };

  return (
    <>
      <PageHeader title={r.name} subtitle={`${SLOT_LABELS[r.slot]} · ${recipeMeta(r)}`} back backTo="/food" />
      <div className="stack">
        <section className="card">
          <dl className="ftab-facts">
            <div>
              <dt>Prep</dt>
              <dd>{r.prepMin} min</dd>
            </div>
            <div>
              <dt>Cook</dt>
              <dd>{r.cookMin ? `${r.cookMin} min` : 'None'}</dd>
            </div>
            <div>
              <dt>Makes</dt>
              <dd>{r.servings}</dd>
            </div>
            <div>
              <dt>Protein</dt>
              <dd>{r.proteinGrams ? `${r.proteinGrams} g` : 'Not listed'}</dd>
            </div>
          </dl>
          <p className="card__hint ftab-hint">Serving: {r.servingSize}. Protein is per serving.</p>
          <ul className="ftab-tags" aria-label="What's in it">
            {r.tags.map((t) => (
              <li key={t} className="chip">
                {TAG_LABELS[t]}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="card__title">Ingredients</h2>
          <ul className="ftab-ingredients">
            {r.ingredients.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="card__title">Steps</h2>
          <ol className="ftab-steps">
            {r.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {r.tip && <p className="card__hint ftab-hint">Tip: {r.tip}</p>}
        </section>

        <section className="card">
          <h2 className="card__title">Ate it?</h2>
          {done ? (
            <div className="ftab-done" role="status">
              <span>
                Logged to Today as {SLOT_LABELS[done.entry.slot]}.{done.savedNew ? ' Saved to your meals too.' : ''} Today
                will ask how it felt in an hour.
              </span>
              <button type="button" className="link-btn" onClick={undo}>
                Undo
              </button>
            </div>
          ) : (
            <>
              <span className="field__label">Which meal?</span>
              <div className="ftab-picks" role="group" aria-label="Which meal">
                {SLOTS.map((s) => (
                  <button key={s} type="button" aria-pressed={slot === s} className={`ftab-pick ${slot === s ? 'is-on' : ''}`} onClick={() => setSlot(s)}>
                    {SLOT_LABELS[s]}
                  </button>
                ))}
              </div>
              <span className="field__label ftab-gap">Portion</span>
              <div className="ftab-picks" role="group" aria-label="Portion">
                {PORTIONS.map((p) => (
                  <button key={p} type="button" aria-pressed={portion === p} className={`ftab-pick ${portion === p ? 'is-on' : ''}`} onClick={() => setPortion(p)}>
                    {PORTION_LABELS[p]}
                  </button>
                ))}
              </div>
              {error && (
                <p className="ftab-error" role="alert">
                  {error}
                </p>
              )}
              <button type="button" className="btn btn--primary btn--block ftab-gap" onClick={log}>
                Log this
              </button>
            </>
          )}
        </section>

        <p className="card__hint ftab-credit">
          {r.cookbook ? (
            <>
              {NHLBI_CREDIT} From <em>{r.cookbook}</em>.{' '}
              <a href={r.url!} target="_blank" rel="noreferrer">
                See the original
              </a>
            </>
          ) : (
            'A Body By Devin basic.'
          )}
        </p>
      </div>
    </>
  );
}
