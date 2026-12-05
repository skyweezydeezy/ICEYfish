# TEACH-422b: Familiar's Ruse, Release to the Wind, The Kami War // O-Kagachi Made Manifest (issue #422)

Branch `claude/teach-422` from Version 366 (`claude/visual-goldfish-calculator-1ztks5`). Session TEACH-422b (Sonnet medium, restart of a session stopped by the weekly limit). Report goes to MAIN 11.

## What was built (all in `goldfish/static/sim.js`, decide wording in `decide.js`)
- **Familiar's Ruse** (`a.ruseBounce`): the bounce is a cost. As a response (`tryCounter0`) each legal creature is its own way on the 'counter' sheet (`way.bounce`, note "... and return X to its owner's hand"); the autopilot returns the cheapest nontoken, an enters-trigger creature first, and never a token; no creature = no way = it can't be cast. Cast straight from the hand (Practice, a forced cast) `castCard0` asks `target:ruseBounce` AT CAST (Cancel = D.CANCEL before anything is paid; none = null). `spellScore` keeps it in hand in a goldfish (no spell to answer).
- **Release to the Wind** (removal fx with `ownerPlay`/`ownerFree`, the Soul Partition path): exile, the owner (either player) gets a free cast (`grantPlay ... free`, no tax). Autopilot target `releasePick`: its own best enters-trigger permanent (flicker, recast free the same phase) or an opposing TOKEN (ceases to exist); never an opponent's real card. Resolves with no opponent too (`else if (g.opp || f.ownerFree)`). Target is picked AT CAST when there is an opponent (locked), AT RESOLUTION in Practice/goldfish.
- **The Kami War // O-Kagachi**: `~ is all colors` reads ok (the five colors come from the card data, `colorsOf` reads them). Attack trigger fx `kamiWar`: the DEFENDING player (`g.opp`) chooses at resolution (a seated defender gets `target:kamiWar`, default and autopilot = lowest mana value, an invalid/null answer falls back to it); the card returns to the attacker's hand and O-Kagachi gets `eotP += X`. Chapter II (`sagaChapter1`): bounce up to one OTHER nonland permanent (`f.other` excludes the saga, `f.upTo` makes the sheet optional in `doBounce`) + each opponent discards a card. Chapter I stays neutral/opp (Mirror matches only), III was already ok.

## Verification (at the delivery commit)
- `node tests/run.js teach-422`: 74 checks, about 2 s; `VERBOSE=1 node tools/matrix-check.js tests/engine/teach-422.test.js`: 0 gaps. Also pass: teach-ct50, cancel-cast, review298, teach-fgr, sets (663), fastest-duel.
- every-default sweep: bad 0, 3213 turns, 10733 questions, every per-kind count identical to the baseline.
- fingerprint --olog: hash a36ab3a41d0fdc18d34e27b062e113fc on the base AND on this branch (none of the 10 fixture decks has these cards): no changed lines.
- Set data: the two cards were missing (lrw, rix); only lrw, rix, neo, index.json and docs/SETS.md rows were kept, the other 125 files `fetch-sets` rewrites were reverted.

## Gotchas
- A test that puts Mulldrifter/Eternal Witness on the table draws real cards from the library (a Counterspell answers instead of the card under test): the test fills the library with basic lands (`basics`).
- Cancel-cast is tested through `D.resolveSync` (`cancelRun`): `X.seated` returning null is not a cancel.
- Release's coverage line reads neutral/opp (Mirror matches only), like Soul Partition: the uniform label for exile-target lines; the solo flicker works.
