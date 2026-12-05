# Body By Devin: Trends tab (Dec 5, 2026)

## Decisions (Devin, Dec 5)
- Chips at the top (Feel, Food, Move, Mind) jump to sections; each section is collapsible. Open/closed is remembered on the phone.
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
- Food section keeps its own windows for now (patterns 30 days, culprits and protein 7 days). Open question: should it follow the toggle?

## Built (Dec 5, 2026)
- src/features/trends/: feelPatterns.ts (+ test), FeelTrends.tsx, TrendsSummary.tsx, prefs.ts, TrendsScreen.tsx (rewritten), trends.css (added).
