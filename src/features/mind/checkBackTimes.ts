// Times for the check-back picker (CheckBack.tsx).
export interface CheckBackOption {
  label: string;
  /** When the reminder should go off, worked out at tap time. */
  at: () => Date;
}

export const inMinutes = (m: number) => () => new Date(Date.now() + m * 60_000);
/** `days` from today at 9:00 AM. */
export const inDaysAt9 = (days: number) => () => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  return d;
};
