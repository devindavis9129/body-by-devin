// Small pieces shared by Mind screens.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { MindHelped } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { SKILL_SOURCES, type Skill } from './skills';
import { rateColor } from './ride';
import { FAMILIES } from './feelings';
import { buzz, setHelped } from './data';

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
  againLabel = 'Go again',
  children,
}: {
  skill: Skill;
  headline: string;
  detail: string;
  sessionId: string | null;
  onAgain: () => void;
  againLabel?: string;
  /** Extra things for this skill (next steps, safety boxes), shown above "Did that help?". */
  children?: ReactNode;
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
      {children}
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
          {againLabel}
        </button>
      </div>
      <CrisisLink />
    </section>
  );
}

/** "You don't have to ride this one alone": shown when someone picks "Hurt myself". They can keep going. */
export function Safe988() {
  return (
    <div className="mind-988 mind-988--loud" role="note">
      You don't have to ride this one alone.{' '}
      <strong>
        <a href="tel:988">Call</a> or <a href="sms:988">text</a> 988
      </strong>{' '}
      (Suicide &amp; Crisis Lifeline), any time.{' '}
      <a href="https://988lifeline.org/" target="_blank" rel="noopener noreferrer">
        988lifeline.org
      </a>
      <br />A safety plan builder is coming to the Mind tab. You can keep going here too.
    </div>
  );
}

/** Radical acceptance, "Someone is hurting me". */
export function DvHotline() {
  return (
    <div className="mind-988 mind-988--loud" role="note">
      Accepting reality never means putting up with being hurt. You deserve to be safe.
      <br />
      <br />
      <strong>National Domestic Violence Hotline</strong>
      <br />
      <a href="tel:18007997233">Call 1-800-799-7233</a> or <a href="sms:88788&body=START">text START to 88788</a>
      <br />
      <a href="https://www.thehotline.org/" target="_blank" rel="noopener noreferrer">
        thehotline.org
      </a>
    </div>
  );
}

const RING_C = 2 * Math.PI * 88;
const fmt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}` : String(Math.ceil(s)));

/** A countdown ring. Calls onTick with seconds passed and onEnd once when it runs out. */
export function Ring({
  seconds,
  vibrate,
  paused = false,
  onTick,
  onEnd,
}: {
  seconds: number;
  vibrate: boolean;
  paused?: boolean;
  onTick?: (elapsed: number) => void;
  onEnd: () => void;
}) {
  const [left, setLeft] = useState(seconds);
  const arc = useRef<SVGCircleElement>(null);
  const cb = useRef({ onTick, onEnd, paused });
  useEffect(() => {
    cb.current = { onTick, onEnd, paused };
  });
  useEffect(() => {
    let elapsed = 0;
    let last = performance.now();
    let done = false;
    const id = window.setInterval(() => {
      const now = performance.now();
      if (!cb.current.paused) elapsed += now - last;
      last = now;
      const e = elapsed / 1000;
      setLeft(Math.max(0, seconds - e));
      arc.current?.setAttribute('stroke-dashoffset', String(RING_C * Math.min(1, e / seconds)));
      cb.current.onTick?.(e);
      if (!done && e >= seconds) {
        done = true;
        window.clearInterval(id);
        buzz(vibrate);
        cb.current.onEnd();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [seconds, vibrate]);
  return (
    <div className="mind-ring-timer" role="timer" aria-label={`${Math.ceil(left)} seconds left`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="88" fill="none" strokeWidth="12" style={{ stroke: 'var(--surface-2)' }} />
        <circle
          ref={arc}
          cx="100"
          cy="100"
          r="88"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={0}
          style={{ stroke: 'var(--accent)' }}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <span>{fmt(left)}</span>
    </div>
  );
}

/** A small breathing circle: 4 in, 6 out, on repeat (or `cycles` times, then onEnd). */
export function MiniBreath({ vibrate, cycles, onEnd }: { vibrate: boolean; cycles?: number; onEnd?: () => void }) {
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const [grow, setGrow] = useState(false);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    let n = 0;
    let t = 0;
    const inhale = () => {
      setPhase('in');
      setGrow(true);
      buzz(vibrate);
      t = window.setTimeout(exhale, 4000);
    };
    const exhale = () => {
      setPhase('out');
      setGrow(false);
      buzz(vibrate);
      t = window.setTimeout(() => {
        n++;
        if (cycles && n >= cycles) end.current?.();
        else inhale();
      }, 6000);
    };
    const start = window.setTimeout(inhale, 50);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(t);
    };
  }, [vibrate, cycles]);
  return (
    <div className="mind-mini" aria-live="polite">
      <div className={`mind-mini__orb${grow ? ' is-big' : ''}`} style={{ transitionDuration: phase === 'in' ? '4s' : '6s' }} />
      <b>{phase === 'in' ? 'In' : 'Out'}</b>
    </div>
  );
}

/** 0 to 10 buttons. */
export function RateRow({ value, onPick, label }: { value: number | null; onPick: (n: number) => void; label: string }) {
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


/** A one-line text box with a label. */
export function TextLine({
  label, value, onChange, placeholder, optional = false, max = 300,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  optional?: boolean;
  max?: number;
}) {
  return (
    <label className="field">
      <span className="field__label">
        {label} {optional && <span className="mind-muted">Optional</span>}
      </span>
      <input className="input" value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

/** 0% to 100% in steps of 10 (thought record belief). */
export function PercentRow({ label, value, onPick }: { label: string; value: number | null; onPick: (n: number) => void }) {
  return (
    <Options
      label={label}
      options={Array.from({ length: 11 }, (_, i) => ({ id: String(i * 10), label: `${i * 10}%` }))}
      value={value === null ? [] : [String(value)]}
      onPick={(id) => onPick(Number(id))}
    />
  );
}

/** A color-coded grid of feeling families. */
export function FamilyGrid({ names, value, onPick }: { names: string[]; value: string; onPick: (n: string) => void }) {
  return (
    <div className="mind-fams" role="group" aria-label="Feeling families">
      {names.map((n) => {
        const c = FAMILIES.find((f) => f.name === n)?.color ?? '#f08c75';
        const on = value === n;
        return (
          <button key={n} type="button" aria-pressed={on} className={on ? 'is-on' : ''} style={{ borderLeftColor: c, ...(on ? { background: c } : {}) }} onClick={() => onPick(n)}>
            {n}
          </button>
        );
      })}
    </div>
  );
}

