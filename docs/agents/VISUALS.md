# MAIN (Visuals) session: handoff note

> State lives in `PROJECT_STATE.md` (newest on `claude/main-coordination`). This note is the working knowledge plus the hand-over.

## PAUSED, 2026-12-06 00:03 UTC (MAIN 12)
- Owner pause (relayed 21:04Z, "pause everything after merge is complete"): live Version 401; every scheduled task disabled by the "Merge green PRs hourly" chat. Nothing starts, merges or re-enables until the owner resumes in their own words.
- Paused sessions: INT-R22 (round 22, mid-round), DECK-IMPORT-6 (27 decks). Ready, not merged: claude/test-slim @ c01edad6, claude/priv-ci @ b643404c (merge after round 22). Full list in PROJECT_STATE "PAUSED".
- On resume: message INT-R22 and DECK-IMPORT-6 to continue; re-enable the hourly :40 ship, the daily price refresh and the watchers' tasks only if the owner says so; merge test-slim; round 22 -> priv-ci -> deck import, one at a time (a merge only after the previous deploy is live).

## Working notes, MAIN 12 (2026-12-05 17:35 UTC)
- **Merge recipe since v384 (owner, "Cut the extra layer", PR #448):** a round's compile session adds What's new and opens the round PR from its own branch; MAIN reviews it and merges it AS IS (no re-merge into claude/blissful-clarke-dyp415, no extra commits) when "engine" is green on its head, then waits for the "Deploy to GitHub Pages" run titled "#N" and reads "Version N". If live moved after its last green run, the compile session merges live and re-waits. Overlapping PRs go into one :40 bundle from live. Teach / small PRs: MAIN still bundles them (claude/teach-ship-HH) with a What's new line.
- **Notes-only pushes** (PROJECT_STATE.md, MAIN_HANDOFF.md, docs/agents/**) skip the shards; "engine" passes at once. A branch only skips once its own .github/workflows/tests.yml is the v384 one (claude/main-coordination got it at e6affe09).
- **merge.sh** (scratchpad): select the deploy run by name "Deploy to GitHub Pages" AND title "#N " (a cancelled "Tests" run on the merge commit once read as a failed deploy).
- **Project threads** (precon thread session_01K5kL4ZcV4vRbSzYM4hvzo9, pipeline thread session_01K5kL4VjPhBnyP1CY2f8pNf) can message MAIN, but MAIN's replies fail "not found": tell the owner instead.

## Hand-over, 2026-12-05 12:25 UTC (MAIN 11 → MAIN 12)
- **Outgoing MAIN:** MAIN 11, `session_01K5kL4VhLQxmDmpTcJzyqm6`, ~722k tokens (past the line). It stops after this note; MAIN 12 takes every report from here.
- **Live:** Version 379 (`477c1c11`), verified. Today (MAIN 11): v367 Esika Bridge from hand + Teach #423; v368 the owner's ONE large update (round 15 + Teach #422 + price history + share card / link previews); v369 price-history first-day fix; v370 simulations default 1,850 games (owner's PR #429); v371 ticket script syncTicketStatus; v372 Second Helpings deck (B4); v373 Blinking Bridge timing (BB-6); v374 its rules fixes (BB-6b, merged by the "Merge green PRs hourly" chat); v375 Nauctis preview data; v376 more preview sets (nac, mdd, mdc, pw27); v377 round 16; v378 X can be 0 everywhere (X0); v379 round 17.
- **Running sessions reporting to MAIN:** none. Watchers: W3S-2 Teach watcher `session_01K5kL4X8RJnfQ16XEBstbca` (Haiku low; its 4 hourly scheduled tasks still say "MAIN 10" in their prompts; only it can edit them, and it declined), W2S Drive watcher `session_01K5kL4WEaMtj4FWUod97NSB` (Sonnet low: replace with Haiku low at a break; its task prompt says "MAIN 7"), W4-PREVIEW `session_01K5kL4ZnQNQe4LHzShCuGcr` (Haiku low, weekly Mon 14:17 Central, task trig_01Cu2obYr4sR38to1M67pJ1y; checks ALL upcoming sets, report-only). Send all three your id.
- **Scheduled tasks bound to MAIN** (MAIN 11 recreates them bound to MAIN 12 at hand-over and deletes its own): "Daily price refresh" (CRON_TZ=America/Chicago 42 5 * * *) and "Hourly :40 ship: green PRs + Teach" (40 * * * *; created at the owner's word: "lets start closing and merging now. and every hour with whatever is green").
- **FIRST ACTION: start round 18** (standing go) from INT-R17's recommendations (docs/agents/INT-R17.md; PROJECT_STATE has the short form). Wave A: (1) modal-spell / gyReturn cast-time target lock, (2) Star Trek Planet + Station stretch, (3) charge counters through one helper (Geordi, Optimization Annex; merge before 2), (4) Star Trek removal + recursion (~8), (6) another player activates / person menus + main-phase gate for Station/Equip/Crew. Wave B: (5) R17-03 leftovers. Optional only on the owner's word: (7) the dilemma mechanic, (8) the probe "when asked" snap. 5-6 Sonnet medium + an Opus medium compile, ~$20-25. **Weekly usage showed "allowed_warning"** (resets 2026-12-11 ~04:00 UTC by the session data): consider fewer sessions (about 7 cards + stretch per the round-11 rule) and tell the owner.
- **Owner decisions today (all in PROJECT_STATE):** preview EVERY upcoming set into the repo (CLAUDE.md rule); round 16 small and demand-driven; Star Trek data imported (teach on demand); X = 0 always offered; hourly :40 ship. The project-thread sessions (session_01K5kL4Z7LsQALyZ28o3UPQY Esika/BB, session_01K5kL4VyJLviGPs5Hm3LMYN promo) and the owner's other chat (session_01K5kL4Yoa3hJP2nnGAgP58E) message MAIN; replies to the first two fail ("not found"), so tell the owner instead.
- **Waiting on the owner:** paste the new tools/google/ticket-endpoint.gs into Apps Script and run installStatusSync (docs/briefs/ticket-endpoint-setup.md); PR #327 (test-audit docs) open for the owner; Thieving Skydiver kicker-X / Marath {X} follow-up (optional). The Blinking Bridge deck is NOT a built-in yet (the owner practises first).
- **Known issues:** see PROJECT_STATE (BB-6: non-targeted wraths not answered; Crystal Shard missing; Star Trek ~174 gap cards; Make It So / Stray from History pick at resolution; Station menu has no main-phase gate).
- **Merge recipe:** unchanged (merge.sh in the scratchpad: wait for the non-skipped "engine" on HEAD, POST ccr/ready_for_review, PUT merge with sha, wait for the Pages run titled "#N", read "Version N"). A work branch with an open PR: never push to it until that PR is merged. Check the What's new top entry before adding v = live+1 (another chat merged #434 directly once). A red "engine" on an old SHA after a push is a cancelled run. Pipe failures: don't chain `tail` with `&&` after a test run (MAIN 11 pushed past a red r15-06 once that way; caught before merge).

## Hand-over, 2026-12-05 04:10 UTC (MAIN 10 → MAIN 11)
- **Outgoing MAIN:** MAIN 10, `session_01K5kL4VCN8KXc2LnJAJBGY4`, past the context line (~666k tokens). It starts the pending work (below), then stops; MAIN 11 takes every report from here.
- **Live:** Version 366 (`96810ab6`), verified. Today (Dec 4-5): v349 round 14, v350-351 Teach #397/#396, v352 GoatCounter counter, v353 refresh-only dispatch (daily price refresh), v354 bracket-matched random opponents, v355 deck picker, v356 Teach #405, v357 compact.ui fix, v358 card-art freeze fix, v359 Mana Pool + Star City Games buy buttons, v360 speed slider per card, v361 Teach #411, v362 owner's impact.com tag (#416), v363 accessibility + privacy page, v364 Teach turnaround + "Teach ships on the hour" rule, v365 MDMP rule (#410), v366 Five Golden Rings deck + 4 cards.
- **Owner's standing instructions (latest first):** "@10 start all pending work simultaneously" (2026-12-05 ~04:05 UTC: so round 15, PRICE-HIST and the test fixes all start now, no longer held). Project-thread input stands for the owner ("Wait for input from project"). "Teach ships on the hour" (CLAUDE.md). MDMP planning (CLAUDE.md). Merge when green. Return the Favor default stays 'pass' (answered).
- **Open Teach (late: their 03:00 promise was missed because MAIN 10's worker restarted and both sessions stopped at the weekly limit ~01:54):**
  - #423 Esika // The Prismatic Bridge: claude/teach-423 @ 129fbce6 (engine green) adds an every-mode test only (all lines were already ok). The real fault is PR #425 (owner's project thread, claude/project-thread-6i6ej7 @ 05ce413e, draft): commander tax was charged when casting the Bridge from hand (CR 903.8), plus a stray Oracle log line. Merge #425 + teach-423 together, comment "Live in Version N" on #423, close it, archive session_01K5kL4Yyys6p55c9Pzvup26.
  - #422 Familiar's Ruse / Release to the Wind / The Kami War: no branch was pushed. MAIN 10 starts TEACH-422b now (reports to MAIN 11). Ship at the next :40 when green. Archive the failed session_01K5kL4ZyFFAWVVBrM1q6J6f.
  - Both issues got a "needs more time" comment from MAIN 10.
- **Started by MAIN 10 just before hand-over (all report to MAIN 11):** INT-R15 (round 15 compile, Opus medium, starts its own work sessions; scope below), PRICE-HIST (Sonnet; brief = the agreed design in PROJECT_STATE 2026-12-04 PRICE-HIST line), TEACH-422b.
- **Round 15 scope (owner via project thread, 2026-12-04 10:35 and 10:47 UTC; now started):** finish the cards in use (built-in deck watch list ~66 NOOP lines, Palinchron, the 8 My Little Pony PARTIAL lines with a stated art/toy model), then engine/process (Teach-issue probe workflow, six-mode test scaffold generator, shared-helper lists r703PlayerFx/r803Self/damageOpp + cast-time targets, pre-teach new sets on preview, the 35 top-3000 unread cards), plus test hygiene (seed desktop-viewer's slider check, fix sheet-viewer's shop-links check, split oracle-probe-decks 66 s). INT-R14's full card-area list waits for demand.
- **Scheduled tasks bound to MAIN (recreate bound to yourself, delete the old):** "Daily price refresh" trig_0113etxkWSM9UE7dtifpJhJe (CRON_TZ=America/Chicago 42 5 * * *; dispatches pages.yml with refresh=true). MAIN 10 recreates it for MAIN 11 at hand-over. The PRICE-HIST start reminder (trig_018LGCY6aojyc2g2uSDioYca) is obsolete (started now): deleted.
- **Watchers:** W3S-2 Teach watcher `session_01K5kL4X8RJnfQ16XEBstbca` (Haiku low; 4 hourly scheduled tasks bound to it) and W2S Drive watcher `session_01K5kL4WEaMtj4FWUod97NSB` (still on Sonnet low: replace with Haiku low at a break; its brief is docs/agents/W2-drive-watch.md on claude/watch-notes if present). Send both your id.
- **Known issues:** sheet-viewer.ui.js shop-links check fails on live; desktop-viewer.ui.js slider check compares random games (flaky); oracle-probe-decks.test.js 66 s; combo-slow-replay/replay-snapshots UI tests give no result in the container; alignment.ui.js 2 Build checks fail on base; stray branch claude/main10-teach-411 could not be deleted (remote hung up); SCG_SOVRN_KEY waits for the owner's Sovrn approval; mobile Lighthouse performance 71.
- **Merge recipe:** merge live then the delivered branch into claude/blissful-clarke-dyp415; What's new entry (v = live+1, check that no one else merged in between: the owner merges small PRs himself sometimes, e.g. #416); push; draft PR into claude/visual-goldfish-calculator-1ztks5; a background script waits for the non-skipped "engine" on HEAD, POST ccr/ready_for_review, PUT merge, waits for the Pages run titled "#N", reads "Version N". Never push to the work branch while its PR is open but not merged (it adds commits to the PR). A red "engine" on an old SHA after a push is a cancelled run. UI tests aren't in CI: run the touched ones locally (python3 -m http.server 8800 --bind 127.0.0.1 --directory goldfish/static), and compare a failure with live in a worktree before blaming the change.
- **First actions for MAIN 11:** send your id to INT-R15, PRICE-HIST, TEACH-422b and both watchers; recreate the daily price refresh task if MAIN 10 could not; archive MAIN 10; merge #425 + teach-423 and ship #422 when green; put your id in CLAUDE.md and PROJECT_STATE in your next bundle.

## Hand-over, 2026-12-04 09:35 UTC (MAIN 8 → MAIN 10)
- **Outgoing MAIN:** MAIN 8, `session_01K5kL4WGf8d8A1DrwairbeA`. Its context is at about 60% of its window. It stops assigning and merging once MAIN 10 acknowledges. (MAIN 9 was a trigger-made session with no push access or session tools; it was archived and never took over.)
- **Live:** Version 348 (`2e2ca61f`), verified: PR #395, round 13, engine green, deploy success. Earlier today: v345 TEACH-387 Song of the Dryads, v346 TEACH-388 Terror of the Peaks, v347 round 12. Nothing finished is waiting to merge. No Teach issue is open (#392 was a test artifact, closed).
- **Branches:** MAIN works on `claude/blissful-clarke-dyp415` (= live, plus this note). PROJECT_STATE.md is on `claude/main-coordination`; the newest state is there.
- **Round 14 is RUNNING.** INT-R14 = `session_01K5kL4ZRJ7vhiM3FnFVpJvJ` (Opus medium, started 09:31Z from Version 348). It starts ALL of the work sessions itself: wave A = areas 1, 2, 4, 5 and 6 from docs/agents/INT-R13.md's round-14 table; wave B = areas 3, 7, 8 and 9, from area 1's head; area 10 dropped. It delivers claude/merge-r14 to MAIN with RECOMMENDATIONS for round 15. **First action: send INT-R14 your session id**, so it reports to you.
- **Owner decisions today:**
  - "Start the next round and continue until this project is done."
  - Asked after round 13 whether to continue toward database-wide coverage (293 real gaps on 285 cards, about 6 more rounds, about $150) or stop at Teach + new sets, the owner answered "1" = **continue**. So keep starting rounds from each compile session's recommendations until the triage shows no actionable real gaps. Then report to the owner and stop.
  - **Still unanswered:** should Return the Favor's seated default be 'copy' or 'pass'? It stays 'pass'; ask again if it comes up.
  - Mana Pool deck-link import is exclusive to the owner's affiliate code (secret MANAPOOL_REF, never printed). The owner should test one real export per site.
  - The iPad haze: the status bar is now `black`, so the owner must re-add the home-screen icon.
- **Merge recipe:** /tmp scripts don't survive a new session, so rebuild merge.sh from this:
  1. Merge live, then the delivered branch, into the work branch.
  2. Add a whatsnew.json entry (v = live+1, inserted at entries[0]).
  3. Add the compile session's process changes to CLAUDE.md as "Round-N process rules".
  4. Push, then open a draft PR into claude/visual-goldfish-calculator-1ztks5.
  5. In one `run_in_background` command: wait for the non-skipped "engine" check on HEAD, call `ccr/ready_for_review`, `PUT pulls/N/merge`, wait for the Pages workflow 420969353 run titled "#N", and read the "Version N" commit.
  6. Then send the PushNotification, fast-forward, archive the compile session, and log it in PROJECT_STATE.
  A red "engine" on an old head after a push is a cancelled run.
- **Teach fast path:** the Teach watcher (Haiku) messages MAIN when a new "Teach:" issue appears. Start a Sonnet medium TEACH-N session at once, from live, on claude/teach-N. Merge it alone (resolve conflicts by keeping both sides, run the tests), add a What's new line, then comment "Live in Version N" and close the issue. Check first whether the cards are real: #392 was made-up names sent by a test.
- **First actions for MAIN 10:**
  1. Send INT-R14 your id.
  2. Replace `session_01K5kL4WGf8d8A1DrwairbeA` in CLAUDE.md (Send-finished-work section) and in PROJECT_STATE's MAIN line, in your next bundle.
  3. Tell the Teach watcher your id. It's in list_sessions (Haiku, title with "Teach watch"). MAIN 8 last heard from `session_01K5kL4XojCBgbHUfFVbP9dJ`.
  4. Archive MAIN 8.

## Hand-over, 2026-12-04 03:40 UTC (MAIN 8 → MAIN 9)
- **Outgoing MAIN:** MAIN 8, `session_01K5kL4WGf8d8A1DrwairbeA`, past the context line. It stops assigning and merging once MAIN 9 is running.
- **Live:** Version 338 (`63b39bcd`), verified: PR #378, round 10 (INT-R10 claude/merge-r10 541e9df), engine green, deploy success. Nothing finished is waiting to merge. No TASK sessions are running; INT-R10 is archived.
- **Branches:** MAIN 8 worked on `claude/blissful-clarke-dyp415` (= live, plus this note); PROJECT_STATE.md is on `claude/main-coordination` (newest state there).
- **Next: round 11, NOT started, waits for the owner's "go".** Plan from INT-R10 (docs/agents/INT-R10.md, slices docs/coverage/PROBE-R10-FINAL-SLICES.md): (1) Pod reach 5, (2) copy 4, (3) costs 4, (4) permissions 6 (merges after 3), (5) stack 8 (merges before 2), (6) probe 6 + matrix-check 2 (Sonnet low); optional counters 4; deferred damage 6, Classes; battles dropped. Six Sonnet medium sessions + one Opus medium compile (INT-R11), about $16-19. Every brief: start from the live version, name the hot-spot owners, give each area its probe slice, and carry the round-7..10 process rules in CLAUDE.md.
- **Weekly usage** was at "allowed_warning" (seven_day), resetting about 2026-12-05 04:00 UTC: keep rounds lean until then.
- **Decisions this stretch:** GUIDE-0: two-card combos hold the piece, 3+ card combos play as normal (v334). The owner said "Change the icons" (v335, Font Awesome sprite); if they meant specific changes, ask.
- **Merge recipe (MAIN 8):** merge live then the delivered branch into the work branch; add the whatsnew.json entry (v = live+1, insert at entries[0]); push; draft PR into claude/visual-goldfish-calculator-1ztks5; in one `run_in_background` command wait for the non-skipped "engine" check on HEAD, `ccr/ready_for_review`, `PUT pulls/N/merge`, wait for the Pages deploy workflow 420969353 run titled with "#N", fetch the "Version N" commit; then PushNotification and fast-forward. A red "engine" on an old head after a push is a cancelled run.
- **First actions for MAIN 9:** put your id in place of `session_01K5kL4WGf8d8A1DrwairbeA` in CLAUDE.md (Send-finished-work section) and PROJECT_STATE's MAIN line in your next bundle; check for open Teach issues (top of queue); archive MAIN 8; then wait for the owner on round 11.

## Hand-over, 2026-11-24 about 01:45 UTC (MAIN 2 → MAIN 3)
- **Outgoing MAIN:** "MAIN (ICEYfish) 2", `session_01K5kL4ZUQQXFpA18Ru3kKV8`, at ~530k tokens (near the line). It stops assigning and merging once MAIN 3 acknowledges.
- **Work branch:** `claude/main-coordination` = live (Version 167) + PROJECT_STATE/this note. Pushed. Nothing finished is waiting to merge.
- **First actions for MAIN 3:** (1) acknowledge to MAIN 2; (2) put your id in place of `session_01K5kL4ZUQQXFpA18Ru3kKV8` in CLAUDE.md (2 places) and PROJECT_STATE's MAIN line, merge it as a docs PR; (3) tell the active sessions below your id; (4) the hourly "Watch GitHub for Teach requests" task (`trig_01Mw6jr3B2ojgqZ1DyQQA5Pv`) fires into MAIN 2's session: create the same task for your session (copy its prompt with get_trigger) and delete the old one.
- **Active tasks (PROJECT_STATE section 5):**
  - T-053 Deck Brackets (`session_01K5kL4YuykVAb2gKRw17rnU`): add the Magda deck "Overtime at the Treasure Mine" (Drive file 179A6f5kuQcUjVxu2936NaIGTi53VDR2w, 100 cards, Drive B4) as a built-in deck, rated by tools/verify-brackets.js (the user's new rule). Any unread card lines it finds become a Teach task (top priority).
  - T-051/T-052 Combo and win conditions 2 (`session_01K5kL4VNZYoUKU9qgzS4LHf`): Combo odds (Odds) and Raise your combo odds (Simulate), PR #114, held for 3 review findings (sampling masks >32 pieces, Simulate tab resets, Apply edits the box); fix pending. Merge on its own when it returns.
  - T-048 App/User Requests 2 (`session_01K5kL4XD6qbMzEGonfuFZD1`): Commander rule follow-up held (selLoaded read before autoSave/restore); fix pending.
  - Card Rules Engine 6 (`session_01K5kL4X85xdn3E5mi3N7Fuy`): coverage refresh, then rules batches 67+ (held for five).
  - Card teaching 3 (`session_01K5kL4VSb9D1wu3ZDKxGdDB`, new, from CARD-TEACHING.md): ready for Teach issues (none open).
  - T-042 Remote versus 2 (`session_01K5kL4VGPUcfnYXVRzRPpyD`): WebRTC-only Play a friend; waits on the user's answer about the relay.
  - Idle: Decision Points 3, Tutorial 2, Features 2, Policy Lab tuning, Layout and Settings, Error fixes 3, PR and Marketing 2, Code Clean-up 2.
- **The user's rules added by MAIN 2 (all in CLAUDE.md):** Teach requests go to the top of the queue (merged on their own, done only when every line reads 'ok'/'neutral'); every new or changed built-in deck is bracket-checked before it merges.
- **Waiting on the user:** WebRTC-only means drop the relay, keep it as a fallback, or a new login? ICEYfish.com: MAIN 2 gave the user the GitHub Pages custom-domain steps (DNS A records 185.199.108–111.153, a www CNAME to skyweezydeezy.github.io, verify the domain in profile Settings → Pages, set it in the repo's Settings → Pages, Enforce HTTPS, back up saved decks first since storage is per address). When the user says the domain is live, update the github.io links (install.js, README, docs/promo QR codes and flyer via PR and Marketing 2, tests/engine/qr.test.js). Also still open: the Metered login, the "Unlearned cards report" task, r/EDH rules, archiving closed sessions.
- **How MAIN 2 merged (keep doing it):** batch what arrived together; run the engine suite, the every-default sweep and the touched UI tests; run an independent review (a small Workflow: one reviewer per area, then an adversarial verifier per finding). It caught real bugs in most batches. Hold only the work with confirmed important findings, merge the rest, send findings to the owner. A one-line bug in MAIN's own files (app.js) MAIN may fix itself with a test.
- **Gotchas found this session:** (1) `git checkout <ref> --` with no path detaches HEAD; commits then don't reach the branch and `git push origin <branch>` says "up-to-date". Check `git status -sb` before committing, and push with output visible (`grep -E "\->|rejected"`). (2) `a && b &` backgrounds the whole chain. (3) A stash pop over a reset can conflict in PROJECT_STATE.md; keep copies in the scratchpad instead. (4) Engine sessions sometimes report a tip that has since moved on: merge the commit they name.

## Hand-over, 2026-11-23 about 21:10 UTC
- **Outgoing MAIN:** "MAIN (ICEYfish)", `session_01K5kL4WjxCpfdEjqWh1igWP`, at 600k tokens (the hand-over line). It stops here.
- **Work branch:** `claude/main-coordination`, equal to live plus `PROJECT_STATE.md` commits. Pushed; nothing uncommitted.
- **Live:** Version 156 (`6d14649`), verified. Everything reported to MAIN up to now is merged; no finished work is waiting.
- **First actions for the new MAIN:**
  1. Put your session id in place of `session_01K5kL4WjxCpfdEjqWh1igWP` in `CLAUDE.md` (2 places) and in `PROJECT_STATE.md`'s MAIN line; merge it through the normal process (a docs PR).
  2. Tell the active sessions below your id (the outgoing MAIN already told them a new MAIN is coming).
- **Active tasks (see PROJECT_STATE.md section 5):**
  - T-036 Card Rules Engine 5 (`session_01K5kL4Xff1pQB7F6PZZaw6f`, new): batches 57–61 + Decision Points' engine blockers on `claude/engine-rules`; held, merge all five together.
  - T-035 Deck Brackets (`session_01K5kL4YuykVAb2gKRw17rnU`): verify every built-in deck's bracket at ≥20,000 games; when it lands, send its thresholds to Policy Lab tuning (`session_01K5kL4WiB3WZrTPNucWeMVQ`) to replace Tune.BRACKET_SPEED.
  - T-029 Remote versus 2 (`session_01K5kL4VGPUcfnYXVRzRPpyD`): Play a friend on emulated iPhone/iPad, TURN-over-TLS test.
  - Tutorial 2 (`session_01K5kL4Y7HdHsCLLBiRzf9eJ`): the user's iPad request: in the Practice sample game, warn "the game now plays itself to the end of turn N" when Autopilot to turn is pressed, and don't hold Next on the Loop step (step 19 of 23).
  - Decision Points 3 (`session_01K5kL4XqWbWKz7y7G2bUTMc`): idle until Engine 5 reports the blocker commit (7ba267c), then squad and Will questions.
  - Idle, no task: Card teaching 2, Code Clean-up 2, Combos 2, Features 2, Error fixes 3, App/User Requests 2, PR and Marketing 2, Layout and Settings, Policy Lab tuning.
- **Waiting on the user:** is the Metered relay login in remote.js still live; turn off or re-point the "Unlearned cards report" scheduled task (built-in decks have nothing unread now); fill in r/EDH's rules in docs/promo/posts.md before any posting; Hakbal on hold.
- **The user's rules added this session (in CLAUDE.md):** merge first, then task (finish any pending merge, live with its version, before giving any session new work). Also: "prefill" meant the default game count, now 2,000.

## How a merge goes (as practised this session)
1. Fetch the reported branch; `git merge --no-edit origin/<branch>` into `claude/main-coordination` (batch reports that arrive together).
2. Test once: `node tests/run.js` (≈4 min), `node tools/every-default-sweep.js` when sim.js/decide.js changed (bad 0), `python3 -m pytest -q tests/launch` when server/update/SHELL changed, and the touched UI tests with `--jobs 2` (remote.ui is steady now).
3. Add the whatsnew.json entry (v = live + 1) and PROJECT_STATE lines ("Expected Version N"); commit; push; open a PR to the default branch (it supersedes the sessions' drafts; close those after).
4. Wait for GitHub's 4 checks (engine ×2, windows ×2, ≈7 min; poll in `until` loops of ≤110 s per call), PushNotification "merge started", merge with expectedHeadSha (40 chars), wait for version.js on the live site, PushNotification "live", fast-forward the branch, mark Verified, tell each session.

## Gotchas
- Scryfall needs a User-Agent from Node: the tools use tools/ua.js now (T-026).
- build-deck-index drops bracketEst when a deck states its bracket: that's intended.
- tools/import-decks.js rewrites a changed deck without set codes; to keep printings, swap only the changed lines.
- Drive: the sync folders are "Magic Commanders/ManaBox" (1CwIo9I4bXXajMJ5F3Koj1zjb5VOwzn7Y) and "MTG Max Salt Commander Decks/ManaBox" (1kMuwQfee162UNJc9MW1NIZkkMCVbF2yJ); both are in drive-sync.json.
- Worker restarts can hold reports back; read notifications after a restart before tasking anyone.

## Where things are
- Repository: renamed **ICEYfish**. Live site: https://skyweezydeezy.github.io/ICEYfish/. In these cloud sessions GitHub access is granted under the **old** name `skyweezydeezy/Goldfish-`: keep the git remote on `.../Goldfish-` (pushing to `.../ICEYfish` returns 403), and pass `repo: "Goldfish-"` to the GitHub tools. Redirects make both work. The user may grant the new name later.
- Default (live) branch: `claude/visual-goldfish-calculator-1ztks5`. Every merge into it deploys to GitHub Pages, and the deploy adds a "Version N" commit (`goldfish/static/version.js`). Never edit version.js or the `VERSION` line in `sw.js`.
- Main session work branch: `claude/goldfish-visual-design-3yh2hy` (or your own; CLAUDE.md says which).

## The user's standing rules (all in CLAUDE.md)
- Merge other sessions' finished work, and your own, without asking again once your tests and GitHub's checks are green. Send a PushNotification (the user reads them on their watch) when a merge starts and when it is live with the version number, or has failed. Report the version back to each session whose work went in.
- Engine card-rules batches (`claude/engine-rules`) merge every **5 batches**. Engine fixes the user asks for directly merge at once.
- Long sessions (about 600k tokens) hand over to a fresh session through a note in `docs/agents/`. Do this for yourself too.
- "Less is more" design: tabs are one word each, explanations go behind the ⓘ toggle, report lists fold.
- The app name is **ICEYfish** (not ICEYFISH). "Play a friend" (remote play) was removed in v131, then **restored as it was in v128** at the user's request (PR #69, without the v129 camera scanner). Keep the seat-aware code in versus.js and decide.js.

## How a merge goes
1. `git fetch` the branches and build a `batch` branch from live: `git checkout -B batch origin/claude/visual-goldfish-calculator-1ztks5`, then `git merge --no-edit` each branch or commit. Take the exact commit a session names; some branch heads also carry held engine batches.
2. Resolve conflicts. Usual spots: the sim.js export line (keep every name), `sw.js` SHELL (keep every file), set data (take live's copy, then re-run `tools/fetch-sets.js --query '!"Card"'` for anything missing and `--report` to rebuild the index), and tests/README.md rows.
3. Test: `node tests/run.js` (the full engine suite, about 4–5 min), plus `node tests/run.js --ui <names> --jobs 2` for the touched areas. The usual set is table-fit, versus, versus-fit, decisions, deck-menus, loop, dice, d20, tutorial, remember-state, install and abilities. Also `python3 -m pytest -q tests/launch/test_launch.py` when the launcher or server is touched.
4. Fast-forward the work branch to `batch`, push, open a PR to the live branch, send the "merge started" notification, wait for the GitHub checks (`mcp__github__pull_request_read get_check_runs`), then merge with `expectedHeadSha`.
5. Wait for the "Version N" commit and for `https://skyweezydeezy.github.io/ICEYfish/version.js` to show N. Send the "live" notification, message each session with the version, and fast-forward your branch.

Wait loops must be `until …; do sleep 20; done` (a plain `sleep` followed by other commands is blocked). Start no local http.server on :8800 while tests run; the runner starts its own, and a stray one that dies mid-run makes tests time out.

## Known flaky tests (being fixed by Code Clean-up)
- versus.ui "the game stops and asks for your blocks": seed-dependent; passes on rerun.
- loop.ui and abilities.ui: timeouts under parallel load; pass alone.

## Sessions (all report to the main session)
Live was Version 140 when this note was last updated.
| Session | Id | Area | Branch |
|---|---|---|---|
| Card Rules Engine 2 | session_01K5kL4YNG2qref25DS7t9oH | sim.js rules batches, combos | claude/engine-rules |
| Decision Points 2 | session_01K5kL4Zcst9FYJBqezvRjTK | questions a person is asked (decide.js, sim.js hooks) | claude/decision-points-2 |
| Code Clean-up | session_01K5kL4W7sYVsWQcgDzVLTfX | dead code, flaky tests | claude/code-cleanup |
| Tutorial | session_01K5kL4W83TGViiS66xLyhrQ | tours, sample game, welcome/checklist/tips/What's new | claude/tutorial |
| Features and Enhancements (music, d20) | session_01K5kL4YtUiLPEtX5ytjG6Su | sound, features | claude/clever-lovelace-7ijqfe |
| PR and Marketing | session_01K5kL4WqRN1kBjvWc1Tsngx | docs/promo | claude/site-promotion-qr-code-s3b13i |
| Combo and win conditions | session_01K5kL4WWP7xAdzXoi29ynuk | holding; routes requests to main | none |
| Data Diver (successor) | session_01K5kL4Y1MvoJcQ6QEUCvRD4 | card interactions ("does nothing solo") | claude/nifty-shannon-ikmmqa |
| Error and issue fixes (2) | session_01K5kL4YYZ9n2hdfpzktHqd2 | bug fixes | claude/brave-albattani-rl9zto |
| App/User Requests | session_01K5kL4ZHa2HpBw394qGVGjq | idle; ignores relayed requests | none |

Replaced or archived: Card Rules Engine (session_01K5kL4WeZFox6QLJp181xit), Decision points (session_01K5kL4ZfrioL9gBHkq7n6W6), Error and issue fixes (session_01K5kL4WFecXLYHVpGfBo1Lc, archived at the user's request), Data Diver (session_01K5kL4ZV5pdT7VRQdWo44on, archived), Remember State (session_01K5kL4YWwfWjUctszegSXXM, archived), Remote versus (finished).

## Open items when this note was written
- **More sessions closed on 2026-11-23, with handoffs accepted (notes in docs/agents/):** Sound and effects (SOUND-EFFECTS.md), Remote Versus (REMOTE-VERSUS-HANDOFF.md; its restore request is done in PR #69) and Card-teaching (CARD-TEACHING.md). Archive them once the user agrees.
- **GitHub issue #67** (teach Bilbo, Gratuitous Violence, Hobbit Hole, Mjölnir, Rune of Flight, Samut…) isn't started. Start a fresh card-teaching session with CARD-TEACHING.md as its brief.
- **Scheduled task "Unlearned cards report"** (trig_01QHjLprDix64HKVERVnxXP8, 8am and 5pm Central) fires into the closed card-teaching session. Ask the user to re-point it to the new card-teaching session or disable it.
- **Sound:** the user's Drive audio backup is at v86, the Windows music crackle fix (v79) isn't confirmed by the user, and background music is untested on a real phone. Ask before refreshing the backup.
- **remote.ui flake:** run in parallel, it sometimes times out at the "both devices start the game" step (30 s wait for the WebRTC connection). It passes alone (46/46) and passed 4 of 6 parallel runs on 2026-11-23. Run it with `--jobs 1`, or raise that wait.
- **Sessions closed on 2026-11-23, with handoffs accepted:** Code Clean-up (docs/agents/CODE-CLEANUP.md; close its draft PR #70 as superseded by #69), PR and Marketing (docs/promo/HANDOFF-PR-and-Marketing.md; promotion has **no owner**, so ask the user; promo text may mention Play a friend again), and Combo and win conditions (docs/agents/COMBOS.md). Archive them once the user agrees.
- **Still open from those notes:** the Commander Spellbook snapshot needs a refresh (`node tools/build-combos.js`); the 44 "— Combos" Google Docs in the user's Drive don't update themselves; 16 engine test files have no README row, and the slow engine test files belong to the engine session.
- **The session protocol (T-001)** is in CLAUDE.md, docs/SESSION-PROTOCOL.md and PROJECT_STATE.md. As MAIN, reconcile PROJECT_STATE.md first (it was written before PR #69) and keep it from then on; state lives there, and this note keeps the working knowledge.
- **First task of the new main session:** change the main session id at the top of CLAUDE.md (the "Send finished work to the Visuals session" section) to your own id, and merge that change. Every agent has already been told the new id by message.
- **Tutorial stage 3** (the guided sample games, commit 012cd8f on claude/tutorial) was still being tested by the Tutorial session. Merge it when it hands over. Stage 4 comes after.
- **Code Clean-up** (claude/code-cleanup, about 6 commits in progress) was told to leave the remote-play code alone. Its hand-over is the "final merge".
- **Metered relay:** the login in remote.js may have been deleted by the user after the removal. If remote play can't relay, ask the user for a new Metered login.
- **Engine rules batches held:** 37 (30f9ea4), 38 (6d070b0), 39 (a1747db) and 40 (fded532) are 4 of 5. When 41 arrives, merge the tip of claude/engine-rules together with Decision Points 2's **428db9a** (the sacrifice question title, which batch 39 needs). They clash in castCard0 in sim.js: keep both lines, the engine's `g._sacStats = {…}` first and then decision points' `if (inst.card.a.sacLandCost) {…}`.
- **Tutorial:** stages 1–2 are live (v137). Next is stage 3 (the guided sample game: built-in deck, fixed seed through `G.newGame(deck, opts, seed)` / `G.newPod(…, seed)`). Then stage 4, which the user approved: the welcome card, the first-goals checklist, first-time tips with "Show me", and **What's new**. Not approved: the glossary and a separate tutorial deck.
- **What's new:** the main session writes the changelog line for each merge into the file the Tutorial session defines (likely `goldfish/static/whatsnew.json`). Ask Tutorial for the format.
- **Code Clean-up's hand-over** is the "final merge" of the user's plan (tutorial install, then fixing up the code, then a final merge). The session stopped once on the 5-hour usage limit and was restarted at 12:40 UTC on 2026-11-23.
- Combos session backlog: the Commander Spellbook snapshot refresh (`node tools/build-combos.js`, about 5 min) stays with main.
- GitHub issue #27 (Shalai) is closed (the user closed it as completed, 2026-11-23 04:39 UTC).
- Pages deploy: `pages.yml` retries `actions/deploy-pages` up to 3 times. Marketing's proposal to deploy only from main/master was **not** taken, because the live branch is neither.

## Scheduled tasks
- `trig_01CtyKJTaDFTtwAck3EcLTb5`, a one-shot check at 05:14 UTC on 2026-11-23 (clean-up and final merge), fires into the old main session. Create your own check-ins with send_later.
- Decision Points 2 runs its own check every 6 hours (`trig_01XXHNkr6rJE7pzvesrNwKoe`). The old one, `trig_01TPAraoFJD2BMKcPmShakio`, is disabled and can be deleted.
