// Rules batch H-001: Shadowspear ({1}: permanents your opponents control lose hexproof and indestructible until end of turn), Dauthi Voidwalker (an opponent's graveyard card is exiled with a void counter),
// Borne Upon a Wind (every spell has flash this turn), Life from the Loam (dredge 3). Terror of the Peaks' "additional 3 life" line stays partial (a spell's target is chosen as it resolves here, so it cannot be uncastable).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const all = {}; for (const f of fs.readdirSync(D)) { if (f === 'index.json') continue; for (const c of (JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).cards || [])) if (!c.ref) all[c.name] = c; }
const find = (n, q) => { if (!all[n]) throw new Error('not in the database: ' + n); return Object.assign({}, all[n], { qty: q || 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const FULL = ['Shadowspear', 'Dauthi Voidwalker', 'Borne Upon a Wind', 'Life from the Loam'];
const NAMES = FULL.concat(['Terror of the Peaks', 'Shivan Dragon', 'Shivan Dragon', 'Sol Ring', 'Pacifism']).filter(n => all[n]);
const deck = G.buildDeck(NAMES.map(n => find(n)).concat(['Swamp', 'Island', 'Forest'].map(n => find(n, 8))), []);
const by = n => deck.unique.find(c => c.name === n);
for (const n of FULL) { const bad = by(n).a.coverage.filter(c => c.status === 'ignored' || c.status === 'partial'); check(`${n}: no line left unread or partial`, !bad.length, bad.map(c => c.status + ': ' + c.text.slice(0, 50)).join(' | ')); }
const tp = by('Terror of the Peaks').a.coverage.filter(c => c.status === 'partial'); check('Terror of the Peaks: the life tax line is honestly still partial (one line)', tp.length === 1 && /additional 3 life/.test(tp[0].text), tp.map(c => c.text).join('|'));
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const bare = seed => { const g = G.newGame(deck, O, seed); g.turn = 5; g.hand = []; g.battlefield = []; g.command = []; g.graveyard.length = 0; g.exile = []; g.library = []; for (let k = 0; k < 25; k++) g.library.push({ iid: g.nextIid++, card: by(k % 2 ? 'Swamp' : 'Island') }); G.touch(g); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.enteredTurn = g.turn - 1; G.flushLeaves(g, []); return p; };
const pair = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return { g, b }; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });

// Life from the Loam: dredge 3 instead of a draw
{ const g = bare(5); const loam = inst(g, 'Life from the Loam'); g.graveyard.push(loam, inst(g, 'Swamp')); const l0 = g.library.length, h0 = g.hand.length;
  G.draw(g, 1, []);
  check('Life from the Loam in the graveyard: a draw is replaced, three cards are milled and Loam returns to the hand', g.library.length === l0 - 3 && g.hand.includes(loam) && g.hand.length === h0 + 1 && !g.graveyard.includes(loam), `library ${l0} -> ${g.library.length}, hand ${h0} -> ${g.hand.length}`);
  const g2 = bare(5); g2.library.length = 8; g2.graveyard.push(inst(g2, 'Life from the Loam')); const l2 = g2.library.length; G.draw(g2, 1, []);
  check('...a shallow library (8 cards) just draws', g2.library.length === l2 - 1 && !g2.hand.some(i => i.card.name === 'Life from the Loam'), `library ${l2} -> ${g2.library.length}`);
  const g3 = bare(5); G.draw(g3, 1, []); check('...nothing to dredge: an ordinary draw', g3.library.length === 24 && g3.hand.length === 1); }

// Dauthi Voidwalker: an opponent's cards go to exile with a void counter
{ const { g, b } = pair(); put(g, 'Dauthi Voidwalker'); const c = inst(b, 'Shivan Dragon'), mine = inst(g, 'Shivan Dragon');
  b.graveyard.push(c); g.graveyard.push(mine); G.flushLeaves(b, []); G.flushLeaves(g, []);
  check("Dauthi Voidwalker: an opponent's card that would be put into the graveyard is exiled with a void counter", !b.graveyard.includes(c) && b.exile.includes(c) && c.voidCtr === true, `gy ${b.graveyard.length}, exile ${b.exile.length}`);
  check('...your own graveyard is untouched', g.graveyard.includes(mine) && !mine.voidCtr);
  const { g: g2, b: b2 } = pair(); const v = put(b2, 'Shivan Dragon'); const e = []; G.leavePerm(b2, v, e); G.flushLeaves(b2, e);
  check('...a creature that dies without Dauthi goes to the graveyard (control)', b2.graveyard.some(i => i.card.name === 'Shivan Dragon'));
  const { g: g3, b: b3 } = pair(); put(g3, 'Dauthi Voidwalker'); const v3 = put(b3, 'Shivan Dragon'); const e3 = []; G.leavePerm(b3, v3, e3); G.flushLeaves(b3, e3);
  check('...an opponent\'s creature that dies is exiled with a void counter', !b3.graveyard.length && b3.exile.some(i => i.card.name === 'Shivan Dragon' && i.voidCtr), `gy ${b3.graveyard.length}, exile ${b3.exile.length}`); }

// Shadowspear: opponents' permanents lose hexproof and indestructible until end of turn
{ const { g, b } = pair(); const sp = put(g, 'Shadowspear'); const hx = put(b, 'Shivan Dragon'); G.grantKw(b, hx, ['hexproof', 'indestructible']);
  check('Shadowspear: before the ability, the opponent\'s creature has hexproof and indestructible', G.hasKw(b, hx, 'hexproof') && G.hasKw(b, hx, 'indestructible'));
  G.applyEffects(g, [{ type: 'stripProt' }], sp, [], null);
  check('...after {1}: it has neither', !G.hasKw(b, hx, 'hexproof') && !G.hasKw(b, hx, 'indestructible'));
  check('...and your own permanents keep theirs', (G.grantKw(g, sp, ['hexproof']), G.hasKw(g, sp, 'hexproof')));
  b.match ? (b.match.seq = (b.match.seq || 0) + 1) : (b.seq = (b.seq || 0) + 1);
  check('...it lasts until end of turn only', G.hasKw(b, hx, 'hexproof') && G.hasKw(b, hx, 'indestructible')); }

// Borne Upon a Wind: spells have flash this turn
{ const { g } = pair(); const dr = inst(g, 'Shivan Dragon'), borne = inst(g, 'Borne Upon a Wind'); g.hand = [borne, dr];
  check('Borne Upon a Wind: without it a creature spell has no instant speed', !G.instantSpeedFor(g, dr.card));
  G.castCard(g, borne, true);
  check('...casting it gives every spell instant speed this turn', G.instantSpeedFor(g, dr.card) && G.instantSpeedFor(g, by('Sol Ring')), JSON.stringify(g.flashUntil));
  check('...and it draws a card', g.hand.length === 2, g.hand.length);
  { const m = g.match || g; m.seq = (m.seq || 0) + 1; }
  check('...the next turn it is over', !G.instantSpeedFor(g, dr.card)); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
