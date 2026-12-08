// Ease chronic pain: pick your spots and whether Today asks every day. Used by the goal's Adjust
// screen and inline on the Today card before any spots are picked.
import { useState } from 'react';
import { data, useSettings, type ChronicSpot } from '../../data';
import { customSpot, SPOT_GROUPS } from './chronic';
import '../feel-better/feel-better.css';
import './chronic.css';

export function SpotPicker() {
  const s = useSettings();
  const [own, setOwn] = useState('');
  if (!s) return null;
  const picked = s.chronicSpots;
  const has = (id: string) => picked.some((p) => p.id === id);
  const save = (list: ChronicSpot[]) => void data.updateSettings({ chronicSpots: list });
  const toggle = (sp: ChronicSpot) => save(has(sp.id) ? picked.filter((p) => p.id !== sp.id) : [...picked, sp]);
  const custom = picked.filter((p) => p.id.startsWith('c:'));
  const addOwn = () => {
    const name = own.trim();
    if (!name) return;
    const sp = customSpot(name);
    if (!has(sp.id)) save([...picked, sp]);
    setOwn('');
  };
  return (
    <div className="cp-picker">
      {SPOT_GROUPS.map((g) => (
        <div key={g.name} className="cp-group">
          <span className="cp-group__name">{g.name}</span>
          <div className="cp-chips">
            {g.spots.map((sp) => (
              <button key={sp.id} type="button" className={`cp-chip${has(sp.id) ? ' is-on' : ''}`} aria-pressed={has(sp.id)} onClick={() => toggle(sp)}>
                {sp.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="cp-group">
        <span className="cp-group__name">Your own</span>
        <div className="cp-chips">
          {custom.map((sp) => (
            <button key={sp.id} type="button" className="cp-chip is-on" aria-pressed onClick={() => toggle(sp)}>
              {sp.label} ×
            </button>
          ))}
        </div>
        <div className="cp-own">
          <label className="visually-hidden" htmlFor="cp-own">Add your own spot</label>
          <input id="cp-own" className="input" value={own} maxLength={40} placeholder="e.g. Tailbone" onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addOwn()} />
          <button type="button" className="cp-add" disabled={!own.trim()} onClick={addOwn}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

export function DailyToggle() {
  const s = useSettings();
  if (!s) return null;
  return (
    <label className="cp-daily">
      <span>
        <b>Daily check-in</b>
        <small>Off: log only when it acts up.</small>
      </span>
      <input type="checkbox" checked={s.chronicDaily} onChange={(e) => void data.updateSettings({ chronicDaily: e.target.checked })} />
    </label>
  );
}

export function ChronicSettings({ onDone }: { userId: string; onDone: () => void }) {
  return (
    <div className="card cp-settings">
      <h2 className="card__title">Where does it hurt most days?</h2>
      <p className="card__hint">Pick every spot you deal with. You can change these anytime.</p>
      <SpotPicker />
      <DailyToggle />
      <button type="button" className="feel-btn" onClick={onDone}>
        Done
      </button>
    </div>
  );
}
