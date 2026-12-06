// Today card for the Sleep goal: bedtime and wake time (hours worked out), how you slept,
// what might have gotten in the way, and "Have you tried?" tips from CDC and AASM.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SLEEP_FACTOR_IDS, useMealEntries, useSettings, type DailyLogFields, type SleepFactor } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { feelItem } from '../feel-better/items';
import { firstLog, pickScore } from '../feel-better/feel';
import { ScoreChips } from '../feel-better/ScoreChips';
import { FACTOR_LABELS, foodFactors, formatHours, hoursSlept, tipsFor, type SleepTip } from './sleep';
import '../feel-better/feel-better.css';
import './sleep.css';
import '../trends/trendsTheme.css';

const OPEN_KEY = 'bbd.sleepOpen';
const readOpen = () => {
  try {
    return localStorage.getItem(OPEN_KEY) === '1';
  } catch {
    return false;
  }
};

function Tip({ tip }: { tip: SleepTip }) {
  return (
    <li className="sleep-tip">
      <b>{tip.title}</b>
      <span>{tip.body}</span>
      {tip.link && (
        <Link to={tip.link.to} className="feel-link sleep-tip__link">
          {tip.link.label} →
        </Link>
      )}
      <SourceBadge sourceIds={tip.sources} />
    </li>
  );
}

export function SleepCard({
  fields,
  date,
  onChange,
}: {
  fields: DailyLogFields;
  date: string;
  onChange: (patch: Partial<DailyLogFields>) => void;
}) {
  const settings = useSettings();
  const meals = useMealEntries();
  const [open, setOpen] = useState(readOpen);
  const [tips, setTips] = useState(false);
  const target = settings?.sleepTargetHours ?? 7;
  const hours = fields.sleepHours;
  const fromFood = foodFactors(meals ?? [], date);
  const picked = [...new Set([...fields.sleepFactors, ...fromFood])];
  const { matched, rest } = tipsFor(picked);
  const score = firstLog(fields).scores.sleep;

  const setTimes = (bedtime: string, wakeTime: string) =>
    onChange({ bedtime, wakeTime, sleepHours: hoursSlept(bedtime, wakeTime) ?? (bedtime || wakeTime ? fields.sleepHours : null) });
  const toggle = (f: SleepFactor) =>
    onChange({ sleepFactors: fields.sleepFactors.includes(f) ? fields.sleepFactors.filter((x) => x !== f) : [...fields.sleepFactors, f] });
  const toggleOpen = () => {
    setOpen(!open);
    try {
      localStorage.setItem(OPEN_KEY, open ? '0' : '1');
    } catch {
      // Not remembered; fine.
    }
  };

  const summary = hours !== null ? `${formatHours(hours)} · aim ${target}+` : 'Not logged yet';

  return (
    <section className={open ? 'card feel-card sleep-card trends-theme' : 'card feel-card feel-card--closed sleep-card trends-theme'} aria-label="Sleep">
      <div className="feel-head">
        <button type="button" className="feel-title" aria-expanded={open} onClick={toggleOpen}>
          <h2 className="card__title">Sleep</h2>
          <span className="feel-chevron" aria-hidden="true" />
        </button>
        <span className={hours !== null && hours < target ? 'sleep-sum is-short' : 'sleep-sum'}>{summary}</span>
      </div>

      {open && (
        <div className="sleep-body">
          <div className="sleep-times">
            <label className="sleep-field">
              <span className="field__label">Went to bed</span>
              <input className="input" type="time" value={fields.bedtime} onChange={(e) => setTimes(e.target.value, fields.wakeTime)} />
            </label>
            <label className="sleep-field">
              <span className="field__label">Woke up</span>
              <input className="input" type="time" value={fields.wakeTime} onChange={(e) => setTimes(fields.bedtime, e.target.value)} />
            </label>
          </div>
          {hours !== null && (
            <p className="sleep-hours">
              {formatHours(hours)} {hours >= target ? `· hit your ${target} h goal` : `· ${formatHours(target - hours)} short of ${target} h`}
            </p>
          )}

          <ScoreChips item={{ ...feelItem('sleep'), name: "How'd you sleep?" }} value={score} onPick={(s) => onChange(pickScore(fields, 'sleep', s))} />

          <span className="field__label">Anything get in the way?</span>
          <div className="sleep-chips">
            {SLEEP_FACTOR_IDS.map((f) => {
              const food = fromFood.includes(f);
              const on = food || fields.sleepFactors.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  disabled={food}
                  className={`sleep-chip ${on ? 'is-on' : ''}`}
                  onClick={() => toggle(f)}
                >
                  {FACTOR_LABELS[f]}
                  {food ? ' · from Food' : ''}
                </button>
              );
            })}
          </div>
          {picked.includes('pain') && (
            <p className="card__hint">Pain keeping you up regularly is worth bringing to a doctor.</p>
          )}

          <button type="button" className="feel-link" aria-expanded={tips} onClick={() => setTips(!tips)}>
            {tips ? 'Hide tips' : 'Have you tried?'}
          </button>
          {tips && (
            <div className="sleep-tips">
              {matched.length > 0 && (
                <>
                  <p className="sleep-tips__head">For last night</p>
                  <ul>
                    {matched.map((t) => (
                      <Tip key={t.id} tip={t} />
                    ))}
                  </ul>
                  <p className="sleep-tips__head">More that help</p>
                </>
              )}
              <ul>
                {rest.map((t) => (
                  <Tip key={t.id} tip={t} />
                ))}
              </ul>
              <p className="card__hint">
                These habits are a core part of CBT-I, the most effective long-term treatment for ongoing insomnia (AASM). If you regularly
                have trouble sleeping, or think it could be insomnia, sleep apnea or restless legs, talk to a doctor (CDC).
              </p>
              <SourceBadge sourceIds={['aasm-sleep', 'cdc-sleep']} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
