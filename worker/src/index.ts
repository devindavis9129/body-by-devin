// Body By Devin push server.
//
// What it knows: a random device code, the phone's push address, and a list of
// upcoming nudges (time, title, short line, which screen to open). No health
// data, no names, no logs. The app sends a fresh list whenever reminders change
// (tapping Done sends a list without that reminder's nudges, which stops the nagging).
//
// Each device gets its own Durable Object with an alarm set for its next nudge.
// One extra object ("vapid") holds the server's own push keys, made on first use.
import { DurableObject } from 'cloudflare:workers';
import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';

export interface Env {
  DEVICES: DurableObjectNamespace<Device>;
  ALLOWED_ORIGINS: string;
  VAPID_SUBJECT: string;
}

export interface Nudge {
  /** Epoch ms. */
  at: number;
  title: string;
  body: string;
  link: string;
  /** Same tag = later nudges replace the earlier one on the phone. */
  tag: string;
}

const MAX_NUDGES = 400;
const DEVICE_RE = /^[A-Za-z0-9_-]{32,64}$/;

/** Keep only well-formed nudges, trimmed, soonest first. */
export function cleanNudges(raw: unknown, now: number): Nudge[] {
  if (!Array.isArray(raw)) return [];
  const out: Nudge[] = [];
  for (const n of raw) {
    if (typeof n !== 'object' || n === null) continue;
    const r = n as Record<string, unknown>;
    const at = typeof r.at === 'number' ? r.at : NaN;
    const title = typeof r.title === 'string' ? r.title.trim().slice(0, 80) : '';
    if (!Number.isFinite(at) || !title || at < now - 60_000 || at > now + 15 * 86_400_000) continue;
    const link = typeof r.link === 'string' && r.link.startsWith('/') ? r.link.slice(0, 200) : '';
    out.push({
      at,
      title,
      body: typeof r.body === 'string' ? r.body.slice(0, 200) : '',
      link,
      tag: typeof r.tag === 'string' ? r.tag.slice(0, 120) : '',
    });
  }
  return out.sort((a, b) => a.at - b.at).slice(0, MAX_NUDGES);
}

function isSubscription(v: unknown): v is PushSubscription {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  const keys = s.keys as Record<string, unknown> | undefined;
  return typeof s.endpoint === 'string' && s.endpoint.startsWith('https://') && typeof keys?.p256dh === 'string' && typeof keys?.auth === 'string';
}

const b64url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export class Device extends DurableObject<Env> {
  // ----- Only used on the "vapid" object -----
  async vapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
    const saved = await this.ctx.storage.get<{ publicKey: string; privateKey: string }>('vapid');
    if (saved) return saved;
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
    const raw = (await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer;
    const keys = { publicKey: b64url(raw), privateKey: jwk.d as string };
    await this.ctx.storage.put('vapid', keys);
    return keys;
  }

  // ----- Device objects -----
  async subscribe(sub: PushSubscription): Promise<void> {
    await this.ctx.storage.put('sub', sub);
    await this.scheduleNext();
  }

  async setPlan(nudges: Nudge[]): Promise<number> {
    await this.ctx.storage.put('nudges', nudges);
    await this.scheduleNext();
    return nudges.length;
  }

  /** Runner cues for the run happening now. An empty list clears them (pause, end). */
  async setRun(nudges: Nudge[]): Promise<number> {
    await this.ctx.storage.put('run', nudges);
    await this.scheduleNext();
    return nudges.length;
  }

  async forget(): Promise<void> {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async test(): Promise<number> {
    return this.send({ at: Date.now(), title: 'Body By Devin', body: 'Buzzes are working. 🎉', link: '/reminders', tag: 'test' });
  }

  private async scheduleNext(): Promise<void> {
    const nudges = (await this.ctx.storage.get<Nudge[]>('nudges')) ?? [];
    const run = (await this.ctx.storage.get<Nudge[]>('run')) ?? [];
    const sub = await this.ctx.storage.get<PushSubscription>('sub');
    const next = Math.min(nudges[0]?.at ?? Infinity, run[0]?.at ?? Infinity);
    if (!sub || next === Infinity) {
      await this.ctx.storage.deleteAlarm();
      return;
    }
    await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 500));
  }

  async alarm(): Promise<void> {
    const now = Date.now();
    const nudges = (await this.ctx.storage.get<Nudge[]>('nudges')) ?? [];
    const due = nudges.filter((n) => n.at <= now + 5_000);
    const rest = nudges.filter((n) => n.at > now + 5_000);
    // Runner cues are timed to the second, so only send ones that are due now (1 s early at most).
    const run = (await this.ctx.storage.get<Nudge[]>('run')) ?? [];
    const runDue = run.filter((n) => n.at <= now + 1_000);
    await this.ctx.storage.put('run', run.filter((n) => n.at > now + 1_000));
    // Only the latest due cue matters; a stale "Walk" after you're already running helps nobody.
    const lastRun = runDue.filter((n) => now - n.at < 60_000).at(-1);
    if (lastRun) due.push(lastRun);
    // If several piled up (phone was off the network), only send the newest of each reminder.
    const newest = new Map<string, Nudge>();
    for (const n of due) newest.set(n.tag || String(n.at), n);
    await this.ctx.storage.put('nudges', rest);
    for (const n of newest.values()) {
      // Very late ones (over 2 hours) are dropped; the app shows them when it's opened.
      if (now - n.at > 2 * 3_600_000) continue;
      const status = await this.send(n);
      if (status === 404 || status === 410) {
        // The phone dropped this push address. Stop until the app subscribes again.
        await this.ctx.storage.delete('sub');
        break;
      }
    }
    await this.scheduleNext();
  }

  private async send(n: Nudge): Promise<number> {
    const sub = await this.ctx.storage.get<PushSubscription>('sub');
    if (!sub) return 0;
    const keys = await this.env.DEVICES.get(this.env.DEVICES.idFromName('vapid')).vapidKeys();
    const vapid: VapidKeys = { subject: this.env.VAPID_SUBJECT, ...keys };
    const payload = await buildPushPayload(
      { data: JSON.stringify({ title: n.title, body: n.body, link: n.link, tag: n.tag }), options: { ttl: n.tag === 'run' ? 60 : 3600, urgency: 'high' } },
      sub,
      vapid,
    );
    const res = await fetch(sub.endpoint, payload);
    return res.status;
  }
}

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const headers = cors(req.headers.get('origin'), env);
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, app: 'body-by-devin-push' });
    if (req.method === 'GET' && url.pathname === '/vapid') {
      const keys = await env.DEVICES.get(env.DEVICES.idFromName('vapid')).vapidKeys();
      return json({ publicKey: keys.publicKey });
    }
    if (req.method !== 'POST') return json({ error: 'Not found' }, 404);
    if (!headers['access-control-allow-origin']) return json({ error: 'Not allowed' }, 403);

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Bad request' }, 400);
    }
    const device = typeof body.device === 'string' ? body.device : '';
    if (!DEVICE_RE.test(device) || device === 'vapid') return json({ error: 'Bad device code' }, 400);
    const stub = env.DEVICES.get(env.DEVICES.idFromName(`device:${device}`));

    switch (url.pathname) {
      case '/subscribe':
        if (!isSubscription(body.subscription)) return json({ error: 'Bad subscription' }, 400);
        await stub.subscribe(body.subscription);
        return json({ ok: true });
      case '/plan':
        return json({ ok: true, count: await stub.setPlan(cleanNudges(body.nudges, Date.now())) });
      case '/test':
        return json({ ok: true, status: await stub.test() });
      case '/run':
        return json({ ok: true, count: await stub.setRun(cleanNudges(body.nudges, Date.now()).slice(0, 80)) });
      case '/forget':
        await stub.forget();
        return json({ ok: true });
      default:
        return json({ error: 'Not found' }, 404);
    }
  },
} satisfies ExportedHandler<Env>;
