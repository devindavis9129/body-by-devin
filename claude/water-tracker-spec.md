# Body By Devin: Water Tracker (v1, Dec 2026)

A Today card that only shows when the Water goal is picked in the Goal Picker.

## Decisions
- Default goal: 8 cups of 8 oz (64 oz). Each user can change cup size, number of cups, and oz vs mL.
- Log in real time: tap "+1 cup" each time you drink one. Undo removes the last cup.
- Going past the goal is allowed and counted (shown as gold "+2" extra), never discouraged.
- Amounts stored in mL so totals stay right if units or cup size change later.
- Tone: "Goal hit. Nice work. Keep sipping if you're thirsty." / "3 to go. One at a time."

## Built
- Files (features/water/): water.ts (types, defaults, math), WaterCard.tsx, WaterCard.css. Type-checked; math tested (10 cups on an 8-cup goal = 80 oz, +2 extra).
- Look: midnight blue card (#191970), gold "Water" label and "+1 cup" button (#F4C430), row of cup outlines that fill blue.
- Data layer hookup pending: implement WaterStore (getSettings, saveSettings, getDay, saveDay). Records: WaterSettings {userId, unit, cupSize, goalCups, updatedAt}, WaterDayRecord {userId, date, entries [{at, amountMl}]}.

## Next
- Register Water as a goal in the Goal Picker (its own chat).
- Settings screen to change cup size, cup count, and units.
- Later: feed daily totals to Trends (water vs bloat) and Reminders.
