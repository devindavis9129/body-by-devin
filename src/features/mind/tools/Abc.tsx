// ABC (DBT): Accumulate positives, Build mastery, Cope ahead. No streaks, no guilt.
// Cope ahead rehearsal can read aloud with an ON-DEVICE voice only (nothing leaves the phone).
// Design: claude/mind-skill-abc.md (project).
import { CheckBack } from '../CheckBack';
import { inDaysAt9, inMinutes } from '../checkBackTimes';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMindPrefs, useMindSessions } from '../../../data';
import { todayISO } from '../../../lib/dates';
import { PageHeader } from '../../../ui/PageHeader';
import { COPE_WHEN, FAMILIES, GOOD_THINGS, SMALL_WINS, copeLines } from '../feelings';
import { BUILT_SKILLS, SKILLS } from '../skills';
import { buzz, localVoice, logSession, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

type Stage = { at: 'home' } | { at: 'cope'; step: number } | { at: 'done'; sessionId: string | null };

export function Abc({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const sessions = useMindSessions();
  const today = todayISO();
  const [stage, setStage] = useState<Stage>({ at: 'home' });
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [what, setWhat] = useState('');
  const [when, setWhen] = useState('Tomorrow');
  const [fams, setFams] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [line, setLine] = useState(0);
  const [reading, setReading] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const started = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const readingRef = useRef(false);

  const abc = (sessions ?? []).filter((s) => s.skillId === 'abc');
  const doneToday = (part: string) => abc.some((s) => s.date === today && s.details.part === part);
  const week = abc.filter((s) => s.date >= daysAgo(6));
  const weekA = week.filter((s) => s.details.part === 'A').length;
  const weekB = week.filter((s) => s.details.part === 'B').length;

  // Skills you've rated "helped" show first.
  const skillChoices = useMemo(() => {
    const helped = new Map<string, number>();
    for (const s of sessions ?? []) if (s.helped === 'yes') helped.set(s.skillId, (helped.get(s.skillId) ?? 0) + 1);
    return SKILLS.filter((s) => BUILT_SKILLS.has(s.id) && !['abc', 'traps', 'please', 'map'].includes(s.id)).sort((x, y) => (helped.get(y.id) ?? 0) - (helped.get(x.id) ?? 0));
  }, [sessions]);
  const lines = copeLines(what, when, fams, skills);

  const stopReading = () => {
    readingRef.current = false;
    setReading(false);
    window.clearTimeout(timer.current);
    try {
      window.speechSynthesis.cancel();
    } catch {
      // No speech here.
    }
  };
  useEffect(() => () => stopReading(), []);

  const readFrom = (i: number) => {
    if (!readingRef.current) return;
    if (i >= lines.length) {
      stopReading();
      setStage({ at: 'cope', step: 4 });
      return;
    }
    setLine(i);
    try {
      const u = new SpeechSynthesisUtterance(lines[i]);
      const v = localVoice();
      if (v) u.voice = v;
      u.rate = 0.9;
      u.onend = () => {
        timer.current = window.setTimeout(() => readFrom(i + 1), 2500);
      };
      window.speechSynthesis.speak(u);
    } catch {
      stopReading();
    }
  };

  const markDone = async (part: 'A' | 'B', pick: string) => {
    buzz(vibrate);
    await logSession('abc', 0, true, { note: pick.trim(), details: { part, ...(pick.trim() ? { pick: pick.trim() } : {}) } }).catch(() => null);
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Planned and practiced."
          detail="You've rehearsed it once. That makes the real thing a little easier."
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'home' })}
          againLabel="Back to ABC"
        >
          <div className="mind-plan">
            <p>
              <b className="mind-key">When:</b> {when}
            </p>
            <p>
              <b className="mind-key">What:</b> {what.trim() || 'Something hard'}
            </p>
            <p>
              <b className="mind-key">Might feel:</b> {fams.join(', ') || 'Not sure yet'}
            </p>
            <p>
              <b className="mind-key">Plan:</b> {skills.join(', then ') || 'Pick a skill'}
            </p>
          </div>
          <CheckBack
            prompt="Remind me before it?"
            options={[{ label: 'In 1 hour', at: inMinutes(60) }, { label: 'Tomorrow 9 AM', at: inDaysAt9(1) }]}
            allowPick
            title="Your cope ahead plan"
            body={`Your plan: ${skills.join(', then ') || 'your skills'}`}
            link="/mind/s/abc"
            source="mind:abc"
          />
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'cope') {
    const { step } = stage;
    const go = (n: number) => {
      stopReading();
      setStage(n < 0 ? { at: 'home' } : { at: 'cope', step: n });
    };
    const finishCope = async () => {
      stopReading();
      const ms = Date.now() - started.current;
      setStage({ at: 'done', sessionId: null });
      const id = await logSession('abc', ms, true, { note: what.trim(), details: { part: 'C', when, feelings: fams, skills } }).catch(() => null);
      setStage({ at: 'done', sessionId: id });
    };
    const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    return (
      <>
        <PageHeader title="Cope ahead" subtitle={step === 3 ? `${line + 1} of ${lines.length}` : `${step + 1} of 4`} />
        <section className="card" aria-live="polite">
          {step === 0 && (
            <>
              <h2 className="mind-done__head">What's coming up that might be hard?</h2>
              <p className="mind-muted">One line, and when.</p>
              <TextLine label="What's coming up" value={what} onChange={setWhat} placeholder="Meeting with my boss" />
              <Options label="When" options={COPE_WHEN.map((x) => ({ id: x, label: x }))} value={[when]} onPick={setWhen} />
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mind-done__head">What will you probably feel?</h2>
              <p className="mind-muted">Pick any.</p>
              <Options label="Feelings" options={FAMILIES.slice(0, 11).map((f) => ({ id: f.name, label: f.name }))} value={fams} onPick={(x) => setFams(toggleIn(fams, x))} />
            </>
          )}
          {step === 2 && (
            <>
              <h2 className="mind-done__head">Which skills will you use?</h2>
              <p className="mind-muted">The ones you've said helped show first.</p>
              <Options label="Skills" options={skillChoices.map((s) => ({ id: s.title, label: s.title }))} value={skills} onPick={(x) => setSkills(toggleIn(skills, x))} />
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="mind-done__head">Rehearse it</h2>
              <p className="mind-say-big mind-rehearse">{lines[Math.min(line, lines.length - 1)]}</p>
              <button
                type="button"
                className="btn btn--block"
                onClick={() => {
                  if (reading) return stopReading();
                  if (!hasSpeech || !localVoice()) {
                    setVoiceNote('No on-device voice found here. Tap through instead.');
                    return;
                  }
                  readingRef.current = true;
                  setReading(true);
                  readFrom(line);
                }}
              >
                {reading ? 'Stop reading' : 'Read it to me'}
              </button>
              <p className="mind-muted mind-small">
                {voiceNote || (hasSpeech ? "Uses your phone's on-device voice only. Nothing leaves your phone." : "Read-aloud isn't available here. Tap through instead.")}
              </p>
            </>
          )}
          <div className="mind-ctrl">
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (step === 3 && line > 0) {
                  stopReading();
                  setLine(line - 1);
                } else go(step - 1);
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (step === 3) {
                  stopReading();
                  if (line < lines.length - 1) setLine(line + 1);
                  else void finishCope();
                } else {
                  if (step === 2) setLine(0);
                  go(step + 1);
                }
              }}
            >
              {step === 2 ? 'Rehearse it' : step === 3 && line >= lines.length - 1 ? 'Finish' : 'Next'}
            </button>
          </div>
        </section>
      </>
    );
  }

  const card = (L: 'A' | 'B', title: string, sub: string, list: string[], val: string, set: (v: string) => void, extra: ReactNode) => {
    const done = doneToday(L);
    return (
      <div className="mind-sort">
        <p className="mind-abc">
          <b>{L}</b> {title}
        </p>
        <p className="mind-muted mind-small">{sub}</p>
        <Options label={title} options={list.map((x) => ({ id: x, label: x }))} value={list.includes(val) ? [val] : []} onPick={(x) => set(val === x ? '' : x)} />
        <input className="input" value={list.includes(val) ? '' : val} maxLength={120} onChange={(e) => set(e.target.value)} placeholder="Or your own" aria-label={`${title}: your own`} />
        <button type="button" className={`btn btn--block${done ? ' btn--primary' : ''}`} disabled={done} onClick={() => void markDone(L, val)}>
          {done ? 'Done today ✓' : 'Mark it done'}
        </button>
        {extra}
      </div>
    );
  };

  return (
    <>
      <PageHeader title={skill.title} subtitle={skill.blurb} back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <div className="mind-tags">
          <span className="mind-tag mind-tag--need">Feelings</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        {card('A', 'Accumulate positives', 'One thing today just for enjoyment.', GOOD_THINGS, a, setA, (
          <p className="mind-muted mind-small">
            Long-term positives (living by your values) live in <Link to="/mind/s/map">Life Map</Link>.
          </p>
        ))}
        {card('B', 'Build mastery', "One thing that's a little hard and makes you feel capable. Not huge, just a stretch.", SMALL_WINS, b, setB, null)}
        <div className="mind-sort">
          <p className="mind-abc">
            <b>C</b> Cope ahead
          </p>
          <p className="mind-muted mind-small">Something hard coming up? Plan it and rehearse it now.</p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => {
              started.current = Date.now();
              setLine(0);
              setStage({ at: 'cope', step: 0 });
            }}
          >
            Plan for something hard
          </button>
        </div>
        <p className="mind-muted mind-center mind-small">
          This week: {weekA} good thing{weekA === 1 ? '' : 's'}, {weekB} small win{weekB === 1 ? '' : 's'}.
        </p>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}

