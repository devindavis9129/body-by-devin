// Public entry point for the Water tracker.
// The goal registers in ./goal.ts (loaded from src/app/registerGoals.ts).
export { WaterCard } from './WaterCard';
export { waterStore, ensureWaterSettings } from './data';
export * from './water';
