// Teach (CT29): Vines of Vastwood and the kicker. Hexproof until end of turn (it targets your creature), kicked: +4/+4 on the same creature;
// cast in response to a removal spell with a real opponent; kicker cost, the person's kick question, the fizzle, and the log events.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const BEAR = card('Grizzly Bears', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] });
const OGRE = card('Homebrew Ogre', 'Creature — Ogre', '', { mana_cost: '{3}{G}', cmc: 4, power: '4', toughness: '4', colors: ['G'] });
const DOOM = card('Homebrew Doom', 'Instant', 'Destroy target creature.', { mana_cost: '{1}{B}', cmc: 2, colors: ['B'] });
const FILL = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { mana_cost: '', cmc: 0, qty: 10 });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { mana_cost: '', cmc: 0, qty: 10 });
const cards = [find('Vines of Vastwood'), BEAR, OGRE, DOOM, FILL, FOREST, SWAMP];
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Forest'); };
const evs = (ev, t) => (ev || []).filter(e => e.type === t);
const untappedLands = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;

T('coverage: both lines read ok, and the engine really has the hexproof effect', () => {
  const a = by('Vines of Vastwood').a, bad = a.coverage.filter(r => r.status !== 'ok');
  check('Vines of Vastwood: every line ok', !bad.length && a.coverage.length === 2, JSON.stringify(a.coverage.map(r => r.status)));
  const f = a.spellFx.find(x => x.type === 'pumpOne');
  check('...the spell effect gives hexproof and carries the kicked +4/+4', f && f.keywords.includes('hexproof') && f.kickPT && f.kickPT.p === 4 && f.kickPT.t === 4, JSON.stringify(a.spellFx));
});

T('unkicked on your own turn: hexproof only, one {G}', () => {
  const [a] = duel(); lands(a, 1); const bear = putOn(a, 'Grizzly Bears'); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  const ev = G.castCard(a, v, true) || [];
  check('the Bear has hexproof until end of turn', !!bear.eotKw && bear.eotKw.has('hexproof'), bear.eotKw && [...bear.eotKw].join(','));
  check('...no +4/+4: it is still 2/2', !bear.eotP && !bear.eotT, bear.eotP);
  check('...one land tapped, not kicked', untappedLands(a) === 0 && !evs(ev, 'kick').length, untappedLands(a));
  check('...the log says what the spell did', evs(ev, 'vines').some(e => e.phase === 'hex' && /Grizzly Bears can't be targeted by opponents' spells or abilities this turn/.test(e.text)) && !evs(ev, 'vines').some(e => e.phase === 'pump'), evs(ev, 'vines').map(e => e.text).join(' | '));
});

T('kicked ({G}{G}): +4/+4 on the same creature, and the log says it was kicked', () => {
  const [a] = duel(); lands(a, 3); const bear = putOn(a, 'Grizzly Bears'); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  const ev = G.castCard(a, v, true) || [];
  const k = evs(ev, 'kick');
  check('a kick event: "Vines of Vastwood is cast kicked: paid {G} extra"', k.length === 1 && /^Vines of Vastwood is cast kicked: paid \{G\} extra$/.test(k[0].text), k.map(e => e.text).join(' | '));
  check('...two of the three lands tapped (cost {G} + kicker {G})', untappedLands(a) === 1, untappedLands(a));
  check('...the Bear is 6/6 and the log has the hexproof and +4/+4 lines', (bear.eotP || 0) === 4 && (bear.eotT || 0) === 4 && evs(ev, 'vines').some(e => e.phase === 'hex') && evs(ev, 'vines').some(e => e.phase === 'pump' && /\+4\/\+4 until end of turn/.test(e.text)), evs(ev, 'vines').map(e => e.text).join(' | '));
});

T('a seated person is asked whether to kick; the default is the autopilot, declining pays one {G}', () => {
  const [a] = duel(); lands(a, 3); putOn(a, 'Grizzly Bears'); const v = inst(a, 'Vines of Vastwood'); a.hand = [v]; const asked = [];
  a.ask = (g, d) => { if (d.kind === 'protect' && /pay the kicker/.test(d.why || '')) { asked.push(d); return null; } return undefined; };
  const ev = G.castCard(a, v, true) || [];
  check('the person is asked once, with the option "Kick {G}"', asked.length === 1 && /Kick \{G\}/.test(asked[0].options[0]), asked.length);
  check('...declining: not kicked, one land used', !evs(ev, 'kick').length && untappedLands(a) === 2, untappedLands(a));
});

T('in response to removal (real opponent): Vines saves the creature, the removal fizzles', () => {
  const [a, b] = duel(); const bear = putOn(a, 'Grizzly Bears'); lands(a, 1); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  lands(b, 2, 'Swamp'); const doom = inst(b, 'Homebrew Doom'); b.hand = [doom];
  const ev = G.castCard(b, doom, true) || [];
  check('the Bear survives', a.battlefield.includes(bear), a.battlefield.map(p => p.card.name).join(','));
  check('...Vines of Vastwood is in the graveyard, Homebrew Doom too', a.graveyard.some(i => i.card.name === 'Vines of Vastwood') && b.graveyard.some(i => i.card.name === 'Homebrew Doom'));
  check('...the log says the creature can\'t be targeted', evs(ev, 'vines').some(e => /Grizzly Bears can't be targeted/.test(e.text)), evs(ev, 'vines').map(e => e.text).join(' | '));
  check('...unkicked: one land, not in combat', !evs(ev, 'kick').length && (bear.eotP || 0) === 0);
});

T('in response to removal while attacking, with {G}{G}: cast kicked', () => {
  const [a, b] = duel(); const bear = putOn(a, 'Grizzly Bears'); bear.attacking = true; lands(a, 2); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  lands(b, 2, 'Swamp'); const doom = inst(b, 'Homebrew Doom'); b.hand = [doom];
  const ev = G.castCard(b, doom, true) || [];
  check('the Bear survives and is 6/6', a.battlefield.includes(bear) && (bear.eotP || 0) === 4 && (bear.eotT || 0) === 4, bear.eotP);
  check('...a kick event for Vines, both lands tapped', evs(ev, 'kick').length === 1 && untappedLands(a) === 0, evs(ev, 'kick').map(e => e.text).join(' | '));
});

T('a seated person is never cast for: the removal resolves and Vines stays in their hand (they cast it themselves)', () => {
  const [a, b] = duel(); const bear = putOn(a, 'Grizzly Bears'); lands(a, 2); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  a.ask = () => undefined; lands(b, 2, 'Swamp'); const doom = inst(b, 'Homebrew Doom'); b.hand = [doom];
  G.castCard(b, doom, true);
  check('the Bear dies and Vines was not cast for the person', !a.battlefield.includes(bear) && a.hand.includes(v));
});

T('no green mana: the removal resolves, Vines stays in hand', () => {
  const [a, b] = duel(); const bear = putOn(a, 'Grizzly Bears'); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  lands(b, 2, 'Swamp'); const doom = inst(b, 'Homebrew Doom'); b.hand = [doom];
  G.castCard(b, doom, true);
  check('the Bear dies and Vines was not cast', !a.battlefield.includes(bear) && a.hand.includes(v));
});

T('fizzle: the target dies after Vines went on the stack, so Vines does nothing and picks no other creature (CR 608.2b)', () => {
  const [a, b] = duel(); lands(a, 3); const ogre = putOn(a, 'Homebrew Ogre'), bear = putOn(a, 'Grizzly Bears'); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  let done = false, hand = [];          // the opponent's hand is read when it looks for a response, after the target was chosen: the Ogre dies then
  Object.defineProperty(b, 'hand', { configurable: true, get() { if (!done && !a.hand.includes(v) && a.battlefield.includes(ogre)) { done = true; a.battlefield.splice(a.battlefield.indexOf(ogre), 1); a.graveyard.push({ iid: 998, card: ogre.card }); } return hand; }, set(x) { hand = x; } });
  const ev = G.castCard(a, v, true) || [];
  const notes = ev.filter(e => e.type === 'note').map(e => e.text).join(' | ');
  check('the Ogre died while Vines was on the stack', done && !a.battlefield.includes(ogre), done);
  check('...Vines does nothing: the Bear gets no hexproof and no +4/+4, no Vines effect line, a note says the target is no longer legal', !evs(ev, 'vines').length && !bear.eotP && !(bear.eotKw && bear.eotKw.has('hexproof')) && /no longer a legal target/.test(notes), notes);
});

T('with no creature at all nothing happens', () => {
  const [a] = duel(); lands(a, 2); const v = inst(a, 'Vines of Vastwood'); a.hand = [v];
  const ev = G.castCard(a, v, true) || [];
  check('no hexproof line, no +4/+4', !evs(ev, 'vines').length && !evs(ev, 'pump').length);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
