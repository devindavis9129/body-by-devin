import { useEffect, type ReactNode } from 'react';
import './mindTheme.css';
import './mind.css';

/**
 * Gives every Mind screen the lavender and sky colors (the rest of the app stays green).
 * The page background sits outside this box, so it's switched with a class on <html>
 * while a Mind screen is open.
 */
export function MindTheme({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add('mind-page');
    return () => document.documentElement.classList.remove('mind-page');
  }, []);
  return <div className="mind-theme">{children}</div>;
}
