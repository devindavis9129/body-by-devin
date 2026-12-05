# Mind tab: decisions (Dec 4, 2026)

Mindset tools tab. Goal: evidence-based, state of the art, still casual and no-judgment. User-friendly first: cut anything redundant. Code: src/features/mind/. Each skill's full design lives in the Claude project as claude/mind-skill-*.md.

## Goal
- Goal card label: "Coping skills". The shelf inside the Mind tab can use the longer "Mental Health Coping Skills".
- Old reserved "better-mood" id was folded into Feel better, so Mind registers its own goal id.
- No Today card: the How I feel card covers daily tracking and sends low Mood/Stress to Mind.
- Leaning: Mind tab stays in the bottom bar even with the goal off (goal only controls nudges).

## Look (Devin, Dec 4): lavender and sky pastels
- Mind has its own palette, separate from the app's green, so it feels like the calm space. Code: src/features/mind/mindTheme.css (scoped to .mind-theme, page background via html.mind-page).
- Light (Devin's favorite): pale sky page (#d9e9f8); cards fade lavender to sky (165deg, #e2dcfa → #d6e3fa → #cfe6fb); section tiles alternate pale lavender (#f1ecfd) and pale sky (#e2f0fd); buttons deeper lavender (#7a64c2, white text) for readability; ink #2a2540.
- Dark: deep violet (#16141f), cards #1f1c2c, pastel lavender buttons (#c6b6ea), sky tiles (#22395a). Follows the app's theme setting for now. Open question: offer dark, or Mind is always light.
- Breathing circle: sky-to-lavender glow.
- Kept on purpose: emotion family colors, urge-surfing wave colors, Life Map warm "away" side (they carry meaning).

## Layout (Devin, Dec 4)
- First open of Mind: the starter questions open first ("Let's find your starter skills", Let's go / Skip for now). See mind-starter-questionnaire.md.
- Mind home, top to bottom: Life Map pinned card; Your starter kit; 2 x 3 grid of six section tiles (Devin's sketch); Journal wide card; "Retake starter questions" · "Privacy and lock"; quiet 988 link.
- Tap a tile: that section's skills (title + one line). Tap a skill: setup, run, then the shared ending.
- NO state picker in Mind. "How are you right now" stays in the daily How I feel check-in, which can suggest a Mind skill.

## Skill library (all v1 skills designed)
Calm down: long-exhale breathing, alternate nostril breathing, 5-4-3-2-1, body scan, dropping anchor.
Ride it out: STOP, TIPP, ACCEPTS, radical acceptance, urge surfing.
Figure out what happened: Solve it (with values), chain analysis, Check the facts, thought record, thinking traps deck.
Feelings: Name the emotion, opposite action, PLEASE, ABC, Wise Mind, Both/and.
Deal with people: Plan a conversation (DEARMAN with GIVE and FAST built in), GIVE check, FAST check.
Live my values: Life Map (ACT Matrix).
Journal and PIN lock: see mind-journal-and-lock.md.
- Skill catalog with approved "Why this works" text and links: src/features/mind/skills.ts. BUILT_SKILLS lists what works in the app (all 25 as of Dec 4).
- Cues: vibration on by default (Mind settings), user can turn it off.

## Shared skill ending
- One optional tap: "Did that help?" Yes / A little / Not really (saved on the session). Then "Why this works" (collapsed, with source badge and Learn more links), Done (back to the section) or Go again, and the 988 line.

## Data (schema version 12)
- mindPrefs (one per user): starterSeen, starterAnswers, starterKit, vibrate, skillSettings (last setup picks per skill), lifeMap (values, struggles, away, toward with source, setupDone, weeks by Monday date { move, done, feel }, shrink, reflections, dismissed).
- mindSessions: date, skillId, minutes, completed, helped, feelings (chips), note (short private line), details (skill picks, e.g. urge surfing { urge, spot, feel, wave, waveSec, outcome }, STOP { wants, move }, TIPP { method }, ACCEPTS { letter, pick }, radical acceptance { what, change, statement, turns }). Trends reads counts and ratings only, never typed text (see the project doc trends-mind-handoff.md).
- journalEntries: date, kind (free/prompt), prompt, text, mood. Private writing.
- All are in backups. Backups made before Mind or the journal leave that data alone on restore. The PIN is never in backups.

## Safety
- Quiet "Need more than this? Call or text 988" on every Mind screen. Louder box for heavy starter answers.
- No generic caution cards. Cautions only where there's real physical risk (TIPP cold water and intense exercise).
- "Hurt myself" chips (urge surfing, chain analysis, opposite action) show a 988 call/text box and let the person continue. Radical acceptance "Someone is hurting me" shows the National Domestic Violence Hotline.
- No scanning journal text for risk words. No pain/shock sensations anywhere. No diagnosis, no treatment claims: self-help, not therapy.

## Privacy
- Local-first. Never add analytics or tracking tools that send data off the phone (FTC Health Breach Notification Rule). Read-aloud uses on-device voices only. One optional 4-digit PIN locks the whole app (Face ID optional in the real app).

## Content rules
- Techniques in the app's own words. Skill names and acronyms are fine; never copy handouts or worksheets (Linehan, Harris, Beck materials are copyrighted). Sources: trusted-sources.md, Mindset section.

## Build order (real app)
1. Foundation + long-exhale breathing: DONE (Dec 4).
2. Calm down: alternate nostril, 5-4-3-2-1, body scan, dropping anchor: DONE (Dec 4). Body scan Tight/Sore can go on today's body map (Tight = Stiff mild, Sore = Sore mild, never lowers what's already logged). Dropping anchor saves feeling chips and the "one small thing" on the session (feelings, note).
3. Ride it out: STOP, TIPP, ACCEPTS, radical acceptance, urge surfing: DONE (Dec 4). Check-back reminders (ACCEPTS, Solve it) wait for the Reminders feature. "Solve it" buttons pass the "Name it" line along (router state `about`) for when Solve it is built.
4. Figure out what happened: Solve it, chain analysis, Check the facts, thought record, thinking traps deck: DONE (Dec 4). Skill-to-skill links (Solve it, break the chain, Check the facts next steps) only show skills that are built, so Opposite action, PLEASE, Name the emotion and Plan a conversation appear automatically as they ship. Typed text for these skills is saved as a private summary in the session note; Life Map toward moves from Solve it wait for Life Map.
5. Feelings: Name the emotion, opposite action, PLEASE, ABC (cope ahead read-aloud uses on-device voices only), Wise Mind, Both/and: DONE (Dec 4). PLEASE reads today's body map, Food card, How I feel sleep, movement and water, and only asks what's missing; the optional substances answer is the only new data. Reminders (opposite action check-back, cope ahead reminder) wait for the Reminders feature.
6. Deal with people + Life Map: Plan a conversation (by text: copyable message; in person: talking points + on-device read-aloud), GIVE and FAST checks, Life Map (saved in mindPrefs.lifeMap; toward-move inbox pulls from Solve it, opposite action values moves, dropping anchor, ABC, and conversations; weekly move + look-back; optional shrinking struggles; Reflection and growth chart): DONE (Dec 4). All 25 skills are now in the app.
7. Journal + PIN lock: DONE (Dec 4). See mind-journal-and-lock.md.

## How I feel hook: DONE (Dec 5)
- Rough-day check-ins suggest up to two Mind skills (one once the app learns what helps). Coping skills goal registered (id coping-skills); with it off, How I feel gently suggests turning it on. Details: how-i-feel-spec.md.

## Still to do
- Reminders feature: ACCEPTS, Solve it, opposite action and conversation check-backs; cope ahead reminder before the event.
- 988 gets more visible if Mood is 1 several days in a row (Devin decides prominence).
- Trends (Trends chat): see trends-mind-handoff.md.
- Later ideas: safety plan builder, silly-voice defusion, record-your-own-voice, optional feedback survey, parked skills (IMPROVE, self-soothe, pros and cons, worry time, and others).
