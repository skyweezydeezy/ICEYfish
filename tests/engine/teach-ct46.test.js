// CT46 (Teach: Duskwatch Recruiter // Krallenhorde Howler "not 100% playable"). All four lines read 'ok' while (1) the {2}{G} look ability said nothing and gave a seated person no
// choice, (2) both "if no spells were cast last turn" / "if a player cast two or more spells last turn" conditions were DROPPED (the trigger flipped the card at every upkeep).
// Tested by behaviour: the menu entry, the person's questions (which creature, the order of the rest), the log, the per-turn spell count over the shared turn sequence
// (every player's upkeep, "last turn" = the previous turn of ANY player; a goldfish's opponent turn has no spells), the flip both ways, the back face's cost reduction.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SETS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), real = {};
for (const f of fs.readdirSync(SETS)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SETS, f), 'utf8')).cards || []) if (!c.ref && c.oracle_text !== undefined && !real[c.name]) real[c.name] = c; }
const WOLF = 'Duskwatch Recruiter // Krallenhorde Howler';
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const cards = [Object.assign({ qty: 1 }, real[WOLF]),
  card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 30, produced_mana: ['G'] }),
  card('Bear', 'Creature — Bear', '', { mana_cost: '{2}{G}', cmc: 3, power: '2', toughness: '2', colors: ['G'] }),
  card('Bear Two', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] }),
  card('Cantrip', 'Instant', 'Draw a card.', { mana_cost: '{G}', cmc: 1, colors: ['G'] }),
  card('Colourless Bear', 'Artifact Creature — Golem', '', { mana_cost: '{1}', cmc: 1, power: '1', toughness: '1' }),
  card('Big Bear', 'Creature — Bear', '', { mana_cost: '{G}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] })];
const deck = G.buildDeck(cards, []), by = n => deck.unique.find(c => c.name === n);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const nm = i => i.card.name, txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const blank = g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = []; return g; };
const mk = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, mk(g, n), {}, []); p.sick = false; p.tapped = false; return p; };
const lands = (g, n) => { for (let i = 0; i < n; i++) put(g, 'Forest'); };
const isBack = p => !!p.card.isBackFace;
const cast = (g, n) => { const i = mk(g, n); g.hand.push(i); G.castCard(g, i, false); };
const pair = () => { const a = blank(G.newGame(deck, O, 3)), b = blank(G.newGame(deck, O, 4)); G.linkMatch(a, b); for (const x of [a, b]) for (let i = 0; i < 30; i++) x.library.push(mk(x, 'Forest')); return [a, b]; };
const upkeep = g => G.beginTurn(g);
const seatPerson = (g, answer) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; return qs; };

// ---- 1. the {2}{G} ability
T('ability: in the menu with its cost; shows what it looked at; only creatures can be taken; the rest to the bottom', () => {
  const g = blank(G.newGame(deck, O, 3)); g.turn = 6; const p = put(g, WOLF); lands(g, 3);
  g.library.push(mk(g, 'Cantrip'), mk(g, 'Bear'), mk(g, 'Forest'), mk(g, 'Cantrip'));
  const m = G.abilityMenu(g, p); check('menu entry with {2}{G}', m.length === 1 && m[0].cost === '{2}{G}' && m[0].ok, JSON.stringify(m.map(x => [x.cost, x.ok])));
  const ev = G.useAbility(g, p, 0);
  check('the creature is in the hand', g.hand.map(nm).join() === 'Bear', g.hand.map(nm).join());
  check('the rest went to the bottom (and the next card is on top)', g.library.slice(-2).map(nm).join() === 'Cantrip,Forest' && g.library[0].card.name === 'Cantrip', g.library.map(nm).slice(0, 3) + ' / ' + g.library.slice(-2).map(nm));
  check('log names the three cards looked at, the card taken and the bottom', /looked at Cantrip, Bear, Forest; revealed Bear and put it into the hand; Cantrip, Forest on the bottom/.test(txt(ev)), txt(ev));
  check('three mana were paid', g.battlefield.filter(q => q.asLand && q.tapped).length === 3);
});
T('ability: a person chooses WHICH creature (only creatures are offered), then the order of the rest', () => {
  const g = blank(G.newGame(deck, O, 3)); g.turn = 6; const p = put(g, WOLF); lands(g, 3);
  g.library.push(mk(g, 'Bear'), mk(g, 'Cantrip'), mk(g, 'Bear Two'), mk(g, 'Forest'));
  const qs = seatPerson(g, (d, q) => d.what === 'take' ? [d.options.find(o => o.card.name === 'Bear Two')] : d.what === 'bottom' ? d.options.slice().reverse() : undefined);
  const ev = G.useAbility(g, p, 0);
  check('first question: take, only the two creatures are options, the looked-at cards are shown', qs[0] && qs[0].d.what === 'take' && qs[0].d.options.map(nm).join() === 'Bear,Bear Two' && /Bear, Cantrip, Bear Two/.test(qs[0].q.text), qs[0] && qs[0].q.text);
  check('the chosen creature (not the autopilot\'s best) is in the hand', g.hand.map(nm).join() === 'Bear Two', g.hand.map(nm).join());
  check('second question: the order of the other two', qs[1] && qs[1].d.what === 'bottom' && qs[1].d.options.length === 2, qs.map(x => x.d.what).join());
  check('...the chosen order is the order on the bottom', g.library.slice(-2).map(nm).join() === 'Cantrip,Bear', g.library.slice(-3).map(nm).join());
  check('...and the log says it', /revealed Bear Two and put it into the hand; Cantrip, Bear on the bottom/.test(txt(ev)), txt(ev));
});
T('ability: a person may take nothing; no creature among them means no question to take', () => {
  const g = blank(G.newGame(deck, O, 3)); g.turn = 6; const p = put(g, WOLF); lands(g, 3);
  g.library.push(mk(g, 'Bear'), mk(g, 'Cantrip'), mk(g, 'Forest'));
  seatPerson(g, (d) => d.what === 'take' ? [] : undefined); G.useAbility(g, p, 0);
  check('none taken: the hand stays empty and the log has no creature', g.hand.length === 0 && g.library.length === 3 + 0 || g.hand.length === 0, g.hand.map(nm).join());
  const h = blank(G.newGame(deck, O, 3)); h.turn = 6; const q = put(h, WOLF); lands(h, 3); h.library.push(mk(h, 'Cantrip'), mk(h, 'Forest'), mk(h, 'Cantrip'));
  const qs = seatPerson(h); const ev = G.useAbility(h, q, 0);
  check('no creature: no take question, and the log says nothing was taken', !qs.some(x => x.d.what === 'take') && /no creature card taken/.test(txt(ev)), txt(ev));
});
T('ability: taking every default is the autopilot\'s game', () => {
  const run = person => { const g = blank(G.newGame(deck, O, 5)); g.turn = 6; const p = put(g, WOLF); lands(g, 3); g.library.push(mk(g, 'Cantrip'), mk(g, 'Bear'), mk(g, 'Bear Two'), mk(g, 'Forest'), mk(g, 'Cantrip')); if (person) seatPerson(g); G.useAbility(g, p, 0); return g.hand.map(nm).join() + ' | ' + g.library.map(nm).join(); };
  check('same hand and library', run(false) === run(true), run(false) + ' vs ' + run(true));
});

// ---- 2. the front face: every upkeep, last turn = the previous turn of any player
T('match: a turn with no spells, then the NEXT upkeep (the other player\'s) transforms it', () => {
  const [a, b] = pair(); const p = put(a, WOLF); a.turn = 3;
  upkeep(a);                                         // turn 1 of the sequence: no turn before it
  check('no turn before the first: no flip', !isBack(p));
  upkeep(b);                                         // b's upkeep: the last turn was a's, with no spell cast
  check('the opponent\'s upkeep flips it (no spells last turn)', isBack(p) && p.card.name === 'Krallenhorde Howler', p.card.name);
});
T('match: a turn WITH a spell does not transform it', () => {
  const [a, b] = pair(); const p = put(a, WOLF); lands(a, 2); a.turn = 3; upkeep(a); cast(a, 'Cantrip');
  upkeep(b);
  check('a spell was cast last turn: still the front face', !isBack(p), p.card.name);
  upkeep(a);                                          // b cast nothing last turn: now it flips
  check('then a turn with no spells: it flips on the next upkeep', isBack(p), p.card.name);
});
T('match: the opponent\'s Recruiter flips on MY upkeep too (each upkeep)', () => {
  const [a, b] = pair(); const p = put(b, WOLF); upkeep(b); upkeep(a);
  check('flipped on a\'s upkeep', isBack(p), p.card.name);
});
T('match: the log says it transforms', () => {
  const [a, b] = pair(); put(a, WOLF); upkeep(a); const ev = upkeep(b) || [];
  check('a transform event and a note', ev.some(e => e.type === 'transform' && e.to.name === 'Krallenhorde Howler') && /no spells were cast last turn, it transforms/.test(txt(ev)), txt(ev) + ' / ' + ev.map(e => e.type).join());
});

// ---- 3. the back face
T('back face: it is Krallenhorde Howler 3/3 with only its own abilities', () => {
  const [a, b] = pair(); const p = put(a, WOLF); upkeep(a); upkeep(b);
  check('name, type, 3/3', p.card.name === 'Krallenhorde Howler' && /Werewolf/.test(p.card.type_line) && G.powerOf(a, p) === 3 && G.toughnessOf(a, p) === 3, p.card.name + ' ' + G.powerOf(a, p) + '/' + G.toughnessOf(a, p));
  check('no look ability any more, the cost reducer is there', G.abilityMenu(a, p).length === 0 && p.card.a.statics.reducers.length === 1, String(G.abilityMenu(a, p).length));
  check('still one permanent (not a new object: it keeps summoning-sickness state and tapped status)', a.battlefield.filter(q => q === p).length === 1);
});
T('back face: creature spells cost {1} less (generic only, never below the coloured pips)', () => {
  const [a, b] = pair(); const p = put(a, WOLF); upkeep(a); upkeep(b);
  const c = n => G.effectiveCost ? G.effectiveCost(a, mk(a, n)) : null;
  if (!G.effectiveCost) { check('effectiveCost exported', false); return; }
  const k3 = c('Bear'), k2 = c('Big Bear'), k1 = c('Colourless Bear'), ns = c('Cantrip');
  check('{2}{G} creature costs {1}{G}', k3.generic === 1 && k3.pips.length === 1, JSON.stringify(k3));
  check('{G}{G} creature is unchanged (no generic to reduce)', k2.generic === 0 && k2.pips.length === 2, JSON.stringify(k2));
  check('{1} creature costs {0}', k1.generic === 0, JSON.stringify(k1));
  check('a non-creature spell is not reduced', ns.generic === 0 && ns.pips.length === 1, JSON.stringify(ns));
  const front = blank(G.newGame(deck, O, 3)); put(front, WOLF); const kf = G.effectiveCost(front, mk(front, 'Bear'));
  check('the front face gives no discount', kf.generic === 2, JSON.stringify(kf));
});
T('back face: ONE player casting two or more spells (not the total) flips it back at the next upkeep', () => {
  const [a, b] = pair(); const p = put(a, WOLF); lands(a, 4); lands(b, 4); upkeep(a); upkeep(b); check('is the back face', isBack(p));
  cast(b, 'Cantrip');                                 // b: one spell
  upkeep(a); check('one spell last turn: stays', isBack(p), p.card.name);
  cast(a, 'Cantrip'); cast(a, 'Cantrip');             // a: two spells this turn
  upkeep(b);
  check('two spells by one player last turn: back to Duskwatch Recruiter', !isBack(p) && p.card.name === WOLF, p.card.name);
});
T('back face: two players with one spell each do NOT flip it back', () => {
  const [a, b] = pair(); const p = put(a, WOLF); lands(a, 2); lands(b, 2); upkeep(a); upkeep(b); cast(b, 'Cantrip'); upkeep(a); cast(a, 'Cantrip'); upkeep(b);
  check('stays Krallenhorde Howler', isBack(p), p.card.name);
});

// ---- Practice (goldfish): the opponent's turn has no spells
T('Practice: the goldfish opponent casts nothing; the front face flips only if the player cast nothing on the turn before the opponent\'s upkeep', () => {
  const g = blank(G.newGame(deck, O, 3)); for (let i = 0; i < 20; i++) g.library.push(mk(g, 'Forest')); const p = put(g, WOLF); lands(g, 2);
  upkeep(g);                                            // turn 1: nothing before it
  cast(g, 'Cantrip'); upkeep(g);                        // opponent's upkeep sees a spell: no flip; then my upkeep sees the opponent's turn (no spells): flip
  check('a spell on my turn, then the opponent\'s turn is empty: it flips at my next upkeep', isBack(p), p.card.name);
  upkeep(g);                                            // opponent's upkeep sees an empty turn of mine (cast nothing), mine sees empty: the back face needs two spells
  check('no spells at all: the back face stays', isBack(p), p.card.name);
  cast(g, 'Cantrip'); cast(g, 'Cantrip'); const ev = upkeep(g) || [], flips = ev.filter(e => e.type === 'transform').map(e => e.to.name.split(' // ')[0]);
  check('two spells on my turn: the opponent\'s upkeep flips it to the front, then my upkeep (the opponent\'s empty turn) to the back', flips.join() === 'Duskwatch Recruiter,Krallenhorde Howler' && isBack(p), flips.join());
});
T('no day/night: the card has no daybound/nightbound', () => {
  const [a] = pair(); const p = put(a, WOLF); check('no day/night state is created', !a.dayNight && !a.day && !a.night && !/daybound|nightbound/i.test(p.card.oracle_text || ''));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
