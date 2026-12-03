import { useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDailyLogs, useWaterDays, useWaterSettings, type DailyLog } from '../../data';
import { toMl } from '../water';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { formatLongDate, friendlyDate, todayISO } from '../../lib/dates';

function summary(log: DailyLog, waterCups: number | undefined): string[] {
  const bits: string[] = [];
  if (log.mood !== null) bits.push(`Mood ${log.mood}/5`);
  if (log.bloat !== null) bits.push(`Bloat ${log.bloat}/5`);
  if (log.stiffness !== null) bits.push(`Stiff ${log.stiffness}/5`);
  if (log.sleepHours !== null) bits.push(`${log.sleepHours}h sleep`);
  if (waterCups) bits.push(`${waterCups} ${waterCups === 1 ? 'cup' : 'cups'} water`);
  if (log.movementMinutes) bits.push(`${log.movementMinutes} min moving`);
  return bits;
}

export function HistoryScreen() {
  const logs = useDailyLogs();
  const waterDays = useWaterDays();
  const water = useWaterSettings();
  // Cups of water per day, using the current cup size (amounts are saved in mL).
  const cupMl = toMl(water?.cupSize ?? 8, water?.unit ?? 'oz');
  const cupsByDate = new Map(
    (waterDays ?? []).map((d) => [
      d.date,
      Math.round((d.entries.reduce((sum, e) => sum + e.amountMl, 0) / cupMl) * 10) / 10,
    ]),
  );
  const navigate = useNavigate();
  const pickId = useId();

  return (
    <>
      <PageHeader title="History" back backTo="/today" />

      <div className="card">
        <label htmlFor={pickId} className="field__label">
          Fill in a different day
        </label>
        <input
          id={pickId}
          type="date"
          className="input"
          max={todayISO()}
          onChange={(e) => e.target.value && navigate(`/day/${e.target.value}`)}
        />
      </div>

      {logs === undefined ? (
        <p className="loading">Loading</p>
      ) : logs.length === 0 ? (
        <p className="empty">
          No days logged yet. Once you fill in Today, your days will show up here.
        </p>
      ) : (
        <ul className="history-list">
          {logs.map((log) => {
            const bits = summary(log, cupsByDate.get(log.date));
            const to = log.date === todayISO() ? '/today' : `/day/${log.date}`;
            return (
              <li key={log.id}>
                <Link to={to} className="history-item">
                  <div className="history-item__text">
                    <span className="history-item__date">{friendlyDate(log.date)}</span>
                    <span className="history-item__sub">
                      {friendlyDate(log.date) === 'Today' || friendlyDate(log.date) === 'Yesterday'
                        ? formatLongDate(log.date)
                        : ''}
                    </span>
                    {log.focus && <span className="history-item__focus">{log.focus}</span>}
                    {bits.length > 0 && (
                      <span className="chips">
                        {bits.map((b) => (
                          <span key={b} className="chip">
                            {b}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <ChevronRightIcon className="history-item__chev" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
