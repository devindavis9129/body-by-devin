// Trends: the short version at the top. Up to 3 straight-talk lines,
// roughest first, pulled from How I feel and Food.
import { useMemo } from 'react';
import { useDailyLogs, useMealEntries, useMindSessions, useMovementEntries, useSettings, useWorkouts } from '../../data';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { todayISO } from '../../lib/dates';
import { feelItemsOrDefault } from '../feel-better/feel';
import { feelDays, feelHeadlines, gutTagDays, MIN_DAYS, type RangeDays } from './feelPatterns';
import { tagPatterns } from './foodPatterns';
import { useInsights } from './useInsights';
import { mindHeadline, skillHelp } from './mindPatterns';
import { moveHeadlines, staleZones, weekMinutes } from './movePatterns';

export function TrendsSummary({ range }: { range: RangeDays }) {
  const logs = useDailyLogs();
  const meals = useMealEntries();
  const settings = useSettings();
  const entries = useMovementEntries();
  const workouts = useWorkouts();
  const goals = useGoals();
  const insights = useInsights();
  const mind = useMindSessions();
  const today = todayISO();

  const lines = useMemo(() => {
    if (!logs || !meals || !settings || !entries || !workouts || goals === undefined || !insights || !mind) return null;
    const rows = feelDays(logs, today, range, feelItemsOrDefault(settings.feelItems));
    const feel = feelHeadlines(rows);
    const roughFeel = feel.filter((l) => l.kind === 'off');
    const goodFeel = feel.filter((l) => l.kind === 'good');

    // Bloated is the tag that matters most for this app, so call it out when it's frequent.
    const gutLogged = rows.find((r) => r.id === 'gut')?.logged ?? 0;
    const bloated = gutTagDays(logs, today, range).find((t) => t.tag === 'bloated');
    const bloatLine =
      bloated && gutLogged >= MIN_DAYS && bloated.days / gutLogged >= 0.4
        ? [{ text: `Bloated ${bloated.days} of ${gutLogged} days you logged your gut.`, kind: 'off' as const }]
        : [];

    // Food patterns keep their own 30-day look-back (they need more meals to mean anything).
    const food = tagPatterns(meals, today).find((p) => p.kind === 'off');
    const foodLine = food ? [{ text: `${food.text}.`, kind: 'off' as const }] : [];

    // Movement: stale areas, and minutes against 150 this week (only when moving is a goal or logged).
    const moveOn = isGoalOn(goals ?? null, PLANNED_GOAL_IDS.moveMore) || entries.length > 0 || workouts.length > 0;
    const move = moveOn ? moveHeadlines(staleZones(workouts, entries, today), weekMinutes(entries, today)) : [];
    const moveOff = move.filter((l) => l.kind === 'off');
    const moveGood = move.filter((l) => l.kind === 'good');

    // The strongest Worth noticing pattern leads: it's the "why".
    const why = insights[0] ? { text: insights[0].text, kind: insights[0].kind } : undefined;

    // Then roughest first, giving each area a turn before any one gets a second line.
    const mindLine = mindHeadline(skillHelp(mind, today).helping) ?? undefined;
    const ordered = [why, roughFeel[0], bloatLine[0], foodLine[0], moveOff[0], roughFeel[1], moveOff[1], mindLine, ...moveGood, ...goodFeel];
    return ordered.filter((l): l is { text: string; kind: 'off' | 'good' } => !!l).slice(0, 3);
  }, [logs, meals, settings, entries, workouts, goals, insights, mind, today, range]);

  if (!lines) return <section className="card trends-loading" aria-hidden="true" />;

  const title = range === 7 ? 'This week' : `Last ${range} days`;

  return (
    <section className="card trends-summary">
      <h2 className="card__title">{title}</h2>
      {lines.length === 0 ? (
        <p className="card__hint trends-empty">
          Nothing stands out yet. Keep checking in on Today and this fills in once there's a few days to go on.
        </p>
      ) : (
        <ul className="trends-summary__list">
          {lines.map((l) => (
            <li key={l.text} className={`trends-summary__line trends-summary__line--${l.kind}`}>
              {l.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
