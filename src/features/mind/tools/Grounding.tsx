// 5-4-3-2-1 grounding: one sense per screen, tap "Got one" for each thing noticed.
// Design: claude/mind-skill-54321.md (project).
import { useEffect, useRef, useState } from 'react';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { phasesFor } from '../breath';
import { buzz, logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, SkillDone, Switch, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';
import { BreathRunner } from './BreathRunner';
import { GROUND_STEPS, type GroundMode, type Sense } from '../calm';

const ASK: Record<Sense, string> = { see: 'Find', feel: 'Notice', hear: 'Listen for', smell: 'Notice', taste: 'Notice' };

type Stage =
  | { at: 'setup' }
  | { at: 'breathe' }
  | { at: 'steps'; i: number; got: number }
  | { at: 'done'; completed: boolean; noticed: number; sessionId: string | null };

export function Grounding({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const saved = prefs?.skillSettings?.g ?? {};
  const [mode, setMode] = useState<GroundMode>(saved.mode === 'quick' ? 'quick' : 'full');
  const [pre, setPre] = useState(saved.pre !== false);
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [jot, setJot] = useState<string | null>(null);
  const started = useRef(0);
  const noticed = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const vibrate = prefs?.vibrate ?? true;
  const steps = GROUND_STEPS[mode];
  const [breathPhases] = useState(() => phasesFor('std', { in: 4, hold: 0, out: 6 }));

  const finish = async (completed: boolean) => {
    window.clearTimeout(timer.current);
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, noticed: noticed.current, sessionId: null });
    const id = await logSession('g', ms, completed).catch(() => null);
    setStage({ at: 'done', completed, noticed: noticed.current, sessionId: id });
  };
  const toStep = (i: number) => {
    window.clearTimeout(timer.current);
    setJot(null);
    if (i >= steps.length) void finish(true);
    else setStage({ at: 'steps', i, got: 0 });
  };
  const start = () => {
    started.current = Date.now();
    noticed.current = 0;
    if (pre) setStage({ at: 'breathe' });
    else toStep(0);
  };

  if (prefs === undefined) return <PageHeader title={skill.title} back backTo={`/mind/shelf/${skill.shelf}`} />;

  if (stage.at === 'breathe') {
    return (
      <>
        <PageHeader title={skill.title} />
        <BreathRunner
          phases={breathPhases}
          pace="std"
          label="Start with 2 slow breaths"
          totalMs={60000}
          maxBreaths={2}
          vibrate={vibrate}
          stopLabel="Skip"
          onEnd={() => toStep(0)}
        />
      </>
    );
  }

  if (stage.at === 'steps') {
    const st = steps[stage.i];
    const last = stage.i === steps.length - 1;
    const full = stage.got >= st.n;
    return (
      <>
        <PageHeader title={skill.title} />
        <section className="card mind-ground" aria-live="polite">
          <div className="mind-run__top">
            <span>
              Step {stage.i + 1} of {steps.length}
            </span>
            <span>{st.sense[0].toUpperCase() + st.sense.slice(1)}</span>
          </div>
          <p className="mind-ground__num">{st.n}</p>
          <p className="mind-ground__ask">
            {ASK[st.sense]} {st.n} thing{st.n === 1 ? '' : 's'} you can <b>{st.sense}</b>
          </p>
          <p className="mind-muted mind-ground__tip">{st.tip}</p>
          <div className="mind-dots" aria-label={`${stage.got} of ${st.n}`}>
            {Array.from({ length: st.n }, (_, k) => (
              <span key={k} className={k < stage.got ? 'is-on' : ''} />
            ))}
          </div>
          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={full}
            onClick={() => {
              if (full) return;
              noticed.current++;
              buzz(vibrate);
              const got = stage.got + 1;
              setStage({ at: 'steps', i: stage.i, got });
              if (got >= st.n) timer.current = window.setTimeout(() => toStep(stage.i + 1), 650);
            }}
          >
            {full ? 'Nice' : 'Got one'}
          </button>
          {jot === null ? (
            <button type="button" className="link-btn" onClick={() => setJot('')}>
              Jot it down
            </button>
          ) : (
            <textarea
              className="field__input"
              rows={2}
              value={jot}
              onChange={(e) => setJot(e.target.value)}
              placeholder="Only if it helps. This isn't saved."
              aria-label="Jot it down (not saved)"
            />
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => toStep(stage.i + 1)}>
              {last ? 'Finish' : 'Skip'}
            </button>
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
          </div>
        </section>
      </>
    );
  }

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="You're here. Right now."
          detail={
            stage.noticed > 0
              ? `You noticed ${stage.noticed} thing${stage.noticed === 1 ? '' : 's'}.`
              : 'Even a pause to look around counts.'
          }
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'setup' })}
        />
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
          <p className="mind-label">Which version?</p>
          <Options
            label="Which version"
            options={[
              { id: 'full', label: 'Full', sub: '5-4-3-2-1, all five senses' },
              { id: 'quick', label: 'Quick', sub: '3-2-1: see, hear, feel' },
            ]}
            value={[mode]}
            onPick={(id) => {
              setMode(id as GroundMode);
              void saveSkillSettings('g', { mode: id });
            }}
          />
        </div>
        <Switch
          label="Start with 2 slow breaths"
          on={pre}
          onChange={(on) => {
            setPre(on);
            void saveSkillSettings('g', { pre: on });
          }}
        />
        <button type="button" className="btn btn--primary btn--block" onClick={start}>
          Start
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
