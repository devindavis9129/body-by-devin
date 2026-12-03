import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../ui/PageHeader';
import { HistoryIcon, SettingsIcon } from '../../ui/icons';
import { formatLongDate, todayISO } from '../../lib/dates';
import { data, useSettings } from '../../data';
import { BodyMap } from '../bodymap';
import { QuoteCard, quoteStore, useDailyQuotePrefs } from '../daily-quote';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { WaterCard, waterStore } from '../water';
import { DailyLogEditor, SaveIndicator } from './DailyLogEditor';
import type { SaveStatus } from './useAutoSave';

const NUDGES = [
  'Small steps count.',
  'Just check in. No need to be perfect.',
  'Progress, not perfection.',
  'Be kind to yourself today.',
  'A little better than yesterday is plenty.',
  'Showing up is the hard part. You did it.',
  'One good choice at a time.',
];

/** Today's date, kept fresh if the app stays open past midnight. */
function useToday() {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    const check = () => setToday(todayISO());
    const id = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

export function TodayScreen() {
  const today = useToday();
  const [status, setStatus] = useState<SaveStatus>('idle');
  const settings = useSettings();
  const quotePrefs = useDailyQuotePrefs();
  const goals = useGoals() ?? null;
  const nudge = NUDGES[Number(today.replaceAll('-', '')) % NUDGES.length];

  return (
    <>
      <PageHeader
        title="Today"
        subtitle={formatLongDate(today)}
        actions={
          <>
            <Link to="/history" className="icon-btn" aria-label="History">
              <HistoryIcon />
            </Link>
            <Link to="/settings" className="icon-btn" aria-label="Settings">
              <SettingsIcon />
            </Link>
          </>
        }
      />
      {/* `sample` shows fake training colors until the workout check-in feature exists. */}
      <div className="today-bodymap">
        <BodyMap
          userId={data.getUserId()}
          sample
          build={settings?.bodyMapBuild}
          onBuildChange={(bodyMapBuild) => data.updateSettings({ bodyMapBuild })}
        />
      </div>
      {quotePrefs && (
        <div className="today-quote">
          <QuoteCard prefs={quotePrefs} today={today} store={quoteStore} />
        </div>
      )}
      {/* Goal-based cards: each shows only when its goal is picked. */}
      {isGoalOn(goals, PLANNED_GOAL_IDS.water) && (
        <WaterCard key={today} userId={data.getUserId()} store={waterStore} />
      )}
      <div className="today-intro">
        <p className="nudge">{nudge}</p>
        <SaveIndicator status={status} />
      </div>
      {/* key resets the form when the date rolls over */}
      <DailyLogEditor key={today} date={today} onStatusChange={setStatus} />
    </>
  );
}
