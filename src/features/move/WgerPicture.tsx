// A wger picture for a move's "How to", with the photographer's credit.
// The first match is a guess: "Wrong picture?" lets you pick another or none,
// and the choice is remembered for that move.
import { useEffect, useState } from 'react';
import { data, useMovementPrefs } from '../../data';
import { wger, type WgerExercise } from '../../services/wger';
import { wgerTerm, type Move } from './library';
import { chooseMatch, mainImage, withPictures } from './wgerPicture';

type Load = { state: 'loading' } | { state: 'offline' } | { state: 'ok'; results: WgerExercise[] };

export function WgerPicture({ move }: { move: Move }) {
  const prefs = useMovementPrefs();
  const pick = prefs?.wgerPicks?.[move.id];
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const results = await wger.searchExercises(wgerTerm(move), { limit: 12 });
        // A picked exercise may not be in today's search results; fetch it directly.
        if (pick && !results.some((r) => r.id === pick)) {
          results.unshift(await wger.getExercise(pick));
        }
        if (active) setLoad({ state: 'ok', results });
      } catch {
        if (active) setLoad({ state: 'offline' });
      }
    })();
    return () => {
      active = false;
    };
  }, [move, pick]);

  const savePick = async (id: number | null) => {
    const picks = { ...(prefs?.wgerPicks ?? {}) };
    if (id === null) delete picks[move.id];
    else picks[move.id] = id;
    await data.saveMovementPrefs({ wgerPicks: picks });
    setChoosing(false);
  };

  if (prefs === undefined || load.state === 'loading') return <p className="wger-note">Looking for a picture...</p>;
  if (load.state === 'offline') return <p className="wger-note">Pictures need internet the first time.</p>;

  const shown = chooseMatch(load.results, pick);
  const options = withPictures(load.results);
  const img = shown ? mainImage(shown) : null;

  return (
    <div className="wger">
      {shown && img ? (
        <figure className="wger-fig">
          <img src={img.url} alt={`${shown.name}, from wger`} loading="lazy" />
          <figcaption>
            {shown.name} · {img.credit} ·{' '}
            <a href={shown.sourceUrl} target="_blank" rel="noreferrer">
              wger.de
            </a>
          </figcaption>
        </figure>
      ) : (
        <p className="wger-note">{pick === 0 ? 'No picture for this one.' : 'No picture found on wger.'}</p>
      )}

      {options.length > 0 && (
        <button type="button" className="link-btn" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          {choosing ? 'Close' : shown ? 'Wrong picture?' : 'Pick a picture'}
        </button>
      )}
      {choosing && (
        <div className="wger-pick" role="group" aria-label="Pick a picture">
          <ul>
            {options.map((ex) => (
              <li key={ex.id}>
                <button
                  type="button"
                  className={`wger-opt ${shown?.id === ex.id ? 'is-on' : ''}`}
                  aria-pressed={shown?.id === ex.id}
                  onClick={() => savePick(ex.id)}
                >
                  <img src={mainImage(ex).url} alt="" loading="lazy" />
                  <span>{ex.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="move-actions">
            <button type="button" className="btn" onClick={() => savePick(0)}>
              No picture
            </button>
            {pick !== undefined && (
              <button type="button" className="btn" onClick={() => savePick(null)}>
                Back to the first match
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
