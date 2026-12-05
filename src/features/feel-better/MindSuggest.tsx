import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDailyLogs, useMindPrefs, useMindSessions, type DailyLogFields } from '../../data';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { getSkill, SHELVES } from '../mind/skills';
import { latest } from './feel';
import { hideToday, isHiddenToday, needsFor, suggestSkills } from './suggest';
import { pickPastWin, whenLabel } from './pastWin';

/**
 * Under the How I feel scores on a rough day: one or two Mind skills that fit.
 * With the Coping skills goal off, a gentle pointer to turn it on instead.
 * Today only; "Not now" hides it until tomorrow.
 */
export function MindSuggest({ fields, date, today }: { fields: DailyLogFields; date: string; today: string }) {
  const goals = useGoals();
  const sessions = useMindSessions();
  const mindPrefs = useMindPrefs();
  const logs = useDailyLogs();
  const [hidden, setHidden] = useState(() => isHiddenToday(date));

  if (date !== today || hidden || goals === undefined) return null;
  const { scores } = latest(fields);
  if (!needsFor(scores).length) return null;

  // A past win from the Wins box or ABC, shown back on a rough day.
  const win = logs && sessions ? pickPastWin(logs, sessions, today) : null;
  const winLine = win && (
    <p className="feel-suggest__win">
      <span className="feel-suggest__why">A win from {whenLabel(win.date, today)}</span>
      {win.text}
    </p>
  );

  const notNow = (
    <button
      type="button"
      className="feel-link feel-suggest__dismiss"
      onClick={() => {
        hideToday(date);
        setHidden(true);
      }}
    >
      Not now
    </button>
  );

  if (!isGoalOn(goals ?? null, PLANNED_GOAL_IDS.copingSkills)) {
    return (
      <div className="feel-suggest">
        {winLine}
        <p className="feel-suggest__lead">Rough day? The Coping skills goal can suggest a quick tool from the Mind tab when you check in.</p>
        <div className="feel-suggest__actions">
          <Link to="/settings/goals" className="feel-link">
            Turn it on
          </Link>
          {notNow}
        </div>
      </div>
    );
  }

  if (sessions === undefined || mindPrefs === undefined) return null;
  const picks = suggestSkills(scores, sessions, mindPrefs?.starterKit ?? [], today);
  if (!picks.length && !winLine) return null;

  return (
    <div className="feel-suggest" aria-label="Mind skills that might help">
      {winLine}
      {picks.length > 0 && <p className="feel-suggest__lead">Might help right now</p>}
      {picks.map((p) => {
        const skill = getSkill(p.skillId)!;
        const shelf = SHELVES.find((s) => s.id === skill.shelf)?.title;
        return (
          <Link key={p.skillId} to={`/mind/s/${p.skillId}`} className="feel-suggest__skill">
            <span className="feel-suggest__why">{p.reason}</span>
            <span className="feel-suggest__title">{skill.title} →</span>
            <span className="feel-suggest__blurb">
              {shelf} · {skill.blurb}
            </span>
          </Link>
        );
      })}
      <div className="feel-suggest__actions">{notNow}</div>
    </div>
  );
}
