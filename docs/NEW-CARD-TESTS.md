# New-card tests: `tools/new-card-test.js`

Writes a six-mode test skeleton for one or more cards (CLAUDE.md "Card work": Practice, Goldfish, Duel auto, Duel seated, Pod, Remote).

```
node tools/new-card-test.js "Card A" ["Card B" ...] [--task r16-03] [--append tests/engine/r16-03.test.js] [--out FILE] [--force] [--stdout]
```

- New file: `tests/engine/<task>.test.js` (default task `new-card`); it refuses to overwrite without `--force`. `--append FILE` adds cards to a file this tool wrote.
- **Probe.** Each card is cast once with a seated person in a duel against two creatures. The question kinds that reached the seat decide the Remote rows (`<seat>:<kind>` for seat 0 and seat 1, each picking a different one of two legal options); no question gives an N/A row with its reason. Whether the first question is a cast-time pick (Cancel backs the cast out) decides the Cancel check. The probe's result is printed and kept as a comment above the card's block.
- **Multi-step cards (R16-06).** The probe records every question in order (the steps). A card with two or more steps gets `[Duel seated] sequence` (the kinds arrive in the probed order), a `[Duel seated] Cancel step K` check for each step that is still a cast-time pick (earlier steps take their defaults), and `[Remote sN step K kind]` per seat and step (earlier steps take defaults, step K picks option N, `<seat>:<kind>` must be in the log). A one-question card keeps the plain `[Remote sN]` and `[Duel seated] Cancel` labels, so the CLI and labels are unchanged.
- **Hidden-information picks (R16-06).** A step is hidden when its kind is search / discard / reveal or its options are the caster's own hand or library cards. It adds `[Remote hidden sN] kind`: `remote()` records in `r.shown[device]` the sheets each device presents; the asking device must show the sheet with card names, the other device none (it only receives the answer). This proves sheet routing in the relay, not that the engine state is secret (both devices simulate the same game).
- **Labels** are `<card> [Practice]`, `[goldfish]`, `[Duel auto a]`, `[Duel auto b]`, `[Duel seated]` (legal options, defaults, Cancel), `[Pod]`, `[Pod with a person]`, `[Remote s0]` / `[Remote s1]`. They avoid the word "seat" outside the seated rows so `tools/matrix-check.js` does not credit the wrong mode.
- **Your part.** Each block has `SPEC[card].expect(g, others, mode)` (and an optional `board`). It throws `TODO` until written, so an unfilled skeleton FAILS: nothing passes by default. `mode` is `practice | auto | pod | remote`. A mode that cannot apply becomes `na(label, reason)` with a real reason; a resolution-time target pick is a known issue, not an n/a.
- **Check:** `VERBOSE=1 node tools/matrix-check.js tests/engine/<task>.test.js` must read 0 gaps. The two example cards in `tests/engine/r15-04.test.js` (Control Magic: a cast-time target; Wave Goodbye: no question) were made this way.
- The generated checks use `tests/engine/ct51-lib.js`, a forced cast (mana colours do not matter) and the `remote()` relay of r14-05 / r14-07. A card whose rules need a special board, a stack interaction or a hidden-information reveal needs its own extra checks on top.

## Warnings in `tools/matrix-check.js` (R16-06)
Printed on the card's row and counted in the last line; they do not change the exit code unless you pass `--strict`.
- `SEAT1`: every ok Remote check of the card proves seat 0 only. Seat evidence is `s0`/`s1` or `seat 0/1` in the label, or a `0:kind` / `1:kind` entry in the detail; a Remote check with no seat evidence counts as seat 0. A card whose Remote cells are all n/a is not flagged.
- `WEAKP`: every ok Practice check says only that nothing threw (`no throw`, `does not crash`, `finishes`, `survives`...) and names nothing observed (a zone, life, counters, mana, `result`, a verb such as gains/puts/deals, or a number or any text in the detail). Goldfish cells are no-crash by nature and are not judged.
- The examples in `tests/engine/r16-06.test.js` (Charming Prince: mode > target > target; Demonic Tutor: a hidden library search) were generated with this tool and filled in; matrix-check reads 0 gaps and 0 warnings on them.
- Known quirk fixed: `mkRemote` used to leave one extra copy of the card in the caster's hand (the cast helper adds its own), which skewed hand counts; new files no longer have it.
