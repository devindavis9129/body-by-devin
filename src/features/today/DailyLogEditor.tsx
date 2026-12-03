import { useEffect, useState } from 'react';
import {
  data,
  emptyDailyLogFields,
  useSettings,
  DEFAULT_WATER_GOAL_CUPS,
  type DailyLog,
  type DailyLogFields,
  type ISODate,
} from '../../data';
import { Card, RatingSlider, Stepper, TextArea, TextInput } from '../../ui/fields';
import { useAutoSave, type SaveStatus } from './useAutoSave';
import { WaterTracker } from './WaterTracker';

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
  const settings = useSettings();
  const [draft, setDraft] = useState<DailyLogFields | null>(null);
  const { queue, status } = useAutoSave(date);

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

  const cpapTooHigh =
    draft.cpapHours !== null && draft.sleepHours !== null && draft.cpapHours > draft.sleepHours;

  return (
    <div className="stack">
      <Card>
        <TextInput
          label="Today's focus"
          value={draft.focus}
          onChange={(v) => set('focus', v)}
          placeholder="One thing that would make today good"
        />
      </Card>

      <Card title="How I feel">
        <RatingSlider
          label="Mood"
          value={draft.mood}
          onChange={(v) => set('mood', v)}
          words={['Rough', 'Low', 'Okay', 'Good', 'Great']}
          hint="Higher is better"
        />
        <RatingSlider
          label="Bloat"
          value={draft.bloat}
          onChange={(v) => set('bloat', v)}
          words={['None', 'A little', 'Some', 'A lot', 'Very bloated']}
          hint="Lower is better"
        />
        <RatingSlider
          label="Stiffness"
          value={draft.stiffness}
          onChange={(v) => set('stiffness', v)}
          words={['Loose', 'A little', 'Stiff', 'Very stiff', 'Locked up']}
          hint="Lower is better"
        />
      </Card>

      <Card title="Sleep" hint="Last night's sleep.">
        <Stepper
          label="Sleep (total)"
          value={draft.sleepHours}
          onChange={(v) => set('sleepHours', v)}
          step={0.5}
          max={24}
          unit="hrs"
        />
        <Stepper
          label="With CPAP on"
          value={draft.cpapHours}
          onChange={(v) => set('cpapHours', v)}
          step={0.5}
          max={24}
          unit="hrs"
        />
        {cpapTooHigh && (
          <p className="field__hint">CPAP hours are higher than sleep hours. Worth a quick double check.</p>
        )}
      </Card>

      <Card title="Water">
        <WaterTracker
          cups={draft.waterCups}
          goal={settings?.waterGoalCups ?? DEFAULT_WATER_GOAL_CUPS}
          onChange={(v) => set('waterCups', v)}
        />
      </Card>

      <Card title="Food">
        <TextArea
          label="What I ate"
          value={draft.meals}
          onChange={(v) => set('meals', v)}
          placeholder="Breakfast, lunch, dinner, snacks. Whatever's helpful."
          rows={4}
        />
      </Card>

      <Card title="Movement">
        <Stepper
          label="Minutes"
          value={draft.movementMinutes}
          onChange={(v) => set('movementMinutes', v)}
          step={5}
          max={1440}
          unit="min"
        />
        <TextInput
          label="What I did"
          value={draft.movementWhat}
          onChange={(v) => set('movementWhat', v)}
          placeholder="Walk, stretching, yard work..."
        />
      </Card>

      <Card title="Wins" hint="Big or small, they all count.">
        <TextArea label="Wins" value={draft.wins} onChange={(v) => set('wins', v)} rows={3} />
      </Card>

      <Card title="Notes">
        <TextArea
          label="Anything else"
          value={draft.notes}
          onChange={(v) => set('notes', v)}
          placeholder="How the day went, what you noticed"
          rows={3}
        />
      </Card>
    </div>
  );
}
