// Wise Mind (DBT) and the Both/and builder (also its own quick tool).
// Design: claude/mind-skill-wise-mind.md (project).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { toAnd } from '../feelings';
import { buzz, logSession } from '../data';
import { CrisisLink, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

const STEPS = ['sit', 'emo', 'rea', 'drop', 'wise', 'ba'] as const;

interface BothAnd {
  but: string;
  out: string;
  f: [string, string, string, string];
}
const emptyBa = (): BothAnd => ({ but: '', out: '', f: ['', '', '', ''] });
const baLines = (b: BothAnd) =>
  [b.out || (b.but.trim() ? toAnd(b.but) : ''), b.f[0] && b.f[1] ? `I feel ${b.f[0]} AND ${b.f[1]}.` : '', b.f[2] && b.f[3] ? `I want ${b.f[2]} AND I need ${b.f[3]}.` : ''].filter(Boolean);

function Venn({ emo, rea, wise }: { emo: string; rea: string; wise: string }) {
  return (
    <>
      <svg className="mind-venn" viewBox="0 0 340 170" role="img" aria-label="Emotion mind, wise mind, reasonable mind">
        <circle cx="120" cy="85" r="78" style={{ fill: '#e6a57833', stroke: '#e6a578' }} strokeWidth="2" />
        <circle cx="220" cy="85" r="78" style={{ fill: '#7fa3c933', stroke: '#7fa3c9' }} strokeWidth="2" />
        <text x="78" y="90" fontSize="13" fontWeight="700" textAnchor="middle" style={{ fill: 'var(--text)' }}>Emotion</text>
        <text x="262" y="90" fontSize="13" fontWeight="700" textAnchor="middle" style={{ fill: 'var(--text)' }}>Reasonable</text>
        <text x="170" y="90" fontSize="13" fontWeight="800" textAnchor="middle" style={{ fill: 'var(--mind-link)' }}>Wise</text>
      </svg>
      {emo.trim() && <div className="mind-link" style={{ borderLeftColor: '#e6a578' }}><small>Emotion mind</small>{emo.trim()}</div>}
      {wise.trim() && <div className="mind-link" style={{ borderLeftColor: 'var(--accent)' }}><small>Wise mind</small>{wise.trim()}</div>}
      {rea.trim() && <div className="mind-link" style={{ borderLeftColor: '#7fa3c9' }}><small>Reasonable mind</small>{rea.trim()}</div>}
    </>
  );
}

function BothAndBuilder({ ba, setBa, vibrate }: { ba: BothAnd; setBa: (b: BothAnd) => void; vibrate: boolean }) {
  const setF = (i: number, v: string) => {
    const f = [...ba.f] as BothAnd['f'];
    f[i] = v;
    setBa({ ...ba, f });
  };
  return (
    <>
      <TextLine label='Got a "but" sentence?' value={ba.but} onChange={(v) => setBa({ ...ba, but: v, out: '' })} placeholder="I love him but he hurts me" />
      <button
        type="button"
        className="btn btn--block"
        onClick={() => {
          setBa({ ...ba, out: ba.but.trim() ? toAnd(ba.but) : '' });
          buzz(vibrate);
        }}
      >
        Make it both/and
      </button>
      {ba.out && <p className="mind-say-big">{ba.out}</p>}
      <p className="mind-group">Or fill in a frame</p>
      <p className="mind-muted mind-small">I feel ___ AND ___</p>
      <input className="input" value={ba.f[0]} onChange={(e) => setF(0, e.target.value)} placeholder="angry" aria-label="I feel" />
      <p className="mind-and">AND</p>
      <input className="input" value={ba.f[1]} onChange={(e) => setF(1, e.target.value)} placeholder="still close to them" aria-label="and" />
      <p className="mind-muted mind-small">I want ___ AND I need ___</p>
      <input className="input" value={ba.f[2]} onChange={(e) => setF(2, e.target.value)} placeholder="to quit" aria-label="I want" />
      <p className="mind-and">AND</p>
      <input className="input" value={ba.f[3]} onChange={(e) => setF(3, e.target.value)} placeholder="the paycheck right now" aria-label="I need" />
    </>
  );
}

/** Drop in: a stone sinks through still water for 30 seconds. Breathe in "wise", out "mind". */
function DropIn({ vibrate, onEnd }: { vibrate: boolean; onEnd: () => void }) {
  const [t, setT] = useState(0);
  const [sunk, setSunk] = useState(false);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const s = window.setTimeout(() => setSunk(true), 50);
    const t0 = performance.now();
    let phase = 0;
    const id = window.setInterval(() => {
      const e = (performance.now() - t0) / 1000;
      const p = Math.floor(e / 5) % 2;
      if (p !== phase) {
        phase = p;
        buzz(vibrate);
      }
      setT(e);
      if (e >= 30) {
        window.clearInterval(id);
        end.current();
      }
    }, 200);
    return () => {
      window.clearTimeout(s);
      window.clearInterval(id);
    };
  }, [vibrate]);
  const out = Math.floor(t / 5) % 2 === 1;
  return (
    <>
      <div className="mind-pond" aria-hidden="true">
        <div className={`mind-stone${sunk ? ' is-sunk' : ''}`} />
        <b>{out ? 'Breathe out: mind' : 'Breathe in: wise'}</b>
      </div>
      <p className="mind-muted mind-center">{Math.max(0, Math.ceil(30 - t))} seconds</p>
    </>
  );
}

type Stage = { at: 'setup' } | { at: 'run'; i: number } | { at: 'done'; completed: boolean; sessionId: string | null };

export function WiseMind({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [sit, setSit] = useState('');
  const [emo, setEmo] = useState('');
  const [rea, setRea] = useState('');
  const [wise, setWise] = useState('');
  const [ba, setBa] = useState<BothAnd>(emptyBa);
  const started = useRef(0);

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [
      sit.trim() && `Stuck on: ${sit.trim()}`,
      emo.trim() && `Emotion mind: ${emo.trim()}`,
      rea.trim() && `Reasonable mind: ${rea.trim()}`,
      wise.trim() && `Wise mind: ${wise.trim()}`,
      ...baLines(ba),
    ].filter(Boolean);
    const id = await logSession('wm', ms, completed, { note: lines.join('\n') }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setSit('');
    setEmo('');
    setRea('');
    setWise('');
    setBa(emptyBa());
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone skill={skill} headline={stage.completed ? 'Both got a vote.' : 'Stopping here is okay.'} detail={wise.trim() || 'Wise mind is a practice. Come back anytime.'} sessionId={stage.sessionId} onAgain={reset}>
          {baLines(ba).map((l) => (
            <p key={l} className="mind-say-big">{l}</p>
          ))}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { i } = stage;
    const st = STEPS[i];
    const next = () => (i === STEPS.length - 1 ? void finish(true) : setStage({ at: 'run', i: i + 1 }));
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${i + 1} of ${STEPS.length}`} />
        <section className="card" aria-live="polite">
          {st === 'sit' && (
            <>
              <h2 className="mind-done__head">What are you stuck on?</h2>
              <p className="mind-muted">A situation or a decision. One line.</p>
              <TextLine label="What are you stuck on" value={sit} onChange={setSit} placeholder="Whether to text him back" />
            </>
          )}
          {st === 'emo' && (
            <>
              <h2 className="mind-done__head">Emotion mind</h2>
              <p className="mind-muted">What are your feelings saying? What do you want to do right now?</p>
              <TextLine label="Emotion mind" value={emo} onChange={setEmo} placeholder="Text him right now, I miss him" />
              <Venn emo={emo} rea={rea} wise={wise} />
            </>
          )}
          {st === 'rea' && (
            <>
              <h2 className="mind-done__head">Reasonable mind</h2>
              <p className="mind-muted">What do the facts and logic say?</p>
              <TextLine label="Reasonable mind" value={rea} onChange={setRea} placeholder="Last time it went badly. We broke up for a reason." />
              <Venn emo={emo} rea={rea} wise={wise} />
            </>
          )}
          {st === 'drop' && (
            <>
              <h2 className="mind-done__head">Drop in</h2>
              <p className="mind-muted">Picture a stone sinking slowly through still water to the bottom. Breathe with it.</p>
              <DropIn vibrate={vibrate} onEnd={() => setStage({ at: 'run', i: i + 1 })} />
            </>
          )}
          {st === 'wise' && (
            <>
              <h2 className="mind-done__head">From that quiet center</h2>
              <p className="mind-muted">What's true in both? What would you do if you honored both?</p>
              <TextLine label="Wise mind" value={wise} onChange={setWise} placeholder="I miss him AND I know it's not good for me. I'll wait a day." />
              <Venn emo={emo} rea={rea} wise={wise} />
              <div className="stack">
                <Link to="/mind/s/solve" state={{ about: sit.trim() }} className="mind-opt mind-opt--link" onClick={() => void finish(true)}>
                  There's something to do<span>Solve it</span>
                </Link>
                <Link to="/mind/s/ra" className="mind-opt mind-opt--link" onClick={() => void finish(true)}>
                  It can't change<span>Radical acceptance</span>
                </Link>
              </div>
            </>
          )}
          {st === 'ba' && (
            <>
              <h2 className="mind-done__head">Say it both/and</h2>
              <p className="mind-muted">"But" cancels what came before it. "And" lets both stay true.</p>
              <BothAndBuilder ba={ba} setBa={setBa} vibrate={vibrate} />
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={next}>
              {i === STEPS.length - 1 ? 'Finish' : st === 'drop' ? 'Skip' : 'Next'}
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
        <p className="mind-muted">Give your feelings and the facts both a vote, then find what's true in both.</p>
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

/** Both/and on its own: one screen. */
export function BothAndTool({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const [ba, setBa] = useState<BothAnd>(emptyBa);
  const [done, setDone] = useState<{ sessionId: string | null } | null>(null);
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);

  if (done) {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Both can be true."
          detail="Holding two true things at once takes the pressure off picking a side."
          sessionId={done.sessionId}
          onAgain={() => {
            setBa(emptyBa());
            setDone(null);
          }}
        >
          {baLines(ba).map((l) => (
            <p key={l} className="mind-say-big">{l}</p>
          ))}
        </SkillDone>
      </>
    );
  }
  return (
    <>
      <PageHeader title={skill.title} subtitle="Two things can be true" back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <p className="mind-muted">"But" cancels what came before it. "And" lets both stay true.</p>
        <BothAndBuilder ba={ba} setBa={setBa} vibrate={vibrate} />
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={async () => {
            const lines = baLines(ba);
            setDone({ sessionId: null });
            const id = await logSession('ba', Date.now() - started.current, true, { note: lines.join('\n') }).catch(() => null);
            setDone({ sessionId: id });
          }}
        >
          Done
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
