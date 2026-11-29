// T-145 part C, go3 (Card teaching 19): the extra-combat group (Karlach, Godo, Grim Reaper's Sprint), Haste Magic ("until your next end step"), and "the second time this ability has resolved this turn" (Ms. Bumbleflower, Nissa, Resurgent Animist).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const SAM = card('Homebrew Samurai', 'Creature — Human Samurai', '', { mana_cost: '{1}{W}', cmc: 2, power: '2', toughness: '2', colors: ['W'] });
const ELF = card('Homebrew Elf', 'Creature — Elf', '', { mana_cost: '{G}', cmc: 1, power: '1', toughness: '1', colors: ['G'] });
const NAMES = ['Karlach, Fury of Avernus', 'Godo, Bandit Warlord', "Grim Reaper's Sprint", 'Haste Magic', 'Ms. Bumbleflower', 'Nissa, Resurgent Animist', 'Serra Angel', 'Forest'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)), [SAM, ELF]);
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES.slice(0, 6)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length); }
{ const g = bare(); const k = put(g, 'Karlach, Fury of Avernus'); const a = put(g, 'Serra Angel'); a.attacking = true; a.tapped = true; k.attacking = true; k.tapped = true;
  const t = by('Karlach, Fury of Avernus').a.triggers.find(t => t.fx.some(f => f.type === 'untapAttackers')); G.applyEffects(g, t.fx, k, [], null);
  check('Karlach: the attackers untap, gain first strike, and an extra combat is added', !a.tapped && !k.tapped && g.extraCombats === 1 && a.eotKw && a.eotKw.has('first strike'), g.extraCombats + ' ' + (a.eotKw && [...a.eotKw]));
  check('Karlach: only in the first combat phase of the turn (marked)', t.firstCombat === true && t.once === true); }
{ const g = bare(); const k = put(g, 'Karlach, Fury of Avernus'); put(g, 'Serra Angel'); const ev = G.combat(g) || []; const d = ev.filter(e => e.type === 'declare').length;
  check('Karlach in a real combat: two attack declarations (the first combat triggers it, the extra one does not chain)', d === 2, d + ' (' + g.extraCombats + ' left)'); }
{ const g = bare(); const go = put(g, 'Godo, Bandit Warlord'); const s = put(g, 'Homebrew Samurai'); const e = put(g, 'Serra Angel'); go.tapped = s.tapped = e.tapped = true;
  const t = by('Godo, Bandit Warlord').a.triggers.find(t => t.fx.some(f => f.type === 'untapTribe')); G.applyEffects(g, t.fx, go, [], null);
  check('Godo: untaps itself and the Samurai, not the Angel; adds an extra combat', !go.tapped && !s.tapped && e.tapped && g.extraCombats === 1, g.extraCombats); }
{ const g = bare(); const a = put(g, 'Serra Angel'); const b = put(g, 'Forest'); a.tapped = true; b.tapped = true; const t = by("Grim Reaper's Sprint").a.triggers.find(t => t.fx.some(f => f.type === 'untapAll'));
  G.applyEffects(g, t.fx, null, [], null); check("Grim Reaper's Sprint in your main phase: creatures untap (a land does not), an extra combat is added", !a.tapped && b.tapped && g.extraCombats === 1, g.extraCombats);
  const h = bare(); h._inCombat = true; G.applyEffects(h, t.fx, null, [], null); check("Grim Reaper's Sprint entering during combat: no extra combat", h.extraCombats === 0); }
{ const g = bare(); const sp = by('Haste Magic').a.spellFx; check('Haste Magic: pump plus an impulse', sp.some(f => f.type === 'pumpOne') && sp.some(f => f.type === 'impulseOwn')); const top = g.library[0], h0 = g.hand.length;
  G.applyEffects(g, sp.filter(f => f.type === 'impulseOwn'), null, [], null); check('Haste Magic: the top card is exiled and may be played (it is not lost)', g.library[0] !== top && (g.hand.includes(top) || g.exile.includes(top)), g.hand.length - h0); }
{ const g = bare(); const m = put(g, 'Ms. Bumbleflower'); const tr = by('Ms. Bumbleflower').a.triggers[0]; put(g, 'Serra Angel'); const d = () => g.hand.length; const h0 = d();
  G.applyEffects(g, tr.fx, m, [], null); const h1 = d(); G.applyEffects(g, tr.fx, m, [], null); const h2 = d(); G.applyEffects(g, tr.fx, m, [], null); const h3 = d();
  check('Ms. Bumbleflower: no draw the first time, two cards the second time, none the third', h1 - h0 === 0 && h2 - h1 === 2 && h3 - h2 === 0, [h1 - h0, h2 - h1, h3 - h2].join(',')); g.turn++; G.applyEffects(g, tr.fx, m, [], null); G.applyEffects(g, tr.fx, m, [], null);
  check('Ms. Bumbleflower: the count starts again next turn', d() - h3 === 2, d() - h3); }
{ const g = bare(); const n = put(g, 'Nissa, Resurgent Animist'); const tr = by('Nissa, Resurgent Animist').a.triggers[0]; g.library = [inst(g, 'Forest'), inst(g, 'Serra Angel'), inst(g, 'Homebrew Elf'), inst(g, 'Forest')]; const L0 = g.library.length;
  G.applyEffects(g, tr.fx, n, [], null); check('Nissa, first landfall: only the mana, nothing revealed', g.library.length === L0 && !g.hand.length);
  G.applyEffects(g, tr.fx, n, [], null);
  check('Nissa, second landfall: reveals to the Elf, which goes to hand; the two revealed cards go to the bottom', g.hand.length === 1 && g.hand[0].card.name === 'Homebrew Elf' && g.library.length === L0 - 1 && g.library[0].card.name === 'Forest' && g.library.slice(-2).every(i => /Forest|Serra/.test(i.card.name)), g.hand.map(i => i.card.name) + ' ' + g.library.map(i => i.card.name)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
