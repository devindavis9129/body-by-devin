// Body scan, feet up: one area per screen, moves on by itself. Tight or Sore marks can go
// on today's body map at the end. Design: claude/mind-skill-body-scan.md (project).
import { useEffect, useMemo, useRef, useState } from 'react';
import { data, useMindPrefs, type BodyCheckIn, type Level, type ZoneId } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { geometry } from '../../bodymap/geometry';
import { BACK, FRONT, ZONES, localDay } from '../../bodymap/logic';
import { mmss } from '../breath';
import { buzz, logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';
import { SCAN_AREAS, scanToBodyMap, type ScanLength, type ScanMark as Mark, type ScanPart as Part } from '../calm';

const SECONDS: Record<ScanLength, number> = { standard: 23, quick: 24 };
const UCLA_BODY_SCAN = 'https://www.uclahealth.org/programs/uclamindful/free-guided-meditations/weekly-meditations-talks/health-and-wellness-meditations';
const LEVEL_RANK: Record<Level, number> = { mild: 1, moderate: 2, bad: 3 };

const listWords = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** Small figure with the current area lit. Shapes are fixed markup from the body map, never user input. */
function Figure({ parts }: { parts: Part[] }) {
  const g = useMemo(() => geometry(), []);
  const back = parts.some((p) => p === 'back' || p === 'glutes' || p === 'hamstrings');
  const list = back ? BACK : FRONT;
  const lit = new Set<Part>(parts);
  const feet = '<path d="M106 356 C106 368 108 374 113 374 C120 374 121 368 116 356 Z"/><path d="M94 356 C94 368 92 374 87 374 C80 374 79 368 84 356 Z"/>';
  return (
    <svg className="mind-fig" viewBox="0 0 200 380" aria-hidden="true">
      <defs>
        <clipPath id="mind-ct"><path d={g.torso} /></clipPath>
        <clipPath id="mind-ca"><path d={g.arms} /></clipPath>
        <clipPath id="mind-cl"><path d={g.legs} /></clipPath>
      </defs>
      <g className="mind-fig__base" dangerouslySetInnerHTML={{ __html: g.base }} />
      {list.map((z) => (
        <g
          key={z}
          className={`mind-fig__z${lit.has(z) ? ' is-lit' : ''}`}
          clipPath={g.zones[z].clip ? `url(#mind-c${g.zones[z].clip})` : undefined}
          dangerouslySetInnerHTML={{ __html: g.zones[z].svg }}
        />
      ))}
      <g className={`mind-fig__z${lit.has('face') ? ' is-lit' : ' mind-fig__base'}`} dangerouslySetInnerHTML={{ __html: g.head }} />
      {lit.has('feet') && <g className="mind-fig__z is-lit" dangerouslySetInnerHTML={{ __html: feet }} />}
    </svg>
  );
}

type Stage =
  | { at: 'setup' }
  | { at: 'scan' }
  | { at: 'done'; completed: boolean; areas: number; sessionId: string | null; tight: ZoneId[]; sore: ZoneId[] };

export function BodyScan({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const [length, setLength] = useState<ScanLength>(prefs?.skillSettings?.bs?.len === 'quick' ? 'quick' : 'standard');
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const vibrate = prefs?.vibrate ?? true;

  if (stage.at === 'scan') {
    return (
      <>
        <PageHeader title={skill.title} />
        <ScanRunner
          length={length}
          vibrate={vibrate}
          onEnd={async (ms, completed, areas, marks) => {
            const map = scanToBodyMap(length, marks);
            setStage({ at: 'done', completed, areas, sessionId: null, ...map });
            const id = await logSession('bs', ms, completed).catch(() => null);
            setStage({ at: 'done', completed, areas, sessionId: id, ...map });
          }}
        />
      </>
    );
  }

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        {(stage.tight.length > 0 || stage.sore.length > 0) && <AddToMap tight={stage.tight} sore={stage.sore} />}
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Nice work.' : 'Stopping early counts too.'}
          detail={stage.areas > 0 ? `You checked in with ${stage.areas} area${stage.areas === 1 ? '' : 's'}.` : 'Even a moment of noticing counts.'}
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
          <p className="mind-label">How long?</p>
          <Options
            label="How long"
            options={[
              { id: 'quick', label: 'Quick', sub: 'about 2 min, 5 areas' },
              { id: 'standard', label: 'Standard', sub: 'about 5 min, 13 areas' },
            ]}
            value={[length]}
            onPick={(id) => {
              setLength(id as ScanLength);
              void saveSkillSettings('bs', { len: id });
            }}
          />
          <p className="mind-muted mind-small">
            Want it longer?{' '}
            <a href={UCLA_BODY_SCAN} target="_blank" rel="noopener noreferrer">
              UCLA Mindful's free 14-minute body scan audio
            </a>
            .
          </p>
        </div>
        <p className="mind-muted">Starts at your feet and works up. Sit or lie down, eyes open or closed.</p>
        <button type="button" className="btn btn--primary btn--block" onClick={() => setStage({ at: 'scan' })}>
          Start
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

function ScanRunner({
  length,
  vibrate,
  onEnd,
}: {
  length: ScanLength;
  vibrate: boolean;
  onEnd: (ms: number, completed: boolean, areas: number, marks: Record<number, Mark>) => void;
}) {
  const areas = SCAN_AREAS[length];
  const per = SECONDS[length] * 1000;
  const [i, setI] = useState(0);
  const [half, setHalf] = useState(false);
  const [paused, setPaused] = useState(false);
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const bar = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const s = useRef({ i: 0, t: 0, total: 0, paused: false, done: false });
  const marksRef = useRef(marks);
  const endRef = useRef(onEnd);
  useEffect(() => {
    marksRef.current = marks;
    endRef.current = onEnd;
  }, [marks, onEnd]);

  const next = () => {
    const st = s.current;
    if (st.done) return;
    if (st.i + 1 >= areas.length) {
      st.done = true;
      endRef.current(st.total, true, areas.length, marksRef.current);
      return;
    }
    st.i++;
    st.t = 0;
    setI(st.i);
    setHalf(false);
    buzz(vibrate);
  };
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });

  useEffect(() => {
    buzz(vibrate);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const st = s.current;
      const dt = Math.min(100, now - last);
      last = now;
      if (!st.paused && !st.done) {
        st.t += dt;
        st.total += dt;
        if (st.t > per / 2) setHalf(true);
        if (st.t >= per) nextRef.current();
        if (bar.current) bar.current.style.width = `${Math.min(100, (st.t / per) * 100)}%`;
        if (left.current) left.current.textContent = `${mmss(((areas.length - st.i) * per - st.t) / 1000)} left`;
      }
      if (!st.done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [per, areas.length, vibrate]);

  const area = areas[i];
  return (
    <section className="card mind-scan" aria-live="polite">
      <div className="mind-run__top">
        <span>
          Area {i + 1} of {areas.length}
        </span>
        <span ref={left} />
      </div>
      <div className="mind-bar">
        <div ref={bar} />
      </div>
      <Figure parts={area.parts} />
      <h2 className="mind-done__head mind-center">{area.name}</h2>
      <p className="mind-cue">
        {half ? 'Breathe into it. Let it soften on the way out.' : "Notice what's there. Tight, loose, warm, nothing at all. All of it's fine."}
      </p>
      <Options
        label="How does it feel? Optional"
        options={[
          { id: 'loose', label: 'Loose' },
          { id: 'tight', label: 'Tight' },
          { id: 'sore', label: 'Sore' },
        ]}
        value={marks[i] ? [marks[i]] : []}
        onPick={(id) =>
          setMarks((m) => {
            const n = { ...m };
            if (n[i] === id) delete n[i];
            else n[i] = id as Mark;
            return n;
          })
        }
      />
      <div className="mind-ctrl mind-ctrl--3">
        <button
          type="button"
          className="btn"
          onClick={() => {
            s.current.paused = !s.current.paused;
            setPaused(s.current.paused);
          }}
        >
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className="btn" onClick={next}>
          {i === areas.length - 1 ? 'Finish' : 'Next'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const st = s.current;
            if (st.done) return;
            st.done = true;
            endRef.current(st.total, false, st.i, marksRef.current);
          }}
        >
          I'm done
        </button>
      </div>
    </section>
  );
}

/** "Add to today's body map?" Tight logs as Stiff (mild), Sore as Sore (mild), without lowering anything already logged. */
function AddToMap({ tight, sore }: { tight: ZoneId[]; sore: ZoneId[] }) {
  const [state, setState] = useState<'ask' | 'saving' | 'saved' | 'error'>('ask');
  const name = (z: ZoneId) => ZONES[z].toLowerCase();
  const parts = [
    tight.length ? `tightness in your ${listWords(tight.map(name))}` : '',
    sore.length ? `soreness in your ${listWords(sore.map(name))}` : '',
  ].filter(Boolean);
  const save = async () => {
    setState('saving');
    try {
      // Same day key the body map uses.
      const date = localDay();
      const existing = new Map((await data.getBodyCheckIns(date)).map((c) => [c.zone, c]));
      const bump = (feel: BodyCheckIn['feel'], k: 'stiff' | 'sore') => {
        const cur = feel[k];
        return cur && LEVEL_RANK[cur] >= LEVEL_RANK.mild ? feel : { ...feel, [k]: 'mild' as Level };
      };
      for (const z of new Set([...tight, ...sore])) {
        const old = existing.get(z);
        let feel: BodyCheckIn['feel'] = { ...(old?.feel ?? {}) };
        if (tight.includes(z)) feel = bump(feel, 'stiff');
        if (sore.includes(z)) feel = bump(feel, 'sore');
        await data.saveBodyCheckIn({ date, zone: z, fine: false, feel, followUps: old?.followUps ?? {}, savedAt: new Date().toISOString() });
      }
      setState('saved');
    } catch {
      setState('error');
    }
  };
  return (
    <section className="card">
      <p>You noticed {parts.join(', and ')}.</p>
      {state === 'saved' ? (
        <p className="mind-ack">Added to today's body map.</p>
      ) : (
        <button type="button" className="btn btn--block" disabled={state === 'saving'} onClick={save}>
          Add to today's body map
        </button>
      )}
      {state === 'error' && <p className="mind-ack">That didn't save. Try again.</p>}
    </section>
  );
}
