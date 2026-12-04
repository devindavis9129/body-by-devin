# Body By Devin: Food card on Today (v2, Dec 4 2026)

Replaces the "What I ate" text box when the Eat better goal is on. v1 (Dec 3) tracked protein yes/some/nah and one "how it sat" answer. v2 tracks WHAT was in each meal, so patterns can show why a day felt crappy.

Preview artifact (v1 look): "Food Box Preview" (slug b168c5b2-f69c-4dcc-9f58-7a414b1507cc).

## Decisions
- No calorie or macro counting. Protein grams are optional.
- Collapsible, like Movement and How I feel. Closed shows the title, a chevron, a summary ("2 meals · 45 g protein · 1 felt off", or "protein in N" when no grams are tracked), a "+ Log a meal" button, and the day's meals. It remembers open or closed (foodPrefs.open).
- Each meal is its own entry:
  - Which meal: Breakfast / Lunch / Dinner / Snack, auto-picked by time of day (4-11 breakfast, 11-3 lunch, 4-9 dinner, otherwise snack).
  - What'd you have: saved meal chips plus "+ New". "Save it for next time" is on by default. Tapping a saved meal fills in its tags and grams from last time. Edit switches the chips to remove mode.
  - What was in it (pick at least 1): The good stuff (Protein, Veggies, Fruit, Whole grains) and Common culprits (Dairy, Bread/gluten, Fried, Sugar/sweets, Spicy, Beans, Onion/garlic, Processed, Salty, Fizzy drinks, Sweeteners, Alcohol, Caffeine).
  - Protein grams (optional): shows only when Protein is tapped. Quick picks 10/20/30/40 or type another (1 to 300).
  - Portion: Light / Regular (default) / Big.
  - How'd it feel (pick any): Good / Bloated / Sluggish / Heartburn / Gassy, or Ask me later (default). Good can't be picked with the others.
- Straight-talk line after logging, with Undo. No cushioning, no shaming. Examples: "No protein that time. Get some in next meal." / "Fried #2 today. Keep an eye on how it sits." / "Big plate with 2 culprits in it. Watch how this one sits." / "Logged. 55 g protein today."
- An hour after logging, a meal still on Ask me later gets a peach prompt at the top of the card (even when closed): pick any feelings, then Save. "Not now" hides it until the app reopens. Oldest first.
- Each logged meal shows its details and a feel tag underneath. Tap the tag to change how it felt. X removes the meal.
- Goal off: the old "What I ate" text box shows instead. Old days with text show "Logged before the update: ...".

## Talking to the Food tab, check-ins, and Tracker
- Saved meals live in foodPrefs.savedMeals ({name, tags, proteinGrams}). The Food tab can rename them and add recipes.
- Food tab can log a meal with logMeal() (same as the card).
- Check-ins can also ask: mealsToRate(meals, date) lists meals waiting on how they felt. Answer with rateMeal(id, feel[]).
- Tracker: compare tags and portion with feel, e.g. "Bloated after 4 of 5 dairy meals", "Sluggish after Big + Fried". feltOff() = any feeling other than Good.

## Data
- MealEntry: id, userId, date, slot, name, tags (FoodTag[]), portion (light/regular/big), proteinGrams (number or null), feel (MealFeel[] or null = ask later), createdAt, updatedAt.
- v1 meals convert when read: protein yes/some becomes a Protein tag, "sat" becomes a one-item feel list ("meh" is kept only for those old meals).
- FoodPrefsRecord (one per user, id foodPrefs:<userId>): savedMeals[] ({name, tags, proteinGrams}; old plain names convert), open (boolean).
- IndexedDB version 10, schema version 8. Both are in backups; older backups leave food data on the device alone.

## Goal
- eat-better registered in src/features/food/goal.ts: 🍽️ "Eat better" / "Track what you eat and how it makes you feel." Order 30. No settings.

## Built
- Dec 3: src/features/food/ (food.ts rules, data.ts, FoodCard.tsx/.css, goal.ts, manifest.tsx, index.ts, food.test.ts); mealEntries + foodPrefs tables; useMealEntries(), useFoodPrefs().
- Dec 4: tags, portion, optional grams, multi-pick feelings, collapsible card, straight-talk lines.

## Next
- Food tab chat: the tab (recipes, ideas), rename saved meals.
- Trends chat: culprit vs feeling patterns, protein grams over time.
