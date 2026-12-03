// Public entry point for the Water tracker.
// The goal registers in ./goal.ts (loaded from src/app/registerGoals.ts).
export { waterFeature } from './manifest';
export { WaterCard } from './WaterCard';
export { WaterRow } from './WaterRow';
export { waterStore, ensureWaterSettings, addOneCup, addWaterMl } from './data';
export * from './water';
