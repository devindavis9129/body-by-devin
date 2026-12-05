// Reminders tab: what's due, the three check-ins, "Bug me" settings, check-backs, and your own reminders.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { data, type Reminder, type ReminderInput, type ReminderLogEntry } from '../../data';
import { toISODate } from '../../lib/dates';
import { ALL_DAYS, DAY_LETTERS, formatDays, formatTime, todayState, type DueItem } from './engine';
import { markDone, skip, snooze, useRemindersState } from './data';
import { pushStatus, sendTestBuzz, turnOffPush, turnOnPush, type PushStatus } from './push';
import './reminders.css';
import { useMidnight } from './useMidnight';

const clock = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const when = (d: Date, now: Date) => {
  const sameDay = toISODate(d) === toISODate(now);
  return sameDay ? clock(d) : `${d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${clock(d)}`;
};

export function RemindersScreen() {
  const { reminders, log, nag, now, due, loading } = useRemindersState();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  useMidnight();

  if (loading || !reminders || !log) return <PageHeader title="Reminders" />;

  const checkins = reminders.filter((r) => r.kind === 'checkin');
  const mine = reminders.filter((r) => r.kind === 'custom');
  const checkBacks = reminders.filter((r) => r.kind === 'followup' && !['done', 'skipped'].includes(todayState(r, log, now).kind));

  return (
    <>
      <PageHeader title="Reminders" subtitle={due.length ? `${due.length} due now` : 'All caught up'} />

      {due.length > 0 && (
        <section className="rm-due" aria-label="Due now">
          {due.map((d) => (
            <DueCard key={`${d.reminder.id}|${d.occurrence}`} item={d} now={now} />
          ))}
        </section>
      )}

      <h2 className="section-title">Phone buzzes</h2>
      <Buzzes />

      <h2 className="section-title">Check-ins</h2>
      <section className="card rm-list">
        {checkins.map((r) =>
          editing === r.id ? (
            <Editor key={r.id} reminder={r} onClose={() => setEditing(null)} />
          ) : (
            <Row key={r.id} r={r} log={log} now={now} onEdit={() => setEditing(r.id)} />
          ),
        )}
      </section>

      <h2 className="section-title">Bug me</h2>
      <BugMe every={nag.nagEveryMin} max={nag.nagMaxTimes} />

      <h2 className="section-title">Check-backs</h2>
      <section className="card rm-list">
        {checkBacks.length === 0 ? (
          <p className="field__hint">When a Mind skill sets a check-back ("Did it work?"), it waits here.</p>
        ) : (
          checkBacks.map((r) => (
            <div key={r.id} className="rm-row">
              <div className="rm-row__text">
                <span className="rm-row__title">{r.title}</span>
                <span className="rm-row__sub">
                  {r.schedule.type === 'once' && when(new Date(r.schedule.at), now)}
                </span>
              </div>
              <button type="button" className="rm-small" onClick={() => data.deleteReminder(r.id)}>
                Remove
              </button>
            </div>
          ))
        )}
      </section>

      <h2 className="section-title">My reminders</h2>
      <section className="card rm-list">
        {mine.map((r) =>
          editing === r.id ? (
            <Editor key={r.id} reminder={r} onClose={() => setEditing(null)} />
          ) : (
            <Row key={r.id} r={r} log={log} now={now} onEdit={() => setEditing(r.id)} />
          ),
        )}
        {editing === 'new' ? (
          <Editor onClose={() => setEditing(null)} />
        ) : (
          <button type="button" className="btn btn--block" onClick={() => setEditing('new')}>
            + Add a reminder
          </button>
        )}
      </section>

      <p className="rm-footnote">
        Reminders also show here and on Today when you open the app, plus a number on the home-screen icon where your phone allows it.
      </p>
    </>
  );
}

function DueCard({ item, now }: { item: DueItem; now: Date }) {
  const [snoozing, setSnoozing] = useState(false);
  const { reminder: r } = item;
  const oneTime = r.schedule.type === 'once';
  return (
    <article className="card rm-due__card">
      <div className="rm-due__head">
        <span className="rm-bell" aria-hidden>🔔</span>
        <div className="rm-row__text">
          <h3 className="rm-due__title">{r.title}</h3>
          <span className="rm-row__sub">Due {when(item.dueAt, now)}</span>
        </div>
        {r.link && (
          <Link to={r.link} className="rm-small">
            Open
          </Link>
        )}
      </div>
      {r.body && <p className="rm-due__body">{r.body}</p>}
      {snoozing ? (
        <div className="rm-actions">
          {[15, 60].map((m) => (
            <button key={m} type="button" className="btn" onClick={() => snooze(item, m)}>
              {m === 60 ? '1 hour' : `${m} min`}
            </button>
          ))}
          <button type="button" className="btn" onClick={() => setSnoozing(false)}>
            Never mind
          </button>
        </div>
      ) : (
        <div className="rm-actions">
          <button type="button" className="btn btn--primary" onClick={() => markDone(item)}>
            Done
          </button>
          <button type="button" className="btn" onClick={() => setSnoozing(true)}>
            Snooze
          </button>
          <button type="button" className="btn" onClick={() => skip(item)}>
            {oneTime ? 'Dismiss' : 'Skip today'}
          </button>
        </div>
      )}
    </article>
  );
}

function statusLine(r: Reminder, log: ReminderLogEntry[], now: Date): string {
  const s = todayState(r, log, now);
  const sched = r.schedule.type === 'daily' ? `${formatTime(r.schedule.time)} · ${formatDays(r.schedule.days)}` : '';
  switch (s.kind) {
    case 'off':
      return sched ? `Off · ${sched}` : 'Off';
    case 'done':
      return `Done at ${clock(s.at)}`;
    case 'skipped':
      return 'Skipped today';
    case 'snoozed':
      return `Snoozed until ${clock(s.until)}`;
    case 'due':
      return 'Due now';
    case 'later':
      return r.schedule.type === 'daily' ? sched : when(s.at, now);
    default:
      return sched;
  }
}

function Row({ r, log, now, onEdit }: { r: Reminder; log: ReminderLogEntry[]; now: Date; onEdit: () => void }) {
  return (
    <div className="rm-row">
      <button type="button" className="rm-row__text rm-row__btn" onClick={onEdit} aria-label={`Edit ${r.title}`}>
        <span className="rm-row__title">{r.title}</span>
        <span className="rm-row__sub">{statusLine(r, log, now)}</span>
      </button>
      <Switch
        on={r.enabled}
        label={`${r.title} on`}
        onChange={(enabled) => data.saveReminder({ ...r, enabled })}
      />
    </div>
  );
}

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="rm-switch" onClick={() => onChange(!on)}>
      <span className="rm-switch__knob" />
    </button>
  );
}

function defaultOnceAt(): { date: string; time: string } {
  const d = new Date(Date.now() + 60 * 60_000);
  d.setMinutes(0, 0, 0);
  return { date: toISODate(d), time: `${String(d.getHours()).padStart(2, '0')}:00` };
}

/** Edit a check-in or one of your own reminders, or make a new one (no `reminder`). */
function Editor({ reminder, onClose }: { reminder?: Reminder; onClose: () => void }) {
  const isCheckin = reminder?.kind === 'checkin';
  const start = reminder?.schedule;
  const onceDefault = defaultOnceAt();
  const [title, setTitle] = useState(reminder?.title ?? '');
  const [type, setType] = useState<'daily' | 'once'>(start?.type ?? 'daily');
  const [time, setTime] = useState(
    start?.type === 'daily' ? start.time : start?.type === 'once' ? hm(new Date(start.at)) : '09:00',
  );
  const [days, setDays] = useState<number[]>(start?.type === 'daily' ? start.days : ALL_DAYS);
  const [date, setDate] = useState(start?.type === 'once' ? toISODate(new Date(start.at)) : onceDefault.date);
  const [bugMe, setBugMe] = useState(reminder?.bugMe ?? true);
  const [error, setError] = useState('');

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  const save = async () => {
    if (!title.trim()) return setError('Give it a name.');
    if (type === 'daily' && days.length === 0) return setError('Pick at least one day.');
    const input: ReminderInput = {
      id: reminder?.id,
      kind: reminder?.kind ?? 'custom',
      title: title.trim(),
      body: reminder?.body ?? '',
      link: reminder?.link ?? '',
      schedule: type === 'daily' ? { type, time, days } : { type, at: new Date(`${date}T${time}`).toISOString() },
      enabled: reminder?.enabled ?? true,
      bugMe,
      source: reminder?.source ?? '',
    };
    try {
      await data.saveReminder(input);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save that.");
    }
  };

  return (
    <div className="rm-editor">
      <label className="field">
        <span className="field__label">Name</span>
        <input className="input" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Take my vitamins" />
      </label>
      {!isCheckin && (
        <div className="segmented" role="group" aria-label="How often">
          {(['daily', 'once'] as const).map((t) => (
            <button key={t} type="button" className={`segmented__opt${type === t ? ' is-active' : ''}`} onClick={() => setType(t)}>
              {t === 'daily' ? 'Repeats' : 'One time'}
            </button>
          ))}
        </div>
      )}
      <div className="rm-editor__when">
        {type === 'once' && (
          <label className="field">
            <span className="field__label">Day</span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        )}
        <label className="field">
          <span className="field__label">Time</span>
          <input className="input" type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
        </label>
      </div>
      {type === 'daily' && (
        <div className="field">
          <span className="field__label">Days</span>
          <div className="rm-days">
            {DAY_LETTERS.map((l, d) => (
              <button
                key={d}
                type="button"
                className="rm-day"
                aria-pressed={days.includes(d)}
                aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]}
                onClick={() => toggleDay(d)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="rm-row">
        <div className="rm-row__text">
          <span className="rm-row__title">Bug me until I tap Done</span>
          <span className="rm-row__sub">Uses your Bug me settings below</span>
        </div>
        <Switch on={bugMe} label="Bug me until I tap Done" onChange={setBugMe} />
      </div>
      {error && <p className="notice notice--error">{error}</p>}
      <div className="rm-actions">
        <button type="button" className="btn btn--primary" onClick={save}>
          Save
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
        {reminder && !isCheckin && (
          <button
            type="button"
            className="btn rm-danger"
            onClick={async () => {
              await data.deleteReminder(reminder.id);
              onClose();
            }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function BugMe({ every, max }: { every: number; max: number }) {
  return (
    <section className="card">
      <div className="field">
        <span className="field__label">Nudge me every</span>
        <div className="rm-pills">
          {[5, 10, 15, 30, 60].map((m) => (
            <button key={m} type="button" className="rm-pill" aria-pressed={every === m} onClick={() => data.saveReminderPrefs({ nagEveryMin: m })}>
              {m === 60 ? '1 hr' : `${m} min`}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field__label">Up to</span>
        <div className="rm-pills">
          {[1, 2, 3, 4, 6, 8].map((n) => (
            <button key={n} type="button" className="rm-pill" aria-pressed={max === n} onClick={() => data.saveReminderPrefs({ nagMaxTimes: n })}>
              {n === 1 ? 'Once' : `${n} times`}
            </button>
          ))}
        </div>
        <span className="field__hint">
          {max === 1 ? 'One nudge, then it waits for you.' : `First nudge on time, then every ${every} min until you tap Done (${max} total).`}
        </span>
      </div>
    </section>
  );
}

const BUZZ_TEXT: Record<PushStatus, string> = {
  'not-set-up': "Buzzes aren't set up yet. Reminders still show here and on Today.",
  unsupported: "This browser can't do buzzes. Reminders still show here and on Today.",
  'needs-home-screen': 'On iPhone, buzzes only work from the home-screen app. Add it from Safari (Share, then Add to Home Screen) and open it from there.',
  blocked: "Notifications are blocked for this app. Turn them on in your phone's settings, then come back.",
  off: 'Get a buzz when a reminder is due, plus the Bug me nudges until you tap Done.',
  on: 'On for this phone. Tapping Done here stops the nudges.',
};

function Buzzes() {
  const [status, setStatus] = useState<PushStatus>(pushStatus);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      if (done) setMsg(done);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'That didn\'t work. Try again in a bit.');
    } finally {
      setStatus(pushStatus());
      setBusy(false);
    }
  };
  return (
    <section className="card">
      <p className="field__hint rm-buzz__text">{BUZZ_TEXT[status]}</p>
      {status === 'off' && (
        <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={() => run(turnOnPush)}>
          Turn on buzzes
        </button>
      )}
      {status === 'on' && (
        <div className="rm-actions">
          <button type="button" className="btn" disabled={busy} onClick={() => run(sendTestBuzz, 'Sent. It should buzz in a few seconds.')}>
            Send a test buzz
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => run(turnOffPush)}>
            Turn off
          </button>
        </div>
      )}
      {msg && <p className="notice notice--ok">{msg}</p>}
      {(status === 'off' || status === 'on') && (
        <p className="rm-footnote">The buzz server only gets reminder names and times. Nothing you log leaves your phone.</p>
      )}
    </section>
  );
}
