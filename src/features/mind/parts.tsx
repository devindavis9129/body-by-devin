// Small pieces shared by Mind screens.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { MindHelped } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { SKILL_SOURCES, type Skill } from './skills';
import { setHelped } from './data';

/** The quiet 988 line. Always somewhere on Mind screens. */
export function CrisisLink({ loud = false }: { loud?: boolean }) {
  if (loud) {
    return (
      <div className="mind-988 mind-988--loud" role="note">
        That's a lot to carry. These skills can help, and you don't have to handle it alone.{' '}
        <strong>
          <a href="tel:988">Call</a> or <a href="sms:988">text</a> 988
        </strong>{' '}
        (Suicide &amp; Crisis Lifeline), any time.{' '}
        <a href="https://988lifeline.org/" target="_blank" rel="noopener noreferrer">
          988lifeline.org
        </a>
      </div>
    );
  }
  return (
    <p className="mind-988">
      Need more than this? <a href="tel:988">Call</a> or <a href="sms:988">text</a> 988, any time.
    </p>
  );
}

/** A row of tappable options. One pick, or several with `multi`. */
export function Options({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: { id: string; label: string; sub?: string }[];
  value: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="mind-opts" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={`mind-opt${value.includes(o.id) ? ' is-on' : ''}`}
          aria-pressed={value.includes(o.id)}
          onClick={() => onPick(o.id)}
        >
          {o.label}
          {o.sub && <span>{o.sub}</span>}
        </button>
      ))}
    </div>
  );
}

/** An on/off switch row. */
export function Switch({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="mind-switch" onClick={() => onChange(!on)}>
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      <span className="mind-switch__tog" aria-hidden="true" />
    </button>
  );
}

const HELP: { id: MindHelped; label: string; ack: string }[] = [
  { id: 'yes', label: 'Yes', ack: "Good to know. We'll bring this one up more when it fits." },
  { id: 'little', label: 'A little', ack: 'Got it. Worth another try sometime.' },
  { id: 'no', label: 'Not really', ack: "Thanks for saying so. We'll suggest something different next time." },
];

/** "Why this works", collapsed, with its source and Learn more links. */
export function WhyThisWorks({ skill }: { skill: Skill }) {
  const cite = SKILL_SOURCES[skill.id];
  return (
    <details className="mind-why">
      <summary>Why this works</summary>
      {skill.why.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {skill.links.length > 0 && (
        <p className="mind-why__more">
          Learn more:{' '}
          {skill.links.map((l, i) => (
            <span key={l.url}>
              {i > 0 && ' · '}
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            </span>
          ))}
        </p>
      )}
      {cite && <SourceBadge {...cite} />}
    </details>
  );
}

/** The end of every skill: what you did, "Did that help?", why it works, and where to go next. */
export function SkillDone({
  skill,
  headline,
  detail,
  sessionId,
  onAgain,
}: {
  skill: Skill;
  headline: string;
  detail: string;
  sessionId: string | null;
  onAgain: () => void;
}) {
  const [helped, setH] = useState<MindHelped | null>(null);
  const pick = (h: MindHelped) => {
    const next = helped === h ? null : h;
    setH(next);
    if (sessionId) void setHelped(sessionId, next);
  };
  return (
    <section className="card mind-done" aria-live="polite">
      <h2 className="mind-done__head">{headline}</h2>
      <p className="mind-muted">{detail}</p>
      <div>
        <p className="mind-label">Did that help?</p>
        <Options label="Did that help?" options={HELP} value={helped ? [helped] : []} onPick={(id) => pick(id as MindHelped)} />
        <p className="mind-ack">{HELP.find((h) => h.id === helped)?.ack ?? ''}</p>
      </div>
      <WhyThisWorks skill={skill} />
      <div className="button-row">
        <Link to={`/mind/shelf/${skill.shelf}`} className="btn btn--primary btn--block">
          Done
        </Link>
        <button type="button" className="btn btn--block" onClick={onAgain}>
          Go again
        </button>
      </div>
      <CrisisLink />
    </section>
  );
}
