# How I Feel card: decisions (Dec 3, 2026)

Today card for the "Feel better" goal. Preview artifact: "How I Feel Preview" (slug 74690293-8663-4e03-a036-6d8454b4556e). Look approved Dec 3.

## Goal
- Goal id: feel-better ("Feel better"). Replaces the reserved less-bloating, better-mood and sleep goals (removed from PLANNED_GOAL_IDS).
- Goal on: Today shows the How I feel chips card. Goal off: the older Mood and Bloat sliders.
- The goal's Adjust link and "Edit items" on the card pick which items show. Turning an item off keeps its history.

## Card behavior
- Collapsed by default: title + chevron, "Edit items" on the right. No score summary when collapsed.
- Edit items works inline (Remove buttons, "+ Name" chips to add). Tapping Edit while collapsed opens the card.

## Items (all 1 to 5 chips)
- Defaults on: Mood, Energy, Stress, Gut. Optional: Sleep, Motivation, Focus, Connection, Stiffness.
- Gut replaces Bloat as the score, with optional tags (Bloated, Gassy, Upset).
- Stiffness: whole-body number here (for Trends), by area on the body map.
- Chips colored by "good": good is always teal, rough is warm.

## Logging
- Once a day, saves with the rest of the day's log. Tapping the same chip clears it.
- "Something changed?" adds a timestamped update (changed items plus optional note). The first log stays as is.

## Built (Dec 3, 2026, branch feel-better)
- src/features/feel-better/: items.ts, feel.ts (+ feel.test.ts), ScoreChips.tsx, FeelItemsEditor.tsx, HowIFeelCard.tsx, FeelItemsSettings.tsx, goal.ts, feel-better.css, index.ts.
- Data lives in the DailyLog: feel (scores by item), gutTags, feelUpdates[]. UserSettings.feelItems (null = defaults). No new tables, no schema bump; older logs and backups load with empty values.
- The older mood, stiffness and bloat fields are kept in step with the latest values, so Move suggestions, History and the bloat nudge work unchanged. Bloat = gut score when tagged Bloated, 1 when gut is logged without it.
- Old logs with only mood/stiffness/bloat show those as Mood/Stiffness/Gut (tagged Bloated).
- Smart entry "bloat" sets Gut + Bloated when the goal is on.

## Later
- Low score = one small tip linked to another tab (Mood/Stress/Connection to Mind; Energy to water, food, walk; Sleep wind-down; Gut to Food; Motivation to "floor" routine in Move; Focus to breathing/walk; Stiffness to body map stretches).
- Patterns in Trends once data exists.
- Mood, Stress (and later Anxiety) are the hooks for the Mind tab.
