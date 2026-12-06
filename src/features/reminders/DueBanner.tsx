// Banners on Today when reminders are due.
// - Check-ins (Morning plan, Noon nudge, Evening wrap-up) get their own card with a short
//   "what to do" line and Done right here, so tapping the buzz and landing on Today makes sense
//   the first time (Devin, Dec 6, 2026).
// - Anything else due: the small banner that opens the Reminders tab.
import { Link } from 'react-router-dom';
import { markDone, snooze, useRemindersState } from './data';
import type { DueItem } from './engine';
import './reminders.css';

/** What to do for each check-in. Everything is optional; Done stops the nudges. */
const HOW: Record<string, string> = {
  'checkin:morning': "Fill in what fits your morning: last night's sleep, how you feel, the body map. Skip anything you don't use.",
  'checkin:noon': "Log what you've got so far: lunch, water, any movement. Skip anything you don't use.",
  'checkin:evening': "Fill in what's left from today: food, movement, how it felt. Skip anything you don't use.",
};
const FALLBACK = "Fill in what you want below. Skip anything you don't use.";

function CheckinCard({ item }: { item: DueItem }) {
  const r = item.reminder;
  return (
    <section className="rm-checkin" aria-label={r.title}>
      <strong className="rm-checkin__title">{r.title}</strong>
      <p className="rm-checkin__how">{HOW[r.source ?? ''] ?? FALLBACK}</p>
      <p className="rm-checkin__how">
        Tap <b>Done</b> when you're set{r.bugMe ? ' and the nudges stop' : ''}.
      </p>
      <div className="rm-checkin__actions">
        <button type="button" className="rm-checkin__done" onClick={() => void markDone(item)}>
          Done
        </button>
        <button type="button" className="rm-checkin__later" onClick={() => void snooze(item, 30)}>
          Later (30 min)
        </button>
      </div>
    </section>
  );
}

export function DueBanner() {
  const { due } = useRemindersState();
  if (due.length === 0) return null;
  const checkins = due.filter((d) => d.reminder.kind === 'checkin');
  const others = due.filter((d) => d.reminder.kind !== 'checkin');
  const names = others.map((d) => d.reminder.title);
  const shown = names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : '');
  return (
    <>
      {checkins.map((d) => (
        <CheckinCard key={`${d.reminder.id}:${d.occurrence}`} item={d} />
      ))}
      {others.length > 0 && (
        <Link to="/reminders" className="rm-banner">
          <span className="rm-bell" aria-hidden>
            🔔
          </span>
          <span className="rm-banner__text">
            <strong>{others.length === 1 ? '1 reminder due' : `${others.length} reminders due`}</strong>
            <span>{shown}</span>
          </span>
          <span aria-hidden>›</span>
        </Link>
      )}
    </>
  );
}
