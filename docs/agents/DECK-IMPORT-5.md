# DECK-IMPORT-5 (TASK, Sonnet medium) — 2026-12-05
Branch claude/deck-import-5, from claude/visual-goldfish-calculator-1ztks5 (Version 370).
Added the built-in deck Second Helpings (Farmer Cotton), Drive B4 (file 15c6HJz328TVzvsQizXJrufR82xuDMF1a); file `second-helpings.txt` (distinct from Second Breakfast). 100 cards, every name resolved.
Verified B4 (20,000 goldfish games: median kill T8, 0.7% by T5, 28.2% by T7, 1 Game Changer (Smothering Tithe); top line: infinite mana Devoted Druid + Vizier of Remedies into Walking Ballista). fastest.json: T3 in 1v1.
5 new cards filed (fra: Bloombrute, Kwia Vigorbloom; ltr: Butterbur, Bree Innkeeper; msh: Gathering Place; trk: Dr. Beverly Crusher). `fetch-sets.js --import-builtin` is rate limited and slow (it re-reads every built-in deck): use `NODE_USE_ENV_PROXY=1 node tools/fetch-sets.js --query '!"A" or !"B"'` for the missing names, and keep only the set files that gained them.
Only unread card: Dr. Beverly Crusher, taught: static `lifeTrigDouble` (every "whenever you gain life" trigger of a permanent you control fires an additional time, her own included), and normText reads "Dr. Crusher" as ~. Test tests/engine/deck-import-5.test.js (9 checks, 1 s).
The other 81 probed lines are ok; 34 cards read "unmeasured" in card-verdicts (waits on lifegain/counters/tokens replacement, probe limits): their coverage is full, nothing failed.
