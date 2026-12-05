// Plan a conversation (DEARMAN with GIVE and FAST built in), plus the 30-second GIVE and FAST checks.
// Design: claude/mind-skill-dearman-give-fast.md (project).
import { CheckBack } from '../CheckBack';
import { inDaysAt9 } from '../checkBackTimes';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { flagWords, VALUES } from '../figure';
import { CHECKS, CONFIDENCE, PRIORITIES, TALK_FEELINGS, attackWords, buildScript, sorryCount, type Priority, type Talk } from '../people';
import { buzz, localVoice, logSession, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, Switch, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

const STEPS = ['who', 'rank', 'D', 'E', 'A', 'R', 'M', 'conf', 'N', 'give', 'fast', 'script'] as const;
type Stage = { at: 'setup' } | { at: 'run'; i: number } | { at: 'done'; completed: boolean; sessionId: string | null };

function Letter({ l, word, badge }: { l: string; word: string; badge?: string }) {
  return (
    <h2 className="mind-done__head">
      <b className="mind-key">{l}</b> · {word} {badge && <span className="mind-soon">{badge}</span>}
    </h2>
  );
}

export function PlanConversation({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const about = (useLocation().state as { about?: string } | null)?.about ?? '';
  const [stage, setStage] = useState<Stage>(about ? { at: 'run', i: 0 } : { at: 'setup' });
  const [who, setWho] = useState(about);
  const [how, setHow] = useState<'In person' | 'By text'>('In person');
  const [rank, setRank] = useState<Priority[]>([]);
  const [t, setT] = useState<Talk>({ describe: '', feelings: [], feelOwn: '', assertType: 'asking for', assert: '', reinforce: '', question: '', validate: '' });
  const [mindful, setMindful] = useState('');
  const [conf, setConf] = useState<string[]>([]);
  const [negotiate, setNegotiate] = useState('');
  const [vals, setVals] = useState<string[]>([]);
  const [truth, setTruth] = useState(false);
  const [out, setOut] = useState('');
  const [ack, setAck] = useState('');
  const started = useRef(0);
  useEffect(() => {
    if (about && !started.current) started.current = Date.now();
  }, [about]);
  useEffect(
    () => () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // No speech here.
      }
    },
    [],
  );
  const set = (p: Partial<Talk>) => setT({ ...t, ...p });
  const badge = (p: Priority) => (rank.includes(p) ? `Your #${rank.indexOf(p) + 1}` : undefined);
  const script = buildScript(t);

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [
      who.trim() && `About: ${who.trim()}`,
      t.assert.trim() && `Assert: I'm ${t.assertType} ${t.assert.trim()}`,
      (out || script) && `Script: ${out || script}`,
      mindful.trim() && `Broken record: ${mindful.trim()}`,
      negotiate.trim() && `If they say no: ${negotiate.trim()}`,
    ].filter(Boolean);
    const id = await logSession('talk', ms, completed, { note: lines.join('\n'), details: { how, priorities: rank, values: vals, truthful: truth } }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Script saved.' : 'Stopping here is okay.'}
          detail={stage.completed ? "You've got your words ready. Saying them once out loud helps." : 'Come back to it when you can.'}
          sessionId={stage.sessionId}
          onAgain={() => setStage({ at: 'setup' })}
        >
          {stage.completed && (
            <CheckBack
              prompt="Check back on how it went?"
              options={[{ label: 'Tomorrow', at: inDaysAt9(1) }, { label: 'In 3 days', at: inDaysAt9(3) }]}
              title="How did the conversation go?"
              body="Tap to look back at your plan."
              link="/mind/s/talk"
              source="mind:talk"
            />
          )}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { i } = stage;
    const st = STEPS[i];
    const flags = st === 'D' ? flagWords(t.describe) : [];
    const attacks = st === 'give' ? attackWords([t.describe, t.assert, t.reinforce, mindful].join(' ')) : [];
    const sorry = st === 'fast' ? sorryCount(`${script} ${mindful}`) : 0;
    const speak = () => {
      try {
        const v = localVoice();
        if (!v) return setAck('No on-device voice found here. Read it out loud yourself.');
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(script);
        u.voice = v;
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
        setAck('Reading with your on-device voice. Nothing leaves your phone.');
      } catch {
        setAck('Read it out loud yourself. Saying it once helps.');
      }
    };
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${i + 1} of ${STEPS.length}`} />
        <section className="card" aria-live="polite">
          {st === 'who' && (
            <>
              <h2 className="mind-done__head">Who, and what about?</h2>
              <TextLine label="One line" value={who} onChange={setWho} placeholder="My roommate, about the dishes" />
              <p className="mind-group">How?</p>
              <Options label="How" options={['In person', 'By text'].map((x) => ({ id: x, label: x }))} value={[how]} onPick={(x) => setHow(x as 'In person' | 'By text')} />
            </>
          )}
          {st === 'rank' && (
            <>
              <h2 className="mind-done__head">What matters most here?</h2>
              <p className="mind-muted">Tap in order: 1st, 2nd, 3rd. Tap again to reset.</p>
              <Options
                label="What matters most"
                options={PRIORITIES.map((p) => ({ id: p.id, label: `${rank.includes(p.id) ? `${rank.indexOf(p.id) + 1}. ` : ''}${p.label}`, sub: p.skill }))}
                value={rank}
                onPick={(id) => setRank(rank.includes(id as Priority) || rank.length === 3 ? [] : [...rank, id as Priority])}
              />
              <p className="mind-muted mind-small">With a partner, the relationship might come first. With a landlord, getting what you want might.</p>
            </>
          )}
          {st === 'D' && (
            <>
              <Letter l="D" word="Describe" badge={badge('obj')} />
              <p className="mind-muted">Just the facts. What a camera would see.</p>
              <textarea className="input" rows={3} value={t.describe} maxLength={400} onChange={(e) => set({ describe: e.target.value })} placeholder="The dishes have been in the sink since Monday." aria-label="Describe" />
              {flags.length > 0 && <p className="mind-reflect">{flags.map((w) => `"${w}" is a read, not a fact.`).join(' ')} Facts land better.</p>}
            </>
          )}
          {st === 'E' && (
            <>
              <Letter l="E" word="Express" />
              <p className="mind-muted">"I feel..." Own your feeling instead of blaming.</p>
              <Options label="I feel" options={TALK_FEELINGS.map((x) => ({ id: x, label: x }))} value={t.feelings} onPick={(x) => set({ feelings: toggleIn(t.feelings, x) })} />
              <TextLine label="Or your own word" value={t.feelOwn} onChange={(v) => set({ feelOwn: v })} max={40} />
            </>
          )}
          {st === 'A' && (
            <>
              <Letter l="A" word="Assert" />
              <p className="mind-muted">Ask clearly, or say no clearly. Don't expect them to guess.</p>
              <Options label="Asking or saying no" options={['asking for', 'saying no to'].map((x) => ({ id: x, label: x }))} value={[t.assertType]} onPick={(x) => set({ assertType: x as Talk['assertType'] })} />
              <TextLine label={`I'm ${t.assertType}...`} value={t.assert} onChange={(v) => set({ assert: v })} placeholder="us to take turns doing the dishes each night" />
            </>
          )}
          {st === 'R' && (
            <>
              <Letter l="R" word="Reinforce" />
              <p className="mind-muted">What's in it for them, or for both of you?</p>
              <TextLine label="Reinforce" value={t.reinforce} onChange={(v) => set({ reinforce: v })} placeholder="That way neither of us has to come home to a mess" />
            </>
          )}
          {st === 'M' && (
            <>
              <Letter l="M" word="Mindful" />
              <p className="mind-muted">Your broken-record line, to repeat calmly if it goes sideways. Don't take the bait if they attack or change the subject.</p>
              <TextLine label="Broken-record line" value={mindful} onChange={setMindful} placeholder="I hear you. I'm still asking that we take turns." />
            </>
          )}
          {st === 'conf' && (
            <>
              <Letter l="A" word="Appear confident" />
              <p className="mind-muted">Tap what you'll do.</p>
              <Options label="Appear confident" options={CONFIDENCE.map((x) => ({ id: x, label: x }))} value={conf} onPick={(x) => setConf(toggleIn(conf, x))} />
            </>
          )}
          {st === 'N' && (
            <>
              <Letter l="N" word="Negotiate" />
              <p className="mind-muted">If they say no, what could you offer or ask instead?</p>
              <TextLine label="Fallback" value={negotiate} onChange={setNegotiate} placeholder="I'll do weekdays if you do weekends" />
            </>
          )}
          {st === 'give' && (
            <>
              <h2 className="mind-done__head">
                GIVE check {badge('rel') && <span className="mind-soon">{badge('rel')}</span>}
              </h2>
              <p className="mind-muted">{rank.indexOf('rel') === 2 ? "Keeping the relationship ranked 3rd here, so this one's optional." : 'Keep the relationship while you ask.'}</p>
              <p className="mind-group"><b className="mind-key">G</b> · Gentle</p>
              {attacks.length ? <p className="mind-reflect">Heads up: "{attacks.join('", "')}" can sound like an attack. Want to soften it?</p> : <p className="mind-muted mind-small">No attack words found. Nice.</p>}
              <TextLine label="I · Interested: one real question you'll ask" value={t.question} onChange={(v) => set({ question: v })} placeholder="What would work for you?" />
              <TextLine label='V · Validate: "I get that..."' value={t.validate} onChange={(v) => set({ validate: v })} placeholder="you've been slammed at work" />
              <p className="mind-muted mind-small"><b className="mind-key">E</b> · Easy manner: light touch, a smile where it fits.</p>
            </>
          )}
          {st === 'fast' && (
            <>
              <h2 className="mind-done__head">
                FAST check {badge('self') && <span className="mind-soon">{badge('self')}</span>}
              </h2>
              <p className="mind-muted">{rank.indexOf('self') === 2 ? "Self-respect ranked 3rd here, so this one's optional." : 'Keep your self-respect while you ask.'}</p>
              <p className="mind-muted mind-small"><b className="mind-key">F</b> · Fair to you AND to them.</p>
              <p className="mind-group"><b className="mind-key">A</b> · No extra apologies</p>
              <p className={sorry > 1 ? 'mind-reflect' : 'mind-muted mind-small'}>{sorry > 1 ? `You apologize ${sorry} times. You don't need to apologize for asking.` : 'Looks good. No over-apologizing.'}</p>
              <p className="mind-group"><b className="mind-key">S</b> · Stick to your values</p>
              <Options label="Values" options={VALUES.map((x) => ({ id: x, label: x }))} value={vals} onPick={(x) => setVals(toggleIn(vals, x))} />
              <Switch label="T · Truthful" sub="No exaggerating, no excuses" on={truth} onChange={setTruth} />
            </>
          )}
          {st === 'script' && (
            <>
              <h2 className="mind-done__head">Your script</h2>
              <p className="mind-muted">{how === 'By text' ? 'Read it over, tweak it, copy it into your texts.' : 'Talking points. Practice them out loud.'}</p>
              {how === 'By text' ? (
                <>
                  <textarea className="input" rows={6} value={out || script} onChange={(e) => setOut(e.target.value)} aria-label="Your message" />
                  <button
                    type="button"
                    className="btn btn--block"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(out || script);
                        setAck('Copied. Paste it into your texts.');
                        buzz(vibrate);
                      } catch {
                        setAck("Copy didn't work here. Select the text and copy it.");
                      }
                    }}
                  >
                    Copy
                  </button>
                </>
              ) : (
                <>
                  <div className="mind-plan">
                    {[
                      t.validate.trim() && `Validate: I get that ${t.validate.trim().replace(/^i get that\s*/i, '')}`,
                      t.describe.trim() && `Describe: ${t.describe.trim()}`,
                      (t.feelings.length || t.feelOwn.trim()) && `Express: I feel ${[...t.feelings, t.feelOwn.trim()].filter(Boolean).join(' and ')}`,
                      t.assert.trim() && `Assert: I'm ${t.assertType} ${t.assert.trim()}`,
                      t.reinforce.trim() && `Reinforce: ${t.reinforce.trim()}`,
                      t.question.trim() && `Ask: ${t.question.trim()}`,
                    ]
                      .filter(Boolean)
                      .map((l) => (
                        <p key={l as string}>{l}</p>
                      ))}
                  </div>
                  <button type="button" className="btn btn--block" onClick={speak}>
                    Practice it (read aloud)
                  </button>
                </>
              )}
              <p className="mind-ack">{ack}</p>
              {mindful.trim() && <p className="mind-reflect"><b>If it goes sideways:</b> "{mindful.trim()}"</p>}
              {negotiate.trim() && <p className="mind-reflect"><b>If they say no:</b> {negotiate.trim()}</p>}
              {conf.length > 0 && <p className="mind-muted mind-small">Remember: {conf.join(' · ')}</p>}
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button type="button" className="btn btn--primary" onClick={() => (st === 'script' ? void finish(true) : setStage({ at: 'run', i: i + 1 }))}>
              {st === 'script' ? 'Save' : 'Next'}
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
          <span className="mind-tag mind-tag--need">Deal with people</span>
          <span className="mind-tag">{skill.kind}</span>
        </div>
        <p className="mind-muted">Build what you'll say, step by step (DEARMAN), with GIVE and FAST checks built in. Ends with a text you can copy or talking points to practice.</p>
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

/** GIVE or FAST on its own: four tap-to-commit items, about 30 seconds. */
export function QuickCheck({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const kind = skill.id === 'fast' ? 'fast' : 'give';
  const [done, setDone] = useState<string[]>([]);
  const [result, setResult] = useState<{ sessionId: string | null } | null>(null);
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);

  if (result) {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline="Ready."
          detail={`${done.length} of 4 locked in.`}
          sessionId={result.sessionId}
          onAgain={() => {
            setDone([]);
            setResult(null);
          }}
        />
      </>
    );
  }
  return (
    <>
      <PageHeader title={skill.title} subtitle="30 seconds" back backTo={`/mind/shelf/${skill.shelf}`} />
      <section className="card">
        <h2 className="mind-done__head">{kind === 'give' ? 'Keep the relationship' : 'Keep your self-respect'}</h2>
        <p className="mind-muted">Tap each one as you commit to it.</p>
        <div className="stack">
          {CHECKS[kind].map((c) => (
            <button
              key={c.name}
              type="button"
              className={`mind-opt${done.includes(c.name) ? ' is-on' : ''}`}
              aria-pressed={done.includes(c.name)}
              onClick={() => {
                setDone(toggleIn(done, c.name));
                buzz(vibrate);
              }}
            >
              <b>{c.name[0]}</b> · {c.name}
              <span>{c.cue}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={async () => {
            setResult({ sessionId: null });
            const id = await logSession(kind, Date.now() - started.current, true, { details: { checked: done } }).catch(() => null);
            setResult({ sessionId: id });
          }}
        >
          Ready
        </button>
        <WhyThisWorks skill={skill} />
        <CrisisLink />
      </section>
    </>
  );
}
