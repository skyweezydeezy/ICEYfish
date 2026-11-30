// Teach issues #287 and #288: Ghyrson Starn, Kelermorph (another source's exactly-1 damage echoes for 2), Attuma, Atlantean Warlord (Merfolk attack: draw),
// Fallowsage, Surgespanner and Quest for Renewal (the shared "becomes tapped" event: attacking, mana, a {T} cost, crewing), Harbinger of the Tides (flash for {2} more),
// Merrow Commerce (untap all Merfolk at your end step).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Ghyrson Starn, Kelermorph', 'Attuma, Atlantean Warlord', 'Fallowsage', 'Surgespanner', 'Harbinger of the Tides', 'Quest for Renewal', 'Merrow Commerce'];
const HELPERS = ['Sol Ring', 'Mountain', 'Island', 'Chrome Host Seedshark'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const PING = card('Homebrew Pinger', 'Creature — Human', '', { mana_cost: '{R}', cmc: 1, power: '1', toughness: '1', colors: ['R'] });
const ELF = card('Homebrew Elf', 'Creature — Elf', '{T}: Add {G}.', { mana_cost: '{G}', cmc: 1, power: '1', toughness: '1', colors: ['G'], produced_mana: ['G'] });
const CHILL = card('Homebrew Chill', 'Instant', 'Tap target creature.', { mana_cost: '{U}', cmc: 1, colors: ['U'] });
const GIANT = card('Homebrew Giant', 'Creature — Giant', '', { mana_cost: '{4}{R}', cmc: 5, power: '5', toughness: '5', colors: ['R'] });
const BOLT = card('Homebrew Spark', 'Instant', 'Homebrew Spark deals 1 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const all = NAMES.concat(HELPERS);
const cards = base.cards.filter(c => !all.includes(c.name)).slice(0, 30).concat(all.map(n => base.cards.find(c => c.name === n) || find(n))).concat([PING, GIANT, BOLT, ELF, CHILL]);
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const counters = (p, k) => (p.other && p.other[k]) || 0;

T('coverage', () => {
  for (const n of NAMES) { const a = by(n).a; check(`${n}: every line ok or neutral`, a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral').map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); }
});

T('fallowsage', () => {
  const g = bare(5); g.library = G.buildDeck(cards, base.tokens).unique.slice(0, 0).concat(g.library); const f = putOn(g, 'Fallowsage'); const h0 = g.hand.length; G.combat(g);
  check('Fallowsage attacks (taps): a card is drawn', f.tapped && g.hand.length === h0 + 1, `${h0} -> ${g.hand.length}`);
  const v = bare(5); const f2 = putOn(v, 'Fallowsage'); f2.grantedKw = null; f2.kwUntil = null; const h1 = v.hand.length; f2.card = Object.assign({}, f2.card); // vigilance: it attacks without tapping
  f2.card.a = Object.assign({}, f2.card.a, { kw: new Set([...(f2.card.a.kw || []), 'vigilance']) }); G.combat(v);
  check('...with vigilance it does not tap, so no card', !f2.tapped && v.hand.length === h1, `${h1} -> ${v.hand.length}`);
  const e = bare(6); const h2 = e.hand.length; const t = G.enterWithTriggers(e, { iid: e.nextIid++, card: by('Fallowsage') }, { tapped: true }, []); check('...entering tapped is not "becomes tapped"', e.hand.length === h2, e.hand.length - h2 + ' (' + (t && t.tapped) + ')');
});

T('becomes tapped, not only by attacking', () => {
  const g = bare(14); const q = putOn(g, 'Quest for Renewal'), elf = putOn(g, 'Homebrew Elf'), sh = putOn(g, 'Fallowsage'); const h0 = g.hand.length;
  const ok = G.pay(g, { generic: 1, pips: [], x: 0 }); sh.tapped = false;
  check('a creature tapped for mana puts a quest counter on Quest for Renewal', ok != null && elf.tapped && counters(q, 'quest') === 1, `${ok != null} ${elf.tapped} ${counters(q, 'quest')}`);
  const e = bare(15); const q2 = putOn(e, 'Quest for Renewal'); G.enterWithTriggers(e, { iid: e.nextIid++, card: by('Homebrew Elf') }, { tapped: true }, []);
  check('...a creature that enters tapped does not', counters(q2, 'quest') === 0, counters(q2, 'quest'));
});

T('merrow commerce', () => {
  const g = bare(7); const a = putOn(g, 'Fallowsage'), b = putOn(g, 'Attuma, Atlantean Warlord'), c = putOn(g, 'Homebrew Giant'); putOn(g, 'Merrow Commerce'); [a, b, c].forEach(x => { x.tapped = true; });
  G.endTurn(g);
  check('Merrow Commerce: the Merfolk untap, the Giant stays tapped', !a.tapped && !b.tapped && c.tapped, [a, b, c].map(x => x.tapped).join(','));
});

T('attuma', () => {
  const g = bare(8); const at = putOn(g, 'Attuma, Atlantean Warlord'), f = putOn(g, 'Fallowsage'); const h0 = g.hand.length; G.combat(g);
  check('Attuma: two Merfolk attack: Attuma\'s card once (one or more) plus Fallowsage\'s own: 2 cards, not 3', g.hand.length - h0 === 2, g.hand.length - h0);
  const n = bare(8); putOn(n, 'Attuma, Atlantean Warlord').sick = true; putOn(n, 'Homebrew Giant'); const hn = n.hand.length; G.combat(n);
  check('...a Giant alone attacking (Attuma home) draws nothing', n.hand.length === hn, n.hand.length - hn);
});

T('quest for renewal', () => {
  const g = bare(9); const q = putOn(g, 'Quest for Renewal'); putOn(g, 'Homebrew Giant'); putOn(g, 'Homebrew Pinger'); G.combat(g);
  check('Quest for Renewal: two creatures tap to attack, two quest counters', counters(q, 'quest') === 2, counters(q, 'quest'));
  const m = bare(9); const q2 = putOn(m, 'Quest for Renewal'); const sol = putOn(m, 'Sol Ring'); const fs2 = putOn(m, 'Fallowsage'); G.combat(m);
  check('...an artifact tapping is not a creature: only the Fallowsage counts', counters(q2, 'quest') === 1, counters(q2, 'quest'));
  const [a, b] = duel(); const q3 = putOn(a, 'Quest for Renewal'), gi = putOn(a, 'Homebrew Giant'); q3.other = { quest: 3 }; gi.tapped = true; const ev = [];
  G.addCounters ? null : null;
  // the fourth counter: the untap step of the other player untaps our creatures
  q3.other.quest = 4; G.untapStep(b, []);
  check('with four quest counters their untap step untaps your creatures', !gi.tapped);
  const [c, d] = duel(); const q4 = putOn(c, 'Quest for Renewal'), g4 = putOn(c, 'Homebrew Giant'); q4.other = { quest: 3 }; g4.tapped = true; G.untapStep(d, []);
  check('...with three it does not', g4.tapped);
});

T('surgespanner', () => {
  const [a, b] = duel(); const sp = putOn(a, 'Surgespanner'); for (let i = 0; i < 3; i++) putOn(a, 'Island'); const big = putOn(b, 'Homebrew Giant'); big.sick = false; const h0 = b.hand.length; a.forceAttackers = [sp.iid]; G.combat(a);
  check('Surgespanner attacks (taps), pays {1}{U}: their Giant returns to hand', !b.battlefield.includes(big) && b.hand.length === h0 + 1, b.battlefield.length + ' on their board');
  const [c, d] = duel(); const sp2 = putOn(c, 'Surgespanner'); const big2 = putOn(d, 'Homebrew Giant'); c.forceAttackers = [sp2.iid]; G.combat(c);
  check('...with no mana to pay, nothing is returned', d.battlefield.includes(big2));
  const s = bare(11); putOn(s, 'Surgespanner'); for (let i = 0; i < 3; i++) putOn(s, 'Island'); const u0 = G.allUnits(s).length; G.combat(s);
  check('...alone (no opponent) the autopilot does not waste {1}{U}', G.allUnits(s).length === u0, u0 + ' -> ' + G.allUnits(s).length);
});

T('ghyrson', () => {
  const g = bare(12); putOn(g, 'Ghyrson Starn, Kelermorph').sick = true; const p = putOn(g, 'Homebrew Pinger'); p.sick = false; const d0 = g.damage; G.combat(g);
  check('Ghyrson (at home): a 1-power attacker hits for 1, Ghyrson adds 2: 3 in all', g.damage - d0 === 3, g.damage - d0);
  const n = bare(12); putOn(n, 'Homebrew Pinger'); const dn = n.damage; G.combat(n);
  check('...without Ghyrson the Pinger deals just 1', n.damage - dn === 1, n.damage - dn);
  const big = bare(13); putOn(big, 'Ghyrson Starn, Kelermorph').sick = true; putOn(big, 'Homebrew Giant'); const db = big.damage; G.combat(big);
  check('...damage that is not exactly 1 does not echo (a 5/5 deals 5)', big.damage - db === 5, big.damage - db);
  const [a, b] = duel(); putOn(a, 'Ghyrson Starn, Kelermorph').sick = true; const life0 = b.life; const src = putOn(a, 'Homebrew Pinger');
  const ev = []; G.applyEffects(a, [{ type: 'damage', n: 1 }], src, ev, null);
  check('...a noncombat 1 damage to the opponent from another source echoes for 2 (3 in all)', life0 - b.life === 3 || a.damage === 3, 'their life ' + life0 + ' -> ' + b.life + ', counted ' + a.damage);
});

T('harbinger', () => {
  const [a, b] = duel(); a.activeTurn = false; const hb = { iid: a.nextIid++, card: by('Harbinger of the Tides') }; a.hand.push(hb);
  const base0 = G.effectiveCost(a, hb); a.activeTurn = true; const own = G.effectiveCost(a, hb); a.activeTurn = false;
  check('Harbinger costs {2} more with flash (another player\'s turn), not on your own turn', base0.generic === own.generic + 2, own.generic + ' / ' + base0.generic);
  check('the autopilot is never offered it at instant speed; a seated person is', !G.instantSpeedFor(a, hb.card) && (() => { a.ask = () => null; const r = G.instantSpeedFor(a, hb.card); a.ask = undefined; return r; })());
});

T('other taps: a tap-target-creature spell and an opponent-tapping effect', () => {
  const [a, b] = duel(); const fs2 = putOn(b, 'Fallowsage'), q = putOn(b, 'Quest for Renewal'), big = putOn(b, 'Homebrew Giant'); putOn(a, 'Island'); putOn(a, 'Island');
  const spell = { iid: a.nextIid++, card: by('Homebrew Chill') }; a.hand.push(spell); big.tapped = false; fs2.tapped = true;
  const hb = b.hand.length; const r = G.applyEffects(a, [{ type: 'tapOpp', what: 'all' }], null, [], null);
  check('an effect that taps their creatures: Quest for Renewal on their side counts the Giant', counters(q, 'quest') >= 1 && big.tapped, counters(q, 'quest'));
  const [c, d] = duel(); const f3 = putOn(d, 'Fallowsage'), q3 = putOn(d, 'Quest for Renewal'); putOn(c, 'Island'); const sp = { iid: c.nextIid++, card: by('Homebrew Chill') }; c.hand.push(sp);
  const h0 = d.hand.length; const res = G.castCard(c, sp);
  check('a tap-target-creature spell cast through the engine: their Fallowsage draws and Quest gets a counter', res && f3.tapped && d.hand.length === h0 + 1 && counters(q3, 'quest') === 1, `${!!res} ${f3.tapped} hand ${d.hand.length - h0} quest ${counters(q3, 'quest')}`);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
