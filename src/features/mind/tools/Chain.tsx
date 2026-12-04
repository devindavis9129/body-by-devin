// Chain analysis (DBT): curious, not critical. Always ends with "break the chain".
// Can start prefilled from urge surfing's "I did it anyway" (router state `behavior`, `prompt`).
// Design: claude/mind-skill-chain-analysis.md (project).
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMindPrefs } from '../../../data';
import { PageHeader } from '../../../ui/PageHeader';
import { CHAIN_AFTER, CHAIN_BEHAVIORS, CHAIN_HURT, CHAIN_VULNERABLE, LINK_TYPES, fixesFor, type ChainPart, type LinkType } from '../figure';
import { getSkill } from '../skills';
import { buzz, logSession, saveSkillSettings, toggleIn } from '../data';
import { CrisisLink, Options, SkillDone, TextLine, WhyThisWorks } from '../parts';
import type { ToolProps } from '../SkillScreen';

type StepId = 'beh' | 'vul' | 'prompt' | 'links' | 'after' | 'fix' | 'repair';
type Len = 'quick' | 'full';
const STEPS: Record<Len, StepId[]> = {
  quick: ['beh', 'prompt', 'links', 'fix'],
  full: ['beh', 'vul', 'prompt', 'links', 'after', 'fix', 'repair'],
};
type Stage = { at: 'setup' } | { at: 'run'; i: number } | { at: 'done'; completed: boolean; sessionId: string | null };
interface Card {
  part: ChainPart;
  label: string;
  text: string;
  color: string;
}

function ChainView({ cards, sel, onTap }: { cards: Card[]; sel?: number; onTap?: (i: number) => void }) {
  if (!cards.length) return null;
  return (
    <ol className="mind-chain">
      {cards.map((c, i) => (
        <li key={i}>
          {onTap ? (
            <button type="button" className={`mind-link${sel === i ? ' is-on' : ''}`} style={{ borderLeftColor: c.color }} onClick={() => onTap(i)}>
              <small>{c.label}</small>
              {c.text}
            </button>
          ) : (
            <div className="mind-link" style={{ borderLeftColor: c.color }}>
              <small>{c.label}</small>
              {c.text}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

export function Chain({ skill, initial }: ToolProps) {
  const prefs = useMindPrefs() ?? initial;
  const vibrate = prefs?.vibrate ?? true;
  const pre = useLocation().state as { behavior?: string; prompt?: string } | null;
  const [len, setLen] = useState<Len>(prefs?.skillSettings?.chain?.len === 'quick' ? 'quick' : 'full');
  const [stage, setStage] = useState<Stage>({ at: 'setup' });
  const [behChip, setBehChip] = useState('');
  const [beh, setBeh] = useState(pre?.behavior ?? '');
  const [vul, setVul] = useState<string[]>([]);
  const [prompt, setPrompt] = useState(pre?.prompt ?? '');
  const [links, setLinks] = useState<{ type: LinkType; text: string }[]>([]);
  const [lt, setLt] = useState<LinkType>('thought');
  const [linkText, setLinkText] = useState('');
  const [now, setNow] = useState<string[]>([]);
  const [later, setLater] = useState('');
  const [sel, setSel] = useState<number | undefined>(undefined);
  const [repair, setRepair] = useState('');
  const [nextTime, setNextTime] = useState('');
  const started = useRef(0);
  const steps = STEPS[len];

  const cards: Card[] = [
    ...(vul.length ? [{ part: 'vul' as const, label: 'Vulnerable', text: vul.join(', '), color: '#8a8aa0' }] : []),
    ...(prompt.trim() ? [{ part: 'prompt' as const, label: 'What set it off', text: prompt.trim(), color: '#c9a77a' }] : []),
    ...links.map((l) => {
      const t = LINK_TYPES.find((x) => x.id === l.type)!;
      return { part: l.type, label: t.label, text: l.text, color: t.color };
    }),
    { part: 'beh' as const, label: 'What happened', text: beh.trim() || behChip || 'The behavior', color: 'var(--text)' },
    ...(now.length || later.trim()
      ? [{ part: 'after' as const, label: 'After', text: [now.length ? `Right after: ${now.join(', ')}` : '', later.trim() ? `Later: ${later.trim()}` : ''].filter(Boolean).join(' · '), color: '#8a8aa0' }]
      : []),
  ];

  const finish = async (completed: boolean) => {
    const ms = Date.now() - started.current;
    setStage({ at: 'done', completed, sessionId: null });
    const lines = [
      `What happened: ${beh.trim() || behChip || '-'}`,
      prompt.trim() && `Set off by: ${prompt.trim()}`,
      ...links.map((l) => `${LINK_TYPES.find((x) => x.id === l.type)!.label}: ${l.text}`),
      later.trim() && `Later: ${later.trim()}`,
      repair.trim() && `Make right: ${repair.trim()}`,
      nextTime.trim() && `Next time: ${nextTime.trim()}`,
    ].filter(Boolean);
    const id = await logSession('chain', ms, completed, {
      note: lines.join('\n'),
      details: { ...(behChip ? { behavior: behChip } : {}), vulnerable: vul, linkTypes: links.map((l) => l.type), after: now },
    }).catch(() => null);
    setStage({ at: 'done', completed, sessionId: id });
  };
  const reset = () => {
    setBehChip('');
    setBeh('');
    setVul([]);
    setPrompt('');
    setLinks([]);
    setNow([]);
    setLater('');
    setSel(undefined);
    setRepair('');
    setNextTime('');
    setStage({ at: 'setup' });
  };

  if (stage.at === 'done') {
    return (
      <>
        <PageHeader title={skill.title} />
        <SkillDone
          skill={skill}
          headline={stage.completed ? 'Chain saved.' : 'Stopping here is okay.'}
          detail={nextTime.trim() ? `Next time: ${nextTime.trim()}` : 'Seeing the links shows you where to step in next time.'}
          sessionId={stage.sessionId}
          onAgain={reset}
        >
          <ChainView cards={cards} />
          {behChip === CHAIN_HURT && <HurtNote />}
        </SkillDone>
      </>
    );
  }

  if (stage.at === 'run') {
    const { i } = stage;
    const st = steps[i];
    const last = i === steps.length - 1;
    const selCard = sel !== undefined ? cards[sel] : undefined;
    const fixes = selCard ? fixesFor(selCard.part) : [];
    return (
      <>
        <PageHeader title={skill.title} subtitle={`${i + 1} of ${steps.length}`} />
        <section className="card" aria-live="polite">
          {st === 'beh' && (
            <>
              <h2 className="mind-done__head">What happened?</h2>
              <p className="mind-muted">The thing you want to understand. Curious, not critical.</p>
              <Options label="What happened" options={CHAIN_BEHAVIORS.map((x) => ({ id: x, label: x }))} value={behChip ? [behChip] : []} onPick={(x) => setBehChip(behChip === x ? '' : x)} />
              <TextLine label="In a few words" value={beh} onChange={setBeh} optional />
              {behChip === CHAIN_HURT && <HurtNote />}
            </>
          )}
          {st === 'vul' && (
            <>
              <h2 className="mind-done__head">What made you vulnerable?</h2>
              <p className="mind-muted">Earlier today or yesterday. Pick any that fit.</p>
              <Options label="What made you vulnerable" options={CHAIN_VULNERABLE.map((x) => ({ id: x, label: x }))} value={vul} onPick={(x) => setVul(toggleIn(vul, x))} />
            </>
          )}
          {st === 'prompt' && (
            <>
              <h2 className="mind-done__head">What set it off?</h2>
              <p className="mind-muted">What happened right before it started?</p>
              <TextLine label="What set it off" value={prompt} onChange={setPrompt} placeholder="Got a text from my ex" />
            </>
          )}
          {st === 'links' && (
            <>
              <h2 className="mind-done__head">The links</h2>
              <p className="mind-muted">What came next, step by step? Add as many as you need.</p>
              <Options label="Link type" options={LINK_TYPES.map((x) => ({ id: x.id, label: x.label }))} value={[lt]} onPick={(x) => setLt(x as LinkType)} />
              <div className="mind-addrow">
                <input className="field__input" value={linkText} maxLength={160} onChange={(e) => setLinkText(e.target.value)} placeholder={'"They don\'t care", chest got tight...'} aria-label="Link" />
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const t = linkText.trim();
                    if (!t) return;
                    setLinks([...links, { type: lt, text: t }]);
                    setLinkText('');
                    buzz(vibrate);
                  }}
                >
                  + Add
                </button>
              </div>
              <ChainView cards={cards} />
            </>
          )}
          {st === 'after' && (
            <>
              <h2 className="mind-done__head">What happened after?</h2>
              <p className="mind-muted">This shows why it worked in the moment, and what it cost.</p>
              <p className="mind-group">Right after, I felt</p>
              <Options label="Right after" options={CHAIN_AFTER.map((x) => ({ id: x, label: x }))} value={now} onPick={(x) => setNow(toggleIn(now, x))} />
              <TextLine label="Later, for me or for others" value={later} onChange={setLater} placeholder="Missed work, they were hurt, felt worse..." />
            </>
          )}
          {st === 'fix' && (
            <>
              <h2 className="mind-done__head">Break the chain</h2>
              <p className="mind-muted">Tap any card to see a skill that could break it there next time.</p>
              <ChainView cards={cards} sel={sel} onTap={setSel} />
              {selCard &&
                (fixes.length ? (
                  <>
                    <p className="mind-reflect">
                      At "<b>{selCard.text}</b>", try:
                    </p>
                    <div className="stack">
                      {fixes.map((id) => (
                        <Link key={id} to={`/mind/s/${id}`} state={id === 'solve' ? { about: nextTime.trim() || prompt.trim() } : undefined} className="mind-opt mind-opt--link">
                          {getSkill(id)!.title}
                          <span>Open this skill</span>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mind-muted mind-small">That's the outcome. Tap an earlier card to find a break point.</p>
                ))}
            </>
          )}
          {st === 'repair' && (
            <>
              <h2 className="mind-done__head">Repair and prevent</h2>
              <p className="mind-muted">Optional. Both are about next time, not punishment.</p>
              <TextLine label="Anything to make right?" value={repair} onChange={setRepair} placeholder="Apologize, fix what broke, be kind to myself" />
              <TextLine label="One thing for next time" value={nextTime} onChange={setNextTime} placeholder="Get to bed by 11, text a friend first" />
              <Link to="/mind/s/solve" state={{ about: nextTime.trim() || prompt.trim() }} className="btn btn--block" onClick={() => void finish(true)}>
                Make it a plan (Solve it)
              </Link>
            </>
          )}
          <div className="mind-ctrl">
            <button type="button" className="btn" onClick={() => void finish(false)}>
              I'm done
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setSel(undefined);
                if (last) void finish(true);
                else setStage({ at: 'run', i: i + 1 });
              }}
            >
              {last ? 'Save my chain' : 'Next'}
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
            options={[
              { id: 'quick', label: 'Quick', sub: 'what happened, what set it off, the links' },
              { id: 'full', label: 'Full', sub: 'adds what made you vulnerable, after, and repair' },
            ]}
            value={[len]}
            onPick={(id) => {
              setLen(id as Len);
              void saveSkillSettings('chain', { len: id });
            }}
          />
        </div>
        <p className="mind-muted">Curious, not critical. The last step is always picking a skill for one of the links.</p>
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

function HurtNote() {
  return (
    <div className="mind-988 mind-988--loud" role="note">
      This one is best looked at with a therapist, and you deserve support with it.{' '}
      <strong>
        <a href="tel:988">Call</a> or <a href="sms:988">text</a> 988
      </strong>{' '}
      any time.{' '}
      <a href="https://988lifeline.org/" target="_blank" rel="noopener noreferrer">
        988lifeline.org
      </a>
      <br />
      You can keep going here too.
    </div>
  );
}
