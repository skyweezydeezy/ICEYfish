# INT-R22: round-22 integration (compile and test)

Role: TASK session, integration for round 22 (INT-R22), Opus medium. Session session_01K5kL4VT4g13nKsXR5XZeRi. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r22`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 0e5bfd48 (Version 396).
Plan: INT-R21's recommendations: area 1 (R22-01 stack headroom) first and alone, then R22-02..08 in parallel; R22-09 (probe part 10) added by MAIN 12 at 20:22Z (owner approved). Briefs: docs/agents/R22-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R22 runs round 22 from v396 and delivers one green round PR (claude/merge-r22) to MAIN 12: first make the trigger loop safe from stack overflow, then close round 21's named leftovers.
- Facts at the start: combo-board at v396 passes at --stack-size=984, fails at 978 (floor ~980 KB vs Node's 984 default). card-verdicts names: "Spot, Felis catus", "Rydia, Summoner of Mist" (short names not found).
- COAs for the round: A area 1 alone, then seven parallel areas from its head (INT-R21's plan); B all eight at once with area 1 owning structure (merge conflicts on every moved case body); C areas 2-8 in two waves of 3-4 (slower, no gain). Chosen A: area 1 rewrites the layout every other area inserts into.
- Wargame: R22-01's layout change moves every case body (a branch that edits one conflicts textually: briefs re-anchored on the FXH table after it merged); R22-03 and R22-04 both touch X for March of Otherworldly Light (R22-04 first); R22-05 (lock / modal) and R22-06 (counters) may both touch target lists; R22-03 / R22-08 move the fingerprint (autopilot choices).
- Process changes applied (INT-R21 (a)-(d)): fx in helpers + one table line; fingerprint against the actual base; limit re-prompts give head + merge status; probe pair re-run if live moves with sim.js. CLAUDE.md "Round-21 process rules" line added (MAIN 12's request).

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R22-01 | session_01K5kL4YkxHcb1bJiTq9LZEC | claude/r22-01-stack | stack headroom | Verified 4077f5f, archived |
| R22-02 | session_01K5kL4XuELGLJVSiHrP683L | claude/r22-02-trk | Star Trek leftovers | Integrated a8d3c79 |
| R22-03 | session_01K5kL4Yz2bJpsjWrbcbqV4i | claude/r22-03-autopilot | autopilot person-only abilities | Integrated f46b71f |
| R22-04 | session_01K5kL4XbF6dLVqj8zaevmqc | claude/r22-04-xgate | X-gating part 2 | Integrated 23e22c1 |
| R22-05 | session_01K5kL4Zux3ZwDn5UYB2twRA | claude/r22-05-modal5 | modal part 5 | Integrated 2a70fd71 |
| R22-06 | session_01K5kL4VR1Pr1KoHwoAm3y9o | claude/r22-06-counters | counters on any creature | Verified 02b9ef9, archived |
| R22-07 | session_01K5kL4Yjn68tyVfDtiycB2C | claude/r22-07-adventure3 | adventure part 3 | Integrated bb2eae5 |
| R22-08 | session_01K5kL4Zsi777SQUk7GfaunF | claude/r22-08-blocktime2 | block-time part 2 | Integrated 7953074 |
| R22-09 | session_01K5kL4ZQzWZJXgYM77yJ5QQ | claude/r22-09-probe | probe part 10 (tools) | Integrated fe09301 |

## Test status
- 20:19Z v396 baseline (worktree 0e5bfd48): combo-board 984 pass / 978 fail; sweep bad 0, 3213 turns, 10739 questions (target 565, may 590, mode 97, x 98, protect 183); fingerprint 06dacb41 (= round 21's final); probe 'before' (today's tool, --all-cards 4 shards) 10467 cards, 3284 problem cards; lines SILENT 309, NOOP 211, IGNORED 1681, PARTIAL 748, WAIT 3739.
- 20:21Z R22-01 started (Sonnet medium) from 94d0b610.
- 20:24Z R22-09 started from 7646fe4b (owner approved area 9 via MAIN 12 at ~20:20Z).
- 20:35Z R22-09 first deliverable (forwarded to MAIN 12): new probe scenes 'turn', 'asked', 'counters' + counter signature; sample A (1000 cards) WAIT 358 -> 320, problem cards 554 -> 513; sample B (2310 "counter" cards) WAIT 1152 -> 1044. Sorcery-speed gates not measurable by any snap. Engine gaps found: Lwaxana's untap choice (to R22-03), Aether Snap removes no counters, no move-counter ability (Nesting Grounds, Resourceful Defense).
- 20:36Z R22-01 Complete 4077f5f (engine green): applyEffectsRaw's ~1050 cases moved verbatim (acorn AST script) to helpers fxc_<type>, dispatched by the FXH Map; 2127 case-level `break` -> `return`; one fall-through (tcTuck3 -> fxc_tcBorbo) kept. combo-board floor ~980 KB -> ~95 KB. Merged clean (batch 1). INT-R22 checks: combo-board passes at --stack-size=900 and 500; r22-01, combo-more, builtin-rules, r21-02, r21-07, r20-03 pass; worktree at the merge: sweep = v396 (identical line), fingerprint 06dacb41 byte-identical (cmp).
- 20:39Z briefs re-anchored on the FXH table (d9a7de4e); R22-02..08 started (Sonnet medium) from d9a7de4e.
- 20:46Z GitHub engine green on d9a7de4e (v396 + R22-01 + briefs, all 4 shards). R22-01 archived ($1.06, unpushed_work false).
- 20:42Z R22-03 start (d9a7de4): lines named: autoGates r2203Copy/Mana/Food in abilityGate; drops autoGate 'never' on Gwyndala / Spot / Academy lines in r2101Line; Physician graveyard pass after pre1cYardAuto in useAbilities0; Lwaxana value bar in untapStep; March: castScore's xt block (R21-03) extraX for removal mvMax 'X', g.xValue set around interactionHit. Reads xTgtPool / xTgtOf only (R22-04's). Check castScore / untapStep by hand at merge.
- 20:56Z R22-06 Complete 02b9ef9 (engine green): "put a +1/+1 counter on target creature" (no "you control" / "up to") sets fx field r22Any; fxc_counters lists every other player's targetable creatures on a seated person's sheet (hexproof / shroud not listed); autopilot unchanged (counterTarget). Cards: Culber and Stamets, Kenrith, Bristly Bill, Ivy Lane Denizen, Quandrix Command, Inscription of Abundance, Dromoka's Command (53 cards read the parse; 7 tested). Unowned lines named: the shared counters parse line (~869), lockLegalCtr (~30787, R22-05 to re-check), doubleThen holder. Sweep = v396, fingerprint 06dacb41 (0 lines), stack floor ~96 KB. Merged clean; 9 files pass (r22-06, r22-01, r21-01/04, r20-03, r19-03, r18-01, r17-05, builtin-rules); combo-board at --stack-size=300 passes; matrix-check --strict 7 cards 0 gaps 0 warnings. Known issue sent to R22-05: Dromoka's Command asks one target after its 'resolve' prompt (resolution-time target in a modal spell).
- 20:56Z R22-07 Complete bb2eae5 (engine green): dead a.adventure menu block in abilityList removed (6 reads, no writer since R21-05); R20-05's method: 68 adventure-layout cards, 10 no-effect halves, 7 taught: Fang Dragon, Hezrou, Karvanista, Moonshae Pixie, Sea Hag, Illithid Harvester, Elusive Otter (targets at cast via CAST_LOCK 'r22AdvTgt', 608.2b re-check). New fx r22FangSweep / r22Stench / r22Lupari / r22AdvTgt (helpers after r2005Line, FXH lines after r2102Yard). Unowned line named: afterBlocks stamps b.blkSeq (Demonic Stench). Sweep = v396, fingerprint 06dacb41 (0 lines), floor ~94 KB. Left: Virtue of Knowledge, Decadent Dragon, Spellscorn Coven.
- 20:56Z R22-08 Complete 7953074 (engine green): r2208Lands (end of r2106BlockAbs) animates a manland with reach / flying in the declare-attackers step when a flier attacks that it can block AND survive, mana from other permanents, not needed for a held instant; seated defender gets 'protect'. Cards: Stirring Wildwood, Restless Anchorage, Celestial Colonnade, Cactus Preserve (new parse in r2106Line, fx r2208Plant, X = greatest commander MV); negatives Faerie Conclave, Blinkmoth Nexus. Sweep = v396, fingerprint 06dacb41 (0 lines), floor 96 KB. Left: "can block an additional creature" statics.
- 21:00Z batch 3 (R22-07 + R22-08 onto 524f0180): both auto-merged (FXH lines after r2102Officers / r2102Yard, distinct); node --check ok; combo-board at 300 passes; 13 files pass (r22-01/06/07/08, r21-05/06, r20-05, teach-ct49, review297, r5-02, r6-04, combo-more, builtin-rules); matrix-check --strict r22-07 7 cards, r22-08 6 cards, 0 gaps 0 warnings.
- 21:12Z GitHub engine green on 524f0180 (+ R22-06). Batch 2 worktree (524f0180): sweep = v396 (identical line), fingerprint 06dacb41 byte-identical.
- 21:12Z batch 3 worktree (de0d1017 = + R22-07, R22-08): sweep = v396 (identical), fingerprint 06dacb41 byte-identical. GitHub engine green on 012224de (batch 3).
- 21:01-21:12Z reports: R22-03 Complete f46b71f, R22-09 Complete fe09301, R22-02 Complete a8d3c79, R22-04 Complete 23e22c1 (each engine green on its head; each reports sweep = v396 and fingerprint 06dacb41, 0 lines; stack floor ~94-96 KB). Details in each docs/agents/R22-0N.md.
- Batch 4 (local, merged in order R22-04 -> R22-03 -> R22-02 -> R22-09; all auto-merged): node --check sim.js / decide.js ok; combo-board at --stack-size=300 passes; 31 files pass (r22-01..04/06..09, r21-01..07, r20-10, r18-06, r17-01, r16-01, r15-03, teach-381, teach-ct61, oracle-probe, r8-08, r9-06, rules-batch16/29, combo-more, builtin-rules; oracle-probe-decks / decks2 87 / 90 s loaded, already known slow). Hand checks still to do: castScore xt block (R22-03) vs xAutoCap 'cand' (R22-04); castCard00 / fireCastTriggers / acting (R22-02) vs R22-05; matrix-check --strict on r22-02/03/04 after merge; batch-4 worktree sweep / fingerprint; probe 'after'.

- 00:02Z the owner's pause reached INT-R22 (relayed; MAIN 12 confirmed at 00:03Z); batch 4 pushed, state written (section "Pause" below). R22-05 reported Complete 2a70fd71 at 00:02Z.
- 00:53Z MAIN 12: resume to finish round 22 only (the owner ~00:15Z: "finish all outstanding work and then pause"). Batch 4's engine run (076868d3) had been cancelled by the pause note push: it was re-run with batch 5.
- 00:55Z batch 5: R22-05 2a70fd71 merged (auto-merge; lockLegalCtr / R22-06 checked by R22-05 and again here); the two r22-06 Dromoka's Command checks its fix made stale updated IN THE MERGE COMMIT (seated sequence now mode>target>target; 'Cancel step 3' replaced by "no target asked after the resolve prompt"): behaviour change correct (no resolution-time target, 601.2c). Live Version 401 (03f8dc5b: Policy lab, mini games / deck ratings, UI; sim.js one line) merged clean. node --check ok; combo-board at --stack-size=300 passes; 34 files pass (r22-01..09, r21-01..07, r20-02/03/04/05/10, r19-03, r18-01/06, r17-01/05, r16-01/05, r15-08, teach-ct49, review297, combo-more, builtin-rules, whatsnew); matrix-check --strict r22-02 4, r22-03 6, r22-04 9, r22-05 10, r22-06 7, r22-07 7, r22-08 6 cards: 0 gaps 0 warnings (QNA incl.).
- 01:05Z batch-5 worktree (c949923f) vs live v401 worktree (03f8dc5b): sweep identical (bad 0, 3213 turns, 10739 questions, every kind = v396), fingerprint 06dacb41 byte-identical on both (= v396): the union of reported lines is 0 and so is the merge.
- 01:12Z GitHub engine green on c949923f (batch 5 = all nine areas + live v401; all 4 shards). tests/timings.json: a full refresh from run 47590388652 balanced the shards at 1334-1339 s, but live v402 (TEST-SLIM) then refreshed timings for its slimmed suite, so the branch keeps live's file and adds only the nine r22-0N entries (r22-01 36.6 s in CI: the child process at two stack sizes; under the 60 s limit).
- 01:20Z probe like with like (before = worktree live v401 03f8dc5b, after = worktree c949923f, both with the final oracle-probe.js incl. R22-09; --all-cards 4 shards): problem cards 3022 -> 3014; IGNORED 1681 -> 1674, WAIT 3407 -> 3409, NOOP 208, SILENT 309, PARTIAL 748, COND 8 unchanged. 9 cards better: Ambulatory Reactor, Hugh, Kai Winn, Scotty (R22-02), Deepfire Elemental, Geth, Gorilla Shaman, Lazotep Quarry (R22-04), Cactus Preserve (R22-08). 1 card listed newly: Rydia, Summoner of Mist, PROBE-LIMIT "no card in the graveyard to target": R22-04 now refuses the {X} ability with no legal Saga (before, the generic famGy ran with an empty target sheet): a probe-board item, its r22-04 checks prove the ability. The probe tool's own effect (old -> new tool on v396): problem cards 3284 -> 3022 (R22-09). Modal-at-cast (R22-05) and the autopilot uses (R22-03) do not move probe verdicts (the probe forces or answers by default); their tests prove them.
- tests/README.md rows r22-01..09; What's new v404 (live 403 + 1; renumbered twice as live moved to v402 and v403 during the final batch); whatsnew, tutorial, whatsnew-cards UI pass.

## Final state
- claude/merge-r22: Version 396 (0e5bfd48) + CLAUDE.md round-21 rules + R22-01 4077f5f, R22-06 02b9ef9, R22-07 bb2eae5, R22-08 7953074, R22-04 23e22c1, R22-03 f46b71f, R22-02 a8d3c79, R22-09 fe09301, R22-05 2a70fd71 (+ two r22-06 checks updated at merge) + live v401 + live v402 (TEST-SLIM, mini games; timings.json: live's file + r22-01..09 entries from run 47590388652) + live v403 (Mini Games tab name) + What's new v404 + tests/README.md rows + tests/timings.json + docs/agents/R22-BRIEFS.md + this note. Code head c949923f green; the final batch (README / What's new / timings / note) gets its own engine run before the PR.
- The round's draft PR is opened by INT-R22 into claude/visual-goldfish-calculator-1ztks5; no merge into the default branch. If live moves before MAIN merges, MAIN asks INT-R22 to merge live and wait for "engine" again.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r22-01-stack | 4077f5f | r22-01 4 | applyEffectsRaw cases -> fxc_<type> helpers + FXH Map; stack floor ~980 -> ~95 KB |
| claude/r22-06-counters | 02b9ef9 | r22-06 127 | r22Any; fxc_counters; parse line ~869, lockLegalCtr, doubleThen named |
| claude/r22-07-adventure3 | bb2eae5 | r22-07 77 | dead a.adventure code removed; afterBlocks blkSeq named |
| claude/r22-08-blocktime2 | 7953074 | r22-08 72 | r2208Lands in r2106BlockAbs; Cactus Preserve parse |
| claude/r22-04-xgate | 23e22c1 | r22-04 117 | xCand / xAuto 'cand'; abilityList why chain, useAbilities0, r608NoTarget, decide.js named |
| claude/r22-03-autopilot | f46b71f | r22-03 78 | abilityGate, r2101Line autoGate, useAbilities0, untapStep, castScore xt named; r21-02 / r21-03 checks updated |
| claude/r22-02-trk | a8d3c79 | r22-02 55 | many one-line touches named (manaUnits, castCard00 beam, yardCastable0, replicate lines, acting) |
| claude/r22-09-probe | fe09301 | r22-09 22 | tools only; r16-01 one expected string |
| claude/r22-05-modal5 | 2a70fd71 | r22-05 116 | CAST_LOCK 'modal' && !random; tryCounter0; copySpell, fxc_fight named; r22-06 two checks updated at merge |
| live | v401 03f8dc5b | | Policy lab, mini games, ratings; sim.js 1 line |
No R22_STRICT gate reached the branch.

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); each ok names its check (VERBOSE=1); matrix-check --strict 0 gaps 0 warnings on r22-02..08, re-run on the merge
- R22-02 Hugh, Kai Winn, Scotty: ok in all six. Ambulatory Reactor: ok in five, Remote n/a (no question reaches a seat). Guidance Failure: already ok in r17-01 (no change).
- R22-03 Gwyndala, Starfleet Academy, Spot, Lwaxana Troi, March of Otherworldly Light: ok in all six. Photosynthetic Physician: ok in five, Remote n/a (no question).
- R22-04 Rydia, Geth, Gorilla Shaman, Deepfire Elemental, Lazotep Quarry, Osgir, Lazav, Profane Command, Kozilek's Command: ok in all six.
- R22-05 Austere Command, Sheoldred's Edict, Crux of Fate, Akroma's Will, Farewell, Dromoka's Command, Felidar Retreat, Cryptic Command, Summon: Magus Sisters, Reverberate: ok in all six.
- R22-06 Culber and Stamets, Kenrith, Bristly Bill, Ivy Lane Denizen, Quandrix Command, Inscription of Abundance, Dromoka's Command: ok in all six.
- R22-07 Moonshae Pixie, Sea Hag, Illithid Harvester, Elusive Otter: ok in all six; Fang Dragon, Hezrou, Karvanista: ok in five, Remote n/a (no question).
- R22-08 Stirring Wildwood, Cactus Preserve, Restless Anchorage, Celestial Colonnade (+ negatives Faerie Conclave, Blinkmoth Nexus): ok in all six (no Cancel inside combat; "Not now" declines).
- R22-01 and R22-09: n/a (no card behaviour change; sweep / fingerprint / suite are the proof).

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD |
|---|---|---|
| R22-01 | 25,412 | 1.06 |
| R22-02 | 81,329 | 4.31 |
| R22-03 | 66,309 | 3.80 |
| R22-04 | 114,331 | 4.95 |
| R22-05 | 89,401 | 5.48 |
| R22-06 | 38,510 | 1.93 |
| R22-07 | 57,126 | 2.84 |
| R22-08 | 32,062 | 1.51 |
| R22-09 | 51,694 | 2.85 |
| Work total (9 sessions) | 556,174 | 28.73 |
| INT-R22 (Opus medium, at 00:55Z) | ~60,000 | ~11.4 |
Round 21: work $34.30 (7 sessions). Round 22: work $28.73 (9 sessions, avg $3.19); wall time 20:19Z -> ~21:15Z for all nine reports (56 min), then the owner's pause (21:04Z -> 00:53Z), finish ~01:15Z.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 23): the round-22 after-action review
### Planned vs happened
- Planned: R22-01 stack headroom first and alone, then R22-02..08 in parallel; area 9 (probe) added at 20:22Z (owner approved). Happened: all nine Complete and merged; nine reports in 56 minutes (R22-01 in 15). Sweep and fingerprint identical to v396 through every batch (no autopilot game changed in the built-in decks: the new autopilot uses touch cards no built-in deck plays). 55 cards taught or re-proven, a structural engine fix (stack floor ~980 -> ~95 KB), every modal spell now chooses at cast, and the probe sees turn / ask / counter changes (problem cards 3284 -> 3022 with the same engine).
- What worked: R22-01 as an AST-driven, verbatim move (no body rewritten, every break translated) made a 1050-case change provably neutral (sweep / fingerprint byte-identical) in 15 minutes; re-anchoring the wave briefs on the FXH table BEFORE wave 2 started gave zero merge conflicts across eight sim.js branches; R22-09's early first deliverable let MAIN see the probe's value before it was built, and it found a real engine gap.
- What went wrong: (1) the owner's pause arrived while INT-R22's worker was restarted (21:15Z -> 00:02Z): batch 4 was merged locally but its engine run was cancelled by the pause-note push, so the code head had no green until batch 5 (a notes push cancels the running code run even though notes skip the shards). (2) R22-05's correct fix made two R22-06 checks stale (both edited the Dromoka's Command path): the later branch's red was another branch's test, fixed at merge. (3) The seven-day usage warning showed on several sessions (allowed_warning); no session stopped.

### Plain count left (known issues after round 22)
- Engine gaps the probe now names: Aether Snap removes no counters; no move-counter ability (Nesting Grounds, Resourceful Defense); sorcery-speed gates are invisible to any probe snap (a legality scene is needed).
- Modal: Summon: Magus Sisters' rolled mode's target at resolution (check the FF release notes); Will cards via willModes, Confluences (except Mystic), pawprint modes still choose at resolution (not type 'modal'); a copy of a spell with no lock (no opponent) re-chooses.
- X: Kozilek's Command mode 4 (exile up to X cards from graveyards) unparsed, scry X not offered; autopilot uses Lazotep Quarry only when it can pay X+2 without the Quarry; decide.js dedupes identical cards on a target sheet (two Sol Rings = one choice).
- Star Trek: Kai Winn does not trigger on mana abilities (not 'activate' events); Scotty does not beam {X} spells; restricted mana pays only the "Equip a creature" menu line among menu abilities.
- Counters: 46 of 53 "+1/+1 counter on target creature" cards share the parse without per-card rows; the -1/-1 'foe' path not spot-checked.
- Adventure: Virtue of Knowledge, Decadent Dragon, Spellscorn Coven unread.
- Block-time: "can block an additional creature" statics; ground-attacker animation to block (deliberately not done).
- Lwaxana's {2},{T} gate still needs an opponent (Practice can't use it).
- Test infra: oracle-probe-decks / decks2 run 87 / 90 s loaded (over the 60 s budget; split or trim).

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Counter manipulation | Aether Snap (remove all counters), Nesting Grounds / Resourceful Defense (move counters), then ~5 more "remove / move a counter" cards the R22-09 counters scene flags | own block + FXH lines; addCounters named | real engine gaps the new probe found | A |
| 2 | Modal part 6 | Will cards (willModes), Confluences, pawprint modes choose at cast; Magus Sisters roll timing (release notes); copy of an unlocked spell | lockTargets / CAST_LOCK / fxc_modal (owner) | R22-05 leftovers; finishes "every mode at cast" | A |
| 3 | X part 3 | Kozilek's Command mode 4 + scry X, decide.js duplicate-card dedupe (two Sol Rings), Lazotep Quarry autopilot | 'x' sheet, xAutoCap, decide.js target dedupe (owner) | R22-04 leftovers; the dedupe is a seated-person rules gap | A |
| 4 | Star Trek part 5 | Kai Winn on mana abilities, Scotty with {X} spells, restricted mana on every menu ability (payWhy) | manaUnits / payWhy (named), own block | R22-02 leftovers | A |
| 5 | Legality probe scene | a probe scene that asks "can this be cast / activated now?" for sorcery-speed gates and casting restrictions (R18-06 / R19-04 style) | tools/engine/oracle-probe.js (owner) | the one timing class the probe still can't see | A (tools only, any order) |
| 6 | Counters part 2 | per-card rows for the most-used of the 46 shared "+1/+1 counter on target creature" cards; the -1/-1 'foe' path | fxc_counters (owner) | coverage of R22-06's engine-wide change | A |
| 7 | Adventure part 4 | Virtue of Knowledge (copy target ability), Decadent Dragon (exile face down, play them), Spellscorn Coven (return target spell) | adventure block (owner) | the last unread halves | A |
| 8 | Block-time part 3 | "can block an additional creature" statics in the autopilot's block plan; Lwaxana's gate in Practice | r2106BlockAbs (owner), abilityGate (named) | R22-08 stretch | A (small) |
| 9 | Test infra | split or trim oracle-probe-decks / decks2 (87 / 90 s); refresh tests/timings.json after the merge | tests/engine/oracle-probe-decks*.test.js, tests/timings.json | two files over the 60 s budget | A (tests only) |
| 10 | Teach queue / new sets (MAIN) | Teach requests and preview sets as they arrive | per issue | owner's rule: Teach first | MAIN |
Hot-spot owners for round 23: area 1 owns its own block and any new counter fx; area 2 owns lockTargets / CAST_LOCK / lockAbilityFx / fxc_modal / tryCounter0; area 3 owns the 'x' sheet, xAutoCap and decide.js's target-sheet dedupe; area 4 names every manaUnits / payWhy line; area 5 owns oracle-probe.js; area 6 owns fxc_counters; area 7 the adventure block; area 8 r2106BlockAbs. New fx: a helper + one FXH line at a named table anchor (R22-01's table).

### Session plan for round 23
- Areas 1-8 in parallel (8 Sonnet medium sessions, one area each; areas 5 and 9 can share one tools/tests session), all from the live head; no "first and alone" area this time (no structural change planned). One Opus medium compile session. Expect about $28-32 at round-22 rates (~$3.20 per area).

### Process changes learned while merging (round 22)
(a) A pause or hand-over note pushed while a code run is in progress cancels that run: the compile session pushes notes only after the running "engine" finishes, and its PAUSED note names the last code commit that has a green run.
(b) When two areas both edit one card's path (here Dromoka's Command: R22-05 timing, R22-06 targets), the brief names the card in both, the later-merging test is updated in the merge commit, and the merge commit message says which checks changed and why.
(c) A layout change everyone builds on (R22-01's FXH table) is followed by re-anchoring the briefs before the dependent sessions start: zero conflicts across eight sim.js branches this round; keep "first and alone" for any structural area.
(d) A tools area that changes the probe sends an early "what it can measure" report before building (R22-09): MAIN sees the value early and the report doubles as the next round's gap list.

## Pause (2026-12-06 00:02Z -> 00:53Z)
The owner's pause ("pause everything after merge is complete", 2026-12-05 21:04Z) reached INT-R22 at 00:02Z via session_01K5kL4WRkZjCRxJuyC8XbrN (MAIN 12 told). INT-R22 was restarted between ~21:15Z and 00:02Z and saw it only then.
Where round 22 stands:
- claude/merge-r22 = v396 + R22-01, 06, 07, 08 (engine green on 012224de) + R22-04, 03, 02, 09 (batch 4, merged and passing locally; pushed with this note, so GitHub runs "engine" on it).
- R22-05 (modal part 5, session_01K5kL4Zux3ZwDn5UYB2twRA): reported Complete at 00:02Z, code head 2a70fd71 (+ notes c997ce5), NOT merged (pause). Every modal spell / ability now chooses modes and targets at cast (CAST_LOCK 'modal' && !random; 43 spell + 38 ability fx moved, 13 in built-in decks), Cryptic counter-path target at cast, copies keep modes (no dilemma), Dromoka's Command's resolution-time target removed. Its engine is red ONLY on two r22-06.test.js checks its fix made stale (Dromoka seated sequence now pay>mode>target>target>resolve; 'Cancel step 3' gone): INT-R22 updates those two checks at merge (behaviour change is correct). Sweep / fingerprint = base (0 lines), floor ~96 KB, matrix-check --strict 10 cards 0 warnings (card names on the command line: 'Summon: Magus Sisters').
- Live moved to Version 401 (03f8dc5b); not merged into claude/merge-r22.
- Not done yet: batch-4 hand checks and worktree sweep / fingerprint (above), R22-05 merge, live v401 merge, probe 'after', tests/README.md rows, What's new entry, tests/timings.json check, RECOMMENDATIONS, the round PR, the report to MAIN 12.
- Sessions still open, idle (MAIN 12: do not archive during the pause): R22-02, 03, 04, 05, 07, 08, 09.
Exact next action on resume: read "engine" on the batch-4 head 076868d3; merge R22-05 2a70fd71 (fix the two stale r22-06 Dromoka checks in the merge commit) and live v401; run the batch worktree sweep / fingerprint and the probe 'after'; then README rows, What's new, note, PR.
