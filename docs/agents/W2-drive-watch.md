# W2: Drive deck watcher (hand-over note)

**Role.** TASK session. Each hourly run checks the two ManaBox Drive folders against the built-in deck map and tells the Visuals session (MAIN) only about decks that are new, changed or removed. It never edits, moves or trashes anything in Drive, and never commits or pushes to the repository. Deck imports and card work belong to other sessions.

**Current recipient.** MAIN 7 (Visuals), `session_01K5kL4XKnvi4QZXz2KidhCi`. CLAUDE.md on the default branch may still name an older MAIN id until the next release updates it.

**Scheduled check.** Trigger `trig_01QwjZLK1DYhoRmqHMu4aYQS`, hourly at :34 UTC. The stored prompt is "Hourly Drive deck check ... compare them with drive-sync.json on the live branch. Message the MAIN named in CLAUDE.md only if something is new, changed or removed." MAIN moves this trigger to the new session.

## One check, step by step

1. **Drive listing.** Call `mcp__Google_Drive__search_files` with:
   - query: `('1CwIo9I4bXXajMJ5F3Koj1zjb5VOwzn7Y' in ancestors or '1kMuwQfee162UNJc9MW1NIZkkMCVbF2yJ' in ancestors) and mimeType != 'application/vnd.google-apps.folder'`
   - `excludeContentSnippets: true`, `pageSize: 200`, `orderBy: modifiedTime desc`
   - Folder 1CwIo9I4… is the first ManaBox folder (the older decks). Folder 1kMuwQfe… is the second (Rules Lawyers and the like). Both are scanned in one query.
   - The result is large (about 50k characters, 65 files at last check). The tool saves it to a file under `/root/.claude/projects/.../tool-results/`. Read it with python (`json.load`, key `files`), not inline.
2. **Map.** `git fetch origin claude/visual-goldfish-calculator-1ztks5`, then `git show origin/claude/visual-goldfish-calculator-1ztks5:goldfish/static/decks/drive-sync.json`. Keep the copy in the scratchpad, not the project. Shape: `{"folder": ..., "files": {"<title>": {"deck", "bracket", "id", "modifiedTime", "importedAt", "verified", "verifiedAt"}}}`.
3. **Compare, by Drive id:**
   - **NEW**: a Drive id not in the map's `id` fields.
   - **CHANGED**: the map has the id and Drive's `modifiedTime` is later than the map's `modifiedTime`.
   - **REMOVED**: a map id with no Drive file.
4. **Report.** Send to MAIN 7 with `send_message` only for an item that is new, changed or removed since the last report. One message per deck: title, folder, Drive id, modifiedTime, and the kind of change. Quote the map's modifiedTime for CHANGED. If nothing qualifies, send nothing and end the turn with one short line.
5. **Never** edit, move or trash files in Drive, and never commit or push. This session only reads.

## State kept between checks

- Last Drive count: 65 files. Map at 75039f56 (Version 317): 65 entries.
- Last reported to MAIN:
  - "Q & A [B4] (Q, Your Illustrious Host)", id `1iVRwYqZxQivAaIKkfINNEk7FnOG_hJfn`, new on 2026-12-02 12:35 UTC. Now in the map. Ships in v309 (PR #326).
  - "Cheap Thrills [B4] (Kinnan, Bonder Prodigy)", id `1ucDm0Iw44DE3UtksB-eUYAFS0dScGulT`, new on 2026-12-03 04:35 UTC, sent to MAIN 6. Live in Version 317 and in the map.
- Known harmless mismatch: Cheap Thrills has a Drive modifiedTime of 03:21:18.940Z and a map modifiedTime of 03:21:00.000Z (import rounding). Do not report it as CHANGED.
- No file has been removed since the Q & A check.

## Gotchas

- Drive output is too large to read inline. Use the saved file, and count and compare with python.
- The map copy in `/tmp` was used once. Use the scratchpad for scratch files.
- The Drive connector drops and reconnects between runs. If a call fails, load the schema again with ToolSearch (`select:mcp__Google_Drive__search_files`) and retry once.
- Teach-issue watching is not part of this job. The owner gave it to a separate watcher, W3 (`session_01K5kL4XrsSxikMYggNxbwjR`), after the repo access and scheduling permissions were refused for this session. Do not start a Teach loop here.
- Permissions refused earlier in this session (`add_repo` for ICEYfish, `send_later`). Do not retry them without MAIN's instruction.
