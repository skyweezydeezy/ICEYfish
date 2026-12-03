# INT-B: integration of wave B (probe families 1-4)

TASK session. Branch `claude/merge-v316`, cut from the live branch `claude/visual-goldfish-calculator-1ztks5` at Version 315 (18a10ab, fingerprint 75188ae0b60cef44741be442c2c3ae30). Not merged into the live branch; MAIN does that and adds the whatsnew entry.

## Merge order
1. `claude/fam-3` (48ab8a0, counters/proliferate/energy): 1 sim.js conflict.
2. `claude/fam-1` (42f6e23, removal/sacrifice/destroy): sim.js clean; tests/README.md rows.
3. `claude/fam-4` (e2bf274, copy/control/stack): 3 sim.js conflicts + tests/README.md.
4. `claude/fam-2` (95ed6c3, graveyard/exile): 1 sim.js conflict.
(The order the brief gave; the notes asked for nothing else. fam-2 last because its parseEffects tail hook is the widest.)

## Conflicts and how each was resolved (by behaviour)
- **fam-3, analyzeAbilities line loop**: wave A's card lines (Wolfbriar kick tokens, Elenda's Hierophant, Tribute to the World Tree, Roiling Canopy, Lotho, Jadar, Broadside Bombardiers, Hobgoblin Bandit Lord, Glasspool Mimic, Mockingbird, Dwarven Mauler) and FAM-3's `fam3Line()` hook are both kept, the specific lines first so the generic counter reader cannot take them.
- **fam-4, copyToken parse (parseEffects)**: FAM-4's three new lines (Devastating Onslaught, Rhys, bare populate) and its new copyToken fields (sacEnd, fromYard/keepYard, other, the copyTweak exceptions) kept, with wave A's `tokenOnly` for "copy of target token". FAM-4's own token regex `target (?:artifact |creature )?(?:artifact )?token` set `art: true` for EVERY "target token" text; merged with tokenOnly that made Esika's Chariot, Caretaker's Talent, Hazel of the Rootbloom, Three Blind Mice, Specimen Collector, Rootcast Apprenticeship and For the Common Good copy only artifact tokens. Now `art` only for "target artifact token" (Worldwalker Helm, Oltec Matterweaver). Checked in fam-4.test.js.
- **fam-4, copyToken target pick (applyEffects)**: wave A's `(f.tokenOnly ? null : subject)` (a "copy target token" trigger must not copy the creature that triggered it), plus FAM-4's artifact filter on token picks and its `another` exclusion on creature picks.
- **fam-4, condition cases**: `srcNotToken` (dv0 Progenitor Mimic) and `noMonarchAny` (FAM-4 Crown of Gondor) both kept.
- **fam-2, fireCastTriggers**: wave A's spells-cast-this-turn count (Alela) and FAM-2's `yardTrig(g, 'cast')` both kept, count first.
- tests/README.md: rows of both sides kept each time.
- Checked, no change needed: FAM-4 `monarchOpp` uses decide kind 'player' with every opponent (wave A's generic "It targets an opponent" sheet); FAM-1 sacrificeEach keeps the one-opponent rule except nontoken / X (its own Pod extension); FAM-1 Zo-Zu loops the other players. No duplicated `case` labels were added (the 5 duplicates are pre-existing).

## Bugs found and fixed during integration
- **Kitesail Larcenist's Treasure kept its triggered abilities** (pre-existing, exposed by FAM-3's rule that a +1/+1 counter lands on a noncreature permanent). Fingerprint pod 4, seed 47618: Syr Vondam, made a Treasure, still triggered on deaths (+1 life, +1/+1 counter) and came back bigger when the Larcenist left. Oracle: the permanent becomes a Treasure; it has no other abilities. `fire()` now skips a source with `larcBy` like `baseTimed`. red-rum-raiders.test.js checks it with the real Syr Vondam (fails without the fix).
- **FAM-4 token-copy art flag** (above).

## Fingerprint (--olog)
- Base V315: 75188ae0b60cef44741be442c2c3ae30.
- After fam-3: 41794b47 (expected change: Merfolk Skydiver's `{3}{G}{U}: Proliferate.` now needs its G and U, was 5 generic; mermaids goldfish + pod 0; the same diff is already on fam-3's branch against probe-all). With the Larcenist fix: **43d6b8847ac543f42e61bc942afcd2d5**.
- fam-1, fam-4, fam-2: unchanged (43d6b884...).
- Note: fam-1/3 notes call 89957c7f "unchanged"; that is V314's hash. probe-all itself is 8c8fb261.

## Assertions changed
None of the existing ones. Added: red-rum-raiders.test.js (Larcenist Treasure has no abilities), fam-4.test.js (Esika's Chariot copies any token; Worldwalker Helm artifact tokens only).

## Results
- Per-merge gates (the branch's own test + oracle-probe builtin-decks sweep0 decisions modes309 teach-ct57; from fam-4 on also deckverify-0..3, fam-2 also graveyard): all green after each merge.
- every-default-sweep: bad 0 after each merge (about 10400 questions).
- Full engine suite (node tests/run.js, 4 jobs): 502/502 files passed (934 s), fastest-duel 10/10: every stored win still replays, so no `--only=` re-run was needed and decks/fastest.json is untouched.
- UI (--jobs 1): versus, versus-end, versus-step12, versus-fit, abilities, land-abilities, cardview, card-effects, card-effects-suite, cancel-cast, counter-targets all ok; decisions.ui 83/86, the 3 known pre-existing turn-step bar failures.
- GitHub Tests and Launch check: success on 7063f1dc.

## Mode matrix (this session's own changes)
| Change | Practice | Goldfish | Duel auto | Duel seated | Pod | Remote |
|---|---|---|---|---|---|---|
| Larcenist Treasure loses abilities | n/a (needs an opponent's permanent) | n/a (same) | ok (red-rum-raiders linked match) | ok (no question asked; every-default-sweep bad 0) | ok (fingerprint pod 4 game replayed) | n/a (no question) |
| copyToken art flag (Esika's Chariot, Helm) | ok (fam-4 Helm Practice scene) | not tested (no built-in deck plays these) | ok (fam-4 Helm Duel scene) | n/a (no sheet added) | not tested | n/a (no question) |
The family matrices are in each family note (docs/agents/fam-1..4.md); the merge kept every family test green.

## Remaining work
The families' own "needs its own task" lists (fam-1..4 notes), unchanged.
