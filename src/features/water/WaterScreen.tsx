// Water: the full screen, opened from the row on Today.
import { PageHeader } from '../../ui/PageHeader';
import { data } from '../../data';
import { WaterCard } from './WaterCard';
import { waterStore } from './data';
import { fromMl, todayKey } from './water';
import { useWaterToday } from './useWaterToday';
import './WaterRow.css';

const timeOf = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export function WaterScreen() {
  const today = todayKey();
  const w = useWaterToday(today);

  return (
    <>
      <PageHeader title="Water" back backTo="/today" />
      <WaterCard key={today} userId={data.getUserId()} store={waterStore} showLabel={false} />
      {w && (
        <section className="card" aria-label="Today's cups">
          <h2 className="card__title">Today's cups</h2>
          {w.day.entries.length === 0 ? (
            <p className="field__hint">No cups yet today.</p>
          ) : (
            <ul className="water-log">
              {[...w.day.entries].reverse().map((e, i) => (
                <li key={`${e.at}-${i}`}>
                  <span>{timeOf(e.at)}</span>
                  <span>
                    {Math.round(fromMl(e.amountMl, w.settings.unit))} {w.settings.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
