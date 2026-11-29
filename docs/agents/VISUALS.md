# MAIN (Visuals) handoff: MAIN 4 -> MAIN 5 (2026-11-29 ~00:55 UTC)

MAIN 4 = session_01K5kL4X71yAbkpEVcRH5Z38 (Opus; context passed 650k). **MAIN 5 runs on Sonnet/medium** (owner, 00:45 UTC: most cost-effective model per role). Read this, CLAUDE.md and PROJECT_STATE.md (both on claude/main-coordination; PROJECT_STATE section 2 top has tonight's owner decisions), then check them against the repo.

## Owner decisions in force (newest first; all in PROJECT_STATE section 2)
1. **Save weekly usage until Friday** (~60% left at 00:40; resets Fri). Fewer sessions, slower pace, batched releases. Cheapest model per role: MAIN Sonnet/medium; rules/teaching Sonnet/medium; deck imports Sonnet/low; Drive watcher Haiku/low. **No Workflow runs, no parallel subagents, no ultracode in any session.**
2. **Stop and assess after the current rules list** ("everything assigned": T-145 all, T-146 layers all, Fae Accompli + Storm decks). Then write the assessment (where ICEYfish stands vs "every interaction accurate", counts by category, options) and ask the owner. No new rules tasks meanwhile; Teach requests and error fixes still go through.
3. Standing rules (CLAUDE.md): standing yes to merge when local gates + 4 GitHub checks are green; push-notify at merge start and at live with the version; merge first, then task; Teach to the top; end replies with opt-in next steps.
4. Owner asked (open): should "Request Cards to be added" work for every user? Waiting for the Apps Script /exec URL (directions given in chat; docs/briefs/ticket-endpoint-setup.md). When it arrives: set `endpoint` in goldfish/static/ticket-config.js, release, send a test ticket.

## State at handover
- **Live: Version 246** (stage 0 of layers). **v247 = PR #221** (claude/merge-v247 @ 3969abe: layer 7 + CT16 batches 3-4), local gates green (engine 327, sweep bad 0, fingerprint 5c5d9517 layers on = off), checks were running at 00:38; MAIN 4 scheduled a check-in (fires into MAIN 4). **First action for MAIN 5: check PR #221's 4 checks; if green, merge (method merge, expectedHeadSha 3969abec0f65f39843f6ade40d42640c754fd613), wait for Pages, push-notify "Version 247 is live", update PROJECT_STATE.**
- Releases tonight v235-v246 are in PROJECT_STATE section 3.
- Fingerprint on live v246: 04c38fb7d3cb80d704fb7fa7368261a4 (v247 expected 5c5d9517...).

## Queue for v248 (in this order)
1. CT18 G-O (claude/t145-go, latest head): already merged CT16 d4100da and adopted CT16's names (gainKw, kwEach, kwTarget, mustAtk). Tell CT18 when v247 is live; it merges live, re-runs gates, reports, then stops (scale-back).
2. CT16 batch 5 (claude/t145-honest-triggers @ 4b43e66 or later).
3. CT17 A-F batches 1-2 (claude/t145-af @ 21293bc or later). Overlaps likely in the absorbs tables and the known-partial fixture.
4. CT19 P-Z batch 1 (claude/t145-pz @ 54dd322). It ALSO built Snakeskin Veil and a counters `eotKw` flag: overlaps CT16's gainKw. If it conflicts, send it back to CT19 to reconcile with live (keep CT16's names), as was done with CT18.
5. Rules 3 layer 7d + dependency framework (claude/t146-layers @ 671f883: 18225b0 = 7d, 671f883 = G.layers order/evaluate, 613.8 + 613.6; fingerprint unchanged). Real cards get wired in when Rules 4/5 work lands.
- At every merge: generated files (docs/SETS.md, data/sets/*.json, data/fuzzy-index.json) conflict -> take one side, regenerate with `node tools/fetch-sets.js --report` and `node tools/build-fuzzy-index.js` on the merged engine; then regenerate tests/fixtures/t145-known-partial.txt with `node tools/engine/t145-known.js` (it is generated). NEVER `git commit -a` during a conflict (MAIN 4 did once and committed conflict markers; caught before push).
- A real sim.js conflict between two sessions' handlers: don't hand-merge big logic; send it back to the later branch's owner to reconcile with live by behaviour.

## Teach requests (top of queue, merge on their own)
- **CT13** (session_01K5kL4YTDSHuWHUJbt2CUeA, ~654k ctx): Fae Accompli cards (Eternal Scourge, Mayhem Devil, Beseech the Mirror, Veil of Summer, Animate Dead, Necromancy) + **Mystic Sanctuary bug** (owner-reported 00:1x: enters untapped T1 and taps for U; must enter tapped unless 3+ other Islands; "enters untapped" trigger fires even when tapped). Branch claude/card-teaching. After it reports: merge alone, then CT13 hands over/stops; archive it.
- **CT20** (session_01K5kL4ZjvJamkvuMKpUQmGg, new, standing Teach session): Storm deck cards (Storm Force of Nature, Samut the Tested -7, Hazoret's Undying Fury, Splinter Twin + Pestermite/Exarch combo, Zealous Conscripts). Branch claude/card-teaching-20.
- After each Teach is live: start the deck-import replacement (below) to re-run that deck's bracket check + fastest-kill, then add the deck.

## Sessions (all Sonnet/medium unless noted)
| Session | Id | State |
|---|---|---|
| Rules 3 (layers A: 7, dependency, default-on; will absorb B/C leftovers) | session_01K5kL4YrF2xu8XPhzn2todg | continues (single layers session) |
| Rules 4 (layers 4-5) | session_01K5kL4XzfmLbYUbzHEEuxY9 | finishing current stage (Blood Moon/Urborg live bug), then hand-over note docs/agents/t146-b.md, stop -> archive after merge |
| Rules 5 (layers 6/1/2) | session_01K5kL4Wzvc76nzZ3L9WLaXu | finishing current stage (Control Magic/Threaten, Sudden Spoiling), note t146-c.md, stop -> archive after merge |
| Card teaching 16 (T-145) | session_01K5kL4X5mpGPHFTypDWbi2Y | continues as the single T-145 session, slow pace; give it the notes t145-af.md / t145-go.md / t145-pz.md once CT17-19 are merged |
| Card teaching 17 (A-F) | session_01K5kL4XzAzutiHQJXPDfG52 | finishing batch, note, stop -> archive after merge |
| Card teaching 18 (G-O) | session_01K5kL4XsSgL54n2QyXxZ3hW | waits for v247 live, then final report, note, stop -> archive after merge |
| Card teaching 19 (P-Z) | session_01K5kL4WpJtM2aHDzQULsu5k | stopped; note pushed; archive after its batch merges (or after reconcile) |
| Card teaching 13 (Teach) | session_01K5kL4YTDSHuWHUJbt2CUeA | last Teach, then stop -> archive |
| Card teaching 20 (Teach) | session_01K5kL4ZjvJamkvuMKpUQmGg | standing Teach session |
| Deck Brackets 3 | session_01K5kL4YcBh9ANfXmUy98ymh | STOPPED; hand-over docs/agents/DECK-BRACKETS-HANDOVER.md on claude/handover-deck-brackets. Start a fresh Sonnet/**low** deck session from it only when a Teach goes live; archive DB3 then. Decks held: claude/decks-fae-accompli (claim B5, preview B4), claude/decks-storm (claim B4, preview B4). |
| Drive watcher 2 | session_01K5kL4Zr2AQrxT1H5a6ScDn (Sonnet/low) | every 4 h (trig_01QwjZLK1DYhoRmqHMu4aYQS). Owner wants Haiku/low: replace at a quiet moment (same prompt; it names "the MAIN in CLAUDE.md"). |

## Scheduled tasks
- Teach watch trig_01FDfMCz6oxPYXbxKFxzgFnn: every 2 h at :11, fires into **MAIN 4** -> re-create it bound to MAIN 5 (create_trigger with the same prompt, persistent_session_id = MAIN 5) and disable this one.
- Drive watcher trig_01QwjZLK1DYhoRmqHMu4aYQS (watcher 2). Old watcher trigger trig_01CfGKHB23EaBHgtdnZdixNY disabled.
- Unlearned cards report trig_01QHjLprDix64HKVERVnxXP8 (8am/5pm Central, its own session) - owner's; left as is.

## First actions for MAIN 5
1. PR #221 (v247): check, merge, Pages, notify, PROJECT_STATE.
2. Update the Visuals session id in CLAUDE.md (two places) to MAIN 5 in the first release; also update CLAUDE.md's "Models" section to the owner's new rule: "cheapest model that does the job accurately: Sonnet/medium for MAIN and rules/teaching; Sonnet/low for deck imports; Haiku/low for mechanical checks; no workflows, parallel subagents or ultracode".
3. Re-create the Teach watch trigger bound to MAIN 5; archive MAIN 4 (nothing of it is unmerged; its worktrees are local only).
4. Tell CT18 v247 is live; build v248 from the queue above.

## Session naming convention (owner, 2026-11-29 ~00:50 UTC: "bring the naming conventions into order ... so we can easily track and follow each individual one")
Title: `<WORKSTREAM> · <scope> · <status> · [<handle>]`
- WORKSTREAM, uppercase, with the task id when there is one: `MAIN`, `T-146 LAYERS`, `T-145 HONEST CARDS`, `TEACH`, `DECKS`, `WATCH`. A new task gets `T-<id> <SHORT NAME>`.
- scope: what this session owns (e.g. "cards A-F", "B: types & colours (layers 4-5)").
- status: `active` / `finishing, then stop` / `stopped, awaiting merge` / `handing over to <handle>`. MAIN updates it with set_session_title whenever it changes.
- handle in brackets, short and stable: `[MAIN 5]`, `[Rules 3]`, `[CT20]`, `[DB4]`, `[W3]`. A replacement takes the next number (CT20 -> CT21). Use the handle in PROJECT_STATE, reports and messages.
- Tags: every session gets `iceyfish` plus one `ws:<workstream>` tag (`ws:main`, `ws:t146-layers`, `ws:t145-honest-cards`, `ws:teach`, `ws:decks`); add `ws:<new>` for new workstreams. Create sessions with the title in this form and the tags set.
- Branches already follow `claude/<task-id>-<short-name>`; keep doing so.

## Gotchas
- GitHub repo was renamed to skyweezydeezy/ICEYfish; the GitHub MCP only accepts repo "Goldfish-" (it redirects). PR events don't wake MAIN (Claude GitHub App not installed): use send_later check-ins ~15 min after opening a PR.
- The coordination branch locally: use a worktree or a branch made from origin (the clone is shallow; don't reset).
- UI files tap-swipe, sound, versus, sample-on-table time out under parallel load; re-run alone before blaming a change.
- Generated-file conflicts: regenerate; fixture t145-known-partial.txt: regenerate with t145-known.js.
