# FAM-3: counters / proliferate / energy (PROBE-ALL family 3), TASK session

Branch `claude/fam-3`, base `claude/probe-all` @ 0f8c537 (Version 314 + probe tooling). Reports to MAIN. Round 1 only.

## Built (generic rules, one place: `fam3Line()` just before `analyzeAbilities` in sim.js, plus small hooks)
- `Proliferate.` as a whole spell line (Contentious Plan, Radstorm, Smell Fear, any spell): `proliferate` is in `KEYWORDS`, and Scryfall lists it in `card.keywords`, so the line was read as a keyword and did nothing while the card said ok. The keyword check now skips a bare `Proliferate.` on an instant or sorcery.
- `enters with a +1/+1 counter for each other <type> you control` (Squad Captain: the old `'OTHERC'` n was a string multiplied by a count = NaN, so it entered with no counters; Aeve), `... equal to the number of land cards in all graveyards` (n `LANDYARDS`), `... equal to the amount of mana spent to cast it` (n `CASTPAID`, reads `perm.castPaid`, 0 when it was not cast), `converge: two counters per colour spent` (`a.converge` is now a multiplier; a creature that was not cast spent no colours).
- `Whenever another creature you control / another permanent leaves the battlefield, put a +1/+1 counter on ~`: trigger kind `permLeaves`, flag `a.leaveWatch`, fired from `leavePerm` for your permanents and (`lw.any`) every player's.
- `Whenever you / a player sacrifice(s) [another] <artifact or creature | creature | <subtype>>, put a +1/+1 counter on ~`: `anySac` triggers now carry `sacFilter`, checked by `sacMatch` (own and other players' sacrifices). `matchesFilter` strips the word "creature", so a type test cannot go through it.
- Statics scaled by counters: `srcCounter` for any named counter on ~ (Call for Unity), new dyn kinds `xpAll` and `selfXp` for experience counters (Minthara, Kelsien).
- A +1/+1 counter put on `scope:'self'` now lands on a noncreature permanent too (Dreadmobile's own ability put it nowhere).
- `{cost}: Proliferate.` with no {T}: read as `proliferateAb` with its real cost (Lulu, Stern Guardian: {3}{U}); the autopilot's existing proliferate step pays `pa.pc`.

## Needs its own task (not faked; exact lines)
- Multikicker with a coloured cost: `^multikicker \{(\d+)\}` reads Joraga Warcaller's `Multikicker {1}{G}` as {1} per kick (a cost bug that also feeds `~ enters with a +1/+1 counter for each time it was kicked`). Kicker-conditional entry (Voidpouncer: "If ~ was kicked, it enters with two +1/+1 counters and a trample counter and with haste").
- Delve-exiled counting (Murktide Regent), Treasure mana spent (Kalain, Coin of Mastery), first-spell-each-turn entry counters (Torgal, Communal Brewing, Dearly Departed), loyalty entry counters (Oath of Gideon, Dakkon, Gatewatch Beacon).
- Triggers with a defender or damage side (Thantis, Predator Ooze, Hidetsugu Consumes All, Anointer of Valor), tokens dying (Grismold), exile (Soulherder), amass / bolster, custom counters that grant keywords (Emissary of Soulfire exalted counter, Avenging Huntbonder double strike), counter-moving (Scrounging Bandar, Steel Dromedary, Tidus), counter payoffs (Reckoner Bankbuster-style: many are ok already, see PROBE-ALL), modified-creature lines (Arna Kennerüd, Ondu Knotmaster, Cursed Wombat, Danny Pink).
- `partial/yours` lines (Defiant Salvager, Arcbound Ravager, Mindless Automaton, Myr Scrapling, Extruder, ...): the ability works from the menu (checked: counters land), the autopilot never activates it. That is a policy choice, not a rule gap; left partial.
- Two engine quirks found, not touched: Lunarch Veteran-style `leaves the battlefield, you gain 1 life` is read as `dies` (partial) and could now use `permLeaves`; probe boards show land ETB lines as SILENT because the probe's land enters tapped (Idyllic Grange works with three Plains).

## Round 2 addendum (checkpoints 1 and 2)
- **Keyword counters** (`F3KW`): `addCounters` of a flying / double strike / first strike / deathtouch / hexproof / indestructible / lifelink / menace / reach / trample / vigilance / haste / shadow / skulk counter also sets `p.kwCounters`, which `hasKw` reads. They used to sit in `p.other` and do nothing (Titanoth Rex, Avenging Huntbonder).
- **moveCounters** effect (Scrounging Bandar upkeep, Steel Dromedary combat): the autopilot moves ONE counter to the best other creature; a seated person gets may / target / amount sheets. Tidus (two targets) is not built.
- **permLeaves extensions** (`lw` fields `token`, `dies`, `dealtBy`): Grismold (any creature token dies), Predator Ooze line 3 (a creature it damaged this turn dies; `markDmg` records `dmgFrom` in combat and in `dealDamage`-style marks, not in damage from spells because a spell is not a permanent).
- **attacksYou** trigger kind (fired from `recordAttack`, once per attacker, on the defender): Thantis, Search the Premises, Isperia (`mayDraw` effect). A planeswalker being attacked is not modelled (the engine attacks players), so "or a planeswalker you control" is covered only for the player. Sarkhan the Masterless (each Dragon deals damage to the attacker) is not built.
- **Exalted counters** count as instances of exalted for a lone attacker; Emissary of Soulfire's `Pay {E}{E}` ability is built (`only: sorcery + energy`), the autopilot never activates it (partial).
- **Modified creatures** (`isModified`: counters, Equipment, Aura): `lw.modified` on permLeaves (Ondu Knotmaster), dyn `selfModified` (Obstinate Gargoyle flying), Cursed Wombat (`statics.wombat`: one extra +1/+1 counter per permanent per turn, in `addCounters`).
- Not built, and why: Hidetsugu / Vessel (second line needs "10 or more damage to that player this turn" + noncombat damage marks), Tidus (two targets in one trigger, plus the Cheer line), modified-creature lines, multikicker coloured cost / kicked entry (wait for DV-2's kickPip).

## FINAL STATUS (this session stops here) and the exact "needs its own task" list
Built and verified in all modes (matrix in the reports): rounds 1, 2, 2b, 2c = 32 cards (see `tests/engine/fam-3.test.js`, 46 checks). Autopilot never activates (labelled partial): Dreadmobile, Emissary of Soulfire, the 'yours' lines.
- **Tidus, Yuna's Guardian**: "move a counter from target creature you control onto a second target creature you control" (two targets in one trigger; extend `moveCounters` with a `from` pick) + the Cheer line (draw and proliferate, once a turn on combat damage by creatures with counters).
- **Hidetsugu Consumes All // Vessel of the All-Consuming**: "whenever ~ deals damage, put a +1/+1 counter on it" needs damage marks for noncombat damage (a spell is no permanent) + the "dealt 10 or more damage to that player this turn" line.
- **Sarkhan the Masterless**: "whenever a creature attacks you or a planeswalker you control, each Dragon you control deals 1 damage to that creature" (the `attacksYou` event exists; the effect does not).
- **Planeswalker attack events**: the engine attacks players only; "attacks you or a planeswalker you control" (Thantis, Isperia, Search the Premises) covers the player half.
- **Multikicker coloured cost**: `^multikicker \{(\d+)\}` reads Joraga Warcaller's {1}{G} as {1}; kicked entry (Voidpouncer: two +1/+1 counters, a trample counter, haste). Wait for DV-2's kickPip/kickTokens.
- **Delve counting**: "enters with a counter for each instant and sorcery card exiled with it" (Murktide Regent) + its leaves-the-graveyard counter line.
- **Treasure-mana-spent counters**: Kalain, Reclusive Painter; Coin of Mastery; (needs `_payTre` count, not a boolean). First-spell-each-turn entry counters: Torgal, Communal Brewing, Dearly Departed.
- **Loyalty entry counters**: Oath of Gideon, Dakkon, Shadow Slayer, Gatewatch Beacon.
- **Arna Kennerüd** (double each kind of counter + copy attached permanents), **Akki Battle Squad**, **Guardian of the Forgotten** (a modified creature dies includes itself: the leaving permanent's own trigger needs the modified test), **Danny Pink** (first counters of any kind each turn, granted to every creature).
- Other gap lines still open in family 3: see `docs/coverage/probe-all-problems.csv` (about 125 cards).
