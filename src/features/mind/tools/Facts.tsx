// Check the facts (DBT + Socratic questions): does my feeling fit what happened?
// Design: claude/mind-skill-check-the-facts.md (project).
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { FACT_FEELINGS, FACT_QUESTIONS, factSteps, flagWords, type FactQ } from '../figure';
import { BUILT_SKILLS } from '../skills';
import { logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, RateRow, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Step = 'emo' | 'facts' | 'story' | FactQ | 'fit' | 'next';
type Fit = '' | 'fits' | 'partly' | 'no';
type Stage = { at: 'setup' } | { at: 'run'; i: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function Facts({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const [len, setLen] = useState<'quick' | 'full'>(prefs?.skillSettings?.facts?.len === 'quick' ? 'quick' : 'full');
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [emo, setEmo] = useState('');
  const [v0, setV0] = useState<number | null>(null);
  const [v1, setV1] = useState<number | null>(null);
  const [facts, setFacts] = useState('');
  const [story, setStory] = useState('');
  const [ans, setAns] = useState<Partial<Record<FactQ, string[]>>>({});
  const [mind, setMind] = useState('');
  const [fit, setFit] = useState<Fit>('');
  const [bal, setBal] = useState('');
  const started = useRef(0);
  const steps: Step[] = ['emo', 'facts', 'story', ...factSteps(len), 'fit', 'next'];

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [facts.trim() && `Facts: ${facts.trim()}`, story.trim() && `Story: ${story.trim()}`, bal.trim() && `Balanced take: ${bal.trim()}`].filter(Boolean);
    const id = await logSession('facts', ms, completed, {
      feelings: emo ? [emo] : [],
      note: lines.join('\n'),
      details: {
        ...(v0 !== null ? { before: v0 } : {}),
        ...(v1 !== null ? { after: v1 } : {}),
        ...(fit ? { fit } : {}),
        ...(mind ? { mindTrap: mind } : {}),
      },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setEmo('');
    setV0(null);
    setV1(null);
    setFacts('');
    setStory('');
    setAns({});
    setMind('');
    setFit('');
    setBal('');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Facts checked.' : 'Stopping here is okay.'}
          detail={emo && v0 !== null ? `${emo}: ${v0}${v1 !== null ? ` → ${v1}` : ''}` : 'Separating what happened from the story is the skill.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          {(story.trim() || bal.trim()) && (
            <div className="mind-plan">
              {story.trim() && (
                <p>
                  <b className="mind-key">The story:</b> {story.trim()}
                </p>
              )}
              {bal.trim() && (
                <p>
                  <b className="mind-key">Balanced take:</b> {bal.trim()}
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
    const st = steps[i];
    const flags = st === 'facts' ? flagWords(facts) : [];
    const fits = fit === 'fits';
    const no = fit === 'no';
    const nexts = [
      ...(!no ? [{ to: '/mind/s/solve', id: 'solve', label: 'Do something about it (Solve it)', sub: 'Make a plan', state: { about: story.trim() || facts.trim() } }] : []),
      ...(!no ? [{ to: '/mind/s/talk', id: 'talk', label: 'Talk to someone about it', sub: 'Plan a conversation (DEARMAN)', state: {} }] : []),
      ...(!fits ? [{ to: '/mind/s/opp', id: 'opp', label: 'Opposite action', sub: 'Pull the feeling the other way', state: { emotion: emo } }] : []),
      ...(!fits ? [{ to: '/mind/s/da', id: 'da', label: 'Settle the feeling (Dropping anchor)', sub: 'Steady first', state: {} }] : []),
    ].filter((n) => BUILT_SKILLS.has(n.id));

    return (
      <>
        <PageHeader title={skill.title} subtitle={`${i + 1} of ${steps.length}`} />
        <section className="card" aria-live="polite">
          {st === 'emo' && (
            <>
              <h2 className="mind-done__head">What are you feeling?</h2>
              <p className="mind-muted">Pick the main one, then how strong.</p>
              <Options label="Feeling" options={FACT_FEELINGS.map((x) => ({ id: x, label: x }))} value={emo ? [emo] : []} onPick={(x) => setEmo(emo === x ? '' : x)} />
              <p className="mind-group">How strong, 0 to 10?</p>
              <RateRow label="How strong" value={v0} onPick={setV0} />
            </>
          )}
          {st === 'facts' && (
            <>
              <h2 className="mind-done__head">Just the facts</h2>
              <p className="mind-muted">What happened? Only what a camera would see.</p>
              <textarea className="field__input" rows={3} value={facts} maxLength={500} onChange={(e) => setFacts(e.target.value)} placeholder="She didn't text back for 4 hours." aria-label="Just the facts" />
              {flags.length > 0 && (
                <p className="mind-reflect">
                  {flags.map((w) => (
                    <span key={w}>
                      Is "<b>{w}</b>" a fact, or a read on it?
                      <br />
                    </span>
                  ))}
                  <span className="mind-muted mind-small">A camera can't see that part. Try just what happened.</span>
                </p>
              )}
            </>
          )}
          {st === 'story' && (
            <>
              <h2 className="mind-done__head">What's the story you're telling yourself?</h2>
              <p className="mind-muted">What do you think it means?</p>
              <TextLine label="The story" value={story} onChange={setStory} placeholder="She's done with me." />
            </>
          )}
          {(st === 'ev' || st === 'alt' || st === 'worst' || st === 'friend' || st === 'mind') && (
            <>
              <h2 className="mind-done__head">{FACT_QUESTIONS[st].q}</h2>
              <p className="mind-muted">{story.trim() ? `The story: "${story.trim()}"` : 'Short answers are fine. Skip any you want.'}</p>
              {st === 'mind' ? (
                <>
                  <Options label="Mind-reading or fortune-telling" options={['Mind-reading', 'Fortune-telling', 'Both', 'Neither'].map((x) => ({ id: x, label: x }))} value={mind ? [mind] : []} onPick={(x) => setMind(mind === x ? '' : x)} />
                  <p className="mind-muted mind-small">Mind-reading: assuming you know what they think. Fortune-telling: assuming you know how it'll turn out.</p>
                </>
              ) : (
                FACT_QUESTIONS[st].fields.map((f, j) => (
                  <TextLine
                    key={f.label}
                    label={f.label}
                    value={ans[st]?.[j] ?? ''}
                    placeholder={f.ph}
                    onChange={(v) => {
                      const cur = [...(ans[st] ?? [])];
                      cur[j] = v;
                      setAns({ ...ans, [st]: cur });
                    }}
                  />
                ))
              )}
            </>
          )}
          {st === 'fit' && (
            <>
              <h2 className="mind-done__head">Does the feeling fit the facts?</h2>
              <p className="mind-muted">
                You started at {v0 ?? '?'}
                {emo ? ` (${emo.toLowerCase()})` : ''}.
              </p>
              <Options label="Does it fit" options={[{ id: 'fits', label: 'It fits' }, { id: 'partly', label: 'Partly' }, { id: 'no', label: 'Not really' }]} value={fit ? [fit] : []} onPick={(x) => setFit(x as Fit)} />
              <p className="mind-group">How strong now?</p>
              <RateRow label="How strong now" value={v1} onPick={setV1} />
            </>
          )}
          {st === 'next' && (
            <>
              <h2 className="mind-done__head">{fits ? 'Your feeling makes sense' : 'What now?'}</h2>
              <p className="mind-muted">{fits ? 'It fits the facts. So act on it skillfully.' : 'Write a more balanced take, then pick a next step.'}</p>
              {!fits && <TextLine label="A more balanced take" value={bal} onChange={setBal} placeholder="She's probably busy. I'll check in tonight." />}
              {nexts.length > 0 && (
                <div className="stack">
                  {nexts.map((n) => (
                    <Link key={n.id} to={n.to} state={n.state} className="mind-opt mind-opt--link" onClick={() => void finish(true)}>
                      {n.label}
                      <span>{n.sub}</span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={() => (st === 'next' ? void finish(true) : setStage({ at: 'run', i: i + 1 }))}>
              {st === 'next' ? 'Finish' : 'Next'}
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
        <div>
          <p className="mind-label">How long?</p>
          <Options
            label="How long"
            options={[{ id: 'quick', label: 'Quick', sub: '3 questions' }, { id: 'full', label: 'Full', sub: 'all 5 questions' }]}
            value={[len]}
            onPick={(id) => {
              setLen(id as 'quick' | 'full');
              void saveSkillSettings('facts', { len: id });
            }}
          />
        </div>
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
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
