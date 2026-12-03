// Lets other parts of the app open the Body Map check-in for an area,
// for example after "my back hurts" is added from a text box on Today.
import type { ZoneId } from './types';

type Listener = (zone: ZoneId) => void;
const listeners = new Set<Listener>();

/** Open the check-in sheet for this area on the Body Map (if one is showing). */
export function openCheckIn(zone: ZoneId): void {
  listeners.forEach((l) => l(zone));
}

/** For the Body Map. Returns a function that stops listening. */
export function onOpenCheckIn(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
