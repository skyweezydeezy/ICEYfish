// T-145 part D batch 8 (P-R, CT-PZ3): opponent choices and mill lines on the vote machinery: Rakdos Patron of Chaos, Palantir of Orthanc,
// Realms Uncharted, Profane Transfusion, Rise of the Witch-king, Reflector Mage, Predict, Revival Experiment, Ripples of Undeath.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js');
const DIR = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Rakdos, Patron of Chaos', 'Palantír of Orthanc', 'Realms Uncharted', 'Profane Transfusion', 'Rise of the Witch-king', 'Reflector Mage', 'Predict', 'Revival Experiment', 'Ripples of Undeath'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Sol Ring', 'Vampire Nighthawk']).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const pod = () => { const gs = [mkG(), mkG(), mkG()]; G.linkPod(gs, ['you', 'B', 'C']); return gs; };
const libLands = (p, n, name) => { for (let i = 0; i < n; i++) p.library.unshift(inst(p, name || 'Forest')); };
const fx = n => by(n).a.spellFx;
const cast = (g, n) => { g.lastCast = inst(g, n); const ev = []; G.applyEffects(g, fx(n), null, ev, null); return ev; };
const voter = (g, answer) => { g.asked = []; g.ask = (gg, d) => { if (d.kind !== 'vote') return undefined; gg.asked.push(d); return typeof answer === 'function' ? answer(d) : answer; }; };
const bfNames = (g, n) => g.battlefield.filter(q => q.card.name === n).length;

const lifeLeft = g => (g.opts.oppLife || 40) - (g.damage || 0);
const trigFx = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind)).fx;
const runTrig = (g, n, kind, perm) => { const ev = []; G.applyEffects(g, trigFx(n, kind), perm, ev, null); return ev; };
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));

// ---- Rakdos, Patron of Chaos
{ const [g, b] = mirror(); const rk = put(g, 'Rakdos, Patron of Chaos'); const e = put(b, 'Llanowar Elves'), s = put(b, 'Sol Ring'); const h = g.hand.length; runTrig(g, 'Rakdos, Patron of Chaos', 'end', rk);
  check('Rakdos: an opponent whose two cheapest permanents are worth 2 sacrifices both (no cards for you)', !b.battlefield.includes(e) && !b.battlefield.includes(s) && g.hand.length === h, 'bf ' + b.battlefield.length + ' hand ' + (g.hand.length - h)); }
{ const [g, b] = mirror(); const rk = put(g, 'Rakdos, Patron of Chaos'); const a1 = put(b, 'Serra Angel'), a2 = put(b, 'Serra Angel'); const h = g.hand.length; g.library = g.library.slice(0, 30); runTrig(g, 'Rakdos, Patron of Chaos', 'end', rk);
  check('Rakdos: an opponent with two 5-mana permanents keeps them: you draw two cards', b.battlefield.includes(a1) && b.battlefield.includes(a2) && g.hand.length === h + 2, 'hand ' + (g.hand.length - h)); }
{ const [g, b] = mirror(); const rk = put(g, 'Rakdos, Patron of Chaos'); put(b, 'Llanowar Elves'); put(b, 'Sol Ring'); voter(b, 'draw'); b.ask = (gg, d) => d.kind === 'vote' ? 'draw' : undefined; const h = g.hand.length; runTrig(g, 'Rakdos, Patron of Chaos', 'end', rk);
  check('Rakdos: a seated opponent chooses not to sacrifice: you draw two and its permanents stay', g.hand.length === h + 2 && b.battlefield.length === 2); }
{ const [g, b] = mirror(); const rk = put(g, 'Rakdos, Patron of Chaos'); const e = put(b, 'Llanowar Elves'), s = put(b, 'Sol Ring'), n = put(b, 'Vampire Nighthawk'); b.ask = (gg, d) => d.kind === 'vote' ? 'sacrifice' : d.kind === 'sacrifice' ? d.options.find(q => q.card.name === 'Vampire Nighthawk') || d.options[0] : undefined; runTrig(g, 'Rakdos, Patron of Chaos', 'end', rk);
  check('Rakdos: a seated opponent chooses WHICH two to sacrifice (the Nighthawk and one other)', !b.battlefield.includes(n) && b.battlefield.length === 1, b.battlefield.map(q => q.card.name)); }
{ const g = mkG(); const rk = put(g, 'Rakdos, Patron of Chaos'); const h = g.hand.length; runTrig(g, 'Rakdos, Patron of Chaos', 'end', rk); check('Rakdos, solo goldfish: no permanents to give up, you draw two', g.hand.length === h + 2); }

// ---- Palantir of Orthanc
{ const [g, b] = mirror(); const pal = put(g, 'Palantír of Orthanc'); pal.other = { influence: 2 }; g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Sol Ring')); const l = b.life; runTrig(g, 'Palantír of Orthanc', 'end', pal);
  check('Palantir: 3 influence counters and a library of 1-mana cards: expected loss 3 is not over 3, so the opponent lets you mill three: 3 Sol Rings milled and it loses 3 life', pal.other.influence === 3 && g.graveyard.length === 3 && b.life === l - 3 && g.hand.length === 0, 'inf ' + pal.other.influence + ' yard ' + g.graveyard.length + ' life ' + (b.life - l)); }
{ const [g, b] = mirror(); const pal = put(g, 'Palantír of Orthanc'); pal.other = { influence: 2 }; g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Serra Angel')); const l = b.life; runTrig(g, 'Palantír of Orthanc', 'end', pal);
  check('Palantir: a library of 5-mana cards: the opponent lets you draw a card instead (nothing milled, no life lost)', g.hand.length >= 1 && g.graveyard.length === 0 && b.life === l, 'hand ' + g.hand.length); }
{ const [g, b] = mirror(); const pal = put(g, 'Palantír of Orthanc'); g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Forest')); b.ask = (gg, d) => d.kind === 'vote' ? 'draw' : undefined; runTrig(g, 'Palantír of Orthanc', 'end', pal);
  check('Palantir: a seated opponent chooses "have them draw": you draw, nothing is milled', g.hand.length === 1 && g.graveyard.length === 0); }
{ const g = mkG(); const pal = put(g, 'Palantír of Orthanc'); g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Sol Ring')); pal.other = { influence: 2 }; runTrig(g, 'Palantír of Orthanc', 'end', pal);
  check('Palantir, solo goldfish: the notional opponent mills three and loses 3 life (life left 37)', g.graveyard.length === 3 && lifeLeft(g) === 37, 'left ' + lifeLeft(g)); }

// ---- Realms Uncharted
const lnames = [...new Set(deck.unique.filter(c => c.a.isLand).map(c => c.name))].slice(0, 4);
{ const [g, b] = mirror(); g.library = []; for (let k = 0; k < 2; k++) for (const n of lnames) g.library.push(inst(g, n)); const total = g.library.length; cast(g, 'Realms Uncharted');
  check('Realms Uncharted: four lands with different names found; two go to the graveyard (the opponent picks), two to your hand, and your library shrinks by four', lnames.length < 4 || (g.graveyard.length === 2 && g.hand.length === 2 && g.library.length === total - 4 && new Set(g.graveyard.concat(g.hand).map(i => i.card.name)).size === 4), 'yard ' + g.graveyard.length + ' hand ' + g.hand.length + ' names ' + lnames.length); }
{ const [g, b] = mirror(); g.library = []; for (const n of lnames) g.library.push(inst(g, n)); b.ask = (gg, d) => d.kind === 'vote' ? d.options.find(i => i.card.name === lnames[lnames.length - 1]) || d.options[0] : undefined; cast(g, 'Realms Uncharted');
  check('Realms Uncharted: a seated opponent chooses the cards for your graveyard (it was asked twice)', g.graveyard.some(i => i.card.name === lnames[lnames.length - 1]) && g.graveyard.length === 2, g.graveyard.map(i => i.card.name)); }
{ const g = mkG(); g.library = []; for (const n of lnames) g.library.push(inst(g, n)); cast(g, 'Realms Uncharted'); check('Realms Uncharted, solo goldfish: two lands to the graveyard, two to your hand', g.graveyard.length === 2 && g.hand.length === 2); }

// ---- Profane Transfusion
{ const [g, b] = mirror(); g.life = 10; b.life = 30; cast(g, 'Profane Transfusion'); const h = g.battlefield.find(q => q.card.name === 'Horror' || (q.token && /Horror/.test(q.card.type_line || '')));
  check('Profane Transfusion: you (10) and the opponent (30) exchange life totals and you get a 20/20 Horror', g.life === 30 && b.life === 10 && h && G.powerOf(g, h) === 20, 'life ' + g.life + '/' + b.life + ' horror ' + (h && G.powerOf(g, h))); }
{ const [g, b, c] = pod(); g.life = 10; b.life = 25; c.life = 40; cast(g, 'Profane Transfusion'); check('Profane Transfusion in a pod: you take the life total of the player with the most life (40) and give them yours', g.life === 40 && c.life === 10 && b.life === 25); }
{ const g = mkG(); g.life = 10; cast(g, 'Profane Transfusion'); check('Profane Transfusion, solo goldfish: your life becomes the opponent\'s life left (40) and its life left becomes 10', g.life === 40 && lifeLeft(g) === 10, g.life + '/' + lifeLeft(g)); }

// ---- Rise of the Witch-king
{ const [g, b] = mirror(); const mine = put(g, 'Llanowar Elves'), theirs = put(b, 'Serra Angel'); g.graveyard = [inst(g, 'Vampire Nighthawk'), inst(g, 'Sol Ring')]; cast(g, 'Rise of the Witch-king');
  const back = g.battlefield.filter(q => /Vampire Nighthawk|Sol Ring/.test(q.card.name));
  check('Rise of the Witch-king: each player sacrifices a creature, and because you did, another permanent card from your graveyard returns to the battlefield (not the Elves)', !g.battlefield.includes(mine) && !b.battlefield.includes(theirs) && back.length === 1 && g.graveyard.some(i => i.card.name === 'Llanowar Elves'), 'bf ' + g.battlefield.map(q => q.card.name) + ' yard ' + g.graveyard.map(i => i.card.name)); }
{ const [g, b] = mirror(); const theirs = put(b, 'Serra Angel'); g.graveyard = [inst(g, 'Vampire Nighthawk')]; cast(g, 'Rise of the Witch-king'); check('Rise of the Witch-king: you have no creature to sacrifice: nothing returns (the opponent still sacrifices)', !b.battlefield.includes(theirs) && g.battlefield.length === 0 && g.graveyard.length === 1); }
{ const [g, b, c] = pod(); put(g, 'Llanowar Elves'); const x = put(b, 'Serra Angel'), y = put(c, 'Vampire Nighthawk'); cast(g, 'Rise of the Witch-king'); check('Rise of the Witch-king in a pod: EACH other player sacrifices a creature', !b.battlefield.includes(x) && !c.battlefield.includes(y)); }

// ---- Reflector Mage
{ const [g, b] = mirror(); const ang = put(b, 'Serra Angel'); const t = by('Reflector Mage').a.triggers.find(x => x.kinds.includes('etb'));
  const rm = put(g, 'Reflector Mage');
  check('Reflector Mage: entering returns their creature to its owner\'s hand', !b.battlefield.includes(ang) && b.hand.some(i => i.card.name === 'Serra Angel'), 'hand ' + b.hand.map(i => i.card.name));
  const sa = b.hand.find(i => i.card.name === 'Serra Angel');
  check('Reflector Mage: its owner can\'t cast spells with that name until the Mage\'s controller\'s next turn', G.castBlocked(b, sa) === true && !G.castBlocked(b, inst(b, 'Llanowar Elves')), 'blocked ' + G.castBlocked(b, sa));
  g.turn++; check('Reflector Mage: on the controller\'s next turn the ban ends', G.castBlocked(b, sa) === false); }

// ---- Predict
{ const g = mkG(); g.library = [inst(g, 'Sol Ring'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring'), inst(g, 'Serra Angel')]; cast(g, 'Predict'); check('Predict: you name Sol Ring (most copies) and mill a Sol Ring: draw two cards (the next card is a Sol Ring too, then the Angel)', g.graveyard.length === 1 && g.graveyard[0].card.name === 'Sol Ring' && g.hand.length === 2, 'yard ' + g.graveyard.map(i => i.card.name) + ' hand ' + g.hand.length); }
{ const g = mkG(); g.library = [inst(g, 'Serra Angel'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring')]; cast(g, 'Predict'); check('Predict: the milled card is the Angel, not the named Sol Ring: you draw ONE card (a Sol Ring)', g.graveyard.length === 1 && g.graveyard[0].card.name === 'Serra Angel' && g.hand.length === 1, 'hand ' + g.hand.length); }
{ const g = mkG(); g.library = [inst(g, 'Serra Angel'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring'), inst(g, 'Sol Ring')]; g.ask = (gg, d) => { if (d.kind !== 'vote') return undefined; gg.q = d; return 'Serra Angel'; }; cast(g, 'Predict'); check('Predict: a person names Serra Angel (asked with the library\'s names): it is milled, so two cards', g.q && g.q.options.includes('Sol Ring') && g.hand.length === 2, g.q && g.q.options); }

// ---- Revival Experiment
{ const g = mkG(); g.life = 40; g.graveyard = [inst(g, 'Serra Angel'), inst(g, 'Sol Ring'), inst(g, 'Forest')]; cast(g, 'Revival Experiment');
  check('Revival Experiment: one card of each type back (the artifact, the creature, the land) and you lose 9 life', ['Serra Angel', 'Sol Ring', 'Forest'].every(n => bfNames(g, n) === 1) && g.graveyard.length === 0 && g.life === 31, 'life ' + g.life + ' bf ' + g.battlefield.map(q => q.card.name)); }
{ const g = mkG(); g.life = 14; g.graveyard = [inst(g, 'Serra Angel'), inst(g, 'Sol Ring'), inst(g, 'Forest')]; cast(g, 'Revival Experiment'); check('Revival Experiment at 14 life: the autopilot returns one card only (it keeps its life above 8): you lose 3', g.battlefield.length === 1 && g.life === 11, 'life ' + g.life + ' n ' + g.battlefield.length); }
{ check('Revival Experiment: the spell is exiled', by('Revival Experiment').a.selfExile === true); }
{ const g = mkG(); g.life = 40; g.graveyard = [inst(g, 'Serra Angel'), inst(g, 'Sol Ring'), inst(g, 'Forest')]; g.ask = (gg, d) => d.kind === 'target' && d.what === 'graveyard' ? (d.options.some(i => i.card.name === 'Forest') ? null : d.def) : undefined; cast(g, 'Revival Experiment'); check('Revival Experiment: a person may decline a type (the land): two cards return, 6 life lost', bfNames(g, 'Forest') === 0 && bfNames(g, 'Serra Angel') === 1 && g.life === 34, 'life ' + g.life); }

// ---- Ripples of Undeath
{ const g = mkG(); for (let i = 0; i < 4; i++) put(g, 'Forest'); g.life = 40; g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, i === 0 ? 'Serra Angel' : 'Sol Ring')); const rp = put(g, 'Ripples of Undeath'); runTrig(g, 'Ripples of Undeath', 'main', rp);
  check('Ripples of Undeath: mill three, pay {1} and 3 life, one of the three to your hand (two stay in the graveyard)', g.graveyard.length === 2 && g.hand.length === 1 && g.life === 37, 'yard ' + g.graveyard.length + ' hand ' + g.hand.length + ' life ' + g.life); }
{ const g = mkG(); for (let i = 0; i < 4; i++) put(g, 'Forest'); g.life = 10; g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Sol Ring')); const rp = put(g, 'Ripples of Undeath'); runTrig(g, 'Ripples of Undeath', 'main', rp);
  check('Ripples of Undeath at 10 life: the autopilot does not pay: three cards milled, none in hand, life unchanged', g.graveyard.length === 3 && g.hand.length === 0 && g.life === 10); }
{ const g = mkG(); for (let i = 0; i < 4; i++) put(g, 'Forest'); g.life = 40; g.library = []; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Sol Ring')); const rp = put(g, 'Ripples of Undeath'); g.ask = (gg, d) => d.kind === 'protect' ? null : undefined; runTrig(g, 'Ripples of Undeath', 'main', rp);
  check('Ripples of Undeath: a person declines to pay: nothing to hand, no life paid', g.graveyard.length === 3 && g.hand.length === 0 && g.life === 40); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
