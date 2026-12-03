import 'fake-indexeddb/auto';
import { vi } from 'vitest';
import { IndexedDbStore } from '../data/indexedDbStore';

let n = 0;
/** A fresh, empty on-device database for one test. */
export function freshStore(userId = 'local-user') {
  return new IndexedDbStore(userId, `svc-test-${Date.now()}-${n++}`);
}

const HTTP = Symbol('http');
/** A non-200 reply for mockFetch, e.g. httpError(500). */
export function httpError(status: number, body: unknown = {}) {
  return { [HTTP]: status, body };
}

/** A fake fetch. Give it JSON replies (or httpError / Error) in order; it records every URL asked for. */
export function mockFetch(...replies: (object | Error)[]) {
  const queue = [...replies];
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    void input;
    const next = queue.shift();
    if (!next) throw new Error('mockFetch: no more replies');
    if (next instanceof Error) throw next;
    if (HTTP in next) {
      const r = next as ReturnType<typeof httpError>;
      return new Response(JSON.stringify(r.body), { status: r[HTTP] });
    }
    return new Response(JSON.stringify(next), { status: 200 });
  });
  return Object.assign(fn as unknown as typeof fetch, {
    urls: () => fn.mock.calls.map((c) => String(c[0])),
    count: () => fn.mock.calls.length,
  });
}
