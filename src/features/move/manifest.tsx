import type { FeatureManifest } from '../../app/featureTypes';
import { MoveIcon } from '../../ui/icons';
import { MoveTheme } from './MoveTheme';
import { BuildScreen } from './BuildScreen';
import { MoveHome } from './MoveHome';
import { RoutineScreen } from './RoutineScreen';
import { RunnerScreen } from './RunnerScreen';
import { RunTimerScreen } from './RunTimerScreen';
import { SavedWorkoutScreen } from './SavedWorkoutScreen';

// The Move tab. The Movement card on Today lives in this folder too (MovementCard.tsx).
export const moveFeature: FeatureManifest = {
  id: 'move',
  title: 'Move',
  nav: { label: 'Move', icon: MoveIcon, path: '/move', order: 30 },
  routes: [
    { path: '/move', element: <MoveTheme><MoveHome /></MoveTheme> },
    { path: '/move/build', element: <MoveTheme><BuildScreen /></MoveTheme> },
    { path: '/move/w/:id', element: <MoveTheme><SavedWorkoutScreen /></MoveTheme> },
    { path: '/move/run', element: <MoveTheme><RunnerScreen /></MoveTheme> },
    { path: '/move/run/go', element: <MoveTheme><RunTimerScreen /></MoveTheme> },
    { path: '/move/:routineId', element: <MoveTheme><RoutineScreen /></MoveTheme> },
  ],
};
