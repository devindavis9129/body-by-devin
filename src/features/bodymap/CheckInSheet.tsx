import { useEffect, useRef, useState } from 'react';
import { FEELINGS, FOLLOW_UPS, LEVELS, STATUS_INFO, ZONES, adviceFor, isConcerning, trainStatus } from './logic';
import type { AreaPart, BodyCheckIn, Feeling, SpotId, ZoneId } from './types';
import { PARTS_OF, PART_LABEL } from './parts';
import { SourceBadge } from '../../content/SourceBadge';

type Draft = Pick<BodyCheckIn, 'fine' | 'feel' | 'followUps' | 'parts'>;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

interface Props {
  /** A body map area. Leave out and pass `name` for other spots (knees, feet...). */
  zone?: ZoneId;
  /** Title when there's no zone. */
  name?: string;
  /** A spot (knees, feet...) when there's no zone, so it can ask left or right. */
  spot?: SpotId;
  /** Days since last worked. Leave out to hide the training line (other spots, past days). */
  days?: number | null;
  existing?: BodyCheckIn;
  onSave: (draft: Draft) => void;
  onClose: () => void;
}

export function CheckInSheet({ zone, name, spot, days, existing, onSave, onClose }: Props) {
  const [d, setD] = useState<Draft>(() =>
    existing ? structuredClone({ fine: existing.fine, feel: existing.feel, followUps: existing.followUps, parts: existing.parts ?? [] })
             : { fine: false, feel: {}, followUps: {}, parts: [] });
  const partOptions = PARTS_OF[(zone ?? spot) as ZoneId] ?? [];
  const togglePart = (pt: AreaPart) => setD(p => ({ ...p, parts: (p.parts ?? []).includes(pt) ? (p.parts ?? []).filter(x => x !== pt) : [...(p.parts ?? []), pt] }));
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const t = STATUS_INFO[trainStatus(days ?? null)];
  const when = days == null ? 'nothing logged yet' : `last worked ${days} day${days === 1 ? '' : 's'} ago`;
  const concerning = isConcerning(d.feel);
  const advice = adviceFor(d.feel, d.followUps);
  const canSave = d.fine || Object.keys(d.feel).length > 0;

  const toggleFine = () => setD(p => (p.fine ? { ...p, fine: false } : { fine: true, feel: {}, followUps: {}, parts: p.parts }));
  const toggleFeel = (f: Feeling) => setD(p => {
    const feel = { ...p.feel };
    if (feel[f]) delete feel[f]; else feel[f] = 'mild';
    return { ...p, fine: false, feel };
  });

  const save = () => onSave(concerning ? d : { ...d, followUps: {} });

  return (
    <div className="bm-scrim" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bm-sheet" role="dialog" aria-modal="true" aria-labelledby="bm-zone-name">
        <div className="bm-grab" />
        <div className="bm-shead">
          <h2 id="bm-zone-name">{zone ? ZONES[zone] : name}</h2>
          <button ref={closeBtn} className="bm-x" onClick={onClose} aria-label="Close">&times;</button>
        </div>
        {days !== undefined && <div className="bm-status"><span className="bm-dot" style={{ background: t.color }} />{t.label}, {when}</div>}

        {partOptions.length > 0 && (
          <>
            <h3>Which part? <small className="bm-optional">optional, pick any</small></h3>
            <div className="bm-chips">
              {partOptions.map(pt => (
                <button key={pt} type="button" className="bm-chip" aria-pressed={(d.parts ?? []).includes(pt)} onClick={() => togglePart(pt)}>
                  {PART_LABEL[pt]}
                </button>
              ))}
            </div>
          </>
        )}
        <h3>How does it feel right now?</h3>
        <div className="bm-chips">
          <button className="bm-chip bm-fine" aria-pressed={d.fine} onClick={toggleFine}>Fine</button>
          {FEELINGS.map(f => (
            <button key={f} className="bm-chip" aria-pressed={!!d.feel[f]} onClick={() => toggleFeel(f)}>{cap(f)}</button>
          ))}
        </div>

        {FEELINGS.filter(f => d.feel[f]).map(f => (
          <div className="bm-lvl" key={f}>
            <b>{cap(f)}</b>
            <div className="bm-seg">
              {LEVELS.map(l => (
                <button key={l} aria-pressed={d.feel[f] === l}
                  onClick={() => setD(p => ({ ...p, feel: { ...p.feel, [f]: l } }))}>{cap(l)}</button>
              ))}
            </div>
          </div>
        ))}

        {concerning && <>
          <h3>A few quick questions</h3>
          {FOLLOW_UPS.map(q => (
            <div className="bm-q" key={q.key}>
              <p>{q.q}</p>
              <div className="bm-seg">
                {q.options.map((o, i) => (
                  <button key={o} aria-pressed={d.followUps[q.key] === i}
                    onClick={() => setD(p => ({ ...p, followUps: { ...p.followUps, [q.key]: i } }))}>{o}</button>
                ))}
              </div>
            </div>
          ))}
          {advice && (
            <div className={`bm-advice ${advice.tone === 'warn' ? 'warn' : 'ok'}`}>
              {advice.title && <b>{advice.title} </b>}{advice.text}
              {advice.cite && <SourceBadge {...advice.cite} />}
            </div>
          )}
        </>}

        <button className="bm-save" disabled={!canSave} onClick={save}>Save check-in</button>
      </div>
    </div>
  );
}
