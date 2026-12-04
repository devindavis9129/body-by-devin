# Body By Devin: Trends, Food section (v1, Dec 4 2026)

First real section of the Trends tab. Reads meals from the Food card on Today. The Trends chat adds mood, sleep, stiffness, and energy around it later.

## Decisions
- Lives in the Trends tab under a "Food" heading. Shows when Eat better is on or any meals exist; otherwise a short note on how to turn it on.
- A pattern needs at least 3 meals with the same thing in them that were rated for how they felt. Under 6 meals it's tagged "Early read".
- Patterns look back 30 days. Top culprits and protein look back 7 days.
- Patterns, not proof: a line at the bottom says so.

## Cards
- What's been sitting rough: tags or portions that felt off in 60%+ of rated meals (and 2+ meals). Names the feeling if one feeling covers every off meal ("Bloated after 4 of 5 dairy meals"), else "Felt off after...". Also says how many meals are still waiting on "How'd it feel?".
- What's been sitting well: tags or portions that felt good in 80%+ of rated meals ("Felt good after 6 of 6 veggies meals").
- Top culprits this week: top 5 culprit tags by count, as bars.
- Protein, last 7 days: a bar per day. Grams when any grams were tracked that week (meals without grams count as 0), otherwise protein meals per day. Average per logged day at the top.

## Built (Dec 4, 2026)
- src/features/trends/: foodPatterns.ts (rules: tagPatterns, portionPatterns, topCulprits, proteinWeek, unratedCount), FoodTrends.tsx, TrendsScreen.tsx, trends.css, foodPatterns.test.ts. index.tsx routes /trends to TrendsScreen.

## Next (Trends chat)
- Add mood, sleep, stiffness, energy sections from How I feel and the body map.
- Maybe: cross patterns (food vs next-day mood or gut score from How I feel).
