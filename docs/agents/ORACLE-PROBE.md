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

## v2 (claude/oracle-log): the engine prints the lines, the probe reads them
- **The log.** With the Oracle log on (`Goldfish.setOracleLog(true)`; Settings gear > Display > "Show Oracle lines in the log", default on) the engine adds `{ type:'oracle', line, result, applied, moved, why, pub, source }` events (strings, numbers, booleans only; no `text` field, so `turnSummary` and every reader keyed on `text` ignore them). `Goldfish.oracleText(e)` gives `Oracle: <line> → <result>` or `Oracle: <line> → NOT APPLIED (<why>)`. Emitted at: spell effects (each `a.spellFx` entry carries its Oracle line, `f.ol`, set where the card is read), triggers (`fireOnce`; an intervening-if that fails says `its condition was not met`), activated abilities (`useAbility` names the card's own `{cost}: ...` line; `stackRun`/the stack for the hand-coded ones), and once per game per card the lines the engine does not read / only approximates when the card is cast or enters. Off, none of it runs. The result is the notes the engine already wrote plus the zone and life changes (yours and the opponent's).
- **Display.** Practice (`.log-oracle`) and the Duel/Pod log (`.vs-oracle`, via `decide.oracleLines`) print them as a quiet muted row with an ⓘ; another seat's row shows only the public part (`pub`).
- **Fingerprint.** Oracle events are not in `turnSummary`, so the autopilot fingerprint is the same with the log on or off: `node tools/autopilot-fingerprint.js <root> <out> --olog` must equal the plain run (d9aee1b7ed2963403d337ef9cffaf173 on v301).
- **The probe** (`tools/engine/oracle-probe.js`): cast, every activated and loyalty ability, the exile play-permission check, and the autopilot over the deck. A line is EXECUTED iff an applied oracle event names it. `--all-decks` runs the whole built-in library (~1,500 cards, ~30 s) and `--write-queue docs/teach/oracle-probe-queue.txt` writes the worklist (SILENT lines, errors, missing play permission) and `oracle-probe-queue-weak.txt` (NOOP/PARTIAL watch list).
- **The test** `tests/engine/oracle-probe.test.js` fails on any SILENT line, error or missing play permission that is not in the queue. Fix a line, then delete it from the queue.
- Not done: forcing every waiting trigger (attack, a creature dying, an opponent's spell): WAIT lines are listed and only upgraded when the autopilot's real games apply them (EXECUTED(autopilot)).

## R7-10: scenes (Version 328 base)
After the first pass, a card with a WAIT / COND / UNUSED / SILENT line is replayed in up to four scenes (`attack`: opposing creatures removed, combat runs; `opp-spell`: the opponent casts Lightning Bolt and Shock; `x`: cast with X = 3; `yard`: our graveyard and exile hold creatures, a land and spells, abilities run). A line an applied oracle event names there becomes `EXECUTED(scene)`. `--no-scenes` turns them off. Full re-run: WAIT 31.0% -> 26.8% of cards; problem cards 31.2% -> 30.9%. NOOP stays for counters (the probe's state snapshot does not look at counters), so "enters with X counters" reads NOOP even when it works.

## R22-09: when the engine asks, a turn that really runs, counters that move (tools only)
Three things the probe could not see before, all in `tools/engine/oracle-probe.js` (no sim.js change, no new engine export):
- **turn scene.** The card sits on our side and `G.beginTurn` and `G.endTurn` really run, so "at the beginning of your upkeep / end step" triggers fire. A line an applied oracle event names becomes `EXECUTED(scene)` (scene `turn`). A trigger that names the mode it chose ("chose Sensors") also credits that one mode's line; the modes it did not choose stay WAIT.
- **asked scene (the "when asked" snap).** A real, unforced cast plus up to three abilities, with a recording `g.ask` hook that answers every question with its default (what the autopilot picks) and writes down `kind`, `what`, `cast` and the state at that moment. `cast: true` means the question came inside the cast / ability window (`d.cancel` is set: Cancel backs it out). A card the probe cannot pay for falls back to the forced cast and is marked `askForced` (timing unknown). The JSONL record of a card carries `askCount`, `askTiming` and `asks`: `target-at-cast` | `target-on-trigger` (an ETB / trigger target, no Cancel window) | `target-at-resolution` (an instant or sorcery whose target is picked outside the cast window: a known issue) | `no-target-ask` | `unknown (forced cast)`. These fields are information, not a verdict: they never change a line's verdict.
- **counters scene and counter signature.** The snap now carries a counter SIGNATURE (which permanent holds which counters, loyalty, defense and other kinds) and player counters (experience, rad, speed, poison), so a counter that moves, is removed while another is added, or two kinds that cancel show as a change. The counters scene seeds our Serra Angel (+1/+1 x2), the Soldier token (+1/+1), Mind Stone (a charge counter) and the opponent's Serra Angel (-1/-1) so move / remove / double / proliferate lines have counters to act on. A line is credited by an applied oracle event, or (SILENT / NOOP / UNUSED, the card's only counter line) by a real signature change, written to the line as `basis: state: ...`.
- **Not measurable by this snap:** sorcery-speed gates (R18-06, R19-04: a legality refusal asks nothing and moves nothing), and anything the engine does not do (Lwaxana's "may choose not to untap" asks nothing at the untap step; Aether Snap removes no counters; there is no move-counter ability on Nesting Grounds' menu). Those stay WAIT / SILENT / UNUSED, which is the correct reading.
- Test: `tests/engine/r22-09.test.js` (22 checks: Georgiou, Kobayashi Maru Scenario, Lwaxana, Test of Courage, Baral's Expertise, Dawnbringer Cleric, a moved counter, Deepglow Skate, Strength Bobblehead, Aether Snap, determinism, the card-verdicts comment).
