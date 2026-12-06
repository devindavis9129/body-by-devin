// Movement card on Today (and on past days). One line per thing done,
// with total minutes at the top. Details like sets and reps live in the Move tab.
import { useMemo, useState } from "react";
import './moveTheme.css';
import { Link } from "react-router-dom";
import {
  useDailyLogs,
  useMovementEntries,
  useMovementPrefs,
  useSavedWorkouts,
  type BodyPartId,
  type MovementType,
} from "../../data";
import { Stepper, TextInput } from "../../ui/fields";
import { CloseIcon } from "../../ui/icons";
import { BODY_PART_GROUPS, BODY_PART_LABELS } from "./bodyParts";
import {
  DEFAULT_MINUTES,
  MINUTES_STEP,
  TYPE_LABELS,
  cardioPicks,
  draftProblem,
  entryTitle,
  matchPick,
  totalMinutes,
  type Draft,
} from "./movement";
import { addCustomCardio, logMovement, removeMovement } from "./data";
import { getRoutine } from "./library";
import "./MovementCard.css";

const TYPES: MovementType[] = ["cardio", "weights", "stretch"];
const OTHER = "Other";

const freshDraft = (type: MovementType, minutes: number): Draft => ({
  type,
  activity: null,
  otherText: "",
  minutes,
  bodyParts: [],
});

export function MovementCard({ date }: { date: string }) {
  const all = useMovementEntries();
  const prefs = useMovementPrefs();
  const savedWorkouts = useSavedWorkouts();
  /** Routine or saved workout name for entries logged from the Move tab. */
  const sourceName = (moveId?: string) =>
    !moveId
      ? undefined
      : moveId === "built"
        ? "Workout"
        : moveId.startsWith("saved:")
          ? (savedWorkouts?.find((w) => `saved:${w.id}` === moveId)?.name ?? "Workout")
          : getRoutine(moveId)?.name;
  const logs = useDailyLogs();
  const [draft, setDraft] = useState<Draft>(() =>
    freshDraft("cardio", DEFAULT_MINUTES),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Starts collapsed (title and total only), like How I feel.
  const [open, setOpen] = useState(false);

  // Oldest first, so the day reads top to bottom.
  const entries = useMemo(
    () => (all ?? []).filter((e) => e.date === date).reverse(),
    [all, date],
  );
  const picks = cardioPicks(prefs?.customCardio ?? []);
  const total = totalMinutes(entries);

  // Days logged before this card existed kept minutes and notes in one text box.
  const old = logs?.find((l) => l.date === date);
  const oldNote =
    entries.length === 0 &&
    old &&
    (old.movementWhat.trim() || old.movementMinutes)
      ? [
          old.movementMinutes ? `${old.movementMinutes} min` : "",
          old.movementWhat.trim(),
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  };
  const togglePart = (p: BodyPartId) =>
    change({
      bodyParts: draft.bodyParts.includes(p)
        ? draft.bodyParts.filter((x) => x !== p)
        : [...draft.bodyParts, p],
    });

  const add = async () => {
    const problem = draftProblem(draft);
    if (problem) return setError(problem);
    const isOther = draft.type === "cardio" && draft.activity === OTHER;
    const activity = isOther
      ? matchPick(draft.otherText, picks)
      : (draft.activity ?? "");
    setBusy(true);
    try {
      await logMovement({
        date,
        type: draft.type,
        activity,
        minutes: draft.minutes,
        bodyParts: draft.bodyParts,
      });
      if (isOther) await addCustomCardio(activity);
      setDraft(freshDraft(draft.type, draft.minutes));
    } catch {
      setError("Couldn't save that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (all === undefined)
    return (
      <section className="card movement movement--loading move-theme" aria-hidden="true" />
    );

  return (
    <section
      className={open ? "card movement move-theme" : "card movement movement--closed move-theme"}
      aria-labelledby={`movement-${date}`}
    >
      <div className="movement__head">
        <button
          type="button"
          className="movement__toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <h2 className="card__title" id={`movement-${date}`}>
            Movement
          </h2>
          <span className="movement__chevron" aria-hidden="true" />
        </button>
        <span className="movement__total">
          <strong>{total}</strong> min
        </span>
      </div>

      {open && (
        <>
          {entries.length > 0 && (
            <ul className="movement__list">
              {entries.map((e) => (
                <li key={e.id} className="movement__entry">
                  <div className="movement__entry-text">
                    <span className="movement__entry-title">
                      {sourceName(e.moveId) || entryTitle(e)}
                      <span className="movement__entry-sub">
                        {e.type === "cardio"
                          ? " · Cardio"
                          : sourceName(e.moveId)
                            ? ` · ${entryTitle(e)}`
                            : ""}{" "}
                        · {e.minutes} min
                      </span>
                    </span>
                    {e.bodyParts.length > 0 && (
                      <span className="chips">
                        {e.bodyParts.map((p) => (
                          <span key={p} className="chip">
                            {BODY_PART_LABELS[p]}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${entryTitle(e)}, ${e.minutes} minutes`}
                    onClick={() => removeMovement(e)}
                  >
                    <CloseIcon size={20} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {oldNote && (
            <p className="card__hint movement__old">
              Logged before the update: {oldNote}
            </p>
          )}

          <div className="movement__form">
            <div
              className="segmented"
              role="radiogroup"
              aria-label="Kind of movement"
            >
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={draft.type === t}
                  className={`segmented__opt ${draft.type === t ? "is-active" : ""}`}
                  onClick={() => {
                    setDraft(freshDraft(t, draft.minutes));
                    setError(null);
                  }}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            {draft.type === "cardio" ? (
              <div className="field">
                <span className="field__label">What kind?</span>
                <div className="movement__picks">
                  {[...picks, OTHER].map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={draft.activity === p}
                      className={`pick ${draft.activity === p ? "is-on" : ""}`}
                      onClick={() =>
                        change({ activity: draft.activity === p ? null : p })
                      }
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {draft.activity === OTHER && (
                  <TextInput
                    label="What was it?"
                    value={draft.otherText}
                    onChange={(v) => change({ otherText: v })}
                    placeholder="Basketball"
                    onEnter={add}
                  />
                )}
              </div>
            ) : (
              <div className="field">
                <span className="field__label">
                  {draft.type === "weights"
                    ? "What did you work?"
                    : "What did you stretch?"}
                </span>
                {BODY_PART_GROUPS.map((g) => (
                  <div
                    key={g.label}
                    className="movement__group"
                    role="group"
                    aria-label={g.label}
                  >
                    <span className="movement__group-label">{g.label}</span>
                    <div className="movement__picks">
                      {g.parts.map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={draft.bodyParts.includes(p)}
                          className={`pick ${draft.bodyParts.includes(p) ? "is-on" : ""}`}
                          onClick={() => togglePart(p)}
                        >
                          {BODY_PART_LABELS[p]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Stepper
              label="Minutes"
              value={draft.minutes}
              onChange={(v) => change({ minutes: v ?? MINUTES_STEP })}
              step={MINUTES_STEP}
              min={MINUTES_STEP}
              max={600}
              unit="min"
              allowEmpty={false}
            />

            {error && (
              <p className="movement__error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={add}
              disabled={busy}
            >
              Add
            </button>
          </div>

          <Link to="/move" className="movement__ideas">
            Want ideas? Open the Move tab
          </Link>
        </>
      )}
    </section>
  );
}
