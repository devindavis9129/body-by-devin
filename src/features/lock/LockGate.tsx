// Covers the app with the PIN screen when a PIN is on: when the app opens, and when you
// come back after being away for the chosen time. While the app is in the background the
// screen is blurred, so the app switcher preview doesn't show private stuff (where the
// phone allows it).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { afterWrong, checkPin, getLock, getTries, onLockChange, onLockNow, saveTries, shouldRelock, type LockConfig } from './lock';
import './lock.css';

export function LockGate({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<LockConfig | null>(() => getLock());
  const [locked, setLocked] = useState(() => getLock() !== null);
  const [hidden, setHidden] = useState(false);
  const hiddenAt = useRef(0);

  useEffect(() => {
    const offChange = onLockChange(() => {
      const c = getLock();
      setConfig(c);
      if (!c) setLocked(false);
    });
    const offNow = onLockNow(() => getLock() && setLocked(true));
    const onVis = () => {
      const c = getLock();
      if (document.hidden) {
        hiddenAt.current = Date.now();
        setHidden(!!c);
      } else {
        setHidden(false);
        if (c && hiddenAt.current && shouldRelock(hiddenAt.current, Date.now(), c.after)) setLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      offChange();
      offNow();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const show = locked && config;
  return (
    <>
      <div className={hidden ? 'lock-blur' : undefined} aria-hidden={show ? true : undefined} inert={show ? true : undefined}>
        {children}
      </div>
      {show && <LockScreen config={config} onUnlock={() => setLocked(false)} />}
    </>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

function LockScreen({ config, onUnlock }: { config: LockConfig; onUnlock: () => void }) {
  const [buf, setBuf] = useState('');
  const [tries, setTries] = useState(getTries);
  const [now, setNow] = useState(() => Date.now());
  const [shake, setShake] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [note, setNote] = useState('');
  const busy = useRef(false);
  const wait = Math.max(0, Math.ceil((tries.until - now) / 1000));

  useEffect(() => {
    if (!wait) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [wait]);

  const press = async (k: string) => {
    if (wait || busy.current) return;
    if (k === 'del') return setBuf(buf.slice(0, -1));
    const next = (buf + k).slice(0, 4);
    setBuf(next);
    if (next.length < 4) return;
    busy.current = true;
    const ok = await checkPin(next, config);
    busy.current = false;
    setBuf('');
    if (ok) {
      saveTries(null);
      onUnlock();
      return;
    }
    const t = afterWrong(tries, Date.now());
    saveTries(t);
    setTries(t);
    setNow(Date.now());
    setShake(true);
    window.setTimeout(() => setShake(false), 400);
    try {
      navigator.vibrate?.([60, 40, 60]);
    } catch {
      // No vibration here.
    }
  };

  return (
    <div className="lock" role="dialog" aria-modal="true" aria-label="App locked">
      <p className="lock__app">Body By Devin</p>
      <h2 className="lock__title">Enter your PIN</h2>
      <div className={`lock__dots${shake ? ' is-shaking' : ''}`} aria-label={`${buf.length} of 4 entered`}>
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className={i < buf.length ? 'is-on' : ''} />
        ))}
      </div>
      <div className="lock__pad">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button key={i} type="button" disabled={!!wait} aria-label={k === 'del' ? 'Delete' : k} onClick={() => void press(k)}>
              {k === 'del' ? '⌫' : k}
            </button>
          ),
        )}
      </div>
      <p className="lock__msg" role="status">
        {wait ? `Too many tries. Try again in ${wait} seconds.` : tries.bad > 0 ? 'Not quite. Try again.' : note}
      </p>
      {config.bio && (
        <button type="button" className="link-btn" onClick={() => setNote('Face ID comes with the phone app. Use your PIN here.')}>
          Use Face ID
        </button>
      )}
      <button type="button" className="link-btn" onClick={() => setForgot(!forgot)}>
        Forgot PIN?
      </button>
      {forgot && (
        <p className="lock__forgot">
          There's no reset, so nobody else can get in either. You can clear this app's data in your browser settings and start over, then restore from a
          backup file if you made one.
        </p>
      )}
    </div>
  );
}
