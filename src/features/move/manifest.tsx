import type { FeatureManifest } from '../../app/featureTypes';
import { MoveIcon } from '../../ui/icons';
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
    { path: '/move', element: <MoveHome /> },
    { path: '/move/build', element: <BuildScreen /> },
    { path: '/move/w/:id', element: <SavedWorkoutScreen /> },
    { path: '/move/run', element: <RunnerScreen /> },
    { path: '/move/run/go', element: <RunTimerScreen /> },
    { path: '/move/:routineId', element: <RoutineScreen /> },
  ],
};
