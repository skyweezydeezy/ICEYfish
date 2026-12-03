# MAIN (Visuals) hand-over note, 2026-12-03 ~08:15 UTC (MAIN 6 session_01K5kL4ZxysNCqhVJunHWqUB, context ~405k)

## Live
v317 (PR #351). Live branch claude/visual-goldfish-calculator-1ztks5. Fingerprint 68b2349203aec45e5805b3e8bad88d2e. Releases today: v315 wave A (#347), v316 wave B + Teach #348/#349 + 8 Codex fixes (#350), v317 Cheap Thrills deck + Snake/Sprite + seat parity + follow-ups (#351). Details per release in PROJECT_STATE.md.

## Owner rules added 2026-12-03 (in CLAUDE.md on live since v316, except the id)
- Every session incl. MAIN: Opus (claude-opus-5-5), effort medium.
- Start sessions as needed, up to 10 deep.
- Always merge when green, no asking (still PushNotification at merge start and when live, confirm version).
- Never regenerate decks/fastest.json in full; only --only=<deck> for stored wins that stop replaying; every deck must have an entry.
- CLAUDE.md on live still names MAIN 6 (session_01K5kL4ZxysNCqhVJunHWqUB) as the Visuals session: the new MAIN updates the id in its first bundle and also tells W2/W3.

## Method that worked
- Integration session (Opus) per bundle on claude/merge-vNNN from live; MAIN adds whatsnew (indent 2, ensure_ascii False, newest first, v = live+1), opens ONE draft PR, subscribes, dispatches tests.yml (GitHub often doesn't start it), waits checks + Codex. Codex findings: split among reproduce-first fixer sessions on branches off the bundle; MAIN merges them in, re-runs affected tests + every-default-sweep, pushes, merges when green (gh api PUT pulls/N/merge with sha), dispatches pages.yml, waits for 'Version N' + Pages success, PushNotifications, closes Teach issues with 'Live in Version N', closes superseded PRs, records PROJECT_STATE.
- tests/engine/version.test.js checks CLAUDE.md for 'Always merge when green', 'Confirm after', and the version.js rule: keep those words.
- claude/main-coordination has unrelated history to live (can't merge live into it); it only carries PROJECT_STATE.md and this note.

## Active sessions
None besides the watchers: W3 Teach watcher session_01K5kL4XrsSxikMYggNxbwjR (hourly triggers), W2 Drive deck watcher session_01K5kL4Zr2AQrxT1H5a6ScDn. Both report to MAIN 6's id: send them the new id.

## Next
1. Tell W2/W3 the new MAIN id; archive MAIN 6.
2. Start round 3 per family (fam-1..4, briefed from docs/agents/fam-N.md on live) plus one session for the 'Open follow-ups after v317' list in PROJECT_STATE.md; bundle them as v318 with the CLAUDE.md id change.
3. Teach issues first whenever W3 reports one.

## Every hand-over (owner rule 2026-12-03)
Pass on the latest compile session's RECOMMENDATIONS FOR THE NEXT ROUND and what was done with them (areas assigned, process changes applied).
