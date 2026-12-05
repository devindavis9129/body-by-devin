// Sleep goal's Adjust screen: target hours, wake-by time, and the wind-down reminder.
import { data, useSettings, type SettingsPatch } from '../../data';
import { Stepper } from '../../ui/fields';
import { formatTime } from '../reminders/engine';
import { targetBedtime, windDownTime } from './sleep';
import { syncWindDown } from './winddown';
import '../feel-better/feel-better.css';
import './sleep.css';

const LEADS = [0, 30, 45, 60];

export function SleepSettings({ onDone }: { userId: string; onDone: () => void }) {
  const s = useSettings();
  if (!s) return null;
  const save = async (patch: SettingsPatch) => {
    const next = { ...s, ...patch };
    await data.updateSettings(patch);
    await syncWindDown(next).catch(() => null);
  };
  const bed = targetBedtime(s.sleepWakeBy, s.sleepTargetHours);
  const wind = windDownTime(s.sleepWakeBy, s.sleepTargetHours, s.sleepWindDownMin);

  return (
    <div className="card feel-card sleep-settings">
      <h2 className="card__title">Sleep</h2>
      <Stepper
        label="Hours to aim for"
        value={s.sleepTargetHours}
        onChange={(v) => v !== null && void save({ sleepTargetHours: v })}
        step={0.5}
        min={4}
        max={12}
        unit="hrs"
        allowEmpty={false}
      />
      <p className="card__hint">Most adults need 7 or more (CDC).</p>

      <label className="sleep-field">
        <span className="field__label">Aim to wake by (optional)</span>
        <input className="input" type="time" value={s.sleepWakeBy} onChange={(e) => void save({ sleepWakeBy: e.target.value })} />
      </label>
      {s.sleepWakeBy && (
        <button type="button" className="feel-link" onClick={() => void save({ sleepWakeBy: '', sleepWindDownMin: 0 })}>
          Clear wake time
        </button>
      )}
      {bed && <p className="card__hint">That means lights out around {formatTime(bed)}.</p>}

      <span className="field__label">Wind-down reminder</span>
      {s.sleepWakeBy ? (
        <>
          <div className="sleep-chips" role="radiogroup" aria-label="Wind-down reminder">
            {LEADS.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={s.sleepWindDownMin === m}
                className={`sleep-chip ${s.sleepWindDownMin === m ? 'is-on' : ''}`}
                onClick={() => void save({ sleepWindDownMin: m })}
              >
                {m ? `${m} min before` : 'Off'}
              </button>
            ))}
          </div>
          {wind && <p className="card__hint">Daily at {formatTime(wind)}. Change or pause it on the Reminders tab.</p>}
        </>
      ) : (
        <p className="card__hint">Set a wake-by time first, so the app knows when bedtime is.</p>
      )}

      <button type="button" className="feel-btn" onClick={onDone}>
        Done
      </button>
    </div>
  );
}
