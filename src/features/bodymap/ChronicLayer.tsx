// Chronic pain markers on the body map and their legend line (Dec 8, 2026).
import { useDailyLogs, useSettings } from '../../data';
import { todayISO } from '../../lib/dates';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { markerSpots, onlyOn } from './chronicMarkers';
import type { View } from './types';

function useChronicToday() {
  const settings = useSettings();
  const logs = useDailyLogs();
  const goals = useGoals();
  if (!settings || goals === undefined || !isGoalOn(goals, PLANNED_GOAL_IDS.chronicPain)) return [];
  const today = todayISO();
  const log = logs?.find((l) => l.date === today);
  return (settings.chronicSpots ?? []).map((s) => {
    const e = log?.chronic?.[s.id];
    return { ...s, pain: e?.pain ?? null, flare: !!e?.flare };
  });
}

/** SVG markers. pointer-events off so taps still reach the area underneath. */
export function ChronicMarkers({ view }: { view: View }) {
  const spots = useChronicToday();
  return (
    <g className="bm-cp" aria-hidden="true">
      {spots.flatMap((s) =>
        markerSpots(s.id, view).map((m) => {
          const high = s.flare || (s.pain ?? 0) >= 7;
          return (
            <g key={m.id} className={high ? 'bm-cp__m is-high' : 'bm-cp__m'}>
              <circle cx={m.x} cy={m.y} r="7" />
              <text x={m.x} y={m.y + 3} textAnchor="middle">{s.pain ?? '?'}</text>
            </g>
          );
        }),
      )}
    </g>
  );
}

/** "Pain spots today: Lower back 6, Right hip ?" under the map. */
export function ChronicLegend({ view }: { view: View }) {
  const spots = useChronicToday();
  if (!spots.length) return null;
  const hidden = spots.filter((s) => {
    const v = onlyOn(s.id);
    return v && v !== view;
  });
  return (
    <p className="bm-cp-legend">
      <span className="bm-cp-legend__dot" aria-hidden="true">#</span>
      Pain spots today: {spots.map((s) => `${s.label} ${s.pain ?? 'not rated'}${s.flare ? ' (flare-up)' : ''}`).join(', ')}
      {hidden.length > 0 && <small> Flip to {view === 'front' ? 'Back' : 'Front'} to see {hidden.map((s) => s.label.toLowerCase()).join(' and ')}.</small>}
    </p>
  );
}
