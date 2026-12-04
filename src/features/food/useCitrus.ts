// Turns the whole page Citrus while a Food tab screen is showing, then puts the app's colors back.
import { useEffect } from 'react';
import './citrus.css';

export function useCitrus() {
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute('content') ?? null;
    root.classList.add('citrus');
    meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#121826');
    return () => {
      root.classList.remove('citrus');
      if (before) meta?.setAttribute('content', before);
    };
  }, []);
}
