import { useMemo, useState, type KeyboardEvent } from 'react';
import { SPOTS } from './spots';
import { CheckInSheet } from './CheckInSheet';
import { TypedCheckIn } from './TypedCheckIn';
import { geometry } from './geometry';
import { BACK, FRONT, STATUS_INFO, STRETCH_INFO, ZONES, type StretchStatus } from './logic';
import { useBodyMap } from './useBodyMap';
import type { BodyMapStore } from './data';
import type { BodyCheckIn, SpotCheckIn, SpotId, View, ZoneId, ZoneStatus } from './types';
import './bodymap.css';

interface Props {
  userId: string;
  /** Show fake training colors until the workout check-in box exists. */
  sample?: boolean;
  /** Defaults to the app's shared data layer. Pass a fake one in tests. */
  store?: BodyMapStore;
}

export function BodyMap({ userId, sample = false, store }: Props) {
  const bm = useBodyMap(userId, { store, sample });
  const [view, setView] = useState<View>('front');
  const [layer, setLayer] = useState<'worked' | 'stretched'>('worked');
  const [open, setOpen] = useState<ZoneId | null>(null);
  const [openSpot, setOpenSpot] = useState<SpotId | null>(null);
  const g = useMemo(() => geometry(), []);
  const list = view === 'front' ? FRONT : BACK;


  const onKey = (e: KeyboardEvent, z: ZoneId) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(z); }
  };

  return (
    <div className="bm">
      <TypedCheckIn onSave={(t, draft) => ('zone' in t ? bm.save(t.zone, draft) : bm.saveSpot(t.spot, draft))} />
      <section className="bm-card bm-map" aria-label="Body map">
        <div className="bm-bar">
          <Seg label="Side" value={view} onChange={setView} options={[['front', 'Front'], ['back', 'Back']]} />
          <Seg label="Show" value={layer} onChange={setLayer} options={[['worked', 'Worked'], ['stretched', 'Stretched']]} />
        </div>
        <div className="bm-fig">
          <svg viewBox="0 0 200 400" role="group" aria-label="Body map, tap an area to check in">
            <defs>
              <clipPath id="bm-ct"><path d={g.torso} /></clipPath>
              <clipPath id="bm-ca"><path d={g.arms} /></clipPath>
              <clipPath id="bm-cl"><path d={g.legs} /></clipPath>
            </defs>
            {/* Shapes are fixed markup from geometry.ts, never user input. */}
            <g className="bm-base" dangerouslySetInnerHTML={{ __html: g.base }} />
            {list.map(z => {
              const zone = g.zones[z];
              const s = bm.stretchStatuses[z];
              const st = layer === 'worked' ? STATUS_INFO[bm.statuses[z]] : s === 'hurt' ? STATUS_INFO.hurt : STRETCH_INFO[s];
              return (
                <g key={z} className="bm-z" role="button" tabIndex={0}
                  aria-label={`${ZONES[z]}, ${st.label}`} style={{ fill: st.color }}
                  clipPath={zone.clip ? `url(#bm-c${zone.clip})` : undefined}
                  onClick={() => setOpen(z)} onKeyDown={e => onKey(e, z)}
                  dangerouslySetInnerHTML={{ __html: zone.svg }} />
              );
            })}
            <g className="bm-base" dangerouslySetInnerHTML={{ __html: g.head }} />
            <path className="bm-det" d={g.detail[view].on} />
            <g className="bm-dots" dangerouslySetInnerHTML={{ __html: g.detail[view].dots }} />
            <path className="bm-det2" d={g.detail[view].off} />
            <text className="bm-view" x="100" y="392" textAnchor="middle">{view.toUpperCase()}</text>
          </svg>
        </div>
        <p className="bm-tap">Tap any area to check in.</p>
      </section>

      <Focus focus={bm.focus} />

      <div className="bm-legend">
        {layer === 'worked'
          ? (['rest', 'ready', 'heads', 'neg', 'hurt'] as ZoneStatus[]).map(k => (
            <div key={k}><span className="bm-dot" style={{ background: STATUS_INFO[k].color }} />
              {STATUS_INFO[k].label} <small>{STATUS_INFO[k].span}</small></div>
          ))
          : (['fresh', 'ok', 'due', 'none'] as StretchStatus[]).map(k => (
            <div key={k}><span className="bm-dot" style={{ background: STRETCH_INFO[k].color }} />
              {STRETCH_INFO[k].label} <small>{STRETCH_INFO[k].span}</small></div>
          ))}
      </div>
      {bm.spots.length > 0 && (
        <section className="bm-card bm-spots" aria-label="Other spots today">
          <h2>Other spots today</h2>
          {bm.spots.map(sp => (
            <button key={sp.spot} type="button" className="bm-spot" onClick={() => setOpenSpot(sp.spot)}>
              <b>{SPOTS[sp.spot]}</b>
              <span>{sp.fine ? 'Fine' : Object.entries(sp.feel).map(([f, l]) => `${f} (${l})`).join(', ')}</span>
            </button>
          ))}
        </section>
      )}
      {bm.usingSample && <p className="bm-note">Training colors are sample data until you log a workout. Add weights on the Movement card, or type what you did and tap Enter.</p>}

      {openSpot && (
        <CheckInSheet key={openSpot} name={SPOTS[openSpot]} existing={toCheckIn(bm.spots.find(x => x.spot === openSpot))}
          onClose={() => setOpenSpot(null)}
          onSave={draft => {
            bm.saveSpot(openSpot, draft).catch(err => console.error('Body Map: save failed', err));
            setOpenSpot(null);
          }} />
      )}
      {open && (
        <CheckInSheet key={open} zone={open} days={bm.days[open]} existing={bm.checkIns[open]}
          onClose={() => setOpen(null)}
          onSave={draft => {
            bm.save(open, draft).catch(err => console.error('Body Map: save failed', err));
            setOpen(null);
          }} />
      )}
    </div>
  );
}

/** A spot check-in in the shape the check-in sheet reads. */
function toCheckIn(sp?: SpotCheckIn): BodyCheckIn | undefined {
  return sp && { ...sp, zone: 'neck' };
}

function Seg<T extends string>({ label, value, onChange, options }:
  { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="bm-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

function Focus({ focus }: { focus: { train: ZoneId[]; stretch: ZoneId[]; rest: ZoneId[] } }) {
  const rows: [keyof typeof focus, string, string][] = [
    ['train', 'Train', 'var(--bm-neg)'], ['stretch', 'Stretch', 'var(--bm-brand)'], ['rest', 'Rest', 'var(--bm-rest)'],
  ];
  const shown = rows.filter(([k]) => focus[k].length);
  return (
    <section className="bm-card bm-focus" aria-live="polite">
      <h2>Today's focus</h2>
      {shown.length ? shown.map(([k, l, col]) => (
        <div className="bm-frow" key={k}>
          <b><span className="bm-dot" style={{ background: col }} />{l}</b>
          <span>{focus[k].map(z => ZONES[z]).join(', ')}</span>
        </div>
      )) : <p className="bm-calm">Everything looks balanced. Go with what feels good today.</p>}
    </section>
  );
}
