# T-147 top bar audit (before = Version 252, after = this branch)
Screenshots: `before/` and `after/` (top 150px of every tab; `-bar-` = bar always shown, `-focus-` = table focus on, bar opened with ☰). Measured by `tests/ui/topbar-consistent.ui.js` (`TOPBAR_TABLE=1` prints the boxes).

The markup was already one header (index.html); every difference came from per-tab CSS.

| Where | What differed before | Cause |
|---|---|---|
| Practice, phone portrait (<=600) | logo, card-source pill, version pill, sound and help hidden; bar 74px vs 124px; tabs moved up a row | styles.css `body[data-view=table] .topbar .brand/.status-pill`, `.top-sound`; tutorial.css `.top-help` |
| Practice, phone landscape (<=1180 x <=500) | same, plus bar padding/gap and tab size changed (43px vs 91px) | styles.css `body[data-view=table] .topbar/.tab` |
| Practice, every size, bar shown | full-screen button hidden; pills/sound shifted right | styles.css `body[data-view=table]:not(.tfocus) .topbar .fs-btn` |
| Duel and Pod, phone <=600 | logo, pills, sound, help hidden; full-screen button jumps to the left edge | versus.css, tutorial.css |
| Table focus, ☰ opens the bar (Practice, Duel, Pod, all sizes) | version/card pills and brand text hidden, extra 8px bottom padding, 3px taller; Duel/Pod added a "⚙ Settings" button inside the bar that pushed everything left (desktop: -106px) | styles.css `body.tfocus.tbar-open`, `.focus-leave` |
| Build, Mulligan, Simulate, Odds, Puzzle | identical (reference) | |
| Tab labels/order | identical everywhere (Build, Mulligan, Practice, Simulate, Odds, Duel, Pod, Puzzle) | |

After: all eight tabs have the same parts in the same boxes (within 1px) at 390x844, 844x390, 820x1180, 1180x820 and 1440x900, with the bar shown and with it opened over a table. The "⚙ Settings" leave button now hangs under the bar (absolute) instead of sitting in it.
