# PRE-W2-INT: precons wave 2, compile session

Role: TASK session, compile (integration) for precons wave 2, Opus medium. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-pre-w2`, from live `claude/visual-goldfish-calculator-1ztks5` @ c4ca56d8 (Version 411).
Briefs: docs/teach/precon-wave2.md (branch claude/precon-wave2-briefs). Owner merge hold: "Wait for my command to merge and go live."

## MDMP (abbreviated)
- Mission: PRE-W2-INT merges the eight teach branches PRE-W2A..H (83 gap cards) into claude/merge-pre-w2, then the 15 precon deck parts, and delivers one green draft PR to MAIN (no merge without the owner's go), so the site reaches 100 built-in decks played by the official rules.
- End state: every teach branch merged at its reported commit, matrix-check --strict 0/0 per file, sweep bad 0, fingerprint lines = union of reported lines; 15 decks (or the ones with no gap card) added with verified brackets, index, ratings, precon test; "engine" green on the dispatched run; draft PR open.
- COAs: A merge teach branches as they report, in batches of 2-3, sweep/fingerprint per batch in a worktree (chosen: shortest path, failures go back early); B wait for all eight and merge once (one bisect if red, long idle); C merge each alone with a full CI run (slow, costs CI).
- Wargame: all eight add blocks to sim.js (push-line lists, FXH table lines): textual conflicts at shared anchors are the main risk, checked by hand; a card on two decks' lists (e.g. Equipment rules) could be taught twice; autopilot changes move the fingerprint (compare with the union of reported lines). Deck parts: deck-brackets.json keys are indices, merged by file name.
- Order: by report time; branches touching the same named hot spot go one after the other, the second re-checked by hand.

## Roster
| Id | Decks | Branch | Status |
|---|---|---|---|
| PRE-W2A | exquisite-invention, wretched-ranks (8) | claude/pre-w2a | Integrated 4cb727c6 |
| PRE-W2B | mind-flayarrrs, silverquill-statement (10) | claude/pre-w2b | Integrated aa7dd866 |
| PRE-W2C | 20-ways-to-win, rebellion-rising (11) | claude/pre-w2c | Integrated a880e9b3 |
| PRE-W2D | animated-army, squirreled-away (12) | claude/pre-w2d | Integrated f02163e5 |
| PRE-W2E | arm-for-battle, token-triumph (12) | claude/pre-w2e | Integrated e4124b60 |
| PRE-W2F | corrupting-influence, dance-of-the-elements (11) | claude/pre-w2f | Integrated 9248c576 |
| PRE-W2G | jeskai-striker, scions-spellcraft (12) | claude/pre-w2g | Integrated 3123140f |
| PRE-W2H | lorehold-legacies (6) | claude/pre-w2h | Integrated cba934e2 |

## Test status
- 12:58Z start: branch from c4ca56d8 (v411); baseline sweep + fingerprint (--olog) running in a worktree at c4ca56d8. Open PRs: #484 (r23-09, probe slices, tests only), #327 (docs): no overlap expected.
- 13:00Z v411 baseline (worktree c4ca56d8): sweep bad 0, 3213 turns, 10739 questions (target 565, may 590, mode 97, x 98, protect 183); fingerprint --olog 06dacb4174aec21a5e6a0f0c71072072.
- 13:11Z live v412 (#485: probe legality scene, deck-probe tests split; tools/tests only, no sim.js) merged; v411 sweep/fingerprint baseline stays valid. MAIN: LEGAL-EARLY / LEGAL-NEVER verdicts are listed, not deck blockers, this wave.
- 13:24Z batch 1: PRE-W2C a880e9b3 merged (auto-merge; sim.js parse block / helpers / FXH line, decide.js TARGET_WORDS +3) -> 9f61b8ac. node --check ok; pre-w2c 146 pass; matrix-check --strict 11 cards 0 gaps 0 warnings; builtin-rules, precon-decks pass. Shared one-clause edits named for later merges: condMet, equippedAttack, kwWalk, baseSets/setDelta* archonBase gate, Humility touch lines, Neyali attackAny, enchantLand attach.
- 13:24Z batch 2: PRE-W2H cba934e2 merged (auto-merge; own block before R16-05, call line before r2102Line, FXH after landsToHand, CAST_LOCK line, one guarded line each in sba / flushLeaves, fxValue after karnPlus; no hunk shared with PRE-W2C) -> 61accd29. node --check ok; pre-w2h 68, pre-w2c 146, builtin-rules 155 pass; matrix-check --strict 6 cards 0/0.
- 13:25Z batch 3: PRE-W2F 9248c576 merged (auto-merge; own block after r2102NoLife; one-liners addPoison, afterBlocks, declare-attackers after annihilator, fxValue, parse call after r2106Line, 9 FXH lines at table end, CAST_LOCK; no hunk shared with C / H) -> 985360b2. node --check ok; pre-w2f 135, pre-w2h 67 (68 reported; 67 also at cba934e2 itself: a count in the report, no check lost), pre-w2c 146, builtin-rules 155 pass; matrix-check --strict 11 cards 0/0. Note: poison sources must go through addPoison (g.poisonOn) for corrupted.
- 13:30Z GitHub engine green on 9060dbd4 (batch 1, run 47654783911, all 4 shards). Batch-1 worktree (9f61b8ac): fingerprint --olog byte-identical to v411 (06dacb41); sweep running.
- 13:31Z batch 4: PRE-W2B aa7dd866 merged (auto-merge; one-liners tapEvent, acting() watch list, abilityGate, castBlocked, lockWorth, castScore, resolveCombatVs, produce parse, countWhat gyCreatures-all) -> c92dfa5a. Hand check: countWhat gyCreatures k.all now sums otherPlayers(g) (live players; 1v1 = g.opp as before; leaving players' cards gone, 800.4a): right; rules-batch57 (the other user) passes. node --check ok; pre-w2b 134, pre-w2c/f/h, builtin-rules, precon-decks pass; matrix-check --strict 10 cards 0/0.
- 13:36Z GitHub engine green on 2339d56a (batches 2-3, run 47655432424, all 4 shards). Batch-3 worktree (985360b2 = C + H + F): fingerprint --olog byte-identical to v411 (06dacb41); sweep bad 0, 3213 turns, 10739 questions (= v411).
- 13:37Z batch 5: PRE-W2D f02163e5 then PRE-W2G 3123140f merged (both auto-merge) -> 0235aa36. Hand checks: abilityGate (B, G: separate gate names), TU_KIND (H 'artifact creature', G pool artOrCre: separate keys), Food sacrifice now fires sacEvent (D; combo-more passes), Magma Opus Treasure only from its discard line, Demonstrate read for Transforming Flourish only (G). node --check ok; pre-w2b/c/d/f/g/h, builtin-rules, precon-decks, rules-batch57, combo-more pass; matrix-check --strict d 12, g 12 cards 0/0.
- 13:43Z GitHub engine green on 3b4e72bd (batch 4, run 47655998635). Batch-4 worktree (c92dfa5a = C + H + F + B): fingerprint --olog byte-identical to v411; sweep bad 0, 3213 turns, 10739 questions (= v411).
- 13:47Z batch 6: PRE-W2A 4cb727c6 (auto-merge) then PRE-W2E e4124b60 (6 conflicts in sim.js, all union: own blocks G/E; anthemsFor per-ternary 'pre2dSqueak' (D) + 'opps' (E) on one line; typesOf pre2gSub + Wings legend line; FXH lines D + E; combat blocks: B's Leonin call kept, then E's Warcraft blocks line; castBlocked B Hex + E Warcraft / attackHit) -> 58a707ac. E also loosens tools: oracle-probe.js (attacking-creature probe board, landcycling exemption, watchUpgrade for WAIT), deck-watch.js require, r15-01 exclusion list (no conflict). node --check ok; 24 files pass (pre-w2a..h, builtin-rules, precon-decks, rules-batch57, combo-more, r15-01, eng-combat2, attach-double-combat, timing-combat-phases, full-support-combat, oracle-probe*, legality); matrix-check --strict on all 8 files at 58a707ac: 82 cards, 0 gaps 0 warnings. Batch-5 worktree (0235aa36): fingerprint byte-identical to v411; sweep running.
- 13:50Z GitHub engine green on 629f4101 (batch 5, run 47656670468). Batch-5 worktree (0235aa36) and batch-6 worktree (58a707ac = all eight areas): fingerprint --olog byte-identical to v411 (06dacb41; union of reported lines = 0, merge = 0); sweep bad 0, 3213 turns, 10739 questions (= v411).
- 13:51Z live v413 (#486: tools ship.sh / brief-gaps.js + tests; no sim.js) merged -> ccb95aaa. card-verdicts on the 82 briefed cards at the merged head: ok 55, unmeasured 26 (WAIT / STATIC / PROBE-LIMIT / NOOP lines the probe cannot see; each proven in its pre-w2x file), gap 1 = Gourmand's Talent, LEGAL-EARLY only (per MAIN 13:10Z: listed, not a deck blocker; for a later timing round).
- 13:58Z GitHub engine green on 7d0606a0 (batch 6 = all eight areas + v412, run 47657349081, all 4 shards). PHASE 2 READY @ this commit (v413 tools merge on top; its engine run follows).
