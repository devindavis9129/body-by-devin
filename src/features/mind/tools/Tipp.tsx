// TIPP (DBT): for a 9 or 10. Pick one: Temperature, Intense exercise, Paced breathing,
// or Paired muscle relaxation. Design: claude/mind-skill-tipp.md (project).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { data, useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { localDay } from '../../bodymap/logic';
import { phasesFor } from '../breath';
import { EXERCISES, PMR_AREAS, TIPPS, TIPP_CAUTION, type TippId } from '../ride';
import { buzz, logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, Ring, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';
import { BreathRunner } from './BreathRunner';

type Stage =
  | { at: 'setup' }
  | { at: 'caution' }
  | { at: 'intro' }
  | { at: 'run' }
  | { at: 'done'; completed: boolean; sessionId: string | null };

const risky = (k: TippId) => k === 'temp' || k === 'ex';

/** The small "Health caution" link after the first time. */
function CautionLink() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        Health caution
      </button>
      {open && <p className="mind-caution">{TIPP_CAUTION}</p>}
    </div>
  );
}

export function Tipp({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const saved = prefs?.skillSettings?.tipp ?? {};
  const vibrate = prefs?.vibrate ?? true;
  const [k, setK] = useState<TippId>(TIPPS.some((t) => t.id === saved.pick) ? (saved.pick as TippId) : 'temp');
  const [warned, setWarned] = useState(saved.warned === true);
  const [ex, setEx] = useState(typeof saved.ex === 'string' && EXERCISES.includes(saved.ex) ? saved.ex : 'Jumping jacks');
  const [len, setLen] = useState(1);
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [pain, setPain] = useState(false);
  const started = useRef(0);
  const breath = useMemo(() => phasesFor('std', { in: 4, hold: 0, out: 6 }), []);

  useEffect(() => {
    // Something hurting on today's body map? Point to the fast walk.
    let live = true;
    void data.getBodyCheckIns(localDay()).then((c) => live && setPain(c.some((x) => x.feel.pain)));
    return () => {
      live = false;
    };
  }, []);

  const begin = (pick: TippId) => {
    setK(pick);
    started.current = Date.now();
    setStage(risky(pick) && !warned ? { at: 'caution' } : { at: 'intro' });
  };
  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('tipp', ms, completed, { details: { method: k, ...(k === 'ex' ? { exercise: ex } : {}) } }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const name = TIPPS.find((t) => t.id === k)!.name;
  const quit = (
    <button type="button" className="btn btn--block" onClick={() => void finish(false)}>
      I'm done
    </button>
  );

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? "Body's coming down. Now you can think." : 'Any amount of that helps.'}
          detail="If it didn't do enough, try another one below."
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'setup' })}
          againLabel="Back to TIPP"
        >
          <div>
            <p className="mind-label">Try another TIPP skill</p>
            <Options
              label="Try another TIPP skill"
              options={TIPPS.filter((t) => t.id !== k).map((t) => ({ id: t.id, label: t.name, sub: t.sub }))}
              value={[]}
              onPick={(id) => begin(id as TippId)}
            />
          </div>
          <Link to="/mind/s/stop" className="btn btn--block">
            Go to STOP
          </Link>
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'caution') {
    return (
      <>
        <PageHeader title={skill.title} />
        <section className="card">
          <h2 className="mind-done__head">Quick health check</h2>
          <p className="mind-muted">Just this once.</p>
          <p className="mind-caution">{TIPP_CAUTION}</p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => {
              setWarned(true);
              void saveSkillSettings('tipp', { warned: true });
              setStage({ at: 'intro' });
            }}
          >
            Got it
          </button>
          <button type="button" className="btn btn--block" onClick={() => setStage({ at: 'setup' })}>
            Pick a different one
          </button>
        </section>
      </>
    );
  }

  if (stage.at === 'intro' || stage.at === 'run') {
    const run = stage.at === 'run';
    const start = () => setStage({ at: 'run' });
    return (
      <>
        <PageHeader title={skill.title} subtitle={name} />
        {k === 'temp' && <TempStep run={run} vibrate={vibrate} onStart={start} onEnd={() => void finish(true)} quit={quit} />}
        {k === 'ex' &&
          (run ? (
            <ExerciseRun ex={ex} minutes={len} vibrate={vibrate} onEnd={() => void finish(true)} quit={quit} />
          ) : (
            <section className="card">
              <h2 className="mind-done__head">Burn off the alarm</h2>
              <p className="mind-muted">Go hard enough to get your heart up. Pick one.</p>
              <Options
                label="Exercise"
                options={EXERCISES.map((e) => ({ id: e, label: e }))}
                value={[ex]}
                onPick={(e) => {
                  setEx(e);
                  void saveSkillSettings('tipp', { ex: e });
                }}
              />
              <p className="mind-label">How long?</p>
              <Options label="How long" options={[1, 2].map((n) => ({ id: String(n), label: `${n} min` }))} value={[String(len)]} onPick={(n) => setLen(Number(n))} />
              {pain && <p className="mind-muted mind-small">Something hurting on your body map today? Go with the fast walk.</p>}
              <CautionLink />
              <button type="button" className="btn btn--primary btn--block" onClick={start}>
                Start
              </button>
              {quit}
            </section>
          ))}
        {k === 'pace' &&
          (run ? (
            <BreathRunner phases={breath} pace="std" label="Paced breathing" totalMs={len * 60000} vibrate={vibrate} onEnd={(_, done) => void finish(done)} />
          ) : (
            <section className="card">
              <h2 className="mind-done__head">Slow your breathing</h2>
              <p className="mind-muted">Breathe in for 4, out for 6. Follow the circle.</p>
              <Options label="How long" options={[1, 2].map((n) => ({ id: String(n), label: `${n} min` }))} value={[String(len)]} onPick={(n) => setLen(Number(n))} />
              <button type="button" className="btn btn--primary btn--block" onClick={start}>
                Start
              </button>
              {quit}
            </section>
          ))}
        {k === 'pmr' &&
          (run ? (
            <PmrRun vibrate={vibrate} onEnd={() => void finish(true)} quit={quit} />
          ) : (
            <section className="card">
              <h2 className="mind-done__head">Tense, then let go</h2>
              <p className="mind-muted">Tense on the breath in. Let go on the breath out, and think "relax." Four areas, about a minute.</p>
              <button type="button" className="btn btn--primary btn--block" onClick={start}>
                Start
              </button>
              {quit}
            </section>
          ))}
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
        <p className="mind-muted">For when a feeling is at a 9 or 10. Work on your body first, then your mind can catch up.</p>
        <div>
          <p className="mind-label">Pick one</p>
          <Options
            label="Pick one"
            options={TIPPS.map((t) => ({ id: t.id, label: t.name, sub: t.sub }))}
            value={[k]}
            onPick={(id) => {
              setK(id as TippId);
              void saveSkillSettings('tipp', { pick: id });
            }}
          />
          <p className="mind-muted mind-small">If it doesn't do enough, you can try another one after.</p>
        </div>
        <button type="button" className="btn btn--primary btn--block" onClick={() => begin(k)}>
          Start
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

function TempStep({ run, vibrate, onStart, onEnd, quit }: { run: boolean; vibrate: boolean; onStart: () => void; onEnd: () => void; quit: ReactNode }) {
  const [out, setOut] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!run) {
    return (
      <section className="card">
        <h2 className="mind-done__head">Cold water on your face</h2>
        <p className="mind-muted">
          Cold water or an ice pack wrapped in a wet towel, over your eyes and cheeks. Lean forward, hold your breath, and start the timer.
        </p>
        <CautionLink />
        <button type="button" className="btn btn--primary btn--block" onClick={onStart}>
          Start
        </button>
        {quit}
      </section>
    );
  }
  return (
    <section className="card" aria-live="polite">
      <h2 className="mind-done__head">{out ? 'Long, slow breath out.' : 'Hold it. Stay with the cold.'}</h2>
      <p className="mind-muted">Breathe out slowly whenever you need to.</p>
      <Ring
        seconds={30}
        vibrate={vibrate}
        onEnd={() => {
          setOut(true);
          timer.current = window.setTimeout(onEnd, 2500);
        }}
      />
      {quit}
    </section>
  );
}

function ExerciseRun({ ex, minutes, vibrate, onEnd, quit }: { ex: string; minutes: number; vibrate: boolean; onEnd: () => void; quit: ReactNode }) {
  const [half, setHalf] = useState(false);
  return (
    <section className="card" aria-live="polite">
      <h2 className="mind-done__head">{ex}. Go.</h2>
      <p className="mind-muted">{half ? 'Halfway. Keep going.' : 'Push it. Your body is using up the alarm.'}</p>
      <Ring
        seconds={minutes * 60}
        vibrate={vibrate}
        onTick={(e) => {
          if (!half && e > minutes * 30) {
            setHalf(true);
            buzz(vibrate);
          }
        }}
        onEnd={onEnd}
      />
      {quit}
    </section>
  );
}

function PmrRun({ vibrate, onEnd, quit }: { vibrate: boolean; onEnd: () => void; quit: ReactNode }) {
  const [step, setStep] = useState(0);
  const [tense, setTense] = useState(true);
  const [area, how] = PMR_AREAS[step];
  return (
    <section className="card" aria-live="polite">
      <h2 className="mind-done__head">{tense ? `${area}: tense` : `${area}: let go`}</h2>
      <p className="mind-muted">{tense ? `${how} Breathe in and hold it tight.` : "Breathe out. Let it all drop. Think 'relax.'"}</p>
      <Ring
        key={`${step}-${tense}`}
        seconds={tense ? 5 : 10}
        vibrate={vibrate}
        onEnd={() => {
          if (tense) setTense(false);
          else if (step + 1 >= PMR_AREAS.length) onEnd();
          else {
            setStep(step + 1);
            setTense(true);
          }
        }}
      />
      <p className="mind-muted mind-center">
        {step + 1} of {PMR_AREAS.length}
      </p>
      {quit}
    </section>
  );
}
