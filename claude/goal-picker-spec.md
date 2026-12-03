# Body By Devin: Goal Picker (v1, Dec 2026)

The "Your goals" step in first-launch setup. Users pick what they want the app to help with. Each feature that has a goal only shows on Today when that goal is picked. Goals can be changed later in Settings.

Preview artifact: "Goal Picker Preview" (slug cf034e61-7796-488c-9c73-4d7e832212fd).

## Decisions
- Setup order: Your goals (step 1) → Interests → Faith (only if picked) → app opens. Same look as the quote setup.
- Users must pick at least 1 goal (MIN_GOALS = 1). Next stays dimmed until then.
- Goals whose feature isn't built yet are hidden. No "coming soon" cards.
- Goals with settings show an "Adjust" link on the card once picked. Otherwise defaults are used (Water: 8 cups of 8 oz).
- Settings > Your goals reuses the same picker with Save instead of Next.
- Turning a goal off keeps that feature's data. Turning it back on picks up where you left off.
- The body map and daily quote are always on and not tied to goals.

## Look
- Midnight blue (#191970) screen, white text. 2 cards per row.
- Card: icon, label, one-line description. Picked = gold (#F4C430) with midnight text.
- Headline: "What do you want help with?" Sub: "Pick at least 1. You can change these anytime in Settings."
- Gold pill Next/Save button at the bottom. Step dots for the setup flow.

## How it works (registry)
- Each feature registers its own goal from its own folder with registerGoal(). The picker never needs editing to add one.
- GoalDefinition: id, label, icon, description, order, optional SettingsScreen, optional onEnable (runs once when first turned on, e.g. save defaults).
- Data: GoalPrefs {userId, goals, updatedAt}. Data layer must implement GoalStore (getPrefs, savePrefs).
- Today checks isGoalOn(prefs, id) before showing a feature's card.
- saveGoalPicks() saves prefs and runs onEnable for newly picked goals.

## Goal list
Reserved ids so feature chats use the same names. Register each one only when its feature is built.
- water: Water tracker. Registered. 💧 "Drink more water" / "Track cups through the day. Starts at 8 cups."
- move-more: Movement library
- less-bloating: Food + Tracker
- better-mood: Mindset tools
- eat-better: Food and recipes (was "eat more protein")
- sleep: no feature chat yet
- More may be added later. Sample card wording for unbuilt goals is a first draft, not final.

## Built
- Files (features/goals/): types.ts, registry.ts, GoalPicker.tsx, GoalPicker.css, saveGoals.ts. Plus features/water/goal.ts (Water's registration). Type-checked.

## Next
- Water chat: add its SettingsScreen and onEnable (save default WaterSettings) in features/water/goal.ts.
- Foundation: implement GoalStore, run setup before first launch (goals → interests → faith), add Settings > Your goals.
- Each new feature chat: call registerGoal() with its reserved id when it ships.
