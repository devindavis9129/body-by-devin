import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  data,
  useSettings,
  type ThemePreference,
  useWaterSettings,
} from "../../data";
import { isGoalOn, listGoals, PLANNED_GOAL_IDS, useGoals } from "../goals";
import { PageHeader } from "../../ui/PageHeader";
import { Card, Stepper } from "../../ui/fields";
import { Disclaimer } from "../../app/Disclaimer";
import { exportBackup, importBackup } from "./backup";
import { TutorialSettings } from "../tutorials";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function SettingsScreen() {
  const settings = useSettings();
  const water = useWaterSettings();
  const waterOn = isGoalOn(useGoals() ?? null, PLANNED_GOAL_IDS.water);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!settings) return <p className="loading">Loading</p>;

  const onExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await exportBackup();
      if (result !== "cancelled") {
        setMessage({
          kind: "ok",
          text: "Backup ready. Keep it somewhere safe, like Files or iCloud Drive.",
        });
      }
    } catch (err) {
      console.error(err);
      setMessage({
        kind: "error",
        text: "Couldn't make the backup. Try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const onImportFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const ok = window.confirm(
      "Restore from this backup? This replaces everything currently in the app with what is in the file.",
    );
    if (!ok) return;
    setBusy(true);
    setMessage(null);
    try {
      const { dailyLogs } = await importBackup(file);
      setMessage({
        kind: "ok",
        text: `Restored ${dailyLogs} ${dailyLogs === 1 ? "day" : "days"}. You're all set.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Restore failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" back backTo="/today" />
      <div className="stack">
        <Card title="Look">
          <div className="segmented" role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={settings.theme === t.value}
                className={`segmented__opt ${settings.theme === t.value ? "is-active" : ""}`}
                onClick={() => data.updateSettings({ theme: t.value })}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="field__hint">
            Auto follows your phone's light or dark setting.
          </p>
        </Card>

        {/* Until Water has its own settings screen, the goal is changed here.
            Shown only when the Water goal is on. */}
        {waterOn && (
          <Card
            title="Daily water goal"
            hint="8 cups (64 oz) is a common starting point. What's right for you depends on your size, activity, heat, and what your doctor says."
          >
            <Stepper
              label="Goal"
              value={water?.goalCups ?? 8}
              onChange={(v) =>
                v &&
                v > 0 &&
                data.saveWaterSettings({
                  unit: water?.unit ?? "oz",
                  cupSize: water?.cupSize ?? 8,
                  goalCups: v,
                })
              }
              min={1}
              max={30}
              unit="cups"
              allowEmpty={false}
            />
          </Card>
        )}

        {listGoals().length > 0 && (
          <Card
            title="Your goals"
            hint="Turn on the things you want help with. Their cards show on Today."
          >
            <Link to="/settings/goals" className="btn">
              Your goals
            </Link>
          </Card>
        )}

        <Card
          title="Quote interests"
          hint="Pick the kinds of quotes you see on Today."
        >
          <Link to="/settings/quote-interests" className="btn">
            Quote interests
          </Link>
        </Card>

        <TutorialSettings />

        <Card
          title="Privacy and lock"
          hint="An optional 4-digit PIN that locks the whole app."
        >
          <Link to="/settings/lock" className="btn">
            Privacy and lock
          </Link>
        </Card>

        <Card
          title="Your data"
          hint="Everything is stored only on this device. Make a backup now and then, especially before clearing your browser or switching phones."
        >
          <div className="button-row">
            <button
              type="button"
              className="btn btn--primary"
              onClick={onExport}
              disabled={busy}
            >
              Back up my data
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              Restore from backup
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => onImportFile(e.target.files?.[0])}
          />
          {message && (
            <p className={`notice notice--${message.kind}`} role="status">
              {message.text}
            </p>
          )}
        </Card>

        <Card title="About">
          <Disclaimer />
          <Link to="/sources" className="btn">
            Where our info comes from
          </Link>
          <p className="field__hint">
            Body By Devin, version {__APP_VERSION__} (beta)
          </p>
        </Card>
      </div>
    </>
  );
}
