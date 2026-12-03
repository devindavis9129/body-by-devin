// House style: no em dashes anywhere in app text or code.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

it('has no em dashes in src or index.html', () => {
  const root = new URL('..', import.meta.url).pathname;
  const offenders = [...files(join(root, 'src')), join(root, 'index.html')].filter((f) =>
    readFileSync(f, 'utf8').includes(String.fromCharCode(0x2014)),
  );
  expect(offenders).toEqual([]);
});
