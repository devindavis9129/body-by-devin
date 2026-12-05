// A small banner on Today when reminders are due. Tapping it opens the Reminders tab.
import { Link } from 'react-router-dom';
import { useRemindersState } from './data';
import './reminders.css';

export function DueBanner() {
  const { due } = useRemindersState();
  if (due.length === 0) return null;
  const names = due.map((d) => d.reminder.title);
  const shown = names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : '');
  return (
    <Link to="/reminders" className="rm-banner">
      <span className="rm-bell" aria-hidden>🔔</span>
      <span className="rm-banner__text">
        <strong>{due.length === 1 ? '1 reminder due' : `${due.length} reminders due`}</strong>
        <span>{shown}</span>
      </span>
      <span aria-hidden>›</span>
    </Link>
  );
}
