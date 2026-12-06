// "I'm sick" switch, the sick details, and the "Still sick?" morning prompt.
// Lives in the How I feel card's title row; on its own card when the Feel better goal is off.
import { useState } from 'react';
import { data, SICK_SYMPTOM_IDS, useDailyLogs, useSettings, type DailyLogFields, type SickDay, type SickSymptom } from '../../data';
import { SourceBadge } from '../../content/SourceBadge';
import { todayISO } from '../../lib/dates';
import {
  CALL_A_DOCTOR,
  emptySick,
  GET_CARE_NOW,
  HELP_SOURCES,
  lastSickDay,
  LEVELS,
  needsStillSick,
  sickDayNumber,
  sickSummary,
  SYMPTOM_LABELS,
  WHAT_HELPS,
} from './sick';
import './sick.css';

type Props = { fields: DailyLogFields; date: string; onChange: (patch: Partial<DailyLogFields>) => void };

/** Turn sick on or off for this day. On today, it also starts or ends the sick stretch. */
export function useSickActions({ fields, date, onChange }: Props) {
  const settings = useSettings();
  const isToday = date === todayISO();
  const on = !!fields.sick;
  const toggle = async () => {
    if (on) {
      onChange({ sick: null });
      if (isToday) await data.updateSettings({ sickSince: '' });
    } else {
      onChange({ sick: emptySick() });
      if (isToday && !settings?.sickSince) await data.updateSettings({ sickSince: date });
    }
  };
  const day = settings?.sickSince ? sickDayNumber(settings.sickSince, date) : 1;
  return { on, toggle, day };
}

export function SickSwitch(props: Props) {
  const { on, toggle } = useSickActions(props);
  return (
    <button type="button" className={`sick-switch${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => void toggle()}>
      <span className="sick-switch__track" aria-hidden="true">
        <span className="sick-switch__dot" />
      </span>
      Sick
    </button>
  );
}

export function SickBody({ fields, onChange }: Props) {
  const [help, setHelp] = useState(false);
  const sick = fields.sick;
  if (!sick) return null;
  const set = (patch: Partial<SickDay>) => onChange({ sick: { ...sick, ...patch } });
  const toggleSym = (s: SickSymptom) =>
    set({ symptoms: sick.symptoms.includes(s) ? sick.symptoms.filter((x) => x !== s) : [...sick.symptoms, s] });
  return (
    <div className="sick-body">
      <p className="sick-hint">Take it easy. Reminders won't nag, Move says rest, and today stays out of your patterns.</p>
      <span className="sick-label">What's going on?</span>
      <div className="sick-chips">
        {SICK_SYMPTOM_IDS.map((s) => (
          <button key={s} type="button" aria-pressed={sick.symptoms.includes(s)} className={`sick-chip${sick.symptoms.includes(s) ? ' is-on' : ''}`} onClick={() => toggleSym(s)}>
            {SYMPTOM_LABELS[s]}
          </button>
        ))}
      </div>
      <span className="sick-label">How bad?</span>
      <div className="sick-levels" role="radiogroup" aria-label="How bad">
        {LEVELS.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={sick.level === l} className={`sick-chip${sick.level === l ? ' is-on' : ''}`} onClick={() => set({ level: sick.level === l ? '' : l })}>
            {l[0].toUpperCase() + l.slice(1)}
          </button>
        ))}
      </div>
      <button type="button" className="sick-link" aria-expanded={help} onClick={() => setHelp(!help)}>
        {help ? 'Hide' : 'What helps, and when to call a doctor ›'}
      </button>
      {help && (
        <div className="sick-help">
          <b>What helps</b>
          <ul>{WHAT_HELPS.map((t) => <li key={t}>{t}</li>)}</ul>
          <b>Call a doctor if you have</b>
          <ul>{CALL_A_DOCTOR.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="sick-urgent">
            <b>Get medical care right away for</b>
            <ul>{GET_CARE_NOW.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <SourceBadge sourceIds={HELP_SOURCES} />
        </div>
      )}
    </div>
  );
}

/** "Still sick?" on a later morning, until answered. */
export function StillSick({ fields, date, onChange }: Props) {
  const settings = useSettings();
  const logs = useDailyLogs();
  if (!settings?.sickSince || !needsStillSick(settings.sickSince, date, fields.sick) || date !== todayISO()) return null;
  const last = lastSickDay(logs ?? [], date);
  const base = last?.sick ?? emptySick();
  return (
    <div className="sick-still">
      <b>Still sick?</b>
      {last && <span>Last time: {sickSummary(last.sick)}.</span>}
      <div className="sick-still__btns">
        <button type="button" className="sick-btn sick-btn--sick" onClick={() => onChange({ sick: { ...base, better: false } })}>
          Still sick
        </button>
        <button type="button" className="sick-btn sick-btn--better" onClick={() => onChange({ sick: { ...base, better: true } })}>
          Getting better
        </button>
        <button type="button" className="sick-btn sick-btn--good" onClick={() => void data.updateSettings({ sickSince: '' })}>
          I'm good
        </button>
      </div>
    </div>
  );
}

/** Feel better goal off: the switch gets its own small card on Today. */
export function SickCard(props: Props) {
  const { on, day } = useSickActions(props);
  return (
    <section className={`card sick-card${on ? ' is-sick' : ''}`} aria-label="Sick">
      <div className="sick-card__head">
        <span className="sick-card__title">{on ? `Sick, day ${day}` : 'Feeling sick?'}</span>
        <SickSwitch {...props} />
      </div>
      <StillSick {...props} />
      <SickBody {...props} />
    </section>
  );
}
