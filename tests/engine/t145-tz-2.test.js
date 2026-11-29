// T-145 CT37 batch 2 (T-Z, digits): Tivash, Twisted Riddlekeeper, Thousand-Faced Shadow, Toph, The Balrog of Moria, The Last Ronin's Technique read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Tivash, Gloom Summoner', 'Twisted Riddlekeeper', 'Thousand-Faced Shadow', 'Toph, Hardheaded Teacher', 'The Balrog of Moria', "The Last Ronin's Technique"];
const EXTRA = ['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Birds of Paradise', 'Sol Ring', 'Command Tower', 'Lightning Bolt', 'Island'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral' && r.status !== 'ignored' && !r.back && !/^When you cycle /.test(r.text));          // "When you cycle ~" (Balrog): a person cycles it from the hand, the autopilot never cycles: left as it is
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const lands = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
for (const n of NAMES) check(n + ': every line ok or neutral (Emerge stays "in development")', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
// Tivash
{ const g = mkG(); g.life = 40; g.lifeGainedThisTurn = 6; const t = put(g, 'Tivash, Gloom Summoner'); G.applyEffects(g, trig('Tivash, Gloom Summoner', 'end').fx, t, [], null); const d = g.battlefield.find(q => q.token);
  check('Tivash: gained 6 life, pays 6 life for a 6/6 flying black Demon', g.life === 34 && d && d.card.power == 6 && d.card.toughness == 6 && /Demon/.test(d.card.type_line || d.card.name), 'life ' + g.life + ' ' + (d && d.card.name + ' ' + d.card.power + '/' + d.card.toughness)); }
{ const g = mkG(); g.life = 8; g.lifeGainedThisTurn = 6; const t = put(g, 'Tivash, Gloom Summoner'); G.applyEffects(g, trig('Tivash, Gloom Summoner', 'end').fx, t, [], null);
  check('Tivash: at 8 life it does not pay 6 (declines the optional cost)', g.life === 8 && !g.battlefield.some(q => q.token)); }
check('Tivash: the trigger needs life gained this turn', trig('Tivash, Gloom Summoner', 'end').cond && trig('Tivash, Gloom Summoner', 'end').cond.kind === 'lifeGained');
// Twisted Riddlekeeper
{ const [g, b] = mirror(); const a = put(b, 'Serra Angel'), e = put(b, 'Llanowar Elves'), f = put(b, 'Birds of Paradise'); G.applyEffects(g, trig('Twisted Riddlekeeper', 'selfcast').fx, null, [], null);
  const hit = [a, e, f].filter(q => q.tapped && q.stun === 1); check('Twisted Riddlekeeper: two of their permanents tapped with a stun counter each (the Angel is one), not three', hit.length === 2 && hit.includes(a), hit.length); }
{ const g = mkG(); G.applyEffects(g, trig('Twisted Riddlekeeper', 'selfcast').fx, null, [], null); check('Twisted Riddlekeeper: goldfish (no opponent) does nothing and does not throw', true); }
// Thousand-Faced Shadow
{ const g = mkG(); const a = put(g, 'Serra Angel'); a.attacking = true; a.tapped = true; const s = put(g, 'Thousand-Faced Shadow'); s.attacking = true; s.tapped = true;
  const n0 = g.battlefield.length; G.applyEffects(g, trig('Thousand-Faced Shadow', 'etb').fx, s, [], null); const tk = g.battlefield.filter(q => q.token);
  check('Thousand-Faced Shadow attacking: a token copy of the OTHER attacker (Serra Angel), tapped and attacking', tk.length === 1 && tk[0].card.name === 'Serra Angel' && tk[0].attacking && tk[0].tapped, tk.map(q => q.card.name)); }
check('Thousand-Faced Shadow: the trigger is conditioned on the Shadow itself attacking', trig('Thousand-Faced Shadow', 'etb').cond && trig('Thousand-Faced Shadow', 'etb').cond.kind === 'selfAttacking');
{ const g = mkG(); const a = put(g, 'Serra Angel'); a.attacking = true; const s = put(g, 'Thousand-Faced Shadow'); check('Thousand-Faced Shadow entering normally (not attacking) while another creature attacks: no token', !g.battlefield.some(q => q.token)); }
// Toph
{ const g = mkG(); lands(g, 2); g.lastCast = { card: by('Lightning Bolt') }; G.applyEffects(g, trig('Toph, Hardheaded Teacher', 'cast').fx, null, [], null); const eb = g.battlefield.find(q => q.counters > 0);
  check('Toph: a normal spell earthbends 1 (one +1/+1 counter)', eb && eb.counters === 1, eb && eb.counters); }
{ const g = mkG(); lands(g, 2); g.lastCast = { card: Object.assign({}, by('Lightning Bolt'), { type_line: 'Sorcery — Lesson' }) }; G.applyEffects(g, trig('Toph, Hardheaded Teacher', 'cast').fx, null, [], null); const eb = g.battlefield.find(q => q.counters > 0);
  check('Toph: a Lesson spell puts one additional +1/+1 counter (2 total)', eb && eb.counters === 2, eb && eb.counters); }
// Balrog
{ const [g, b] = mirror(); const bal = put(g, 'The Balrog of Moria'), big = put(b, 'Serra Angel'), small = put(b, 'Llanowar Elves'); G.leavePerm(g, bal, [], 'graveyard');
  check('The Balrog of Moria dies: it is exiled and the best creature the opponent controls is exiled', !b.battlefield.includes(big) && b.battlefield.includes(small) && g.exile.some(i => i.card.name === 'The Balrog of Moria') && !g.graveyard.some(i => i.card.name === 'The Balrog of Moria'), 'opp has ' + b.battlefield.map(q => q.card.name)); }
{ const [g, b] = mirror(); const bal = put(g, 'The Balrog of Moria'); G.leavePerm(g, bal, [], 'graveyard'); check('The Balrog of Moria dies with no opposing creature: not exiled (stays in the graveyard)', g.graveyard.some(i => i.card.name === 'The Balrog of Moria') && !g.exile.some(i => i.card.name === 'The Balrog of Moria')); }
// The Last Ronin's Technique
{ const t = by("The Last Ronin's Technique"); check("The Last Ronin's Technique: three 1/1 Ninja Turtle Spirit tokens, the sneak sentence is read", t.a.spellFx.some(f => f.type === 'token' && f.n === 3) && !bad("The Last Ronin's Technique").length); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
