// Phone buzzes: talks to the tiny push server in /worker.
// The server only ever gets reminder names, short lines, and times. Nothing logged in the app leaves the phone.
import type { Reminder, ReminderLogEntry } from '../../data';
import { plannedNudges, type NagSettings } from './engine';

/** The push server's address. Set once the Cloudflare account exists (see worker/README.md). */
export const PUSH_URL = (import.meta.env.VITE_PUSH_URL as string | undefined) || 'https://bbd-push.devindavis9129.workers.dev';

/** How far ahead the server gets nudges. Opening the app tops it back up. */
const PLAN_DAYS = 10;

const DEVICE_KEY = 'bbd-push-device';
const ON_KEY = 'bbd-push-on';

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** A random code for this phone. Kept on the phone only, not in backups. */
function deviceCode(): string {
  const s = store();
  let code = s?.getItem(DEVICE_KEY) ?? '';
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(code)) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    code = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    s?.setItem(DEVICE_KEY, code);
  }
  return code;
}

export type PushStatus =
  | 'not-set-up' // no server address yet
  | 'unsupported' // this browser can't do web push
  | 'needs-home-screen' // iPhone: only works from the home-screen app
  | 'blocked' // notifications turned off in phone settings
  | 'off'
  | 'on';

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function pushStatus(): PushStatus {
  if (!PUSH_URL) return 'not-set-up';
  if (isIOS() && !isStandalone()) return 'needs-home-screen';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return store()?.getItem(ON_KEY) === '1' && Notification.permission === 'granted' ? 'on' : 'off';
}

async function post(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch(`${PUSH_URL}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ device: deviceCode(), ...body }),
  });
  if (!res.ok) throw new Error(`The buzz server said no (${res.status}).`);
  return res.json();
}

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Ask permission (must come from a tap), subscribe, and send the plan. */
export async function turnOnPush(): Promise<PushStatus> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return pushStatus();
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = (await (await fetch(`${PUSH_URL}/vapid`)).json()) as { publicKey: string };
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  await post('/subscribe', { subscription: sub.toJSON() });
  store()?.setItem(ON_KEY, '1');
  lastSent = '';
  return pushStatus();
}

export async function turnOffPush(): Promise<PushStatus> {
  store()?.removeItem(ON_KEY);
  try {
    const reg = await navigator.serviceWorker.ready;
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    await post('/forget', {});
  } catch {
    // Already gone, or offline. The server drops dead addresses on its own.
  }
  lastSent = '';
  return pushStatus();
}

export const sendTestBuzz = () => post('/test', {});

let lastSent = '';
let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Send the next 10 days of nudges to the server. Called whenever reminders,
 * their log, or Bug me settings change. Waits a moment so quick taps send once,
 * and skips sending when nothing changed.
 */
export function syncPushPlan(reminders: Reminder[], log: ReminderLogEntry[], nag: NagSettings): void {
  if (pushStatus() !== 'on') return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const nudges = plannedNudges(reminders, log, nag, new Date(), PLAN_DAYS * 24).map((n) => ({
      at: n.at.getTime(),
      title: n.title,
      body: n.body,
      link: n.link || '/reminders',
      tag: `${n.reminderId}|${n.occurrence}`,
    }));
    const body = JSON.stringify(nudges);
    // Re-send at least every 6 hours so the 10-day window keeps rolling.
    const key = `${body}|${Math.floor(Date.now() / (6 * 3_600_000))}`;
    if (key === lastSent) return;
    post('/plan', { nudges })
      .then(() => {
        lastSent = key;
      })
      .catch(() => {
        // Offline. The next change or app open tries again.
      });
  }, 800);
}

/** One Runner switch for the buzz server: "Run" at a time, with a short line like "1:30". */
export interface RunCue {
  at: number;
  title: string;
  body: string;
}

/**
 * Send the rest of this run's switches so they buzz even with the phone locked.
 * An empty list clears them (pause, end, leaving the screen). Quietly does
 * nothing when buzzes are off. The newest call always wins.
 */
export function sendRunCues(cues: RunCue[]): void {
  if (pushStatus() !== 'on') return;
  const nudges = cues.map((c) => ({ ...c, link: '/move/run', tag: 'run' }));
  post('/run', { nudges }).catch(() => {
    // No signal. The in-app beeps still work while the screen is on.
  });
}
