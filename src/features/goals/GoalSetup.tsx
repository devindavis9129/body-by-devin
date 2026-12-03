// Your goals: the first-launch step and Settings > Your goals.
import { useNavigate } from 'react-router-dom';
import { data } from '../../data';
import { GoalPicker } from './GoalPicker';
import { saveGoalPicks } from './saveGoals';
import { goalStore, useGoals } from './data';
import './GoalSetup.css';

/** Shown before the app opens until goals are picked. */
export function GoalSetup({ progress }: { progress?: { step: number; of: number } }) {
  const userId = data.getUserId();
  return (
    <div className="goals-screen">
      <GoalPicker
        userId={userId}
        initial={[]}
        mode="setup"
        progress={progress}
        onDone={(picks) => void saveGoalPicks(goalStore, userId, picks, [])}
      />
    </div>
  );
}

/** Settings > Your goals. Covers the whole screen, bottom nav included. */
export function YourGoalsScreen() {
  const userId = data.getUserId();
  const prefs = useGoals();
  const navigate = useNavigate();
  const close = () => navigate('/settings', { replace: true });

  if (prefs === undefined) return <div className="goals-screen" />;
  const previous = prefs?.goals ?? [];

  return (
    <div className="goals-screen" role="dialog" aria-modal="true" aria-label="Your goals">
      <button type="button" className="goals-cancel" onClick={close}>
        Cancel
      </button>
      <GoalPicker
        userId={userId}
        initial={previous}
        mode="settings"
        onDone={async (picks) => {
          await saveGoalPicks(goalStore, userId, picks, previous);
          close();
        }}
      />
    </div>
  );
}
