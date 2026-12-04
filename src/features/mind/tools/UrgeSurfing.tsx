// Urge surfing (MBRP): name it, rate it, then ride it while your own wave draws itself.
// The rating IS the skill here. Design: claude/mind-skill-urge-surfing.md (project).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { URGE_FEELS, URGE_HURT, URGE_SPOTS, URGE_TYPES, offerDistraction, rateColor, wavePath, type WavePoint } from '../ride';
import { buzz, logSession, saveNote } from '../data';
import { CrisisLink, MiniBreath, Options, Safe988, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

/** 0 to 10 buttons. */
function RateRow({ value, onPick, label }: { value: number | null; onPick: (n: number) => void; label: string }) {
  return (
    <div>
      <div className="mind-rate" role="group" aria-label={label}>
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            type="button"
            className={value === n ? 'is-on' : ''}
            style={value === n ? { background: rateColor(n) } : undefined}
            aria-pressed={value === n}
            onClick={() => onPick(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mind-rate__ends">
        <span>Barely there</span>
        <span>Overwhelming</span>
      </div>
    </div>
  );
}

/** The user's own urge wave. */
function Wave({ pts }: { pts: WavePoint[] }) {
  if (!pts.length) return null;
  const w = 300;
  const h = 140;
  const { line, area, x, y } = wavePath(pts, w, h);
  const peak = pts.reduce((m, p) => (p.v > m.v ? p : m), pts[0]);
  return (
    <svg className="mind-wave" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Your urge wave: started at ${pts[0].v}, peaked at ${peak.v}, now ${pts[pts.length - 1].v}`}>
      <line x1="12" x2={w - 12} y1={h - 14} y2={h - 14} style={{ stroke: 'var(--border)' }} />
      <path d={area} style={{ fill: 'var(--accent-soft)', opacity: 0.8 }} />
      <path d={line} fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: 'var(--accent)' }} />
      {pts.map((p, i) => (
        <circle key={i} cx={x(p.t)} cy={y(p.v)} r="4" style={{ fill: rateColor(p.v) }} />
      ))}
      <text x={Math.min(w - 40, Math.max(14, x(peak.t) - 14))} y={Math.max(12, y(peak.v) - 8)} fontSize="11" style={{ fill: 'var(--muted)' }}>
        peak {peak.v}
      </text>
    </svg>
  );
}

type Stage =
  | { at: 'setup' }
  | { at: 'run'; step: number }
  | { at: 'done'; completed: boolean; did: boolean; sessionId: string | null };

export function UrgeSurfing({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [type, setType] = useState('');
  const [spot, setSpot] = useState('');
  const [feel, setFeel] = useState('');
  const [pts, setPts] = useState<WavePoint[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const [ask, setAsk] = useState("Where's it at now?");
  const [why, setWhy] = useState('');
  const [nudge, setNudge] = useState('');
  const started = useRef(0);
  const rideStart = useRef(0);
  const sessionRef = useRef<string | null>(null);

  const riding = stage.at === 'run' && stage.step === 4;
  useEffect(() => {
    if (!riding) return;
    // Every minute: buzz and ask for a new rating.
    const id = window.setInterval(() => {
      setAsk("Where's it at now?");
      setNow(null);
      buzz(vibrate);
    }, 60000);
    return () => window.clearInterval(id);
  }, [riding, vibrate]);

  const finish = async (completed: boolean, did: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, did, sessionId: null });
    const id = await logSession('urge', ms, completed, {
      details: {
        ...(type ? { urge: type } : {}),
        ...(spot ? { spot } : {}),
        ...(feel ? { feel } : {}),
        wave: pts.map((p) => p.v),
        waveSec: pts.map((p) => p.t),
        outcome: did ? 'did' : completed ? 'rode' : 'stopped',
      },
    }).catch(() => null);
    sessionRef.current = id;
    setStage({ at: 'done', completed, did, sessionId: id });
  };
  const reset = () => {
    setType('');
    setSpot('');
    setFeel('');
    setPts([]);
    setNow(null);
    setWhy('');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    const first = pts[0]?.v;
    const last = pts[pts.length - 1]?.v;
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.did ? 'That happens.' : stage.completed ? 'You rode it.' : 'Stopping early counts too.'}
          detail={
            stage.did
              ? "It's information, not failure. Your wave still saved."
              : first !== undefined
                ? `Started at ${first}, now at ${last}.`
                : 'Noticing the urge is part of riding it.'
          }
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          <Wave pts={pts} />
          {type === URGE_HURT && <Safe988 />}
          {stage.did && (
            <label className="field">
              <span className="field__label">
                What set it off? <span className="mind-muted">Optional</span>
              </span>
              <input
                className="field__input"
                value={why}
                maxLength={300}
                onChange={(e) => setWhy(e.target.value)}
                onBlur={() => {
                  // Saved on the session as a private note (never shown in Trends).
                  if (sessionRef.current) void saveNote(sessionRef.current, why);
                }}
                placeholder="Where you were, who was there, what happened"
              />
              <span className="mind-muted mind-small">
                Want to dig into it? <Link to="/mind/s/chain">Chain analysis</Link> walks back through what led up to it.
              </span>
            </label>
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { step } = stage;
    const next = () => {
      if (step === 1 && !pts.length) {
        setNudge('Tap a number to start your wave.');
        return;
      }
      setNudge('');
      if (step === 3) rideStart.current = Date.now();
      setStage({ at: 'run', step: step + 1 });
    };
    return (
      <>
        <PageHeader title={skill.title} subtitle={step < 4 ? `${step + 1} of 5` : 'Riding'} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">What's the urge?</h2>
              <p className="mind-muted">No judgment. Just name it.</p>
              <Options label="What's the urge" options={URGE_TYPES.map((x) => ({ id: x, label: x }))} value={type ? [type] : []} onPick={(x) => setType(type === x ? '' : x)} />
              {type === URGE_HURT && <Safe988 />}
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">How strong is it right now?</h2>
              <p className="mind-muted">0 is barely there, 10 is overwhelming.</p>
              <RateRow label="How strong" value={pts[0]?.v ?? null} onPick={(n) => setPts([{ t: 0, v: n }])} />
              <p className="mind-ack">{nudge}</p>
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">Where do you feel it?</h2>
              <p className="mind-muted">Scan your body. Pick where it shows up most.</p>
              <Options label="Where" options={URGE_SPOTS.map((x) => ({ id: x, label: x }))} value={spot ? [spot] : []} onPick={(x) => setSpot(spot === x ? '' : x)} />
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">What does it feel like?</h2>
              <p className="mind-muted">Just describe it. No need to do anything about it.</p>
              <Options label="What it feels like" options={URGE_FEELS.map((x) => ({ id: x, label: x }))} value={feel ? [feel] : []} onPick={(x) => setFeel(feel === x ? '' : x)} />
            </>
          )}
          {step === 4 && (
            <>
              <h2 className="mind-done__head">Ride it</h2>
              <p className="mind-muted">Don't fight it, don't feed it. Breathe and watch it move.</p>
              <MiniBreath vibrate={false} />
              <p className="mind-group">{ask}</p>
              <RateRow
                label="Where's it at now"
                value={now}
                onPick={(n) => {
                  const t = Math.max(Math.round((Date.now() - rideStart.current) / 1000), (pts[pts.length - 1]?.t ?? 0) + 1);
                  setPts([...pts, { t, v: n }]);
                  setNow(n);
                  setAsk('Got it. Keep riding.');
                  buzz(vibrate);
                }}
              />
              <Wave pts={pts} />
              {type === URGE_HURT && <Safe988 />}
              {offerDistraction(pts) && (
                <>
                  <p className="mind-reflect">Too strong to ride right now? That's okay. A distraction can buy you time until it drops.</p>
                  <Link to="/mind/s/acc" className="btn btn--block">
                    Try a distraction (ACCEPTS)
                  </Link>
                </>
              )}
              <button type="button" className="btn btn--block" onClick={() => void finish(true, true)}>
                I did it anyway
              </button>
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false, false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={step === 4 ? () => void finish(true, false) : next}>
              {step === 4 ? 'It passed' : step === 3 ? 'Start riding' : 'Next'}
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
        <p className="mind-muted">Urges rise, peak and fall like a wave. You'll rate it as you go and watch your own wave draw itself.</p>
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
