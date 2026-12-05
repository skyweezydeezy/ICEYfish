# New-card tests: `tools/new-card-test.js`

Writes a six-mode test skeleton for one or more cards (CLAUDE.md "Card work": Practice, Goldfish, Duel auto, Duel seated, Pod, Remote).

```
node tools/new-card-test.js "Card A" ["Card B" ...] [--task r16-03] [--append tests/engine/r16-03.test.js] [--out FILE] [--force] [--stdout]
```

- New file: `tests/engine/<task>.test.js` (default task `new-card`); it refuses to overwrite without `--force`. `--append FILE` adds cards to a file this tool wrote.
- **Probe.** Each card is cast once with a seated person in a duel against two creatures. The question kinds that reached the seat decide the Remote rows (`<seat>:<kind>` for seat 0 and seat 1, each picking a different one of two legal options); no question gives an N/A row with its reason. Whether the first question is a cast-time pick (Cancel backs the cast out) decides the Cancel check. The probe's result is printed and kept as a comment above the card's block.
- **Labels** are `<card> [Practice]`, `[goldfish]`, `[Duel auto a]`, `[Duel auto b]`, `[Duel seated]` (legal options, defaults, Cancel), `[Pod]`, `[Pod with a person]`, `[Remote s0]` / `[Remote s1]`. They avoid the word "seat" outside the seated rows so `tools/matrix-check.js` does not credit the wrong mode.
- **Your part.** Each block has `SPEC[card].expect(g, others, mode)` (and an optional `board`). It throws `TODO` until written, so an unfilled skeleton FAILS: nothing passes by default. `mode` is `practice | auto | pod | remote`. A mode that cannot apply becomes `na(label, reason)` with a real reason; a resolution-time target pick is a known issue, not an n/a.
- **Check:** `VERBOSE=1 node tools/matrix-check.js tests/engine/<task>.test.js` must read 0 gaps. The two example cards in `tests/engine/r15-04.test.js` (Control Magic: a cast-time target; Wave Goodbye: no question) were made this way.
- The generated checks use `tests/engine/ct51-lib.js`, a forced cast (mana colours do not matter) and the `remote()` relay of r14-05 / r14-07. A card whose rules need a special board, a stack interaction or a hidden-information reveal needs its own extra checks on top.
