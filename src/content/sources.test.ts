import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SOURCES, getSource } from './sources';

const doc = readFileSync(new URL('../../claude/trusted-sources.md', import.meta.url), 'utf8');
/** Table rows from the doc: [source, use, canPull, license]. */
const rows = doc
  .split('\n')
  .filter((l) => l.startsWith('| ') && !l.startsWith('| Source') && !l.startsWith('|---'))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

describe('trusted source registry', () => {
  it('has exactly one entry per source in claude/trusted-sources.md', () => {
    expect(SOURCES).toHaveLength(rows.length);
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  });

  it('copies each license note and use exactly as written in the doc', () => {
    for (const [, use, canPull, license] of rows) {
      const match = SOURCES.find((s) => s.license === license && s.use === use);
      expect(match, `no registry entry with license "${license}"`).toBeDefined();
      expect(match!.canFetchData).toBe(canPull.startsWith('Yes'));
    }
  });

  it('only lets wger, USDA, and Open Food Facts fetch data', () => {
    expect(SOURCES.filter((s) => s.canFetchData).map((s) => s.id).sort()).toEqual([
      'open-food-facts',
      'usda-fdc',
      'wger',
    ]);
  });

  it('has https links and a review date on every source', () => {
    for (const s of SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.lastChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(getSource(s.id)).toBe(s);
    }
  });
});
