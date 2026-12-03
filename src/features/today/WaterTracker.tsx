import { Stepper } from '../../ui/fields';

export function WaterTracker({
  cups,
  goal,
  onChange,
}: {
  cups: number;
  goal: number;
  onChange: (cups: number) => void;
}) {
  const pct = Math.min(100, Math.round((cups / goal) * 100));
  const reached = cups >= goal;
  const left = Math.max(0, goal - cups);
  return (
    <>
      <Stepper
        label="Cups (8 oz each)"
        value={cups}
        onChange={(v) => onChange(v ?? 0)}
        step={1}
        max={40}
        unit="cups"
        allowEmpty={false}
      />
      <div
        className={`progress ${reached ? 'progress--done' : ''}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={cups}
        aria-label="Water goal progress"
      >
        <div className="progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <p className="field__hint">
        {reached
          ? `Goal of ${goal} cups reached. Nice work.`
          : `${cups} of ${goal} cups. ${left} to go${cups > 0 ? ', keep it up' : ''}.`}
      </p>
    </>
  );
}
