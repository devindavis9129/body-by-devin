// Public entry point for Move: the Move tab, plus the Movement card on Today.
// The Move more goal registers in ./goal.ts (loaded from src/app/registerGoals.ts).
export { moveFeature } from './manifest';
export { MovementCard } from './MovementCard';
export { logMovement, removeMovement, addCustomCardio, type NewMovement } from './data';
export { BODY_PART_GROUPS, BODY_PART_LABELS, BODY_PART_ZONE } from './bodyParts';
export * from './movement';
export { MOVES, ROUTINES, getMove, getRoutine } from './library';
export { suggest } from './suggest';
