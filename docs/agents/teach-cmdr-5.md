# Handoff: Teach commanders slice 5 (lines 201-250, Tayam to Zur)

Branch `claude/teach-cmdr-5`, table `ABS_TC5` not needed (rules sit in one `// ---- Teach commanders slice 5 (TC5)` block before rules batch 55 in `analyze`). Test `tests/engine/teach-cmdr-5.test.js` (82 checks, 61 fail on the old engine).

## Done
- Library: all 50 printings filed with `node tools/fetch-sets.js --printings <list>` (new option; new sets h1r, piko, pl22, pz1, slx).
- Every line of the slice reads ok or neutral: Squirrel Girl (enters AND attacks), Wandering Minstrel (`tc5TownPump`), Yisan (`tc5Yisan`), Yidris (`g.yidris`, extra cascade at cast), Witherbloom (reducer `affCreatures`), Vohar (`tc5Vohar`, exile-instead), Great Goblin (hooks in `countersPutAfter` and `fireDies`), Thranduil (`thranGrants`: menu, autopilot loop, mana units), Tayam (`statics.enterKw`, cost `remAmong`, `tc5RemoveCounters`), Master of Keys (`a.breach = 'ench'`), Sixth Doctor (`statics.sixthDoc`, `inst._copyNoLegend`), Necrobloom (`dredgeDraw` in `draw`), Unctus (`statics.tapLoot`, `tc5TapLoot`, `tc5Blueify`), Wernog and Thada Adel (neutral/opp mirror rules), Fourteenth Doctor (`tc5Doc14`, `a.cloneYardDoctor`), Tetzin / Golden-Gear Colossus (`tc5Craft`, `tc5TransformDfc`, trigger flags `dfcOnly`, `legendaryOnly`).
- Checks: t145 + mana-sources + builtin-decks + teach: 65 files pass; every-default sweep bad 1 (the known loyalty-program v zimone, seed 12); fingerprint identical to live (cb7483321658846e7547a42600693915).

## Gotchas
- `hasSubtype` wants lowercase subtypes. Flags set as `a.xxx` become table facts automatically (`tableHas(g,'xxx')`).
- The mana-tap loot for Unctus gets a throwaway event list (no log line); attack and ability taps log.
- Wernog/Thada: goldfish opponent is a stand-in (investigates above 4 life).
- `fetch-sets.js --report` rewrites many unrelated sets; keep only your cards' files, index.json, SETS.md.

## Next action
MAIN merges; no work left in this slice.
