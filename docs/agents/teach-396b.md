# TEACH-396b (issue #396 part B): Tuktuk the Explorer, Tilonalli's Summoner, Rakshasa Debaser, Lorcan, Warlock Collector

Branch `claude/teach-396b` from v348 (2e2ca61f). Test: `tests/engine/teach-396b.test.js` (52 checks, ~1 s).

- Three cards were not in the database at all (Tuktuk in roe via 2xm ref, Tilonalli's rix, Lorcan afc; Debaser cmr): filed with `tools/teach-cards.js`, then `build-fuzzy-index.js`. The rebuild rewrites about 120 unrelated set files (coverage churn): only 2xm/roe/rix/cmr/afc and fuzzy-index were kept.
- Tuktuk: dies trigger, token spec (legendary 5/5 colorless Goblin Golem artifact creature). No target.
- Tilonalli's Summoner: new fx `xAttackTokens` (pays {X}{R} via `chooseAmount`, so a person gets an 'x/amount' sheet, 0 declines; autopilot X = all it can pay if blessed, else up to 3), reuses `attackToken`; tokens get `exileEndB`, exiled in `endTurn0` unless `cityBlessed(g)` (new line under the `exileEnd` line). X is chosen as the trigger resolves.
- Rakshasa Debaser: new fx `reanimDef` from the DEFENDING player's graveyard (`atkDef`), target picked at resolution (no stack lock), a person gets 'target/graveyard' (mandatory: a cancel falls back to the default), the creature gets `owner = defending player, stolen` so it dies to its owner's graveyard. Line reads neutral/opp (needs a defending graveyard: matches and pods; goldfish/Practice do nothing).
- Lorcan: `a.warlockExile`; in `leavePerm0` next to the Rest in Peace line a Warlock (type line, or `p.warlock`) you control goes to exile instead of dying (tokens too, no dies trigger). Lorcan's middle line stays neutral/opp.
- Gotchas: a pod attack cannot be forced to a seat (autopilot `podSplit` assigns `attackTo`): tests set `g.opp` to the faced player instead. Remote 'x' answers are the value, 'target' answers the index.
