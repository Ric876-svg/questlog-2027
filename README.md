# Questlog 2027
Original RPG-inspired, device-local life planner. Static HTML, CSS and JavaScript; no accounts or external API keys, no data sent by the app. Open dist/index.html through VS Code Live Preview, or serve dist/ from a loopback-only static server. Starter quests are editable and not pre-completed. XP, history, streaks and weekly stats are calculated from completed entries. Export JSON backups in the toolbar and restore them through the footer. Local browser storage is device-specific; clear browser data only if you have backed it up.

## Life modules
- Calendar: add a time block for a specific date, optionally link an existing quest, edit/remove and prevent overlapping blocks. Scheduling alone does not award XP.
- Workouts: adjustable weekly split, date-specific session overrides, tracked exercise completion and optional load notes. Workouts are separate from quest XP.
- Daily check-in: four self-reported ratings (energy, mood, health, willpower), saved by date.
- Focus: 15/25/45/50-minute sessions, pause/resume, reload-safe deadline, explicit completion and one XP award per session.
- Awards: eight progress-based achievements and selected-week recap.
- New Midnight Violet palette and seven responsive sliding top tabs; retained colorway and light/dark options.
- Planner backups retain all new data in the same version-1 envelope; previous backups remain readable. Device-local only.
- Run: node tests/core.test.cjs && node tests/life.test.cjs


## Smart planner
- Workout types and focus sessions can be explicitly linked to existing quests. Linked completions award the quest XP once; standalone focus sessions retain their timer reward. Reopening a workout reverses only the completion it created, not one the user entered manually.
- Earn a recovery pass after each seven consecutive recorded days. Eligible missed days can spend a pass to protect streak continuity; passes never create logged activity, XP or target completions. Invalidated passes are not counted after activity is undone.
- The overdue inbox moves unfinished one-time quests to today without marking them complete or moving unrelated calendar blocks.
- Goals: manual logged amounts (e.g. running distance or savings) or derived hours, workouts or quest completions, with targets and optional deadlines.
- Guided weekly review: actual totals, reflection and priorities; drafts survive reopening. Available in Awards and on Sunday's daily panel.
- All new data stays in the same device-local backup. Test with node tests/smart.test.cjs.

## Black liquid-metal profile update
- Four original anime-inspired character portraits with Moonlit Ronin selected by default. Equip another portrait from the Avatar button.
- Smooth idle pose movement and aura particles, with motion switch and reduced-motion respect.
- Full-black dark mode with a static, optimized liquid-metal wallpaper and translucent black surfaces.
- All avatar preferences are included in device-local backups; no user progress or backup data is part of the repository.

## GitHub Pages
Public code-only release: https://ric876-svg.github.io/questlog-2027/. Every browser starts with generic defaults. Actual names, quests, XP, training logs and goals remain in local browser storage. Use Backup and Restore to transfer progress between devices.
