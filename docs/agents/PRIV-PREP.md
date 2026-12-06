# PRIV-PREP (TASK, Sonnet): making the repository private

Branches: `claude/priv-prep` (B1, safe to merge while the repo is public) and `claude/priv-ci` (B2, merge only after the owner decides).

## B1: the updater reads from the site
- `pages.yml` runs `tools/make-update-bundle.py goldfish/static/update` right after the version bump: `update/app.zip` (start.bat, README.md, LICENSE, goldfish/, tracked files only, ~19 MB) and `update/manifest.json` {sha, version, zip, bytes, sha256}. Published at `https://skyweezydeezy.github.io/ICEYfish/update/`.
- `goldfish/update.py`: for ref HEAD it reads the manifest first (`GOLDFISH_UPDATE_SITE` overrides the site), checks size and sha256, installs; if the site fails it falls back to the GitHub path (`GOLDFISH_UPDATE_REPO`, git info/refs + archive zip), which only works while the repository is public. A named branch/tag/commit ref, or `GOLDFISH_UPDATE_REPO` set alone, skips the site (CI's Launch check and mirrors behave as before). Installs made by the old updater compare equal (the manifest sha is the same git commit id).
- Old copies on users' PCs: the old updater keeps working while the repo is public. After the flip it prints "Could not check for a new version" and starts the version they have (no breakage, no updates). They get the new updater only if they ran start.bat once while the repo was still public AFTER B1 is live, so: merge B1, wait a few days (every start.bat run updates), then flip. Anyone else downloads `https://skyweezydeezy.github.io/ICEYfish/update/app.zip` once by hand.
- Tests: `python tests/launch/test_launch.py` (21 tests, network mocked with the fake server): site first and GitHub untouched, up to date reads only the manifest, install by the old updater is current, site down falls back, both down says so and leaves the app, bad manifest or hash is refused, named ref skips the site, env override rules, and the real bundle tool's zip installs.

## Cost of the CI designs (measured Dec 4 00:00Z to Dec 5 20:22Z, 5,197 jobs, minutes rounded up per job)
See the TASK report to MAIN; the table is repeated in `claude/priv-ci`'s `docs/agents/PRIV-CI.md`.
