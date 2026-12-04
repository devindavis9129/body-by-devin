import { useEffect, type ReactNode } from 'react';
import './moveTheme.css';

/**
 * Gives every Move tab screen the Berry colors (the rest of the app stays green).
 * The page background sits outside this box, so it's switched with a class on <html>
 * while a Move screen is open.
 */
export function MoveTheme({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add('move-page');
    return () => document.documentElement.classList.remove('move-page');
  }, []);
  return <div className="move-theme">{children}</div>;
}
