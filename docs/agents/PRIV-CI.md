# PRIV-CI: CI design for a private repository (design D2)

NOT merged until the owner decides to go private. Changes: `tests.yml` triggers, `launch.yml` (pull request into the default branch or dispatch only, no public repo needed), CLAUDE.md wording (Tests section, round-5 rule), TEST-SPEED.md. The names "engine shard i/4" and "engine" and the notes-only skip are unchanged. Merge `claude/priv-prep` (the site updater) BEFORE this, and not before the owner flips: with this merged the Launch check does not go through GitHub downloads any more.

## Measured (gh api runs+jobs, 5,197 jobs, rounded-up minutes, Dec 4 00:00Z to Dec 5 20:22Z = 44.4 h, per 24 h)
- Linux 7,692 min/day, Windows 456 min/day. Tests = 94% of minutes. A Tests run is ~23 min (4 shards x 5.2, plan, engine); ~415 runs/day; 12% of Tests minutes are cancelled runs, 7% failures.
- Rates $0.006 Linux, $0.010 Windows; Pro includes $18.

| Design | Linux min/day | Windows min/day | $/day | $/month | $/month after Pro $18 |
|---|---|---|---|---|---|
| D1 today (every claude/** push) | 7,692 | 456 | 50.7 | 1,521 | 1,503 |
| D2 PR + merge-*/teach-ship-*/default pushes, one dispatch per work-branch report (1.5 each), Launch on PR only | 5,358 | 181 | 34.0 | 1,019 | 1,001 |
| D3 = D2 with the dispatches on a self-hosted PC | 2,817 hosted + 4,698 on the PC | 181 | 18.7 | 561 | 543 |
| D3-full: all Tests on the PC | ~200 hosted + ~9,500 on the PC | 181 | 3.1 | 92 | 74 |

Self-hosted: PC must be on, one job at a time per runner service (4 services, 8+ cores for ~6 min wall per run, ~100 runs/day max), private repository only (a public repo's PR could run code on the PC), no Windows runner (Launch stays hosted), same node/python as CI, dedicated user or container. D3-full is not feasible on one PC.
Biggest levers inside D2: dispatch once per report (not per fix), no stacked pushes to bundle branches (compile pushes the newest batch only), cancel superseded runs (on).

## Process changes (made in this branch's CLAUDE.md)
Work sessions dispatch the suite once when ready to report and report the run id (replaces "engine green on its pushed branch"); compile sessions that pushed each batch "so CI runs while the next batch is tested" (rounds 14/16) keep it only for claude/merge-*; Teach on-the-hour bundles (claude/teach-ship-HH) keep their push run; MAIN's waits key on the dispatch run id.
