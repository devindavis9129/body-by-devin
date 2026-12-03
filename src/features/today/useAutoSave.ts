import { useCallback, useEffect, useRef, useState } from 'react';
import { data, type DailyLogFields, type ISODate } from '../../data';

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

/**
 * Collects edits and saves them shortly after you stop typing.
 * Also saves right away if the app is closed or hidden, or the screen changes.
 */
export function useAutoSave(date: ISODate, delayMs = 600) {
  const pending = useRef<Partial<DailyLogFields>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState<SaveStatus>('idle');

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;
    pending.current = {};
    setStatus('saving');
    try {
      await data.saveDailyLog(date, patch);
      setStatus(Object.keys(pending.current).length ? 'pending' : 'saved');
    } catch (err) {
      console.error('Auto-save failed', err);
      // Put the edits back so the next save tries again.
      pending.current = { ...patch, ...pending.current };
      setStatus('error');
    }
  }, [date]);

  const queue = useCallback(
    (patch: Partial<DailyLogFields>) => {
      pending.current = { ...pending.current, ...patch };
      setStatus('pending');
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delayMs);
    },
    [flush, delayMs],
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  return { queue, flush, status };
}
