# FAM-2 hand-over (probe families 2 and 11: play / cast from the graveyard and from exile)

Role: TASK session. Branch `claude/fam-2` (draft PR #345 into `claude/probe-all`). Base: claude/probe-all @ 0f8c537.
Final status: **Partial**, paused at MAIN's request. Round 1 and round 2 (smaller than asked) are done and reported.

## Built (all in goldfish/static/sim.js, tests in tests/engine/fam-2.test.js, 172 checks, ~1.3 s)
- `famGy` (partFAM2 / famGyParse / famGyRun): return / put / exile cards from a graveyard to hand, battlefield, library top or bottom, exile. Counts X, N, all, up to N, any number, random; same-name; "you may exile two cards / discard a card. When you do,"; Threshold-instead; sacrifice at the next end step; tapped; finality counter; then-destroy-all-<type>; each card to its owner's battlefield. One parser for spells, enters / attack / dies triggers and activated abilities (shared parseEffects). Descriptor vocabulary check (famGyDesc / FG_BAD), strict destination, all-or-nothing for exile, pronoun subjects ("that card") never read, FG_OLD / FG_DIG_OLD leave texts other rules already read.
- `famDig`: reveal / exile until a card, then hand / battlefield / cast free, rest to bottom / graveyard / hand; "exile the top X, cast one or any number with mana value <= X free".
- `famCastYard`: free cast from your graveyard (Goblin Dark-Dwellers). `famCastLegal`: "cast without paying" needs a legal target (counterspell with nothing on the stack, "target creature" with none).
- Graveyard-only activated abilities (otherAbilities cost parts "Exile ~ from your graveyard", "Exile N [type] cards from your graveyard", "Exile ~"); they are person-only (partial / yours).
- Karador-style permission (a.gyTypeCast = 'creature'); Muldrotha: one permanent spell per permanent type per turn (muldOk / muldUse).
- Graveyard-zone triggers (a.yardTrig, yardTrig(), hooks in fireCastTriggers, fireEnterWatchers, end step): Masked Admirers, Jaya's Phoenix, Skyfire Phoenix, Aurora Phoenix, Spit Flame, Silversmote Ghoul.
- Bug found by the seated test: the descriptor word "creature" matched every card (matchesFilter strips it); fixed in famGyDesc.

## Verification at the end
Final commit `c74a7f5`. Full engine suite (node tests/run.js) on that code: 494 files, all pass, 772 s. Fingerprint 89957c7f5282e370b8768bfd61915943 == base. every-default-sweep bad 0. CI on 909285e: no failing suite.

## Remote wording
"Remote" here = D.attemptSeats routing evidence (the question goes to the caster's seat, none to the other seat), NOT the two-device harness (tests/engine/modes-c.test.js). One scene per question kind: graveyard pick (Disciple of the Sun; shared by all gyAsk cards), may-put (Genesis Storm; shared by "you may put" digs), cast pick (Muse Vortex; shared by Epic Experiment).
Remote cells still open: the two-device harness for every kind; and every card not named above. yardTrig cards (Masked Admirers, Spit Flame: askUse "protect" question; the other four ask nothing unless a cost) have NOT been run over the wire at all. Karador, Muldrotha, Soul of Innistrad, Fairgrounds Patrol, Treasure Keeper, Goblin Dark-Dwellers, Open the Vaults: not run over the wire.

## Needs its own task (exact lines)
- Disturb (Lunarch Veteran, Mirrorhall Mimic, Malevolent Hermit): back face castable from the graveyard, exile-instead clause.
- "{cost}: Return ~ from your graveyard to your hand / the battlefield" used by the autopilot (Sound of Drums, Clattering Augur, Sanitarium Skeleton, Eternal Dragon [upkeep only], Champion of Stray Souls [top of library], Otharri [tap a Rebel], Sephiroth, Eldrazi Ravager): they exist as person-only menu entries.
- End-step / event variants: Sneaky Snacker (third draw), Sproutback Trudge ("cast ~ from your graveyard"), Spellpyre Phoenix end-step line, Centaur Vinecrasher, Gate Colossus.
- Permissions: Serra Paragon, Kagha, Melek, Nalia de'Arnise, Assemble the Players, Fortune Teller's Talent, One with the Multiverse, Invoke Calamity, Conspiracy Theorist, Urabrask, Walk-In Closet, Intellect Devourer, Tarrian's Journal.
- Not built clauses: Pyretic Rebirth damage, Ever After "put ~ on the bottom", Puppeteer Clique haste / exile, Alesha "tapped and attacking", Guardian Scalelord "where X is ~'s power", Marshal's Anthem kicker count, Druidic Ritual (mill then return two), Retether (aura attach choice), Creeping Renaissance (chosen type), Scavenged Brawler counters, Metallurgic Summonings "activate only if".
- DFC / adventure cards in the family (the probe survey could not cast them): Walk-In Closet, Urabrask, Pinnacle Monk, Heliod, Said // Done, Find // Finality and others.

## Gotchas
- `ct51-lib.js` deck must contain every card a test uses; Pacifism and Zombie Cutthroat are not in the database.
- A forced cast (castCard(g, i, true)) still spends mana it can: give the test enough lands for the cost of the spell that triggers a paid yardTrig.
- Merge risk with FAM-1/3/4: the single hook at the end of parseEffects (partFAM2) and the famGyAbsorbs hook in parseEffectsWhole.
