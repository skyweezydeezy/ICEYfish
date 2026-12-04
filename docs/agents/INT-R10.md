# INT-R10: round-10 integration (compile and test)

Role: TASK session, integration for round 10 (INT-R10). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r10`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 69aa1911 (Version 337).
Plan: docs/agents/INT-R9.md "Recommendations for round 10" (areas 1-6, lean six-session plan, process changes a-h).
Owner: "go" (round 10). Weekly usage limit near: lean round, no part 2s, no new scope; leftovers go to round 11.

## Job
Merge the round-10 branches (`claude/r10-NN-<area>`, from v337; tests `tests/engine/r10-NN.test.js`; notes `docs/agents/r10-NN.md`) at their REPORTED commits
in dependency order (R10-01 before R10-03). Per batch, from a git worktree at the batch commit: merged test files + neighbours;
`node tests/run.js fastest-duel`; `node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js <worktree> <out> --olog`
diffed per line vs the union of reported lines; GitHub "engine" on the pushed head (no push while a run for the branch is running).
Every ok matrix cell names its check; gaps go back (test-only); tools/matrix-check.js on each test file once R10-06 is merged. INT-R10 writes the tests/README.md rows.
Merge live in whenever a new Version goes live. A work session is archived only after the combined run on its branch is green.
At the end: `node tools/engine/probe-slices.js` on the final branch for round 11. One branch to MAIN; no PR, no merge into the default branch.

## Roster
All six started by MAIN 8 from v337. No wave B. Hot spots: tryCounter0/copyRespond = R10-01; copySpell/copyToken = R10-03; fxValue fight line, fightPair/fightSeats = R10-02; castCard0 wrapper = R10-04; sagaChapter1 named.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R10-01 | session_01K5kL4Xd7UANgm5uKCjq83W | claude/r10-01-stack7 | stack part 7; merge before R10-03 | started |
| R10-02 | session_01K5kL4ZWNU67vfHXp7rc8kZ | claude/r10-02-podreach4 | Pod reach part 4 | started |
| R10-03 | session_01K5kL4VdUywmHpdHX93co1z | claude/r10-03-copy3 | copy part 3 | started |
| R10-04 | session_01K5kL4WR87jp8SjFJssDUkZ | claude/r10-04-costs3 | costs part 3 | started |
| R10-05 | session_01K5kL4W7YwLoWQGKDvdmCMt | claude/r10-05-damage5 | damage part 5 | started |
| R10-06 | session_01K5kL4WXb3vhLuxHtoiZZPQ | claude/r10-06-probe | probe part 5 + tools/matrix-check.js (Sonnet low) | started |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r10-06-probe | d046d1b | r10-06 16 | clean; tool + docs/coverage only (oracle-probe hand scene, probe-slices --title/--cols, tools/matrix-check.js); engine untouched, fingerprint not affected |
| claude/r10-05-damage5 | 36e52873 | r10-05 112 | clean; pumpOne addType, r1005Adapt, Kenrith line; fingerprint unchanged |
| claude/r10-01-stack7 | b007863f | r10-01 86 | clean; r901Copyable R10_TGT, tryCounter0 olDone, lookBfX, landAny, kickValue, Meddler stun, yardTrig log; fingerprint unchanged |
| claude/r10-03-copy3 | 0208ecf6 | r10-03 320 | clean; stackResponses respondCopy, copyBackTheirs, spellCtrlDmg, paradigmStep (beginTurn0 one line), copySpell for copyNext; fingerprint pod 6, match 7, match 8, gf zimone |
| claude/r10-02-podreach4 | b1bcd32 | r10-02 118 | ONE conflict (instant/sorcery parse lines vs R10-03), kept both; dealToOpp ledger, theoDup, piles, brawl, fxValue selfFight scans fightSeats; fingerprint pod 4, pod 6 |
| claude/r10-03-copy3 (gap fix) | 0d91f328 | r10-03 326 | clean; test-only |
| claude/r10-02-podreach4 (gap fix) | 26d0fc9 | r10-02 120 | clean; test-only |
| claude/r10-04-costs3 | 04b54b34 | r10-04 95 | clean; castCard0 wrapper g._casting after success, effectiveCost bluePitch, plumbSac, phaseOutX, equip.life, cantBlockTurn, energyActAuto; edits rules-batch14 (one check); fingerprint unchanged |

## Test status
Log:
- 02:34Z started. Base v337 (69aa1911); baseline sweep and fingerprint running in a worktree.
- 02:36Z baseline (worktree 69aa191): every-default-sweep bad 0 (3228 turns, 10846 questions); fingerprint e399106b1daad6a7f27933f1ea8c1141 (= merge-r9 final).
- 02:35Z roster from MAIN 8 (six sessions, all from v337, briefed with their PROBE-R9-SLICES slice and hot-spot owners).
- 02:38Z R10-03 heads-up: one line in beginTurn0 (`paradigmStep(g, ev);` before eachTrigger main), a stackResponses branch (autopilot copies their spell), new fx copyBackTheirs; no copyRespond/tryCounter0 edits. No objection; stackResponses note forwarded to R10-01. Hand-check beginTurn0 + stackResponses at merge.
- 02:46Z R10-06 Complete d046d1b (CI green; 16 checks; tool only). Probe v337 old tool -> new tool: open 5533 -> 5491, NOOP 547 -> 506, SILENT 236, EXECUTED(scene) 582 -> 624. Still open: Hydroelectric Specimen NOOP, Wyll's Reversal SILENT, Stifle / Deflecting Swat, Rishkar's draw line. Merged 02:47Z (dfaba79), clean; r10-06, r9-02, r7-10 pass.
- 02:49Z R10-05 Complete 36e52873 (CI green; 112 checks; fingerprint 0 lines). Enter the Avatar State (pumpOne f.addType), Selective Adaptation (new fx r1005Adapt), Kenrith "all creatures gain" reaches every seat; Courageous Resolve "can't win" already enforced (test-proven). Merged 02:51Z (1c3ceaf), clean. Matrix read by hand (matrix-check misses its mx()/remChk() template labels): each card has Practice + 'Goldfish (G.simulate, 40 games)' + mx Duel auto / Duel seated / Pod auto / Pod seated / Remote + remChk Remote; Courageous Resolve's mx Remote n/a with reason plus its own remChk. Accepted.
- Batch 1 (+R10-06, R10-05): 18 files pass (r10-05 112, r9-06, r9-03, r8-08, r6-06, combat*, builtin-rules, decisions, autopilot-1..3, pod, pod-target, fastest-duel 10/10). Sweep (worktree f19e7fd): bad 0 (3228 turns, 10846 questions); fingerprint e399106b unchanged = union of reported lines (R10-05 0, R10-06 tool).
- GitHub on 0ad46cc (R10-06): engine success 02:53Z. R10-06 archived (combined run green).
- 02:54Z pushed b9ab72b (batch 1). R10-06 usage at archive: $0.83, 15,224 out, 3.67M cache read, 145k context (Sonnet low; seven_day allowed_warning).
- 02:54Z R10-01 Complete b007863f (CI green; 86 checks; fingerprint 0 lines). Return the Favor copies a targeted ability (R10_TGT, new-target sheet); tryCounter0 olDone accepts spree / "When you cast this spell, counter" (Coatl, Three Steps Ahead); Genesis Hydra fx lookBfX; Sowing Mycospawn kicked land exile (removal what 'landAny', kickValue term, kickAsk); Petrifying Meddler stun on a target (was on itself); Skyfire Phoenix logs its line. Merged 02:56Z (fa25285), clean (sim.js auto-merged). Only R10-01 edits tryCounter0 / copyRespond so far. Matrix read from the test's own output (template labels): every card has [practice] or 'Practice', [goldfish scene] or the deck run, [auto0]/[auto1], [seat], [pod]+[podseat], '<card> ... Remote'. Three Steps Ahead / Coatl Practice/Goldfish n/a (need a foe spell; deck run no crash). Skyfire Phoenix Goldfish = shared deck run + own [practice]: accepted (round-9 rule). Accepted.
- Batch 2 (+R10-01): 23 files pass (r10-01 86, r10-05, r9-01/03/05, r8-01/03, wk-hn, fam-2, stack, trigger-stack, keyword-mechanics, builtin-rules, decisions, autopilot-1..3, fastest-duel 10/10).
- 02:56Z R10-03 Complete 0208ecf6 (CI green; 320 checks). Probe NOOPs were mostly probe scenes (no spell on the stack). Fixes: the autopilot copies THEIR spell (stackResponses respondCopy branch); Narset's Reversal fx copyBackTheirs (g.lastCopyOf); Refuse // Cooperate (aftermath half, fx spellCtrlDmg); Paradigm (a.paradigm, paradigmStep in beginTurn0); Storm King's Thunder through copySpell; Elminster "up to one" decline. Fingerprint e399106b -> 0eb48164: pod 6, match 7, match 8, gf zimone (copyNext copies now through copySpell, so magecraft sees them). Merged 02:58Z (2b4cd0b), clean (sim.js auto-merged). Hand-checked: beginTurn0 one line (paradigmStep before eachTrigger main); stackResponses new block above R10-01's Return the Favor block, separate; copyRespond / tryCounter0 untouched by R10-03.
- 02:58Z gaps sent to R10-03 (test-only): Season of Weaving Remote not run (the harness logs per-device questions); Elminster's Simulacrum Remote log shows only '1:counter' (the "up to one" sheet is not proven to reach the controller's device).
- Batch 3 (+R10-03): 23 files pass (r10-03 320, r10-01, r4-06/07, r8-01/03/06, r9-01/03/04, t146-c-copy, fix-deckabilities-copy, r7-08, combo-play, combo-board, builtin-rules, rules-batch10/73, decisions, fastest-duel 10/10).
- Batch 2 sweep (worktree fa25285): bad 0 (3228 turns, 10846 questions); fingerprint e399106b unchanged = R10-01's 0 lines.
- GitHub on b9ab72b (batch 1: R10-06, R10-05): engine success 02:59Z. R10-05 archived (combined run green).
- 03:00Z pushed 628c37c (batches 2-3: R10-01, R10-03). R10-05 usage at archive: $1.63, 37,179 out, 7.78M cache read, 189k context.
- Batch 3 sweep (worktree 2b4cd0b): bad 0 (3228 turns, 10847 questions: +1 = R10-03's reported count). Fingerprint 0eb48164cfa00e61d13f8c51e68da39f; diff vs batch 2 line by line: exactly pod 6 (21/5/12/2 -> 22/5/11/2), match 7 (lifeB 15.225 -> 15.475), match 8 (17/23 -> 18/22), gf zimone = R10-03's reported union (all others 0).
- 03:02Z R10-02 Complete b1bcd32 (CI green; 118 checks; full local suite 621 files). Sandstone Oracle, Knollspine Dragon (dmgNote/dmgTo ledger in dealToOpp), Jeska's Will Pod target, Theoretical Duplication (match.theoDup in enterWithTriggers), Split the Spoils / Boneyard Parley (opponent piles), Tempt with Mayhem (respondCopy tempt, copyRespond untouched), Barroom Brawl (leftSeat, seatFight), Voracious Hydra selfFight scans fightSeats, Praetor's Grasp note pub text. Fingerprint e399106b -> ed6d1ce4 (vs base): pod 4 (life numbers), pod 6 (7.375 -> 7.325). Merged 03:05Z: ONE conflict in the instant/sorcery parse lines (R10-03 Refuse spellCtrlDmg + aftermath copy line vs R10-02's Pod-reach parse block): kept both; R10-03's copy line replaces the base copy line. fxValue: only R10-02 edited the selfFight line this round.
- Batch 4 (+R10-02): 19 files pass (r10-01/02/03/05, r9-03/06, r8-02/08, pod, pod-target, pod-rehearsal, priority-seats, builtin-rules, decisions, autopilot-1..3, t146-c-copy, fastest-duel 10/10). Tempt with Mayhem's respondCopy vs R10-03's new stackResponses branch: R10-02's 'Tempt with Mayhem Duel auto: ... Harmonize resolves' passes on the merged engine.
- 03:06Z gap sent to R10-02 (test-only): Split the Spoils and Boneyard Parley Remote logs show no pile question at seat 3's device ([0:resolve 3:counter 0:sacrifice 0:player]); Pod seated 'far seat 3 chooses the pile' logs [3 null].
- 03:04Z R10-03 gap fix 0d91f328 (test-only, CI green; r10-03 326). Season of Weaving Remote (seat 0/1): the controller's device gets the mode questions, copy-mode token on both. Elminster's Simulacrum Remote: 'target/copy' sheet reaches the controller's device only. Merged 03:07Z, clean; r10-03 326 pass.
- GitHub on 628c37c (batches 2-3: R10-01, R10-03): engine success 03:06Z. R10-01 archived (combined run green); R10-03 waits for a green run that holds its gap fix.
- 03:07Z pushed 50b1ad2 (batch 4: R10-02 + R10-03 gap fix). R10-01 usage at archive: $3.02, 54,785 out, 16.81M cache read, 260k context.
- Batch 4 sweep (worktree 1052c91): bad 0 (3228 turns, 10847 questions). Fingerprint 131569539d6b908c7a36cec63dfe0984; diff vs batch 3 line by line: exactly pod 4 (life 10.325/2.950 -> 10.425/3.100, mean 11.5750 -> 11.5500, as R10-02 reported) and pod 6 (one life field 6.525 -> 6.475: R10-03 moved it 7.375 -> 6.525, R10-02's -0.05 adds on top; winners identical) = union of reported lines.
- 03:08Z R10-04 Complete 04b54b34 (CI green; 95 checks; fingerprint 0 lines; full local suite 621 files; edits rules-batch14 one check: March of Swirling Mist "ok"). g._casting restored after a SUCCESSFUL cast too (castCard0 wrapper); Plumb the Forbidden (plumbSac, copies via fireCastTriggers inst._plumbN; copySpell untouched); March of Swirling Mist (a.bluePitch in effectiveCost, fx phaseOutX); My Precious (equip.life); Blood Aspirant can't block (cantBlockTurn in canBlock); Lim-Dûl's Vault autopilot life pay; Bespoke Battlewagon (energyActAuto).
- 03:11Z R10-02 gap fix 26d0fc9 (test-only, CI green; r10-02 120): Split the Spoils Remote asserts 3:mode (seat 3's device chooses the pile), Boneyard Parley Remote asserts 3:sacrifice (seat 3 separates); cards conserved. The engine routed both; the scenes had picked seat 1.
- 03:13Z merged R10-02 gap fix 26d0fc9 and R10-04 04b54b34: both clean. Hand-check: castCard0/castCard00, effectiveCost, r705Costs, canBlock, fireCastTriggers edited by R10-04 only (no other round-10 branch's hunks there).
- R10-04 matrix read (MATRIX=1 / VERBOSE=1 output): every card ok in Duel auto x2, Duel seated, Pod, Pod seated, Remote; Goldfish = '8 goldfish games finish' + the card's own [practice] scene; Practice n/a with reason for March of Swirling Mist (nothing to phase out; cast without error) and Blood Aspirant (no target). Remote logs show the questions at the controller's device (Plumb 0:sacrifice, March 0:x / 0:target, Vault 0:may, Blood Aspirant 0:target; Battlewagon asks none) though the checks assert state equality only. Accepted.
- Batch 5 (+R10-02 gap fix, R10-04): 45 files pass (r10-01..05, rules-batch14, r9-04, r5-01/02, r7-04, r8-04/05, spellslinger, wk-dg, teach-370, rules-batch2, fix-phylife, combat*, decisions, autopilot-1..3, builtin-rules, fastest-duel 10/10).
- GitHub on 50b1ad2 (batch 4: R10-02 b1bcd32 + R10-03 gap fix): engine success 03:13Z. R10-03 archived (its gap fix in a green combined run); R10-02 waits for its gap fix's run.
- 03:15Z R10-03 archived (combined run 50b1ad2 green). Usage: $3.17, 60,418 out, 17.13M cache read, 282k context. Pushed e147eba (batch 5). tests/README.md rows r10-01..r10-06 written.
