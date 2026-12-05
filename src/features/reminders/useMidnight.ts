// Turns the whole page Midnight and gold while the Reminders tab is showing, then puts the app's colors back.
import { useEffect } from 'react';
import './midnight.css';

export function useMidnight() {
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute('content') ?? null;
    root.classList.add('midnight');
    meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#0b0d26');
    return () => {
      root.classList.remove('midnight');
      if (before) meta?.setAttribute('content', before);
    };
  }, []);
}
