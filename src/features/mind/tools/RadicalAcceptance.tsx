// Radical acceptance (DBT): "this is real" plus "now what?". Five steps.
// Design: claude/mind-skill-radical-acceptance.md (project).
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { RA_HURT, RA_STATEMENTS, RA_WHAT } from '../ride';
import { buzz, logSession } from '../data';
import { CrisisLink, DvHotline, Options, Ring, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Change = '' | 'yes' | 'partly' | 'no';
type Stage = { at: 'setup' } | { at: 'run'; step: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function RadicalAcceptance({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [what, setWhat] = useState('');
  const [name, setName] = useState('');
  const [change, setChange] = useState<Change>('');
  const [stmt, setStmt] = useState('');
  const [own, setOwn] = useState('');
  const [turns, setTurns] = useState(0);
  const [fade, setFade] = useState(false);
  const started = useRef(0);
  const statement = own.trim() || stmt || 'It is what it is, even if I hate it.';

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('ra', ms, completed, {
      note: name.trim(),
      details: { ...(what ? { what } : {}), ...(change ? { change } : {}), ...(own.trim() || stmt ? { statement: own.trim() ? 'own' : stmt } : {}), turns },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setWhat('');
    setName('');
    setChange('');
    setStmt('');
    setOwn('');
    setTurns(0);
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'This is real. Now what?' : 'Even starting to accept it counts.'}
          detail={own.trim() || stmt ? `"${statement}"` : 'Acceptance is a practice. Come back anytime.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {what === RA_HURT && <DvHotline />}
          {change === 'partly' && stage.completed && (
            <Link to="/mind/s/solve" state={{ about: name.trim() }} className="btn btn--primary btn--block">
              Solve the part you can change
            </Link>
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const go = (n: number) => setStage({ at: 'run', step: n });
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${Math.min(step + 1, 5)} of 5`} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">What are you fighting?</h2>
              <p className="mind-muted">Pick what fits.</p>
              <Options label="What are you fighting" options={RA_WHAT.map((x) => ({ id: x, label: x }))} value={what ? [what] : []} onPick={(x) => setWhat(what === x ? '' : x)} />
              {what === RA_HURT && <DvHotline />}
              <label className="field">
                <span className="field__label">
                  Name it <span className="mind-muted">Optional</span>
                </span>
                <input className="field__input" value={name} maxLength={300} onChange={(e) => setName(e.target.value)} placeholder="One line" />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">Can you change it right now?</h2>
              <p className="mind-muted">Be honest. There are no wrong answers.</p>
              <Options
                label="Can you change it"
                options={[{ id: 'yes', label: 'Yes' }, { id: 'partly', label: 'Partly' }, { id: 'no', label: 'No' }]}
                value={change ? [change] : []}
                onPick={(x) => setChange(x as Change)}
              />
              {change === 'yes' && (
                <>
                  <p className="mind-reflect">Then this is a problem to solve, not just accept. Let's make a plan.</p>
                  <Link to="/mind/s/solve" state={{ about: name.trim() }} className="btn btn--primary btn--block">
                    Solve it
                  </Link>
                </>
              )}
              {change === 'partly' && <p className="mind-reflect">Let's accept the part you can't change first. Then we'll make a plan for the rest.</p>}
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">Say it to yourself</h2>
              <p className="mind-muted">Pick one, or write your own.</p>
              <Options label="Pick one" options={RA_STATEMENTS.map((x) => ({ id: x, label: x }))} value={stmt ? [stmt] : []} onPick={(x) => setStmt(stmt === x ? '' : x)} />
              <label className="field">
                <span className="field__label">Or your own words</span>
                <input className="field__input" value={own} maxLength={200} onChange={(e) => setOwn(e.target.value)} />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">Let your body follow</h2>
              <p className="mind-muted">Unclench your hands. Palms up on your lap. Let your face soften.</p>
              <Ring seconds={30} vibrate={vibrate} onEnd={() => go(4)} />
            </>
          )}
          {step === 4 && (
            <>
              <h2 className="mind-done__head">Still fighting it?</h2>
              <p className="mind-muted">That's normal. Acceptance is a choice you make again and again.</p>
              <p className={`mind-say-big mind-fade${fade ? ' is-out' : ''}`}>"{statement}"</p>
              <button
                type="button"
                className="btn btn--block"
                onClick={() => {
                  setTurns(turns + 1);
                  buzz(vibrate);
                  setFade(true);
                  window.setTimeout(() => setFade(false), 150);
                }}
              >
                Turn my mind again
              </button>
              <p className="mind-ack">{turns ? `Turned ${turns} time${turns === 1 ? '' : 's'}. Every turn counts.` : ''}</p>
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={() => (step === 4 ? void finish(true) : go(step + 1))}>
              {step === 4 ? 'Finish' : step === 3 ? 'Skip' : 'Next'}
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
        <p className="mind-reflect">Acceptance isn't approval and it isn't giving up. It's "this is real" plus "now what?"</p>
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
