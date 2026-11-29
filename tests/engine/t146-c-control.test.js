// T-146 part C, layer 2 (CR 613.1b, 613.7a): control-changing effects are records with timestamps. The newest one decides who controls the permanent;
// when it ends, the next-newest takes over, and only with none left does it go back to where it started.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const fx = path.join(ROOT, 'tests', 'fixtures');
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };

const base = JSON.parse(fs.readFileSync(path.join(fx, 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Control Magic', 'Treachery', 'Act of Treason', 'Rishadan Dockhand', 'Lord of Atlantis'];
function pod(layers) {
  const deck = G.buildDeck(base.cards.slice(0, 20).concat(NAMES.map(find)), base.tokens);
  const p = G.newPod([deck, deck, deck], [0, 1, 2].map(() => Object.assign({}, O, { layers })), 5, ['A', 'B', 'C'], 0);
  const [A, B, C] = p.games; for (const g of p.games) { g.battlefield = []; g.hand = []; g.turn = 5; }
  const by = n => deck.unique.find(c => c.name === n);
  const put = (g, n) => G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []);
  return { A, B, C, put };
}
const holder = (p, ...gs) => gs.find(g => g.battlefield.includes(p));

T('Control Magic from A to B, then Threaten from C: at end of turn it goes back to B, not to A (613.7a)', () => {
  const { A, B, C, put } = pod(true), bear = put(A, 'Rishadan Dockhand');
  G.stealPerm(B, bear, [], false, A);                    // Control Magic: no duration
  check('B controls it', holder(bear, A, B, C) === B && G.controllerOf(B, bear) === B);
  G.stealPerm(C, bear, [], true, B);                     // Threaten: until end of turn, newer
  check('C controls it now (the newest effect)', holder(bear, A, B, C) === C && G.controllerOf(C, bear) === C);
  check('two records, in timestamp order: B then C', bear.ctl.length === 2 && bear.ctl[0].who === B && bear.ctl[1].who === C && bear.ctl[0].ts < bear.ctl[1].ts);
  check('its owner is still A', bear.owner === A);
  G.sendHome(C, bear, 'eot');                            // cleanup step: the until-end-of-turn effect ends
  check('B has it again', holder(bear, A, B, C) === B && G.controllerOf(B, bear) === B, holder(bear, A, B, C) === A ? 'A' : holder(bear, A, B, C) === C ? 'C' : 'B');
  check('still stolen from A; the owner has not changed', bear.stolen === true && bear.owner === A);
});

T('with layers off the old rule holds: it goes to the owner', () => {
  const { A, B, C, put } = pod(false), bear = put(A, 'Rishadan Dockhand');
  G.stealPerm(B, bear, [], false, A); G.stealPerm(C, bear, [], true, B);
  G.sendHome(C, bear, 'eot');
  check('A has it (v246 behaviour)', holder(bear, A, B, C) === A);
});

T('the older effect ending first leaves the newer one in charge; the newer ending later returns to the older (not the owner)', () => {
  const { A, B, C, put } = pod(true), bear = put(A, 'Rishadan Dockhand');
  G.stealPerm(B, bear, [], true, A);  G.stealPerm(C, bear, [], false, B);       // B: until end of turn; C: permanently (newer)
  G.sendHome(C, bear, 'eot');
  check('C keeps it (its effect is newer and has no end)', holder(bear, A, B, C) === C);
  check('the until-end-of-turn record is gone, the permanent one stays', bear.ctl.length === 1 && bear.ctl[0].who === C);
});

T('the Aura leaving ends only its own effect: Control Magic (B) under Threaten (C) keeps the creature with C, then at end of turn it goes to the owner', () => {
  const { A, B, C, put } = pod(true), bear = put(A, 'Rishadan Dockhand');
  const aura = put(B, 'Control Magic'); G.stealPerm(B, bear, [], false, A); bear.treacheryBy = aura.iid; bear.ctl = bear.ctl.map(e => Object.assign({}, e, { src: aura.iid }));
  G.stealPerm(C, bear, [], true, B);
  G.sendHome(C, bear, aura.iid);                         // Control Magic is destroyed while Threaten is still on
  check('C still has it', holder(bear, A, B, C) === C);
  check('only Threaten is left', bear.ctl.length === 1 && bear.ctl[0].who === C && bear.ctl[0].eot === true);
  G.sendHome(C, bear, 'eot');
  check('at end of turn it is the owner\'s again', holder(bear, A, B, C) === A && bear.stolen === false && bear.ctl == null);
});

T('a real Control Magic cast from B on A\'s creature, then Act of Treason from C: end of turn returns it to B', () => {
  const { A, B, C, put } = pod(true), bear = put(A, 'Rishadan Dockhand');
  B.opp = A; put(B, 'Control Magic');
  check('the engine put the aura on it and B controls it', holder(bear, A, B, C) === B, bear.ctl ? bear.ctl.length : 'no record');
  G.stealPerm(C, bear, [], true, B);
  const ev = []; for (const p of C.battlefield.slice()) if (p.returnEot) G.sendHome(C, p, 'eot');
  check('after the cleanup B has it', holder(bear, A, B, C) === B);
  const aura = B.battlefield.find(q => q.card.name === 'Control Magic');
  check('destroying the aura now gives it to A', !!aura && (G.leavePerm(B, aura, [], 'graveyard'), true) && holder(bear, A, B, C) === A);
});

T('chars() shows the layer 2 records and the real controller', () => {
  const { A, B, C, put } = pod(true), bear = put(A, 'Rishadan Dockhand');
  G.stealPerm(B, bear, [], false, A); G.stealPerm(C, bear, [], true, B);
  const c = G.chars(C, bear), l2 = c.effects.filter(e => e.layer === '2');
  check('two layer-2 effects in timestamp order', l2.length === 2 && l2[0].ts < l2[1].ts && /until end of turn/.test(l2[1].text) && !/until end of turn/.test(l2[0].text), l2.map(e => e.text).join(' | '));
  check('controller is C, owner is A', c.controller === C && c.owner === A);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
