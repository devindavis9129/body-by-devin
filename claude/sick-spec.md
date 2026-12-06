# Body By Devin: "I'm sick" switch (v1, Dec 6 2026)

Preview: "I'm sick switch" artboard on the Dark Mode Tab Colors Preview canvas (https://claude.ai/artifact/LeAtqPoj3pkCSU2m8YuiUx#artboard-SickSwitch). Devin approved putting it in How I feel.

## Where it lives
- A "Sick" switch in the How I feel title row (next to Edit items), visible even when the card is closed. On: the card turns warm red, the title reads "How I feel · Sick, day N", and the card opens.
- Sick details at the top of the open card: "What's going on?" (Cold or stuffy, Fever, Stomach bug, Headache, Body aches, Wiped out, Other), "How bad?" (Mild / Moderate / Bad), and "What helps, and when to call a doctor".
- Feel better goal off: a small "Feeling sick?" card with the same switch sits on Today instead.
- Next morning (until answered): "Still sick?" with Last time: <symptoms, level>. Still sick and Getting better copy yesterday's details (Getting better is saved as better: true); I'm good turns sick off. Shows even with the card closed. Today only.

## What eases off while sick
- Check-in reminders: still show once, never nag (bugMe treated as off while sick; saved reminders aren't changed).
- Move: day level goes to Floor with "You're sick, so rest is the plan. If you move, keep it very gentle." (No strength goals on floor days.)
- Body map and Move: sick days don't count toward "neglected" or "needs a stretch", and never make an area look freshly worked (floor of 3 days).
- Food straight-talk: "Logged. Anything you can keep down counts. Keep the fluids going." instead of protein nudges.
- Trends, Worth noticing: sick days left out (as outcome day and choice day); the note says how many.

## Help text (CDC, own words)
- What helps (CDC, Manage Common Cold): rest; fluids; clean humidifier or cool-mist vaporizer; saline spray or drops; steam; lozenges or cough drops; honey for a cough; OTC meds ease but don't cure, read the label.
- Call a doctor (same page): trouble or fast breathing; dehydration; fever over 4 days; symptoms over 10 days without improving; fever or cough that improve then return or worsen; chronic conditions getting worse; anything severe or worrying.
- Get care right away (CDC flu emergency warning signs, adults): hard time breathing; persistent chest or belly pain or pressure; persistent dizziness, confusion, hard to wake; seizure; not peeing; severe muscle pain, weakness or unsteadiness.

## Data
- DailyLog.sick: {symptoms[], level ('' | mild | moderate | bad), better} or null. UserSettings.sickSince: date the switch went on, '' when off. Old logs and backups load with null / ''.

## Code
- src/features/sick/: sick.ts (rules, help text) + sick.test.ts, SickPanel.tsx (SickSwitch, SickBody, StillSick, SickCard), sick.css.
- Hooks: HowIFeelCard, DailyLogEditor, reminders/data.ts, move/useMoveContext.ts + suggest.ts, bodymap/data.ts + useBodyMap.ts, food/food.ts + FoodCard.tsx, trends/insights.ts + InsightTrends.tsx. Sources cdc-cold and cdc-flu-signs.
