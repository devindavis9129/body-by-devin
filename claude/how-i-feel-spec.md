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

## Mind suggestions (Dec 5, 2026)
- After a check-in (or a "Something changed?" update) on a rough day, the card suggests Mind skills. Today only.
- Rough end: Mood, Energy, Sleep, Focus, Connection, Motivation 1 to 2; Stress 4 to 5. Gut and Stiffness never trigger.
- Needs, in order: Mood low + Stress high (STOP, Dropping anchor); Stress high (Long-exhale, Dropping anchor, 5-4-3-2-1); Mood low (Name the emotion, Opposite action); Connection low (Opposite action, Plan a conversation); Motivation low (Life Map, Opposite action); Focus low (5-4-3-2-1, Long-exhale); Sleep or Energy low (PLEASE).
- Up to two picks while the app is learning; once the top pick has two "Did that help: Yes" ratings (past 60 days), just that one. "Yes" ranks highest, then "A little", then starter kit. Skills last rated "Not really" in the past 2 weeks are skipped.
- Coping skills goal off: a gentle "Rough day? The Coping skills goal can suggest a quick tool..." with Turn it on (goes to Your goals).
- "Not now" hides it for the rest of the day (kept on the phone).
- No 988 line here (Devin: enough 988 reminders already).
- Code: feel-better/suggest.ts (+ test), MindSuggest.tsx. Coping skills goal registered in mind/goal.ts (id coping-skills).

## Later
- Low score = one small tip linked to another tab (Energy to water, food, walk; Sleep wind-down; Gut to Food; Motivation to "floor" routine in Move; Focus to breathing/walk; Stiffness to body map stretches).
- Patterns in Trends once data exists.
- Mood, Stress (and later Anxiety) are the hooks for the Mind tab.

## Past win on rough days (Dec 5, 2026)
- When the Mind suggestions show (rough day, today only), one past win shows at the top: "A win from Tuesday" + the win.
- Sources: the Wins box on Today (each line counts as a win) and ABC "small win" picks. Last 60 days, not today. Same win all day, a different pick tomorrow.
- Shows even with the Coping skills goal off, and even when no skill fits. "Not now" hides it with the rest.
- Why (Devin): builds mastery and piles up positive events; seeing proof of past wins pushes back on "nothing ever works" thinking.
- Code: src/features/feel-better/pastWin.ts (+ test), shown in MindSuggest.tsx.

## Today cleanup (Dec 5, 2026)
- Cut the My intention and Notes boxes from Today (nothing read them; Journal and the body map's Today's focus cover them). Old days show their text under "Logged before the update." Wins stays and now feeds the past-win line above.
