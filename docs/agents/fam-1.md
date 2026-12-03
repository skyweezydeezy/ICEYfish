# FAM-1: removal / sacrifice / destroy (TASK session note, for the round-3 session)

Role: TASK session, family 1 of "every card interaction addressed" (PROBE-ALL). Branch `claude/fam-1`, last code commit `e450751` (PR #343, draft, base `claude/probe-all`). Test file `tests/engine/fam-1.test.js` (~609 checks, ~10 s; one scene per rule group, one check per mode: Practice, Goldfish via G.simulate, Duel auto, Duel seated, Pod, Remote with two devices).

## Status
Rounds 1 and 2 done and accepted: 19 + 36 cards built or verified, matrix with no "not tested" cell. Fingerprint 89957c7f5282e370b8768bfd61915943 unchanged, every-default-sweep bad 0. About 130 gap lines of the original 207 remain in the family.

## Finding that matters
Many NOOP/SILENT verdicts of this family are probe-board artifacts (the probe's opponent has no matching target). The probe now plays lands with `playLandCard`. Check a card on a real board (tests/engine/fam-1.test.js helpers `scene`, `cast`, `put`) before building anything.

## Rules built (sim.js; search for "FAM-1")
- sweeps with scope or exception (sweep who/notLegendary; wrath notEnchanted/enteredThisTurn/powerGtTarget), destroyLand, sweepDamage notType/players/pw
- enters-sacrifice: sacLands, sacSelfUnless (pay / tap / bounce a land), Glacial Chasm in playLandCard (person chooses, logs)
- each-player sacrifice: sacrificeEach nontoken and n:'X', every opponent
- bite damage biteDamage; destroyMany (Terastodon), destroyTotalMv (Rampaging Yao Guai)
- sacrifice-as-cost: sacBurn activated burn (gate sacBurn), sacCost pools (sacPoolOf: creatureOrTreasure, artifactOrCreature, otherCreatureOrArtifact, treasure, artifact, otherCreature) for draw outlets (gate sacFodder)
- exileOwnUntil (Mardu Siegebreaker, Glorious Protector, Worldgorger Dragon; releaseHeld homeOwn; spellScore skips Worldgorger with a board), eowyn
- divideDamage oppOnly / n:'GREATEST'; Zo-Zu for opponents' lands (a.zozu)
- entersTapped: a standalone "enters tapped" line is unconditional even when another line has 'unless'
- sacDo seated default == autopilot (Ruthless Lawbringer)

## Needs its own task (exact lines)
- Treasure Map // Treasure Cove back face: "{T}, Sacrifice a Treasure: Draw a card." (needs a transform harness)
- Tarrian's Journal: "{T}, Sacrifice another artifact or creature: Draw a card. Activate only as a sorcery." (sorcery-speed restriction on an activated ability)
- Mardu Siegebreaker second line: "Whenever this creature attacks, for each opponent, create a tapped token that's a copy of the exiled card attacking that opponent..."
- Meathook Massacre II: the two finality-counter death triggers
- Constricting Sliver / Harmonic Sliver / Lavabelly Sliver: "Sliver creatures you control have ..." (granted abilities)

## Next candidates (in order)
1. flying-target burn: Sharpshooter Elf, Sunset Strikemaster, Arashi (needs a flier filter on burnCreature)
2. divided / each-creature variants: Ravenous Gigantotherium, Kamahl's Will, Thunderwave, Rowan Kenrith -2, Plague Spitter, Piru, Slice and Dice
3. destroy-N / noncreature: Woodfall Primus, Consign to Dust, Hex, Gaze of Granite, Meltdown, Citywide Bust, Obsidian Charmaw, Vanishing Verse, Break the Ice, Cacophony Unleashed, Deathbringer Regent
4. sacrifice outlets still approximated: Stirge, Chromatic Star, Staff of Compleation, Fires of Yavimaya, Goblin Chirurgeon, Makeshift Munitions, Street Urchin, Hearthhull
5. lines that need only a log: Phlage and Kroxa ("sacrifice it unless it escaped")

## Gotchas
- Line text in the parser has the card name replaced by `~` everywhere, also at the end of a sentence ("as you cast ~").
- A new line regex placed early can swallow a card another routine handles (Sai, High Noon were caught this way): run the full suite.
- `g.ask` set by a test replaces D.resolveSync's answers (X questions); give the X answer from your own ask.
- D.resolveSync replays the function, so a question is asked twice in the collected list.
- Test lands with G.playLandCard, not castCard. Autopilot X comes from its cast loop, a bare castCard has X small while a seated default X is all mana.
