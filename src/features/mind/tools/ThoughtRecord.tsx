// Thought record (CBT + ACT) with trap-spotting built in, plus the Thinking traps deck.
// Design: claude/mind-skill-thought-record.md (project).
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../../../ui/PageHeader';
import { FACT_FEELINGS, TRAPS, unhookLayers } from '../figure';
import { buzz, logSession, toggleIn } from '../data';
import { useMindPrefs } from '../../../data';
import { CrisisLink, Options, PercentRow, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

const STEPS = ['sit', 'hot', 'trap', 'path', 'work', 'rerate'] as const;
type Stage = { at: 'setup' } | { at: 'run'; i: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function ThoughtRecord({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const state = useLocation().state as { trap?: string; about?: string } | null;
  const [stage, setStage] = useState<Stage>(state?.trap ? { at: 'run', i: 0 } : { at: 'setup' });
  const [sit, setSit] = useState('');
  const [emo, setEmo] = useState('');
  const [hot, setHot] = useState(state?.about ?? '');
  const [b0, setB0] = useState<number | null>(null);
  const [b1, setB1] = useState<number | null>(null);
  const [traps, setTraps] = useState<string[]>(state?.trap ? [state.trap] : []);
  const [shown, setShown] = useState('');
  const [path, setPath] = useState<'' | 'cbt' | 'act'>('');
  const [forIt, setFor] = useState('');
  const [against, setAgainst] = useState('');
  const [bal, setBal] = useState('');
  const [layer, setLayer] = useState(0);
  const [nudge, setNudge] = useState('');
  const started = useRef(0);
  useEffect(() => {
    // Opened straight into the steps (from another skill): start the clock now.
    if (state?.trap && !started.current) started.current = Date.now();
  }, [state]);
  const layers = unhookLayers(hot);

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [
      sit.trim() && `Situation: ${sit.trim()}`,
      hot.trim() && `Hot thought: ${hot.trim()}`,
      forIt.trim() && `For: ${forIt.trim()}`,
      against.trim() && `Against: ${against.trim()}`,
      bal.trim() && `More accurate: ${bal.trim()}`,
    ].filter(Boolean);
    const id = await logSession('tr', ms, completed, {
      feelings: emo ? [emo] : [],
      note: lines.join('\n'),
      details: { traps, ...(path ? { path } : {}), ...(b0 !== null ? { beliefBefore: b0 } : {}), ...(b1 !== null ? { beliefAfter: b1 } : {}) },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setSit('');
    setEmo('');
    setHot('');
    setB0(null);
    setB1(null);
    setTraps([]);
    setShown('');
    setPath('');
    setFor('');
    setAgainst('');
    setBal('');
    setLayer(0);
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    const after = path === 'act' ? layers[2] : bal.trim();
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Thought caught.' : 'Stopping here is okay.'}
          detail={b0 !== null && b1 !== null ? `Believed it: ${b0}% → ${b1}%` : 'Noticing the thought is the first step.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {hot.trim() && (
            <div className="mind-plan">
              <p>
                <b className="mind-key">Thought:</b> {hot.trim()}
              </p>
              {traps.length > 0 && (
                <p>
                  <b className="mind-key">Traps:</b> {traps.join(', ')}
                </p>
              )}
              {after && (
                <p>
                  <b className="mind-key">{path === 'act' ? 'Unhooked:' : 'More accurate:'}</b> {after}
                </p>
              )}
            </div>
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { i } = stage;
    const st = STEPS[i];
    const trap = TRAPS.find((t) => t.name === shown);
    const next = () => {
      if (st === 'path' && !path) {
        setNudge('Pick one to keep going.');
        return;
      }
      setNudge('');
      if (st === 'rerate') void finish(true);
      else setStage({ at: 'run', i: i + 1 });
    };
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${i + 1} of ${STEPS.length}`} />
        <section className="card" aria-live="polite">
          {st === 'sit' && (
            <>
              <h2 className="mind-done__head">What was going on?</h2>
              <p className="mind-muted">Where were you, what was happening? One line is fine.</p>
              <TextLine label="What was going on" value={sit} onChange={setSit} placeholder="Boss asked to meet tomorrow" />
              <p className="mind-group">What did you feel?</p>
              <Options label="What did you feel" options={FACT_FEELINGS.map((x) => ({ id: x, label: x }))} value={emo ? [emo] : []} onPick={(x) => setEmo(emo === x ? '' : x)} />
            </>
          )}
          {st === 'hot' && (
            <>
              <h2 className="mind-done__head">What's the hot thought?</h2>
              <p className="mind-muted">The exact sentence in your head, word for word.</p>
              <TextLine label="The hot thought" value={hot} onChange={setHot} placeholder="I'm going to get fired." />
              <p className="mind-group">How much do you believe it right now?</p>
              <PercentRow label="Belief before" value={b0} onPick={setB0} />
            </>
          )}
          {st === 'trap' && (
            <>
              <h2 className="mind-done__head">Spot the trap</h2>
              <p className="mind-muted">Tap any that fit. Not sure? Tap one to see what it means.</p>
              <p className="mind-bubble">"{hot.trim() || 'Your thought'}"</p>
              <Options
                label="Thinking traps"
                options={TRAPS.map((t) => ({ id: t.name, label: t.name }))}
                value={traps}
                onPick={(x) => {
                  setTraps(toggleIn(traps, x));
                  setShown(x);
                }}
              />
              {trap && (
                <p className="mind-reflect">
                  <b>{trap.name}:</b> {trap.def} <b>Try:</b> {trap.tryLine}
                </p>
              )}
            </>
          )}
          {st === 'path' && (
            <>
              <h2 className="mind-done__head">Challenge it, or unhook from it?</h2>
              <p className="mind-muted">Both work. Pick what fits right now.</p>
              <Options
                label="Challenge or unhook"
                options={[
                  { id: 'cbt', label: 'Challenge it (CBT)', sub: 'Weigh the evidence and find a more accurate thought' },
                  { id: 'act', label: 'Unhook from it (ACT)', sub: 'Step back and see it as just a thought' },
                ]}
                value={path ? [path] : []}
                onPick={(x) => {
                  setPath(x as 'cbt' | 'act');
                  setNudge('');
                }}
              />
              <p className="mind-ack">{nudge}</p>
            </>
          )}
          {st === 'work' && path === 'act' && (
            <>
              <h2 className="mind-done__head">Unhook from it</h2>
              <p className="mind-muted">{layer < 2 ? 'Read it slowly. Then tap "Step back."' : "It's still there. It's just a thought you're having, not a fact."}</p>
              <p className={`mind-bubble mind-bubble--${layer}`}>"{layers[layer]}"</p>
              {layer < 2 && (
                <button
                  type="button"
                  className="btn btn--block"
                  onClick={() => {
                    setLayer(layer + 1);
                    buzz(vibrate);
                  }}
                >
                  Step back
                </button>
              )}
            </>
          )}
          {st === 'work' && path === 'cbt' && (
            <>
              <h2 className="mind-done__head">Challenge it</h2>
              <p className="mind-muted">"{hot.trim()}"</p>
              <TextLine label="Evidence for it" value={forIt} onChange={setFor} placeholder="What actually supports it" />
              <TextLine label="Evidence against it" value={against} onChange={setAgainst} placeholder="What doesn't fit, what you'd be missing" />
              {traps.length > 0 && (
                <p className="mind-muted mind-small">
                  Trap you spotted:{' '}
                  {traps
                    .map((t) => {
                      const x = TRAPS.find((y) => y.name === t);
                      return x ? `${t} (try: ${x.tryLine})` : t;
                    })
                    .join('; ')}
                </p>
              )}
              <TextLine label="A more accurate thought" value={bal} onChange={setBal} placeholder="She wants to talk. I don't know what about yet." />
            </>
          )}
          {st === 'rerate' && (
            <>
              <h2 className="mind-done__head">How much do you believe it now?</h2>
              <p className="mind-muted">"{hot.trim()}"</p>
              <PercentRow label="Belief now" value={b1} onPick={setB1} />
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={next}>
              {st === 'rerate' ? 'Finish' : 'Next'}
            </button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title={skill.title} subtitle={skill.blurb} back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <div className="mind-tags">
          <span className="mind-tag mind-tag--need">Figure out what happened</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <p className="mind-muted">Catch one hot thought, spot the trap, then challenge it or unhook from it.</p>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => {
            started.current = Date.now();
            setStage({ at: 'run', i: 0 });
          }}
        >
          Start
        </button>
        <Link to="/mind/s/traps" className="btn btn--block">
          Learn the thinking traps first
        </Link>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

/** The thinking traps deck: learn, not log. Swipe, or use the buttons or arrow keys. */
export function TrapsDeck({ skill }: ToolProps) {
  const deck = useRef<HTMLDivElement>(null);
  const go = (d: number) => deck.current?.scrollBy({ left: d * deck.current.clientWidth, behavior: 'smooth' });
  return (
    <>
      <PageHeader title={skill.title} subtitle="10 cards. Swipe or use the arrows." back backTo={`/mind/shelf/${skill.shelf}`} />
      <div
        className="mind-deck"
        ref={deck}
        tabIndex={0}
        aria-label="Thinking traps cards"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
      >
        {TRAPS.map((t, i) => (
          <article key={t.name} className="card mind-trap">
            <small className="mind-muted">{i + 1} of 10</small>
            <h2 className="mind-done__head">{t.name}</h2>
            <p>{t.def}</p>
            <p className="mind-bubble">"{t.example}"</p>
            <p>
              <b className="mind-key">Try:</b> {t.tryLine}
            </p>
            <Link to="/mind/s/tr" state={{ trap: t.name }} className="btn btn--block">
              Use in a thought record
            </Link>
          </article>
        ))}
      </div>
      <div className="mind-ctrl">
        <button type="button" className="btn" onClick={() => go(-1)}>
          Previous
        </button>
        <button type="button" className="btn" onClick={() => go(1)}>
          Next
        </button>
      </div>
      <section className="card">
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
