import { data, type ImportCounts } from '../../data';
import { todayISO } from '../../lib/dates';

/** Save all data as a JSON file. Uses the share sheet on phones that support it. */
export async function exportBackup(): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const backup = await data.exportAll();
  const json = JSON.stringify(backup, null, 2);
  const filename = `body-by-devin-backup-${todayISO()}.json`;
  const file = new File([json], filename, { type: 'application/json' });

  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Body By Devin backup' });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // Otherwise fall through to a normal download.
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}

/** Read a backup file and replace all data with it. */
export async function importBackup(file: File): Promise<ImportCounts> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("That file couldn't be read. Make sure it's a .json backup from this app.");
  }
  return data.importAll(parsed);
}
