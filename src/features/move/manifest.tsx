import type { FeatureManifest } from '../../app/featureTypes';
import { MoveIcon } from '../../ui/icons';
import { MoveHome } from './MoveHome';
import { RoutineScreen } from './RoutineScreen';

// The Move tab. The Movement card on Today lives in this folder too (MovementCard.tsx).
export const moveFeature: FeatureManifest = {
  id: 'move',
  title: 'Move',
  nav: { label: 'Move', icon: MoveIcon, path: '/move', order: 30 },
  routes: [
    { path: '/move', element: <MoveHome /> },
    { path: '/move/:routineId', element: <RoutineScreen /> },
  ],
};
