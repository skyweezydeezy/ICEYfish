# INT-R18: round-18 integration (compile and test)

Role: TASK session, integration for round 18 (INT-R18), Opus medium. Session session_01K5kL4XY8aSNLXQCATKYZLm. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r18`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 477c1c11 (Version 379).
Plan: MAIN 12's reduced round (COA B) from docs/agents/INT-R17.md recommendations: wave A R18-01, R18-03, R18-06; wave B stretch R18-02. Briefs: docs/agents/R18-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R18 runs round 18 from v379 and delivers one green branch, claude/merge-r18, to MAIN 12, closing the engine's known rules-timing gaps (modal / gyReturn targets at cast, one charge-counter path, sorcery-speed gates + person menus) while weekly usage is at "allowed_warning".
- COAs: A three owned areas in parallel, R18-02 after R18-03 + R18-06 (MAIN's choice); B serial (slower, same cost); C fold R18-02 into R18-03 (one session over two hot spots: conflicts inside a session, too large). Chosen A.
- Wargame: R18-03 and R18-02 both near charge counters (merge 3 first); R18-06's Station gate sits in the menu path R18-02 builds on (merge 6 before 2 starts); R18-01 alone at CAST_LOCK / lockTargets, regression = r17-05, r16-05, r15-08.
- Merge order: R18-03 -> R18-06 -> R18-01 (any time); R18-02 from merge-r18 after 3 and 6.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R18-01 | session_01K5kL4X4jJsQzfbcrXGLCF4 | claude/r18-01-modal-lock | modal / gyReturn targets at cast | Verified 36db97b, archived ($2.70, 50k out) |
| R18-03 | session_01K5kL4XwtZtbqbRFGKbPPmQ | claude/r18-03-charge | charge counters through one helper | Verified eb8cdad, archived ($1.61, 24k out) |
| R18-06 | session_01K5kL4YH8xWPRgFdNoafcuG | claude/r18-06-menus | sorcery-speed gates + person menus | Verified 7f87eaf, archived ($2.63, 51k out) |
| R18-02 | session_01K5kL4X3yuwh2YBLdzieMNb | claude/r18-02-planet | Planet + Station stretch (wave B) | Verified 8c341f5d, archived ($2.16, 44k out) |

## Test status
- 12:23Z v379 baseline (worktree 477c1c11): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) running.
- 12:24Z three wave-A sessions started (Sonnet medium) from claude/merge-r18 @ b762ad03.
- 12:26Z v379 baseline (worktree 477c1c11): fingerprint d26ea4c2122232d87c9a3956679d199e (= INT-R17 / v379 expected); sweep bad 0, 3213 turns, 10736 questions (target 562, mode 97, protect 183, sacrifice 43, ...; = R17 + X0). Sent to all three. Probe 'before' (--all-cards, 4 shards, ~2 min): 7888 cards, 16300 lines, 1923 problem cards (SILENT 159, NOOP 157, IGNORED 598, PARTIAL 331).
- 12:34Z R18-03 Complete eb8cdad (engine green): staged-station branch of addCounters now runs countersPutAfter; Enterprise-D (r17ChargeAfter) fires from any charge source with the real amount; Geordi (x2) / Optimization Annex (+1) in counterAmount (plus first, then doublers); proliferate reaches a Spacecraft's charge. r18-03 69. Named lines outside its hot spots: r17StationTap and r17SpacecraftEnter drop their r17ChargeAfter calls; proliferate fx (2 lines). Sweep = baseline (10736, every kind), fingerprint d26ea4c2 (0 lines).
- 12:35Z merged (8045dd7d), clean. r18-03, r17-01/02/03/05, r16-05 pass; matrix-check --strict r18-03: 7 cards 0 gaps 0 warnings. Fingerprint re-run at eb8cdad (worktree): byte-identical to v379 (0 lines). R18-02 (stretch) waits for R18-06.
- 12:41Z GitHub engine green on 29e53193 (v379 + R18-03). R18-03 archived (unpushed_work false; $1.61, 23.8k output tokens).
- 12:42Z R18-01 Complete 36db97b (engine green; merged 29e53193 before reporting): modal spells choose modes (601.2b) then targets (601.2c) at cast (mode sheet, target sheets, Cancel); gyReturn 'target ... card from your graveyard' picks at cast (f.lockCast, distinct for 'one or two'); 608.2b re-check at resolution. Make It So, Stray from History, Kolaghan's Command, Abzan Charm, Boros Charm, Regrowth, Prismari Command. r18-01 100. Three CAST_LOCK lines in its block; one decide.js fxLabel line (no new kind). Abilities, 'at random', entwine, escalate modals still choose at resolution. Sweep / fingerprint = baseline.
- 12:45Z merged (2b807f18), clean. 74 modal / gyReturn regression files pass; matrix-check --strict r18-01 7 cards 0 gaps 0 warnings. Batch 1 (worktree 2b807f18 = v379 + R18-03 + R18-01): sweep bad 0 / 10736 every kind = baseline; fingerprint byte-identical (0 lines).
- 12:45Z R18-06 Complete 7f87eaf (engine green; base b762ad03, its later merge commit a29c5536 not taken: merged at the REPORTED commit): sorceryWhy(g) (active main phase, not in combat, empty stack, not a response) gates Station, the 3 Equip entries, Level up and 'activate only as a sorcery'; responseAbilities sets d._respMenu (reset in finally); Crew stays instant speed. Anypony (Nightmare Moon) via new exports anyoneMenu / useAnyone (a seated opponent pays the whole cost; autopilots never use it). Shared change reported after the fact: three new sim.js exports (additive). r18-06 95; r8-09 wording updated. Sweep / fingerprint = baseline.
- 12:48Z merged (e1c97f4b), clean. 170 ability-menu / equip / level / station regression files pass (with r18-01/03/06); matrix-check --strict r18-06 8 cards 0 gaps 0 warnings. Pushed e1c97f4b. Full-batch sweep, fingerprint and probe 'after' (worktree e1c97f4b) running.
- 12:50Z wave B: R18-02 started (Sonnet medium) from e1c97f4b: usage held up (R18-03 $1.61), both its parents merged.
- 12:53Z full wave A (worktree e1c97f4b = v379 + R18-03/01/06): sweep bad 0, 3213 / 10736, every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0). Probe like with like (oracle-probe.js unchanged; before = worktree 477c1c11, after = worktree e1c97f4b; --all-cards, 4 shards, ~2 min): 7888 cards both; 2 cards better (Geordi La Forge 1 -> 0, Optimization Annex 1 -> 0 open lines), 0 worse, no other verdict changed. R18-01 / R18-06 are timing / menu work the probe cannot see (expected).
- 12:52Z R18-06 sent a new head a29c553 = 7f87eaf + merge of 29e53193 (no new R18-06 code; merge-r18 already contains both).
- 12:57Z GitHub engine green on e1c97f4b (all 4 shards, plan, windows). R18-01 and R18-06 archived (unpushed_work false).
- 13:03Z R18-02 Complete 8c341f5d (engine green; base e1c97f4b): Gaseous / Subspace Anomaly (sacrifice: draw 2 / two Officers + a tapped New Planet), U.S.S. Stargazer (Picard Maneuver: 4/3 flying Illusion tapped and attacking, exiled at end of combat), Captain Jean-Luc Picard (tap seven Officers: search a Spacecraft, 7 charge via addCounters), Chief Montgomery Scott ({6},{T}: creature / Spacecraft from hand, X = differently named lands as counters), Võx (undaunted for the next artifact creature spell and the next Spacecraft spell). r18-02 70. Unowned lines named: effectiveCost (g.voxUnd discount) and castCard's cast bookkeeping (uses each discount once). Station block / stationMana / addCounters / abilityList untouched. Sweep / fingerprint = baseline.
- 13:05Z merged (480bd52a), clean. r18-01/02/03/06, r17-01/02/03/05, r16-05, r15-08, r8-09/09b, abilities-menu, choose-x pass; matrix-check --strict r18-02 6 cards 0 gaps 0 warnings. tests/README.md rows r18-01/02/03/06 added. Final sweep, fingerprint and probe (worktree 480bd52a) running.
- 13:20Z GitHub engine green on 480bd52a (all 4 shards). tests/timings.json refreshed from run 47522973923 (four r18 files added; every file's seconds updated).
- 13:12Z final engine (worktree 480bd52a = v379 + all four): sweep bad 0, 3213 / 10736, every kind = baseline; fingerprint d26ea4c2 byte-identical = union of reported lines (all 0). Probe like with like (before worktree 477c1c11, after worktree 480bd52a, --all-cards 4 shards): 7888 cards both; 8 cards better (Geordi, Optimization Annex, Gaseous Anomaly, Subspace Anomaly, Stargazer, Picard, Scott, Võx: each 1 -> 0 open lines), 0 worse, no other verdict changed.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r18-03-charge | eb8cdad | r18-03 69 | addCounters station branch + Geordi / Annex + proliferate; clean |
| claude/r18-01-modal-lock | 36db97b | r18-01 100 | CAST_LOCK lines in its block, one decide.js label line; clean |
| claude/r18-06-menus | 7f87eaf | r18-06 95 (+ r8-09 wording) | sorceryWhy + 3 new exports (anyoneMenu, useAnyone, sorceryWhy); clean; later head a29c553 adds no code |
| claude/r18-02-planet | 8c341f5d | r18-02 70 | wave B; effectiveCost / castCard one line each (Võx); clean |
Live did not move during the round (Version 379 throughout). No conflicts; no R18_STRICT gate was needed (no area found a bug in another's code).

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check (VERBOSE=1); matrix-check --strict 0 gaps 0 warnings on r18-01/02/03/06, re-run by INT-R18 on the merge
- R18-01 Make It So, Stray from History, Kolaghan's Command, Abzan Charm, Boros Charm, Regrowth, Prismari Command: ok in all six (seat 0 / 1); modes and targets at cast, 608.2b re-check. Not in the database: Atarka's Command.
- R18-03 Geordi La Forge, Optimization Annex, Enterprise-D, Everflowing Chalice, Coalition Relic, Tezzeret's Gambit: ok in five, Remote n/a (no question). Astral Cornucopia: ok in all six ('0:x' / '1:x').
- R18-06 Enterprise-D (Station), Lightning Greaves (Equip): ok in all six. Smuggler's Copter (Crew, instant), Sequence Engine, Coralhelm Commander, Spectacular Spider-Man, Selfless Spirit, Nightmare Moon: ok in five, Remote n/a (no seat question; menus are local).
- R18-02 Picard, Scott: ok in all six ('<seat>:search'). Gaseous / Subspace Anomaly, Stargazer, Võx: ok in five, Remote n/a (no question).

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD | Context |
|---|---|---|---|
| R18-03 | 23,823 | 1.61 | 196k |
| R18-01 | 49,811 | 2.70 | 238k |
| R18-06 | 50,513 | 2.63 | 241k |
| R18-02 | 43,780 | 2.16 | 215k |
| Work total (4 sessions) | 167,927 | 9.10 | |
| INT-R18 (Opus medium, at 13:05Z) | 38,625 | 5.60 | 232k |
Round 17: work $21.23 (5 sessions). Round 18: work $9.10 (4 sessions, avg $2.28: smaller areas, ~7 cards each, no conflicts). Wall time 12:22Z -> about 13:20Z.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 19): the round-18 after-action review
### Planned vs happened
- Planned: MAIN 12's reduced round (COA B): three wave-A areas (R18-01 modal / gyReturn lock, R18-03 charge counters, R18-06 sorcery-speed gates + menus) and R18-02 Planet + Station as a usage-permitting stretch. Happened: all four Complete in ~40 minutes; 27 cards taught or re-timed; no conflicts; sweep and fingerprint byte-identical to v379 at every batch (every area's autopilot choice unchanged); probe 8 better / 0 worse (Geordi, Annex and R18-02's six; R18-01 / R18-06 are timing / menu work the probe cannot see). Round cost about $15 (work $9.10 + compile), inside MAIN's $13-17 estimate.
- What worked: hot-spot ownership was disjoint (CAST_LOCK / addCounters / abilityList / Station block): zero conflicts, zero gates. Naming the hooks to grep first (round-17 rule (c)) let the sessions start editing in minutes. Starting wave B the moment both parents merged (not waiting for CI) saved ~10 minutes.
- What went wrong: (1) my first CI wait loop matched 'engine shard N/4' as 'engine' (prefix test) and returned early; caught before any push. (2) R18-06 added three sim.js exports without asking first (additive, harmless; the brief's "tell INT before" rule was not followed). (3) R18-06 kept working after reporting (a29c553 merge commit); harmless here, but the rule "merge at the REPORTED commit" was needed.

### Plain count left (engine known issues after round 18)
- Modal: abilities with modes, entwine, escalate, "at random" and ETB gyReturn triggers still choose at resolution (R18-01 left them on purpose); Cryptic Command / Archmage's Charm / Mystic Confluence untested.
- Sorcery-speed: disturb / encore / yard-cast / adventure "only as a sorcery" lines still test activeTurn only (disturbWhy, yardCastable: unowned); Reconfigure gated through a.equip but no own test row.
- Anypony: no app.js hook (an opponent's Nightmare Moon is reachable only through the engine API: needs a UI decision on where an opponent permanent's menu shows).
- Autopilot never activates Picard (seven Officers), Scott, the Anomalies (autoGate 'never'); Võx's main-phase trigger proven through its ETB only.
- Star Trek gap cards: about 174 at round 17 -> about 165 now. Biggest groups: "other" ~27, triggers of other permanents ~25, removal 18, recursion 17, draw / discard ~15, tokens 12, mana / cost 12, mill 11, copy 9, dilemma ~6. Comet Storm extra targets creatures / planeswalkers only; Picard Luminary token mana value 0.

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Star Trek: removal + recursion | ~7 most-played of the removal 18 + recursion 17 | own block | largest groups left; deferred from round 18 | A |
| 2 | Star Trek: R17-03 leftovers (triggers + draw) | Uhura, Test of Identity, Captain Kirk modes, Raffi Musiker, Curzon Dax, Lt. Arex, Salt Vampire, Rules of Acquisition, Seven of Nine | own block | modal lock now exists (R18-01), so the modal ones are cheap | A |
| 3 | Modal part 2 | modal activated / triggered abilities (lockAbilityFx), entwine / escalate at cast, Cryptic Command, Archmage's Charm, Mystic Confluence, ETB gyReturn | lockTargets / CAST_LOCK / lockAbilityFx (owner), the 'modal' case | R18-01's named leftovers; 601.2b-c for abilities (602.2b) | A |
| 4 | Sorcery-speed part 2 + Anypony UI | disturbWhy / yardCastable / adventure sorcery-speed lines through sorceryWhy; Reconfigure row; app.js hook for anyoneMenu (ask MAIN where it shows first) | yardCastable / yardCastable0 / disturbWhy (owner this round), app.js permanent menu | R18-06's named leftovers | A |
| 5 | Star Trek autopilot policies | Picard (seven Officers), Scott, Anomalies, Võx main-phase tick | autoGate lines in R18-02's block | cards that only a person can use today | B (after nothing; small) |
| 6 | Star Trek: tokens + mana / cost | ~7 of tokens 12 + mana / cost 12 | own block | next groups | A |
| 7 | Dilemma mechanic | "whenever you face a dilemma" (~6 cards) | new block | Star Trek mechanic with no engine support | optional, on the owner's word (check the set rules first) |
| 8 | Probe part 10 | "when asked" snap so timing work shows | oracle-probe.js | rounds 16-18 timing work invisible to the probe (R18-01 and R18-06: 15 cards, 0 visible) | optional |
| 9 | Teach pipeline live check (MAIN) | first real teach-probe comment | none | still only mock-tested | MAIN |
| 10 | Test infra (MAIN) | tests/timings.json (refreshed by INT-R18 with this merge: check it is still balanced after round 19's files) | tests/timings.json | shard balance | MAIN, with the merge |
Hot-spot owners for round 19: area 3 owns lockTargets / CAST_LOCK / lockAbilityFx and the 'modal' case; area 4 owns yardCastable / yardCastable0 / disturbWhy and sorceryWhy; areas 1, 2, 6 each own their own block (add CAST_LOCK push lines only); area 5 owns R18-02's block.

### Session plan for round 19
- Under "allowed_warning" (resets 2026-12-11): 4 Sonnet medium sessions, wave A areas 1, 2, 3, 4 (area 2 may start at once: R18-01's lock is live), wave B area 5 only if usage allows. One Opus medium compile session. Expect about $10-14 at round-18 rates ($2.30 per seven-card area). After the reset: 6 sessions (add area 6, and 5 in wave B).
- Areas 1, 2, 6 are all Star Trek card blocks: they must not edit each other's blocks; they share only CAST_LOCK push lines.

### Process changes learned while merging (round 18)
(a) Exact check name: wait for the check named exactly "engine" (jq select(.name=="engine")); a prefix test matches the shards and returns early.
(b) New exports count as a shared change: a brief should say "a new export is a shared change: send INT one line before you add it" (R18-06 added three after the fact).
(c) Wave B may start the minute its parents are merged locally and their own tests pass on the merge; it does not need the combined CI run (that runs in parallel and the compile session re-checks at merge).
(d) A session that keeps working after its report (a merge commit on top) does not change what merges: the compile session merges at the reported commit and notes the later head; the brief should say "after you report, stop; a merge-only follow-up is not needed".
(e) Small areas (about 7 cards, disjoint hot spots) cost about half of round 17's ($2.30 vs $4.25 per area) with no conflicts: keep this size while usage is at a warning.

## Final state
- claude/merge-r18: Version 379 (477c1c11) + R18-03 eb8cdad, R18-01 36db97b, R18-06 7f87eaf, R18-02 8c341f5d + tests/README.md rows r18-01/02/03/06 + tests/timings.json refresh + docs/agents/R18-BRIEFS.md + this note.
- Every work session archived (unpushed_work false). No PR, no merge into the default branch. TASK report sent to MAIN 12 once "engine" is green on the head that carries this note.
