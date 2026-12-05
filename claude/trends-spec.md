# Body By Devin: Trends tab (Dec 5, 2026)

## Decisions (Devin, Dec 5)
- Chips at the top (Why, Feel, Food, Move, Mind) jump to sections; each section is collapsible. Open/closed is remembered on the phone.
- Range toggle 7 / 30 / 90 days at the top, remembered on the phone.
- Summary card on top ("This week" / "Last 30 days" / "Last 90 days"): up to 3 straight-talk lines, roughest first.
- How I feel: good / okay / rough day counts per item (stacked bar plus counts).
- Build order: Feel, then Movement, then "Worth noticing" cross patterns, then Mind (once it logs). Color scheme comes at the very end (Devin has a specific one in mind).

## Rules
- A day counts once, using the end-of-day score (first log plus "Something changed?" updates). Older logs with only mood/stiffness/bloat count too.
- Rough = 1 to 2 on the bad end, okay = 3, good = 4 to 5 on the good end (flipped for Stress, Gut, Stiffness).
- Items on in How I feel show first; turned-off items still show if they have days in the range.
- Under 3 logged days = "Early read". Summary only uses items with 3+ logged days: rough on half or more, good on 60% or more.
- Summary also calls out Bloated when it's on for 40%+ of gut-logged days, and the top Food "sitting rough" pattern.
- Food keeps its own windows (patterns 30 days, culprits and protein 7 days). Devin (Dec 5): the toggle isn't the main point; Trends should reason about why you're where you are now using your past choices. That's the job of the coming "Worth noticing" section.

## Movement (Dec 5, Devin's picks)
- Minutes moved: stacked bars by type (cardio, weights, stretch). 7 days = bar per day; 30 / 90 = full 7-day weeks ending today (4 / 13 bars) with a dashed 150-minute guideline line. "X of 150 this week" progress bar on top.
- Areas you've been skipping: only stale areas, flagged at 7+ days without being worked OR stretched (whichever is more recent). Worked = the body map's workout records; stretched = stretch entries. Never-logged areas only flag once logs go back 7+ days.
- Runner (only once started or logged): plan week of 9, runs in range (and per week on 30/90), effort counts, sore spots, and the Move tab's loadCheck() notes.
- Summary adds movement lines: stale areas (up to 2 named) and minutes vs 150 this week. Summary order gives each area a turn: Feel rough, Bloated, Food, Move, then seconds, then good lines. Max 3.

## Worth noticing (Dec 5, Devin's picks)
- First section on the page (chip "Why"). Always looks back 90 days, whatever the toggle says.
- Compares days you did something vs. days you didn't, on rough rate for a How I feel item. Medium strictness: 4+ days on each side and rough rates 30+ points apart. Days where the choice isn't known (no meals logged, no water logged) are left out.
- Choices and what they're checked against (0 = same day, 1 = next day): each food tag (gut 0 and 1, energy 0, stiffness 1); a big meal (gut 0, energy 0, sleep 1); 20+ min of movement (mood 0, stress 0, energy 1, stiffness 1, sleep 1); stretching (stiffness 0 and 1); a run (mood 0, energy 1, stiffness 1); water goal hit (gut 0, energy 0, focus 0); rough sleep (energy, mood, stress, focus, motivation, same day); a coping skill (mood and stress next day only, since skills get used on rough days).
- Wording: "Days with dairy, Gut was rough 4 of 5 times. Otherwise, 1 of 6." / "The day after a run, ...". Warm = goes with feeling worse, teal = goes with feeling better.
- Ranked by gap x sqrt(days). Top 5, "Show all" button. Same choice and feeling on day 0 and day 1: keeps the stronger.
- Strongest pattern leads the summary card.
- Code: insights.ts (+ test), useInsights.ts, InsightTrends.tsx.

## Mind (Dec 5, Devin's picks)
- Counts, ratings and picked labels only. Session notes and journal text are never read into Trends.
- What's helping: "Did that help?" yes / a little / not really per skill, 3+ ratings, last 90 days. "Hasn't clicked yet" list for skills rated "Not really" half the time or more (Devin: show both).
- Skills you used: uses per shelf in the range.
- Feelings you named: top 6 feeling chips plus Name the emotion families, in the range.
- Urges (urge surfing): urge type labels shown (Devin's call; the PIN is the privacy layer). Rode it out X of Y. Drop time = first rating after the peak at 3 or lower, or half the peak; latest 3 rides vs earlier (needs 4+ rides in 90 days). Faster = celebrated; slower = no shaming ("Some waves are bigger. You still got through them.").
- Journal: days written and mood tag counts.
- Section starts open like the others. Summary can add "X helped N of M times you rated it." (yes on 60%+).
- Code: mindPatterns.ts (+ test), MindTrends.tsx.

## Colors: Coral and aqua (Devin, Dec 5)
- Trends gets its own pastel palette, like the other tabs (src/features/trends/trendsTheme.css, .trends-theme wrapper + html.trends-page for the page background).
- Light: page #fff2ee, cards #ffe1d8, accent aqua-teal #2a8c8f. Good #93dcd8 (aqua), okay #fbe3a0 (butter), rough #f7a493 (coral). Movement: cardio aqua, weights butter, stretch soft coral.
- Dark: deep sea teal (#10201f page, #1a2c2c cards) with the same pastels a step brighter.
- Picked over Butter and sky, Pistachio and rose, Seaglass and sand, Powder blue and blush, Cotton candy, and Rainbow sherbet.

## Built (Dec 5, 2026)
- Movement: movePatterns.ts (+ test), MoveTrends.tsx; data layer got useWorkouts() (workouts collection).
- src/features/trends/: feelPatterns.ts (+ test), FeelTrends.tsx, TrendsSummary.tsx, prefs.ts, TrendsScreen.tsx (rewritten), trends.css (added).

## Mind extras (Dec 5, 2026)
- Feeling check: average before vs after for Check the facts (0 to 10) and thought records (belief %), only uses with both ratings. "Down about X on average," or "Holding about the same. Sometimes the feeling fits the facts, and that counts too."
- Your most common thinking traps: top 3 from thought records plus Check the facts' Mind-reading / Fortune-telling pick.
- Life Map: toward moves per week (towardCount from mind/lifemap.ts) with that week's Bigger / Same / Smaller rating. 7 days = this week, 30 = 5 weeks, 90 = 13. Only once the Life Map is set up.
- Basics running low: how often each PLEASE basic came up low. Substances left out completely (Devin, Dec 5).
- Each card only shows when it has data. Code: mindPatterns.ts (+ test), MindTrends.tsx.
