# INT-R14: round-14 integration (compile and test)

Role: TASK session, integration for round 14 (INT-R14), session_01K5kL4ZRJ7vhiM3FnFVpJvJ. Reports to MAIN (session_01K5kL4WGf8d8A1DrwairbeA; a new MAIN will message its id).
Session model: Opus medium. Branch: `claude/merge-r14`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 2e2ca61f (Version 348).
Plan: docs/agents/INT-R13.md "RECOMMENDATIONS FOR THE NEXT ROUND (round 14)". New this round: INT-R14 starts every work session (MAIN is handing over). Area 10 dropped (weekly limit). Briefs: docs/agents/R14-BRIEFS.md.
Owner decision (2026-12-04 ~09:30Z): continue card rounds toward database-wide coverage (about 6 more rounds). Return the Favor seated default stays 'pass' (no answer).

## Job
Merge each branch at its REPORTED commit in dependency order: R14-01 any time (tool only); R14-02 before R14-03; R14-04 / 05 / 06 any order; wave B (03, 07, 08, 09) after R14-01.
Per batch, from a git worktree at the batch commit: merged tests + neighbours, fastest-duel; every-default-sweep to completion; fingerprint vs the union of branch lines (each branch re-run at its reported head); GitHub "engine" on the pushed head. Matrix rows read by hand.
End: probe shards 0/4..3/4 on the final branch, probe-slices --tested, triage re-run -> docs/coverage/PROBE-R14-FINAL-SLICES.md, TRIAGE-R14-FINAL.md.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|

## Test status
Log:
