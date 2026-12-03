// Daily Quote feature: setup screens, shown before the app opens.
// Step 1: pick interests. Step 2 (only if Faith is picked): pick traditions.
// Used at first launch and again from Settings.
// It does not save anything itself. It hands the picks to onSave, and the
// app's data layer stores them as a QuotePrefs record.

import { useState } from "react";
import { INTERESTS, FAITHS, MIN_INTERESTS, type InterestId, type FaithId } from "./interests";
import "./InterestPicker.css";

interface Props {
  initial?: InterestId[];
  initialFaiths?: FaithId[];
  onSave: (interests: InterestId[], faiths: FaithId[]) => void;
  saveLabel?: string; // "Let's go" at setup, "Save" in Settings
}

interface CardItem { id: string; label: string; emoji: string; blurb?: string }

export function InterestPicker({ initial = [], initialFaiths = [], onSave, saveLabel = "Let's go" }: Props) {
  const [picked, setPicked] = useState<InterestId[]>(initial);
  const [faiths, setFaiths] = useState<FaithId[]>(initialFaiths);
  const [step, setStep] = useState<1 | 2>(1);

  const toggle = <T extends string>(list: T[], set: (v: T[]) => void, id: T) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const card = (i: CardItem, on: boolean, onClick: () => void) => (
    <button key={i.id} type="button" className={`ip-chip${on ? " on" : ""}`} aria-pressed={on} onClick={onClick}>
      <span className="ip-emoji" aria-hidden>{i.emoji}</span>
      <span className="ip-text">
        <span className="ip-label">{i.label}</span>
        {i.blurb && <span className="ip-blurb">{i.blurb}</span>}
      </span>
    </button>
  );

  if (step === 2) {
    return (
      <section className="ip">
        <button type="button" className="ip-back" onClick={() => setStep(1)}>‹ Back</button>
        <h1 className="ip-title">Which traditions?</h1>
        <p className="ip-sub">Pick as many as you like.</p>
        <div className="ip-grid">
          {FAITHS.map((f) => card(f, faiths.includes(f.id), () => toggle(faiths, setFaiths, f.id)))}
        </div>
        <button type="button" className="ip-save" disabled={faiths.length === 0}
          onClick={() => onSave(picked, faiths)}>
          {faiths.length === 0 ? "Pick at least 1" : saveLabel}
        </button>
      </section>
    );
  }

  const left = MIN_INTERESTS - picked.length;
  const wantsFaith = picked.includes("faith");

  return (
    <section className="ip">
      <h1 className="ip-title">What gets you going?</h1>
      <p className="ip-sub">Pick at least {MIN_INTERESTS}. You can change them anytime.</p>
      <div className="ip-grid">
        {INTERESTS.map((i) => card(i, picked.includes(i.id), () => toggle(picked, setPicked, i.id)))}
      </div>
      <button type="button" className="ip-save" disabled={left > 0}
        onClick={() => (wantsFaith ? setStep(2) : onSave(picked, []))}>
        {left > 0 ? `Pick ${left} more` : wantsFaith ? "Next" : saveLabel}
      </button>
    </section>
  );
}
