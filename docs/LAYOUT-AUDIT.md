# Layout audit and simplification proposal

Task: UI audit (audit only, no app code changed). Base: `origin/claude/visual-goldfish-calculator-1ztks5` at Version 285 (`60df965`). Branch: `claude/ui-audit`.

Owner request: *"simplify the layout, reduce redundancy and convert/add more meaningful sections to each tab."* Goal of the app: make players better Magic players, every interaction accurate and visible. Rule to respect: *"Less is more, until the user says more is best."*

## How this was measured

- Screenshots: `docs/mockups/layout-audit/<tab>-<viewport>.jpg` (Playwright, Chromium, scale 1, JPEG q50, **full page**). Viewports: `phone-portrait` 390x844, `phone-landscape` 844x390, `tablet` 820x1180, `desktop` 1280x800. Deck: the Frodo + Sam Commander list (`tests/fixtures/frodo.txt`, 100 cards). States: Mulligan = a hand drawn plus 12 sample hands; Practice = a game started, one autopilot turn played; Simulate = 300 games run; Duel/Pod = a game started with the autopilot in your seat (`*-setup` = before, `*-game` = in progress); Puzzle = list, and the first puzzle open.
- Counts come from the live DOM after rendering (script not committed; it counts `h2/h3` headings, `.card-box` panels, and `button/select/input/textarea/summary` elements). A control is **visible** if it is not inside a closed `<details>` or a `.folded` hint. Counts include dynamic content (tag chips, hand cards), so they overstate "controls a person would think of"; use them to compare tabs, not as exact figures.
- Duel/Pod "in progress" full-page shots show the table in its focus mode drawn over the setup page (the setup stays behind it). That is how the app really behaves, not a capture fault.
- Not covered: Safari/real devices, other decks (a deck with two-faced cards, no commander, or a 60-card list adds/removes boxes), the Play a friend connected state, the tutorial overlay itself, and the Deck Manager / Looks / Sound / Install modals beyond listing them.

Top-level views: there are **eight tabs** (Build, Mulligan, Practice, Simulate, Odds, Duel, Pod, **Puzzle**; Puzzle is newer than the seven the docs name). There is **no Tags, Library or other tab**: Tags is a panel on Build. Other top-level surfaces: the top bar (status pill, version, `?` tour menu, sound, full screen), the Saved decks modal, the Playmat and sleeves modal, the Sound modal, the card viewer (lightbox), the tutorial tours, and the site footer under every tab.

---

## 1. Inventory

Headings, boxes and controls are *visible / total* on desktop; page height is the full-page height at that width (phone portrait in brackets). Heights are why people scroll: Build is 4,231 px on desktop (9,047 px on a phone), Simulate 5,402 (8,058).

| Tab | Headed sections | Controls (visible / all) | Closed folds | Page height desktop (phone) |
|---|---|---|---|---|
| Build | 7 | 58 / 150 | most of 30 `<details>` (tag groups, More rules, Display, wins) | 4,231 (9,047) |
| Mulligan | 2 + toolbar + hand grid | 30 / 30 | 0 | 1,867 (3,917) |
| Practice | 0 boxes; toolbar, HUD, table, log | 12 / 17 | 0 (hint folded) | 800 fixed (844) |
| Simulate | 17 | 75 / 78 | 0 of 6 `<details>` open; none of the 17 sections fold | 5,402 (8,058) |
| Odds | 3 | 10 / 15 | 4 `<details>` (Table, Choose cards...) | 1,884 (2,104) |
| Duel | 4 (1v1, Play a friend, Game log, Play many games) | 13 / 21 setup; 21 / 29 in a game | 2 | 1,203 (2,229) setup |
| Pod | 3 (Pod, Game log, Play many games) | 11 / 14 setup; 19 / 22 in a game | 1 | 800 (1,344) setup |
| Puzzle | 1 + a list of 2 type folds | 15 / 15 | 2 open | 1,439 (1,691) |

Reading: Simulate shows **all 17 sections and 75 controls open at once** and nothing folds. Build folds the most but still shows 58 controls before the first section. Odds, Practice and Pod are the leanest.

### Build (`#tab-deck`) — `build-*.jpg`

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Paste a decklist (box) | textarea, load result messages | Load, Clear, Save, Saved decks menu, Manage (modal) | open |
| 1a | Fastest-win line (`#deckSpeed`) | earliest win turn and share won by T2/3/4 | read (ⓘ) | one line |
| 1b | Goldfish rules (`details`, open) | Format, Turns, Keep 7 lands min/max, First mulligan free, On the play, Prioritize commander, Opponent life, Games per simulation | change | **open**, 9 controls |
| 1c | More rules (fold) | Mulligan down to, Starting life, Turn timer, No max hand, Reset | change | folded |
| 1d | Display (fold) | Tab switch, Deck order, Choose how I pay, Stop to respond, Guess unknown rules | change | folded |
| 2 | Tiles | Cards, Lands, Ramp, Card draw, Creatures, Avg MV | read | open |
| 2a | Fastest Duel win (`#deckWatch`) | best real 1v1 win; Watch, Find, wins by round | Watch / Find | open, folded detail |
| 3 | Strengths and weaknesses | rule-of-thumb findings, traits, card counts | read; groups fold to headings | open |
| 4 | Combos and win conditions | combos found, finishers, Spellbook extras | open a combo, send to Odds | open |
| 5 | Tags | search box, group list (10 groups), chips | search, Clear, Draw odds (to Odds), Tag these... | input open, groups closed |
| 6 | Curve wall | every non-land card stacked by mana value | tap/hover cards | open (about 700 px) |
| 7 | Lands and mana | one pile per land with colour pips | tap cards | open (about 650 px at 40 lands) |
| 8 | How the engine reads your cards | coverage per card, tokens made | filter "only gaps", Teach button | open |
| - | Teach banner (`#teachBanner`, only when cards are unread) | cards the engine does not fully read | Teach | shown when needed |

### Mulligan (`#tab-hands`) — `mulligan-*.jpg`

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Toolbar | verdict pill | Draw a 7, Mulligan, Keep -> Goldfish it, Deal 12 sample hands, Playmat and sleeves | open |
| 2 | Hand stage | the current hand fanned | long-press card; keep/mull | open |
| 3 | Sample hand grid (12) | each hand with "N lands · M early plays" and Keep/Mulligan label | Use this hand, Goldfish | open |
| 4 | Lands in your opening 7 | exact hypergeometric chart | read | open |
| 5 | What a keepable hand looks like | 8 key numbers (lands in library, expected lands, P(keepable), P(keep by 2nd look), P(>=1 ramp), P(>=1 draw), P(>=3 lands T3), P(>=4 lands T4)) | read | open |

### Practice (`#tab-table`) — `practice-*.jpg`

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Speed bar | Autopilot speed slider and text | set speed | open |
| 2 | Game buttons (13) | menu, New game, Autopilot turn, Autopilot to turn N, Loop, Next turn, Token, Undo, Log, Playmat, Sound, Fast, how-to hint | play | open (labels drop to icons on small/medium widths) |
| 3 | HUD (10 items) | Step, Turn, Mana open, Opponent life, Your life, The Ring, Commander damage, Poison, Board power, Mana spent | click life to deal damage | open |
| 4 | Table | Library, Command zone, Graveyard, Exile; Creatures / Artifacts-Enchantments-Other / Lands rows; Hand | play, tap, counters, move, card menu | open |
| 5 | Game log | turn-by-turn log | read, Close | side panel (desktop), toggle (phone) |

### Simulate (`#tab-sim`) — `simulate-*.jpg`

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Run bar | Run simulation, progress, info | run | open |
| 2 | Tiles (6) | Mana on T4, Commander on curve, Goldfish kill, Missed land drop by T3, Kept 7, Mana spent by T6 | read | open |
| 3 | Suggestions | problems found in this run | read | open |
| 4 | How games end | win causes | read | open |
| 5 | Raise your combo odds | one-swap effect on combo odds; Cut picker, Try your own, Apply | pick, Try, Apply | open (about 300 px) |
| 6-11 | Six charts | Mana by turn, Land drops, Commander cast turn, Kill turn, Damage by turn, Board power by turn | hover | open |
| 12 | Mirror match (beta) | Opponent, Matches, Max rounds, Run; results tiles, bars, impact, outliers, pairs, tags, sample games, log | run | open |
| 13 | Two-faced cards (only if deck has them) | pick the face the autopilot plays | choose | open |
| 14 | Policy lab (beta) | Choice, Test by, Opponents, How many, Games per option, Run the lab; plus **Tune to the next bracket** (Target, Tune), **Tune toward a goal** (Goal, Target, Tune), **Swaps by role** | run, Apply | open, about 12 controls |
| 15 | A/B test (beta) | Opponents, How many, Games, 1. Diagnose, Changes for version 2, 2. Test version 2 | run | open |
| 16 | Sample games | 5 percentile games and Random; Replay on the table | pick, step turns, Replay | open |
| 17 | When each card gets played | heatmap, one row per card (about 1,200 px at 98 cards) | sort | open |

### Odds (`#tab-odds`) — `odds-*.jpg`

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Odds by category | P(seen >=1 of each kind) after N cards | change N, +/-, tap a row to send cards to box 3 | open |
| 2 | Combo odds (only with combos) | P(every piece of at least one combo) by turn | read | open |
| 3 | Draw odds (exact math) | graph of P(>=k of a group) per turn | Table (fold), Choose cards (fold: tag box, Quick groups, At least k, Clear, card picker) | graph open, rest folded |

### Duel (`#tab-duel`) and Pod (`#tab-pod`) — `duel-*.jpg`, `pod-*.jpg` (built in `versus.js`)

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | 1v1 / Four-player pod (beta) | long blurb; Opponent(s), Your seat, My choices, Max rounds, Loop, New game; fold "What you are asked..." | start a game | open |
| 2 | **Duel only: Play a friend (beta)** | about 20 lines of privacy consent, checkbox, name, "Other ways to connect" fold | connect | **open: the longest block on the tab** |
| 3 | Game (appears on New game) | game bar (round, steps, Play, +1 turn, +1 round, Skip to the end, Loop, playmat, sound), speed slider, arena, hand | play | shown in a game |
| 4 | Game log | log beside the table (desktop) or below | read | in a game |
| 5 | Play many games | Games, Run, progress, tiles, sample games to replay | run | open |

### Puzzle (`#tab-puzzle`) — `puzzle-*.jpg` (built in `puzzle.js`)

| # | Section | Shows | User can | Default |
|---|---|---|---|---|
| 1 | Header + ⓘ | what a puzzle is | toggle | folded |
| 2 | Score line | solved, streak, best streak, no-hint count, hints used | read | open (5 numbers) |
| 3 | Two folds (Fast win, Endgame) | 12 puzzles by level with tick | pick | open |
| 4 | A puzzle | table, Attack/End turn/Give up, Show a hint, "What this taught", Try again/Next | play | in a puzzle |

### Everywhere

Top bar (8 tabs, 3 status/utility pills, `?`, sound, full screen, in-game Settings). **Footer on every tab**: data-limit note, copyright, visit-counting note with an off switch, Wizards notice, Cash App QR and Scryfall credit (roughly 250 px on desktop, more on a phone).

---

## 2. Redundancy map

"Home" is where the single copy should live and why.

| # | Same information or control | Where (all copies) | Proposed home |
|---|---|---|---|
| R1 | **"Games" count box**, same ±2-points tooltip pasted 5 times | Build `#optN`; Simulate `#mmN`, `#plN`, `#abN`; Duel and Pod `.vs-n` | Build setting stays the default; per-run boxes become a folded "More" or reuse it (one number to understand, not five) |
| R2 | **Opponent picker** (decks, random, selected) | Simulate `#mmOpp`, `#plOpp/#plOppList`, `#abOpp/#abOppList`; Duel `.vs-opp`; Pod three `.vs-opp` | One "Opponents" choice remembered per deck, set where games against decks are run (Duel/Matchup); lab and A/B read it |
| R3 | **Game length** | Build "Turns to simulate"; Simulate mirror "Max rounds" `#mmT`; Duel/Pod "Max rounds" | Turns on Build; the others only for 2+ player games (they are different things: kill turn vs a round cap) but share one label and help text |
| R4 | **Autopilot vs autopilot win rates** | Simulate **Mirror match** (`#mirrorBox`, opponent + N + result tiles + impact/outliers/pairs/tags) and Duel/Pod **Play many games** (opponent + N + result tiles + samples) | One "Matchup" section. Duel is the home: it already owns the opponent picker and the opponent-versus-you games; Mirror's deeper reports become its "More" |
| R5 | **Combos** | Build "Combos and win conditions"; Odds "Combo odds"; Simulate "Raise your combo odds" (links back to Odds' numbers) and "How games end" (combo share) | Build = what combos exist; Odds = chance to draw them, with "Raise" folded under it (it is literally an odds improvement and says so in its own hint) |
| R6 | **Land odds in three places** | Mulligan "Lands in your opening 7"; Simulate "Hitting every land drop" + tile "Missed a land drop by T3"; Odds default group "all lands" and category "Lands" | Odds is the home for exact math; Simulate keeps the measured version; Mulligan chart stays but the numbers below it should not repeat Odds |
| R7 | **Keep stats repeat category odds** | Mulligan keepStats rows "P(>=1 ramp piece in 7)", "P(>=1 draw spell in 7)", "P(>=3 lands by turn 3)" vs Odds "Odds by category" at N=7 / the land-drop chart | Keep the two rows that depend on the user's rules (P(keepable 7), P(keep by 2nd look)) and expected lands on Mulligan; point the rest at Odds |
| R8 | **Mulligan/keep rules live on Build** while Mulligan is where they act | Build: Keep 7 lands min/max, First mulligan free, More rules: Mulligan down to | Move onto Mulligan as a "Keep rules" box (same element ids, same `opts()`). Tests: only `layout.ui.js` names them |
| R9 | **Kill speed appears 5 times** | Build line `#deckSpeed`; Build "Fastest Duel win"; Simulate tile + chart "Goldfish kill"; Simulate Tune-to-bracket "Now:" line; Simulate Tune-toward-goal "Now:" line | Simulate tile/chart is the home (measured by the user); the Build lines keep as one folded "Speed" fact fed from it |
| R10 | **Five "what should I change" engines on one tab** | Simulate: Suggestions, Raise your combo odds, Policy lab (+ Tune to bracket, Tune toward a goal, Swaps by role), A/B test; Build: Strengths and weaknesses | Suggestions/Strengths stay as the short reads; the heavy tools (lab, tunes, A/B, Raise) share one home (see Simulate proposal) |
| R11 | **Two tag selectors** | Build Tags search (`#tagQuery`) with "Draw odds" button; Odds "Choose cards" tag box (`#oddsTag`) | Keep both entry points (look vs odds) but the Odds one is already folded; remove nothing, just make the Build button the documented route |
| R12 | **Playmat and sleeves + Sound buttons repeated** | Playmat: Mulligan `.hands-looks`, Practice `.open-looks`, Duel/Pod game bar; Sound: top bar `.top-sound`, Practice `.table-sound`, Duel/Pod game bar | Top bar sound button and one "Looks" entry in a Settings place. In focus mode the top bar is hidden, which is why they were copied into the game bars; a drawer already exists (`.fs-drawer`) |
| R13 | **Speed slider and Loop duplicated by tab** | Practice speed-bar + `#tLoop`; Duel/Pod `A.speedBar()` + `.vs-loop` | Fine as one shared setting shown where games play; no change except they should look identical (Practice shows a title row; Duel/Pod do not) |
| R14 | **Settings that apply to every tab sit on Build's deck box** | Build "Goldfish rules" and "Display" (Stop to respond, Choose how I pay, Deck order, Tab switch, Guess unknown rules) affect Practice/Duel/Pod/menus | One Settings place reachable from the top bar (a gear exists only in focus mode today: `.focus-leave`) |
| R15 | **Three ways to start a goldfish game** | Mulligan "Keep -> Goldfish it" and per-hand "Goldfish"; Simulate "Replay on the table"; Practice "New game" | Legitimate paths; only R-level note: Practice should say where its opening came from (it does in the log) |
| R16 | **Game log as a box and a panel** | Duel/Pod "Game log" box (below the screen on phone, beside it on desktop) plus `.vs-logtog` icon in the game bar; Practice has its own log | Make it one concept (a panel the log icon toggles) on all three |
| R17 | **Duplicated section chrome** | "beta" pill on 6 headings (Duel, Pod, Play a friend, Mirror, Lab, A/B); ⓘ and ▾ (fold) both on most `.box-head`s; Practice's "Autopilot speed" appears as text, title and aria-label | Drop pills once a feature is out of beta; one fold affordance |
| R18 | **Footer** | the same data-limit text appears in the footer and twice in the Saved decks modal ("Saved in this browser only..." plus the "How your saved data works" fold) | Footer = one line + link; details live in the modal |
| R19 | **"Opponent life" vs "Starting life" vs per-mode setting** | Build `#optLife` (goldfish), `#optMyLife` (everyone's start, in More rules); Practice HUD "Opponent life"/"Your life" | Rename so a player can tell which one a mode uses; `docs/agents/LAYOUT-SETTINGS.md` already records that Opponent life no longer sets everyone's life in Duel/Pod |

---

## 3. What each tab answers

| Tab | The question it answers for a player who wants to improve | Notes: more than one question, or sections that do not belong |
|---|---|---|
| Build | "Is this deck built soundly: curve, mana, roles, combos?" | Also hosts three other jobs: loading/saving decks, **all global settings** (rules, Display), and the **engine's own coverage report** ("How the engine reads your cards"), which is about the tool, not the deck. "Fastest Duel win" is a speed result, not a build fact |
| Mulligan | "Should I keep this hand?" | Answers it in one word per hand with the reason hidden ("2 lands · 3 early plays"). The two lower boxes are deck odds, not hand decisions (see R6/R7). Keep rules sit on Build (R8) |
| Practice | "Can I play this deck correctly, turn by turn?" | Single question, clearest tab. The 13-button toolbar mixes play controls with global ones (Playmat, Sound, Fast) |
| Simulate | **Five questions:** how fast/consistent is the deck (tiles, charts); what is wrong (Suggestions, How games end); how do I raise combo odds; how does it fare against a deck (Mirror, Lab, A/B); which cards underperform (heatmap) | Does not answer one question. Mirror, Policy lab, A/B and Raise are tools, not measurements. Two-faced cards is a setting |
| Odds | "What are my chances of drawing what I need, by when?" | Clear. "Raise combo odds" (on Simulate) belongs here |
| Duel | "How do I do against another deck, and can I play a real game?" | Also holds networking (Play a friend), the longest text block in the app, which answers "can I play someone?" |
| Pod | Same as Duel for four players | Same code (`versus.js`), 3 sections vs 4; no Play a friend |
| Puzzle | "Do I understand how these cards and rules work?" | Clear and independent of the loaded deck's results. Its score line shows five numbers where one or two read faster |

---

## 4. Gaps (using only what the engine already measures)

Each is a small section on the tab where the question is asked. `needs engine` items are listed separately below.

| Tab | Missing section | Data that exists already | Where it is used today |
|---|---|---|---|
| Mulligan | **Why Keep / Mulligan** on each hand (lands, early plays, colours open on turn 2-3, a play by turn 2) | land count and "early plays" count are already computed for the label; `produce.colors` per land | only the label; the reason is not stated |
| Mulligan | **What a mulligan costs**: distribution of mulligans (0, 1, 2...) and avg | `r.mulligans[]`, `r.openLands[]` from the simulation | only the Kept 7 tile on Simulate |
| Simulate | **A one-line verdict** (Speed, Consistency, Mana) assembled from tiles that exist | tiles + suggestions | six tiles and two lists must be read together |
| Simulate | **Best and worst cards** (most often stuck in hand vs cast early) pulled out of the heatmap | `drawnNotCast`, `castBy` | a 98-row table and a one-line suggestion |
| Simulate | **Where games are lost** (no win by T10: why: stuck on lands, commander not cast) | `onCurveLands`, `cmdrBy`, `killBy` | separate charts, not joined |
| Practice | **Turn recap**: mana available vs mana spent, land drop made or missed, cards cast | per-turn records the engine already makes for the simulation (`missedDrop`, spent mana) and the HUD's "Mana spent" | totals only, no per-turn view |
| Odds | **Rule-of-thumb flags** next to the numbers (e.g. "5% to see ramp by T3" marked low) | Build's strengths rules already own the thresholds | Build only |
| Duel/Pod | **After-game review**: why the game ended and the decisions where you chose differently from the autopilot | `overWhy` text exists; `docs/agents/DECISION-POINTS.md`: a person taking every default plays the autopilot's game, so the deviations are known | "why" shown; deviations not summarised |
| Puzzle | Show progress by mechanic learned, not just count | `L.mechanic` per puzzle | mechanic shown only after a puzzle |

**Needs engine (not proposed for this layout work):**
- Mulligan: simulate *this exact hand* and report the median kill turn and win chance if kept (needs a fixed-opening run API).
- Practice: "what would the autopilot have done here", a move-by-move comparison.
- Simulate: mana colour screw (turn the commander was castable by mana value but not by colour) as a measured stat.
- Puzzle: puzzles generated from the loaded deck's own cards.

---

## 5. Proposal

### Principles

1. One question per tab, headers and key numbers visible, everything else folded behind ⓘ or a header chevron.
2. Settings live where they act; global ones go to one Settings place.
3. Tools (lab, A/B, tunes) are separate from measurements (tiles, charts).
4. Keep every existing element id wherever an element only moves, so the UI tests keep finding it. A test fails only if it clicks an element that is now on a hidden tab or folded.

### Target tab bar

`Build · Mulligan · Practice · Simulate · Odds · Improve · Duel · Pod · Puzzle`: one new tab, **Improve** (what to change), split out of Simulate; Duel and Pod stay separate unless the owner says otherwise (Question 3). If the owner merges Duel and Pod, the count returns to 8 with a one-word name (suggestion: **Versus**).

### Tab by tab (before / after)

#### Build: effort **M**, risk **M** (tour and many tests read Build's controls)

Question: *Is the deck sound?*

```
BEFORE (7 sections, 58 visible controls)       AFTER
+ Paste a decklist                              + Paste a decklist (load / save only)
|   Load Clear Save Saved Manage                |   Load Clear Save Saved Manage
|   Goldfish rules  [9 controls, OPEN]          + Tiles (6) + Fastest win (folded line)
|   More rules / Display (folded)               + Strengths and weaknesses | Combos
+ Tiles (6) + Fastest Duel win                  + Curve and mana  (curve wall; lands row folded)
+ Strengths | Combos                            + Tags (search + groups, folded)
+ Tags                                          + Engine check (ONE line: "91 of 91 understood";
+ Curve wall (700px)                            |   opens the per-card list and tokens)
+ Lands and mana (650px)                        Settings -> top-bar gear (Goldfish rules + Display);
+ How the engine reads your cards               Keep rules -> Mulligan
```

- **Moved:** Goldfish rules and Display to a Settings place (R14); Keep 7 / free mulligan / Mulligan down to to Mulligan (R8).
- **Merged:** Curve wall + Lands and mana into one "Curve and mana" box; lands pile folded under a header (about 650 px saved on desktop, more on phone).
- **Folded:** "How the engine reads your cards" collapses to one status line unless cards have gaps (then the Teach banner already shows; keep the full list one tap away).
- **Added:** nothing new; the deck-speed lines become one folded "Speed" fact (R9).
- Tests touched: `layout.ui.js`, `build-layout.ui.js`, `build-deck-change.ui.js` (uses `#optFormat` and `#moreRules`), `tags-folded.ui.js`, `tags-panel.ui.js`, `deck-order.ui.js`, `fuzzy-setting.ui.js`, the 18 files that fill `#optFormat`, 5 that click `#covOnlyGaps`, `tutorial.ui.js` (the Build tour points at each rule: needs them visible, so the tour's targets must move with them). Highest-risk piece: the settings move. Split as its own step.

#### Mulligan: effort **S-M**, risk **S**

Question: *Should I keep this hand, and why?*

```
BEFORE                                  AFTER
toolbar (5 buttons incl. Playmat)       toolbar (Draw, Mulligan, Keep -> Goldfish, Deal 12)
hand stage                              hand stage + WHY line:
12 sample hands                           "2 lands (G, W) · 3 plays by T3 · Keep by your rule"
Lands in opening 7 (chart)              Keep rules (lands min/max, free mull, down to) + 3 numbers
What a keepable hand looks like (8)     12 sample hands (folded after the first 4 on a phone)
                                        Lands in opening 7 (chart) + "Mulligans: 0/1/2.. %" 
```

- **Added:** "why" line (gap 1), mulligan distribution (gap 2), Keep rules box (R8).
- **Folded/removed:** keepStats rows that repeat Odds (R7) become a link "More odds: Odds tab"; Playmat button leaves the toolbar (R12).
- Tests touched: `layout.ui.js` (`optMinLands`, `optFreeMull`, `optMullTo`), `tutorial.ui.js` (hands tour), `tap-swipe.ui.js`, `viewer-everywhere.ui.js` and `printings-everywhere.ui.js` (use `#dealMany`).

#### Practice: effort **M**, risk **M** (table layout is tuned; many fit tests)

Question: *Can I play this deck correctly?*

```
BEFORE                                  AFTER
speed bar (own row)                     one control row: New game, Autopilot turn, to turn N, Loop,
13 buttons incl. Playmat, Sound, Fast     Next turn, Token, Undo, Log, speed (folded: Fast, how-to)
HUD: 10 items always                    HUD: Step, Turn, Mana, Opp life, Your life, Board power
table + log                               (Ring/Commander dmg/Poison only when non-zero or in a Commander game)
                                        table + log + TURN RECAP strip (mana made/spent, land drop, casts)
```

- **Moved:** Playmat and Sound off the game row (R12); speed beside it (R13).
- **Folded:** Ring, Commander damage, Poison appear only when they matter; Mana spent moves into the recap.
- **Added:** per-turn recap (gap 3).
- Tests touched: `table-fit.ui.js`, `practice-steps.ui.js`, `table-fullscreen.ui.js`, `crisp-strip.ui.js`, `loop.ui.js` (`#tLoop`), `step-strip.ui.js`, `sound.ui.js` (`.table-sound`), `looks.ui.js` (`.open-looks`), `desktop-viewer.ui.js`.

#### Simulate: effort **L**, risk **M** (split)

Question: *How does this deck perform?* (a measurement tab only)

```
BEFORE (17 sections, 75 controls)               AFTER (measurements)
Run bar                                         Run bar
6 tiles                                         6 tiles + ONE-LINE VERDICT
Suggestions | How games end                     Suggestions | How games end
Raise your combo odds        -> Odds            3 charts: Mana, Land drops, Kill turn
6 charts                                        "More charts" (fold): Commander cast, Damage, Board power
Mirror match            -> Duel/Matchup         Sample games (fold)
Two-faced cards         -> Build deck box       When each card gets played (fold, top 10 + bottom 10 first)
Policy lab + Tunes + Swaps  -> Improve
A/B test                    -> Improve
Sample games
Heatmap (1,200px)
```

- **Moved out:** Raise (to Odds), Mirror (to Duel's Matchup), Two-faced cards (to the Build deck box), Policy lab, Tune to bracket, Tune toward a goal, Swaps by role and A/B test (to Improve).
- **Folded:** three of the six charts, the heatmap (open: best/worst 10 rows), sample games.
- **Added:** verdict line, "where games are lost" (gaps 3, 4).
- Result: about 9 visible controls and 7 sections instead of 75 and 17.
- Tests touched: `layout.ui.js` (names `#tab-sim`, `#simSuggest`, `#simWins`), `lab.ui.js`, `tune.ui.js`, `tune-next.ui.js`, `ab-picks.ui.js`, `mirror.ui.js`, `battle.ui.js` (`#mmRun`, `#plRoles`), `combo-odds.ui.js` (`#raiseGo`, `#comboRaise`), `sample-on-table.ui.js` (`#replayGo`, `#sampleButtons`), `decisions.ui.js` (`#faceList`), `viewer-everywhere.ui.js` (heatmap), `combos.ui.js`. Each test must switch to the tab that now owns the element before using it; ids stay.

#### Improve (new tab): effort **M** after Simulate is split, risk **S**

Question: *What should I change?*

```
Improve
 + Quick wins  (Suggestions and Strengths, 3 lines each, link to the detail)
 + Swaps       (A/B test: Diagnose -> Test version 2)           [from Simulate]
 + Tune        (to the next bracket · toward a goal · swaps by role)   [from Simulate]
 + Policy lab  (folded, beta)                                     [from Simulate]
```

Everything here already exists; the work is moving blocks, plus one shared "Opponents" choice that the lab and A/B read (R2).

#### Odds: effort **S**, risk **S**

Question: *What are my chances of drawing what I need?*

```
Odds by category   (kept)
Combo odds         (kept) + "Raise your combo odds" folded under it (from Simulate)
Draw odds (exact math)  (kept) + low/ok flags from Build's thresholds (gap 7)
```

Tests: `category-odds.ui.js`, `combo-odds.ui.js` (Raise moves in), `odds-default.ui.js`, `remember-state.ui.js`.

#### Duel: effort **M**, risk **M** (44 UI tests use `#tab-duel`; avoid renaming anything)

Question: *How do I do against another deck, and can I play a real game?*

```
BEFORE                                          AFTER
1v1 box (long blurb, 6 controls)                1v1 setup (blurb folded behind ⓘ)
Play a friend (20-line consent, OPEN)           Play a friend ▸ (folded; consent shown on open)
Play many games                                 Matchup: opponent · games · Run   (+ Mirror's deep reports, folded)
Game log (box + panel)                          Game screen + one log panel
```

- **Folded:** Play a friend (about 650 px on desktop, most of a phone screen); the opponent-versus-you consent text still shows before any connection and the checkbox stays required.
- **Merged:** Mirror match from Simulate into "Matchup" (R4).
- **Added:** after-game review (gap 8) once the decision log is summarised.
- Tests touched: `layout.ui.js` (its Duel/Play a friend checks), `remote*.ui.js` (5 files: `.rm-box`), `tutorial.ui.js` (the Duel tour targets `.rm-box .rm-other`), `versus.ui.js`, `battle.ui.js`, `mirror.ui.js`. Folding Play a friend means those tests open it first.

#### Pod: effort **S** (shares `versus.js`), risk **S-M**

Same Matchup and log changes as Duel. Setup is already compact (11 visible controls). No Play a friend exists on Pod today; do not add one.

#### Puzzle: effort **S**, risk **S**

Score line becomes "3 of 12 solved · streak 2" with the other three numbers folded. Tests: `puzzles.ui.js` (`.pz-score`).

#### Global (every tab): effort **S**, risk **S**

- Footer: one line plus an "About" link that opens the legal, tip and visit-counting text (R18). Tests: `install.ui.js`, `visit-ping.ui.js` (name `.site-footer` and `#visitToggle`).
- One Settings entry in the top bar (R14) and Looks/Sound consolidated (R12).
- Drop the "beta" pills once a feature stops being beta (R17).

### Recommended build order (smallest risk first)

Each is one pull request, released in batches per the model rules. Run only the listed tests locally.

| Step | Change | Size | Risk | Why here |
|---|---|---|---|---|
| 1 | Footer to one line + About | S | S | No logic, two tests |
| 2 | Duel: fold Play a friend | S | S-M | Biggest single space saving; tests open the fold first |
| 3 | Simulate: fold 3 charts, heatmap, sample games (no moves) | S | S | Same elements, only `details` |
| 4 | Puzzle score line | S | S | One test |
| 5 | Odds absorbs Raise; Mulligan keepStats dedupe | S-M | S | Moves one block, adds links |
| 6 | Mulligan: Keep rules box + "why" line + mulligan distribution | M | S | New value for the owner's goal, few tests |
| 7 | Build: merge curve and lands, fold engine check | M | M | Same page, no setting moved yet |
| 8 | Settings drawer (Goldfish rules, Display out of Build) | M | M-H | Touches the tour and 18+ tests; own PR |
| 9 | Practice: top row de-dup, conditional HUD, turn recap | M | M | Layout is tuned; needs the fit tests |
| 10 | Matchup: Mirror into Duel/Pod; one Opponents choice | L | M | Moves logic, not only DOM |
| 11 | Improve tab split from Simulate | L | M | Best done after 3 and 10 |
| 12 | (optional) Duel + Pod into one tab | L | H | Only if the owner says yes (Q3) |

### What I left unchanged on purpose

Practice's table and Duel/Pod's game screens (the autopilot, rules display and card interactions are the point of the app and were tuned for phone, tablet and PC); Odds' three boxes; the tab names; Puzzle's picker.

---

## 6. Questions for the owner

1. **Is Build the home page?** It opens first and today is the longest page (4,231 px), but the owner's goal is playing better. *Recommendation:* keep Build first (a deck is needed for every tab) but make it a short page (deck, tiles, strengths, combos) and move settings away. Alternative: open on Practice once a deck is loaded.
2. **Is a new tab "Improve" acceptable, or should the lab and A/B stay on Simulate behind folds?** It adds a ninth tab (two rows on a phone already). *Recommendation:* yes add Improve; Simulate stays a pure measurement tab and the tab bar stays at 9 (or 8 if Q3 is yes).
3. **Should Duel and Pod merge into one tab ("Versus") with a 2 / 4 players switch?** They already share `versus.js`. *Recommendation:* not yet: 44 tests and the tutorial name `#tab-duel`. Do steps 1-11 first and revisit.
4. **Where should settings live: a top-bar gear, or a Settings box at the bottom of Build?** A gear exists only in focus mode today. *Recommendation:* the gear (opens the same fold contents); keep "Keep rules" on Mulligan.
5. **Should "Play a friend" stay on Duel, fold, or move to its own place?** It is a network feature with a long consent text. *Recommendation:* fold on Duel (consent text still shown on open); no new tab.
6. **Beta labels:** which features are still beta (Duel, Pod, Mirror, Lab, A/B all carry the pill)? *Recommendation:* drop the pill on any the owner now trusts, to save a word per header and some noise.
