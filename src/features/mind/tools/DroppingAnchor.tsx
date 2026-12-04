// Dropping anchor (ACT): Acknowledge, Come back into your body, Engage. One step per screen.
// Feeling chips and the "one small thing" save with the session. Design: claude/mind-skill-dropping-anchor.md (project).
import { useRef, useState } from 'react';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { buzz, logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';
import { ANCHOR_FEELINGS } from '../calm';

const BODY: [string, string][] = [
  ['Push your feet into the floor.', 'Feel the ground pushing back.'],
  ['Sit up a little.', 'Feel your back and spine.'],
  ['Press your fingertips together.', 'Notice the pressure.'],
  ['Slow breath out.', 'All the way out.'],
];
/** Each round is quicker: all four, then feet and breath, then feet only. */
const BODY_BY_ROUND = [[0, 1, 2, 3], [0, 3], [0]];

const listWords = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

type Step = { at: 'A' } | { at: 'C'; k: number } | { at: 'E' };
type Stage =
  | { at: 'setup' }
  | { at: 'run'; round: number; step: Step }
  | { at: 'done'; completed: boolean; sessionId: string | null };

export function DroppingAnchor({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const [rounds, setRounds] = useState<number>(prefs?.skillSettings?.da?.rounds === 1 ? 1 : 3);
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [feel, setFeel] = useState<string[]>([]);
  const [next, setNext] = useState('');
  const started = useRef(0);
  const vibrate = prefs?.vibrate ?? true;

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('da', ms, completed, { feelings: feel, note: next.trim() }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };

  if (prefs === undefined) return <PageHeader title={skill.title} back backTo={`/mind/shelf/${skill.shelf}`} />;

  if (stage.at === 'done') {
    const words = feel.map((f) => f.toLowerCase());
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Anchored."
          detail={
            (words.length ? `You noticed ${listWords(words)}, and stayed steady.` : 'You stayed steady.') +
            (next.trim() ? ` Next small thing: ${next.trim()}` : '')
          }
          sessionId={stage.sessionId}
          onAgain={() => {
            setFeel([]);
            setNext('');
            setStage({ at: 'setup' });
          }}
        />
      </>
    );
  }

  if (stage.at === 'run') {
    const { round, step } = stage;
    const last = round === rounds - 1;
    const order = ['A', 'C', 'E'];
    const cur = order.indexOf(step.at);
    const go = (s: Stage) => {
      buzz(vibrate);
      setStage(s);
    };
    const advance = () => {
      if (step.at === 'A') go({ at: 'run', round, step: { at: 'C', k: 0 } });
      else if (step.at === 'C') {
        const list = BODY_BY_ROUND[Math.min(round, 2)];
        if (step.k + 1 < list.length) go({ at: 'run', round, step: { at: 'C', k: step.k + 1 } });
        else go({ at: 'run', round, step: { at: 'E' } });
      } else if (last) {
        buzz(vibrate);
        void finish(true);
      } else go({ at: 'run', round: round + 1, step: { at: 'A' } });
    };
    const words = feel.map((f) => f.toLowerCase());

    return (
      <>
        <PageHeader title={skill.title} />
        <section className="card" aria-live="polite">
          <div className="mind-run__top">
            <span>
              Round {round + 1} of {rounds}
            </span>
            <span className="mind-ace" aria-label={`Step ${cur + 1} of 3`}>
              {order.map((k, i) => (
                <b key={k} className={i === cur ? 'is-on' : i < cur ? 'is-past' : ''}>
                  {k}
                </b>
              ))}
            </span>
          </div>

          {step.at === 'A' && (
            <>
              <h2 className="mind-done__head">{round === 0 ? "What's showing up right now?" : 'Still there? Anything new?'}</h2>
              <p className="mind-muted">Pick whatever fits. No need to fight any of it.</p>
              <Options
                label="What's showing up"
                options={ANCHOR_FEELINGS.map((f) => ({ id: f, label: f }))}
                value={feel}
                onPick={(f) => setFeel(feel.includes(f) ? feel.filter((x) => x !== f) : [...feel, f])}
              />
              <p className="mind-reflect">
                {words.length ? (
                  <>
                    I'm noticing <b>{listWords(words)}</b>.
                  </>
                ) : (
                  <span className="mind-muted">Tap what fits, or just move on.</span>
                )}
              </p>
            </>
          )}

          {step.at === 'C' && (
            <>
              <h2 className="mind-done__head">Come back into your body</h2>
              <p className="mind-muted">{BODY[BODY_BY_ROUND[Math.min(round, 2)][step.k]][1]}</p>
              <p className="mind-act">{BODY[BODY_BY_ROUND[Math.min(round, 2)][step.k]][0]}</p>
            </>
          )}

          {step.at === 'E' && (
            <>
              <h2 className="mind-done__head">Engage</h2>
              <p className="mind-muted">Look around. Where are you? What are you doing right now?</p>
              <p className="mind-act">Notice 3 things you can see.</p>
              {last && (
                <label className="field">
                  <span className="field__label">
                    What's one small thing worth doing next? <span className="mind-muted">Optional</span>
                  </span>
                  <input
                    className="field__input"
                    value={next}
                    maxLength={300}
                    onChange={(e) => setNext(e.target.value)}
                    placeholder="Text a friend, drink water, finish the email..."
                  />
                </label>
              )}
            </>
          )}

          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={advance}>
              {step.at === 'C' ? 'Done' : step.at === 'E' ? (last ? 'Finish' : 'Next round') : 'Next'}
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
          <span className="mind-tag mind-tag--need">Calm down</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <div>
          <p className="mind-label">How long?</p>
          <Options
            label="How long"
            options={[
              { id: '1', label: 'Quick', sub: '1 round, about 1 min' },
              { id: '3', label: 'Standard', sub: '3 rounds, about 3 min' },
            ]}
            value={[String(rounds)]}
            onPick={(id) => {
              setRounds(Number(id));
              void saveSkillSettings('da', { rounds: Number(id) });
            }}
          />
        </div>
        <p className="mind-muted">
          <b>A</b>cknowledge what's showing up, <b>C</b>ome back into your body, <b>E</b>ngage with where you are. You don't have to make
          the feelings go away.
        </p>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => {
            started.current = Date.now();
            setStage({ at: 'run', round: 0, step: { at: 'A' } });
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
