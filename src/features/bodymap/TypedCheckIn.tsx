// "Tell me what's going on": type or dictate, confirm what it heard, answer any follow-ups it
// couldn't tell, then save as regular check-ins. Nothing typed is kept.
import { useState } from 'react';
import { CheckInSheet } from './CheckInSheet';
import { FOLLOW_UPS, ZONES, adviceFor, isConcerning } from './logic';
import { SourceBadge } from '../../content/SourceBadge';
import { SPOTS } from './spots';
import { isComplete, readTyped, type Target, type TypedItem } from './textCheck';
import { partName } from './parts';
import type { BodyCheckIn } from './types';

type Draft = Pick<BodyCheckIn, 'fine' | 'feel' | 'followUps' | 'parts'>;
const nameOf = (t: Target, parts?: TypedItem['parts']) =>
  'zone' in t ? partName(t.zone, ZONES[t.zone], parts) : partName(t.spot, SPOTS[t.spot], parts);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function summary(i: TypedItem): string {
  if (i.fine) return 'Fine';
  const feel = Object.entries(i.feel).map(([f, l]) => `${cap(f)} (${l})`);
  const long = i.followUps.long !== undefined ? FOLLOW_UPS.find((q) => q.key === 'long')!.options[i.followUps.long] : '';
  return [...feel, long].filter(Boolean).join(' · ') || 'How does it feel? Tap Fix';
}

export function TypedCheckIn({
  onSave,
}: {
  onSave: (target: Target, draft: Draft) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [items, setItems] = useState<TypedItem[] | null>(null);
  const [fixing, setFixing] = useState<number | null>(null);
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  const read = () => {
    setDone('');
    setItems(readTyped(text));
  };
  const update = (i: number, patch: Partial<TypedItem>) => setItems((all) => all && all.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const ready = !!items?.length && items.every(isComplete);

  const saveAll = async () => {
    if (!items) return;
    setBusy(true);
    try {
      for (const i of items) {
        // Same rule as tapping: follow-ups only stick when it's pain or bad.
        await onSave(i.target, { fine: i.fine, feel: i.feel, followUps: isConcerning(i.feel) ? i.followUps : {}, parts: i.parts });
      }
      setDone(`Saved ${items.length} check-in${items.length === 1 ? '' : 's'}: ${items.map((i) => nameOf(i.target, i.parts)).join(', ')}.`);
      setItems(null);
      setText('');
    } finally {
      setBusy(false);
    }
  };

  const fix = fixing !== null && items ? items[fixing] : null;

  return (
    <section className="bm-card bm-type" aria-label="Tell me what's going on">
      <label className="bm-type__label" htmlFor="bm-type-input">
        Tell me what's going on
      </label>
      <div className="bm-type__row">
        <textarea
          id="bm-type-input"
          className="bm-type__input"
          rows={2}
          value={text}
          placeholder="My hip's been tight since Tuesday and my lower back is sore"
          onChange={(e) => {
            setText(e.target.value);
            setItems(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (text.trim()) read();
            }
          }}
        />
        <button type="button" className="bm-type__go" disabled={!text.trim()} onClick={read}>
          Read it
        </button>
      </div>
      <p className="bm-type__hint">Tip: tap the mic on your keyboard to talk instead.</p>
      {done && (
        <p className="bm-type__done" role="status">
          {done}
        </p>
      )}

      {items && items.length === 0 && (
        <p className="bm-type__hint" role="status">
          Didn't catch a body part. Try something like "left knee is sore" or tap the map.
        </p>
      )}

      {items && items.length > 0 && (
        <div className="bm-type__confirm">
          <p className="bm-type__heard">Here's what I got:</p>
          {items.map((it, i) => {
            const qs = isConcerning(it.feel) ? FOLLOW_UPS : [];
            return (
              <div key={i} className="bm-type__item">
                <div className="bm-type__top">
                  <b>{nameOf(it.target, it.parts)}</b>
                  <span>{summary(it)}</span>
                  <button type="button" className="bm-type__fix" onClick={() => setFixing(i)}>
                    Fix
                  </button>
                  <button
                    type="button"
                    className="bm-x"
                    aria-label={`Remove ${nameOf(it.target)}`}
                    onClick={() => setItems((all) => all && all.filter((_, j) => j !== i))}
                  >
                    &times;
                  </button>
                </div>
                {qs.length > 0 && <p className="bm-type__hint">A few quick questions (filled in where I could tell):</p>}
                {qs.map((q) => (
                  <div className="bm-q" key={q.key}>
                    <p>{q.q}</p>
                    <div className="bm-seg">
                      {q.options.map((o, oi) => (
                        <button key={o} type="button" aria-pressed={it.followUps[q.key] === oi} onClick={() => update(i, { followUps: { ...it.followUps, [q.key]: oi } })}>
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {qs.length > 0 &&
                  (() => {
                    const advice = adviceFor(it.feel, it.followUps);
                    return advice ? (
                      <div className={`bm-advice ${advice.tone === 'warn' ? 'warn' : 'ok'}`}>
                        {advice.title && <b>{advice.title} </b>}
                        {advice.text}
                        {advice.cite && <SourceBadge {...advice.cite} />}
                      </div>
                    ) : null;
                  })()}
              </div>
            );
          })}
          <div className="bm-type__actions">
            <button type="button" className="bm-save" disabled={!ready || busy} onClick={saveAll}>
              Save {items.length > 1 ? `all ${items.length}` : 'check-in'}
            </button>
            <button type="button" className="bm-type__fix" onClick={() => setItems(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {fix && fixing !== null && (
        <CheckInSheet
          key={fixing}
          {...('zone' in fix.target ? { zone: fix.target.zone } : { name: SPOTS[fix.target.spot], spot: fix.target.spot })}
          existing={{ ...fix, id: '', userId: '', date: '', zone: 'zone' in fix.target ? fix.target.zone : 'neck', savedAt: '', createdAt: '', updatedAt: '' }}
          onClose={() => setFixing(null)}
          onSave={(d) => {
            update(fixing, { fine: d.fine, feel: d.feel, followUps: d.followUps, parts: d.parts });
            setFixing(null);
          }}
        />
      )}
    </section>
  );
}
