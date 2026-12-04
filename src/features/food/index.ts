// Public entry point for Food: the Food tab, plus the Food card on Today.
// The Eat better goal registers in ./goal.ts (loaded from src/app/registerGoals.ts).
export { foodFeature } from './manifest';
export { FoodCard } from './FoodCard';
export { logMeal, removeMeal, rateMeal, saveMeal, unsaveMeal, type NewMeal } from './data';
export * from './food';
