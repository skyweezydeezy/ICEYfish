// T-145 CT34 (cards G-J), batch 1: the shared cast-from-exile permission (grantPlay / playPermission) and the cards that use it:
// Ignite the Future, Glimpse the Impossible, Hoarding Broodlord, Inspiring Refrain; plus Ghastly Death Tyrant and Imoen.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Ignite the Future', 'Glimpse the Impossible', 'Hoarding Broodlord', 'Inspiring Refrain', 'Ghastly Death Tyrant', 'Imoen, Mystic Trickster', 'Serra Angel', 'Forest', 'Mountain'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES.slice(0, 6)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length, bad.map(r => (r.unread || []).join('|')).join(' ## ')); }
// the helper itself
{ const g = bare(); const c = inst(g, 'Serra Angel'); g.exile.push(c); G.grantPlay(g, c, { until: 'next', free: true });
  const pp = G.playPermission(g, c); check('grantPlay: the card leaves exile and waits in hand with its permission (until your next turn, free)', !g.exile.includes(c) && g.hand.includes(c) && pp && pp.until === 'next' && pp.free && c.temp === g.turn + 1, JSON.stringify(pp));
  const d = inst(g, 'Serra Angel'); G.grantPlay(g, d, { until: 'remains' }); check('grantPlay: "for as long as it remains exiled" does not expire at the end of the turn', d.temp > g.turn + 100 && !G.playPermission(g, d).free);
  check('playPermission: a plain hand card has none', G.playPermission(g, inst(g, 'Forest')) === null); }
// Ignite the Future
{ const sp = by('Ignite the Future').a.spellFx.find(f => f.type === 'impulseOwn');
  check('Ignite the Future: three cards, until the end of your next turn, free from a graveyard (marked)', sp && sp.n === 3 && sp.next === true && sp.freeYard === true, JSON.stringify(sp));
  const g = bare(); const top = g.library.slice(0, 3); G.applyEffects(g, by('Ignite the Future').a.spellFx, null, [], null);
  check('Ignite the Future cast from hand: three cards exiled, playable next turn, NOT free', top.every(c => g.hand.includes(c) && c.temp === g.turn + 1 && !c.freeCast));
  const h = bare(); const t2 = h.library.slice(0, 3); const sc = { iid: 99999, card: by('Ignite the Future'), castYardNow: true }; h._spellInst = sc; G.applyEffects(h, by('Ignite the Future').a.spellFx, null, [], null); h._spellInst = null;
  check('Ignite the Future cast from a graveyard: the same cards may be played without paying their mana costs', t2.every(c => h.hand.includes(c) && c.freeCast === true && c.temp === h.turn + 1)); }
// Glimpse the Impossible
{ const sp = by('Glimpse the Impossible').a.spellFx; check('Glimpse the Impossible: one impulse, no Spawn made at once (it used to make a Spawn on resolution)', sp.length === 1 && sp[0].type === 'impulseOwn' && sp[0].n === 3 && sp[0].glimpse === true, JSON.stringify(sp));
  const g = bare(); const top = g.library.slice(0, 3); G.applyEffects(g, sp, null, [], null);
  check('...three cards exiled and playable this turn, no tokens yet', top.every(c => g.hand.includes(c) && c.temp === g.turn) && !g.battlefield.length);
  const played = top[0]; g.hand.splice(g.hand.indexOf(played), 1); played.temp = null; g.battlefield.length || 0;
  G.endTurn(g);
  const spawn = g.battlefield.filter(p => p.card.name === 'Eldrazi Spawn');
  check('...at the end step the two cards not played go to the graveyard and make two Eldrazi Spawn', spawn.length === 2 && top.slice(1).every(c => g.graveyard.includes(c)) && !g.hand.some(c => top.includes(c)), spawn.length + ' spawn');
  const sc = spawn[0] && spawn[0].card; check('...and a Spawn can be sacrificed for mana (it has the ability)', sc && /Sacrifice .*Add \{C\}/.test(sc.oracle_text || '') || !!(sc && sc.a && sc.a.sacMana)); }
// Hoarding Broodlord
{ const g = bare(); const b = put(g, 'Hoarding Broodlord'); const tr = by('Hoarding Broodlord').a.triggers.find(t => t.kinds.includes('etb')); check('Hoarding Broodlord: the tutor exiles the card to play it (not to hand)', tr.fx.some(f => f.type === 'tutor' && f.dest === 'exilePlay'));
  g.hand = []; const L0 = g.library.length; G.applyEffects(g, tr.fx, b, [], null); const c = g.hand[0];
  check('...the found card waits as a play-from-exile card, for as long as it remains exiled', g.hand.length === 1 && c.temp > g.turn + 100 && G.playPermission(g, c).from === 'exile' && g.library.length === L0 - 1);
  G.endTurn(g); check('...and it is still there after the turn ends', g.hand.includes(c) || g.exile.includes(c) === false && g.battlefield.some(p => p.inst === c)); }
{ const a = by('Hoarding Broodlord').a.coverage; check('Hoarding Broodlord: "spells you cast from exile have convoke" is read ok', a.every(r => r.status !== 'partial'), JSON.stringify(a.map(r => r.status)));
}
// Inspiring Refrain
{ const a = by('Inspiring Refrain').a; check('Inspiring Refrain: draw two and the card re-suspends itself with three time counters', a.spellFx.some(f => f.type === 'resuspendSelf' && f.n === 3) && a.spellFx.some(f => f.type === 'draw' && f.n === 2), JSON.stringify(a.spellFx));
  const g = bare(); const c = inst(g, 'Inspiring Refrain'); g.hand.push(c); c.freeCast = true; g.floating = [];
  const ev = G.castCard(g, c); check('...cast: it ends up in exile with three time counters (not the graveyard)', g.exile.includes(c) && c.suspendN === 3 && !g.graveyard.includes(c), c.suspendN + ' in exile:' + g.exile.includes(c)); }
// Ghastly Death Tyrant
{ const tr = by('Ghastly Death Tyrant').a.triggers[0]; const m = tr.fx.find(f => f.type === 'modal'); check('Ghastly Death Tyrant: Disintegration Ray destroys and costs life equal to the mana value (loseMv)', m.modes[0][0].loseMv === true && m.modes[0][0].what === 'enchantment');
  const g = bare(); g.opp = g.opp || null; check('...no opponent enchantment in a goldfish game: neutral by design', by('Ghastly Death Tyrant').a.coverage.every(r => r.status !== 'partial')); }
// Imoen: a real end step each time
{ const run = (init, dun) => { const g = bare(); put(g, 'Imoen, Mystic Trickster'); g.initiative = init; g.dungeonsDone = dun; g.hand = []; G.endTurn(g); return g.hand.length; };
  check('Imoen: without the initiative she draws nothing at the end step (before: she drew every turn)', run(false, 0) === 0, run(false, 0));
  check('...with the initiative: one card', run(true, 0) === 1, run(true, 0));
  check('...with the initiative and a completed dungeon: a second card', run(true, 1) === 2, run(true, 1)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
