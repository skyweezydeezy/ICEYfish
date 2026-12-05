# BB-7 / BB-8: the Blinking Bridge built-in deck (TASK, thread session) — 2026-12-05
Branch claude/project-thread-6i6ej7, from claude/visual-goldfish-calculator-1ztks5 (Version 378, then Version 379 merged in).
Owner's ask (Schuyler, 12:14Z): "Add the Esika build, publish it."

- Deck: `goldfish/static/decks/blinking-bridge.txt` (Schuyler's own build), uploaded to the Drive deck folder as "Blinking Bridge [B3] (Esika, God of the Tree).txt" (id 1KgNa9a9GTBQIWDxnDgO3UI2sc2TAc13v) with a drive-sync.json entry. 100 cards, all resolve.
  Verified **B3** (v379 engine, 20,000 goldfish games, 0 errors): median kill T9, 0% by T5, 15.5% by T7, fastest T5; 3 Game Changers (Teferi's Protection, Vampiric Tutor, Worldly Tutor); speed alone says B1.
  fastest.json: T5 in a 1v1 Duel (1 in 4,000 goldfish games). deck-brackets.json and DECK-BRACKETS.md ("Added later") updated.
- Crystal Shard (MRD) added to the set data (mrd.json, sets/index.json, SETS.md: MRD 61 cards) and taught: two menu rows ({U}, {T} / {3}, {T}),
  "unless its controller pays {1}" (bounceUnless: that controller is asked 'tax', the autopilot pays with spare mana). The Bridge plan (bbShard / bbShardRun)
  uses it on Esika before any bounce spell: end of an opponent's turn (bridgeEot), against removal (bridgeSave), with the Bridge in your main phase under your own Abolisher (bridgeMain).
- Peel from Reality taught: spellFx `{ type: 'bounce', what: 'creature', peel: true }` → doPeel (two required targets; peelMine / peelFoes / peelPick; locked at cast, CR 608.2b on resolution).
  r608NoTarget knows it; selfBounceSpell counts it; bbPick skips it when no opponent has a creature to be its second target (so the goldfish never casts it).
- bbCmd: the spellScore hold (keep bounces for Esika) applies only when the deck's commander is the Bridge card.
- Tests: tests/engine/crystal-shard.test.js (17 checks), tests/engine/peel-from-reality.test.js (16 checks); matrix-check --strict: 0 gaps, 0 warnings for both.
- Regression: autopilot fingerprint (--olog) unchanged against v379 (d26ea4c2122232d87c9a3956679d199e, engine-only worktree); every-default sweep bad 0, question counts identical to v379.
- Print folder: staged on Schuyler's PC under PROXY-SYS\DECKS (see the thread) if the device was reachable.
