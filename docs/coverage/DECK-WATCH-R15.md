# Built-in deck watch list: the 67 NOOP lines (R15-01)

Round 15, R15-01 (tool only, no sim.js edit). Base: Version 366 (`96810ab6`), re-checked on Version 367 (`616e5cdf`), where #425 turned Wolfbriar Elemental's line from SILENT into NOOP, making 67. `node tools/engine/oracle-probe.js --all-decks --write-queue <file>` listed 66 NOOP lines on 60 built-in-deck cards (67 on 61 on v367): the engine applied the line and the probe's generic board saw nothing move.

**Result: 66 of 67 were probe blindness and are now EXECUTED(scene:watch); 1 is a real gap (R15-08's worklist).** The probe now says so itself: `tools/engine/deck-watch.js` gives each NOOP line its own small scene (the board it needs) and checks the real state (a Forest in the library, tapped lands, a delayed draw queued, a +1/+1 counter on a Human, ...). `oracle-probe.js` runs it for every NOOP line of a card (`watchUpgrade`; `--no-watch` turns it off); a line whose check passes becomes EXECUTED(scene), a failing one stays NOOP and carries `l.watchGap`. After the fix the watch list (`-weak.txt`) holds 1 NOOP line (this gap) plus the 8 Pony PARTIAL lines (R15-02).

Why the lines were blind: the generic board has only Mountains in the library (a Forest search found nothing), only untapped lands ("untap up to N lands"), no Zombie / Human / Goblin / Dragon / Vampire in play or in the graveyard, no +1/+1 counter to count or double, no multicolored or blue permanent, a free cast ("mana spent" is 0), the autopilot's own policy (flicker only a creature worth flickering, Farewell's graveyard mode only when their yard is bigger, Endurance only at a graveyard worth reanimating, Inscription's fight over counters when a foe can be fought, Ureni takes the biggest Dragon), and the snap does not read tapped state, queued draws, land plays left, the Ring level or cast permissions.

## Real gap (for R15-08)

- **Dispatch**: "Tap target creature." and "Metalcraft — If you control three or more artifacts, exile that creature." are two unlinked effects (`tapOpp` and `removal`, sim.js lines 3343 and 3345). With three artifacts the engine tapped the opponent's Serra Angel and exiled their Llanowar Elves: "that creature" must be the tapped target. The scene is `tools/engine/deck-watch-entries.js` (Dispatch); it flips to EXECUTED when the exile hits the creature that was tapped.

## All 67 lines

| Card | Oracle line | Verdict | What the scene showed |
|---|---|---|---|
| Abdel Adrian, Gorion's Ward | When ~ enters, exile any number of other nonland permanents you control until ~ leaves the battlefie | EXECUTED now | Mulldrifter exiled until Abdel leaves, a 1/1 Soldier made |
| Animation Module | {3}, {T}: Choose a counter on target permanent or player. Give that permanent or player another counter of that kind. | EXECUTED now | counters 1->2 |
| Arcane Denial | You draw a card at the beginning of the next turn's upkeep. | EXECUTED now | a draw is queued for the next upkeep (pendingDrawMust 1) |
| Armorcraft Judge | When ~ enters, draw a card for each creature you control with a +1/+1 counter on it. | EXECUTED now | hand 0->2 |
| Axgard Cavalry | {T}: Target creature gains haste until end of turn. (It can attack and {T} this turn.) | EXECUTED now | Axgard Cavalry gained haste (no creature of ours has it natively) |
| Basalt Monolith | {3}: Untap ~. | EXECUTED now | tapped -> untapped |
| Battle Cry Goblin | {1}{R}: Goblins you control get +1/+0 and gain haste until end of turn. | EXECUTED now | Goblin 3/3 -> 4/3 + haste |
| Boromir, Warden of the Tower | Sacrifice ~: Creatures you control gain indestructible until end of turn. The Ring tempts you. | EXECUTED now | Elves indestructible, Ring tempted 1 |
| Brightstone Ritual | Add {R} for each Goblin on the battlefield. | EXECUTED now | 2 red mana floating |
| Consider | Surveil 1. (Look at the top card of your library. You may put it into your graveyard.) | EXECUTED now | surveil event logged |
| Derevi, Empyrial Tactician | When ~ enters and whenever a creature you control deals combat damage to a player, you may tap or un | EXECUTED now | tapped permanents 15->14 |
| Diregraf Colossus | ~ enters with a +1/+1 counter on it for each Zombie card in your graveyard. | EXECUTED now | 2 +1/+1 counters |
| Dispatch | Metalcraft — If you control three or more artifacts, exile that creature. | EXECUTED now (R15-08 fixed it) | exile hits the creature that was tapped |
| Emry, Lurker of the Loch | {T}: Choose target artifact card in your graveyard. You may cast that card this turn. (You still pay its costs. Timing rules still apply.) | EXECUTED now | a graveyard artifact may be cast this turn |
| Endurance | When ~ enters, up to one target player puts all the cards from their graveyard on the bottom of thei | EXECUTED now | their graveyard (4) went to the bottom of their library (the engine targets a player whose graveyard is worth reanimating from) |
| Ephemerate | Exile target creature you control, then return it to the battlefield under its owner's control. | EXECUTED now | Mulldrifter exiled and returned (its enters-trigger drew again, hand 2->4), Ephemerate exiled with rebound |
| Etali, Primal Conqueror // Etali, Primal Sickness | {9}{G/P}: Transform ~. Activate only as a sorcery. | EXECUTED now | transformed [true,null,null,null,"Etali, Primal Sickness"] |
| Explore | You may play an additional land this turn. | EXECUTED now | extraLandsThisTurn = 1 |
| Fain, the Broker | {T}, Sacrifice a creature: Put two +1/+1 counters on target creature. | EXECUTED now | counters 0->2, one creature sacrificed |
| Farewell | Exile all graveyards. | EXECUTED now | graveyards exiled (the engine takes this mode only when their yard is the bigger one) |
| Felidar Guardian | When ~ enters, you may exile another target permanent you control, then return that card to the batt | EXECUTED now | Mulldrifter flickered: its enters-trigger drew again (hand 2->4) |
| Firestorm | ~ deals X damage to each of X targets. | EXECUTED now | Firestorm: 2 damage to 1 permanent and to the other player |
| Ghoulraiser | When ~ enters, return a Zombie card at random from your graveyard to your hand. | EXECUTED now | Zombie returned to hand |
| Grim Monolith | {4}: Untap ~. | EXECUTED now | tapped -> untapped |
| Hobgoblin Bandit Lord | {R}, {T}: ~ deals damage equal to the number of Goblins that entered the battlefield under your cont | EXECUTED now | damage dealt |
| Hydroelectric Specimen // Hydroelectric Laboratory | When ~ enters, you may change the target of target instant or sorcery spell with a single target to  | EXECUTED now | Murder at Wurmcoil Engine was taken by the Specimen, which died instead |
| Hydroid Krasis | When you cast ~, you gain half X life and draw half X cards. Round down each time. | EXECUTED now | life 40->42, hand 1->2 |
| Indulgent Aristocrat | {2}, Sacrifice a creature: Put a +1/+1 counter on each Vampire you control. | EXECUTED now | counters 0->2 |
| Inscription of Abundance | Put two +1/+1 counters on target creature. | EXECUTED now | counters 0->2 (with no creature to fight, the autopilot takes the counters mode) |
| Inspiring Call | Draw a card for each creature you control with a +1/+1 counter on it. Those creatures gain indestructible until end of turn. (Damage and effects that say "destroy" don't destroy them.) | EXECUTED now | drew and indestructible |
| Isochron Scepter | {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost. | EXECUTED now | the copy of Shock was cast: Isochron Scepter: free copy of Shock / 2 damage kills Llanowar Elves |
| Jeska's Will | • Add {R} for each card in target opponent's hand. | EXECUTED now | 3 red mana for 3 cards in their hand (with a commander the autopilot chooses both modes) |
| Kenrith, the Returned King | {R}: All creatures gain trample and haste until end of turn. | EXECUTED now | Elves trample + haste |
| Lathliss, Dragon Queen | {1}{R}: Dragons you control get +1/+0 until end of turn. | EXECUTED now | Dragon 5/5 -> 6/5 |
| Life from the Loam | Return up to three target land cards from your graveyard to your hand. | EXECUTED now | 3 lands returned to hand |
| Mantle of the Ancients | When ~ enters, return any number of target Aura and/or Equipment cards from your graveyard to the ba | EXECUTED now | Aura and Equipment returned to the battlefield |
| Mishra's Bauble | {T}, Sacrifice ~: Look at the top card of target player's library. Draw a card at the beginning of t | EXECUTED now | a draw is queued for the next upkeep |
| Molten Psyche | Metalcraft — If you control three or more artifacts, ~ deals damage to each opponent equal to the number of cards that player has drawn this turn. | EXECUTED now | opponent 40->36 |
| Nature's Lore | Search your library for a Forest card, put that card onto the battlefield, then shuffle. | EXECUTED now | 1 Forest onto the battlefield |
| Null Elemental Blast | Destroy target multicolored permanent. | EXECUTED now | multicolored creature destroyed |
| Oath of Teferi | When ~ enters, exile another target permanent you control. Return it to the battlefield under its owner's control at the beginning of the next end step. | EXECUTED now | Mulldrifter exiled, returned at the end step and drew again (hand 2->4) |
| Palinchron | When ~ enters, untap up to seven lands. | EXECUTED now | lands tapped 14->7 |
| Peregrine Drake | When ~ enters, untap up to five lands. | EXECUTED now | lands tapped 14->9 |
| Purphoros, God of the Forge | {2}{R}: Creatures you control get +1/+0 until end of turn. | EXECUTED now | Elves 1/1 -> 2/1 |
| Pyroblast | • Destroy target permanent if it's blue. | EXECUTED now | blue creature destroyed |
| Red Elemental Blast | Destroy target blue permanent. | EXECUTED now | blue creature destroyed |
| Restoration Angel | When ~ enters, you may exile target non-Angel creature you control, then return that card to the bat | EXECUTED now | Mulldrifter flickered: its enters-trigger drew again (hand 2->4) |
| Rockalanche | Earthbend X, where X is the number of Forests you control. (Target land you control becomes a 0/0 creature with haste that's still a land. Put X +1/+1 counters on it. When it dies or is exiled, return it to the battlefield tapped.) | EXECUTED now | counters 0->3 (a Forest is a 0/0 creature with 3 counters) |
| Selfless Spirit | Sacrifice ~: Creatures you control gain indestructible until end of turn. | EXECUTED now | Elves indestructible |
| Skrelv, Defector Mite | {W/P}, {T}: Choose a color. Another target creature you control gains toxic 1 and hexproof from that color until end of turn. It can't be blocked by creatures of that color this turn. ({W/P} can be paid with either {W} or 2 life.) | EXECUTED now | toxic 1 and hexproof from a color granted |
| Skyclave Pick-Axe | When ~ enters, attach it to target creature you control. | EXECUTED now | attached to Elves |
| Skyshroud Claim | Search your library for up to two Forest cards, put them onto the battlefield, then shuffle. | EXECUTED now | 2 Forest onto the battlefield |
| Sneak Attack | {R}: You may put a creature card from your hand onto the battlefield. That creature gains haste. Sacrifice the creature at the beginning of the next end step. | EXECUTED now | Serra Angel put onto the battlefield with haste |
| Summoner's Pact | At the beginning of your next upkeep, pay {2}{G}{G}. If you don't, you lose the game. | EXECUTED now | queued: pacts=[{"cost":{"generic":2,"pips":[["G"],["G"]],"x":0},"turn":8}] |
| Tanazir Quandrix | When ~ enters, double the number of +1/+1 counters on target creature you control. | EXECUTED now | 2 -> 4 counters |
| Thalia's Lieutenant | When ~ enters, put a +1/+1 counter on each other Human you control. | EXECUTED now | Human got a counter |
| Thassa's Oracle | When ~ enters, look at the top X cards of your library, where X is your devotion to blue. Put up to  | EXECUTED now | won with an empty-enough library |
| Three Visits | Search your library for a Forest card, put it onto the battlefield, then shuffle. | EXECUTED now | 1 Forest onto the battlefield |
| Titans' Vanguard | When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control. | EXECUTED now | colorless creature got a counter |
| Toph, Greatest Earthbender | When ~ enters, earthbend X, where X is the amount of mana spent to cast her. | EXECUTED now | counters 0->4 (X = mana spent on a paid cast) |
| Treachery | When ~ enters, untap up to five lands. | EXECUTED now | lands tapped 14->9 |
| Undying Evil | Target creature gains undying until end of turn. (When it dies, if it had no +1/+1 counters on it, return it to the battlefield under its owner's control with a +1/+1 counter on it.) | EXECUTED now | Elves has undying |
| Ureni of the Unwritten | Whenever ~ enters or attacks, look at the top eight cards of your library. You may put a Dragon crea | EXECUTED now | a Dragon from the top eight was put onto the battlefield (Ureni of the Unwritten, Ureni of the Unwritten) |
| Uruk-hai Berserker | When ~ enters, the Ring tempts you. | EXECUTED now | Ring tempted once, bearer 100063 |
| Walking Atlas | {T}: You may put a land card from your hand onto the battlefield. | EXECUTED now | land put onto the battlefield |
| Wolfbriar Elemental | When ~ enters, create a 2/2 green Wolf creature token for each time it was kicked. | EXECUTED now | 5 Wolf tokens, one per {G} kicker paid on a paid cast (the probe's free cast pays no kicker) |
| Wood Elves | When ~ enters, search your library for a Forest card, put that card onto the battlefield, then shuff | EXECUTED now | 1 Forest onto the battlefield |

Scenes are checked on the Version 366 engine; the entries live in `tools/engine/deck-watch-entries.js` (one `add(card, line, extras, run)` per line). Not covered by a scene: the 8 Pony PARTIAL lines (R15-02) and the one SILENT line (Life from the Loam: Dredge 3, R15-08).
