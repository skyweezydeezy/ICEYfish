// T-151: planeswalker entry and loyalty, proliferate, poison and the poison loss are events of their own ('explain'), in order, with plain texts.
// The owner's scenario (Duel, Second Draw vs Compound Interest): Vraska, Betrayal's Sting enters with a doubler, -9 sets 9 poison, Atraxa proliferates at the end step.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SD = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), idx = {};
for (const f of fs.readdirSync(SD)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SD, f), 'utf8')).cards || []) if (c.oracle_text !== undefined && !idx[c.name]) idx[c.name] = c; }
const get = (n, qty) => { if (!idx[n]) throw new Error('no card ' + n); return Object.assign({}, idx[n], { qty: qty || 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, policy: {} };
const NAMES = ["Atraxa, Praetors' Voice", "Vraska, Betrayal's Sting", 'Doubling Season', 'Llanowar Elves', 'Forest'];
const deck = G.buildDeck(NAMES.map(n => get(n, n === 'Forest' ? 30 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed); g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.graveyard = []; g.exile = []; g.library = []; return g; };
const texts = ev => ev.filter(e => e.type === 'explain').map(e => e.text);
function setup(withDoubler) {
  const g = bare(3), b = bare(4); G.linkMatch(g, b);
  const put = (n, ev) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, ev || []); p.sick = false; p.tapped = false; return p; };
  if (withDoubler) put('Doubling Season'); put("Atraxa, Praetors' Voice");
  return { g, b, put };
}

T('a planeswalker entering: printed loyalty, doubled by Doubling Season', () => {
  const { g, put } = setup(true); const ev = []; const v = put("Vraska, Betrayal's Sting", ev);
  const x = ev.filter(e => e.type === 'explain' && e.phase === 'pwEnter');
  check('one pwEnter event', x.length === 1, x.length);
  check('the text names the printed loyalty, the doubling and its source', x[0] && x[0].text === "Vraska, Betrayal's Sting enters with 6 loyalty, doubled to 12 by Doubling Season", x[0] && x[0].text);
  check('it matches what the engine did (12 loyalty)', v.loyalty === 12 && x[0].to === 12 && x[0].printed === 6, v.loyalty);
});
T('no doubler: just the printed loyalty', () => {
  const { g, put } = setup(false); const ev = []; put("Vraska, Betrayal's Sting", ev);
  const x = ev.find(e => e.type === 'explain' && e.phase === 'pwEnter');
  check('"enters with 6 loyalty" and nothing more', x && x.text === "Vraska, Betrayal's Sting enters with 6 loyalty", x && x.text);
});
T('the owner scenario: -9, then the end-step proliferate makes the tenth poison counter', () => {
  const { g, b, put } = setup(true); const v = put("Vraska, Betrayal's Sting");
  const ab = G.loyaltyState(g, v).list.find(it => /−9|-9/.test(it.label)); check('the -9 is there', !!ab);
  const ev1 = G.useLoyalty(g, v, ab.i);
  const t1 = texts(ev1 || []);
  check('-9 shows cost and new loyalty', t1[0] === "Vraska, Betrayal's Sting −9: loyalty 12 → 3", t1.join(' | '));
  check('then the poison change with its source', t1[1] === "Player 2: 0 → 9 poison (Vraska, Betrayal's Sting)" || /: 0 → 9 poison \(Vraska/.test(t1[1] || ''), t1[1]);
  check('and the plain statement', /Vraska sets .* to 9 poison; one more poison counter loses the game$/.test(t1[2] || ''), t1[2]);
  check('9 poison is on the opponent', g.poisonDealt === 9, g.poisonDealt);
  const ev2 = G.endTurn(g) || [];
  const ph = ev2.filter(e => e.type === 'explain').map(e => e.phase);
  check('end step: the proliferate group first, then the poison step, then the loss', ph.join() === 'prolif,poison,poisonLoss', ph.join());
  const t2 = texts(ev2);
  check('the group names Atraxa, her trigger, poison 9 → 10 and Vraska 3 → 5 (Doubling Season doubles the proliferate counter too, as the rules say)', /^Atraxa, Praetors' Voice proliferates at the beginning of your end step: .* poison 9 → 10; Vraska loyalty 3 → 5 \(the \+1 doubled by Doubling Season\)$/.test(t2[0]), t2[0]);
  check('the poison loss: ten counters and the last source', /loses: 10 poison counters \(the last from Atraxa's proliferate\)$/.test(t2[1] || t2[2]) || t2.some(t => /loses: 10 poison counters \(the last from Atraxa's proliferate\)$/.test(t)), t2.join(' | '));
  const iLoss = ev2.findIndex(e => e.phase === 'poisonLoss'), iOut = ev2.findIndex(e => e.type === 'kill');
  check('the loss event comes before the win', iLoss >= 0 && iOut > iLoss, iLoss + ',' + iOut);
  check('the match records the cause', g.match.cause && /^.* lost to 10 poison counters: Vraska set 9, Atraxa's proliferate added the 10th\.$/.test(g.match.cause.text), g.match.cause && g.match.cause.text);
  check('the engine result is unchanged: the attacker wins on poison', g.match.winner === g.pid && g.match.reason === 'poison', g.match.winner + ' ' + g.match.reason);
  const grouped = ev2.filter(e => e.type === 'explain' && e.grouped).length, noted = ev2.filter(e => e.type === 'note' && e.explained).length;
  check('the poison step inside the proliferate is marked grouped and its old notes explained (logs skip them)', grouped === 1 && noted === 2, grouped + ',' + noted);
  const sum = D.summary(g, ev2, null).join(' | ');
  check('the Duel/Pod log (decide.summary) carries the group, the loss, and not the duplicate poison note', /proliferates at the beginning/.test(sum) && /loses: 10 poison/.test(sum) && !/Proliferate: 1 poison counter|^Proliferate: one more/.test(sum), sum);
});
T('proliferate also lists +1/+1 counters in the same grouped line', () => {
  const { g, put } = setup(false); const elf = put('Llanowar Elves'); elf.counters = 1;
  const ev = G.endTurn(g) || []; const x = ev.find(e => e.type === 'explain' && e.phase === 'prolif');
  check('Llanowar Elves +1/+1 counters 1 → 2 in the group', x && /Llanowar Elves \+1\/\+1 counters 1 → 2/.test(x.text), x && x.text);
});
T('the old "Proliferate: one more of each counter" note is skipped in the logs when the grouped line covers it', () => {
  const { g, put } = setup(false); const elf = put('Llanowar Elves'); elf.counters = 1;
  const ev = G.endTurn(g) || []; const n = ev.find(e => e.type === 'note' && /^Proliferate: one more of each counter on /.test(e.text));
  check('the engine note is still emitted, marked explained', !!n && n.explained === true, n && JSON.stringify(n.explained));
  check('the Duel/Pod log has the grouped line and not the old note', !D.summary(g, ev, null).some(t => /^Proliferate: one more/.test(t)) && D.summary(g, ev, null).some(t => /proliferates at the beginning of your end step/.test(t)));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
