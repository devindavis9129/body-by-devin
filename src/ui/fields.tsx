import { useId, useState, type ReactNode } from 'react';
import { MinusIcon, PlusIcon } from './icons';
import type { Rating } from '../data';

/** A titled card that groups related fields. */
export function Card({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title && <h2 className="card__title">{title}</h2>}
      {hint && <p className="card__hint">{hint}</p>}
      {children}
    </section>
  );
}

/** A multi-line text box that grows as you type. */
export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 2,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <textarea
        id={id}
        className="input textarea"
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/** A single-line text box. */
export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  onEnter,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Runs when the keyboard's Enter key is pressed. */
  onEnter?: () => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <input
        enterKeyHint={onEnter ? 'enter' : undefined}
        onKeyDown={(e) => {
          if (onEnter && e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onEnter();
          }
        }}
        id={id}
        className="input"
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

const round = (n: number, step: number) => Math.round(n / step) * step;

/** A number with big minus and plus buttons. Empty means "not logged". */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  unit,
  allowEmpty = true,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  allowEmpty?: boolean;
}) {
  const id = useId();
  // Keep what's typed as text so partly typed numbers like "7." aren't wiped.
  const show = (v: number | null) => (v === null ? '' : String(v));
  const [text, setText] = useState(show(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    // Value changed from outside (like the +/- buttons): update the box.
    setLastValue(value);
    if (!(text !== '' && Number(text) === value)) setText(show(value));
  }

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const bump = (dir: 1 | -1) => {
    const base = value ?? (dir === 1 ? min - step : min);
    onChange(clamp(round(base + dir * step, step)));
  };

  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <div className="stepper">
        <button
          type="button"
          className="stepper__btn"
          onClick={() => bump(-1)}
          disabled={value === null || value <= min}
          aria-label={`Less ${label.toLowerCase()}`}
        >
          <MinusIcon />
        </button>
        <div className="stepper__value">
          <input
            id={id}
            className="stepper__input"
            type="text"
            inputMode="decimal"
            value={text}
            placeholder="-"
            onChange={(e) => {
              const t = e.target.value.replace(',', '.');
              if (!/^\d*\.?\d*$/.test(t)) return;
              setText(t);
              if (t === '' || t === '.') {
                if (allowEmpty) onChange(null);
                return;
              }
              onChange(clamp(Number(t)));
            }}
            onBlur={() => setText(show(value))}
          />
          {unit && <span className="stepper__unit">{unit}</span>}
        </div>
        <button
          type="button"
          className="stepper__btn"
          onClick={() => bump(1)}
          disabled={value !== null && value >= max}
          aria-label={`More ${label.toLowerCase()}`}
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

/** A 1 to 5 slider. null shows as "not set" until touched. */
export function RatingSlider({
  label,
  value,
  onChange,
  words,
  hint,
}: {
  label: string;
  value: Rating | null;
  onChange: (v: Rating | null) => void;
  /** A word for each level, 1 through 5. */
  words: [string, string, string, string, string];
  hint?: string;
}) {
  const id = useId();
  const set = (raw: string) => onChange(Number(raw) as Rating);
  return (
    <div className={`field rating ${value === null ? 'rating--unset' : ''}`}>
      <div className="rating__top">
        <label htmlFor={id} className="field__label">
          {label}
        </label>
        <span className="rating__value" aria-live="polite">
          {value === null ? 'Not set' : `${value} · ${words[value - 1]}`}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={5}
        step={1}
        value={value ?? 3}
        className="rating__range"
        aria-valuetext={value === null ? 'Not set' : `${value}, ${words[value - 1]}`}
        onChange={(e) => set(e.target.value)}
        // A tap on the middle when unset doesn't fire onChange, so catch it here.
        onPointerUp={(e) => value === null && set(e.currentTarget.value)}
      />
      <div className="rating__ends" aria-hidden="true">
        <span>1 · {words[0]}</span>
        <span>5 · {words[4]}</span>
      </div>
      <div className="rating__footer">
        {hint && <span className="field__hint">{hint}</span>}
        {value !== null && (
          <button type="button" className="link-btn" onClick={() => onChange(null)}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
