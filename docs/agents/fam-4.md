# FAM-4 handoff (probe families 8 copy, 17 control change, 20 stack interaction)

Role: TASK. Round 1: branch `claude/fam-4` (merged in v316). Round 3 (FAM-4R3): branch `claude/fam-4-r3` from Version 317 (75039f56). Test file: `tests/engine/fam-4.test.js` (316 checks, ~3 s; one README row). Autopilot fingerprint baseline 68b2349203aec45e5805b3e8bad88d2e: unchanged by round 3 (none of its cards is in the fixture decks).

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


## Round 3 (FAM-4R3): what is built (25 cards)
- (a) `copyActAuto` / `copyActWorth` / `copyActLines` (near otherAbilities): the autopilot now uses a person's token-copy menu lines, run through the same menu entry (so a seated person's defaults = the autopilot). It runs in useAbilities0 BEFORE the a.activated loop (Rhys would otherwise tap for its Elf Warrior). Gate: a hasty copy sacrificed/exiled at the end step only before combat, for a non-legendary nontoken creature with power 3+ or an enter trigger (Orthion, Fire Crystal, Feldon from the graveyard, Jolly Balloon Man any creature); lasting copies after combat (Urza: a non-legendary artifact; Worldwalker Helm: an artifact token; Rhys: two+ creature tokens; Pack Rat: a spare land or one-drop, twice a turn; Yenna: an enchantment with a name of its own). Those lines are now 'ok'.
- Yenna was wrong (made nothing, always scried): new parse + effect `yennaCopy` (Aura copy: untap Yenna, scry 2). Feldon in a Duel did nothing on the stack (the target lock looked at the battlefield): copyToken's lock now skips `fromYard`.
- (h) `monarchTarget` (Éomer ETB, Denethor, Stone Seer's sac ability: the autopilot names itself; a person any player); Throne of the High City (a.activated, autoGate `throneMonarch`: after combat, not the monarch, six+ lands); Archon of Coronation (`a.archonMonarch` in shieldPlayer0, partial/approx: the damage counts as prevented for its source's lifelink); Regal Sliver (`regalSliver` on etb + permEtb of Slivers).
- (g) Flayer of Loyalties (threaten + `base` 10/10 via baseTurn, annihilator 2); the shared `threaten` person choice now offers every opponent's creatures in a Pod. Volatile Stormdrake (`stormSwap`: exchange, 4 energy, pay MV or sacrifice; a person is asked 'may'). The Super Hero Civil War I (`stealTwoMv`, sagaChapter1; leaving the Saga now returns EVERY creature it holds: the leave hook filters treacheryBy instead of find).
- (f) Muster the Departed (cond `morbidSeq`, `g.diedSeq` set where a creature dies: any player's creature this table turn), Arboreal Alliance (attackAny once, filter elf), Ghired (populate `atk`: the copy enters tapped and attacking), Vitu-Ghazi Guildmage (a.activated with its own `key`, autoGate `populateWorth`).

### Round 3 mode matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote)
- Token-copy abilities (9 cards): ok | ok (G.simulate 30 games, copies made) | ok | ok (= autopilot) | ok auto + seated | ok (Orthion: the target question reaches seat 0; the others share the same menu entry).
- Éomer, Denethor: ok | ok | ok | ok | ok (a person names another player in a Pod) | ok (player question). Throne: ok | ok | ok | ok | ok | n/a (no question).
- Archon: ok (cast) | ok | ok | ok | ok (combat: no life lost, the attacker still takes the monarchy) | ok (no question). Regal Sliver: ok | ok | ok | ok | ok | ok (no question).
- Flayer: n/a Practice (needs an opponent's creature) | ok (no crash) | ok | ok (one legal target: no question) | ok, seated asked across opponents | ok (same state). Stormdrake: n/a Practice | ok | ok (sacrificed / kept) | ok ('may' asked) | ok | ok ('may' reaches seat 0). Civil War I: n/a Practice | ok | ok | ok | ok | ok (target).
- Muster, Arboreal, Ghired: ok | ok | ok | n/a seated (no question: populate of one token) | ok | n/a (no question). Vitu-Ghazi: ok | ok | ok | ok | ok | n/a (one token, no question).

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
(b) SKIPPED (own task): redirect/change-target subsystem: Hydroelectric Specimen, Emissary of Grudges, Sudden Substitution, Wyll's Reversal, Radiant Performer (needs the pending-spell target store).
(c) Copy-your-ability: Peter Parker's Camera, Gogo Master of Mimicry (X times), Battlemage's Bracers, Illusionist's Bracers, Rowan Kenrith -8 emblem, Dynaheir, Jaya's Phoenix, Repeated Reverberation, Strionic Resonator.
(d) "Whenever you cast X, copy" triggers: Storm of Saruman (partial), Taigam, Tomb of Horrors Adventurer, Sevinne, Melek, Gorion, Octavia / Zaffai magecraft, Leori, Increasing Vengeance (flashback twice), Radiant Performer.
(e) Become-a-copy: Sunfrill Imitator, Volrath the Shapestealer, Crystalline Resonance, Shuri, Body Double, Sakashima's Protege / Will, Mystic Reflection, Nanogene Conversion, Shameless Charlatan, Clone-likes.
(i) Non-mana replicate: Psionic Ritual (tap a Horror), Reiterating Bolt ({E}{E}{E}); Djinn Illuminatus / Hatchery Sliver line 2.
Left over from round 3 (each needs engine work beyond the family):
- Auras on an OPPONENT's creature: Fall from Favor (its no-untap line; today the Aura goes on your own creature and does not tap it) and Fealty to the Realm ("the monarch controls enchanted creature"). The engine attaches an Aura only to your own creatures.
- A strict "you can't attack that player this turn": Call for Aid (and "can't sacrifice those creatures"). goadAvoid is only a preference.
- Instant-speed control in the opponent's combat: Domineering Will (steal blockers), Reins of Power (exchange all creatures).
- Varchild (Survivor tokens for the opponent, can't block / attack you, gain control when it leaves). Tribute to Horobi: not in the card data.
- Druid's Deliverance (needs a "prevent all combat damage to you" fog), Ghired's Belligerence (divided X damage + populate per death this turn).
- Orthion's second line (five copies for {6}{R}{R}{R}) is still neutral/solo.
- Archon of Coronation: the damage counts as prevented, so the source's lifelink and "deals damage" counts see 0 (partial/approx).
Also: Mnemonic Deluge, Psionic Ritual's copy-and-cast, Wedding Ring, Pinkie Pie, Discord Lord of Disharmony (in a built-in deck, partial), Hydroelectric Specimen (in a built-in deck; see b).
