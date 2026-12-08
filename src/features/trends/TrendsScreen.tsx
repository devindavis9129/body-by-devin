// Trends tab. Range toggle (7 / 30 / 90 days), a short summary on top, then
// collapsible sections you can jump to with the chips: Feel, Sleep, Food, Move, Mind.
import { useEffect, type ReactNode } from 'react';
import { useDailyLogs, useMealEntries } from '../../data';
import { PageHeader } from '../../ui/PageHeader';
import { ChevronRightIcon } from '../../ui/icons';
import { isGoalOn, PLANNED_GOAL_IDS, useGoals } from '../goals';
import { FeelTrends } from './FeelTrends';
import { FoodTrends } from './FoodTrends';
import { InsightTrends } from './InsightTrends';
import { MindTrends } from './MindTrends';
import { SleepTrends } from './SleepTrends';
import { PainTrends } from './PainTrends';
import { SectionBoundary } from './SectionBoundary';
import { MoveTrends } from './MoveTrends';
import { TrendsSummary } from './TrendsSummary';
import { RANGES } from './feelPatterns';
import { useOpenSections, useTrendsRange, type SectionId } from './prefs';
import './trends.css';
import './trendsTheme.css';

const SECTIONS: { id: SectionId; label: string; title: string }[] = [
  { id: 'why', label: 'Why', title: 'Worth noticing' },
  { id: 'feel', label: 'Feel', title: 'How you felt' },
  { id: 'pain', label: 'Pain', title: 'Chronic pain' },
  { id: 'sleep', label: 'Sleep', title: 'Sleep' },
  { id: 'food', label: 'Food', title: 'Food' },
  { id: 'move', label: 'Move', title: 'Movement' },
  { id: 'mind', label: 'Mind', title: 'Mind' },
];

function Hint({ children }: { children: ReactNode }) {
  return (
    <section className="card">
      <p className="card__hint trends-empty">{children}</p>
    </section>
  );
}

export function TrendsScreen() {
  const goals = useGoals();
  const meals = useMealEntries();
  const logs = useDailyLogs();
  const [range, setRange] = useTrendsRange();
  const [open, setOpen] = useOpenSections();

  const foodOn = isGoalOn(goals ?? null, PLANNED_GOAL_IDS.eatBetter) || (meals?.length ?? 0) > 0;
  const feelOn =
    isGoalOn(goals ?? null, PLANNED_GOAL_IDS.feelBetter) ||
    (logs ?? []).some((l) => Object.keys(l.feel ?? {}).length > 0 || l.mood || l.bloat || l.stiffness);

  // Coral and aqua page background while Trends is open (the page sits outside .trends-theme).
  useEffect(() => {
    document.documentElement.classList.add('trends-page');
    return () => document.documentElement.classList.remove('trends-page');
  }, []);

  const jump = (id: SectionId) => {
    setOpen(id, true);
    requestAnimationFrame(() =>
      document.getElementById(`trends-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const body: Record<SectionId, ReactNode> = {
    why: <InsightTrends />,
    feel: feelOn ? (
      <FeelTrends range={range} />
    ) : (
      <Hint>Turn on Feel better in Settings, Your goals, then check in on Today. Your days show up here.</Hint>
    ),
    food: foodOn ? (
      <FoodTrends />
    ) : (
      <Hint>Turn on Eat better in Settings, Your goals, then log meals on Today. Patterns show up here.</Hint>
    ),
    pain: <PainTrends range={range} />,
    sleep:
      isGoalOn(goals ?? null, PLANNED_GOAL_IDS.sleep) || (logs ?? []).some((l) => l.bedtime || l.wakeTime) ? (
        <SleepTrends range={range} />
      ) : (
        <Hint>Turn on Sleep better in Settings, Your goals, then log bedtime and wake time on Today.</Hint>
      ),
    move: <MoveTrends range={range} />,
    mind: <MindTrends range={range} />,
  };

  return (
    <div className="trends-theme">
      <PageHeader title="Trends" subtitle="What your logs are showing" />
      <div className="stack">
        <div className="segmented" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={range === r}
              className={`segmented__opt${range === r ? ' is-active' : ''}`}
              onClick={() => setRange(r)}
            >
              {r} days
            </button>
          ))}
        </div>

        <nav className="trends-jump" aria-label="Jump to section" data-tutorial="trends-chips">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" className="trends-jump__chip" onClick={() => jump(s.id)}>
              {s.label}
            </button>
          ))}
        </nav>

        <SectionBoundary name="the summary">
          <TrendsSummary range={range} />
        </SectionBoundary>

        {SECTIONS.map((s) => (
          <div key={s.id} id={`trends-${s.id}`} className="trends-group">
            <button
              type="button"
              className={`trends-group__head${open[s.id] ? ' is-open' : ''}`}
              data-tutorial={`trends-${s.id}`}
              aria-expanded={open[s.id]}
              onClick={() => setOpen(s.id, !open[s.id])}
            >
              <span className="trends-section">{s.title}</span>
              <ChevronRightIcon size={22} />
            </button>
            {open[s.id] && (
              <div className="stack">
                <SectionBoundary name={s.title}>{body[s.id]}</SectionBoundary>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
