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
| R22-01 | session_01K5kL4YkxHcb1bJiTq9LZEC | claude/r22-01-stack | stack headroom | Integrated 4077f5f |
| R22-02 | session_01K5kL4XuELGLJVSiHrP683L | claude/r22-02-trk | Star Trek leftovers | Active |
| R22-03 | session_01K5kL4Yz2bJpsjWrbcbqV4i | claude/r22-03-autopilot | autopilot person-only abilities | Active |
| R22-04 | session_01K5kL4XbF6dLVqj8zaevmqc | claude/r22-04-xgate | X-gating part 2 | Active |
| R22-05 | session_01K5kL4Zux3ZwDn5UYB2twRA | claude/r22-05-modal5 | modal part 5 | Active |
| R22-06 | session_01K5kL4VR1Pr1KoHwoAm3y9o | claude/r22-06-counters | counters on any creature | Active |
| R22-07 | session_01K5kL4Yjn68tyVfDtiycB2C | claude/r22-07-adventure3 | adventure part 3 | Active |
| R22-08 | session_01K5kL4Zsi777SQUk7GfaunF | claude/r22-08-blocktime2 | block-time part 2 | Active |
| R22-09 | session_01K5kL4ZQzWZJXgYM77yJ5QQ | claude/r22-09-probe | probe part 10 (tools) | Active |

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

## PAUSED (2026-12-06 00:02Z)
The owner's pause ("pause everything after merge is complete", 2026-12-05 21:04Z) reached INT-R22 at 00:02Z via session_01K5kL4WRkZjCRxJuyC8XbrN (MAIN 12 told). INT-R22 was restarted between ~21:15Z and 00:02Z and saw it only then.
Where round 22 stands:
- claude/merge-r22 = v396 + R22-01, 06, 07, 08 (engine green on 012224de) + R22-04, 03, 02, 09 (batch 4, merged and passing locally; pushed with this note, so GitHub runs "engine" on it).
- R22-05 (modal part 5, session_01K5kL4Zux3ZwDn5UYB2twRA): has NOT reported to INT-R22; its branch claude/r22-05-modal5 is at 2a70fd71 (Dromoka's Command fix, merged claude/merge-r22 @ 524f0180). Not merged.
- Live moved to Version 401 (03f8dc5b); not merged into claude/merge-r22.
- Not done yet: batch-4 hand checks and worktree sweep / fingerprint (above), R22-05 merge, live v401 merge, probe 'after', tests/README.md rows, What's new entry, tests/timings.json check, RECOMMENDATIONS, the round PR, the report to MAIN 12.
- Sessions still open: R22-02, 03, 04, 07, 08, 09 (reported; to archive once batch 4's engine is green), R22-05 (working or stopped).
Exact next action on resume: wait for "engine" on the batch-4 head; get R22-05's report; merge it and live; run the batch worktree sweep / fingerprint and the probe 'after'; then README rows, What's new, note, PR.
