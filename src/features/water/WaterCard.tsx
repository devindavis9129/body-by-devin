import { useEffect, useState } from "react";
import {
  type WaterDayRecord, type WaterSettings, type WaterStore,
  addCup, defaultWaterSettings, emptyDay, getProgress, todayKey, undoLastCup,
} from "./water";
import "./WaterCard.css";

interface Props {
  userId: string;
  store: WaterStore;
  /** Show the "Water" label. Off on the Water screen, which already has the title. */
  showLabel?: boolean;
}

// Shows on Today only when the Water goal is picked (the Goal Picker decides that).
export function WaterCard({ userId, store, showLabel = true }: Props) {
  const [settings, setSettings] = useState<WaterSettings | null>(null);
  const [day, setDay] = useState<WaterDayRecord | null>(null);
  const date = todayKey();

  useEffect(() => {
    (async () => {
      const s = (await store.getSettings(userId)) ?? defaultWaterSettings(userId);
      const d = (await store.getDay(userId, date)) ?? emptyDay(userId, date);
      setSettings(s);
      setDay(d);
    })();
  }, [userId, date, store]);

  if (!settings || !day) return null;

  const p = getProgress(day, settings);
  const slots = Array.from({ length: settings.goalCups }, (_, i) =>
    Math.max(0, Math.min(1, p.cups - i)),
  );

  async function update(next: WaterDayRecord) {
    setDay(next);
    await store.saveDay(next);
  }

  return (
    <section className="water-card" aria-label="Water tracker">
      {showLabel && <div className="water-label">Water</div>}

      <div className="water-count">
        <span className="water-big">{p.cups}</span> of {p.goalCups} cups
      </div>
      <div className="water-sub">
        {p.totalAmount} of {p.goalAmount} {settings.unit}
      </div>

      <div className="water-cups" aria-hidden="true">
        {slots.map((fill, i) => (
          <div key={i} className="water-cup">
            <div className="water-fill" style={{ height: `${fill * 100}%` }} />
          </div>
        ))}
        {p.extraCups > 0 && <div className="water-extra">+{p.extraCups}</div>}
      </div>

      <div className="water-note">
        {p.goalHit
          ? "Goal hit. Nice work. Keep sipping if you're thirsty."
          : `${Math.round((p.goalCups - p.cups) * 10) / 10} to go. One at a time.`}
      </div>

      <div className="water-actions">
        <button className="water-add" onClick={() => update(addCup(day, settings))}>
          +1 cup
        </button>
        <button
          className="water-undo"
          disabled={day.entries.length === 0}
          onClick={() => update(undoLastCup(day))}
        >
          Undo
        </button>
      </div>
    </section>
  );
}
