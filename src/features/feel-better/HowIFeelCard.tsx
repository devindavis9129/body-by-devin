import { useEffect, useRef, useState } from 'react';
import '../mind/mindTheme.css';
import { data, useSettings, type DailyLogFields, type FeelItemId, type GutTag, type Rating } from '../../data';
import { feelItem } from './items';
import { addFeelUpdate, feelItemsOrDefault, firstLog, pickScore, toggleGutTag, type FeelPatch } from './feel';
import { ScoreChips } from './ScoreChips';
import { FeelItemsEditor } from './FeelItemsEditor';
import { MindSuggest } from './MindSuggest';
import { todayISO } from '../../lib/dates';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { SickBody, SickSwitch, StillSick, useSickActions } from '../sick/SickPanel';
import './feel-better.css';

const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();

/**
 * Today card for the Feel better goal. Starts collapsed (title only).
 * Lives inside the daily log form, so taps save with the rest of the day.
 */
export function HowIFeelCard({
  fields,
  date,
  onChange,
}: {
  fields: DailyLogFields;
  /** The day this log is for. Mind suggestions show on today only. */
  date: string;
  onChange: (patch: FeelPatch) => void;
}) {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  const goals = useGoals();
  const sickProps = { fields, date, onChange };
  const sick = useSickActions(sickProps);
  // Open the card when sick gets switched on, so the details show right away.
  const wasSick = useRef(sick.on);
  useEffect(() => {
    if (sick.on && !wasSick.current) setOpen(true);
    wasSick.current = sick.on;
  }, [sick.on]);
  // The Sleep goal's card asks how you slept, so Sleep leaves this card while it's on.
  const sleepGoal = isGoalOn(goals ?? null, PLANNED_GOAL_IDS.sleep);
  const allItems = feelItemsOrDefault(settings?.feelItems);
  const items = allItems.filter((id) => !(sleepGoal && id === 'sleep'));
  const { scores, gutTags } = firstLog(fields);
  const logged = items.some((id) => scores[id]);
  const saveItems = (next: FeelItemId[]) => void data.updateSettings({ feelItems: next });

  return (
    <section className={`card feel-card mind-theme${open ? '' : ' feel-card--closed'}${sick.on ? ' is-sick' : ''}`} aria-label="How I feel">
      <div className="feel-head">
        <button
          type="button"
          className="feel-title"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            if (open) setEditing(false);
          }}
        >
          <span className="feel-title__text">
            <h2 className="card__title">How I feel</h2>
            {sick.on && <span className="feel-title__sick">Sick, day {sick.day}</span>}
          </span>
          <span className="feel-chevron" aria-hidden="true" />
        </button>
        <SickSwitch {...sickProps} />
        <button
          type="button"
          className="feel-link"
          onClick={() => {
            setEditing(!editing);
            setOpen(true);
          }}
        >
          {editing ? 'Done' : 'Edit items'}
        </button>
      </div>

      <StillSick {...sickProps} />
      {open && !editing && <SickBody {...sickProps} />}
      {open && editing && <FeelItemsEditor items={allItems} onChange={saveItems} />}

      {open && !editing && (
        <div>
          {items.length === 0 && <p className="feel-empty">No items on. Tap Edit items to pick some.</p>}
          {items.map(feelItem).map((i) => (
            <ScoreChips
              key={i.id}
              item={i}
              value={scores[i.id]}
              onPick={(s) => onChange(pickScore(fields, i.id, s))}
              tags={gutTags}
              onTag={(t) => onChange(toggleGutTag(fields, t))}
            />
          ))}
          <div className="feel-foot">
            <span>{logged ? 'Logged for today' : 'Not logged yet today'}</span>
            {logged && (
              <button type="button" className="feel-link" onClick={() => setAdding(true)}>
                Something changed?
              </button>
            )}
          </div>
          <MindSuggest fields={fields} date={date} today={todayISO()} />
          {fields.feelUpdates.length > 0 && (
            <div className="feel-updates">
              {fields.feelUpdates.map((u) => (
                <div key={u.at} className="feel-update">
                  <b>Update {timeLabel(u.at)}</b>
                  {(Object.keys(u.scores) as FeelItemId[]).map((id) => {
                    const s = u.scores[id]!;
                    return ` · ${feelItem(id).name} ${s} (${feelItem(id).words[s - 1]})`;
                  })}
                  {u.gutTags?.length ? `, ${u.gutTags.join(', ')}` : ''}
                  {u.note && (
                    <>
                      <br />
                      {`"${u.note}"`}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {adding && (
        <UpdateSheet
          items={items}
          onCancel={() => setAdding(false)}
          onSave={(change) => {
            const patch = addFeelUpdate(fields, change);
            if (patch) onChange(patch);
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}

/** Bottom sheet for "Something changed?". Only what's tapped gets saved. */
function UpdateSheet({
  items,
  onCancel,
  onSave,
}: {
  items: FeelItemId[];
  onCancel: () => void;
  onSave: (change: { scores: Partial<Record<FeelItemId, Rating>>; gutTags: GutTag[]; note: string }) => void;
}) {
  const [scores, setScores] = useState<Partial<Record<FeelItemId, Rating>>>({});
  const [tags, setTags] = useState<GutTag[]>([]);
  const [note, setNote] = useState('');

  const pick = (id: FeelItemId, s: Rating) => {
    const next = { ...scores };
    if (next[id] === s) {
      delete next[id];
      if (id === 'gut') setTags([]);
    } else next[id] = s;
    setScores(next);
  };

  return (
    <div className="feel-scrim" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="feel-sheet" role="dialog" aria-modal="true" aria-label="Add an update">
        <h3>What changed?</h3>
        <p className="feel-note">Tap only what's different. Your first log for today stays as is.</p>
        {items.map(feelItem).map((i) => (
          <ScoreChips
            key={i.id}
            item={i}
            value={scores[i.id]}
            onPick={(s) => pick(i.id, s)}
            tags={tags}
            onTag={(t) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}
          />
        ))}
        <label className="feel-note" htmlFor="feel-update-note">
          Note (optional)
        </label>
        <textarea
          id="feel-update-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Long meeting, skipped lunch..."
        />
        <button type="button" className="feel-btn" onClick={() => onSave({ scores, gutTags: tags, note })}>
          Save update
        </button>
        <button type="button" className="feel-btn feel-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
