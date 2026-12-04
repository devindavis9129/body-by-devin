# Mind: Journal and PIN lock (Dec 4, 2026)

## Journal (src/features/mind/JournalScreen.tsx, route /mind/journal)
- Wide card under the 2 x 3 grid on Mind home (Devin).
- Three ways in: Free write, Prompt, Let it go.
- Prompt groups (app's own wording): Get it out, Gratitude, Values, Be kind to yourself, Look back. Tap a group or "New prompt" to reroll.
- Let it go (Devin: keep): write, tap "Let it go," text fades away, nothing saved. Instant clear with reduced motion.
- Skill cards: every Mind skill session shows as a read-only card (what was typed, or "Finished [skill]"). Filter All / My writing / From skills.
- Optional mood tag (Good, Okay, Low, Rough). Search across everything. Talk-to-type uses the phone keyboard mic.
- Edit any entry; delete takes two taps ("Tap again to delete for good"), gone for good.
- NO scanning journal text for risk words (Devin: no). Quiet 988 link on the journal screen.
- Data: journalEntries table (schema version 12; date, kind, prompt, text, mood). In backups. Trends may count entries and mood tags, never text.

## PIN lock (src/features/lock, route /settings/lock, linked from Settings and Mind home)
- One optional 4-digit PIN locks the whole app (LockGate wraps the app shell).
- Saved in this browser's local storage as a salted SHA-256 hash, NOT in backups, so restoring a backup never brings back an old PIN.
- Setup: pick, type again, then "I wrote it down" checkbox before it turns on. No reset: forgot = clear the app's data and restore from a backup.
- Lock after leaving the app: Right away, 1 minute (default), 5 minutes. Locks on open too.
- Screen blurs while the app is in the background (where the phone allows).
- 5 wrong tries = 30-second pause, doubling each next 5 (survives a reload).
- Change PIN and turn off PIN both need the current PIN.
- Face ID / fingerprint toggle is saved for the phone app (Capacitor); PIN stays the backup.
