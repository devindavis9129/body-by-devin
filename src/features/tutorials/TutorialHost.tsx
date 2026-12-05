import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { data, useSettings } from '../../data';
import { pendingTutorial, type Tutorial, type TutorialStep } from './tutorials';
import './tutorials.css';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const findTarget = (t?: string) =>
  t ? document.querySelector<HTMLElement>(`[data-tutorial="${t}"]`) : null;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Where the highlight goes, kept inside the visible screen (above the nav). */
function measure(el: HTMLElement): Box {
  const r = el.getBoundingClientRect();
  const pad = 6;
  const navH = document.querySelector('.bottom-nav')?.getBoundingClientRect().height ?? 64;
  const top = Math.max(8, r.top - pad);
  const bottom = Math.min(window.innerHeight - navH - 8, r.bottom + pad);
  const left = Math.max(8, r.left - pad);
  const right = Math.min(window.innerWidth - 8, r.right + pad);
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

/**
 * Shows a tab's first-time tutorial the first time that tab is opened.
 * Mounted once in the app shell. Setup flows (goals, quotes, PIN, Mind
 * starter) all happen on other screens, so this never stacks on them.
 */
export function TutorialHost() {
  const { pathname } = useLocation();
  const settings = useSettings();
  const [active, setActive] = useState<{ tutorial: Tutorial; steps: TutorialStep[] } | null>(null);

  useEffect(() => {
    setActive(null);
    if (!settings) return;
    const t = pendingTutorial(pathname, settings.tutorialsSeen ?? {});
    if (!t) return;
    // Give the screen a moment to draw so the spotlight can find its targets.
    const id = window.setTimeout(() => {
      if (t.kind === 'card') return setActive({ tutorial: t, steps: t.steps });
      const steps = t.steps.filter((s) => findTarget(s.target));
      // Nothing to point at: show the words as a plain card instead.
      setActive({ tutorial: steps.length ? t : { ...t, kind: 'card' }, steps: steps.length ? steps : t.steps });
    }, 450);
    return () => window.clearTimeout(id);
    // Only re-check when the tab or the seen list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, settings?.tutorialsSeen]);

  const finish = useCallback(
    async (id: string) => {
      setActive(null);
      const current = await data.getSettings();
      await data.updateSettings({
        tutorialsSeen: { ...(current.tutorialsSeen ?? {}), [id]: new Date().toISOString() },
      });
    },
    [],
  );

  if (!active) return null;
  const { tutorial, steps } = active;
  return tutorial.kind === 'card' ? (
    <TutorialCard text={steps.map((s) => s.text)} onDone={() => finish(tutorial.id)} />
  ) : (
    <Spotlight steps={steps} onDone={() => finish(tutorial.id)} />
  );
}

function TutorialCard({ text, onDone }: { text: string[]; onDone: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);
  return (
    <div className="tut-dim" role="dialog" aria-modal="true" aria-label="Quick tour">
      <div className="tut-card tut-card--center">
        {text.map((t) => (
          <p key={t} className="tut-text">
            {t}
          </p>
        ))}
        <div className="tut-actions">
          <span />
          <button ref={btn} type="button" className="btn btn--primary" onClick={onDone}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

function Spotlight({ steps, onDone }: { steps: TutorialStep[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  useLayoutEffect(() => {
    const el = findTarget(step.target);
    if (!el) {
      // It disappeared since we started: move on quietly.
      if (last) onDone();
      else setI((n) => n + 1);
      return;
    }
    setBox(null);
    const tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
    el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
    const update = () => setBox(measure(el));
    const settle = window.setTimeout(update, reduceMotion() ? 0 : 380);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
    };
  }, [step, last, onDone]);

  useEffect(() => {
    if (box) btn.current?.focus();
  }, [box]);

  // Card sits in whichever half of the screen the highlight isn't in.
  const cardLow = !box || box.top + box.height / 2 < window.innerHeight / 2;

  return (
    <div className="tut-layer" role="dialog" aria-modal="true" aria-label="Quick tour">
      {box ? (
        <div
          className="tut-hole"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ) : (
        <div className="tut-dim tut-dim--plain" />
      )}
      <div className={`tut-card ${cardLow ? 'tut-card--low' : 'tut-card--high'}`}>
        <p className="tut-text">{step.text}</p>
        <div className="tut-actions">
          {last ? (
            <span />
          ) : (
            <button type="button" className="tut-skip" onClick={onDone}>
              Skip
            </button>
          )}
          {steps.length > 1 && (
            <span className="tut-dots" aria-label={`Step ${i + 1} of ${steps.length}`}>
              {steps.map((s, n) => (
                <span key={s.text} className={n === i ? 'is-on' : ''} />
              ))}
            </span>
          )}
          <button
            ref={btn}
            type="button"
            className="btn btn--primary"
            onClick={() => (last ? onDone() : setI(i + 1))}
          >
            {last ? 'Got it' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
