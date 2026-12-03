# FAM-4 handoff (probe families 8 copy, 17 control change, 20 stack interaction)

Role: TASK. Branch `claude/fam-4` (draft PR #342, base `claude/probe-all` @ 0f8c537 = V314 + probe tooling). Test file: `tests/engine/fam-4.test.js` (189 checks, ~2 s; one README row). Round 1 is DONE and CI-green (engine + windows). Round 2 not started.

## Round 1: what is built (48 cards, each rule once, in sim.js; decide.js +1 sheet)
- Commander storm (Skull/Fury/Echo/Empyrial/Genesis Storm): line read incl. "may choose new targets" tail, logged with olRun; Skull Storm's edict now hits EVERY opponent in a Pod (`edict podAll`) and keeps the half-life rule.
- Respond-copy (Reverberate, Flare of Duplication, Reiterate, Narset's Reversal): `respondCopy {low:true}` + `copyRespond`; Narset's returns the original (`inst.copyBack`).
- Goad: `goadAll` (Disrupt Decorum, Taunt, Coronation), `perm.noBlockUntil`; Vengeful Ancestor etb+attack goad.
- Control: Sower (`stealOne whileSrc`), Blatant Thievery (`stealEach`), Subjugate (`stealAllMv`), Wrong Turn (`giveCreature`), Akroan Horse (`giveSelf`), New Blood (steal only).
- Populate: bare "populate" / "populate X times" in parseEffects; person picks the token.
- Token-copy abilities (copyToken parse reads sacEnd, token-only artifact, creature card in YOUR graveyard that stays, "another", copyTweak exceptions: artifact in addition, 1/1 Soldier, 1/1 red Balloon + flying/haste; `copyEachCreatureToken` for Rhys; `xTimes` for Devastating Onslaught).
- Stack: Spellstutter Sprite / Hope-Ender Coatl as flash creatures that counter from hand (`a.counter {creature:true, faerieMv}`; held for a response in holdForCombo). Autopilot counters only spells with mv>=3 ("worth"); a lone Sprite (X=1) never counters on purpose.
- Monarch: Crown of Gondor, Faramir (permEtb legendary), Jared Carthalion (`monarchOpp`, `noMonarchSeq`); Archivist's draw line = the engine's own monarch rule.
- Replicate (mana): `a.replicate`, `inst.reps`, `replicaChoice`, decide.js sheet `x/replicate`; Lose Focus, Consign to Memory, Mists of Lorien, Hatchery Sliver.
- Copy ability: Tawnos (artifact source), Abstruse Archaic (colorless source) via `trigCopy.srcOnly` + cost.
- Storm King's Thunder (`copyNext` X), Bonus Round (own spells only), Brass Knuckles (`castCopy`), Devastating Onslaught, Ring cards (Nazgul, Uruk-hai: verified).

## Gotchas (learned the hard way)
- Before adding an effect kind run `grep -o "case '[A-Za-z]*'" sim.js | sort | uniq -d` and grep `case '<name>'`: my `giveAway` and `copyEachToken` clashed with existing kinds and broke t139-part3-c/e. Run the WHOLE engine suite (`node tests/run.js`, ~13 min on 4 cores) before reporting.
- A parse line inside an `if (...) {` block that is not general (the multikicker line sits inside the Everflowing Chalice block) never runs for other cards; put keyword lines before `if (/^storm$/...`.
- Oracle text uses `~` for "this spell": regexes must accept `(?:this spell|~)`.
- A trailing `// comment` swallows a closing `}` when you edit single-line blocks.

## Mode matrix status (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote)
All groups ok in Duel auto/seated/Pod/Remote EXCEPT, labelled partial:
- Token-copy abilities (Orthion, Feldon, Jolly Balloon Man, Fire Crystal, Urza, Rhys, Worldwalker Helm; Pack Rat, Yenna still unchanged): autopilot never uses them (status partial/'yours'); NOT exercised in Pod; no Duel-seated defaults to compare (person-only menu); Remote n/a.
- Tawnos / Abstruse Archaic: not exercised in a Pod; Remote n/a (no question).
- Respond-copy cards: the responder is cast AUTOMATICALLY for a person (no "respond with X?" sheet): existing respondCopy design, unchanged.
- Remote not re-run for goad-all / Blatant Thievery (same 'target' sheet as Sower, which passed), and for the Sprite/Coatl counter sheet (generic, covered by modes-c).
- Spellstutter/Hope-Ender: Practice/Goldfish n/a (need an opponent's spell).
- Known partial lines: New Blood (text change + "tap a Vampire" cost not simulated), Bonus Round (opponent's spells not copied), Hatchery Sliver line 2 (replicate granted to Slivers), Archivist line 1 (commander combat damage), Mists of Lorien's own effect, Genesis Storm's reveal line, Echo Storm's token-copy line (probe NOOP).

## Needs its own task / next rounds (exact lines), in MAIN's order
(a) Autopilot gating for the activated token-copy abilities: a `copyWorth` gate + `a.activated` entries for Orthion, The Fire Crystal, Feldon, The Jolly Balloon Man, Urza Prince of Kroog, Rhys the Redeemed, Worldwalker Helm, Pack Rat, Yenna (use `gate:` in abilityGate; fingerprint must hold: check with `node tools/autopilot-fingerprint.js <root> out.txt --olog` = 89957c7f5282e370b8768bfd61915943, and every-default-sweep bad 0).
(b) SKIPPED (own task): redirect/change-target subsystem: Hydroelectric Specimen ("change the target of target instant or sorcery spell with a single target to this creature"), Emissary of Grudges, Sudden Substitution, Wyll's Reversal, Radiant Performer (needs the pending-spell target store).
(c) Copy-your-ability: Peter Parker's Camera, Gogo Master of Mimicry (X times), Battlemage's Bracers, Illusionist's Bracers, Rowan Kenrith -8 emblem, Dynaheir, Jaya's Phoenix, Repeated Reverberation, Strionic Resonator.
(d) "Whenever you cast X, copy" triggers: Storm of Saruman (partial), Taigam, Tomb of Horrors Adventurer, Sevinne, Melek, Gorion, Octavia / Zaffai magecraft, Leori, Increasing Vengeance (flashback twice), Radiant Performer.
(e) Become-a-copy: Sunfrill Imitator, Volrath the Shapestealer, Crystalline Resonance, Shuri, Body Double, Sakashima's Protege / Will, Mystic Reflection, Nanogene Conversion, Shameless Charlatan, Volrath, Clone-likes.
(f) Populate triggers needing conditions: Muster the Departed (morbid end step), Arboreal Alliance (attack with Elves), Ghired Conclave Exile ("tapped and attacking"), Ghired's Belligerence, Vitu-Ghazi Guildmage (partial), Druid's Deliverance.
(g) Steal-until-end-of-turn: Call for Aid (can't attack that player), Domineering Will, Reins of Power, Flayer of Loyalties (cast trigger), Volatile Stormdrake (energy), Tribute to Horobi, Varchild, The Super Hero Civil War.
(h) Monarch: Eomer, Throne of the High City, Denethor (target player), Archon of Coronation, Fall from Favor, Fealty to the Realm, Regal Sliver.
(i) Non-mana replicate: Psionic Ritual (tap a Horror), Reiterating Bolt ({E}{E}{E}); Djinn Illuminatus / Hatchery Sliver line 2 (grant replicate to spells).
Also: Mnemonic Deluge, Psionic Ritual's copy-and-cast, Wedding Ring, Pinkie Pie, Discord Lord of Disharmony (in a built-in deck, partial), Hydroelectric Specimen (in a built-in deck; see b).
