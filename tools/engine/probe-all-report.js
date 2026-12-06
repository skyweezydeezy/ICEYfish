// Report for `oracle-probe.js --all-cards`: reads the per-shard JSON lines and writes docs/coverage/PROBE-ALL.md and probe-all-problems.csv.
//   node tools/engine/oracle-probe.js --all-cards --report SHARD1.jsonl SHARD2.jsonl ... --md docs/coverage/PROBE-ALL.md --csv docs/coverage/probe-all-problems.csv
const fs = require('fs');
const arg = (a, k) => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
const WORST = ['HANG', 'ERROR', 'SILENT', 'PLAY-PERMISSION', 'NOOP', 'IGNORED', 'UNREAD', 'PARTIAL', 'PROBE-LIMIT', 'WAIT', 'COND', 'STATIC', 'MANA', 'EXECUTED(autopilot)', 'EXECUTED(scene)', 'EXECUTED'];
const PROBLEM = ['HANG', 'ERROR', 'SILENT', 'PLAY-PERMISSION', 'NOOP', 'IGNORED', 'UNREAD', 'PARTIAL', 'PROBE-LIMIT'];          // a line that ran wrong, did nothing, is not read, or could not be probed
const UNMEAS = ['WAIT', 'COND'];          // a trigger that waits for an event the probe never made: not judged
// families: the rule a line needs, first match wins. Order matters (specific before general).
const FAMILIES = [
  ['Named keyword mechanics the engine lacks (modular, fabricate, renown, backup, reinforce, mutate, landcycling, freerunning, level up, adapt, imprint)', /^(modular|fabricate|renown|backup|reinforce|mutate|freerunning|\w*landcycling|typecycling|imprint|level up|\{[^}]+\}: level|\{[^}]+\}: adapt|adapt|squad|offspring|bargain|prowl|surge|emerge|dash|blitz|ninjutsu|specialize|more than meets)\b|\blevel \d|: adapt|: level/i],
  ['Modal and Spree choices ({P} pawprint modes, Spree, Escalate, "choose one")', /\{p\}|^•|\bchoose (one|two|three|up to|any number|a creature type|a color|a card type|a basic land type|an artifact)|\bspree\b|\bescalate\b|\bentwine\b/i],
  ['Copy a spell, ability or permanent (copy, populate, clone, replicate, storm)', /\bcopy\b|\bcopies\b|\bpopulate\b|\bstorm\b|\breplicate\b|becomes? a copy/i],
  ['Face-down and turned-up cards (manifest, cloak, morph, disguise, plot, foretell, exile face down)', /face[- ]down|face[- ]up|\bmanifest|\bcloak|\bmorph\b|\bdisguise\b|\bmegamorph\b|\bplot\b|\bforetell|turn(ed)? .*face/i],
  ['Play or cast cards from exile (impulse draw, cast from exile, suspend, adventure, rebound, cascade-like free casts)', /(play|cast)[^.]*\b(from exile|exiled|from among)|\bsuspend\b|\bcascade\b|\bdiscover\b|\bcast .* without paying|\bexile .*\byou may (play|cast)|\brebound\b|\bmadness\b|\bgift\b/i],
  ['Play or cast from the graveyard / library / other zone (flashback, escape, disturb, harmonize, unearth, "from your graveyard")', /\b(flashback|escape|disturb|harmonize|jump-start|retrace|aftermath|embalm|eternalize|unearth|encore)\b|from (a|your|an opponent's|any) graveyard|from (the top of )?your library|return [^.]*from [^.]*graveyard/i],
  ['Return to hand / phase out / flicker / blink (bounce, phase, exile and return)', /to (its|their|your|(?:their )?owners?'?) ?(owner'?s? )?hands?|to their owners' hands|owner'?s? hand|\bphase[sd]? out|\bphasing\b|exile [^.]*then return|return it to the battlefield|\bblink\b/i],
  ['Prevent or redirect damage and replace events ("prevent", "instead", "would")', /\bprevent|\bredirect|\binstead\b|\bwould (be|die|draw|gain|lose|deal|put|enter|create|be dealt)/i],
  ['Counters, proliferate, +1/+1 counter placement and removal, energy, experience, poison, other counter kinds', /\bcounters?\b(?! target spell)|\bproliferate\b|\benergy\b|\bexperience\b|\bpoison\b|\bsupport\b|\bbolster\b|\badapt\b|\bamass\b|\bmonstrosity\b|\bincubate\b|\bconnive\b/i],
  ['Stack interaction (counter target spell, change targets, spell-copy-or-counter, "whenever a player casts")', /counter target|change the target|\bspell\b[^.]*\btarget|whenever (a player|an opponent|you) casts?|when(ever)? you cast/i],
  ['Control change and theft (gain control, exchange control, steal, "controls" effects, monarch, initiative, the Ring)', /gain control|exchange control|control of|\bmonarch\b|\binitiative\b|\bthe ring\b|\bring-bearer\b|\bgoad\b|\bdungeon\b|\bventure\b/i],
  ['Library, search, reveal and randomness (tutor, scry, surveil, look at the top, mill, shuffle, explore, vote, dice, coins)', /search (your|target|its|their) library|\bscry\b|\bsurveil\b|top (of|\w+ cards? of)|\bmill\b|\bshuffle|\bexplore\b|\bseek\b|\blook at\b|\breveal\b|\bclash\b|\bvote\b|\bsecretly\b|\broll\b|\bflip\b|\bd\d+\b|\battraction|\bat random\b|\brandom/i],
  ['Extra turns, extra combats, phases, untap and turn-structure effects', /extra turn|additional combat|extra combat|end the turn|\buntap all|untap (target|up to|each)|\bat the beginning of (each|the next|your) /i],
  ['Token creation and token rules (create, amass, treasure, clue, food, copy tokens)', /\bcreate\b|\btoken\b/i],
  ['Removal, sacrifice and destroy effects (destroy, exile target, sacrifice, fight, damage to any target, "deals N damage")', /\bdestroy|exile (target|all|each|up to|another|any)|\bsacrifice|\bfight\b|\bdeals? [^.]*damage|\bdamage to\b/i],
  ['Draw, discard, life and loss effects (draw, discard, lose life, gain life, drain, wheel)', /\bdraw|\bdiscard|lose[s]? [^.]*life|gain[s]? [^.]*life|\blife\b|\bwin the game|\blose the game/i],
  ['Mana, costs and cost modification (add mana, costs less, additional cost, convoke, affinity, X costs, alternative costs)', /\badd\b|costs? \{|\bless to cast|\bmore to cast|additional cost|\bconvoke\b|\bdelve\b|\bkicker|\bX\b|\bmana\b|\bpay\b|\bspend\b/i],
  ['Combat rules (attacks, blocks, menace, first strike, "can\'t block", goad, combat damage)', /\battack|\bblock|\bcombat\b|\bmenace\b|\bfirst strike|\btrample\b|\bdeathtouch\b|\bflying\b|\bhaste\b/i],
  ['Static abilities, auras, equipment, sagas, classes (anthems, "creatures you control have", type changes, "can\'t", protection, attach, chapters)', /\battach|\bequip\b|\benchant\b|\bcrew\b|\bsaga\b|\bchapter\b|\blevel up\b|\bclass\b|\broom\b|\bunlock\b|\breconfigure|\bprototype\b|\bbestow\b|\bhave\b|\bhas\b|\bgets?\b [+-]|\bcan'?t\b|\bprotection\b|\bhexproof\b|\bward\b|\bindestructible\b|\bbecomes?\b|\bis a\b|\bare\b/i],
];
const BLIND = /counters?\b|\bgets? [+-]|\bgains?\b|\battach|\{e\}|\buntap|\btap\b|\bbecomes?\b|\bmodular\b|\bhexproof|\bprotection|\bphase|then return|\bamass|\badapt|\bsupport|\bproliferate|\bpopulate|\bcopy\b/i;          // what the probe's snapshot (zone sizes and life) cannot show
const isBlind = r => r.verdict === 'NOOP' && BLIND.test(r.line);
const area = line => { for (const [n, re] of FAMILIES) if (re.test(line)) return n; return 'Other (no keyword family matched)'; };
const typeOf = t => { const m = String(t || '').split(' — ')[0]; for (const w of ['Planeswalker', 'Battle', 'Land', 'Creature', 'Artifact', 'Enchantment', 'Instant', 'Sorcery']) if (m.includes(w)) return w; return 'Other'; };
const shape = line => String(line).toLowerCase().replace(/\([^)]*\)/g, '').replace(/\{[^}]+\}/g, '{m}').replace(/\d+/g, 'N').replace(/[^a-z{}~+\-/' ]+/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 7).join(' ');
const esc = s => '"' + String(s == null ? '' : s).replace(/"/g, '""').replace(/\s+/g, ' ') + '"';
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
const worst = vs => WORST.find(w => vs.includes(w)) || 'EXECUTED';

function report(a) {
  const files = a.slice(a.indexOf('--report') + 1).filter((x, i, arr) => !x.startsWith('--') && !['--md', '--csv'].includes(arr[i - 1]));
  const cards = [].concat(...files.map(f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(JSON.parse))).sort((x, y) => x.i - y.i);
  const lineV = {}, cardV = {}, byType = {}, byCov = {}, shapes = {}, fam = {}, rows = [], crashes = [];
  const legal = []; let legalMeasured = 0;          // R23-05: legality gaps (LEGAL-EARLY / LEGAL-NEVER), kept apart from the problem lines so every older count is unchanged
  let strict = 0, lines = 0, full = 0, noLines = 0, allMeasured = 0, zeroLineExec = 0;
  const inc = (o, k, n) => { o[k] = (o[k] || 0) + (n == null ? 1 : n); };
  for (const c of cards) {
    const verdicts = [];
    for (const k in c.counts || {}) { inc(lineV, k, c.counts[k]); lines += c.counts[k]; if (c.counts[k]) verdicts.push(k); }
    for (const r of c.rows) if (r.verdict === 'ERROR' || r.verdict === 'HANG' || r.verdict === 'PLAY-PERMISSION') { verdicts.push(r.verdict); if (r.verdict !== 'PLAY-PERMISSION' || false) inc(lineV, r.verdict === 'PLAY-PERMISSION' ? 'PLAY-PERMISSION (card-level)' : r.verdict + ' (card-level)'); }
    const extraProbeLimit = c.rows.some(r => r.verdict === 'PROBE-LIMIT' && r.line === '(the cast)');
    if (extraProbeLimit) verdicts.push('PROBE-LIMIT');
    const w = c.rows.some(r => r.verdict === 'PROBE-LIMIT' && r.line !== '(the cast)') ? worst(verdicts.map(v => v === 'UNUSED' ? 'PROBE-LIMIT' : v)) : worst(verdicts.map(v => v === 'UNUSED' ? 'PROBE-LIMIT' : v));
    const cw = c.lines === 0 && !c.rows.length ? 'NO-LINES' : w;
    inc(cardV, cw);
    if (cw === 'NO-LINES') noLines++;
    if (['EXECUTED', 'EXECUTED(autopilot)', 'EXECUTED(scene)', 'STATIC', 'MANA'].includes(cw) && (c.counts.EXECUTED || 0) + (c.counts['EXECUTED(autopilot)'] || 0) + (c.counts['EXECUTED(scene)'] || 0) > 0 && !(c.counts.WAIT || c.counts.COND)) allMeasured++;
    if ((c.counts.EXECUTED || 0) > 0 && c.rows.every(r => !PROBLEM.includes(r.verdict) && !UNMEAS.includes(r.verdict))) zeroLineExec++;
    if (c.lines > 0 && (c.counts.EXECUTED || 0) === c.lines) strict++;
    const t = typeOf(c.type); byType[t] = byType[t] || {}; inc(byType[t], cw); inc(byType[t], 'total');
    const cs = c.cov && c.cov.status || 'none'; byCov[cs] = byCov[cs] || {}; inc(byCov[cs], cw); inc(byCov[cs], 'total');
    if (c.legal) legalMeasured++;          // R23-05
    for (const r of c.rows) {
      if (/^LEGAL-/.test(r.verdict)) { legal.push({ set: c.set, card: c.card, type: typeOf(c.type), line: r.line, verdict: r.verdict, why: r.why, kind: r.kind || String(r.why).split(' :: ')[0] }); continue; }
      if (r.verdict === 'ERROR' || r.verdict === 'HANG') crashes.push({ c, r });
      if (PROBLEM.includes(r.verdict) || UNMEAS.includes(r.verdict)) rows.push({ set: c.set, card: c.card, type: t, line: r.line, verdict: r.verdict, why: r.why, status: r.status, fam: area(r.line) });
      if (PROBLEM.includes(r.verdict) && r.verdict !== 'PROBE-LIMIT' || r.verdict === 'PROBE-LIMIT') { inc(shapes, r.verdict + ' :: ' + shape(r.line)); shapes[r.verdict + ' :: ' + shape(r.line) + '#ex'] = shapes[r.verdict + ' :: ' + shape(r.line) + '#ex'] || []; const ex = shapes[r.verdict + ' :: ' + shape(r.line) + '#ex']; if (ex.length < 3 && !ex.includes(c.card + ': ' + r.line.slice(0, 90))) ex.push(c.card + ': ' + r.line.slice(0, 90)); }
    }
  }
  // families: the engine gap lines (SILENT, NOOP that the snapshot could show, IGNORED, PARTIAL, ERROR) and the probe-side lines (NOOP the snapshot is blind to, PROBE-LIMIT) are counted apart.
  const GAP = ['HANG', 'ERROR', 'SILENT', 'PLAY-PERMISSION', 'NOOP', 'IGNORED', 'UNREAD', 'PARTIAL'];
  const cardFam = new Map();
  for (const r of rows) { if (!GAP.includes(r.verdict) || isBlind(r)) continue; if (!cardFam.has(r.card)) cardFam.set(r.card, new Set()); cardFam.get(r.card).add(r.fam); }
  const F = {};
  for (const r of rows) {
    if (!PROBLEM.includes(r.verdict)) continue;
    const f = F[r.fam] = F[r.fam] || { gap: 0, probe: 0, gcards: new Set(), cards: new Set(), v: {}, ex: [] };
    const blind = isBlind(r) || r.verdict === 'PROBE-LIMIT'; f.cards.add(r.card); inc(f.v, isBlind(r) ? 'NOOP(blind)' : r.verdict);
    if (blind) f.probe++; else { f.gap++; f.gcards.add(r.card); if (f.ex.length < 3 && !f.ex.some(x => x.startsWith(r.card + ':'))) f.ex.push(r.card + ' [' + r.verdict + ']: ' + r.line.slice(0, 80)); }
  }
  const fl = Object.entries(F).map(([n, f]) => ({ n, gap: f.gap, probe: f.probe, gcards: f.gcards.size, cards: f.cards.size, cleared: [...f.gcards].filter(c => cardFam.get(c).size === 1).length, v: f.v, ex: f.ex })).sort((x, y) => y.cleared - x.cleared || y.gcards - x.gcards);
  const probCards = new Set(rows.filter(r => PROBLEM.includes(r.verdict)).map(r => r.card)).size, gapCards = cardFam.size;
  const md = [];
  const T = (h, rowsT) => { md.push('| ' + h.join(' | ') + ' |', '| ' + h.map(() => '---').join(' | ') + ' |'); rowsT.forEach(r => md.push('| ' + r.join(' | ') + ' |')); md.push(''); };
  md.push('# Probe of every card (PROBE-ALL)', '', `Generated by \`node tools/engine/oracle-probe.js --all-cards\` (see "Re-run" at the end). ${cards.length.toLocaleString()} database cards, ${lines.toLocaleString()} Oracle lines the engine reads from them.`, '', '**Read this first.** A probe verdict says a line **ran** (the engine logged that it applied it and something changed), not that it ran **correctly**. EXECUTED is the weakest kind of pass. See "What the probe cannot see".', '');
  md.push('## Headline', '');
  const nz = cards.length - noLines;
  const sumV = (o, ks) => ks.reduce((s, k) => s + (o[k] || 0), 0);
  md.push(`- **${cards.length.toLocaleString()} cards probed**; ${(cardV.HANG || 0)} hung the engine, ${(cardV.ERROR || 0)} crashed it (ERROR with a stack).`);
  md.push(`- Cards **fully EXECUTED on every line** (strict: every Oracle line has an applied, visible event): **${strict}** (${pct(strict, cards.length)}).`);
  md.push(`- Cards whose every line is a measured pass or a rule that is not an event (EXECUTED, STATIC, MANA) and nothing waits or is limited: **${(cardV.EXECUTED || 0) + (cardV['EXECUTED(autopilot)'] || 0) + (cardV.STATIC || 0) + (cardV.MANA || 0)}** (${pct((cardV.EXECUTED || 0) + (cardV['EXECUTED(autopilot)'] || 0) + (cardV.STATIC || 0) + (cardV.MANA || 0), cards.length)}); of these, cards with at least one real EXECUTED line and no unmeasured line: **${allMeasured}**.`);
  md.push(`- Cards with at least one **problem line** (SILENT, NOOP, IGNORED, PARTIAL, ERROR, HANG, PLAY-PERMISSION, PROBE-LIMIT): **${probCards}** (${pct(probCards, cards.length)}).`);
  md.push(`- Cards with no Oracle lines the engine counts (vanilla, token-makers without text): **${noLines}**.`);
  md.push('', '### Cards by worst verdict', '', 'Worst verdict = the first of: HANG, ERROR, SILENT, PLAY-PERMISSION, NOOP, IGNORED, PARTIAL, PROBE-LIMIT, WAIT, COND, STATIC, MANA, EXECUTED.', '');
  T(['worst verdict', 'cards', 'share'], [...WORST, 'NO-LINES'].filter(k => cardV[k]).map(k => [k, cardV[k], pct(cardV[k], cards.length)]));
  md.push('### Lines by verdict', '');
  T(['verdict', 'lines', 'share', 'meaning'], [['EXECUTED', 'an applied oracle event names the line and something changed'], ['EXECUTED(autopilot)', 'not produced by this run (only --deck --autopilot)'], ['NOOP', 'applied, but nothing visible changed on the probe board'], ['SILENT', 'a spell effect / enters line / ability the probe ran, and nothing was logged: the bug to chase'], ['IGNORED', 'the engine itself says it does not read the line'], ['PARTIAL', 'the engine says it only approximates the line'], ['UNUSED', 'ability could not be used on the probe board: counted as PROBE-LIMIT below'], ['WAIT', 'trigger that waits for an event the probe did not make: NOT judged'], ['COND', 'trigger whose "if" was false on the probe board: NOT judged'], ['STATIC', 'keyword, cost rule, anthem: not an event'], ['MANA', 'mana ability: no stack, no event']].filter(([k]) => lineV[k]).map(([k, m]) => [k, lineV[k], pct(lineV[k], lines), m]));
  const pl = rows.filter(r => r.verdict === 'PROBE-LIMIT').length;
  md.push(`PROBE-LIMIT (rows, from UNUSED lines and casts that did not resolve): **${pl}**. They are listed with their reason in the CSV and are **not** counted as fine.`, '');
  md.push('### Crashes and hangs (the worst)', '');
  if (!crashes.length) md.push(`**None found in this run.** No card threw out of \`castCard\`, \`useAbility\` or \`useLoyalty\` on the probe board, and no card needed the ${60}s watchdog. This does not mean no card can crash the engine: the probe plays one cast and one use of each ability on one fixed board, and it catches exceptions, so a crash that needs a different board, a trigger, a combat or a second card is not seen.`, '');
  else { T(['card', 'set', 'what', 'where'], crashes.slice(0, 200).map(({ c, r }) => [c.card, c.set, r.line.replace(/\|/g, '/'), String(r.why).replace(/\|/g, '/')])); }
  md.push('## The 25 most common problem line shapes', '', 'A shape is the first seven words of the line, with numbers and mana symbols folded. SILENT, NOOP, IGNORED, PARTIAL, ERROR and PROBE-LIMIT only.', '');
  const sh = Object.entries(shapes).filter(([k]) => !k.endsWith('#ex')).sort((x, y) => y[1] - x[1]).slice(0, 25);
  T(['#', 'verdict :: shape', 'lines', 'examples'], sh.map(([k, n], i) => [i + 1, '`' + k.replace(/\|/g, '/') + '`', n, shapes[k + '#ex'].map(x => x.replace(/\|/g, '/')).join('<br>')]));
  md.push('## By card type', '');
  const order = ['HANG', 'ERROR', 'SILENT', 'NOOP', 'IGNORED', 'PARTIAL', 'PROBE-LIMIT', 'WAIT', 'COND', 'STATIC', 'MANA', 'EXECUTED', 'NO-LINES'];
  const cols = order.filter(k => Object.values(byType).some(o => o[k]));
  T(['type', 'cards', ...cols.map(c => c.toLowerCase())], Object.entries(byType).sort((x, y) => y[1].total - x[1].total).map(([t, o]) => [t, o.total, ...cols.map(c => o[c] || 0)]));
  md.push('## Against the engine\'s own coverage flag', '', 'The flag (`card.cov.status`: full = every line read) says a line was **read**; the probe says whether it did anything. A "full" card that is SILENT/NOOP here is a false ok.', '');
  const cols2 = order.filter(k => Object.values(byCov).some(o => o[k]));
  T(['coverage flag', 'cards', ...cols2.map(c => c.toLowerCase())], Object.entries(byCov).sort((x, y) => y[1].total - x[1].total).map(([t, o]) => [t, o.total, ...cols2.map(c => o[c] || 0)]));
  md.push('## By rule area (problem lines)', '', 'Rule area = the family below the line text matched (first keyword match). Same table as the work plan; see it for examples.', '');
  T(['rule area', 'problem lines', 'cards', ...['SILENT', 'NOOP', 'NOOP(blind)', 'IGNORED', 'PARTIAL', 'PROBE-LIMIT'].map(x => x.toLowerCase())], fl.slice().sort((x, y) => (y.gap + y.probe) - (x.gap + x.probe)).map(f => [f.n, f.gap + f.probe, f.cards, ...['SILENT', 'NOOP', 'NOOP(blind)', 'IGNORED', 'PARTIAL', 'PROBE-LIMIT'].map(k => f.v[k] || 0)]));
  md.push('## Work plan: problem lines in families', '', `${fl.length} families by the rule a line needs, ordered by **cards cleared** (cards whose every engine-gap line is in that family, so fixing the family alone makes the card clean of gaps), then by cards with a gap. ${gapCards} cards have an engine-gap line (SILENT, IGNORED, PARTIAL, ERROR, or a NOOP the probe's snapshot could have shown); ${probCards} have any problem line including probe-side ones. A family is a grouping by keyword, not a design: MAIN should read the examples before assigning a build session. WAIT and COND lines (triggers the probe never triggered) are not in the plan: they were not judged.`, '');
  T(['#', 'family (rule needed)', 'gap lines', 'cards with a gap', 'cards cleared', 'probe-side lines', 'mix', 'examples (gap lines)'], fl.map((f, i) => [i + 1, f.n, f.gap, f.gcards, f.cleared, f.probe, Object.entries(f.v).map(([k, n]) => k + ' ' + n).join(', '), f.ex.map(x => x.replace(/\|/g, '/')).join('<br>')]));
  md.push('Probe-side lines are PROBE-LIMIT (needs a better probe board, e.g. an ability whose cost or target the board cannot meet) and NOOP(blind): applied, but the change is a counter, a pump, an attachment, energy or a tap, which the probe\'s snapshot (zone sizes and life) cannot show. Many of the blind ones were already proven by the wk-* tests. Neither is an engine gap on its own: they say the probe cannot tell. The next step for them is a richer snapshot (counters, power/toughness, attachments), not engine work.', '');
  md.push('## What the probe cannot see', '',
    '- **Correctness.** EXECUTED means the engine logged an applied Oracle line and some counter moved. It does not check that the right cards moved, the right number, to the right zone, for the right player. A card can be EXECUTED and wrong.',
    '- **One fixed board.** Every card is cast once, for free, on the same board (14 Mountains; the opponent has Sol Ring, Phyrexian Arena, Serra Angel; a Grizzly Bears of ours; Llanowar Elves and Serra Angel in the graveyards). Anything needing another board (a specific creature type, a full graveyard, a stack, combat) is WAIT, COND or PROBE-LIMIT.',
    `- **WAIT is the biggest blind spot.** ${(lineV.WAIT || 0).toLocaleString()} lines (${pct(lineV.WAIT || 0, lines)}) are triggers and replacement effects waiting for an event (an attack, a death, a spell, a draw) that the probe never creates. They are not judged. They are listed in the CSV as WAIT.`,
    '- **STATIC and MANA** lines are not events: the probe does not check that keywords, anthems, cost reductions or mana abilities work, only that the engine read them.',
    '- **Free cast.** The cast is free (`castCard(…, true)`): casting costs, X, kicker, alternative and additional costs, convoke and the like are not exercised. Only one mode of a modal card, and one target choice, is taken.',
    '- **Autopilot decisions.** Choices go to the engine\'s defaults; seated-person sheets, Duel seats, Pod and Remote modes are not played. This is the Practice/linked-1v1 view only. It is not the five-mode matrix CLAUDE.md requires for a card to be called done.',
    '- **Sets, layouts.** Two-faced and split cards are probed under the front face\'s name; the other face\'s lines show as WAIT. Tokens, emblems and non-card objects are not in the 7,374.',
    '- **Crash-hunting is shallow.** Zero crashes means zero on this one board, not zero.',
    '');
  { // R23-05: the legality scene
    const lk = {}, lc = new Set(legal.map(x => x.card)); for (const x of legal) { const k = x.verdict + ' :: ' + x.kind; (lk[k] = lk[k] || { n: 0, cards: new Set(), ex: [] }); lk[k].n++; lk[k].cards.add(x.card); if (lk[k].ex.length < 3) lk[k].ex.push(x.card); }
    md.push('## Legality gaps (R23-05)', '', `The legality scene asks the engine, for each card, whether it can be cast / its abilities activated exactly when the Oracle text allows (instant vs sorcery speed, "activate only as a sorcery", "only during your turn / combat", "cast this spell only during combat"). **${legalMeasured.toLocaleString()}** cards were measured (${pct(legalMeasured, cards.length)}); **${legal.length}** gap lines on **${lc.size}** cards. LEGAL-EARLY = the engine allows it before the text does; LEGAL-NEVER = the engine refuses what the text allows. Not a problem line: it does not change the counts above.`, '');
    if (legal.length) T(['#', 'verdict :: kind', 'lines', 'cards', 'examples'], Object.entries(lk).sort((x, y) => y[1].n - x[1].n).slice(0, 20).map(([k, v], i) => [i + 1, '`' + k.replace(/\|/g, '/') + '`', v.n, v.cards.size, v.ex.join(', ')]));
    if (legal.length) { md.push('### The cards (first 20)', ''); T(['card', 'verdict', 'kind', 'line'], legal.slice(0, 20).map(x => [x.card.replace(/\|/g, '/'), x.verdict, x.kind.replace(/\|/g, '/'), x.line.slice(0, 80).replace(/\|/g, '/')])); }
  }
  md.push('## Re-run', '', 'Full run is about 10 seconds per shard on this machine (4 cores, four shards in parallel, about 15 seconds wall clock), because most cards are cheap. There is a watchdog: a card that gives no result in 60 s (`--card-timeout`) is killed, recorded as HANG, and the shard resumes after it.', '', '```', 'S=$(mktemp -d)', 'for k in 0 1 2 3; do node tools/engine/oracle-probe.js --all-cards --shard $k/4 --out $S/shard$k.jsonl & done; wait', 'node tools/engine/oracle-probe.js --all-cards --report $S/shard*.jsonl --md docs/coverage/PROBE-ALL.md --csv docs/coverage/probe-all-problems.csv', '```', '', 'Other options: `--set CODE` (one set), `--from N --to M` (an index range), `--budget SECONDS` (stop cleanly, re-run the same command to resume: cards already in `--out` are skipped), `--card-timeout SECONDS`. One card: `node tools/engine/oracle-probe.js "Card Name"`.', '');
  fs.writeFileSync(arg(a, '--md'), md.join('\n') + '\n');
  const csv = ['set,card,type,line,verdict,why,coverage_status,family'].concat(rows.map(r => [r.set, esc(r.card), r.type, esc(String(r.line).slice(0, 140)), r.verdict, esc(String(isBlind(r) ? 'NOOP(blind): ' + (r.why || 'applied; the probe snapshot cannot see counters, pumps, attachments') : r.why).slice(0, 100)), r.status, esc(r.fam.slice(0, 40))].join(',')));
  for (const x of legal) csv.push([x.set, esc(x.card), x.type, esc(String(x.line).slice(0, 140)), x.verdict, esc(x.why), '', 'Legality (' + x.kind + ')'].join(','));          // R23-05
  fs.writeFileSync(arg(a, '--csv'), csv.join('\n') + '\n');
  console.log(`${cards.length} cards, ${lines} lines, ${probCards} problem cards, ${rows.length} csv rows, ${fl.length} families; md ${fs.statSync(arg(a, '--md')).size}B csv ${fs.statSync(arg(a, '--csv')).size}B`);
}
module.exports = { report, FAMILIES };
