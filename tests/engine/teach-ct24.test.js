// Teach #262 (CT24): Chain of Smog (verified: target player discards two, may copy it with a new target, a person is asked, the copy chains) and Six
// (whenever it attacks, mill three; you may put a land card from among them into your hand; a person is asked).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Chain of Smog', 'Six'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const SPARK = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 10 });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { qty: 10 });
const cards = NAMES.map(find).concat([SPARK, FOREST, SWAMP]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const evs = (ev, t) => (ev || []).filter(e => e.type === t);
const fire = (g, six) => { const t = six.card.a.triggers.find(t => t.kinds.includes('attack')); const ev = []; G.applyEffects(g, t.fx, six, ev, null); return ev; };

T('coverage', () => { for (const n of NAMES) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); } });

T('smog: the victim discards two and may copy it back at you; the copy chains', () => {
  const [a, b] = duel(); const cs = inst(a, 'Chain of Smog'); a.hand = [cs, inst(a, 'Swamp'), inst(a, 'Swamp'), inst(a, 'Swamp')]; b.hand = [inst(b, 'Swamp'), inst(b, 'Swamp'), inst(b, 'Swamp'), inst(b, 'Forest')]; mana(a, 2);
  const h0 = b.hand.length, ev = G.castCard(a, cs, true) || [], ch = evs(ev, 'chain');
  check('they discard two (and a copy comes back at you)', b.hand.length <= h0 - 2 && ch.some(e => e.phase === 'pay' && /copies Chain of Smog, aimed at you/.test(e.text)), b.hand.length + ' ' + ch.map(e => e.text).join(' | '));
  check('...you discard two from the copy', a.hand.length <= 1, a.hand.length);
  check('the copy chains: you copy it back while you have cards', ch.length >= 2, ch.map(e => e.text).join(' | '));
});

T('smog: a seated person is asked, and declining stops the chain', () => {
  const [a, b] = duel(); const cs = inst(a, 'Chain of Smog'); a.hand = [cs, inst(a, 'Swamp')]; b.hand = [inst(b, 'Swamp'), inst(b, 'Swamp'), inst(b, 'Forest')]; mana(a, 2); const asked = [];
  b.ask = (g, d) => { if (d.kind === 'protect' && /Chain of Smog/.test(d.why || '')) { asked.push(d); return null; } return undefined; };
  const ev = G.castCard(a, cs, true) || [];
  check('the person is asked once', asked.length === 1, asked.length);
  check('declining: they discarded two, no copy', b.hand.length === 1 && evs(ev, 'chain').every(e => e.phase !== 'pay'), b.hand.length);
});

T('smog: no cards in your hand, no copy offered back', () => {
  const [a, b] = duel(); const cs = inst(a, 'Chain of Smog'); a.hand = [cs]; b.hand = [inst(b, 'Swamp'), inst(b, 'Swamp')]; mana(a, 2);
  const ev = G.castCard(a, cs, true) || [];
  check('declined with no cards to discard', evs(ev, 'chain').every(e => e.phase !== 'pay'), evs(ev, 'chain').map(e => e.text).join(' | '));
});

T('six: mills three and the land goes to your hand (autopilot takes one)', () => {
  const g = duel()[0]; const six = putOn(g, 'Six'); const stack = ['Homebrew Spark', 'Forest', 'Homebrew Spark'].map(n => inst(g, n)); g.library = stack.concat(g.library); const h0 = g.hand.length, l0 = g.library.length;
  const ev = fire(g, six);
  check('three cards milled, the Forest taken', l0 - g.library.length === 3 && g.hand.length === h0 + 1 && g.hand[0] === stack[1], g.hand.map(i => i.card.name).join(','));
  check('the other two are in the graveyard', g.graveyard.filter(i => i.card.name === 'Homebrew Spark').length === 2);
  check('the log names the milled cards and the land taken', ev.filter(e => /^Milled /.test(e.text || '')).length === 3 && ev.some(e => /Six: Forest from among the 3 milled cards goes into your hand/.test(e.text || '')), ev.map(e => e.text).join(' | '));
});

T('six: with several lands the autopilot takes the one it needs', () => {
  const g = duel()[0]; const six = putOn(g, 'Six'); putOn(g, 'Forest'); putOn(g, 'Forest'); putOn(g, 'Forest'); g.hand = [inst(g, 'Homebrew Spark')];
  const stack = ['Forest', 'Swamp', 'Forest'].map(n => inst(g, n)); g.library = stack.concat(g.library); fire(g, six);
  check('exactly one land taken, the Swamp (a new colour)', g.hand.filter(i => i.card.a.isLand).length === 1 && g.hand.some(i => i.card.name === 'Swamp'), g.hand.map(i => i.card.name).join(','));
});

T('six: no land among them', () => {
  const g = duel()[0]; const six = putOn(g, 'Six'); g.library = ['Homebrew Spark', 'Homebrew Spark', 'Homebrew Spark'].map(n => inst(g, n)).concat(g.library); const h0 = g.hand.length, ev = fire(g, six);
  check('nothing to the hand and the log says so', g.hand.length === h0 && ev.some(e => /no land among the 3 milled cards/.test(e.text || '')), ev.map(e => e.text).join(' | '));
});

T('six: a seated person is asked and may take the other land or none', () => {
  const g = duel()[0]; const six = putOn(g, 'Six'); const stack = ['Forest', 'Swamp', 'Homebrew Spark'].map(n => inst(g, n)); g.library = stack.concat(g.library); let q = null;
  g.ask = (gg, d) => { if (d.kind === 'target' && d.what === 'graveyard') { q = d; return d.options.find(o => o.card.name === 'Swamp'); } return undefined; };
  fire(g, six);
  check('asked with both lands, takes the Swamp', q && q.options.length === 2 && q.dest === 'hand' && g.hand.some(i => i.card.name === 'Swamp') && g.graveyard.some(i => i.card.name === 'Forest'), q && q.options.length);
  const g2 = duel()[0]; const six2 = putOn(g2, 'Six'); g2.library = ['Forest', 'Swamp', 'Homebrew Spark'].map(n => inst(g2, n)).concat(g2.library); g2.ask = (gg, d) => (d.kind === 'target' && d.what === 'graveyard' ? null : undefined); const h0 = g2.hand.length;
  fire(g2, six2);
  check('declining takes nothing', g2.hand.length === h0 && g2.graveyard.length === 3);
});

T('six: attacking really triggers it in a game', () => {
  const g = duel()[0]; const six = putOn(g, 'Six'); g.library = ['Forest', 'Homebrew Spark', 'Homebrew Spark'].map(n => inst(g, n)).concat(g.library); const l0 = g.library.length;
  G.combat(g, [six], []);
  check('the attack milled three', l0 - g.library.length >= 3, l0 - g.library.length);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
