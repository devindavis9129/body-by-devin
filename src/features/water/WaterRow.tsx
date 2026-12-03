// Water: the compact row on Today. Tap it to open the Water screen,
// or tap +1 to log a cup right there.
import { Link } from 'react-router-dom';
import { getProgress } from './water';
import { addOneCup } from './data';
import { useWaterToday } from './useWaterToday';
import './WaterRow.css';

export function WaterRow({ today }: { today: string }) {
  const w = useWaterToday(today);
  if (!w) return <div className="water-row water-row--loading" aria-hidden="true" />;
  const { settings, day } = w;
  const p = getProgress(day, settings);
  const pct = Math.min(100, Math.round((p.cups / p.goalCups) * 100));
  const toGo = Math.round((p.goalCups - p.cups) * 10) / 10;

  return (
    <section className="water-row" aria-label="Water">
      <Link to="/water" className="water-row__main">
        <span className="water-row__top">
          <span className="water-row__label">Water</span>
          <span className="water-row__count">
            <strong>{p.cups}</strong> / {p.goalCups} cups
          </span>
        </span>
        <span
          className="water-row__bar"
          role="progressbar"
          aria-label="Water goal progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <span className="water-row__fill" style={{ width: `${pct}%` }} />
        </span>
        <span className="water-row__bottom">
          <span>
            {p.goalHit
              ? `Goal hit${p.extraCups > 0 ? ` · +${p.extraCups} extra` : ''}`
              : `${pct}% done · ${toGo} to go`}
          </span>
          <span>
            {p.totalAmount} of {p.goalAmount} {settings.unit}
          </span>
        </span>
      </Link>
      <button
        type="button"
        className="water-row__add"
        aria-label="Add 1 cup of water"
        onClick={() => void addOneCup(settings, today)}
      >
        +1
      </button>
    </section>
  );
}
