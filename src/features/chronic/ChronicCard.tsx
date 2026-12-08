// Today card for Ease chronic pain: 0 to 10 for each chronic spot, flare-up, what helped, a note.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDailyLogs, useSettings, type ChronicEntry, type DailyLogFields } from '../../data';
import { changeText, emptyEntry, HELPED, lastPain } from './chronic';
import { DailyToggle, SpotPicker } from './ChronicSettings';
import { PainSkills, WhatHelps } from './PainHelp';
import { isRoughPainDay } from './tips';
import { todayISO } from '../../lib/dates';
import '../feel-better/feel-better.css';
import './chronic.css';

type Props = { fields: DailyLogFields; date: string; onChange: (patch: Partial<DailyLogFields>) => void };
const SCALE = Array.from({ length: 11 }, (_, i) => i);

export function ChronicCard({ fields, date, onChange }: Props) {
  const settings = useSettings();
  const logs = useDailyLogs();
  const spots = settings?.chronicSpots ?? [];
  const daily = settings?.chronicDaily ?? true;
  const anyToday = spots.some((s) => fields.chronic?.[s.id]?.pain != null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [picking, setPicking] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const isOpen = open ?? (daily || anyToday);
  if (!settings) return null;

  const entry = (id: string): ChronicEntry => fields.chronic?.[id] ?? emptyEntry();
  const set = (id: string, patch: Partial<ChronicEntry>) => onChange({ chronic: { ...(fields.chronic ?? {}), [id]: { ...entry(id), ...patch } } });
  const done = spots.filter((s) => entry(s.id).pain !== null).length;

  return (
    <section className={`card feel-card cp-card${isOpen ? '' : ' feel-card--closed'}`} aria-label="Chronic pain">
      <div className="feel-head">
        <button type="button" className="feel-title" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          <h2 className="card__title">Chronic pain</h2>
          <span className="feel-chevron" aria-hidden="true" />
        </button>
        {spots.length > 0 && (
          <span className="cp-count">
            {done} of {spots.length} done
          </span>
        )}
      </div>
      {!isOpen && !daily && spots.length > 0 && (
        <button type="button" className="cp-add" onClick={() => setOpen(true)}>
          Log how it is
        </button>
      )}
      {isOpen && (spots.length === 0 || picking) && (
        <div className="cp-body">
          <p className="card__hint">Pick the spots you deal with most days.</p>
          <SpotPicker />
          <DailyToggle />
          {spots.length > 0 && (
            <button type="button" className="feel-btn" onClick={() => setPicking(false)}>
              Done
            </button>
          )}
        </div>
      )}
      {isOpen && spots.length > 0 && !picking && (
        <div className="cp-body">
          {spots.map((s) => {
            const e = entry(s.id);
            const change = changeText(e.pain, lastPain(logs ?? [], s.id, date));
            return (
              <div key={s.id} className="cp-spot">
                <div className="cp-spot__head">
                  <b>{s.label}</b>
                  <span className={change.startsWith('worse') ? 'cp-change is-worse' : 'cp-change'}>{e.pain !== null ? `${e.pain}${change ? ` · ${change}` : ''}` : 'Tap a number'}</span>
                </div>
                <div className="cp-scale" role="radiogroup" aria-label={`${s.label} pain, 0 to 10`}>
                  {SCALE.map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={e.pain === n} className={`cp-n${e.pain === n ? ' is-on' : ''}${n >= 7 ? ' is-high' : ''}`} onClick={() => set(s.id, { pain: e.pain === n ? null : n })}>
                      {n}
                    </button>
                  ))}
                </div>
                <div className="cp-ends">
                  <span>0 · none</span>
                  <span>10 · worst</span>
                </div>
                {e.pain !== null && (
                  <>
                    <div className="cp-chips">
                      <button type="button" className={`cp-chip cp-flare${e.flare ? ' is-on' : ''}`} aria-pressed={e.flare} onClick={() => set(s.id, { flare: !e.flare })}>
                        Flare-up
                      </button>
                      <span className="cp-helped-label">What helped?</span>
                      {HELPED.map((h) => (
                        <button key={h} type="button" className={`cp-chip${e.helped.includes(h) ? ' is-on' : ''}`} aria-pressed={e.helped.includes(h)} onClick={() => set(s.id, { helped: e.helped.includes(h) ? e.helped.filter((x) => x !== h) : [...e.helped, h] })}>
                          {h}
                        </button>
                      ))}
                    </div>
                    <label className="visually-hidden" htmlFor={`cp-note-${s.id}`}>Note for {s.label}</label>
                    <input id={`cp-note-${s.id}`} className="input cp-note" value={e.note} maxLength={300} placeholder="Note (optional), e.g. worse after sitting" onChange={(ev) => set(s.id, { note: ev.target.value })} />
                  </>
                )}
              </div>
            );
          })}
          {date === todayISO() && isRoughPainDay(spots.map((s) => entry(s.id))) && <PainSkills />}
          <button type="button" className="cp-help__toggle" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
            {helpOpen ? 'Hide what helps' : 'What helps, and when to call a doctor'}
          </button>
          {helpOpen && <WhatHelps spotIds={spots.map((s) => s.id)} />}
          <div className="cp-links">
            <button type="button" className="feel-link" onClick={() => setPicking(true)}>
              Change spots
            </button>
            <Link to="/report/pain" className="feel-link">
              Doctor report ›
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
