// Food tab: edit saved meals (rename, tags, grams, remove).
// Changes affect future one-tap logging only; meals already logged stay as they were.
import { useState } from 'react';
import { useFoodPrefs, type FoodTag, type SavedMeal } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { CULPRIT_TAGS, GOOD_TAGS, TAG_LABELS, gramsValue, toggleTag } from './food';
import { unsaveMeal, updateSavedMeal } from './data';
import './food-tab.css';
import { useCitrus } from './useCitrus';

function Editor({ meal, onClose }: { meal: SavedMeal; onClose: () => void }) {
  const [name, setName] = useState(meal.name);
  const [tags, setTags] = useState<FoodTag[]>(meal.tags);
  const [grams, setGrams] = useState(meal.proteinGrams ? String(meal.proteinGrams) : '');
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const save = async () => {
    if (grams.trim() && !gramsValue(grams)) return setError('Protein grams should be a number from 1 to 300.');
    const problem = await updateSavedMeal(meal.name, {
      name,
      tags,
      proteinGrams: tags.includes('protein') ? gramsValue(grams) : null,
    });
    if (problem) setError(problem);
    else onClose();
  };

  const chips = (items: FoodTag[], label: string) => (
    <div className="ftab-picks" role="group" aria-label={label}>
      {items.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={tags.includes(t)}
          className={`ftab-pick ftab-pick--small ${GOOD_TAGS.includes(t) ? 'ftab-pick--good' : ''} ${tags.includes(t) ? 'is-on' : ''}`}
          onClick={() => setTags(toggleTag(tags, t))}
        >
          {TAG_LABELS[t]}
        </button>
      ))}
    </div>
  );

  return (
    <div className="ftab-editor">
      <label className="field">
        <span className="field__label">Name</span>
        <input className="ftab-input" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <span className="field__label">The good stuff</span>
      {chips(GOOD_TAGS, 'The good stuff')}
      <span className="field__label">Common culprits</span>
      {chips(CULPRIT_TAGS, 'Common culprits')}
      {tags.includes('protein') && (
        <label className="field">
          <span className="field__label">Protein grams (optional)</span>
          <input
            className="ftab-input ftab-input--short"
            type="number"
            inputMode="numeric"
            min={1}
            max={300}
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
          />
        </label>
      )}
      {error && (
        <p className="ftab-error" role="alert">
          {error}
        </p>
      )}
      <div className="ftab-editor__actions">
        <button type="button" className="btn btn--primary" onClick={save}>
          Save
        </button>
        <button type="button" className="link-btn" onClick={onClose}>
          Cancel
        </button>
        {confirm ? (
          <button type="button" className="link-btn ftab-danger" onClick={() => void unsaveMeal(meal.name).then(onClose)}>
            Yes, remove it
          </button>
        ) : (
          <button type="button" className="link-btn ftab-danger" onClick={() => setConfirm(true)}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

export function SavedMealsScreen() {
  useCitrus();
  const prefs = useFoodPrefs();
  const [open, setOpen] = useState<string | null>(null);
  const saved = prefs?.savedMeals ?? [];

  return (
    <>
      <PageHeader title="My saved meals" subtitle="Changes apply next time you log" back backTo="/food" />
      <div className="stack">
        {saved.length === 0 ? (
          <section className="card">
            <p className="card__hint">
              Nothing saved yet. Log a meal on Today with "Save it for next time" on, or tap Log this on a recipe.
            </p>
          </section>
        ) : (
          <section className="card">
            <ul className="ftab-list">
              {saved.map((m) => (
                <li key={m.name} className="ftab-saved">
                  <button
                    type="button"
                    className="ftab-row ftab-row--button"
                    aria-expanded={open === m.name}
                    onClick={() => setOpen(open === m.name ? null : m.name)}
                  >
                    <span className="ftab-row__text">
                      <span className="ftab-row__title">{m.name}</span>
                      <span className="ftab-row__sub">
                        {[m.tags.map((t) => TAG_LABELS[t]).join(', ') || 'No tags yet', m.proteinGrams ? `${m.proteinGrams} g protein` : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="ftab-edit">{open === m.name ? 'Close' : 'Edit'}</span>
                  </button>
                  {open === m.name && <Editor key={m.name} meal={m} onClose={() => setOpen(null)} />}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
