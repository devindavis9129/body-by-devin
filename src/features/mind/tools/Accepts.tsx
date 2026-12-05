// ACCEPTS (DBT): distraction on purpose. Buy time, then come back. Pick one letter.
// Design: claude/mind-skill-accepts.md (project).
import { CheckBack } from '../CheckBack';
import { inMinutes } from '../checkBackTimes';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import {
  ACCEPTS, ACTIVITIES, EMOTION_PICKS, HELPFUL_ACTS, KIND_TEXTS, NAME_TEN, SENSATIONS, SHELF_UNTIL, type AcceptsId,
} from '../ride';
import { buzz, logSession, saveSkillSettings } from '../data';
import { CrisisLink, Options, Ring, SkillDone, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type Stage = { at: 'setup' } | { at: 'run' } | { at: 'done'; completed: boolean; sessionId: string | null };

export function Accepts({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const savedK = prefs?.skillSettings?.acc?.pick;
  const [k, setK] = useState<AcceptsId>(ACCEPTS.some((a) => a.id === savedK) ? (savedK as AcceptsId) : 'act');
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [pick, setPick] = useState('');
  const [note, setNote] = useState('');
  const started = useRef(0);
  const letter = ACCEPTS.find((a) => a.id === k)!;

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const id = await logSession('acc', ms, completed, { note: note.trim(), details: { letter: k, ...(pick ? { pick } : {}) } }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Time bought."
          detail={`You used ${letter.name.toLowerCase()}. Come back to the problem when you can think.`}
          sessionId={stage.sessionId}
          onAgain={() => {
            setPick('');
            setNote('');
            setStage({ at: 'setup' });
          }}
          againLabel="Try another letter"
        >
          <p className="mind-muted mind-small">Still at a 9? TIPP works on your body first. Dropped? Come back to what set it off when you're ready.</p>
          <CheckBack
            prompt="Check back on it?"
            options={[10, 20, 30].map((m) => ({ label: `${m} min`, at: inMinutes(m) }))}
            title="Quick check: did it drop?"
            body="Still high? TIPP or another letter can help."
            link="/mind/s/acc"
            source="mind:acc"
          />
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${letter.letter} · ${letter.name}`} />
        <section className="card" aria-live="polite">
          <Letter k={k} pick={pick} setPick={setPick} note={note} setNote={setNote} vibrate={vibrate} onTimerEnd={() => void finish(true)} />
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => setStage({ at: 'setup' })}>
              Back
            </button>
            <button type="button" className="btn btn--primary" onClick={() => void finish(true)}>
              Done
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
        <p className="mind-muted">Distraction on purpose: buy some time, then come back to it when you can think.</p>
        <div>
          <p className="mind-label">Pick one</p>
          <div className="mind-letters" role="group" aria-label="Pick one">
            {ACCEPTS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`mind-letter${k === a.id ? ' is-on' : ''}`}
                aria-pressed={k === a.id}
                onClick={() => {
                  setK(a.id);
                  void saveSkillSettings('acc', { pick: a.id });
                }}
              >
                <b>{a.letter}</b>
                {a.name}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => {
            started.current = Date.now();
            setPick('');
            setNote('');
            setStage({ at: 'run' });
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

function Head({ h, s }: { h: string; s: string }) {
  return (
    <>
      <h2 className="mind-done__head">{h}</h2>
      <p className="mind-muted">{s}</p>
    </>
  );
}

function Letter({
  k, pick, setPick, note, setNote, vibrate, onTimerEnd,
}: {
  k: AcceptsId;
  pick: string;
  setPick: (v: string) => void;
  note: string;
  setNote: (v: string) => void;
  vibrate: boolean;
  onTimerEnd: () => void;
}) {
  const one = (label: string, list: string[]) => (
    <Options label={label} options={list.map((x) => ({ id: x, label: x }))} value={pick ? [pick] : []} onPick={(x) => setPick(pick === x ? '' : x)} />
  );

  if (k === 'act') return <Activities pick={pick} one={one} vibrate={vibrate} onTimerEnd={onTimerEnd} />;
  if (k === 'con') return <Contributing one={one} />;
  if (k === 'com') {
    return (
      <>
        <Head h="You've gotten through hard things before" s="Think of a time you got through something hard. What got you through?" />
        <textarea className="input" rows={4} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Only if you want to. This stays on your phone." aria-label="What got you through" />
      </>
    );
  }
  if (k === 'emo') return (<><Head h="Make a different feeling on purpose" s="Pick something that pulls the other way." />{one('Pick one', EMOTION_PICKS)}</>);
  if (k === 'push') return <ShelfIt note={note} setNote={setNote} pick={pick} setPick={setPick} vibrate={vibrate} />;
  if (k === 'tho') return <BrainGame vibrate={vibrate} />;
  return (<><Head h="Wake up your senses" s="Something strong, not painful. Pick one and go do it." />{one('Pick one', SENSATIONS)}</>);
}

function Activities({ pick, one, vibrate, onTimerEnd }: { pick: string; one: (l: string, x: string[]) => ReactElement; vibrate: boolean; onTimerEnd: () => void }) {
  const [timer, setTimer] = useState(false);
  return (
    <>
      <Head h="Do something else for a bit" s="Pick one. Get your hands and eyes busy." />
      {one('Pick one', ACTIVITIES)}
      {timer ? (
        <>
          <Ring seconds={600} vibrate={vibrate} onEnd={onTimerEnd} />
          <p className="mind-muted mind-center">{pick ? `${pick}. Come back when the timer's done.` : "Come back when the timer's done."}</p>
        </>
      ) : (
        <button type="button" className="btn btn--block" onClick={() => setTimer(true)}>
          Start a 10-minute timer
        </button>
      )}
    </>
  );
}

function Contributing({ one }: { one: (l: string, x: string[]) => ReactElement }) {
  const [ack, setAck] = useState('');
  return (
    <>
      <Head h="Do something for someone" s="Helping someone else pulls you out of your own head for a minute." />
      <p className="mind-group">Text someone something kind</p>
      <div className="stack">
        {KIND_TEXTS.map((t) => (
          <button
            key={t}
            type="button"
            className="mind-opt"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(t);
                setAck('Copied. Paste it in a text.');
              } catch {
                setAck("Copy didn't work here. Type it in your texts.");
              }
            }}
          >
            {t}
            <span>Tap to copy</span>
          </button>
        ))}
      </div>
      <p className="mind-ack">{ack}</p>
      <p className="mind-group">Or</p>
      {one('Or pick a small helpful act', HELPFUL_ACTS)}
    </>
  );
}

function ShelfIt({ note, setNote, pick, setPick, vibrate }: { note: string; setNote: (v: string) => void; pick: string; setPick: (v: string) => void; vibrate: boolean }) {
  const until = pick || '1 hour';
  const [shut, setShut] = useState(false);
  const [away, setAway] = useState(false);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return (
    <>
      <Head h="Shelf it" s="Name it in a word or two. It's not gone, it's just on the shelf for now." />
      <input className="input" value={note} maxLength={60} onChange={(e) => setNote(e.target.value)} placeholder="The argument, work stuff..." aria-label="What you're shelving" disabled={shut} />
      <p className="mind-group">Until</p>
      <Options label="Until" options={SHELF_UNTIL.map((x) => ({ id: x, label: x }))} value={[until]} onPick={(x) => !shut && setPick(x)} />
      <div className="mind-shelfbox" aria-hidden="true">
        <div className={`mind-box${away ? ' is-away' : ''}`}>{shut ? (note.trim() || 'It').slice(0, 14) : ''}</div>
      </div>
      {away ? (
        <p className="mind-ack">Shelved until {until.toLowerCase()}. It'll still be there. You don't have to hold it right now.</p>
      ) : (
        <button
          type="button"
          className="btn btn--block"
          disabled={shut}
          onClick={() => {
            setShut(true);
            buzz(vibrate);
            t.current = window.setTimeout(() => setAway(true), 600);
          }}
        >
          Shelve it
        </button>
      )}
    </>
  );
}

function BrainGame({ vibrate }: { vibrate: boolean }) {
  const [game, setGame] = useState<'' | '7' | 'N'>('');
  const [n, setN] = useState(100);
  const [cat] = useState(() => NAME_TEN[Math.floor(Math.random() * NAME_TEN.length)]);
  if (!game) {
    return (
      <>
        <Head h="Give your brain a job" s="Pick a game." />
        <div className="stack">
          <button type="button" className="mind-opt" onClick={() => { setGame('7'); setN(100); }}>
            Count back from 100 by 7s<span>Say the next number in your head, then tap</span>
          </button>
          <button type="button" className="mind-opt" onClick={() => { setGame('N'); setN(0); }}>
            Name 10 things<span>Tap each time you think of one</span>
          </button>
        </div>
      </>
    );
  }
  if (game === '7') {
    const bottom = n - 7 < 0;
    return (
      <>
        <Head h={bottom ? 'You made it to the bottom.' : 'Count back by 7s'} s="What comes next? Think it, then tap to check." />
        <p className="mind-count">{n}</p>
        <button type="button" className="btn btn--primary btn--block" disabled={bottom} onClick={() => { setN(n - 7); buzz(vibrate); }}>
          Next
        </button>
      </>
    );
  }
  return (
    <>
      <Head h={n >= 10 ? 'Ten. Nice.' : `Name 10 ${cat}`} s="Tap each time you think of one." />
      <p className="mind-count">{n}/10</p>
      <button type="button" className="btn btn--primary btn--block" disabled={n >= 10} onClick={() => { setN(n + 1); buzz(vibrate); }}>
        Got one
      </button>
    </>
  );
}

