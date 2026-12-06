# Body By Devin: Dark mode per tab (Dec 6, 2026)

Devin's feedback: in dark mode the tabs barely differed (Move and Mind only tinted cards; Trends was nearly Today's green). Approved the preview "Dark Mode Tab Colors Preview" (https://claude.ai/artifact/LeAtqPoj3pkCSU2m8YuiUx).

Rule: in dark mode each tab's page, cards, buttons AND the nav bar take the tab's color (page-level vars set on html.<tab>-page, card vars on the tab wrapper). Light mode unchanged.

| Tab | Page | Cards | Accent | Second / third | Text / muted | Border |
|---|---|---|---|---|---|---|
| Today (and History, Settings) | #0b1a15 | #15261f | #7cc2ad | #e59a82, #f4c430 | #e7ecea / #a3b5ae | #27443a |
| Move | #1a0d14 | #2b1621 | #ff7fb0 | links #ffa3c7 | #fbeef4 / #d1a9bc | #52293e |
| Mind | #12102a | gradient #272046 → #1f2a4c | #c6b6ea | sky #a9d3f2 | #f4f2fb / #b6b0d4 | #3d3670 |
| Food | #121826 | #1b2336 | #ffa53b | lime, sun | #f4f6fa / #a4aec3 | #323f5c |
| Trends | #0b1b26 | #13293a | #7fd6d1 | coral #f7a493, butter #e8cd7e | #eef6f8 / #a6c0ce | #27465d |
| Reminders | #0b0d26 | #151a3d | #f4c430 | | #eef0ff / #a6abd6 | #2a3166 |

Files: src/styles.css (Today), src/features/move/moveTheme.css, mind/mindTheme.css, trends/trendsTheme.css, food/citrus.css (small tune), reminders/midnight.css (unchanged).

## Today cards wear their tab's colors (Dec 6, 2026)
- Movement card: Move berry (.move-theme on the card). How I feel: Mind lavender/sky (.mind-theme, card gradient). Sleep card: Trends coral/aqua (.trends-theme; Devin's pick). What I ate: Citrus (already). Check-in card: Midnight and gold (already). Water and body map stay Today green. Works in light and dark.
