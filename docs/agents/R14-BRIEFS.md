# Round-14 work briefs (written by INT-R14, session_01K5kL4ZRJ7vhiM3FnFVpJvJ)

Each work session reads "Common rules" and its own section. Plan source: docs/agents/INT-R13.md "RECOMMENDATIONS FOR THE NEXT ROUND (round 14)".
Your area's probe slice: docs/coverage/TRIAGE-R13-FINAL.md (the "real gap: <area>" list) and docs/coverage/PROBE-R13-FINAL-SLICES.md.
Owner decision (2026-12-04): continue card rounds toward database-wide coverage. Return the Favor seated default stays 'pass' (no answer yet).

## Common rules (round 14)
RULES (round 14). First read CLAUDE.md: "Card work", "Rounds", the Round-5..13 process rules and "Tests". Then read docs/SESSION-PROTOCOL.md and your area's row in docs/agents/INT-R13.md "RECOMMENDATIONS FOR THE NEXT ROUND".
- Reporting: report to the round-14 compile session INT-R14 (session_01K5kL4ZRJ7vhiM3FnFVpJvJ) with send_message, using the report form in CLAUDE.md. Not to MAIN.
- BASE: wave A starts from claude/visual-goldfish-calculator-1ztks5 @ 2e2ca61fc79166424cd52ac5fd4e394a71ed1163 (Version 348). Wave B starts from the area-1 head named in its start message. State your starting commit. Create and push your branch. Open no PR and merge nothing into the default branch.
- Size: about 7 cards plus a stretch list; the rest goes in REMAINING WORK. No part 2s. Prefer a new fx case over editing a shared one.
- Files:
  - Your own test file, tests/engine/<task>.test.js (e.g. r14-02.test.js): under 30 s alone, labels printed under VERBOSE=1.
  - Your note: docs/agents/<TASK>.md (e.g. R14-02.md).
  - Do not edit tests/README.md (INT-R14 adds your row).
  - Never regenerate decks/fastest.json in full.
- Hot-spot owners (round 14): R14-02 owns burnTarget / burnPick / burnProt / pwDamage and (for Windswift Slice) biteDamage, r1005Adapt; R14-04 owns copySpell / copyToken / r901Favor / stackRun copy lines; R14-05 owns the hostileAura kinds, castCard0's Aura target line (incl. harmPick) and the Control Magic enter branch; R14-06 owns oppChoose / fightSeats / thiefLook / discardNoticed; R14-07 owns bounceAll / bounceAllHit / wrathHit; R14-08 owns dig13; R14-09 owns the counters fx; R14-03 owns no shared function (per-card lines; NOT the burn chain); R14-01 owns the tools and must not edit sim.js. pumpOne: R14-02 only if Windswift Slice needs it (name the line). Unowned (name any line you touch): castCard00, effectiveCost, yardCastable, yardCastable0, altWays. sagaChapter1 and beginTurn0: tell INT-R14 before editing. Leave planHold and GUIDE-0 alone. New parse lines go in your own block ("R14-0N" comment), never beside another area's card line.
- Target timing: for each card say in your note whether its target is picked at cast (Cancel backs the cast out) or at resolution (Cancel = "no target"). Spells lock at cast only for the lockableBase types (sim.js `const lockableBase`: removal, bounce, burnCreature, divideDamage, divideX, damage with any, divideAny, tapAny, a player-naming fx, kwTarget, ...); other spell fx (pumpOne, counters, ...) pick at resolution; Auras pick their host at cast (castCard0 / harmPick); triggered and activated abilities lock with opts.abilityTargets (T-132). A resolution-time pick is a known issue in your report, not an ok cell.
- Every card in EVERY mode before reporting:
  - Practice and Goldfish: each card has its own '<card> [goldfish]' label.
  - Duel auto: both seats.
  - Duel seated: only legal options, Cancel works, and the defaults equal the autopilot's choices.
  - Pod: every opponent, and a seated person.
  - Remote: give each seat two legal choices, and assert the '<seat>:<kind>' entry in the per-device log. Harness gotcha: a Remote answer to a non-multi question is 0, not [0].
  - n/a needs the reason, and every ok cell names its check label.
- Before reporting:
  - Run VERBOSE=1 node tools/matrix-check.js on your file. Report 0 gaps, or name each false row.
  - Run node tools/every-default-sweep.js to completion (in the background, no timeout). Report bad and the per-kind counts.
  - Run node tools/autopilot-fingerprint.js <ABSOLUTE repo root> <out> --olog (a relative root makes junk files), and list the changed lines. The Version 348 baseline fingerprint and sweep counts are in docs/agents/INT-R14.md (Test status).
  - A UI test that can reach an external endpoint mocks its config in every mode.
  - Report only after GitHub's "engine" check is green on your pushed head (wait until the check exists, then until it is completed).
- Sonnet, effort medium. If a rate-limit stop hits, push what passes, report Partial, and stop.

## R14-01 Probe part 9 (tool only) — branch claude/r14-01-probe9 — wave A
Objective: (i) tools/engine/triage-r13.js (or a triage-r14.js beside it): make its groups from the data (by area and fx case), not hard-coded; on the v348 branch it must no longer list round 13's (now tested) groups. (ii) oracle-probe snap: read computed P/T, keywords and the mana pool, so the NOOP emit gaps (EOT pumps, keyword grants, pool; about 41 lines) become EXECUTED where the engine really does it. (iii) tools/autopilot-fingerprint.js: refuse a relative root or a leading flag with a clear message.
Owns: tools/engine/triage-r13.js (or new triage-r14.js), tools/engine/oracle-probe.js (snap only), tools/engine/probe-slices.js if needed, tools/autopilot-fingerprint.js. No sim.js edits.
Cards: none. Matrix: n/a (tool). Sweep / fingerprint must be unchanged (report them).
Deliver: docs/coverage/TRIAGE-R14.md made by the new tool from the v348 slices, with data-made groups (about 7 cards each) for wave B to read. Report the minute it is green: wave B starts from your head.

## R14-02 Damage part 6 + burn-chain leftovers — branch claude/r14-02-damage6 — wave A
Objective: finish the damage leftovers deferred since round 10, one owner for the whole burn chain.
Cards (about 7): Circle of Power, Thunderwave, Moogles' Valor, Selective Adaptation (the can't-enter case), Voracious Hydra, Windswift Slice, Comet Storm (kicked path: more targets, every Pod seat).
Stretch: divideDamage / divideAny at a planeswalker; Soul's Fire (biteDamage any target); chainBurn new-target pick (Chain Lightning family); Fireball's X vs loyalty.
Owns: burnTarget / burnPick / burnProt / pwDamage, biteDamage, r1005Adapt; pumpOne only if Windswift Slice needs it (name the line).
Target timing (expected; confirm): Comet Storm, Thunderwave-style any-target damage, divideAny = cast (lockableBase); Windswift Slice / Soul's Fire (bite) = check (biteDamage is not in lockableBase: likely resolution); Voracious Hydra ETB mode = trigger (abilityTargets); Circle of Power / Moogles' Valor / Selective Adaptation: no target (say so).

## R14-03 Damage SILENT (non-burn) — branch claude/r14-03-damage-silent — wave B (from R14-01's head: 4f43b94966f0d55080e16e3f19ceb8c51af68ecf (claude/r14-01-probe9); your probe slice is also in docs/coverage/TRIAGE-R14.md at that head (data-made groups; keep your card list, the groups only reorder it))
Objective: the SILENT / NOOP damage lines outside the burn chain (TRIAGE-R13-FINAL.md "real gap: damage").
Cards (about 7): Noxious Ghoul, Massacre Girl, Rain of Filth, Moonmist, Prismatic Strands, Cataclysmic Gearhulk, Kogla.
Stretch: Apex Altisaur, Horrific Assault, Druid's Deliverance, Consuming Corruption.
Owns: per-card lines only. Do NOT edit burnTarget / burnPick / burnProt / pwDamage / biteDamage (R14-02 owns them and merges before you); if a card needs one, report it as remaining work. Massacre Girl is yours (not R14-07's).
Target timing: Kogla / Apex Altisaur fight = trigger (abilityTargets, fight in lockableC); Consuming Corruption / Horrific Assault = check and say; the rest have no target (say so).

## R14-04 Copy + stack part 11 — branch claude/r14-04-copystack11 — wave A
Objective: R13-03's leftovers.
Cards (about 6): Storm King's Thunder, Increasing Vengeance, Clone Legion, Garth One-Eye, Mimic Vat; and the autopilot's own Feldon of the Third Path use goes through the stack (so a foe autopilot can copy it with Return the Favor).
Stretch: the five copy lines in TRIAGE-R13-FINAL.md "real gap: copy".
Owns: copySpell / copyToken / r901Favor / stackRun copy lines (incl. the queueRun cfx tag), R901_COPY, r1204Tok / r1204Fx.
Return the Favor seated default stays 'pass' (owner has not answered); keep its assertion.
Target timing: Increasing Vengeance / Storm King's Thunder copy target = cast (check: the copied spell must be targeted as it is cast); Clone Legion target player = cast (player fx); Mimic Vat imprint = trigger; Garth One-Eye = no target (choice at resolution).

## R14-05 Harmful Auras part 2 (costs 7) — branch claude/r14-05-auras2 — wave A
Objective: R13-04's leftovers.
Cards (about 7): Spectral Grasp, Unable to Scream, Utter Insignificance, Witness Protection, Frogify, Eaten by Piranhas, Spontaneous Mutation.
Stretch: Stunning Strike, Colossification, Control Magic host picked at cast (Cancel backs out), Shattered Ego tuck ability, Cage of Hands {1}{W} return.
Owns: the hostileAura kinds (add new kinds beside 'pacify' / 'stats' rather than changing them), castCard0's Aura target line / harmPick, the Control Magic enter branch, hostileAuraOn / hostileTargetOk, r408AuraLeaves.
Target timing: every Aura = cast (host chosen as it is cast, harmPick); Spontaneous Mutation (flash, P/T from your graveyard) = cast.

## R14-06 Pod reach part 8 — branch claude/r14-06-podreach8 — wave A
Objective: R13-05's untouched slice + the SILENT Pod-reach lines (TRIAGE-R13-FINAL.md "real gap: Pod reach").
Cards (about 7): Season of Loss, Grief, Tourach's Canticle, Puppeteer Clique, Inevitable Betrayal, Myrkul's Edict, Zodiark (Umbral God).
Stretch: Druid of Purification, Stalking Leonin, Rootweaver Druid, Crabomination, Animal Magnetism, Dimir Machinations, Crafty Cutpurse. (River's Rebuke is R14-07's.)
Owns: oppChoose / fightSeats / thiefLook / discardNoticed.
Target timing: Grief ETB target opponent, Puppeteer Clique ETB = trigger (abilityTargets); Inevitable Betrayal / Tourach's Canticle / Myrkul's Edict target opponent = cast (player fx, check r703PlayerFx); Season of Loss, Zodiark: no target (say so).

## R14-07 Bounce / sweep part 2 — branch claude/r14-07-sweep2 — wave B (from R14-01's head: 4f43b94966f0d55080e16e3f19ceb8c51af68ecf (claude/r14-01-probe9); your probe slice is also in docs/coverage/TRIAGE-R14.md at that head (data-made groups; keep your card list, the groups only reorder it))
Objective: R13-07's stretch on bounceAll scope 'all' (it can take who:'target' / a toughness cap).
Cards (about 7): Echoing Truth, Consign to Dust, Flood of Tears, Spectral Deluge, River's Rebuke, Everything Comes to Dust, Wave Goodbye.
Stretch: Deathbringer Regent, Semester's End, Ghostway. (Massacre Girl is R14-03's.)
Owns: bounceAll / bounceAllHit / wrathHit, the fxValue bounceAll line.
Target timing: Echoing Truth (target nonland permanent) and River's Rebuke (target player) = cast (bounce / player fx); Consign to Dust (target artifact / enchantment) = cast (removal); the rest have no target (say so).

## R14-08 Reveal / dig part 2 — branch claude/r14-08-reveal2 — wave B (from R14-01's head: 4f43b94966f0d55080e16e3f19ceb8c51af68ecf (claude/r14-01-probe9); your probe slice is also in docs/coverage/TRIAGE-R14.md at that head (data-made groups; keep your card list, the groups only reorder it))
Objective: R13-08's stretch onto dig13.
Cards (about 7): Risen Reef, Majestic Genesis, Gathering Stone, Lucid Dreams, Sakura-Tribe Scout, Inventory Management, Grave Scrabbler.
Stretch: Traumatic Visions.
Owns: dig13 (its case and the "R13-08" parse block; add your lines in a new "R14-08" block).
Target timing: none of these targets (say so per card); the seated 'arrange' sheet is the question.

## R14-09 Counters part 5 — branch claude/r14-09-counters5 — wave B (from R14-01's head: 4f43b94966f0d55080e16e3f19ceb8c51af68ecf (claude/r14-01-probe9); your probe slice is also in docs/coverage/TRIAGE-R14.md at that head (data-made groups; keep your card list, the groups only reorder it))
Objective: SILENT / NOOP counters lines (TRIAGE-R13-FINAL.md "real gap: counters") + R13-09's untouched counters stretch.
Cards (about 7): Lightform, Cloudform, Lux Cannon, Grey Host Reinforcements, Oversimplify, Spectacular Showdown, Clever Concealment.
Stretch: Ghastly Conscription, Drillworks Mole, Animal Sanctuary, Patron of the Valiant, Monstrosity of the Lake, Satsuki, Strength of Will.
Owns: the counters fx case, manaUnits.
Target timing: counters on a spell = resolution (counters is not in lockableBase: known issue); Lux Cannon / Animal Sanctuary abilities = activation (abilityTargets); Spectacular Showdown / Oversimplify / Clever Concealment: check and say.
