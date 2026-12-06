# UI-LAB2 (TASK, done) — Policy lab: one Run, every choice in a mirror
Branch claude/ui-lab2. One Run tests every applicable choice; each option plays the deck against an unchanged copy (comparePolicies 'mirror' mode, cardsB null), seats alternate, one seed for the run.
The unchanged copy's games are played once (candidate 0) and shared; z is the paired difference from it. The run is played in stages of games (370 each, window.__labStage in tests) so Stop keeps finished games; stages are pooled exactly in app.js labPool.
Scene (battle.js lab): flask, magnifier over cards, five test tubes (fill with progress), rising coloured lines; crane removed.
Triple Tap, n=1850, 4 cores: before 1,377 s (23 tests, 82 option-runs = 151,700 games); after 528 s (14 choices, 36 options + 1 baseline = 68,450 games).
Screenshots: docs/agents/ui-lab2/.
