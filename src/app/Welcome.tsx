import { useState } from 'react';
import { data } from '../data';
import { Disclaimer } from './Disclaimer';

/** First-launch screen. Shown until the user taps the button once. */
export function Welcome() {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    await data.updateSettings({ onboardedAt: new Date().toISOString() });
  };
  return (
    <div className="welcome">
      <div className="welcome__inner">
        <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="welcome__logo" />
        <h1>Hey, welcome to Body By Devin</h1>
        <p className="welcome__lead">
          A simple daily check-in for sleep, food, water, movement, and mood. Feel better, move
          easier, and notice what helps. No judgment here.
        </p>
        <div className="card">
          <h2 className="card__title">Quick note first</h2>
          <Disclaimer />
          <p className="field__hint">Your data stays on this device. You can back it up from Settings.</p>
        </div>
      </div>
      <div className="welcome__footer">
        <button type="button" className="btn btn--primary btn--block" onClick={start} disabled={busy}>
          Got it, let's go
        </button>
      </div>
    </div>
  );
}
