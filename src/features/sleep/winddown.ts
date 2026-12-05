// Sleep goal: the optional wind-down reminder. Lives on the Reminders tab like any other daily reminder.
import { data, type UserSettings } from '../../data';
import { ALL_DAYS } from '../reminders/engine';
import { windDownTime } from './sleep';

export const windDownId = (userId: string) => `${userId}:sleep:winddown`;

/** Add, move or remove the wind-down reminder to match the Sleep settings. */
export async function syncWindDown(s: Pick<UserSettings, 'sleepWakeBy' | 'sleepTargetHours' | 'sleepWindDownMin'>): Promise<void> {
  const id = windDownId(data.getUserId());
  const time = windDownTime(s.sleepWakeBy, s.sleepTargetHours, s.sleepWindDownMin);
  if (!time) {
    await data.deleteReminder(id);
    return;
  }
  await data.saveReminder({
    id,
    kind: 'custom',
    title: 'Start winding down',
    body: 'Screens off soon, lights low. Long-exhale breathing helps.',
    link: '/mind/s/lx',
    schedule: { type: 'daily', time, days: ALL_DAYS },
    enabled: true,
    bugMe: false,
    source: 'sleep:winddown',
  });
}
