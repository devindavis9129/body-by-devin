// "Check back" picker on Mind skill done screens. Makes a one-time reminder
// (Reminders tab > Check-backs). Titles stay generic on purpose: if phone buzzes
// are on, the buzz server sees the title and line, so nothing personal goes in them.
import { useState } from 'react';
import { data } from '../../data';
import { addCheckBack } from '../reminders';

import type { CheckBackOption } from './checkBackTimes';

const fmt = (d: Date) => {
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return sameDay ? time : `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${time}`;
};

export function CheckBack({
  prompt,
  options,
  title,
  body = '',
  link,
  source,
  allowPick = false,
}: {
  prompt: string;
  options: CheckBackOption[];
  title: string;
  body?: string;
  link: string;
  source: string;
  /** Show a "Pick a time" option with a date and time box. */
  allowPick?: boolean;
}) {
  const [set, setSet] = useState<{ id: string; at: Date } | null>(null);
  const [picking, setPicking] = useState(false);
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  const make = async (at: Date) => {
    setError('');
    if (Number.isNaN(at.getTime()) || at.getTime() < Date.now()) return setError('Pick a time later than now.');
    try {
      const r = await addCheckBack({ title, body, link, at, source });
      setSet({ id: r.id, at });
      setPicking(false);
    } catch {
      setError("Couldn't set that. Try again.");
    }
  };

  if (set) {
    return (
      <div className="mind-checkback">
        <p className="mind-small">
          Check-back set for <b>{fmt(set.at)}</b>. It'll show in Reminders.
        </p>
        <button
          type="button"
          className="mind-opt"
          onClick={async () => {
            await data.deleteReminder(set.id);
            setSet(null);
          }}
        >
          Undo
        </button>
      </div>
    );
  }

  return (
    <div className="mind-checkback">
      <p className="mind-small">
        <b>{prompt}</b>
      </p>
      <div className="mind-opts">
        {options.map((o) => (
          <button key={o.label} type="button" className="mind-opt" onClick={() => make(o.at())}>
            {o.label}
          </button>
        ))}
        {allowPick && (
          <button type="button" className={`mind-opt${picking ? ' is-on' : ''}`} onClick={() => setPicking((p) => !p)}>
            Pick a time
          </button>
        )}
      </div>
      {picking && (
        <div className="mind-checkback__pick">
          <input className="input" type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Check-back time" />
          <button type="button" className="mind-opt is-on" disabled={!custom} onClick={() => make(new Date(custom))}>
            Set it
          </button>
        </div>
      )}
      {error && <p className="mind-small mind-muted">{error}</p>}
    </div>
  );
}
