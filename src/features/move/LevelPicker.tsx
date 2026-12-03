import type { DayLevel } from '../../data';
import { LEVEL_LABELS } from './library';

const LEVELS: DayLevel[] = [0, 1, 2];

/** Floor / Middle / Ceiling switch. */
export function LevelPicker({ value, onChange, label }: { value: DayLevel; onChange: (l: DayLevel) => void; label: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {LEVELS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={value === l}
          className={`segmented__opt ${value === l ? 'is-active' : ''}`}
          onClick={() => onChange(l)}
        >
          {LEVEL_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
