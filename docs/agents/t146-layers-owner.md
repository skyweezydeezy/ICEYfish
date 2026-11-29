# T-146 layers (CR 613): hand-over from Rules 3 (layers owner)

Branch `claude/t146-layers-c` @ 681a539 (merge of Rules 5's layers 6/1/2 into merge-v252; in v253). Earlier parts are live: stage 0 (v246), layer 7 (v247), 7d + dependency framework (v248+), Rules 4's layers 4-5 (v252).
Design: `docs/briefs/t146-layers.md`. Other notes: `docs/agents/t146-b.md` (layers 4-5), `docs/agents/t146-c.md` (layers 6/1/2).

## What exists (all in `goldfish/static/sim.js`)
- `opts.layers` (default on; `ISF_LAYERS=0` = old engine; fingerprint with it off must stay equal to the base).
- Timestamps: `nextTs(g)`, one counter per match; `perm.ts`; timed effects carry `ts` (baseEot, baseTimed, setT/setTs, animated.ts, kwFx, ctl).
- `chars(g, p)`: types, subtypes, colours, abilities, power/toughness, controller, and `effects[]` ({layer, ts, src, text, p, t, kw, overridden?}) in CR order; unconverted effects are one 'legacy' 7b line so effects always sum to power/toughness.
- Layer 7: `setActive/baseSets/baseLegacy/layer7` (latest base-setting effect wins, replaces CDAs), `switchPT` (7d), `powerOf/toughnessOf` wrappers over `powerRaw/toughnessRaw`.
- `G.layers = { LAYER_ORDER, order, evaluate, dependsOn, cloneSt }`: generic dependency (613.8a/b) and 613.6 group evaluator; tested on synthetic Blood Moon + Urborg and Opalescence + Humility (`tests/engine/t146-dependency.test.js`). NOT yet used by the engine's real cards.

## Not done (in order)
1. **Wire real Blood Moon vs Urborg through `G.layers`**: Rules 4's land-type effects (layer 4, timestamp order) are in `fxList`/`fxTable` (see t146-b.md); convert them to effect records with `exists`/`appliesTo` so Blood Moon goes first whatever the timestamps (live bug: with Blood Moon out, a basic Forest must not tap for {B} from Urborg).
2. Humility + Opalescence dependency (t146-c.md "Left" item 1; Humility's layer 6 depends on Opalescence's layer 4).
3. Wandering Fumarole: the animated land gains "{0}: switch power and toughness" (`switchPT`, `a.switchSelf`, as Aeromoeba); animation is Rules 4's.
4. Keyword counters and Anger/Wonder grants have no timestamps; exchange effects "until end of turn"; morph/disguise copies (t146-c.md items 3-5).
5. Stage 6: make layers the default everywhere, and expose `chars().effects` as "why is this 5/5" for a UI session (MAIN 4: a UI session after stage 5).

## Gates (every stage)
Its tests (`tests/engine/t146-*`), full suite, `every-default-sweep` with priority on and `ISF_PRIORITY=0` (bad 1 = the known T-118 pair loyalty-program v zimone seed 12, nothing else), fingerprint with `ISF_LAYERS=0` equal to the base and every moved line explained with layers on, bench within +20% (run alone; this machine swings +-8%).

## Gotchas
- `fastest-duel.test.js` fails on merge-v252 and mine alike (second-breakfast vs second-draw, stored turn 4, replay 5): regenerate `goldfish/static/decks/fastest.json` with `node tools/fastest-kill.js`.
- Compare fingerprints against the base commit computed on the same machine, never an old hash.
- `p.kwFx`, `p.ctl`, `p.cv` are copy-on-write (dry clones share perms).
- Do not call `powerRaw/toughnessRaw` directly: use `powerOf/toughnessOf` (7d).
- A seated person's `ask` is replayed on copies: never keep per-game state that only a played copy would set.
