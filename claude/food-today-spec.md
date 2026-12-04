# Body By Devin: Food card on Today (v1, Dec 2026)

Replaces the "What I ate" text box when the Eat better goal is on. The old box felt like homework, was too plain, and gave nothing back.

Preview artifact: "Food Box Preview" (slug b168c5b2-f69c-4dcc-9f58-7a414b1507cc).

## Decisions
- Quick taps plus saved meals. No counting: no calories, no macros, no grams.
- Each meal is its own entry, so you can log through the day.
- Which meal: Breakfast / Lunch / Dinner / Snack, auto-picked by time of day (4-11 breakfast, 11-3 lunch, 4-9 dinner, otherwise snack).
- What'd you have: saved meal chips, plus "+ New" to type one. "Save it for next time" is on by default and adds a chip. With no saved meals yet, the typing box starts open.
- Protein in it: Yes / Some / Nah (required). Some counts as protein.
- How'd it sit: Good / Meh / Bloated / Ask me later (default). Bloat often shows up an hour or two later, so later is the default.
- After logging, a short line comes back ("Got it. Easy win. Protein in 2 of 2 today."), with Undo. Nah gets a no-stress line, never a scold.
- Today so far lists the day's meals. Tap a meal's tag to set how it sat (steps through: How'd it sit?, Sat good, Sat meh, Bloated). X removes a meal.
- An hour after logging, any meal still on "Ask me later" gets a peach prompt at the top of the card: "Quick one: how'd <meal> sit?" with Good / Meh / Bloated. Oldest first, one at a time. "Not now" hides it until the app reopens. Past days ask right away.
- Edit (next to "What'd you have?") switches the saved chips to remove mode: tap one to take it off the list. Done goes back. Past meals keep their names.
- Link at the bottom: "Want ideas? Open the Food tab."
- Goal off: the old "What I ate" text box shows instead. Old days with text show "Logged before the update: ..." on the card.

## Talking to the Food tab, check-ins, and Tracker
- Saved meals live in foodPrefs.savedMeals. The Food tab should let you rename, delete, and add to these.
- Food tab can log a meal with logMeal() (same as the card).
- The card asks on its own (mealToAsk, 1 hour wait). Check-ins can also ask: mealsToRate(meals, date) lists meals still on "Ask me later". Answer with rateMeal(id, sat).
- Tracker: read mealEntries for bloat patterns (e.g. "Bison burger sat good 4 of 4 times") and protein over time.

## Data
- MealEntry: id, userId, date, slot (breakfast/lunch/dinner/snack), name, protein (yes/some/nah), sat (good/meh/bloated, or null = ask later), createdAt, updatedAt.
- FoodPrefsRecord (one per user, id foodPrefs:<userId>): savedMeals[].
- IndexedDB version 10, schema version 8. Both are in backups; older backups leave food data on the device alone.

## Goal
- eat-better registered in src/features/food/goal.ts: 🍽️ "Eat better" / "Log meals in a few taps: protein and how it sat." Order 30. No settings, so no Adjust link.

## Built (Dec 3, 2026)
- src/features/food/: food.ts (rules), data.ts (logMeal, removeMeal, rateMeal, saveMeal, unsaveMeal), FoodCard.tsx/.css, goal.ts, manifest.tsx, index.ts, food.test.ts.
- Data layer: mealEntries + foodPrefs tables, useMealEntries(), useFoodPrefs().
- DailyLogEditor shows FoodCard in place of the old box when Eat better is on.

## Next
- Food tab chat: build the tab (recipes, ideas). Saved meals can already be removed from the card; renaming could go in the tab.
- Check-ins chat (optional): noon nudge and 5 pm wrap-up can also ask about mealsToRate().
- Trends chat: bloat by meal, protein streaks.
