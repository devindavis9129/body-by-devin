// Smart entry: a Today text box with an Enter button. Enter reads the new
// text and shows what it found, like "Hips: sore" or "+2 cups of water".
// Nothing is saved to the body map or water until the person taps Add.
import { useRef, useState } from "react";
import { TextArea, TextInput } from "../../ui/fields";
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from "../goals";
import { todayISO } from "../../lib/dates";
import { parseEntry, type BoxKind, type Found } from "./parse";
import { applyFound, labelFor } from "./apply";
import "./SmartField.css";

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Text area rows. Leave out for a one-line box. */
  rows?: number;
  box?: BoxKind;
  /** The day this box belongs to (YYYY-MM-DD, local). */
  date: string;
  setBloat: (v: number) => void;
}

type State =
  | { step: "idle" }
  | { step: "found"; items: Found[]; on: boolean[] }
  | { step: "none" }
  | { step: "added"; text: string };

export function SmartField({
  label,
  value,
  onChange,
  placeholder,
  rows,
  box = "other",
  date,
  setBloat,
}: Props) {
  const goals = useGoals() ?? null;
  const [state, setState] = useState<State>({ step: "idle" });
  const [busy, setBusy] = useState(false);
  // Only read what's new since the last Enter, so nothing gets added twice.
  const lastRead = useRef("");

  const enter = () => {
    const prev = lastRead.current;
    const fresh =
      prev && value.startsWith(prev) ? value.slice(prev.length) : value;
    lastRead.current = value;
    const waterOn = isGoalOn(goals, PLANNED_GOAL_IDS.water);
    const items = parseEntry(fresh, box).filter(
      (f) => f.kind !== "water" || waterOn,
    );
    setState(
      items.length
        ? { step: "found", items, on: items.map(() => true) }
        : { step: "none" },
    );
  };

  const add = async () => {
    if (state.step !== "found") return;
    const chosen = state.items.filter((_, i) => state.on[i]);
    setBusy(true);
    try {
      await applyFound(chosen, date, {
        setBloat,
        isToday: date === todayISO(),
      });
      setState({
        step: "added",
        text: chosen.length === 1 ? "Added." : `Added ${chosen.length}.`,
      });
    } catch (err) {
      console.error("Smart entry: add failed", err);
      setState({ step: "added", text: "Couldn't add that. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const field = {
    label,
    value,
    placeholder,
    onChange: (v: string) => {
      onChange(v);
      if (state.step !== "found") setState({ step: "idle" });
    },
  };

  return (
    <div className="se">
      {rows ? (
        <TextArea {...field} rows={rows} />
      ) : (
        <TextInput {...field} onEnter={enter} />
      )}
      <div className="se-row">
        <button
          type="button"
          className="se-enter"
          onClick={enter}
          disabled={!value.trim()}
        >
          Enter
        </button>
      </div>

      {state.step === "found" && (
        <div className="se-found" role="status">
          <p className="se-title">
            Found in what you wrote. Tap to leave any out.
          </p>
          <div className="se-chips">
            {state.items.map((f, i) => (
              <button
                key={i}
                type="button"
                className={`se-chip${state.on[i] ? " on" : ""}`}
                aria-pressed={state.on[i]}
                onClick={() =>
                  setState({
                    ...state,
                    on: state.on.map((v, j) => (j === i ? !v : v)),
                  })
                }
              >
                {labelFor(f)}
              </button>
            ))}
          </div>
          <div className="se-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={add}
              disabled={busy || !state.on.some(Boolean)}
            >
              Add
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setState({ step: "idle" })}
              disabled={busy}
            >
              Skip
            </button>
          </div>
        </div>
      )}
      {state.step === "none" && (
        <p className="se-note" role="status">
          Saved. Nothing in there for the body map, water, or bloat.
        </p>
      )}
      {state.step === "added" && (
        <p className="se-note" role="status">
          {state.text}
        </p>
      )}
    </div>
  );
}
