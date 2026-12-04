// STOP (DBT): Stop, Take a step back, Observe, Proceed mindfully. One letter per screen.
// Design: claude/mind-skill-stop.md (project).
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { ANCHOR_FEELINGS } from '../calm';
import { STOP_MOVES, STOP_WANTS } from '../ride';
import { logSession } from '../data';
import { CrisisLink, MiniBreath, Options, Ring, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Stage = { at: 'setup' } | { at: 'run'; step: 0 | 1 | 2 | 3 } | { at: 'done'; completed: boolean; sessionId: string | null };

export function Stop({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [feel, setFeel] = useState<string[]>([]);
  const [wants, setWants] = useState<string[]>([]);
  const [what, setWhat] = useState('');
  const [move, setMove] = useState('');
  const started = useRef(0);
  const toggle = (list: string[], set: (v: string[]) => void, x: string) => set(list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('stop', ms, completed, {
      feelings: feel,
      note: what.trim(),
      details: { wants, ...(move ? { move } : {}) },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setFeel([]);
    setWants([]);
    setWhat('');
    setMove('');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    const m = STOP_MOVES.find((x) => x.id === move);
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? "You paused. That's the hard part." : 'Even a few seconds of pause counts.'}
          detail={m ? `Your move: ${m.label.toLowerCase()}.` : 'You gave yourself room to choose.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {move === 'calm' && (
            <Link to="/mind/shelf/calm" className="btn btn--primary btn--block">
              Pick a calm-down skill
            </Link>
          )}
          {move === 'now' && (
            <Link to="/mind/s/solve" state={{ about: what.trim() }} className="btn btn--primary btn--block">
              Make a plan (Solve it)
            </Link>
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const next = () => (step === 3 ? void finish(true) : setStage({ at: 'run', step: (step + 1) as 1 | 2 | 3 }));
    return (
      <>
        <PageHeader title={skill.title} />
        <section className="card" aria-live="polite">
          <div className="mind-run__top">
            <span>Ride it out</span>
            <span className="mind-ace" aria-label={`Step ${step + 1} of 4`}>
              {['S', 'T', 'O', 'P'].map((k, i) => (
                <b key={k} className={i === step ? 'is-on' : i < step ? 'is-past' : ''}>
                  {k}
                </b>
              ))}
            </span>
          </div>
          {step === 0 && (
            <>
              <h2 className="mind-done__head">Stop.</h2>
              <p className="mind-muted">Freeze. Don't act yet. Hands still.</p>
              <Ring seconds={10} vibrate={vibrate} onEnd={() => setStage({ at: 'run', step: 1 })} />
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">Take a step back.</h2>
              <p className="mind-muted">In your body or in your head. One slow breath.</p>
              <MiniBreath vibrate={vibrate} cycles={1} onEnd={() => setStage({ at: 'run', step: 2 })} />
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">Observe.</h2>
              <p className="mind-muted">Just notice. You don't have to do anything about it yet.</p>
              <p className="mind-group">What I feel</p>
              <Options label="What I feel" options={ANCHOR_FEELINGS.map((f) => ({ id: f, label: f }))} value={feel} onPick={(x) => toggle(feel, setFeel, x)} />
              <p className="mind-group">What I want to do</p>
              <Options label="What I want to do" options={STOP_WANTS.map((f) => ({ id: f, label: f }))} value={wants} onPick={(x) => toggle(wants, setWants, x)} />
              <label className="field">
                <span className="field__label">
                  What's actually happening? <span className="mind-muted">Optional</span>
                </span>
                <input className="field__input" value={what} maxLength={300} onChange={(e) => setWhat(e.target.value)} placeholder="Just the facts" />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">Proceed mindfully.</h2>
              <p className="mind-muted">What would make this better, not worse?</p>
              <Options label="Your move" options={STOP_MOVES} value={move ? [move] : []} onPick={(x) => setMove(move === x ? '' : x)} />
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={next}>
              {step === 0 || step === 1 ? 'Skip' : step === 3 ? 'Finish' : 'Next'}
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
          <span className="mind-tag mind-tag--need">Ride it out</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <p className="mind-muted">
          About a minute. <b>S</b>top, <b>T</b>ake a step back, <b>O</b>bserve, <b>P</b>roceed mindfully.
        </p>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => {
            started.current = Date.now();
            setStage({ at: 'run', step: 0 });
          }}
        >
          Start
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
