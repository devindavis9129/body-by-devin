// Food tab home: recipes (with a culprit filter), saved meals link, and
// anti-bloat habits from NIH.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFoodPrefs, useMealEntries, type FoodTag, type MealSlot } from '../../data';
import { todayISO } from '../../lib/dates';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { roughTags } from '../trends/foodPatterns';
import { CULPRIT_TAGS, SLOTS, SLOT_LABELS, TAG_LABELS, toggleTag } from './food';
import { setAvoid } from './data';
import { RECIPES, filterRecipes, recipeMeta } from './recipes';
import './food-tab.css';
import { useCitrus } from './useCitrus';

const NIDDK = 'https://www.niddk.nih.gov/health-information/digestive-diseases/gas-digestive-tract/treatment';
const NIDDK_DOCTOR = 'https://www.niddk.nih.gov/health-information/digestive-diseases/gas-digestive-tract/symptoms-causes';

// Paraphrased from NIDDK (NIH), "Treatment for Gas in the Digestive Tract".
const HABITS = [
  'Eat slower, sitting down, not on the run.',
  'Skip gum, hard candy, straws, and fizzy drinks. They all add swallowed air.',
  "Try not to talk while you're chewing.",
  'Go for smaller meals more often instead of a few big ones.',
  'Notice the usual gassy foods: beans, lentils, broccoli, cauliflower, kale.',
  'Watch sugar-free candy and gum. Sweeteners ending in "-ol" are common gas makers.',
  'Lactose (milk) and fructose can be culprits for some people.',
];

export function FoodHome() {
  useCitrus();
  const prefs = useFoodPrefs();
  const meals = useMealEntries();
  const [slot, setSlot] = useState<'all' | MealSlot>('all');
  const avoid = prefs?.avoid ?? [];
  const rough = useMemo(() => (meals ? roughTags(meals, todayISO()) : []), [meals]);
  const list = filterRecipes(RECIPES, slot, avoid);
  const saved = prefs?.savedMeals.length ?? 0;

  return (
    <>
      <PageHeader title="Food" subtitle="Recipes, your meals, and what helps" />
      <div className="stack">
        <section className="card">
          <h2 className="card__title">Recipes</h2>
          <div className="ftab-picks" role="group" aria-label="Which meal">
            {(['all', ...SLOTS] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={slot === s}
                className={`ftab-pick ${slot === s ? 'is-on' : ''}`}
                onClick={() => setSlot(s)}
              >
                {s === 'all' ? 'All' : SLOT_LABELS[s]}
              </button>
            ))}
          </div>

          <div className="ftab-avoid">
            <div className="ftab-avoid__head">
              <span className="field__label">Skip recipes with</span>
              {rough.length > 0 && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setAvoid([...new Set([...avoid, ...rough])])}
                >
                  Use my Trends
                </button>
              )}
            </div>
            <div className="ftab-picks" role="group" aria-label="Skip recipes with">
              {CULPRIT_TAGS.map((t: FoodTag) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={avoid.includes(t)}
                  className={`ftab-pick ftab-pick--small ${avoid.includes(t) ? 'is-avoid' : ''} ${rough.includes(t) ? 'is-rough' : ''}`}
                  onClick={() => setAvoid(toggleTag(avoid, t))}
                >
                  {TAG_LABELS[t]}
                </button>
              ))}
            </div>
            <p className="card__hint ftab-hint">
              {rough.length > 0
                ? `Trends says these have been sitting rough: ${rough.map((t) => TAG_LABELS[t]).join(', ')}.`
                : 'Nothing flagged by Trends yet. Tap any culprit to skip it.'}
            </p>
          </div>

          {list.length === 0 ? (
            <p className="card__hint ftab-hint">No recipes left with those skipped. Unskip something above.</p>
          ) : (
            <ul className="ftab-list">
              {list.map((r) => (
                <li key={r.id}>
                  <Link to={`/food/r/${r.id}`} className="ftab-row">
                    <span className="ftab-row__text">
                      <span className="ftab-row__title">{r.name}</span>
                      <span className="ftab-row__sub">
                        {SLOT_LABELS[r.slot]} · {recipeMeta(r)}
                        {r.proteinGrams ? ` · ${r.proteinGrams} g protein` : ''}
                      </span>
                    </span>
                    <ChevronRightIcon />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <Link to="/food/saved" className="ftab-row ftab-row--plain">
            <span className="ftab-row__text">
              <span className="card__title ftab-flat">My saved meals</span>
              <span className="ftab-row__sub">
                {saved === 0 ? 'Meals you save on Today show up here.' : `${saved} saved. Rename, fix tags, or remove.`}
              </span>
            </span>
            <ChevronRightIcon />
          </Link>
        </section>

        <section className="card">
          <details className="ftab-habits">
            <summary>
              <span className="card__title ftab-flat">Habits that help with bloating</span>
            </summary>
            <ul>
              {HABITS.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <p className="card__hint">
              Talk with a doctor if gas bothers you, changes suddenly, or comes with belly pain, constipation, diarrhea, or
              weight loss.
            </p>
            <p className="card__hint ftab-source">
              Source: NIDDK, National Institutes of Health.{' '}
              <a href={NIDDK} target="_blank" rel="noreferrer">
                Treatment
              </a>{' '}
              ·{' '}
              <a href={NIDDK_DOCTOR} target="_blank" rel="noreferrer">
                When to see a doctor
              </a>
            </p>
          </details>
        </section>
      </div>
    </>
  );
}
