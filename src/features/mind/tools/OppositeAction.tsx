// Opposite action (DBT + ACT values + harm reduction). Three levels, none ranked:
// full opposite, values move, less harmful step. Design: claude/mind-skill-opposite-action.md (project).
import { CheckBack } from '../CheckBack';
import { inMinutes } from '../checkBackTimes';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PageHeader } from '../../../ui/PageHeader';
import {
  ALL_THE_WAY, LESS_HARM, LESS_HARM_DEFAULT, OPP_COMMON, OPP_FAMILIES, OPP_FULL, OPP_HURT, OPP_URGES, VALUE_MOVES, familyOf, oppOrder, type OppTier,
} from '../feelings';
import { VALUES } from '../figure';
import { logSession, toggleIn } from '../data';
import { CrisisLink, FamilyGrid, Options, RateRow, Safe988, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Fit = '' | 'no' | 'fits' | 'unsure';
type Stage = { at: 'setup' } | { at: 'run'; step: number } | { at: 'done'; completed: boolean; sessionId: string | null };

/** Map a feeling word from another skill (Check the facts, Name the emotion) to an opposite action family. */
function startFamily(state: { family?: string; emotion?: string } | null): string {
  const w = state?.family || state?.emotion || '';
  if (!w) return '';
  if (w === 'Angry') return 'Mad';
  if (OPP_FAMILIES.includes(w)) return w;
  const f = familyOf(w)?.name ?? '';
  return OPP_FAMILIES.includes(f) ? f : '';
}

export function OppositeAction({ skill }: ToolProps) {
  const state = useLocation().state as { family?: string; emotion?: string } | null;
  const pre = startFamily(state);
  const [stage, setStage] = useState<Stage>(pre ? { at: 'run', step: 0 } : { at: 'setup' });
  const [fam, setFam] = useState(pre);
  const [v, setV] = useState<number | null>(null);
  const [fit, setFit] = useState<Fit>('');
  const [urge, setUrge] = useState('');
  const [vals, setVals] = useState<string[]>([]);
  const [tier, setTier] = useState<OppTier | ''>('');
  const [pick, setPick] = useState('');
  const [own, setOwn] = useState('');
  const [away, setAway] = useState<string[]>([]);
  const [when, setWhen] = useState('Now');
  const [nudge, setNudge] = useState('');
  const started = useRef(0);
  useEffect(() => {
    if (pre && !started.current) started.current = Date.now();
  }, [pre]);
  const move = own.trim() || pick;

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('opp', ms, completed, {
      feelings: fam ? [fam] : [],
      note: move ? `Instead: ${move}` : '',
      details: {
        ...(v !== null ? { intensity: v } : {}),
        ...(fit ? { fit } : {}),
        ...(urge ? { urge } : {}),
        ...(own.trim() ? { level: 'own' } : tier ? { level: tier } : {}),
        values: vals,
        allTheWay: away,
        when,
      },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setFam('');
    setV(null);
    setFit('');
    setUrge('');
    setVals([]);
    setTier('');
    setPick('');
    setOwn('');
    setAway([]);
    setWhen('Now');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Move picked.' : 'Stopping here is okay.'}
          detail={move ? `Instead of ${urge ? urge.toLowerCase() : 'the urge'}: ${move}` : 'Noticing the urge is part of it.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {move && (
            <div className="mind-plan">
              {fam && (
                <p>
                  <b className="mind-key">Feeling:</b> {fam}
                  {v !== null ? ` (${v})` : ''}
                </p>
              )}
              {urge && (
                <p>
                  <b className="mind-key">Urge:</b> {urge}
                </p>
              )}
              <p>
                <b className="mind-key">Instead:</b> {move} ({when.toLowerCase()})
              </p>
              {away.length > 0 && (
                <p>
                  <b className="mind-key">All the way:</b> {away.join(', ')}
                </p>
              )}
              {vals.length > 0 && (
                <p>
                  <b className="mind-key">Values:</b> {vals.join(', ')}
                </p>
              )}
            </div>
          )}
          {urge === OPP_HURT && <Safe988 />}
          <p className="mind-muted mind-small">Do it all the way. If the feeling doesn't shift the first time, that's normal. It often takes a few rounds.</p>
          {move && (
            <CheckBack
              prompt="Check back on it?"
              options={[{ label: '30 min', at: inMinutes(30) }, { label: '1 hour', at: inMinutes(60) }]}
              title="Did the feeling shift?"
              body="It often takes a few rounds."
              link="/mind/s/opp"
              source="mind:opp"
            />
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const full = OPP_FULL[fam] ?? OPP_FULL.Mad;
    const less = LESS_HARM[urge] ?? LESS_HARM_DEFAULT;
    const examples = vals.map((x) => VALUE_MOVES[`${fam}|${x}`]).filter(Boolean);
    const choose = (t: OppTier, p: string) => {
      setTier(t);
      setPick(pick === p ? '' : p);
    };
    const sections: Record<OppTier, ReactElement> = {
      full: (
        <div key="full" className="mind-sort">
          <p className="mind-group">Full opposite</p>
          <Options label="Full opposite" options={[{ id: full[0], label: full[0] }]} value={pick === full[0] ? [pick] : []} onPick={(p) => choose('full', p)} />
          <p className="mind-muted mind-small">All the way: tap what you'll do.</p>
          <Options label="All the way" options={ALL_THE_WAY.map((a) => ({ id: a, label: a }))} value={away} onPick={(a) => setAway(toggleIn(away, a))} />
          <p className="mind-muted mind-small">{ALL_THE_WAY.slice(1).map((a, i) => `${a}: ${full[i + 1]}`).join(' · ')}</p>
        </div>
      ),
      values: (
        <div key="values" className="mind-sort">
          <p className="mind-group">Values move</p>
          <p className="mind-muted mind-small">What matters to you here?</p>
          <Options label="Values" options={VALUES.map((x) => ({ id: x, label: x }))} value={vals} onPick={(x) => setVals(toggleIn(vals, x))} />
          <p className="mind-muted mind-small">What would the you who cares about that do right now?</p>
          {examples.length > 0 && <Options label="Values moves" options={examples.map((x) => ({ id: x, label: x }))} value={pick && examples.includes(pick) ? [pick] : []} onPick={(p) => choose('values', p)} />}
          <TextLine label="Your own move" value={own} onChange={setOwn} />
        </div>
      ),
      less: (
        <div key="less" className="mind-sort">
          <p className="mind-group">Less harmful step</p>
          <p className="mind-muted mind-small">If the full opposite feels out of reach right now, what does less damage than the urge?</p>
          <Options label="Less harmful step" options={less.map((x) => ({ id: x, label: x }))} value={pick && less.includes(pick) ? [pick] : []} onPick={(p) => choose('less', p)} />
        </div>
      ),
    };
    const next = () => {
      if (step === 0 && !fam) return setNudge('Pick a feeling to keep going.');
      if (step === 1 && fit !== 'no') return setNudge(fit ? 'Use the button above, or pick "It doesn\'t fit" to keep going.' : 'Pick one to keep going.');
      setNudge('');
      if (step === 4) void finish(true);
      else setStage({ at: 'run', step: step + 1 });
    };
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${step + 1} of 5`} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">What are you feeling?</h2>
              <p className="mind-muted">Pick the family, then how strong.</p>
              <FamilyGrid names={OPP_FAMILIES} value={fam} onPick={setFam} />
              <p className="mind-group">How strong, 0 to 10?</p>
              <RateRow label="How strong" value={v} onPick={setV} />
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">Does it fit the facts?</h2>
              <p className="mind-muted">Or is it bigger than the situation calls for?</p>
              <Options
                label="Does it fit"
                options={[
                  { id: 'no', label: "It doesn't fit, or it's too big" },
                  { id: 'fits', label: 'It fits the facts' },
                  { id: 'unsure', label: "I'm not sure" },
                ]}
                value={fit ? [fit] : []}
                onPick={(x) => {
                  setFit(x as Fit);
                  setNudge('');
                }}
              />
              {fit === 'fits' && (
                <>
                  <p className="mind-reflect">Then it's telling you something real. Opposite action isn't the move. Let's deal with what's going on.</p>
                  <Link to="/mind/s/solve" className="btn btn--primary btn--block" onClick={() => void finish(true)}>
                    Solve it
                  </Link>
                </>
              )}
              {fit === 'unsure' && (
                <>
                  <p className="mind-reflect">Check the facts first, then come back if it doesn't fit.</p>
                  <Link to="/mind/s/facts" className="btn btn--primary btn--block" onClick={() => void finish(false)}>
                    Check the facts
                  </Link>
                </>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">What does it make you want to do?</h2>
              <p className="mind-muted">The urge, not what you'll actually do.</p>
              <Options label="The urge" options={[...(OPP_URGES[fam] ?? []), ...OPP_COMMON].map((x) => ({ id: x, label: x }))} value={urge ? [urge] : []} onPick={(x) => setUrge(urge === x ? '' : x)} />
              {urge === OPP_HURT && <Safe988 />}
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">Build your opposite</h2>
              <p className="mind-muted">Any of these counts. A smaller step in the right direction beats a perfect step you won't take.</p>
              {oppOrder(v, urge).map((t) => sections[t])}
            </>
          )}
          {step === 4 && (
            <>
              <h2 className="mind-done__head">Your move</h2>
              <p className="mind-muted">{move ? `"${move}"` : 'Pick or write one on the last screen, or just go with the full opposite.'}</p>
              <p className="mind-group">When?</p>
              <Options label="When" options={['Now', 'Next hour', 'Today'].map((x) => ({ id: x, label: x }))} value={[when]} onPick={setWhen} />
              <p className="mind-muted mind-small">Do it all the way. If the feeling doesn't shift the first time, that's normal. It often takes a few rounds.</p>
            </>
          )}
          <p className="mind-ack">{nudge}</p>
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={next}>
              {step === 4 ? 'Finish' : 'Next'}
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
          <span className="mind-tag mind-tag--need">Feelings</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <p className="mind-muted">For when a feeling doesn't fit the facts, or is bigger than the situation. Pick a move that pulls the other way, a values move, or a less harmful step.</p>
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
