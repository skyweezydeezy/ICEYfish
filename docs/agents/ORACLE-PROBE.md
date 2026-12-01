# Oracle probe (TASK: Drive watcher session, at the user's request, 2026-12-01)

The user: "most cards that say they are learned are simply applied by their power and toughness ... Eldrazi, when they enter the battlefield and exile cards, and you can play cards exiled ... the Oracle text applicable to that card being played needs to be printed into the log, and then executed as intended ... we need a way to diagnose each card that's added."

`tools/engine/oracle-probe.js` (v1, tools only, no change to sim.js) plays each card in a linked 1v1 match (14 lands, stocked library and opponent), reads the events `castCard` returns and the state it moved, and gives every Oracle line a verdict:

| Verdict | Meaning |
|---|---|
| FIRED | a `trigger`/`note` event carries the line, with the state change printed in the header (`oppLib 40->20`) |
| SILENT | the line reads ok/neutral, is a when-you-cast / when-enters line, and nothing in the log shows it (the bug to chase) |
| STATIC | keyword, replacement, cost change or an activated ability: v1 does not exercise these |
| STATIC-WAIT | a trigger that waits for a later game event (attack, death, an opponent's spell): listed, not judged |
| IGNORED / PARTIAL | the engine itself says it does not read the line (the app already lists these) |

```
node tools/engine/oracle-probe.js "Ulamog, the Defiler"          one card, every line
node tools/engine/oracle-probe.js --type Eldrazi --silent        every Eldrazi with a SILENT line
node tools/engine/oracle-probe.js --text "exile the top"         every card whose Oracle text has the phrase
node tools/engine/oracle-probe.js --deck "Fae Accompli" --json out.json
```

First run (81 Eldrazi, no errors): 34 lines FIRED, 4 SILENT (all neutral lines that need a target or an opponent spell), 16 triggers waiting for a later event, 135 static/activated lines not exercised, 16 the engine says it does not read.

## What v1 cannot see yet (next steps, in order)
1. **Activated abilities** ("{2}{C}: Exile another target creature ...") and **enters/dies/attack triggers of other permanents**: v1 only casts the card. v2 should activate every activated line (`G.useAbilities`) and make the waiting events happen (attack, a creature dying, an opponent's spell).
2. **"You may play cards exiled this way"**: check `g.exile` entries gain a play permission (`grantPlay`/`playPermission`) and that `castOne`/`playTop` can really use it.
3. **Choices**: run each card twice, once as a person (decide.js question asked, answered both ways) and once as autopilot, and diff.
4. **Log requirement** (needs MAIN's OK, touches sim.js): every applied line prints "Oracle: <line> -> <what happened>"; a line that is read but not applied prints "Oracle: <line> -> NOT APPLIED (<why>)". The probe then asserts on that text instead of guessing from events.
5. **A test** (tests/engine/oracle-probe.test.js) that runs the probe over the built-in decks and fails on any new SILENT line, so a card cannot be taught as ok without its text doing something.
