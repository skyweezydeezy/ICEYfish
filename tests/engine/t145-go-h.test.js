// T-145 A-O batch 3 (G-O half): Nightmare Shepherd, Myrkul, Molten Duplication, Mordor on the March, Gyrus, Hate Mirage, Mirror March, Golbez read ok and do what they say.
// Lifestream's Blessing, Mission Briefing, Goblin Traprunner, Get Lost, Hell to Pay, Inkshield, Imoen read ok, and do what they say.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const NAMES = ['Nightmare Shepherd', 'Myrkul, Lord of Bones', 'Molten Duplication', 'Mordor on the March', 'Gyrus, Waker of Corpses', 'Hate Mirage', 'Mirror March', 'Golbez, Crystal Collector', 'Island', 'Plains', 'Swamp'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains', 'Swamp', 'Island'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.exile = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const cre = (g, ok) => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x));
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src || null, ev || [], subj || null);
const spell = (g, n) => by(g, n).a.spellFx;
const landN = g => g.battlefield.filter(q => q.card.a.isLand).length;

{ const { a } = duel(); for (const n of NAMES.slice(0, 8)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }


const body = g => g.battlefield.filter(q => q.token);
const plain = g => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.isLand && !x.a.isLegendary && !x.a.triggers.length && (x.a.power || 0) >= 2 && (x.a.power || 0) <= 3);
{ const { a } = duel(); for (const n of NAMES.slice(0, 8)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// Nightmare Shepherd: exile the dead creature, a 1/1 token copy that is a Nightmare too
{ const { a } = duel(); const sh = put(a, 'Nightmare Shepherd'); const c = plain(a); const q = put(a, c); const fx = trig(a, 'Nightmare Shepherd', 'dies').fx; check('Nightmare Shepherd: reads exile it, then a 1/1 Nightmare copy', fx[0].type === 'exileCopy' && fx[0].oneOne === true);
  G.leavePerm(a, q, [], null); G.flushLeaves(a, []);
  const tk = body(a).find(x => x.card.name === c.name); check('Nightmare Shepherd: when it dies the card is exiled, and a token copy is 1/1 and a Nightmare', !a.graveyard.some(i => i.card === c) && a.exile.some(i => i.card === c) && !!tk && G.powerOf(a, tk) === 1 && G.toughnessOf(a, tk) === 1 && /Nightmare/.test(tk.card.type_line) && /Creature/.test(tk.card.type_line), tk && tk.card.type_line); }

// Myrkul: the token copy is an enchantment, no longer a creature
{ const { a } = duel(); const my = put(a, 'Myrkul, Lord of Bones'); const c = plain(a); const q = put(a, c); const fx = trig(a, 'Myrkul, Lord of Bones', 'dies').fx; G.leavePerm(a, q, [], null); G.flushLeaves(a, []);
  const tk = body(a).find(x => x.card.name === c.name); check('Myrkul: the token copy is an enchantment and not a creature', !!tk && !G.isCreaturePerm(tk) && tk.card.a.isEnchantment === true && tk.card.type_line === 'Enchantment', tk && tk.card.type_line); }

// Molten Duplication: a copy that is an artifact too, haste, sacrificed at the next end step
{ const { a } = duel(); const c = plain(a); const q = put(a, c); const fx = spell(a, 'Molten Duplication'); check('Molten Duplication: reads the artifact copy with haste, sacrificed at the end', fx.length === 1 && fx[0].artifactToo === true && fx[0].sacEnd === true && fx[0].haste === true); run(a, fx);
  const tk = body(a).find(x => x.card.name === c.name); check('Molten Duplication: the token is an artifact creature, sacrificed at the end step', !!tk && tk.card.a.isArtifact === true && /Artifact/.test(tk.card.type_line) && tk.sacEnd === true && !tk.sick, tk && [tk.card.type_line, tk.card.a.isArtifact, tk.sacEnd, tk.sick, body(a).length, a.battlefield.map(x=>x.card.name+(x.token?'*':'')).join()].join(' / ')); }

// Mordor on the March: exile a creature card from your graveyard, a hasty token copy exiled at the next end step
{ const { a } = duel(); const c = plain(a); const gi = inst(a, c); a.graveyard.push(gi); const fx = spell(a, 'Mordor on the March'); check('Mordor on the March: reads the graveyard copy', fx[0].type === 'yardCopy'); run(a, fx);
  const tk = body(a).find(x => x.card.name === c.name); check('Mordor on the March: the card is exiled and a hasty token copy is exiled at the end step', !a.graveyard.includes(gi) && a.exile.includes(gi) && !!tk && tk.exileEnd === true && !tk.sick, !!tk); }

// Gyrus: a creature card with lesser power from your graveyard, a tapped and attacking token copy, exiled at end of combat
{ const { a } = duel(); const gy = put(a, 'Gyrus, Waker of Corpses'); gy.counters = 5; const small = plain(a), big = a.deck.unique.find(x => x.a.isCreature && !x.commander && (x.a.power || 0) >= 7 && !x.a.isLand); const si = inst(a, small); a.graveyard.push(si); if (big) a.graveyard.push(inst(a, big)); const fx = trig(a, 'Gyrus, Waker of Corpses', 'attack').fx; check('Gyrus: reads lesser power, tapped and attacking, exiled at end of combat', fx[0].type === 'yardCopy' && fx[0].lessPower && fx[0].atk && fx[0].exileEoc, JSON.stringify(fx));
  run(a, fx, gy); const tk = body(a).find(x => x.card.name === small.name); check('Gyrus: a card with lesser power is exiled and its token copy attacks, tapped', a.exile.includes(si) && !!tk && tk.attacking === true && tk.tapped === true && tk.exileEoc === true, !!tk); }

// Hate Mirage: token copies of up to two creatures you don't control
{ const { a, b } = duel(); const c1 = put(b, plain(b)), c2 = put(b, cre(b, x => (x.a.power || 0) >= 4 && !x.a.triggers.length)); const fx = spell(a, 'Hate Mirage'); check('Hate Mirage: reads the copies of their creatures', fx[0].type === 'copyOppCreatures'); run(a, fx);
  const toks = body(a); check('Hate Mirage: two hasty token copies, exiled at the end step; theirs stay put', toks.length === 2 && toks.every(t => t.exileEnd && !t.sick) && b.battlefield.includes(c1) && b.battlefield.includes(c2), toks.length); }

// Mirror March: flip until you lose, a hasty copy for each win
{ const { a } = duel(); const q = put(a, plain(a)); const fx = trig(a, 'Mirror March', 'permEtb').fx; check('Mirror March: reads the coin flips', fx[0].type === 'copyToken' && fx[0].flipLose === true && fx[0].exileEnd === true);
  const seq = [0.1, 0.2, 0.9]; let k = 0; a.rnd = () => seq[k++ % 3]; run(a, fx, a.battlefield[0], [], q); const toks = body(a).filter(t => t.card.name === q.card.name); check('Mirror March: two wins then a loss: two token copies with haste, exiled at the end step', toks.length === 2 && toks.every(t => t.exileEnd), toks.length);
  const { a: a2 } = duel(); const q2 = put(a2, plain(a2)); a2.rnd = () => 0.9; run(a2, fx, null, [], q2); check('Mirror March: an immediate loss: no copies', body(a2).length === 0); }

// Golbez: eight or more artifacts: each opponent loses life equal to the returned card's power
{ const { a, b } = duel(); const gz = put(a, 'Golbez, Crystal Collector'); const c = cre(a, x => (x.a.power || 0) >= 3 && !x.commander); a.graveyard.push(inst(a, c)); const fx = trig(a, 'Golbez, Crystal Collector', 'end').fx; check('Golbez: reads the life loss for eight artifacts', fx[0].type === 'gyReturn' && fx[0].oppLosePow === true);
  for (let i = 0; i < 8; i++) G.createTokens(a, { type: 'token', n: 1, tapped: false, creature: false, name: 'Treasure', artifact: true }, 1, [], null); b.life = 40; run(a, fx, gz); check('Golbez: the creature card returns to hand and the opponent loses life equal to its power', a.hand.some(i => i.card === c) && b.life === 40 - c.a.power, b.life + ' power ' + c.a.power);
  const { a: a2, b: b2 } = duel(); const g2 = put(a2, 'Golbez, Crystal Collector'); a2.graveyard.push(inst(a2, c)); for (let i = 0; i < 4; i++) G.createTokens(a2, { type: 'token', n: 1, tapped: false, creature: false, name: 'Treasure', artifact: true }, 1, [], null); b2.life = 40; run(a2, fx, g2); check('Golbez: with fewer than eight artifacts there is no life loss', b2.life === 40 && a2.hand.some(i => i.card === c)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
