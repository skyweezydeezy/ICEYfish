# Handoff: Teach commanders slice 1 (TC1), lines 1-50 of the owner's commander list

**Status:** DONE. Branch `claude/teach-cmdr-1` (TASK session, Sonnet/medium). Reports go to MAIN (`session_01K5kL4VxEMgnhPrTqLSkxqH`). Test: `tests/engine/teach-cmdr-1.test.js` (68 checks).

- **Library:** 15 commanders were missing and were added with `tools/fetch-sets.js --query` (Abaddon, Anhelo, Ashling the Limitless, Avatar Aang, Bard, Bjorna, Borborygmos and Fblthp, Brigid, Cecily, Codie, Cormela, Crystal, Doctor Doom, Ellivere, Elmar). Only the set files that hold them were kept (the query rewrites coverage in every set: revert the rest).
- **Taught (every line ok):** Azami, Anje Falkenrath, Brallin, Captain Sisay, Breya, Cormela, Ellivere (real Virtuous Role Aura token), Cecily, Borborygmos and Fblthp, Avatar Aang (bend events + {W}{U}{B}{R}{G} cost reduction), Anhelo (casualty 2), Ashling the Limitless (evoke {4} grant, sacrifice-copy with the end-step payment).
- **Left:** nothing in the slice. The other 37 cards already read ok or neutral.

## Engine pieces (all additive, unique names)
- `ab.xc` on `a.activated`: an extra cost or requirement (`tap` an untapped type, `discard`, `sac` artifacts, `sub` a creature type to aim at). `xcWhy` (menu reason), `xcPay` (chooses and pays; checks the combined mana still works first), `tcAuto` (autopilot, own gates). Hooks: one fragment in the abilities menu `why`, one before `if (ab.tap) p.tapped = true` in the menu, one line in `useAbilities`.
- fx: `tcRole`, `tcBreya`, `tcShrink`, `tcKwSub`, `tcFree`, `tcBorbo`, `tcTuck3`, `tcBendAll`, `tcAshling`. Trigger flags `needMadness`, `enchanted`. `tokenCard` takes `spec.typeLine`.
- `bendDid(g, kind, ev)`: records waterbend (in `pay` when `cost.wb`), earthbend, firebend (`firebendMana`), airbend (`airbendPerm`) in `g.bendSet` and fires `kinds: ['bend']` triggers.
- `statics.tcCasualty`, `statics.tcEvoke`, reducer `{ filter: 'tcFive' }` (cost: a matching coloured pip per colour, else one generic).
- The reader block sits right after `traceStart` in the parse loop; helpers sit before `function decide`.

## Gotchas
- `analyze` caches by card id/name: a test card made from another card must change `id`, `front_oracle`, `faces`, `cov`.
- The autopilot's evoke needs an enter trigger worth 2 (`fxValue`): draw 2 is 1.5.
- Every `sim.js` edit must wait for a running suite to end.

## Review findings (Codex bot on PR #279), all verified and fixed with a failing-before test
Breya's autopilot mode kept (`pre`), combined cost checked before paying, planeswalker damage, Anje's land to graveyard (`landToYard`), Ellivere on your own hexproof creature, indestructible with -4/-4.

**Next action:** none; MAIN merges when green.
