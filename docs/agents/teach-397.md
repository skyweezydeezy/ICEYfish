# TEACH-397 (issue #397): Sakura-Tribe Elder

Base: `claude/visual-goldfish-calculator-1ztks5` @ 2e2ca61f (Version 348). Branch `claude/teach-397`. Test: `tests/engine/teach-397.test.js` (17 checks, about 1 s).

## What the issue was
The issue lists no line text. At v348 the card's single line ("Sacrifice this creature: Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.") already read `ok` (`a.sacRamp`, coverage level `ok` in every printing; the other printings are `ref` stubs of chk). So the app's list was a stale/old-card-list case (`unreadLines` is empty, TEACH-364). What was NOT right was the timing: the Oracle ability is instant speed, but the engine only sacrificed the Elder after its owner's combat, so in a match it never chump-blocked and a seated person was never asked.

## Taught
- **Blocking (new `elderBlockSac`, called from `afterBlocks`):** once blockers are declared and before damage the blocking Elder is sacrificed, a basic land enters tapped, the attacker stays blocked (no trample: no damage to the defender). Autopilot: always. A seated defender is asked (`askUse`, kind 'protect', one option, default yes = the autopilot). Works at every pod seat (the defender is `d`, not the nearest seat).
- **`chooseBlocks`:** an Elder with a basic land left in its library scores 2 + 0.1*attacker value as a free chump (below "kill it and live" 3, above "survive" 1), so it blocks the biggest attacker it can.
- **After its owner's combat (`postCombat0`):** goldfish and "no opposing creature": sacrificed as before. In a match/pod with an opposing creature it stays home one opposing turn (`p.elderHeld` = the turn it was held; sacrificed at the next post-combat if it did not block). A seated owner is asked first (default yes).
- Helper `elderHasBasic(d)`.

## Gotchas
- Grave Titan as a test attacker adds two Zombie tokens that hit for 4 in a duel's combat; use Wurmcoil Engine.
- Remote question for a block goes to the DEFENDING seat: attacker is `gs[1]`, defender seat 0 (`0:protect`).
- Held Elder changes autopilot games with Elders in a match deck (fingerprint lines listed in the report).
