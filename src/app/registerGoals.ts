/**
 * Each goal-based feature registers its goal in its own goal.ts.
 * Import them all here. main.tsx loads this file first, so every goal
 * is registered before the goal picker shows.
 *
 * To add a goal: create src/features/<feature>/goal.ts that calls
 * registerGoal(...), then add one import line below.
 */
import '../features/water/goal';
import '../features/move/goal';
import '../features/food/goal';
import '../features/feel-better/goal';
import '../features/mind/goal';
import '../features/sleep/goal';
import '../features/chronic/goal';
