// Settings > Privacy and lock: turn the PIN on or off, change it, pick when it locks.
import { useState } from 'react';
import { Card } from '../../ui/fields';
import { PageHeader } from '../../ui/PageHeader';
import './lock.css';
import { checkPin, getLock, lockNow, makeLock, setLock, type LockAfter, type LockConfig } from './lock';

type Flow = null | { step: 'new' | 'confirm' | 'save' | 'off' | 'change'; first?: string; ok?: boolean };

const AFTER: { v: LockAfter; label: string }[] = [
  { v: 0, label: 'Right away' },
  { v: 60, label: '1 minute' },
  { v: 300, label: '5 minutes' },
];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export function LockSettings() {
  const [config, setConfig] = useState<LockConfig | null>(() => getLock());
  const [flow, setFlow] = useState<Flow>(null);
  const [buf, setBuf] = useState('');
  const [msg, setMsg] = useState('');
  const save = (c: LockConfig | null) => {
    setLock(c);
    setConfig(c);
  };

  const press = async (k: string) => {
    if (!flow) return;
    if (k === 'del') return setBuf(buf.slice(0, -1));
    const v = (buf + k).slice(0, 4);
    setBuf(v);
    setMsg('');
    if (v.length < 4) return;
    setBuf('');
    if (flow.step === 'new') setFlow({ step: 'confirm', first: v });
    else if (flow.step === 'confirm') {
      if (v === flow.first) setFlow({ step: 'save', first: v, ok: false });
      else {
        setFlow({ step: 'new' });
        setMsg("Those didn't match. Try again.");
      }
    } else if (flow.step === 'off' || flow.step === 'change') {
      if (config && (await checkPin(v, config))) {
        if (flow.step === 'off') {
          save(null);
          setFlow(null);
        } else setFlow({ step: 'new' });
      } else setMsg("That's not it.");
    }
  };

  const heads: Record<string, string> = { new: 'Pick a 4-digit PIN', confirm: 'Type it again', off: 'Enter your PIN to turn it off', change: 'Enter your current PIN' };

  return (
    <>
      <PageHeader title="Privacy and lock" subtitle="Everything stays on your phone. A PIN keeps anyone who picks it up out." back backTo="/settings" />
      <div className="stack">
        {flow && flow.step !== 'save' && (
          <Card title={heads[flow.step]}>
            <div className="lockset">
              <div className="lock__dots" aria-label={`${buf.length} of 4 entered`}>
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={i < buf.length ? 'is-on' : ''} />
                ))}
              </div>
              <div className="lock__pad">
                {KEYS.map((k, i) =>
                  k === '' ? (
                    <span key={i} />
                  ) : (
                    <button key={i} type="button" aria-label={k === 'del' ? 'Delete' : k} onClick={() => void press(k)}>
                      {k === 'del' ? '⌫' : k}
                    </button>
                  ),
                )}
              </div>
              <p className="lock__msg" role="status">
                {msg}
              </p>
              <button type="button" className="btn btn--block" onClick={() => setFlow(null)}>
                Cancel
              </button>
            </div>
          </Card>
        )}

        {flow?.step === 'save' && (
          <Card title="Write it down somewhere safe">
            <p>There's no way to reset it. If you forget it, you'd have to clear the app's data and start over, or restore from a backup.</p>
            <label className="lockset__check">
              <input type="checkbox" checked={!!flow.ok} onChange={(e) => setFlow({ ...flow, ok: e.target.checked })} /> I wrote it down
            </label>
            <div className="button-row">
              <button
                type="button"
                className="btn btn--primary"
                disabled={!flow.ok}
                onClick={async () => {
                  save(await makeLock(flow.first!, config?.after ?? 60));
                  setFlow(null);
                }}
              >
                Turn on PIN
              </button>
              <button type="button" className="btn" onClick={() => setFlow(null)}>
                Cancel
              </button>
            </div>
          </Card>
        )}

        {!flow && !config && (
          <Card title="PIN is off" hint="One 4-digit PIN locks the whole app. You can turn it off anytime.">
            <p>Anyone who opens the app can see your stuff.</p>
            <button type="button" className="btn btn--primary" onClick={() => setFlow({ step: 'new' })}>
              Set a PIN
            </button>
          </Card>
        )}

        {!flow && config && (
          <>
            <Card title="PIN is on">
              <p className="field__label">Lock after leaving the app</p>
              <div className="segmented" role="group" aria-label="Lock after leaving the app">
                {AFTER.map((a) => (
                  <button key={a.v} type="button" className={`segmented__opt${config.after === a.v ? ' is-active' : ''}`} aria-pressed={config.after === a.v} onClick={() => save({ ...config, after: a.v })}>
                    {a.label}
                  </button>
                ))}
              </div>
              <label className="lockset__check">
                <input type="checkbox" checked={config.bio} onChange={(e) => save({ ...config, bio: e.target.checked })} /> Face ID or fingerprint
              </label>
              <p className="field__hint">Comes with the phone app. Your PIN always works as a backup.</p>
              <button type="button" className="btn btn--primary" onClick={lockNow}>
                Lock now (try it)
              </button>
              <div className="button-row">
                <button type="button" className="btn" onClick={() => setFlow({ step: 'change' })}>
                  Change PIN
                </button>
                <button type="button" className="btn" onClick={() => setFlow({ step: 'off' })}>
                  Turn off PIN
                </button>
              </div>
            </Card>
            <Card title="Good to know">
              <p className="field__hint">The PIN is saved on this device only, never in backups. After 5 wrong tries, the keypad pauses for 30 seconds, then longer.</p>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
