# T-146: the layer system (CR 613), design note

TASK session "Rules 3". Base: live Version 244 (`4e8e807`). Branch `claude/t146-layers`. Step 1 of 2: this note. Nothing is built until MAIN accepts it.
Roadmap line 3 (`docs/briefs/rules-roadmap.md`). Goal (user, 2026-11-28): "make me/users better Magic players. I need to know every interaction thoroughly accurately."

## 1. Where the engine computes characteristics today

There is no layer system. Every characteristic is a hand-written sum or a pile of `if`s, read at the moment of asking. Evidence (all `goldfish/static/sim.js` at v244):

| Characteristic | Where | How |
|---|---|---|
| Power / toughness | `powerOf` / `toughnessOf` (~4696-4708) | One long sum: printed or animated base + counters + `anthemsFor().dp/dt` + `condAnthem` (dyn bonuses, life anthems, devotion, ...) + `eotP/eotT` + `g.eot` + CDAs (`countWhat`) + `perEach`, minus `oppMinusOf` and slime. |
| "Becomes base P/T X" | `condAnthem` (Porcelain Gallery, `baseTimed`, `baseEot`, World Ooze), `setT` (`treeSwap`) | Turned into a **delta** `X - printed` added to the sum. Several such effects add their deltas together. |
| Types | `p.card.a.isCreature` (223 reads), `isCreaturePerm` (809 reads: card type, `p.animated`, `p.noCreature`, `p.asLand`), `p.addTypes` (4), `type_line` regexes | Types are card properties plus ad-hoc flags. No type-changing effect list. |
| Subtypes (land types) | `info.allSwamps`, `info.allForests`, `info.landsAnyColor`, `moonOf` | Flags read only inside `manaUnits`; the land does not actually become a Swamp or Mountain anywhere else (`type_line` regexes still see the printed line). |
| Colour | `colorsOf(g, card)` (46 reads) and raw `card.colors` (165 reads) | `colorsOf` knows exactly one effect (Mycosynth Lattice) and works on a card, not a permanent. Colour anthems (Caged Sun, Heraldic Banner, Gauntlet of Power) read `card.colors` directly. |
| Abilities / keywords | `hasKw` (~4709-4742, 198 call sites) | ~40 special `if`s in a fixed order, then `card.a.kw`, `eotKw`, counters, anthems. `eotNoKw` (Sudden Spoiling) returns false for every keyword first, whatever the timestamp. |
| Control | position in `g.battlefield` vs `g.opp.battlefield`; `p.owner`, `p.stolen`, `returnEot`; `stealPerm`, `handOver`, `sendHome` (~9590-9610) | Control = which array holds it. Giving back always goes to the **owner**. |
| Copy | `copyToken`, clones (`zombieCopy`, mirrorCopy) | Copy at the moment of creation; no copiable-values model and no layer 1. |
| Cache | `bfInfo(g)` keyed on `bfVer` (`touch`) | Anthem list, producers, etc., rebuilt when the board changes. The right hook for a layer cache. |

### Where the order is wrong (concrete pairs)

Each of these I can show with the engine code; they become tests when built. "Engine" is what v244 does; "CR" is the rule.

1. **Blood Moon + Urborg, Tomb of Yawgmoth** (CR 613.8, 305.7). CR: Blood Moon's type-setting makes Urborg a Mountain and removes its ability; Urborg's effect depends on it, so Blood Moon goes first and nothing becomes a Swamp. Engine: `manaUnits` makes the nonbasics Mountains (right), but `info.allSwamps` is set from the card on the board, so a basic Forest also taps for {B} (~4805). Wrong.
2. **Humility + Opalescence** (CR 613.8, 613.1d/e/f). CR: Opalescence's effect (layer 4: other enchantments are creatures, then 7b: base P/T = mana value) and Humility's (layer 6: lose all abilities; 7b: base 1/1) interact by timestamp, with a dependency (Humility's layer-6 effect on Opalescence depends on Opalescence's layer-4 effect creating the creature). Result depends on which came first (a 4/4 vs a 1/1 Opalescence, and what the other enchantments are). Engine: neither card has any effect (their text is not parsed; they appear only in `combos.json`/bracket floors). Even a hand-coded pair could not be ordered: `animated` and `kw` are separate flags with no timestamps.
3. **A P/T-setting effect + a +1/+1 counter** (CR 613.4b, 613.4c). CR: set base (7b) first, then counters and anthems (7c), regardless of timestamp. Engine happens to match here because the set is a delta added to a sum, but only by arithmetic accident: **two set effects add** their deltas. Example: Will Kenrith's `baseTimed` (0/3) and Biomass Mutation's `baseEot` (X/X) on one creature give `printed + (0-printed) + (X-printed)`, not "the later effect wins" (613.7). Also **a characteristic-defining ability is overridden by a 7b set** (CR 613.4a then 613.4b): Biomass Mutation on a creature with a CDA (a `cda` card, `perEach`, `cdaDevotion`) still adds the CDA on top of the set value.
4. **Animation + anthems** (Bello, Opalescence, Starfield of Nyx, manlands). CR: becoming a creature is layer 4, base P/T 7b, "other creatures you control get +1/+1" applies at 7c to anything that is a creature by then. Engine: `anthemsFor` filters via `isCreaturePerm`, so most anthems do reach an animated permanent (right), but `matchesFilter` uses the printed `type_line`, so a **subtype/type-filtered anthem** ("Elves get +1/+1") ignores types added by effect (an animated artifact, an Opalescence enchantment, a land under Urborg). `addTypes` exists in one place only (Robot).
5. **Painter's Servant (and Mycosynth Lattice) colour** (CR 613.1e). CR: both are layer 5; timestamps decide (Lattice after Servant: colourless; Servant after Lattice: coloured). Engine: `colorsOf` knows Lattice only and always wins; Painter's Servant is not implemented; Caged Sun / Heraldic Banner read `card.colors` and ignore Lattice entirely.
6. **Control change + anthems.** Engine is right for the basic case (the stolen creature sits in the thief's array, so the thief's anthems apply and the old controller's do not). Wrong with timestamps: Control Magic (persistent) from A to B, then Threaten from C until end of turn. At end of turn `sendHome` returns it to the **owner** A; CR says B's older effect resumes (613.7a, layer 2), so B has it.
7. **Sudden Spoiling and later grants** (layer 6, 613.7). `eotNoKw` removes every keyword whatever order; a later-timestamp "gains flying until end of turn" must still apply.
8. **Card-by-card layer fixes today** (`condAnthem`, `hasKw`) mean each new card adds a new `if`. Rules batches keep growing both functions (T-145 also edits `sim.js`), which is the main reason a structure is cheaper than continuing.

## 2. Proposed structure

### One characteristics function

`chars(g, p)` returns `{ types, subtypes, supertypes, colors, abilities(kw set + flags), power, toughness, controller }` for a permanent, computed once per board version and cached on the same `bfVer` key as `bfInfo`. `powerOf`, `toughnessOf`, `hasKw`, `isCreaturePerm`, `colorsOf` (for permanents) and `controllerOf` become thin readers of it. Readers of printed `card.a.*` stay for cards in other zones (CR 613 applies to the battlefield; characteristics elsewhere are the printed ones plus the few "everywhere" effects, 604.3).

### Effects as records

```
{ id, src, layer: 1|2|3|4|5|6|7a|7b|7c|7d, ts, dur, applies(p, ctx) -> bool, apply(c, p), dep? }
```

- `layer` and `ts` (CR 613.7: timestamp = the time the effect's source entered, or the effect was created for a resolving spell/ability; one monotonic counter `g.tsNext`, per match, copied with the clone). `dur` = static (from `src` while it is on the battlefield) or timed (until end of turn / next turn: replaces `eotP`, `eotKw`, `baseEot`, `returnEot`).
- Static effects are generated from the existing `a.statics` and the coverage parsers, not re-parsed. A **compatibility effect** per legacy mechanism (anthem list, `dyn` bonuses, `eot`, `animated`, counters) wraps today's code at its CR layer, so stage 0 changes nothing.
- Sublayers: 7a CDAs, 7b set base, 7c modify (anthems, counters, pumps), 7d switch. A "switch P/T" (treeSwap's `setT` hack) becomes a real 7d effect.

### Applying them (CR 613.1-613.7)

Per permanent: start from the copiable values (layer 1: copy effects, `copyOf`), then layers 2, 3 (text), 4, 5, 6, 7a-7d in order; inside a layer sort by dependency (613.8) then timestamp. Counters apply in 7c; a CDA applies in 7a (613.4a) and is overridden by a later 7b set.

### Dependency (CR 613.8)

Effect A depends on B when applying B would change *what A applies to* or *what A does* (existence, text/ability presence, or the set it applies to). Implementation, per layer: a small graph over only the effects in that layer; a dependency is declared on the effect record by a function `dependsOn(other)` (types: B changes types and A's `applies` reads type; abilities: B removes the ability that generates A; colours: ...). Sort: topological over dependencies, ties and cycles by timestamp (613.8b: a cycle is ignored and timestamp order used). Evaluated only when a layer has two or more effects that declare a dependency hook, so ordinary boards never pay for it. First cases: Blood Moon + Urborg (1), Opalescence + Humility (2).

### Control (layer 2) and copy (layer 1)

`controllerOf(g, p)` = the last (by timestamp) active layer-2 effect, else owner. Moving the permanent between `g.battlefield` arrays stays (everything reads those), but it is derived from the controller effect list, so ending the newest effect puts it with the next-newest controller instead of "home" (fixes pair 6). Copy (layer 1) comes with clone/copy effects as a later stage; copiable values are the card record plus earlier layer-1 effects.

### Switch and guard rails

`opts.layers` on by default only after the gates pass; `ISF_LAYERS=0` / `layers: false` forces the legacy path (as `ISF_PRIORITY=0`). Fingerprint with the option off must equal v244.

## 3. Performance plan (bench within +20%, baseline 92.19 s total)

The reads are the hot path (`powerOf` etc. are called in combat, attack choice, AI valuation). Rules:

1. **Fast path.** A table flag `layerFx` (any permanent with a layer-sensitive static, any timed effect, any dependency hook) is computed in `bfInfo`. When false, `chars` returns what today's formulas return, with the cache, i.e. the existing code path. Goldfish decks without these cards cost one flag check.
2. **Cache.** `chars` is cached per permanent on `bfVer` + effect version, like `anthemsFor`'s `byCard`. A touched board invalidates it as now (no new `touch` calls beyond timed-effect add/expire).
3. **No per-read allocation** in the fast path; a record is built only when `layerFx`.
4. **Measure per stage** (`tools/bench.js`, run alone; this machine is ±8%). If a stage passes +20% it is not reported until the fast path is tightened. Target for stages 0-1: within noise, because with no layer-sensitive card on the board nothing runs.

## 4. Stage plan

Each stage: its own tests (`tests/engine/t146-*`, each with CR citations and a README row), the full engine suite, `node tools/every-default-sweep.js` bad 0 with the priority rule on and off, the fingerprint with every moved line explained, the bench within +20%. Live merged into the branch before each report (T-145 also edits `sim.js`). Sacrifices use `sacPerm`.

| # | Stage | Result |
|---|---|---|
| 0 | `chars` cache, effect record, timestamp counter, compatibility effects for everything above; `opts.layers`. Dual-run test compares old and new `powerOf/toughnessOf/hasKw/colors/types` over many seeded boards. | Fingerprint identical, bench within noise. |
| 1 | Layer 7 (7a-7d) with timestamps: set effects "latest wins" (pair 3), CDAs overridden by 7b, switch P/T as 7d, counters in 7c. Timed effects (`eotP`, `baseEot`, `baseTimed`) become records. | Pair 3 fixed. Fingerprint lines may move only for decks with two set effects. |
| 2 | Layers 4 and 5: type/subtype/colour effects (animation, Blood Moon, Urborg, Lattice, Painter's Servant, Caged Sun reading real colours); filters read `chars` types. `manaUnits` reads land types from `chars`. | Pairs 4 and 5; Blood Moon + Urborg without dependency (timestamp). |
| 3 | Layer 6: abilities granted/removed with timestamps (`hasKw` special cases move into effects), Sudden Spoiling, Humility's ability removal. | Pair 7 fixed. `hasKw` shrinks. |
| 4 | Dependency (613.8) for layers 4-6: Blood Moon / Urborg, Humility / Opalescence. | Pairs 1 and 2. |
| 5 | Layer 2 control with timestamps (`controllerOf`, `sendHome` returns to the previous controller) and layer 1 copy (copiable values; the clone cards). | Pair 6. |
| 6 | Make `opts.layers` the default; read-only UI: permanent viewer shows "why": the layer effects that make this 5/5 flier, for players learning (owner's goal). | On by default. |

Teaching: the card parsers for Humility, Opalescence, Blood Moon, Painter's Servant, Urborg and a few like them live in set data / the coverage lines; I will add each with its stage and tell Card teaching (T-145) so we do not both edit the same lines.

## 5. Questions for MAIN

1. Stage 6's UI ("why is this 5/5") is a new feature; accept it inside this task or give it to the UI session after stage 5?
2. Order: I proposed 7 before 4/5 (it is where today's arithmetic is closest to right, so the least risk first). OK?
3. Teaching of the layer cards (Humility etc.): in this task or via Teach issues?
