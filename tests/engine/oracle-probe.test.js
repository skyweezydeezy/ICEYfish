// The Oracle log and the Oracle probe (tools/engine/oracle-probe.js).
//  1. The log: with it on, a cast prints 'Oracle: <line> → <result>' events (applied lines and 'NOT APPLIED (<why>)' lines), JSON-safe; with it off, no event and no change.
//  2. The probe plays EVERY card of the built-in decks (goldfish/static/decks/*.txt, about 1,500 cards, ~30 seconds): it casts it, activates every ability, and runs the
//     autopilot. A line the coverage reads ok/neutral that is a spell effect, a when-you-cast / enters line or an activated ability the probe ran, and that no applied
//     oracle event names, is SILENT: that card only "works" by its power and toughness. A SILENT line (or an error, or exiled cards with no play permission) that is not in
//     docs/teach/oracle-probe-queue.txt fails the test; fix a line, then delete it from the queue (a queue line that no longer fails is listed below, not an error).
const fs = require('fs'), path = require('path');
const P = require('../../tools/engine/oracle-probe.js'), G = P.G;
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const L = require('../../tools/engine/lib.js');
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));

// ---- 1. the log's events
{
  const card = L.db().byName.get('Lightning Bolt');
  const run = on => {
    G.setOracleLog(on);
    const deck = G.buildDeck(base.cards.slice(0, 40).concat([Object.assign({}, card, { qty: 1 })]), base.tokens), mine = deck.unique.find(c => c.name === 'Lightning Bolt');
    const { g, b } = P.setup(deck, 3), inst = { iid: g.nextIid++, card: mine }; g.hand.push(inst);
    const ev = G.castCard(g, inst, true) || [];
    return { ev, life: b.life, grave: g.graveyard.length };
  };
  const on = run(true), off = run(false);
  const ol = on.ev.filter(e => e.type === 'oracle');
  check('log on: Lightning Bolt prints an applied Oracle line', ol.length === 1 && ol[0].applied === true && /deals 3 damage/.test(ol[0].line) && /life -3/.test(ol[0].result), JSON.stringify(ol[0]));
  check('...as "Oracle: <line> → <result>"', /^Oracle: .+ → .+$/.test(G.oracleText(ol[0])), G.oracleText(ol[0]));
  check('...the event is JSON-safe (strings, numbers, booleans only)', JSON.stringify(ol[0]) && Object.values(ol[0]).every(v => ['string', 'number', 'boolean'].includes(typeof v)));
  check('log off: no oracle event at all', off.ev.filter(e => e.type === 'oracle').length === 0);
  check('...and the game is the same on or off (the opponent lost 3 either way, same cards in the graveyard)', on.life === off.life && on.grave === off.grave, `${on.life}/${off.life} ${on.grave}/${off.grave}`);
  // a line the engine only approximates is said once per game as NOT APPLIED
  G.setOracleLog(true);
  const p = L.db().all.find(c => !(c.type_line || '').includes('Land') && (() => { try { const d = G.buildDeck([Object.assign({}, c, { qty: 1 })], []); const u = d.unique.find(x => x.name === c.name); return u && u.a.coverage.some(r => r.status === 'partial'); } catch (e) { return false; } })());
  if (p) {
    const deck = G.buildDeck(base.cards.slice(0, 40).concat([Object.assign({}, p, { qty: 1 })]), base.tokens), mine = deck.unique.find(c => c.name === p.name);
    const { g } = P.setup(deck, 3), ev = []; for (let k = 0; k < 2; k++) { const inst = { iid: g.nextIid++, card: mine }; g.hand.push(inst); try { ev.push(...(G.castCard(g, inst, true) || [])); } catch (e) { /* a cast that cannot resolve is fine here */ } }
    const not = ev.filter(e => e.type === 'oracle' && !e.applied);
    check('a card with an approximated line: "NOT APPLIED (<why>)" is printed, once per game', not.length >= 1 && /^Oracle: .+ → NOT APPLIED \(.+\)$/.test(G.oracleText(not[0])) && new Set(not.map(e => e.line)).size === not.length, p.name + ': ' + (not[0] ? G.oracleText(not[0]).slice(0, 120) : ''));
  }
  G.setOracleLog(true);
}

// ---- 2. the probe over the built-in decks
const qf = path.join(__dirname, '..', '..', 'docs', 'teach', 'oracle-probe-queue.txt');
const queued = new Set(fs.readFileSync(qf, 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')));
const { rows, cards } = P.runDecks(null, 3, 14);
check('the probe ran over the built-in decks', cards.length > 1000, cards.length + ' cards');
const cnt = {}; rows.forEach(r => { cnt[r.verdict] = (cnt[r.verdict] || 0) + 1; });
console.log('verdicts: ' + JSON.stringify(cnt));
const failing = [...new Set(rows.filter(r => P.FAILING.includes(r.verdict)).map(r => r.verdict + ' :: ' + r.key))];
const fresh = failing.filter(k => !queued.has(k));
check('no new SILENT line, error or missing play permission (not in docs/teach/oracle-probe-queue.txt)', fresh.length === 0, fresh.slice(0, 5).join(' || '));
fresh.forEach(k => console.log('  NEW  ' + k));
const gone = [...queued].filter(k => !failing.includes(k));
if (gone.length) console.log(`${gone.length} queued line(s) no longer fail: delete them from the queue:\n  ` + gone.slice(0, 20).join('\n  '));
// the lines the probe called executed really name an applied oracle event: the Eldrazi and Blood Bank tier
{
  const eld = P.probe(L.db().byName.get('Ulamog, the Defiler')), kozi = P.probe(L.db().byName.get('Kozilek, Butcher of Truth'));
  check('Ulamog, the Defiler: the when-you-cast exile line is EXECUTED with its result printed', eld.lines.some(l => l.verdict === 'EXECUTED' && /exiles the top half/.test(l.line)) && eld.oracle.some(t => /exiles the top 20 cards/.test(t)), eld.oracle[0] || '');
  check('Kozilek, Butcher of Truth: the draw-four line is EXECUTED', kozi.lines.some(l => l.verdict === 'EXECUTED' && /draw four cards/.test(l.line)));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
