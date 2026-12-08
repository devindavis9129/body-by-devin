// Ease chronic pain extras (Dec 8, 2026): Mind skills on a rough pain day,
// and the sourced "What helps" / "When to call a doctor" panel.
import { Link } from 'react-router-dom';
import { SourceBadge } from '../../content/SourceBadge';
import { getSkill } from '../mind/skills';
import { GENERAL, PAIN_SKILLS, tipsFor } from './tips';

export function PainSkills() {
  return (
    <div className="feel-suggest cp-skills" aria-label="Mind skills for a rough pain day">
      <p className="feel-suggest__lead">Rough pain day. These might take the edge off</p>
      {PAIN_SKILLS.map((p) => {
        const skill = getSkill(p.id);
        if (!skill) return null;
        return (
          <Link key={p.id} to={`/mind/s/${p.id}`} className="feel-suggest__skill">
            <span className="feel-suggest__why">{p.why}</span>
            <span className="feel-suggest__title">{skill.title} →</span>
          </Link>
        );
      })}
      <SourceBadge {...GENERAL.cite} />
    </div>
  );
}

export function WhatHelps({ spotIds }: { spotIds: string[] }) {
  const groups = tipsFor(spotIds);
  return (
    <div className="cp-help">
      <p className="cp-help__note">General info, not a diagnosis. Your own doctor's plan comes first.</p>
      <section className="cp-help__block">
        <h3>For any long-term pain</h3>
        <ul>
          {GENERAL.helps.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <SourceBadge {...GENERAL.cite} />
      </section>
      {groups.map((g) => (
        <section key={g.group} className="cp-help__block">
          <h3>{g.title}</h3>
          <ul>
            {g.helps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="cp-help__label">Call a doctor if</p>
          <ul>
            {g.call.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          {g.now.length > 0 && (
            <div className="cp-help__now">
              <p className="cp-help__label">Get help right away (911 or the ER) if</p>
              <ul>
                {g.now.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          <SourceBadge {...g.cite} />
        </section>
      ))}
    </div>
  );
}
