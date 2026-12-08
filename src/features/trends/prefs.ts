// Trends view settings kept on this phone: the time range and which sections are open.
// Light conveniences only, so storage being off just means the defaults.
import { useState } from 'react';
import { RANGES, type RangeDays } from './feelPatterns';

const RANGE_KEY = 'bbd:trends-range';
const OPEN_KEY = 'bbd:trends-open';

export type SectionId = 'why' | 'feel' | 'pain' | 'sleep' | 'food' | 'move' | 'mind';
const DEFAULT_OPEN: Record<SectionId, boolean> = { why: true, feel: true, pain: true, sleep: true, food: true, move: true, mind: true };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage off: resets next visit */
  }
}

export function useTrendsRange(): [RangeDays, (r: RangeDays) => void] {
  const [range, setRange] = useState<RangeDays>(() => {
    const saved = read<number>(RANGE_KEY, 7);
    return (RANGES as number[]).includes(saved) ? (saved as RangeDays) : 7;
  });
  return [range, (r) => { setRange(r); write(RANGE_KEY, r); }];
}

export function useOpenSections(): [Record<SectionId, boolean>, (id: SectionId, open: boolean) => void] {
  const [open, setOpen] = useState(() => ({ ...DEFAULT_OPEN, ...read<Partial<Record<SectionId, boolean>>>(OPEN_KEY, {}) }));
  return [
    open,
    (id, value) =>
      setOpen((prev) => {
        const next = { ...prev, [id]: value };
        write(OPEN_KEY, next);
        return next;
      }),
  ];
}
