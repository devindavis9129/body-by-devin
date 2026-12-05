// Solve it: problem solving with values. Six steps, then a plan card.
// Opened on its own, or from Radical acceptance, STOP, Check the facts, and Chain analysis
// (they pass a starting line as router state `about`). Design: claude/mind-skill-solve-it.md (project).
import { CheckBack } from '../CheckBack';
import { inDaysAt9 } from '../checkBackTimes';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../../../ui/PageHeader';
import { SOLVE_STARTERS, SOLVE_TYPES, SOLVE_WHEN, VALUES, involvesSomeone, solveScore, type SolveOption } from '../figure';
import { BUILT_SKILLS } from '../skills';
import { logSession, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Stage = { at: 'setup' } | { at: 'run'; step: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function Solve({ skill }: ToolProps) {
  const about = (useLocation().state as { about?: string } | null)?.about ?? '';
  const [stage, setStage] = useState<Stage>(about ? { at: 'run', step: 0 } : { at: 'setup' });
  const [what, setWhat] = useState(about);
  const [type, setType] = useState('');
  const [want, setWant] = useState('');
  const [vals, setVals] = useState<string[]>([]);
  const [ownVal, setOwnVal] = useState('');
  const [opts, setOpts] = useState<SolveOption[]>([]);
  const [add, setAdd] = useState('');
  const [pick, setPick] = useState(-1);
  const [first, setFirst] = useState('');
  const [when, setWhen] = useState('Today');
  const started = useRef(0);
  useEffect(() => {
    // Opened straight into the steps (from another skill): start the clock now.
    if (about && !started.current) started.current = Date.now();
  }, [about]);

  const ranked = opts.map((o, i) => ({ ...o, i })).sort((a, b) => solveScore(b) - solveScore(a));
  const chosen = pick >= 0 ? opts[pick] : undefined;

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [
      what.trim() && `Problem: ${what.trim()}`,
      want.trim() && `Want: ${want.trim()}`,
      chosen && `Doing: ${chosen.text}`,
      first.trim() && `First step: ${first.trim()}`,
      chosen && `When: ${when}`,
    ].filter(Boolean);
    const id = await logSession('solve', ms, completed, {
      note: lines.join('\n'),
      details: { ...(type ? { type } : {}), values: vals, options: opts.length, ...(chosen ? { when, fitsValues: chosen.values === 'yes' } : {}) },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const addOpt = (t: string) => {
    const text = t.trim();
    if (text && !opts.some((o) => o.text === text)) setOpts([...opts, { text, effort: '', payoff: '', values: '' }]);
  };
  const reset = () => {
    setWhat('');
    setType('');
    setWant('');
    setVals([]);
    setOpts([]);
    setPick(-1);
    setFirst('');
    setWhen('Today');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    const row = (k: string, v: string) =>
      v ? (
        <p>
          <b className="mind-key">{k}</b> {v}
        </p>
      ) : null;
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={chosen ? 'Your plan' : 'Stopping here is okay.'}
          detail={chosen ? 'Saved.' : 'Come back to it when you can.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {chosen && (
            <div className="mind-plan">
              {row('Problem:', what.trim())}
              {row('Want:', want.trim())}
              {row('Doing:', chosen.text)}
              {row('First step:', first.trim())}
              {row('When:', when)}
              {row('Moves you toward:', vals.join(', '))}
            </div>
          )}
          {chosen && (
            <>
              <CheckBack
                prompt="Check how it went?"
                options={[{ label: 'Tomorrow', at: inDaysAt9(1) }, { label: 'In 3 days', at: inDaysAt9(3) }, { label: 'Next week', at: inDaysAt9(7) }]}
                title="Did your plan work?"
                body="If not, tweak it or try your next option."
                link="/mind/s/solve"
                source="mind:solve"
              />
              <p className="mind-muted mind-small">If it doesn't work, come back and try your next option.</p>
            </>
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const go = (n: number) => setStage({ at: 'run', step: n });
    const lastLabel = chosen?.values === 'no' ? 'Yes, still the move' : 'Make my plan';
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${step + 1} of 6`} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">This is hard, AND you can do something about it.</h2>
              <p className="mind-muted">Both are true. Let's take it one piece at a time.</p>
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">Pin it down</h2>
              <p className="mind-muted">What exactly can change? Keep it to one line.</p>
              <TextLine label="The problem" value={what} onChange={setWhat} placeholder="Roommate keeps leaving dishes" />
              <Options label="What kind" options={SOLVE_TYPES.map((x) => ({ id: x, label: x }))} value={type ? [type] : []} onPick={(x) => setType(type === x ? '' : x)} />
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">What do you want instead?</h2>
              <p className="mind-muted">If this went better, what would it look like?</p>
              <TextLine label="I want" value={want} onChange={setWant} placeholder="Dishes done by the end of the night" />
              <p className="mind-group">
                What matters to you here? <span className="mind-muted">Optional</span>
              </p>
              <Options label="What matters" options={[...new Set([...VALUES, ...vals])].map((v) => ({ id: v, label: v }))} value={vals} onPick={(v) => setVals(toggleIn(vals, v))} />
              <div className="mind-addrow">
                <input className="input" value={ownVal} maxLength={40} onChange={(e) => setOwnVal(e.target.value)} placeholder="Your own" aria-label="Add your own value" />
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const v = ownVal.trim();
                    if (v && !vals.includes(v)) setVals([...vals, v]);
                    setOwnVal('');
                  }}
                >
                  Add
                </button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">List every option</h2>
              <p className="mind-muted">Even bad ones. No judging yet.</p>
              <Options label="Starter options" options={SOLVE_STARTERS.filter((x) => !opts.some((o) => o.text === x)).map((x) => ({ id: x, label: `+ ${x}` }))} value={[]} onPick={addOpt} />
              <div className="mind-addrow">
                <input
                  className="input"
                  value={add}
                  maxLength={120}
                  onChange={(e) => setAdd(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      addOpt(add);
                      setAdd('');
                    }
                  }}
                  placeholder="Type your own"
                  aria-label="Add your own option"
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    addOpt(add);
                    setAdd('');
                  }}
                >
                  Add
                </button>
              </div>
              {opts.length ? (
                <ul className="mind-list">
                  {opts.map((o, i) => (
                    <li key={o.text}>
                      <span>{o.text}</span>
                      <button type="button" className="link-btn" aria-label={`Remove ${o.text}`} onClick={() => setOpts(opts.filter((_, j) => j !== i))}>
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mind-muted mind-small">No options yet.</p>
              )}
            </>
          )}
          {step === 4 && (
            <>
              <h2 className="mind-done__head">Quick sort</h2>
              <p className="mind-muted">How hard, how much it would help, and does it fit what matters to you?</p>
              {opts.length === 0 && <p className="mind-muted">Go back and add a couple of options first.</p>}
              {opts.map((o, i) => {
                const set = (patch: Partial<SolveOption>) => setOpts(opts.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={o.text} className="mind-sort">
                    <p className="mind-group">{o.text}</p>
                    <Options label={`${o.text}: effort`} options={[{ id: 'easy', label: 'Easy' }, { id: 'hard', label: 'Hard' }]} value={o.effort ? [o.effort] : []} onPick={(v) => set({ effort: o.effort === v ? '' : (v as SolveOption['effort']) })} />
                    <Options label={`${o.text}: payoff`} options={[{ id: 'little', label: 'Helps a little' }, { id: 'lot', label: 'Helps a lot' }]} value={o.payoff ? [o.payoff] : []} onPick={(v) => set({ payoff: o.payoff === v ? '' : (v as SolveOption['payoff']) })} />
                    <Options label={`${o.text}: values`} options={[{ id: 'yes', label: 'Fits my values' }, { id: 'no', label: 'Not really my values' }]} value={o.values ? [o.values] : []} onPick={(v) => set({ values: o.values === v ? '' : (v as SolveOption['values']) })} />
                  </div>
                );
              })}
            </>
          )}
          {step === 5 && (
            <>
              <h2 className="mind-done__head">Pick one and a first step</h2>
              <p className="mind-muted">Best bets are at the top.</p>
              <Options
                label="Pick one"
                options={ranked.map((o) => ({
                  id: String(o.i),
                  label: o.text,
                  sub:
                    [o.effort && (o.effort === 'easy' ? 'Easy' : 'Hard'), o.payoff && (o.payoff === 'lot' ? 'Helps a lot' : 'Helps a little'), o.values && (o.values === 'yes' ? 'Fits my values' : 'Not really my values')]
                      .filter(Boolean)
                      .join(' · ') || 'Not sorted',
                }))}
                value={pick >= 0 ? [String(pick)] : []}
                onPick={(id) => setPick(Number(id))}
              />
              <TextLine label="Smallest first move?" value={first} onChange={setFirst} placeholder="Text them tonight to find a time to talk" />
              <p className="mind-group">When?</p>
              <Options label="When" options={SOLVE_WHEN.map((x) => ({ id: x, label: x }))} value={[when]} onPick={setWhen} />
              {chosen?.values === 'no' && (
                <p className="mind-reflect">This one doesn't fit what matters to you{vals.length ? ` (${vals.join(', ')})` : ''}. Still the move?</p>
              )}
              {chosen && involvesSomeone(chosen.text) && BUILT_SKILLS.has('talk') && (
                <Link to="/mind/s/talk" state={{ about: what.trim() }} className="btn btn--block" onClick={() => void finish(true)}>
                  Plan the conversation (DEARMAN)
                </Link>
              )}
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (step === 4 && pick < 0 && ranked.length) setPick(ranked[0].i);
                if (step === 5) void finish(true);
                else go(step + 1);
              }}
            >
              {step === 5 ? lastLabel : 'Next'}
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
        <p className="mind-muted">Six short steps: pin down the problem, what you want, your options, and one first move.</p>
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
