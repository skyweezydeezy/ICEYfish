// timing-brief: the probe's LEGAL-EARLY / LEGAL-NEVER rows -> a ready brief for ONE engine session (docs/agents/ style). Tool only, no change to sim.js or decide.js.
// The rows come from tools/engine/legality-scene.js (R23-05, docs/agents/R23-05.md): "does the engine let this card be cast / activated exactly when the Oracle text allows?"
// They are engine-timing items (a legality rule), not card gaps: tools/engine/precon-queue.js and brief-gaps.js count them apart, and this tool turns them into the work order.
//
// Source of the rows (first that applies):
//   --jsonl=FILE[,FILE]   probe JSONL (oracle-probe.js --all-cards --out FILE: one line per card with rows[]); the 4 shards of a full run, or a saved run
//   CARD NAME ...         card names on the command line: probed now with tools/engine/card-verdicts.js (a few seconds)
//   (nothing)             the whole card database: runs oracle-probe.js --all-cards in 4 shards at once (--shards=N, about 2 minutes on 4 cores) into a scratch folder
// CLI: node tools/engine/timing-brief.js [--jsonl=...] [--out=docs/agents/TIMING-BRIEF.md] [--json=FILE] [--date=YYYY-MM-DD] [--shards=4] ["Card" ...]
// API: collect(rows) -> { groups, total }; render(c, meta) -> markdown; fixPoint table GROUPS (first match on the row's kind wins; a kind nobody mapped lands in "T9 new kind")
//
// Grouping = the R23-05 classes. A card with several rows of one class is listed once with the states it fails in. Cards are sorted by name, so two runs on the same engine give the same file.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');

const MODES = {
  ability: 'Practice: the ability is refused (the why text names the state) in a response window, in combat and on the opponent\'s turn, and still works in your own main phase; Goldfish: Simulate / Odds runs the card without a crash or a changed line; Duel auto: the autopilot in both seats never activates it in the wrong state (and the opponent\'s copy obeys the same gate); Duel seated: the seated person\'s menu lists it only when legal, no sheet offers it in a window; Pod: the same on each of the 3 opponents\' turns; Remote: the device of seat 0 and seat 1 each gets the menu without the illegal entry (assert the \'<seat>:<kind>\' entries in the per-device log). Plus node tools/every-default-sweep.js shows no divergence.',
  spell: 'Practice: the card is not offered in the instant window and is cast normally in the main phase; Goldfish: Simulate / Odds unchanged for the front face; Duel auto: the autopilot casts the front face at sorcery speed only, and the back-face instant still at instant speed; Duel seated: the instant-window sheet lists only cards castable now; Pod: a window on each opponent\'s turn; Remote: seat 0 and seat 1 each get the right window list. Plus node tools/every-default-sweep.js shows no divergence.',
  restrict: 'Practice: casting is refused in the wrong phase (castBlockWhy text) and allowed at the right moment, Cancel backs out; Goldfish: n/a for an opponent\'s-turn card (it needs an opponent: Mirror matches only), a combat-only card runs without a crash; Duel auto: the autopilot casts it only at the legal moment; Duel seated: the cast sheet is not offered in the main phase and is offered in combat / the opponent\'s turn; Pod: each opponent\'s combat and turn; Remote: seat 0 and seat 1. Plus node tools/every-default-sweep.js shows no divergence.',
  loyalty: 'Practice, Duel auto, Duel seated, Pod, Remote: the planeswalker\'s loyalty abilities are listed only on its controller\'s own main phase with an empty stack (unless its text says otherwise); Goldfish: unchanged.'
};
// first match wins; fix = the engine function (R23-05.md "Engine bugs found"), where = the file region
const GROUPS = [
  { id: 'T1', title: 'Sorcery-speed activations without a sorceryWhy gate', test: k => /activate only as a sorcery/.test(k),
    fix: 'Route "Activate only as a sorcery" abilities through `sorceryWhy` like Equip / Station (R18-06): refused with a spell on the stack, in combat and on the opponent\'s turn. Two sub-classes: the Class / Talent level-ups ("{cost}: Level N", refused off turn but not in a response window) and the hand-coded transform / sacrifice abilities (Rona, Greta, Kefka, Heliod, Etali, Norman Osborn: no gate at all).',
    where: 'goldfish/static/sim.js: abilityMenu (the entries for Level N and the hand-coded abilities) and the useAbility path that checks the same gate; sorceryWhy is the shared helper. A new gate is one helper call, not a new switch case.', modes: 'ability' },
  { id: 'T2', title: 'Cards with an instant back face (// cards) offered at instant speed', test: k => /^spell: sorcery-speed card castable at instant speed/.test(k),
    fix: '`atInstantSpeed` / `instantSpeedFor` tests the whole type_line, so a creature or sorcery front face whose back half is an Instant (the "prepared" cards, Discovery // Dispersal) is offered in the instant window. Test the face being cast: front face type_line and its own keywords; the back face is cast as its own instant (castFace) only when that half is the Instant.',
    where: 'goldfish/static/sim.js: atInstantSpeed / instantSpeedFor (and the one caller that decides what the instant window lists in decide.js is read only: no change there).', modes: 'spell' },
  { id: 'T3', title: 'Combat-only and opponent\'s-turn-only casts', test: k => /^cast restriction: .* cast in the main phase/.test(k),
    fix: '"Cast this spell only during combat / the declare blockers step / on an opponent\'s turn" is not enforced: castBlocked has no check, so a seated person can cast it in their own main phase. Add the check to `castBlockWhy` (the one place every mode reads), with the phase flags the engine already keeps (g._inCombat, g.activeTurn, g.inWindow). Savage Beating is already marked partial for this.',
    where: 'goldfish/static/sim.js: castBlockWhy / castBlocked; the restriction is read from the Oracle line in the parse of the card, one flag per card.', modes: 'restrict' },
  { id: 'T4', title: '"Activate only during your turn" not enforced off turn', test: k => /only during your turn/.test(k),
    fix: 'Add the turn gate to the ability: `only:[{k:\'turn\'}]` on its parse entry, so abilityMenu refuses it when it is not the controller\'s turn.',
    where: 'goldfish/static/sim.js: the card\'s own ability parse line (a push inside its own block) and abilityMenu\'s existing only[] reader.', modes: 'ability' },
  { id: 'T5', title: '"Only during combat / a step" abilities usable in the main phase', test: k => /only during (combat|a step)/.test(k),
    fix: 'Give the ability a combat / step gate in abilityMenu (an `only` entry the menu already understands for turn gates), so the main phase refuses it.',
    where: 'goldfish/static/sim.js: abilityMenu and the card\'s own ability parse line.', modes: 'ability' },
  { id: 'T6', title: 'Instant and flash spells refused at instant speed (LEGAL-NEVER)', test: k => /^spell: instant \/ flash card refused/.test(k),
    fix: '`instantSpeedFor` says no for an Instant or a card with Flash: read the type_line of the face being cast and the Flash keyword (front face), the reverse of T2.',
    where: 'goldfish/static/sim.js: instantSpeedFor.', modes: 'spell' },
  { id: 'T7', title: 'Unrestricted abilities refused in a window, in combat or off turn (LEGAL-NEVER)', test: k => /^ability: unrestricted ability refused/.test(k),
    fix: 'An ability with no timing clause is instant speed: abilityMenu refuses it in the state named in the row\'s why text; find which `only` / sorcery gate was applied by mistake (often a hand-coded ability sharing its cost text with a sorcery-speed one) and drop it.',
    where: 'goldfish/static/sim.js: abilityMenu and the card\'s own ability parse line.', modes: 'ability' },
  { id: 'T8', title: 'Loyalty abilities and spells refused at their legal moment', test: k => /^loyalty: |refused at its legal moment|refused in a window on our own turn/.test(k),
    fix: 'Loyalty abilities are sorcery speed on the controller\'s own turn (loyaltyState\'s turn gate; callers gate the stack); a cast restriction or "only during your turn" gate that refuses at the moment the Oracle text allows (castBlockWhy / abilityMenu) is the reverse of T3 / T4.',
    where: 'goldfish/static/sim.js: loyaltyState, castBlockWhy, abilityMenu (read the row\'s why text for which).', modes: 'loyalty' },
  { id: 'T9', title: 'New kind (no fix point mapped yet)', test: () => true,
    fix: 'Read the row\'s why text and tools/engine/legality-scene.js for what it measures, then name the engine function here (and add the kind to GROUPS in tools/engine/timing-brief.js).',
    where: 'goldfish/static/sim.js: to be named by the session that takes it.', modes: 'ability' }
];

// rows: [{ card, verdict, line, why, kind }]; kind is taken from why ("<kind> :: <reason>") when the row has none
function normRow(r) {
  let kind = r.kind, why = String(r.why || '');
  const i = why.indexOf(' :: '); if (!kind && i >= 0) kind = why.slice(0, i); if (i >= 0) why = why.slice(i + 4);
  return { card: r.card || r.name, verdict: r.verdict, line: String(r.line || '').replace(/\s+/g, ' '), kind: kind || '(unknown kind)', why };
}
const state = k => /with a spell on the stack/.test(k) ? 'response window' : /in combat/.test(k) ? 'combat' : /opponent's turn/.test(k) ? "opponent's turn" : /main phase/.test(k) ? 'main phase' : /instant speed/.test(k) ? 'instant window' : /window on our own turn/.test(k) ? 'window, own turn' : 'wrong state';
function collect(rawRows) {
  const rows = rawRows.map(normRow).filter(r => /^LEGAL-(EARLY|NEVER)$/.test(r.verdict) && r.card), seen = new Set(), groups = GROUPS.map(g => ({ ...g, cards: new Map() }));
  let total = 0;
  for (const r of rows) {
    const key = r.card + '|' + r.kind + '|' + r.line; if (seen.has(key)) continue; seen.add(key); total++;
    const g = groups.find(g => g.test(r.kind)), e = g.cards.get(r.card) || { card: r.card, verdict: r.verdict, lines: [], states: [], why: [] };
    if (!e.lines.includes(r.line)) e.lines.push(r.line); const s = state(r.kind); if (!e.states.includes(s)) e.states.push(s); if (r.why && !e.why.includes(r.why)) e.why.push(r.why);
    if (r.verdict === 'LEGAL-NEVER') e.verdict = 'LEGAL-NEVER'; g.cards.set(r.card, e);
  }
  for (const g of groups) { g.list = [...g.cards.values()].sort((a, b) => a.card.localeCompare(b.card)); for (const e of g.list) { e.states.sort(); e.lines.sort(); e.why.sort(); } }
  return { groups, total, cards: new Set(rows.map(r => r.card)).size };
}
const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
function render(c, meta) {
  const live = c.groups.filter(g => g.list.length);
  const L = ['# TIMING-BRIEF: engine timing (LEGAL-EARLY / LEGAL-NEVER), one engine session', '',
    `Generated by node tools/engine/timing-brief.js on ${meta.date}${meta.version != null ? ', engine v' + meta.version : ''}; rows from ${meta.source}. ${c.total} timing row${c.total === 1 ? '' : 's'} on ${c.cards} card${c.cards === 1 ? '' : 's'} in ${live.length} class${live.length === 1 ? '' : 'es'}.`,
    'Commander\'s intent: ICEYfish plays every card interaction by the official rules and grows into a peer of Moxfield, Archidekt and EDHREC. These are not card gaps: the card text is read, the engine lets it be cast or activated at the wrong moment (LEGAL-EARLY) or refuses the right one (LEGAL-NEVER). A seated person can do the illegal play; the autopilot cannot.',
    'Mission: one Sonnet engine session (medium) fixes the classes below in one branch from live, with a test file that proves every card in every mode (tools/new-card-test.js starts it), so the next probe shows 0 timing rows for them. Background: docs/agents/R23-05.md (what the scene measures and its known limits). Engine sessions own goldfish/static/sim.js; MAIN assigns the task id.',
    'Not run in parallel: T1, T4, T5 and T7 all change `abilityMenu`; T2 and T6 both change `instantSpeedFor` / `atInstantSpeed`; T3 and T8 both change `castBlockWhy`. One session per function, or one session for the lot.', ''];
  if (!live.length) L.push('No timing rows: every probed card is cast and activated exactly when its Oracle text allows. Nothing to brief.', '');
  for (const g of live) {
    L.push(`## ${g.id}: ${g.title} (${g.list.length} card${g.list.length === 1 ? '' : 's'})`, '', `**Fix point.** ${g.fix}`, '', `**Engine function / region.** ${g.where}`, '', `**Every-mode check each card needs.** ${MODES[g.modes]}`, '',
      '| Card | Verdict | Fails in | Oracle line |', '|---|---|---|---|');
    for (const e of g.list) L.push(`| ${cell(e.card)} | ${e.verdict} | ${cell(e.states.join(', '))} | ${cell(e.lines.join(' / ').slice(0, 140))} |`);
    L.push('');
  }
  L.push('## Not measured (never counted as fine)', 'From R23-05: "only if <condition>" and "only once each turn" clauses, Aftermath\'s "only from your graveyard", "only before attackers / before combat damage", "as though it had flash" clauses, an ability the engine does not read, one the baseline cannot use, and the Remote sheets themselves (the scene reads the engine\'s gates, not decide.js). Each card test must add those checks by hand.', '',
    '## Regenerate', 'node tools/engine/timing-brief.js (whole database, 4 shards, about 2 minutes) or node tools/engine/timing-brief.js --jsonl=shard0.jsonl,shard1.jsonl,... (saved probe output). Re-run after the fix: the class must be empty.');
  return L.join('\n') + '\n';
}

function readJsonl(f) { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).flatMap(x => { try { const o = JSON.parse(x); return o.rows ? o.rows.map(r => ({ card: o.card, ...r })) : []; } catch (e) { return []; } }); }
function fromNames(names) {
  const res = require('./card-verdicts.js').verdictsFor(names);
  return res.cards.flatMap(c => c.lines.filter(l => /^LEGAL-/.test(l.verdict)).map(l => ({ card: c.name || c.requested, ...l })));
}
function runShards(n) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timing-brief-')), files = [];
  const procs = [...Array(n).keys()].map(i => new Promise(res => {
    const out = path.join(dir, 'shard' + i + '.jsonl'); files.push(out);
    const p = cp.spawn(process.execPath, ['--max-old-space-size=2048', path.join(__dirname, 'oracle-probe.js'), '--all-cards', '--shard', i + '/' + n, '--out', out, '--no-scenes', '--no-watch'], { stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('close', code => res(code));
  }));
  return Promise.all(procs).then(codes => { if (codes.some(c => c !== 0)) console.error('warning: a probe shard exited non-zero (' + codes.join(',') + '); its rows may be partial'); return files.flatMap(readJsonl); });
}

module.exports = { collect, render, normRow, GROUPS, readJsonl };

if (require.main === module) {
  (async () => {
    const opt = {}, names = [];
    for (const x of process.argv.slice(2)) { const m = /^--([a-z]+)=(.*)$/.exec(x); if (m) opt[m[1]] = m[2]; else if (x.startsWith('--')) { console.error('unknown option ' + x); process.exit(2); } else names.push(x); }
    for (const k of Object.keys(opt)) if (!['jsonl', 'out', 'json', 'date', 'shards'].includes(k)) { console.error('unknown option --' + k); process.exit(2); }
    let rows, source;
    if (opt.jsonl) { rows = opt.jsonl.split(',').flatMap(f => { try { return readJsonl(f); } catch (e) { console.error('cannot read ' + f); process.exit(2); } }); source = 'the probe JSONL ' + opt.jsonl.split(',').map(f => path.basename(f)).join(', '); }
    else if (names.length) { rows = fromNames(names); source = 'the legality scene on ' + names.length + ' named card' + (names.length === 1 ? '' : 's'); }
    else { const n = +(opt.shards || 4); rows = await runShards(n); source = 'the legality scene on the whole card database (oracle-probe.js --all-cards, ' + n + ' shards)'; }
    let version = null; try { version = +/ISF_VERSION\s*=\s*(\d+)/.exec(fs.readFileSync(path.join(ROOT, 'goldfish/static/version.js'), 'utf8'))[1]; } catch (e) { /* none */ }
    const c = collect(rows), md = render(c, { date: opt.date || new Date().toISOString().slice(0, 10), version, source });
    if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ total: c.total, cards: c.cards, groups: c.groups.map(g => ({ id: g.id, title: g.title, cards: g.list })) }, null, 1) + '\n');
    if (opt.out) { fs.writeFileSync(opt.out, md); console.error(`wrote ${opt.out}: ${c.total} rows, ${c.cards} cards, ${c.groups.filter(g => g.list.length).map(g => g.id + '=' + g.list.length).join(' ')}`); } else process.stdout.write(md);
  })();
}
