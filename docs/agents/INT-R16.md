# INT-R16: round-16 integration (compile and test)

Role: TASK session, integration for round 16 (INT-R16), Opus medium. Reports to MAIN 11 (session_01K5kL4VhLQxmDmpTcJzyqm6).
Branch: `claude/merge-r16`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ fa7072e8 (Version 374).
Plan: MAIN 11's round-16 mission (small, demand-driven) + docs/agents/INT-R15.md recommendations (trimmed to areas 1, 5, 6, 8 + Star Trek data). Briefs: docs/agents/R16-BRIEFS.md.

## MDMP (abbreviated)
- Mission: five Sonnet work sessions from v374 make Teach requests faster to scope, ask card choices at the right time and load the Star Trek cards; one branch claude/merge-r16 to MAIN 11.
- COAs: A tools only (A1, A6); B cards only (A5, A8, TRK); C all five in one wave with owned files. Wargame: A leaves known card issues open; B leaves Teach scoping manual; C risks sim.js overlap between A5 and A8 only (separate blocks, A5 owns CAST_LOCK) and new-card-test.js between A6 and A1 (A1 only calls it). Chosen: C.
- Merge order: A6 -> A1; A5 -> A8; TRK any time.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R16-01 | session_01K5kL4V9ZiXuozcpRWGheKv | claude/r16-01-teach | A1 Teach pipeline part 2 (tool) | Verified 06888a2, archived |
| R16-05 | session_01K5kL4Y3HH2MeegLQP98TKq | claude/r16-05-locks | A5 resolution-time picks | Verified 16bca0b8 + 32a115dd, archived |
| R16-06 | session_01K5kL4VAodZj7tNJN4Dch5j | claude/r16-06-scaffold | A6 scaffold coverage (tool) | Verified c71aa337, archived |
| R16-08 | session_01K5kL4Y34NpNZhDYH9Unf6m | claude/r16-08-leftovers | A8 round-15 card leftovers | Verified edd78ae, archived |
| R16-TRK | session_01K5kL4ZSMN7gzixCXvUTCYu | claude/r16-trk | Star Trek data import | Verified bb1259fd, archived |

## Test status
- 09:53Z all five started (Sonnet medium) from claude/merge-r16 @ 6d548ea4 (= v374 fa7072e8 + briefs). Baseline sweep + fingerprint running in a worktree at fa7072e8.
- 09:59Z v374 baseline (worktree fa7072e8): fingerprint 8ea75ef0a10c84c5d4386054308a7600 (= v368); sweep bad 0, 3213 turns, 10735 questions: counter 2081, resolve 2072, pay 1797, priority 1619, may 590, target 564, color 389, search 329, discard 290, protect 182, arrange 169, explore 124, x 98, mode 97, instant 86, shock 68, tax 44, sacrifice 43, ringbearer 39, imprint 28, land 12, tribe 9, player 3, combo 2.
- 09:55Z MAIN 11: Nauctis preview data is committed after all (PR #435, nau.json 7 cards + index entry, r15-06 fix) -> Version 375, which also carries the v374 What's new line. R16-TRK told to merge live first and keep the nau entry.
- 10:03Z R16-01 Complete 06888a2 (engine green): teach-probe path tested with mock events (#405/#411/#422/#423, unknown, gap, null body, non-Teach, edit); teach-comment.js hardened (paged comments, edits only the bot's own marker comment, clip < 65536, repo '..' refused); NEW tools/engine/teach-group.js (issues -> mechanic groups -> one suggested session each, --skeleton DIR); comment ends with the new-card-test.js start command; skeletonFor() uses new-card-test.js CLI only (no new export). r16-01 34. Merged out of order (tool only, no new-card-test.js edit): r16-01 34/34, r15-03 31/31; re-run r16-01 after R16-06. Proposed CLAUDE.md Teach-triage line: in the report to MAIN.
- 10:05Z live Version 375 (0f2058f0: nau.json preview data, r15-06 isolation, What's new v374) merged into merge-r16 (83bf7bf5); r15-06, sets 665 pass. v375 re-baseline running (worktree 0f2058f0). PR #436 (nac/mdd/mdc/pw27 preview sets) -> v376 soon; R16-TRK told to merge live and keep every preview:true entry.
- 10:07Z R16-06 Complete c71aa337 (engine green): new-card-test.js multi-step ('[Duel seated] sequence', 'Cancel step K', '[Remote sN step K kind]') and hidden-info ('[Remote hidden sN]', remote() r.shown[device]) skeletons, mkRemote hand-copy fix (new files only); matrix-check SEAT1 / WEAKP warnings (exit code only with --strict). r16-06 27 (Charming Prince, Demonic Tutor; 0 gaps 0 warnings). Flags on r13-r15 files: SEAT1 11 cards, WEAKP 10 cards (docs/agents/R16-06.md; next round). Merged: r16-06 27, r16-01 34 (after A6: skeleton path still passes), r15-04 20, r15-03 31.
- 10:09Z v375 baseline (worktree 0f2058f0): fingerprint 8ea75ef0 byte-identical to v374; sweep identical (bad 0, 3213 / 10735, every kind). The preview data moves no game.
- 10:08Z engine on b85a984c showed failure = all shards CANCELLED by INT-R16's next push (8c75a19f) while it ran (round-6 rule broken by INT-R16; no real failure). No push until the 8c75a19f run completes.
- 10:11Z R16-TRK Complete bb1259fd (engine + windows green; base 6d548ea): trk.json 23 -> 311 (294 originals, 17 pointers), trc.json 7 -> 336 (173 / 163); reprint pointers in 5dn, big, dom, fut, rav, soc; only the 8 gaining set files kept, index.json / SETS.md rows for those 8 from the tool's output. card-verdicts on 467 original Star Trek cards: ok 175 / gap 200 / unmeasured 92 (Teach backlog by mechanic in docs/agents/R16-TRK.md). Sweep / fingerprint = baseline (reported, 0 lines). Merged: clean (index.json kept v375's nau entry). Combined: r16-trk 10, sets 665, r15-06, builtin-decks* (8 files), oracle-probe-decks 2 (57 s), -decks2 2 (63 s, loaded 4-parallel run; judge alone).
- 10:20Z GitHub engine green on 8c75a19f (v375 + R16-01 + R16-06). R16-01 and R16-06 archived.
- 10:18Z R16-08 Complete edd78ae (engine green): Wear Down gift promised at cast before the targets (Pod: player:gift sheet; declined gift = one target sheet; Cancel), Marionette Master triggers per artifact when it dies in the same sweep (603.10a look-back), Spectacular Spider-Man's {1}, sacrifice save (autopilot + 'protect' response), Luna's six by a seated person (vote/luna, default = autopilot's six), Anypony help-pay 'may' sheet for a seated opponent (autopilot foes never help), Discord's pool named in the log (g.r1608Named). r16-08 95; r15-02 2 pins updated. CAST_LOCK: one line in its own block. Unowned lines: artYard, leavePerm0, flushLeaves, protectAll / protectOne, selflessSave, activated-ability loop + abilityList (helpPay). Fingerprint / sweep = baseline (0 lines).
- 10:20Z R16-05 Complete 16bca0b8 (engine green): Life from the Loam lands, Soul's Fire Pod seat, Fluttershy stare -> cast / activation (Cancel); Rarity toy = a cost chosen at activation; Comet Storm lock {cs,kicks,x,ts}; Kogla / Apex fight sheet optional (already trigger-time); Starfall's returned card stays at resolution (no 'target': correct). 2 CAST_LOCK lines in its own block; decide what 'landsToHand'; 'r1502Stare' / 'fought' optional. r16-05 135. Fingerprint / sweep = baseline (0 lines). Known: gift spells other than Wear Down promise at resolution; Comet Storm cost step one pool; Apex Enrage; older r15-08 / r14-03 'in response' checks that mutate inside the answer callback are vacuous.
- 10:21Z trial merge (worktree, A5 then A8) = merge-r16 tree for goldfish/tests/tools: clean; functions both touch checked by hand (Comet Storm lines 11161-11169 A5 only; giftOnly removal line A8; r1502Flutter A5 vs r1502Discord / Luna A8; CAST_LOCK lines in two separate blocks; CAST_LOCK.some is evaluated at call time, so R16-05's lines after lockableBase are fine). 14 files pass (r16-05 135, r16-08 95, r15-02/05/07/08, rules-batch13, teach-ct52f, r14-02/03/07/09, r13-09, fastest-duel). matrix-check 0 gaps on r16-05 (8 cards), r16-08 (5), r15-02/05/07/08; WEAKP on r16-05 Soul's Fire / Comet Storm Practice (no-crash only): R16-05 asked to strengthen (test-only follow-up). Sweep bad 0, 3213 / 10735, every kind = baseline; fingerprint 8ea75ef0 byte-identical = union (every branch 0 lines).
- 10:24Z engine green on eeeccb04 (+ R16-TRK). R16-TRK archived.
- 10:25Z probe, like with like (oracle-probe.js unchanged this round, so before = worktree 0f2058f0 = v375 as is; after = worktree 927b37e4; --all-cards, 4 shards each): before 7427 cards, after 7877 (+450 Star Trek / TRC, 0 dropped). On the 7427 common cards NOT ONE verdict changed (every verdict count equal; no card's SILENT / NOOP / PARTIAL count moved): round 16's card work changed WHEN a choice is asked and WHO answers it (cast-time locks, seated / Pod sheets), which the probe's snap does not see; R16-05 / R16-08 prove it in their own six-mode tests. Whole database after: open lines 5061 -> 5410, open cards 3746 -> 4037, SILENT 151 -> 186, NOOP 148 -> 163, all from the new Star Trek cards. docs/coverage/PROBE-R16-FINAL-SLICES.md.
- 10:27Z live Version 376 (5df54678: nac / mdd / mdc / pw27 preview sets) merged: index.json auto-merged, every preview:true entry kept, trk / trc intact; sets 673, r15-06 26, r16-trk 10.
- 10:29Z engine green on 927b37e4 (v375 + all five branches). R16-08 archived.
- R16-05 follow-up 1ea7dd3b (pushed, report pending): Soul's Fire / Comet Storm Practice checks assert results, AND one sim.js line: biteDamage with no opponent (Practice / goldfish) now hits the practice opponent's face when the spell says "any target" (before: did nothing). Not test-only: sweep / fingerprint re-run at merge.
- 10:38Z R16-05 re-reported 32a115dd (engine green), replacing 16bca0b8 (a new report, per INT-R7): Practice checks for Soul's Fire / Comet Storm assert state; ONE sim.js line in biteDamage: with no opponent (Practice / goldfish) an "any target" bite hits the practice opponent (strongest creature's power, damageOpp; before: silently nothing); fix-350a line 88 pinned the old no-op (now damage 6 / life 46, labelled R16-05). Merged (57c93096): matrix-check r16-05 8 cards 0 gaps 0 warnings; fam-1, fix-350a, r14-02, r15-02/05/08, r16-05, r16-08, fastest-duel, builtin-decks-goldfish-b pass. Sweep + fingerprint re-run at 57c93096 (worktree).
- 10:41Z at 57c93096 (worktree): sweep bad 0, 3213 / 10735, every kind = baseline; fingerprint 8ea75ef0 byte-identical (the new biteDamage line runs only with no opponent; the fingerprint's games all have one). Engine green on 3272b74b (v376 + all branches but the R16-05 follow-up).

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r16-01-teach | 06888a2 | r16-01 34 | Teach pipeline part 2; merged before A6 (tool only, CLI use only); clean |
| claude/r16-06-scaffold | c71aa337 | r16-06 27 | multi-step / hidden-info skeletons, SEAT1 / WEAKP warnings; clean |
| claude/r16-trk | bb1259fd | r16-trk 10 | Star Trek trk 311 / trc 336 + 6 sets' reprint pointers; clean (index.json kept nau) |
| claude/r16-05-locks | 16bca0b8, then 32a115dd | r16-05 135, fix-350a 37 | cast / trigger-time picks; follow-up: Practice asserts + biteDamage with no opponent; clean |
| claude/r16-08-leftovers | edd78ae | r16-08 95 (+ r15-02 pins) | R15 leftovers; CAST_LOCK line in own block; clean |
Live merged in: Version 375 (0f2058f0), Version 376 (5df54678). No conflicts in the round.

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check (VERBOSE=1; matrix-check 0 gaps on r16-05, r16-08, r16-06, re-run by INT-R16 on the merge)
- R16-05 Life from the Loam, Soul's Fire, Fluttershy, Rarity, Comet Storm, Kogla, Apex Altisaur, Starfall Invocation: ok in all six (Remote seat 0 and 1); 0 SEAT1 / WEAKP warnings after the follow-up. Cancel n/a for Kogla / Apex (a trigger, not a cast).
- R16-08 Wear Down, Marionette Master, Spectacular Spider-Man, Nightmare Moon // Princess Luna: ok in all six (seat 0 / 1); Discord: ok in five, Remote n/a (asks nothing; same name on both devices). Luna's six: no Cancel (a trigger after the cost; stated).
- R16-01, R16-06: n/a (tools; R16-06's two example cards 0 gaps). R16-TRK: n/a (data; nothing taught).

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD | Context |
|---|---|---|---|
| R16-01 | 26,926 | 0.96 | 163k |
| R16-TRK | 19,118 | 1.21 | 171k |
| R16-06 | 28,304 | 1.23 | 164k |
| R16-08 | 75,139 | 3.84 | 307k |
| R16-05 | 121,785 | 5.78 | 350k |
| Work total (5 sessions) | 271,272 | 13.02 | |
| INT-R16 (Opus medium, at 10:42Z) | 43,148 | 6.40 | 248k |
Round 15: work $21.36 (8 sessions). Round 16: work $13.02 (5 sessions, avg $2.60). Wall time 09:51Z -> about 10:55Z.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 17): the round-16 after-action review
### Planned vs happened
- Planned: five small areas from v374: Teach pipeline wired (A1), scaffold that sees multi-step / hidden picks and weak matrix cells (A6), the remaining resolution-time picks (A5), the round-15 card leftovers (A8), Star Trek data (DATA ONLY). Happened: all five Complete, no conflicts, every branch 0 fingerprint lines and identical sweep counts, matrix 0 gaps. The A6 warning found a REAL engine gap the same round: Soul's Fire did nothing in Practice / goldfish (no opponent); fixed by R16-05. Live moved twice (v375 Nauctis, v376 four preview sets); both merged in minutes.
- Why it went well: small areas with owned files; A5 / A8 trial-merged in a scratch worktree while A5's CI ran; tool branches merged out of order when they only call each other's CLI.
- What went wrong: INT-R16 pushed while the R16-01 merge's "engine" run was going, which cancelled all four shards (shown as "engine: failure"). No real failure, about 6 minutes lost.
- The probe cannot see this kind of work: 0 verdict changes on 7427 common cards, as expected for when-and-who changes. For a timing round the database probe is a regression check only.

### Plain count left
- Star Trek Teach backlog (R16-TRK, docs/agents/R16-TRK.md): 467 original cards, ok 175 / gap 200 / unmeasured 92. Gap cards by mechanic: counters / proliferate 32, triggers of other permanents 31, other 27, draw / discard 21, removal 18, recursion 17, Station / Spacecraft / Planet 16, tokens 12, mana / cost 12, mill / library 11, copy 9, replacement 7, combat 4, control 3, tutor 2, impulse 1, warp 1.
- Weak test cells (R16-06): SEAT1 11 cards (r13-02, r13-05, r14-04, r14-08, r14-09), WEAKP 10 cards (r13-09, r14-07, r15-05, r15-08); plus R16-05's finding that the older r15-08 / r14-03 "in response" checks that change state inside the answer callback test nothing (D.resolveSync asks on a copy).
- Card leftovers: gift promised at resolution for every gift card except Wear Down (Starfall Invocation, Parting Gust, Dawn's Truce...); Comet Storm's cost step pays kicks + X as one pool; Apex Altisaur Enrage; Anypony "may activate" (another player activates); Spider-Man / Selfless Spirit sacrifice not in a person's own ability menu.
- Database (unchanged from round 15): 249 triaged real gaps on 241 cards, none in a built-in deck; top-3000 unread 28.

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Star Trek: Station / Spacecraft / Planet + Warp | the 16 + 1 cards (a new subsystem: station counters, charge thresholds, crewing-like activation) | a new own block in sim.js; parse lines; decide kinds only if needed (tell INT) | a whole set's mechanic; Star Trek is now loadable, so users will build it | A |
| 2 | Star Trek: counters | the 32 counter cards: Dr. Joseph M'Benga (counter doubling replacement), Deanna Troi (enters with an additional counter), "whenever you put counters on" triggers, quest counters | addCounters (owner this round), own block | the largest Star Trek gap group; the replacement is shared by many older cards too | A |
| 3 | Star Trek: triggers of other permanents + draw / discard | the 31 + 21 cards (pick about 10 most-played by EDHREC) | own block | the next largest groups | B (after 2: both near addCounters triggers) |
| 4 | Test hardening (tests only) | the 21 SEAT1 / WEAKP cards' checks; the vacuous "in response" checks in r15-08 / r14-03; then matrix-check --strict in the brief rules | tests/engine/r13-* .. r15-*, tools/matrix-check.js (owner) | makes every past 'ok' cell real; A6's warning already found one engine bug | A |
| 5 | Gift at cast + cost leftovers | every gift card's promise at cast (Wear Down's R16-08 path made general), Comet Storm cost-step split, Apex Altisaur Enrage | CAST_LOCK (owner), gift fx, effectiveCost lines (named) | rules timing (601.2b: the gift is promised as you cast); round-15/16 known issues | A |
| 6 | Another player activates / person menus | Anypony "may activate", Spider-Man / Selfless Spirit sacrifice in a person's own ability menu | abilityList, the activated-ability loop (owner) | known issues of rounds 15-16 | B (after 5) |
| 7 | Probe part 10 | a "when asked" snap (cast-time vs resolution question log) so timing work shows in the probe; deck-watch scenes for the 163 database NOOP lines | tools/engine/oracle-probe.js, deck-watch*.js | the probe saw none of round 16's work | optional |
| 8 | Teach pipeline live check (MAIN, no session) | read teach-probe.yml's first real comment on the next Teach issue; group open issues with teach-group.js | none | the pipeline is built and tested only with mocks | MAIN |
| 9 | Top-3000 part 2 | Caged Sun, Chromatic Star, The Eternity Elevator, Bootleggers' Stash (manaUnits) and 6 more | manaUnits (owner) | most-played unread cards | optional, on demand |
| 10 | Test infra | tests/timings.json refresh (5 new r16 files) | tests/timings.json (MAIN) | shard balance | MAIN, with the merge |
Hot-spot owners for round 17: area 1 owns its new subsystem block; area 2 owns addCounters / the counter replacement; area 4 owns tools/matrix-check.js; area 5 owns CAST_LOCK / lockAbilityFx / gift fx; area 6 owns abilityList / the activated-ability loop; area 7 owns the probe tools.

### Session plan for round 17
- Demand-driven, like round 16: 5 Sonnet medium sessions: wave A areas 1, 2, 4, 5; wave B area 3 (after 2) or area 6 (after 5), whichever the owner wants first. Areas 7 and 9 only on the owner's word. One Opus medium compile session. Expect about $13-16 at round-16 rates ($2.60 average; a card area with Pod / Remote checks costs $4-6, a tool or data area about $1).

### Process changes learned while merging (round 16)
(a) Before EVERY push, the compile session waits until "engine" on its last pushed head is completed (a loop on the check-runs API). A cancelled run shows as "engine: failure" with every shard "cancelled": read the shard conclusions before calling a red real.
(b) When two card branches must merge in order and the first is still in CI, trial-merge both in a scratch worktree, run the combined tests, sweep and fingerprint there, and compare trees at the real merge (git diff <trial tree> HEAD -- goldfish tests tools): if empty, the trial results stand. Saved about 10 minutes this round.
(c) Run matrix-check's warnings on the round's OWN new card files before accepting a report, and send WEAKP / SEAT1 back at once: it found a real engine bug (Soul's Fire in Practice). Rule for round 17: card briefs require 0 warnings (--strict).
(d) A follow-up that touches sim.js is a new report (INT-R7), not a test-only change: re-run sweep and fingerprint at the merge commit even when the session says the new line "only runs with no opponent".
(e) A data session's "merged live only" commit is not taken (round-15 rule (b) again): live preview sets moved twice; merging live into the compile branch at once and telling the data session which entries to keep was enough.
(f) For a round of timing / person-choice work the database probe is only a regression check (0 verdict changes expected); keep it (about 15 minutes with 8 shards on 4 cores) but do not expect it to show progress.

## Final state
- claude/merge-r16: Version 376 (5df54678; v375 and v376 merged in) + R16-01 06888a2, R16-06 c71aa337, R16-TRK bb1259fd, R16-05 16bca0b8 + 32a115dd, R16-08 edd78ae + tests/README.md rows (r16-01, -05, -06, -08, -trk) + docs/coverage/PROBE-R16-FINAL-SLICES.md + docs/agents/R16-BRIEFS.md + this note.
- Local on the merged engine: sweep bad 0 (3213 / 10735, every kind = v374); fingerprint 8ea75ef0 = v374 = union of reported lines (every branch 0). decks/fastest.json untouched; fastest-duel passes.
- No PR, no merge into the default branch.
- 10:58Z engine green on the final head 1c700af2; R16-05 archived (every work session archived); TASK report sent to MAIN 11.
