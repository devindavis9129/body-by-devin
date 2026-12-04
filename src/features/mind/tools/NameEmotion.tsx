// Name the emotion (DBT): body first, the urge, then find the word in two taps.
// Design: claude/mind-skill-name-the-emotion.md (project).
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../ui/PageHeader';
import { FAMILIES, NAME_BODY, NAME_FEEL, NAME_URGE, familyOf, listWords } from '../feelings';
import { BUILT_SKILLS } from '../skills';
import { logSession, toggleIn } from '../data';
import { CrisisLink, FamilyGrid, Options, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Stage = { at: 'setup' } | { at: 'run'; step: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function NameEmotion({ skill }: ToolProps) {
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [body, setBody] = useState<string[]>([]);
  const [sens, setSens] = useState<string[]>([]);
  const [urge, setUrge] = useState<string[]>([]);
  const [fam, setFam] = useState('');
  const [picks, setPicks] = useState<string[]>([]);
  const [nudge, setNudge] = useState('');
  const started = useRef(0);
  const sentence = picks.length ? `I'm feeling ${listWords(picks.map((x) => x.toLowerCase()))}.` : '';

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('name', ms, completed, {
      feelings: picks,
      details: { body, sensations: sens, urges: urge, families: [...new Set(picks.map((w) => familyOf(w)?.name ?? w))] },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setBody([]);
    setSens([]);
    setUrge([]);
    setFam('');
    setPicks([]);
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Named it.' : 'Stopping here is okay.'}
          detail={sentence || 'Noticing your body was already a step.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        />
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const family = FAMILIES.find((f) => f.name === fam);
    const picked = [...new Set(picks.map((w) => familyOf(w)?.name).filter(Boolean) as string[])];
    const firstFam = picks.length ? familyOf(picks[0])?.name ?? '' : '';
    const nexts = [
      { id: 'facts', label: 'Check the facts', sub: 'Does this feeling fit what happened?', state: {} },
      { id: 'lx', label: 'Ride it out', sub: 'Long-exhale breathing', state: {} },
      { id: 'opp', label: 'Opposite action', sub: "When it doesn't fit or is too big", state: { family: firstFam } },
    ].filter((n) => BUILT_SKILLS.has(n.id));
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${step + 1} of 4`} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">Start with your body</h2>
              <p className="mind-muted">Where do you feel it, and what is it like? Pick any.</p>
              <p className="mind-group">Where</p>
              <Options label="Where" options={NAME_BODY.map((x) => ({ id: x, label: x }))} value={body} onPick={(x) => setBody(toggleIn(body, x))} />
              <p className="mind-group">What it's like</p>
              <Options label="What it's like" options={NAME_FEEL.map((x) => ({ id: x, label: x }))} value={sens} onPick={(x) => setSens(toggleIn(sens, x))} />
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">What does it make you want to do?</h2>
              <p className="mind-muted">The urge, not what you'll actually do.</p>
              <Options label="The urge" options={NAME_URGE.map((x) => ({ id: x, label: x }))} value={urge} onPick={(x) => setUrge(toggleIn(urge, x))} />
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">Find the word</h2>
              <p className="mind-muted">Pick a family, then the closest word. Up to 3. You can feel more than one thing at once.</p>
              <FamilyGrid names={FAMILIES.map((f) => f.name)} value={fam} onPick={setFam} />
              {family && (
                <>
                  <p className="mind-group">{family.name}: which word fits best?</p>
                  <Options
                    label="Which word"
                    options={[family.name, ...family.words].map((w) => ({ id: w, label: w }))}
                    value={picks}
                    onPick={(w) => {
                      if (picks.includes(w)) setPicks(picks.filter((x) => x !== w));
                      else if (picks.length >= 3) setNudge('Up to 3. Tap one to remove it first.');
                      else {
                        setPicks([...picks, w]);
                        setNudge('');
                      }
                    }}
                  />
                </>
              )}
              <p className="mind-reflect">{sentence ? <b>{sentence}</b> : <span className="mind-muted">Your words will show up here.</span>}</p>
              <p className="mind-ack">{nudge}</p>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">{sentence || 'Hard to name right now'}</h2>
              <p className="mind-muted">{sentence ? "Here's what that feeling is usually telling you." : "That's okay. Noticing your body was already a step."}</p>
              {picked.map((n) => {
                const f = FAMILIES.find((x) => x.name === n)!;
                return (
                  <p key={n} className="mind-reflect mind-fam-msg" style={{ borderLeftColor: f.color }}>
                    <b>{n}:</b> {f.message}
                  </p>
                );
              })}
              <p className="mind-group">What now?</p>
              <div className="stack">
                {nexts.map((n) => (
                  <Link key={n.id} to={`/mind/s/${n.id}`} state={n.state} className="mind-opt mind-opt--link" onClick={() => void finish(true)}>
                    {n.label}
                    <span>{n.sub}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={() => (step === 3 ? void finish(true) : setStage({ at: 'run', step: step + 1 }))}>
              {step === 3 ? 'Finish' : 'Next'}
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
        <p className="mind-muted">Four quick steps: your body, the urge, the word, and what it's telling you.</p>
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
