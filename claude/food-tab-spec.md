# Body By Devin: Food tab (v1, Dec 4 2026)

The Food tab: starter recipes, saved meals, and anti-bloat habits. The Food card on Today is in food-today-spec.md.

## Colors: Citrus (Dec 4)
- Food has its own scheme: navy, orange, lime, sunny yellow (light mode: cream page, soft orange cards (never white), burnt orange, olive green, gold).
- Whole page (and nav bar) turns Citrus while a Food tab screen is open (useCitrus.ts adds `citrus` to <html>); the Food card on Today is Citrus too (`.food.citrus`). The rest of the app keeps its greens.
- Orange = picked/buttons, lime = the good stuff, yellow = culprits and Ask me later, coral = felt off/skipped. Colors live in src/features/food/citrus.css.

## Recipes
- 12 starters, 3 per meal (breakfast, lunch, dinner, snack). Mix of quick (about 30 min or less) and batch (makes several servings).
- 10 come from NIH's Keep the Beat collection (NHLBI). NHLBI text is public domain. Rules: every recipe shows "Recipe courtesy of Keep the Beat™, National Heart, Lung, and Blood Institute." plus the cookbook name and a link to the original; use only in a healthy-eating context; never use the Keep the Beat logo (needs NHLBI approval).
- 2 are plain basics written for the app (Veggie Egg Scramble, Hard-Boiled Eggs), marked "A Body By Devin basic."
- MyPlate Kitchen was checked and skipped: many of its recipes come from universities or partner groups, not USDA, so they aren't free to copy.
- The list: Strawberry Banana Yogurt Parfait, Summer Breeze Smoothie, Veggie Egg Scramble (breakfast); Chicken Salad, Grilled Tuna with Chickpea and Spinach Salad, Lentil Soup (lunch); 20-Minute Chicken Creole, Baked Salmon Dijon, Turkey Bolognese with Shell Pasta (dinner); Mango Shake, Rainbow Fruit Salad, Hard-Boiled Eggs (snack).
- Each recipe has the Food card's tags, so filtering and logging line up. Protein grams are NHLBI's per-serving numbers (basics: about 6 g per large egg; Rainbow Fruit Salad: not listed).
- Recipe screen: prep, cook, makes, protein; tags; ingredients; steps (lightly shortened, amounts and times as published); tip; credit line.
- "Log this": pick the meal (auto by time of day) and portion. Logs to Today with the recipe's tags and grams, "How'd it feel" on Ask me later, and saves it as a saved meal (if new). Undo removes both.

## Skip recipes with
- Chips for the 13 culprits. Tapped ones are hidden from the recipe list (saved in foodPrefs.avoid).
- "Use my Trends" adds every tag Trends says is sitting rough (roughTags in trends/foodPatterns.ts). Rough tags get a dashed red outline even when not skipped.

## My saved meals (/food/saved)
- Edit name, tags, and protein grams, or remove (asks to confirm). Changes apply next time you log; past meals keep their names.

## Habits that help with bloating
- Collapsed list paraphrased from NIDDK (NIH) "Treatment for Gas in the Digestive Tract": eat slower and sitting down; skip gum, hard candy, straws, fizzy drinks; don't talk while chewing; smaller, more frequent meals; know the usual gassy foods; watch "-ol" sweeteners; lactose and fructose for some people.
- Doctor line from NIDDK's symptoms page: talk with a doctor if gas bothers you, changes suddenly, or comes with belly pain, constipation, diarrhea, or weight loss. Both pages linked.

## Built
- src/features/food/: recipes.ts, FoodHome.tsx, RecipeScreen.tsx, SavedMealsScreen.tsx, food-tab.css, recipes.test.ts; data.ts adds updateSavedMeal() and setAvoid(); manifest.tsx routes /food, /food/saved, /food/r/:id.
- foodPrefs.avoid added (old settings default to none).

## Next
- More recipes from the NHLBI list (54 total). Swaps on the bench: Turkey Club Burger, Homemade Turkey Soup, Baked Tilapia with Tomatoes, Spicy Southern Barbecued Chicken, Red Beans and Rice, Vietnamese Fresh Spring Rolls, Chicken Chile Stew.
- Maybe: favorite recipes, a grocery list.
