# MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA) active since 2026-12-03 ~11:45 UTC
Round 5 running: see PROJECT_STATE.md "Round 5". MAIN 7's note below is kept for reference.

## Hand-over automation (owner, 2026-12-03)
To hand over: push this note, then `fire_trigger trig_013nNZk1k8GZZe2FaamnNoh1` ("MAIN hand-over: start the next MAIN": fresh session, claude-opus-5-5, push notification) with text 'Outgoing MAIN N = session_...; urgent: ...'. The new MAIN sends its id around, archives the old one, updates CLAUDE.md. Never create the next MAIN with create_session (lineage depth). The fired session has no connectors (Drive/Gmail) and its effort is the default: if medium is not applied, the owner sets it in the app.

# MAIN (Visuals) hand-over note, 2026-12-03 ~11:20 UTC (MAIN 7 session_01K5kL4XKnvi4QZXz2KidhCi, context ~500k)

## IMPORTANT: start MAIN 8 from the top, not from MAIN 7
Session lineage limit is 8. MAIN 7 is at depth 7, so a MAIN it starts would be at depth 8 and could NOT create sessions (the round needs 11). The owner starts MAIN 8 as a fresh session in the Claude app (depth 0) on claude/main-coordination, Opus (claude-opus-5-5) medium, with this note as its brief. INT-R4 (depth 8) also could not set reminders; a top-level MAIN fixes both.

## Live
Version 320 (8c0bc26f; PR #354 = Manage decks music fix). Version 319 (7ef9013b; PR #353 = round 4 + autosave off). The owner confirmed the Manage decks music fix on the iPhone (v320): nothing to ask. Fingerprint on live: a9087874bd3ac628b3da104e96ca17f0.

## Owner rules added today (compile session: Opus) (all in CLAUDE.md on live from v319 unless noted)
- MAIN Opus medium; TASK sessions Sonnet medium; compile session OPUS medium (owner 11:25 UTC: "Change compile session to opus"; CLAUDE.md on live still says Fable: change it in your first bundle); watchers Haiku low.
- Rounds: ~ten Sonnet work sessions + one Fable compile session; every round's compile report ends with RECOMMENDATIONS FOR THE NEXT ROUND incl. the SESSION PLAN; MAIN plans the next round from it and passes it on in every hand-over.
- Always merge when green; PushNotification at start and live; confirm version.
- Never regenerate decks/fastest.json in full (only --only=<deck>).
- 'Save every deck I load' off by default (done, v319).

## Active sessions
- W3S Teach watcher session_01K5kL4XojCBgbHUfFVbP9dJ (owner set Haiku low; triggers trig_01XCpjqf5Ng6x6ZYhp5kes7s/:01, trig_01B9jZVcyZN9vCRh66d1E6Qe/:15, trig_01PP1opiXwGiwJqBe6Nhgckc/:30, trig_01PoumpnFVfzdfHnVr7TjgSH/:45). W2S Drive watcher session_01K5kL4WEaMtj4FWUod97NSB (trigger trig_012wv8Zk1xhgVSESVnDrbS6M '34 */4'). Both report to MAIN 7's id: send them MAIN 8's id. CLAUDE.md names MAIN 7 as Visuals: update the id in MAIN 8's first bundle (keep 'Always merge when green' / 'Confirm after').
- INT-R4 session_01K5kL4ZFFP5foB5XQmpTdoo: final report delivered; archive once its note-only commit (usage row + cost correction) is on claude/merge-r4 (get_session unpushed_work false).
- Old W2/W3 triggers are disabled (not deleted): trig_01NFJZUtSNBgpH9yv88c4dxK, trig_01CpmQ4aFchSLpGzkTpMhgcL, trig_01N2P3gYkXzWA3EHNsi2ri8s, trig_01JBT5bsXTaPdVcRQhdsmNFA, trig_01QwjZLK1DYhoRmqHMu4aYQS. Stale one-shot 'Mana Pool refresh' triggers fire into archived MAINs at 11:05 (trig_01GvcaH4AK4zquk61kVtx5dr, trig_01L1iTuVRF35uLbcrAtityad): check the 10:43 pages.yml schedule run yourself (success, no 'Version N' commit, prices asOf today).

## Next: round 5 (from INT-R4's final report, docs/agents/INT-R4.md on claude/merge-r4)
Start only from a green live version (v320). Step 0: re-run the all-cards probe (PROBE-ALL lists predate rounds 3-4) - can be one small Sonnet session or done by the compile session first.
Session plan (INT-R4, compile model changed by owner): 11 Sonnet medium work sessions + 1 Opus (claude-opus-5-5) medium compile session (start the compile session FIRST, give its id to all).
- Wave A (9 parallel): 1 Permissions list (Serra Paragon, Kagha, Melek, Nalia, Assemble the Players, Fortune Teller's Talent, One with the Multiverse, Invoke Calamity, Conspiracy Theorist, Urabrask, Walk-In Closet, Intellect Devourer; shared cast code); 3 cycle/discard events (Drake Haven, Faith of the Devoted, Lightning Rift, Crystalline Resonance, wheel discards -> creatureYard); 4a pod combat vs several opponents, engine + autopilot (Mardu tokens, walkers of non-faced opponents; combat0/resolveCombatVs/pwAssign/podFocus; moves fingerprint); 5 stack leftovers (abilities with targets, player redirect targets, countered disturb -> exile, new targets for copies, Commandeer); 6 prevent/replace damage, NON-combat only while 4a is open (Comeuppance, Selfless Squire); 7 bounce/phase/flicker (Guardian of Faith, Baral's Expertise); 8 dice and library (d20, Deck of Many Things, Contact Other Plane, conditional tutors); 9 modal/Spree/Escalate/pawprint; 10 token gaps (SILENT Treasure lines, amass, copy tokens).
- Wave B (from parent's branch when it reports): 2 Adventure casting + cast from exile (Gorion, impulse draw, Expertise) after 1; 4b seated person's attack choices after 4a. If 1 runs long, its second half is a third wave-B session.
- Size cap ~10 cards or one subsystem per session. Expected ~$45-50 work sessions.
- Brief each with: green live commit; its sim.js regions; card list; 'add NEW lines, never edit the long shared lines' (all 6 round-4 conflicts were one long line edited by two branches); 'do NOT edit tests/README.md, put the row text in the report' (compile session adds rows); one combined check command (own test + fastest-duel + every-default-sweep + fingerprint with ABSOLUTE root); report to the compile session ONLY, then stop (don't watch own CI); the card matrix.
- Compile session: one consolidated report to MAIN; MAIN sends it no additions while a GitHub run is going (7 runs were cancelled in round 4 by pushes; each push cancels the run in progress); owner questions go to MAIN, not the compile session (cuts its wake-ups: it cost $11.15, the dearest).
- Deferred: mana/costs (family 12, pay()), face-down (18), missing keywords (19), family 5 round 2 (Kudo, Ruxa, Sorcerer Class, Danitha, Inventory Management, Hammer, Blademaster Auras), ~125 family-3 lines, cov refresh mid.json/vow.json for Disturb (MAIN).
Round 4 cost: ten Sonnet $42.72 + INT-R4 Fable $11.15 = $53.87 (MAIN not included). Round 3 (Opus): $8.38/session vs $4.27 on Sonnet.

## Gotchas
- tools/autopilot-fingerprint.js needs an ABSOLUTE root. Current value on live: a9087874bd3ac628b3da104e96ca17f0.
- Never switch the main checkout's branch while tests run on it: use git worktrees (MAIN 7 used scratchpad/mc for claude/main-coordination).
- Sessions that end a turn 'waiting on CI' never wake: tell them to check, then report or fix.
- Work sessions' reported 'Tests green' can be premature (FAM-4R3 broke Kiki-Jiki): read the check-run conclusion yourself.
- Owner pending: test overhaul (PR #327, TEST-AUDIT), PR #339 (Teach #335 Humility / #336 Panoptic Mirror), Apps Script redeploy.
- Unlearned cards report now runs in UNLEARNED session_01K5kL4ZvCSJ19TzTAixynnM (Sonnet medium), trigger trig_01GTpMiCb2VExeSszNkQh4b2 (8am + 5pm Central); old Fable trigger trig_01QHjLprDix64HKVERVnxXP8 disabled.
