import { useEffect, useState } from 'react';
import {
  data,
  emptyDailyLogFields,
  type DailyLog,
  type DailyLogFields,
  type ISODate,
} from '../../data';
import { Card, RatingSlider, Stepper } from '../../ui/fields';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { MovementCard } from '../move';
import { FoodCard } from '../food';
import { fromOldSlider, HowIFeelCard, setBloat } from '../feel-better';
import { useAutoSave, type SaveStatus } from './useAutoSave';
import { SmartField } from '../smart-entry';
import { SleepCard } from '../sleep/SleepCard';
import { SickCard } from '../sick/SickPanel';
import { ChronicCard } from '../chronic/ChronicCard';

/** Just the editable fields of a saved log (falls back to blanks for anything missing). */
function pickFields(log: DailyLog): DailyLogFields {
  const fields = emptyDailyLogFields();
  for (const key of Object.keys(fields) as (keyof DailyLogFields)[]) {
    if (key in log) (fields as Record<string, unknown>)[key] = log[key];
  }
  return fields;
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  idle: '',
  pending: 'Saving',
  saving: 'Saving',
  saved: 'Saved',
  error: "Couldn't save. Will retry.",
};

export function SaveIndicator({ status }: { status: SaveStatus }) {
  return (
    <span className={`save-status save-status--${status}`} role="status" aria-live="polite">
      {STATUS_TEXT[status]}
    </span>
  );
}

/**
 * The full daily log form for one date. Used by Today and by past days.
 * Every change is saved automatically.
 */
export function DailyLogEditor({
  date,
  onStatusChange,
}: {
  date: ISODate;
  onStatusChange?: (s: SaveStatus) => void;
}) {
  const [draft, setDraft] = useState<DailyLogFields | null>(null);
  const { queue, status } = useAutoSave(date);
  const goals = useGoals();

  useEffect(() => {
    let active = true;
    data.getDailyLog(date).then((log) => {
      if (active) setDraft(log ? pickFields(log) : emptyDailyLogFields());
    });
    return () => {
      active = false;
    };
  }, [date]);

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  if (!draft) return <p className="loading">Loading</p>;

  const set = <K extends keyof DailyLogFields>(key: K, value: DailyLogFields[K]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    queue({ [key]: value } as Partial<DailyLogFields>);
  };

  // Several fields at once (the How I feel card keeps mood, stiffness and bloat in step).
  const setMany = (patch: Partial<DailyLogFields>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    queue(patch);
  };

  const feelBetterOn = isGoalOn(goals ?? null, PLANNED_GOAL_IDS.feelBetter);

  // Enter on a text box can set Bloat. With Feel better on, it sets Gut (tagged Bloated) instead.
  const smart = (box: string) => ({
    date,
    setBloat: (v: number) =>
      feelBetterOn
        ? setMany(setBloat(draft, v as NonNullable<DailyLogFields['bloat']>))
        : setMany(fromOldSlider(draft, 'bloat', v as DailyLogFields['bloat'])),
    read: draft.smartRead[box] ?? '',
    onRead: (text: string) => set('smartRead', { ...draft.smartRead, [box]: text }),
  });

  return (
    <div className="stack">
      {/* Feel better goal on: the How I feel chips card. Off: the older Mood and Bloat sliders. */}
      {/* Feel better goal off: the "I'm sick" switch gets its own card. */}
      {!feelBetterOn && <SickCard fields={draft} date={date} onChange={setMany} />}
      {feelBetterOn ? (
        <HowIFeelCard fields={draft} date={date} onChange={setMany} />
      ) : (
      <Card title="How I feel" hint="Stiffness and soreness are tracked by area in the body map on Today.">
        <RatingSlider
          label="Mood"
          value={draft.mood}
          onChange={(v) => setMany(fromOldSlider(draft, 'mood', v))}
          words={['Rough', 'Low', 'Okay', 'Good', 'Great']}
          hint="Higher is better"
        />
        <RatingSlider
          label="Bloat"
          value={draft.bloat}
          onChange={(v) => setMany(fromOldSlider(draft, 'bloat', v))}
          words={['None', 'A little', 'Some', 'A lot', 'Very bloated']}
          hint="Lower is better"
        />
      </Card>
      )}

      {isGoalOn(goals ?? null, PLANNED_GOAL_IDS.chronicPain) && <ChronicCard fields={draft} date={date} onChange={setMany} />}

      {/* Sleep goal on: the Sleep card. Off: the plain hours box. */}
      {isGoalOn(goals ?? null, PLANNED_GOAL_IDS.sleep) ? (
        <SleepCard fields={draft} date={date} onChange={setMany} />
      ) : (
        <Card title="Sleep" hint="Last night's sleep.">
          <Stepper
            label="Hours slept"
            value={draft.sleepHours}
            onChange={(v) => set('sleepHours', v)}
            step={0.5}
            max={24}
            unit="hrs"
          />
        </Card>
      )}

      {/* Eat better goal on: quick-tap Food card. Off: the plain "What I ate" box. */}
      {isGoalOn(goals ?? null, PLANNED_GOAL_IDS.eatBetter) ? (
        <FoodCard date={date} />
      ) : (
        <Card title="Food">
          <SmartField
            label="What I ate"
            value={draft.meals}
            onChange={(v) => set('meals', v)}
            placeholder="Breakfast, lunch, dinner, snacks. Whatever's helpful."
            rows={4}
            {...smart('meals')}
          />
        </Card>
      )}

      {/* Shows only when the Move more goal is on (Settings > Your goals). */}
      {isGoalOn(goals ?? null, PLANNED_GOAL_IDS.moveMore) && <MovementCard date={date} />}

      <Card title="Wins" hint="Big or small, they all count.">
        <SmartField label="Wins" value={draft.wins} onChange={(v) => set('wins', v)} rows={3} {...smart('wins')} />
      </Card>

      {/* My intention and Notes were cut (Dec 5, 2026). Old days that used them still show what was written. */}
      {(draft.focus || draft.notes) && (
        <Card title="Logged before the update">
          {draft.focus && <p className="card__hint">Intention: {draft.focus}</p>}
          {draft.notes && <p className="card__hint">Notes: {draft.notes}</p>}
        </Card>
      )}
    </div>
  );
}
