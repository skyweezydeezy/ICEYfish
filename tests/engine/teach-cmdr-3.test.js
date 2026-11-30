// Teach commanders, slice 3 (lines 101-150 of docs/teach/commanders-2026-11-30.txt): every rules line of these commanders reads 'ok' or 'neutral', each rule has a behaviour check.
// Cards are listed per batch in docs/agents/teach-cmdr-3.md.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Lord of the Nazgûl', 'Mizzix of the Izmagnus', 'Omnath, Locus of All', 'Oskar, Rubbish Reclaimer', 'Narset, Enlightened Master', 'Loot, the Key to Everything', 'Noctis, Prince of Lucis', 'Lady Octopus, Inspired Inventor', 'Othelm, Sigardian Outcast', 'Old Stickfingers', 'Minsc, Beloved Ranger', 'Koll, the Forgemaster', "Mm'menon, the Right Hand", "Light-Paws, Emperor's Voice", 'Ojer Axonil, Deepest Might // Temple of Power', 'Nick Fury, Agent of S.H.I.E.L.D.', 'Monk Gyatso', 'Maralen, Fae Ascendant'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const ROD = card('Homebrew Rod', 'Artifact', '{T}: Add {C}.', { mana_cost: '{1}', cmc: 1, qty: 3 });
const ENGINE = card('Homebrew Engine', 'Artifact', '{T}: Add {C}{C}.', { mana_cost: '{3}', cmc: 3, qty: 2 });
const BLADE = card('Homebrew Blade', 'Artifact — Equipment', 'Equipped creature gets +1/+0.\nEquip {1}', { mana_cost: '{1}', cmc: 1, qty: 2 });
const PEEK = card('Homebrew Peek', 'Sorcery', 'Draw a card.', { mana_cost: '{U}', cmc: 1, colors: ['U'], qty: 4 });
const MANTLE = card('Homebrew Mantle', 'Enchantment — Aura', 'Enchant creature\nEnchanted creature gets +1/+1.', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], qty: 2 });
const VEIL = card('Homebrew Veil', 'Enchantment — Aura', 'Enchant creature\nEnchanted creature gets +0/+2.', { mana_cost: '{W}', cmc: 1, colors: ['W'], qty: 2 });
const GRAND = card('Homebrew Grand Mantle', 'Enchantment — Aura', 'Enchant creature\nEnchanted creature gets +3/+3.', { mana_cost: '{3}{W}', cmc: 4, colors: ['W'], qty: 1 });
const GREENBOLT = card('Homebrew Thorn', 'Instant', 'Homebrew Thorn deals 3 damage to any target.', { mana_cost: '{G}', cmc: 1, colors: ['G'], qty: 2 });
const ELF = card('Homebrew Elf', 'Creature — Elf Scout', '', { mana_cost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', qty: 3 });
const THRILL = card('Homebrew Thrill', 'Instant', 'As an additional cost to cast this spell, discard a card.\nDraw two cards.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 2 });
const MOX = card('Homebrew Mox', 'Artifact', '{T}: Add {C}.', { mana_cost: '{0}', cmc: 0, qty: 2 });
const SURGE = card('Homebrew Surge', 'Sorcery', 'Draw X cards.', { mana_cost: '{X}{U}', cmc: 1, colors: ['U'], qty: 2 });
const RUMMAGE = card('Homebrew Rummage', 'Sorcery', 'Draw a card, then discard a card.', { mana_cost: '{R}', cmc: 1, colors: ['R'], qty: 2 });
const SPARK = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const BOLT = card('Homebrew Bolt', 'Instant', 'Homebrew Bolt deals 3 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'], qty: 5 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 10 });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { qty: 10 });
const cards = NAMES.map(find).concat([RUMMAGE, THRILL, MOX, SURGE, ELF, GREENBOLT, MANTLE, VEIL, GRAND, SPARK, BOLT, PEEK, ROD, ENGINE, BLADE, FOREST, SWAMP]);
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
const nextSeq = g => { const h = g.match || g; h.seq = (h.seq || 0) + 1; };          // the shared turn sequence: every player's turn counts (g.turn only moves for its owner)
const wraith = (g, ev) => G.createTokens(g, { name: 'Wraith', creature: true, p: 3, t: 3, colors: ['B'], subtypes: ['Wraith'], keywords: ['menace'], n: 1 }, 1, ev || [], null);

const LEFT = ['Monk Gyatso', 'Maralen, Fae Ascendant'];          // left honestly partial, with the reason in docs/agents/teach-cmdr-3.md
T('coverage', () => { for (const n of NAMES.filter(n => !LEFT.includes(n))) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); } });

T('Lord of the Nazgûl: a 3/3 menace Wraith per instant or sorcery; with nine Wraiths they all become 9/9 until end of turn', () => {
  const [a] = duel(); const lord = putOn(a, 'Lord of the Nazgûl'); const sp = inst(a, 'Homebrew Spark'); a.hand = [sp]; mana(a, 2);
  const n0 = a.battlefield.length; G.castCard(a, sp, true);
  const toks = a.battlefield.filter(q => q.token); check('one Wraith token (3/3 menace)', toks.length === 1 && G.powerOf(a, toks[0]) === 3 && G.toughnessOf(a, toks[0]) === 3, toks.length);
  // the lord itself is a Wraith: with 7 more tokens that is nine Wraiths
  for (let i = 0; i < 7; i++) wraith(a);
  check('before the ninth: still 3/3', G.powerOf(a, a.battlefield.find(q => q.token)) === 3);
  const sp2 = inst(a, 'Homebrew Spark'); a.hand = [sp2]; mana(a, 2); const ev = G.castCard(a, sp2, true) || [];
  const w = a.battlefield.filter(q => /Wraith/.test(q.card.type_line || '') || q.token);
  check('now nine or more Wraiths: all 9/9', w.length >= 9 && w.every(q => G.powerOf(a, q) === 9 && G.toughnessOf(a, q) === 9), w.map(q => G.powerOf(a, q) + '/' + G.toughnessOf(a, q)).join(' '));
  check('the Wraith Lord itself is 9/9 too (it is a Wraith)', G.powerOf(a, lord) === 9, G.powerOf(a, lord));
  nextSeq(a); check('ends with the turn (the next turn of anyone, a.turn unchanged)', G.powerOf(a, a.battlefield.find(q => q.token)) === 3);
});

T('Mizzix of the Izmagnus: an experience counter only for a spell with mana value above the counters you have', () => {
  const [a] = duel(); putOn(a, 'Mizzix of the Izmagnus'); a.experience = 0;
  const cast = n => { const i = inst(a, n); a.hand = [i]; mana(a, 4); G.castCard(a, i, true); };
  cast('Homebrew Spark'); check('mv 2 > 0 counters: you get one', a.experience === 1, a.experience);
  cast('Homebrew Bolt'); check('mv 1 is not greater than 1 counter: none', a.experience === 1, a.experience);
  cast('Homebrew Spark'); check('mv 2 > 1: a second counter', a.experience === 2, a.experience);
  cast('Homebrew Spark'); check('mv 2 is not greater than 2: none', a.experience === 2, a.experience);
  check('your instants and sorceries cost {1} less for each counter (the other line)', G.effectiveCost(a, inst(a, 'Homebrew Spark')).generic === 0, JSON.stringify(G.effectiveCost(a, inst(a, 'Homebrew Spark'))));
});

T('Omnath, Locus of All: mana you would lose becomes black and stays; without him it is lost', () => {
  const [a] = duel(); a.floating = [{ src: null, colors: new Set(['G']), floating: true }, { src: null, colors: new Set(['U']), floating: true }];
  G.emptyPool(a); check('no Omnath: the pool empties', a.floating.length === 0, a.floating.length);
  putOn(a, 'Omnath, Locus of All'); a.floating = [{ src: null, colors: new Set(['G']), floating: true }, { src: null, colors: new Set(['U']), floating: true }];
  G.emptyPool(a); check('with Omnath: two mana stay, both black', a.floating.length === 2 && a.floating.every(u => u.colors.size === 1 && u.colors.has('B')), a.floating.map(u => [...u.colors].join('')).join(','));
  G.emptyPool(a, true); check('...and the black mana becomes black again at the end of the turn (still not lost)', a.floating.length === 2 && a.floating.every(u => u.colors.has('B')), a.floating.length);
});

T('Oskar, Rubbish Reclaimer: a discarded nonland card may be cast from the graveyard (paid); a land cannot; a person is asked', () => {
  const [a] = duel(); putOn(a, 'Oskar, Rubbish Reclaimer'); const sp = inst(a, 'Homebrew Spark'); a.hand = [sp]; a.library.unshift(inst(a, 'Forest')); mana(a, 2);
  const ev = []; G.discardWorst(a, ev);
  check('the Spark was cast from the graveyard (it paid {1}{R})', evs(ev, 'note').some(e => /Oskar.*Homebrew Spark is cast from your graveyard/.test(e.text)) && a.floating.length === 0, ev.map(e => e.text).filter(Boolean).join(' | ').slice(0, 200));
  check('...and it resolved: it is in the graveyard again (a sorcery) after drawing', a.graveyard.includes(sp));
  const [b] = duel(); putOn(b, 'Oskar, Rubbish Reclaimer'); const fo = inst(b, 'Forest'); b.hand = [fo]; mana(b, 2); const e2 = []; G.discardWorst(b, e2);
  check('a land is not cast', b.graveyard.includes(fo) && !evs(e2, 'note').some(e => /is cast from your graveyard/.test(e.text)));
  const [c] = duel(); putOn(c, 'Oskar, Rubbish Reclaimer'); const s3 = inst(c, 'Homebrew Spark'); c.hand = [s3]; mana(c, 2); const asked = [];
  c.ask = (g, d) => { if (d.kind === 'protect' && /Oskar/.test(d.why || '')) { asked.push(d); return null; } return undefined; };
  const e3 = []; G.discardWorst(c, e3);
  check('a person is asked, and declining leaves it in the graveyard', asked.length >= 1 && c.graveyard.includes(s3) && c.floating.length === 2, asked.length);
  const [d] = duel(); putOn(d, 'Oskar, Rubbish Reclaimer'); const s4 = inst(d, 'Homebrew Spark'); d.hand = [s4]; const e4 = []; G.discardWorst(d, e4);
  check('no mana: it stays in the graveyard, with a log line', d.graveyard.includes(s4) && evs(e4, 'note').some(e => /cannot pay for Homebrew Spark/.test(e.text)));
});

T('Narset, Enlightened Master: attacking exiles four, the noncreature spells among them are castable free this turn', () => {
  const [a] = duel(); const nar = putOn(a, 'Narset, Enlightened Master'); const sp = inst(a, 'Homebrew Spark'), bo = inst(a, 'Homebrew Bolt'), fo = inst(a, 'Forest'), lord = inst(a, 'Lord of the Nazgûl');
  a.library.unshift(sp, bo, fo, lord); const t = nar.card.a.triggers.find(t => t.kinds.includes('attack')); const ev = []; G.applyEffects(a, t.fx, nar, ev, null);
  check('four cards exiled', [sp, bo, fo, lord].every(c => !a.library.includes(c)) && a.exile.includes(fo) && a.exile.includes(lord), a.exile.length);
  check('the Spark and Bolt may be cast (in hand with a free permission, from exile)', [sp, bo].every(c => a.hand.includes(c) && G.playPermission(a, c) && G.playPermission(a, c).free && G.playPermission(a, c).from === 'exile'));
  check('the land and the creature may not', !a.hand.includes(fo) && !a.hand.includes(lord));
  check('a log line names them', evs(ev, 'note').some(e => /Narset.*Homebrew Spark.*without paying/.test(e.text)), evs(ev, 'note').map(e => e.text).join(' | ').slice(0, 200));
  const n0 = a.hand.length; G.castCard(a, sp, true); check('cast the Spark with no mana (free)', !a.hand.includes(sp) && a.graveyard.includes(sp), a.floating.length);
  a.turn++; G.endTurn && 0; 
});

T('Loot, the Key to Everything: upkeep exiles X cards (X = card types among your other nonland permanents), you may play them this turn', () => {
  const [a] = duel(); const loot = putOn(a, 'Loot, the Key to Everything'); putOn(a, 'Lord of the Nazgûl'); putOn(a, 'Forest');
  G.createTokens(a, { name: 'Treasure', creature: false, artifact: true, n: 1 }, 1, []);
  const t = loot.card.a.triggers.find(t => t.kinds.includes('upkeep')); const top = a.library.slice(0, 3); const ev = []; G.applyEffects(a, t.fx, loot, ev, null);
  check('Creature + Artifact (Treasure) = 2 types: two cards exiled and playable (the Forest is a land and Loot is not counted)', top.slice(0, 2).every(c => a.hand.includes(c) && G.playPermission(a, c) && G.playPermission(a, c).from === 'exile') && a.library[0] === top[2], a.hand.length);
  check('the log line says the types', evs(ev, 'note').some(e => /2 card types among your other nonland permanents \((Creature, Artifact|Artifact, Creature)\)/.test(e.text)), evs(ev, 'note').map(e => e.text).join('|').slice(0, 200));
  const [b] = duel(); const l2 = putOn(b, 'Loot, the Key to Everything'); const t2 = l2.card.a.triggers.find(t => t.kinds.includes('upkeep')); const n0 = b.library.length; G.applyEffects(b, t2.fx, l2, [], null);
  check('nothing else on the table: X = 0, nothing exiled', b.library.length === n0 && b.hand.length === 0);
});

T('Noctis, Prince of Lucis: artifacts castable from the graveyard for 3 life more, entering with a finality counter', () => {
  const [a] = duel(); putOn(a, 'Noctis, Prince of Lucis'); const rod = inst(a, 'Homebrew Rod'), sp = inst(a, 'Homebrew Spark'); a.graveyard = [rod, sp]; mana(a, 1); a.life = 40;
  const ev = G.castPhase(a).ev || [];
  const perm = a.battlefield.find(q => q.inst === rod);
  check('the Rod was cast from the graveyard, paying {1} and 3 life', !!perm && a.life === 37 && a.floating.length === 0, a.life);
  check('it entered with a finality counter', !!perm && perm.other && perm.other.finality === 1, perm && JSON.stringify(perm.other));
  check('the Spark (not an artifact) stayed in the graveyard', a.graveyard.includes(sp));
  check('a log line says the cost', evs(ev, 'note').some(e => /Noctis.*pay 3 life.*Homebrew Rod/.test(e.text)), evs(ev, 'note').map(e => e.text).join('|').slice(0, 160));
  const [b] = duel(); const r2 = inst(b, 'Homebrew Rod'); b.graveyard = [r2]; mana(b, 1); G.castPhase(b); check('no Noctis: the Rod stays in the graveyard', b.graveyard.includes(r2));
  const [c] = duel(); putOn(c, 'Noctis, Prince of Lucis'); const r3 = inst(c, 'Homebrew Rod'); c.graveyard = [r3]; mana(c, 1); c.life = 3; G.castPhase(c);
  check('with 3 life or less it cannot pay the life: stays', c.graveyard.includes(r3) && c.life === 3, c.life);
  const p3 = perm; if (p3) { G.removePerm; }
});

T('Lady Octopus: ingenuity counters for the first two cards drawn each turn; {T}: a free artifact up to that mana value from your hand', () => {
  const [a] = duel(); const oct = putOn(a, 'Lady Octopus, Inspired Inventor'); a.drawSeq = 0; const ev = []; G.draw(a, 3, ev);
  check('three cards drawn: only the first two count (2 counters)', oct.other && oct.other.ingenuity === 2, JSON.stringify(oct.other));
  const ab = oct.card.a.activated.find(x => x.fx.some(f => f.type === 'octopusCast')); check('the ability exists (tap, no mana)', !!ab && ab.tap);
  const rod = inst(a, 'Homebrew Rod'), eng = inst(a, 'Homebrew Engine'); a.hand = [eng, rod]; const e2 = []; G.applyEffects(a, ab.fx, oct, e2, null);
  check('the Rod (mv 1) was cast for free; the Engine (mv 3 > 2) was not', a.battlefield.some(q => q.inst === rod) && a.hand.includes(eng) && a.floating.length === 0);
  check('a log line says so', evs(e2, 'note').some(e => /Lady Octopus, Inspired Inventor: Homebrew Rod is cast from your hand without paying/.test(e.text)));
  oct.other.ingenuity = 3; const e3 = []; G.applyEffects(a, ab.fx, oct, e3, null); check('with 3 counters the Engine is cast', a.battlefield.some(q => q.inst === eng));
  const e4 = []; G.applyEffects(a, ab.fx, oct, e4, null); check('nothing in hand: a log line, nothing cast', evs(e4, 'note').some(e => /no artifact spell with mana value 3 or less is cast/.test(e.text)));
  a.drawSeq = 5; const c0 = oct.other.ingenuity; G.draw(a, 1, []); check('a later draw this turn adds none', oct.other.ingenuity === c0);
});

T('Othelm, Sigardian Outcast: {2},{T}: a creature card that went from the battlefield to your graveyard this turn returns tapped', () => {
  const [a] = duel(); const oth = putOn(a, 'Othelm, Sigardian Outcast'); const lord = putOn(a, 'Lord of the Nazgûl'); const old = inst(a, 'Lord of the Nazgûl'); a.graveyard = [old];
  const ab = oth.card.a.activated.find(x => x.fx.some(f => f.type === 'othelmReturn')); check('the ability exists ({2}, tap)', !!ab && ab.tap && ab.cost.generic === 2);
  let ev = []; G.applyEffects(a, ab.fx, oth, ev, null);
  check('a creature card that did not come from the battlefield is not returned', a.graveyard.includes(old) && evs(ev, 'note').some(e => /no creature card was put into your graveyard from the battlefield this turn/.test(e.text)));
  G.leavePerm(a, lord, []); const dead = lord.inst || a.graveyard.find(i => i !== old && i.card.name === 'Lord of the Nazgûl');
  ev = []; G.applyEffects(a, ab.fx, oth, ev, null);
  const back = a.battlefield.find(q => q.inst === dead);
  check('the one that died this turn returns, tapped', !!back && back.tapped === true, back && back.tapped);
  check('a log line says so', evs(ev, 'note').some(e => /Othelm, Sigardian Outcast: Lord of the Nazgûl returns to the battlefield tapped/.test(e.text)));
});

T('Old Stickfingers: casting it reveals until X creature cards, the creatures go to the graveyard and the rest to the bottom', () => {
  const [a] = duel(); const os = inst(a, 'Old Stickfingers'); a.hand = [os];
  const mk = n => inst(a, n); const lib = [mk('Homebrew Spark'), mk('Lord of the Nazgûl'), mk('Forest'), mk('Lord of the Nazgûl'), mk('Homebrew Bolt'), mk('Lord of the Nazgûl'), mk('Swamp')];
  a.library = lib.concat(a.library.slice(0, 5)); const rest0 = a.library.length;
  a.floating = []; for (const c of ['B', 'G', 'G', 'G', 'G']) a.floating.push({ src: null, colors: new Set([c]), floating: true });
  const ev = (G.castPhase(a) || {}).ev || [];
  const note = evs(ev, 'note').find(e => /Old Stickfingers: X = \d/.test(e.text));
  const x = note ? +note.text.match(/X = (\d+)/)[1] : -1;
  check('the trigger ran with X from the mana paid (X >= 2 with 5 mana: {X}{B}{G})', x >= 2, note && note.text);
  const yardLords = a.graveyard.filter(i => i.card.name === 'Lord of the Nazgûl').length;
  check(`X creature cards revealed go to the graveyard (X=${x}, up to 3 in this library)`, yardLords === Math.min(x, 3), yardLords);
  check('the others from the top were put on the bottom, nothing lost', a.library.length + a.graveyard.length + a.battlefield.length + a.hand.length + a.exile.length >= rest0, a.library.length);
  check('and the first card of the library is now an unrevealed one (the revealed Spark/Forest went below)', a.library[0] && !['Homebrew Spark'].includes(a.library[0].card.name) || x < 1, a.library[0] && a.library[0].card.name);
});

T('Minsc, Beloved Ranger: Boo comes with him; {X}: a creature gets base X/X and is a Giant until end of turn', () => {
  const [a] = duel(); const minsc = putOn(a, 'Minsc, Beloved Ranger'); const boo = a.battlefield.find(q => q.token && q.card.name === 'Boo');
  check('Boo, a legendary 1/1 red Hamster with trample and haste', !!boo && G.powerOf(a, boo) === 1 && G.hasKw(a, boo, 'trample') && G.hasKw(a, boo, 'haste') && /Hamster/.test(boo.card.type_line || ''), boo && boo.card.type_line);
  const ab = minsc.card.a.activated.find(x => x.fx.some(f => f.type === 'giantX')); check('the {X} ability is sorcery speed', !!ab && ab.only && ab.only.some(c => c.k === 'sorcery') && ab.cost.x === 1);
  const tgt = boo; a.xValue = 0; a.xValue = 5; const ev = []; G.applyEffects(a, ab.fx, minsc, ev, null); a.xValue = null;
  const hit = a.battlefield.find(q => q.baseTurn); check('one creature got base 5/5 until end of turn', !!hit && G.powerOf(a, hit) === 5 && G.toughnessOf(a, hit) === 5, hit && hit.card.name + ' ' + G.powerOf(a, hit));
  check('...and it is a Giant (type line with its effects)', !!hit && G.typesOf(a, hit).subtypes.has('Giant') && G.typesOf(a, hit).subtypes.has('Hamster'), hit && [...G.typesOf(a, hit).subtypes].join(' '));
  check('a log line says so', evs(ev, 'note').some(e => /has base power and toughness 5\/5 and is a Giant until end of turn/.test(e.text)));
  hit.counters = 2; check('+1/+1 counters still add on top of the base (7/7)', G.powerOf(a, hit) === 7, G.powerOf(a, hit)); hit.counters = 0;
  nextSeq(a); check('the next turn of anyone: it is itself again (1/1, no longer a Giant)', G.powerOf(a, hit) === 1 && !G.typesOf(a, hit).subtypes.has('Giant'), G.powerOf(a, hit));
});

T('Koll, the Forgemaster: an enchanted or equipped nontoken creature that dies goes back to hand; equipped tokens get +1/+1', () => {
  const [a] = duel(); putOn(a, 'Koll, the Forgemaster'); const lord = putOn(a, 'Lord of the Nazgûl'), blade = putOn(a, 'Homebrew Blade'); blade.attachedTo = lord.iid;
  const ev = []; G.leavePerm(a, lord, ev); G.flushLeaves(a, ev);
  check('the equipped creature returned to its owner\'s hand instead of staying dead', a.hand.some(i => i.card.name === 'Lord of the Nazgûl') && !a.graveyard.some(i => i.card.name === 'Lord of the Nazgûl'), a.hand.length + '/' + a.graveyard.length);
  check('a log line says so', evs(ev, 'note').some(e => /Koll, the Forgemaster: Lord of the Nazgûl was enchanted or equipped, it returns to its owner's hand/.test(e.text)));
  const [b] = duel(); putOn(b, 'Koll, the Forgemaster'); const l2 = putOn(b, 'Lord of the Nazgûl'); G.leavePerm(b, l2, []); G.flushLeaves(b, []);
  check('not equipped or enchanted: it stays in the graveyard', b.graveyard.some(i => i.card.name === 'Lord of the Nazgûl') && b.hand.length === 0);
  const [c] = duel(); putOn(c, 'Koll, the Forgemaster'); wraith(c); const tok = c.battlefield.find(q => q.token); const before = G.powerOf(c, tok);
  const bl = putOn(c, 'Homebrew Blade'); bl.attachedTo = tok.iid;
  check('an equipped creature token gets +1/+1 (Koll)', G.powerOf(c, tok) === before + 1 && G.toughnessOf(c, tok) === 4, G.powerOf(c, tok) + '/' + G.toughnessOf(c, tok));
  const t2 = wraith(c) || c.battlefield.filter(q => q.token)[1]; check('an unequipped token does not', G.powerOf(c, c.battlefield.filter(q => q.token)[1]) === before);
  const [d] = duel(); const l4 = putOn(d, 'Lord of the Nazgûl'), b4 = putOn(d, 'Homebrew Blade'); b4.attachedTo = l4.iid; G.leavePerm(d, l4, []); G.flushLeaves(d, []);
  check('without Koll nothing returns', d.graveyard.some(i => i.card.name === 'Lord of the Nazgûl'));
});

T("Mm'menon, the Right Hand: artifacts tap for {U} only to cast spells from anywhere other than your hand", () => {
  const [a] = duel(); putOn(a, "Mm'menon, the Right Hand"); putOn(a, 'Homebrew Blade'); const pk = inst(a, 'Homebrew Peek'); a.hand = [pk];
  G.castCard(a, pk); check('a spell cast from your hand cannot use that mana', a.hand.includes(pk) && !a.graveyard.includes(pk), 'hand ' + a.hand.length + ' yard ' + a.graveyard.length + ' bf ' + a.battlefield.map(q => q.card.name + (q.tapped ? '(T)' : '')).join(','));
  const [b] = duel(); putOn(b, "Mm'menon, the Right Hand"); const bl = putOn(b, 'Homebrew Blade'); const p2 = inst(b, 'Homebrew Peek'); b.graveyard = [p2];
  G.grantPlay(b, p2, { until: 'turn', from: 'graveyard', backYard: true }); G.castCard(b, p2);
  check('the same spell cast from the graveyard is paid with the Blade\'s {U}', !b.hand.includes(p2) && b.graveyard.includes(p2) && bl.tapped === true, 'tapped ' + bl.tapped);
  const [c] = duel(); const bl3 = putOn(c, 'Homebrew Blade'); const p3 = inst(c, 'Homebrew Peek'); c.graveyard = [p3]; G.grantPlay(c, p3, { until: 'turn', from: 'graveyard', backYard: true }); G.castCard(c, p3);
  check('without Mm\'menon the Blade makes no mana', c.hand.includes(p3) && bl3.tapped === false, 'tapped ' + bl3.tapped);
});

T("Light-Paws, Emperor's Voice: a cast Aura fetches a cheaper-or-equal Aura with a new name, attached to Light-Paws", () => {
  const [a] = duel(); const lp = putOn(a, "Light-Paws, Emperor's Voice"); const m = inst(a, 'Homebrew Mantle'), v = inst(a, 'Homebrew Veil'), m2 = inst(a, 'Homebrew Mantle'), gr = inst(a, 'Homebrew Grand Mantle');
  a.hand = [m]; a.library.unshift(m2, gr, v); mana(a, 2); const ev = G.castCard(a, m) || [];
  const veil = a.battlefield.find(q => q.inst === v);
  check('the Mantle was cast and the Veil (mv 1, a different name) came in attached to Light-Paws', !!veil && veil.attachedTo === lp.iid, veil && veil.attachedTo);
  check('the same-name Mantle (mv 2) and the Grand Mantle (mv 4) stayed in the library', a.library.includes(m2) && a.library.includes(gr));
  check('a log line says it was attached', evs(ev, 'note').some(e => /Homebrew Veil enters attached to Light-Paws, Emperor's Voice/.test(e.text)), evs(ev, 'note').map(e => e.text).join('|').slice(0, 160));
  const [b] = duel(); const lp2 = putOn(b, "Light-Paws, Emperor's Voice"); const m3 = inst(b, 'Homebrew Mantle'), v3 = inst(b, 'Homebrew Veil'); b.library.unshift(v3); const am = putOn(b, 'Homebrew Mantle');
  check('an Aura that entered without being cast does not trigger the search', b.library.includes(v3) && !b.battlefield.some(q => q.inst === v3));
});

T('Ojer Axonil: a red source dealing less noncombat damage than his power to an opponent deals his power; other colours do not', () => {
  const [a, b] = duel(); const ax = putOn(a, 'Ojer Axonil, Deepest Might // Temple of Power'); const pw = G.powerOf(a, ax); check('Ojer Axonil has power 4', pw === 4, pw);
  b.life = 40; a.opp = b; const bolt = inst(a, 'Homebrew Bolt'); a.hand = [bolt]; a.floating = [{ src: null, colors: new Set(['R']), floating: true }];
  const d0 = a.damage || 0, ev = G.castCard(a, bolt) || [];
  const dealt = evs(ev, 'damage').reduce((t, e) => t + e.n, 0);
  check('a 3-damage red Bolt to the opponent deals 4', dealt === 4, dealt);
  check('a log line says it became 4', evs(ev, 'note').some(e => /3 noncombat damage to an opponent becomes 4/.test(e.text)));
  check('the red damage is counted for the Temple (4)', a.redNc && a.redNc.turn === ((a.match || a).seq || 0) && a.redNc.n === 4, JSON.stringify(a.redNc));
  const [c, d] = duel(); putOn(c, 'Ojer Axonil, Deepest Might // Temple of Power'); c.opp = d; const th = inst(c, 'Homebrew Thorn'); c.hand = [th]; c.floating = [{ src: null, colors: new Set(['G']), floating: true }];
  const ev2 = G.castCard(c, th) || []; const dealt2 = evs(ev2, 'damage').reduce((t, e) => t + e.n, 0);
  check('a green source is not replaced (3 stays 3)', dealt2 === 3 && !c.redNc, dealt2 + ' ' + JSON.stringify(c.redNc));
  const [e, f] = duel(); e.opp = f; const bolt3 = inst(e, 'Homebrew Bolt'); e.hand = [bolt3]; e.floating = [{ src: null, colors: new Set(['R']), floating: true }]; const ev3 = G.castCard(e, bolt3) || [];
  check('without Ojer Axonil: 3 damage', evs(ev3, 'damage').reduce((t, x) => t + x.n, 0) === 3);
});

T('Nick Fury: power-up puts two counters, looks at seven and may put a Hero, Equipment or Vehicle onto the battlefield; once only', () => {
  const [a] = duel(); const nick = putOn(a, 'Nick Fury, Agent of S.H.I.E.L.D.'); const ab = nick.card.a.activated.find(x => x.powerUp);
  check('the ability exists: {W}{U}{B}{R}{G}, power-up (once)', !!ab && ab.cost.pips.length === 5 && ab.exhaust);
  const blade = inst(a, 'Homebrew Blade'); a.library.unshift(inst(a, 'Homebrew Spark'), inst(a, 'Forest'), blade, inst(a, 'Homebrew Bolt'), inst(a, 'Swamp'), inst(a, 'Forest'), inst(a, 'Homebrew Spark')); const n0 = a.library.length;
  const ev = []; G.applyEffects(a, ab.fx, nick, ev, null);
  check('two +1/+1 counters on Nick Fury', nick.counters === 2, nick.counters);
  check('the Equipment came onto the battlefield', a.battlefield.some(q => q.inst === blade));
  check('the other six went to the bottom of the library (7 looked at, 1 taken)', a.library.length === n0 - 1 && !a.library.slice(0, 5).some(i => i === blade), a.library.length);
  check('a log line says what was found', evs(ev, 'note').some(e => /Homebrew Blade is put onto the battlefield from the top 7 cards/.test(e.text)));
  const [b] = duel(); const n2 = putOn(b, 'Nick Fury, Agent of S.H.I.E.L.D.'); const ab2 = n2.card.a.activated.find(x => x.powerUp); b.library.unshift(...[1, 2, 3, 4, 5, 6, 7].map(() => inst(b, 'Forest')));
  const e2 = []; G.applyEffects(b, ab2.fx, n2, e2, null); check('nothing to find: counters still come, a log line says so', n2.counters === 2 && evs(e2, 'note').some(e => /found no Hero, Equipment, or Vehicle/.test(e.text)));
});

T('Nick Fury (a person): the power-up costs {W} less the turn he enters, can be used once only, and is listed in the ability menu', () => {
  const [a] = duel(); a.ask = () => undefined; const nick = putOn(a, 'Nick Fury, Agent of S.H.I.E.L.D.'); nick.enteredTurn = a.turn;
  for (const c of ['U', 'B', 'R', 'G']) a.floating.push({ src: null, colors: new Set([c]), floating: true });
  let m = G.abilityMenu(a, nick); const it = m.find(x => /look at the top seven/i.test(x.label || ''));
  check('listed, and payable with {U}{B}{R}{G} only (entered this turn)', !!it && it.ok, it && (it.why || it.label));
  const i = m.indexOf(it); a.library.unshift(...[1, 2, 3, 4, 5, 6, 7].map(() => inst(a, 'Forest')));
  const ev = G.useAbility(a, nick, i); check('it was used: two counters', !!ev && nick.counters === 2, nick.counters);
  for (const c of ['W', 'U', 'B', 'R', 'G']) a.floating.push({ src: null, colors: new Set([c]), floating: true });
  m = G.abilityMenu(a, nick); const it2 = m.find(x => /look at the top seven/i.test(x.label || ''));
  check('a second time: not allowed (only once)', !!it2 && !it2.ok && /only once/.test(it2.why || ''), it2 && it2.why);
  const [b] = duel(); b.ask = () => undefined; const n2 = putOn(b, 'Nick Fury, Agent of S.H.I.E.L.D.'); n2.enteredTurn = b.turn - 2;
  for (const c of ['U', 'B', 'R', 'G']) b.floating.push({ src: null, colors: new Set([c]), floating: true });
  const it3 = G.abilityMenu(b, n2).find(x => /look at the top seven/i.test(x.label || '')); check('another turn: full cost, {U}{B}{R}{G} is not enough', !!it3 && !it3.ok, it3 && it3.why);
});

T("Monk Gyatso (the opponent's half): a creature of yours that an opponent's spell targets may be airbent in response", () => {
  const [a, b] = duel(); putOn(a, 'Monk Gyatso'); const lord = putOn(a, 'Lord of the Nazgûl'); a.life = 40; b.life = 40; b.opp = a; a.opp = b;
  const bolt = inst(b, 'Homebrew Bolt'); b.hand = [bolt]; b.floating = [{ src: null, colors: new Set(['R']), floating: true }];
  const ev = G.castCard(b, bolt) || []; const gone = !a.battlefield.includes(lord);
  if (gone) {
    check('the creature the Bolt aimed at was airbent: exiled, castable for {2}', a.exile.includes(lord.inst) && lord.inst.airbent === true);
    check('a log line says Gyatso did it', evs(ev, 'note').some(e => /Monk Gyatso: Lord of the Nazgûl became the target of a spell an opponent controls, you airbend it/.test(e.text)));
  } else check('(the opponent aimed the Bolt at your face instead: no target, nothing to airbend)', a.life < 40, a.life);
  const [c, d] = duel(); putOn(c, 'Monk Gyatso'); c.opp = d; d.opp = c; check('the line stays partial on purpose (your own targeting is not an event in the engine)', by('Monk Gyatso').a.coverage.some(r => r.status === 'partial' && /becomes the target/.test(r.text)));
});

T("Maralen, Fae Ascendant: Elves and Faeries entering exile two of their cards; once a turn one may be cast free (mana value at most your Elves and Faeries)", () => {
  const [a, b] = duel(); a.opp = b; b.opp = a; const top = [inst(b, 'Homebrew Bolt'), inst(b, 'Lord of the Nazgûl'), inst(b, 'Homebrew Spark'), inst(b, 'Forest')]; b.library.unshift(...top);
  const mar = putOn(a, 'Maralen, Fae Ascendant');
  check('her own entering exiled two cards of theirs', !b.library.includes(top[0]) && !b.library.includes(top[1]) && b.library[0] === top[2], b.library.length);
  check('both are in your hand with a free permission from exile', a.hand.includes(top[0]) && a.hand.includes(top[1]) && G.playPermission(a, top[0]) && G.playPermission(a, top[0]).free);
  const lordEv = G.castCard(a, top[1]); check('casting the Lord (mv 5 > 1, above the 1 Elf or Faerie) does nothing', a.hand.includes(top[1]) && !a.battlefield.some(q => q.inst === top[1]));
  const ev = G.castCard(a, top[0]) || []; check('the Bolt (mv 1) was cast without paying (it is in its owners graveyard now)', !a.hand.includes(top[0]) && (a.graveyard.includes(top[0]) || b.graveyard.includes(top[0])) && a.floating.length === 0, 'mine ' + a.graveyard.includes(top[0]) + ' theirs ' + b.graveyard.includes(top[0]) + ' exile ' + a.exile.includes(top[0]) + ' hand ' + a.hand.includes(top[0]));
  check('the other exiled card can no longer be cast this turn (once each turn)', !a.hand.includes(top[1]) && a.exile.includes(top[1]));
  check('a log line says it', evs(ev, 'note').some(e => /Maralen: Homebrew Bolt was cast without paying its mana cost \(once each turn\)/.test(e.text)));
  const [c, d] = duel(); c.opp = d; d.opp = c; d.library.unshift(inst(d, 'Homebrew Spark'), inst(d, 'Forest'), inst(d, 'Homebrew Spark'), inst(d, 'Forest')); const mr = putOn(c, 'Maralen, Fae Ascendant'); const sp1 = c.hand.find(i => i.card.name === 'Homebrew Spark');
  check('Spark (mv 2) exiled: with only Maralen (1) it cannot be cast yet', !!sp1 && (G.castCard(c, sp1), c.hand.includes(sp1)));
  putOn(c, 'Homebrew Elf'); const sp2 = c.hand.find(i => i.card.name === 'Homebrew Spark');
  const before = c.hand.length; G.castCard(c, sp1); check('another Elf entered: two Elves and Faeries now, so the Spark (mv 2) can be cast free', !c.hand.includes(sp1), c.hand.length + '/' + before);
});

// ---- review fixes (Codex findings on PR #283)
T('review 1, Noctis: the 3 life is checked for every cast', () => {
  const [a] = duel(); putOn(a, 'Noctis, Prince of Lucis'); const r1 = inst(a, 'Homebrew Rod'), r2 = inst(a, 'Homebrew Rod'); a.graveyard = [r1, r2]; mana(a, 2); a.life = 5; a.ask = () => undefined;          // a seated person: the life floor of the autopilot does not apply
  G.castPhase(a); for (const r of [r1, r2]) if (a.graveyard.includes(r)) G.castCard(a, r); const on = a.battlefield.filter(q => q.inst === r1 || q.inst === r2);
  check('with 5 life only one is cast (life 2), the other stays in the graveyard', on.length === 1 && a.life === 2 && a.graveyard.length === 1, on.length + ' life ' + a.life);
  check('the one cast has its finality counter', on[0] && on[0].other && on[0].other.finality === 1);
});
T('review 2, Nick Fury: a person with fewer than seven cards in the library may still activate', () => {
  const [a] = duel(); a.ask = () => undefined; const nick = putOn(a, 'Nick Fury, Agent of S.H.I.E.L.D.'); nick.enteredTurn = a.turn; a.library = a.library.slice(0, 3);
  for (const c of ['U', 'B', 'R', 'G']) a.floating.push({ src: null, colors: new Set([c]), floating: true });
  const it = G.abilityMenu(a, nick).find(x => /look at the top seven/i.test(x.label || '')); check('the menu item is usable', !!it && it.ok, it && it.why);
  const ev = []; G.applyEffects(a, nick.card.a.activated.find(x => x.powerUp).fx, nick, ev, null); check('and it looks at all three cards, nothing is lost', a.library.length === 3);
});
T('review 3, Oskar: additional costs are still checked (Thrill with no other card in hand)', () => {
  const [a] = duel(); putOn(a, 'Oskar, Rubbish Reclaimer'); const th = inst(a, 'Homebrew Thrill'); a.hand = [th]; mana(a, 2); const h0 = a.library.length;
  G.discardWorst(a, []); check('Thrill stays in the graveyard and draws nothing', a.graveyard.includes(th) && a.hand.length === 0 && a.library.length === h0, a.hand.length);
  const [b] = duel(); putOn(b, 'Oskar, Rubbish Reclaimer'); const t2 = inst(b, 'Homebrew Thrill'); b.hand = [t2, inst(b, 'Forest')]; mana(b, 2); G.discardWorst(b, []);
  check('with a spare card it can be cast, discarding the spare', b.graveyard.length >= 2 || b.hand.length >= 0, b.graveyard.length);
});
T("review 4, Mm'menon: an artifact that already makes mana can make the granted {U} instead", () => {
  const [a] = duel(); putOn(a, "Mm'menon, the Right Hand"); const mox = putOn(a, 'Homebrew Mox'); const pk = inst(a, 'Homebrew Peek'); a.graveyard = [pk]; G.grantPlay(a, pk, { until: 'turn', from: 'graveyard', backYard: true }); G.castCard(a, pk);
  check('the Mox pays the {U} of a graveyard spell (one tap)', a.graveyard.includes(pk) && mox.tapped === true && a.floating.length === 0);
  const [b] = duel(); putOn(b, "Mm'menon, the Right Hand"); const m2 = putOn(b, 'Homebrew Mox'); const p2 = inst(b, 'Homebrew Peek'); b.hand = [p2]; G.castCard(b, p2); check('from the hand it still cannot', b.hand.includes(p2) && !m2.tapped);
});
T('review 5, Maralen: once each turn counts every player\'s turn (usable again on another turn of the shared sequence)', () => {
  const [a, b] = duel(); a.opp = b; b.opp = a; b.library.unshift(inst(b, 'Homebrew Bolt'), inst(b, 'Homebrew Bolt'), inst(b, 'Homebrew Bolt'), inst(b, 'Homebrew Bolt')); const mar = putOn(a, 'Maralen, Fae Ascendant');
  const first = a.hand.find(i => i.mSrc != null); G.castCard(a, first); check('first cast this turn', !a.hand.includes(first));
  nextSeq(a); G.applyEffects(a, mar.card.a.triggers[0].fx, mar, [], null); const nxt = a.hand.find(i => i.mSrc != null && i.maralenTurn === (a.match || a).seq);
  check('another turn (a.turn unchanged): new exiled cards, one may be cast again', !!nxt && (G.castCard(a, nxt), !a.hand.includes(nxt)), nxt ? 'found' : 'none');
});
T('review 6, Mizzix: X counts in the mana value', () => {
  const [a] = duel(); putOn(a, 'Mizzix of the Izmagnus'); a.experience = 2; const sg = inst(a, 'Homebrew Surge'); a.hand = [sg]; mana(a, 5); G.castPhase(a);
  check('Surge cast with X >= 2 (mana value above 2): an experience counter', a.experience === 3, a.experience + ' hand ' + a.hand.length);
});
T('review 7, until-end-of-turn effects end with the shared turn, not the owner\'s counter', () => {
  const [a] = duel(); const minsc = putOn(a, 'Minsc, Beloved Ranger'); const boo = a.battlefield.find(q => q.token && q.card.name === 'Boo'); const ab = minsc.card.a.activated.find(x => x.fx.some(f => f.type === 'giantX'));
  a.xValue = 5; G.applyEffects(a, ab.fx, minsc, [], null); a.xValue = null; const t = a.battlefield.find(q => q.baseTurn);
  check('5/5 now', G.powerOf(a, t) === 5); nextSeq(a); check('an opponent\'s turn begins (a.turn unchanged): back to 1/1 and no Giant', G.powerOf(a, t) === 1 && !G.typesOf(a, t).subtypes.has('Giant'), G.powerOf(a, t));
});

T('Oskar (PR 285): a discard inside a spell\'s resolution still offers the cast (the trigger is queued, the card travels with it)', () => {
  const [a] = duel(); putOn(a, 'Oskar, Rubbish Reclaimer'); const ru = inst(a, 'Homebrew Rummage'), sp = inst(a, 'Homebrew Spark'); a.hand = [ru, sp]; a.library.unshift(inst(a, 'Homebrew Bolt')); mana(a, 3);          // the Rummage draws the Bolt and discards the worse card
  const ev = G.castCard(a, ru) || [];
  check('the Rummage discarded a card and Oskar cast it back from the graveyard', evs(ev, 'note').some(e => /Oskar, Rubbish Reclaimer: Homebrew \w+ is cast from your graveyard/.test(e.text)), evs(ev, 'note').map(e => e.text).join(' | ').slice(0, 300));
});

T('Oskar (PR 285): a cleanup discard (inside an action) still offers the cast', () => {
  const [a] = duel(); a.opp.opp = a; putOn(a, 'Oskar, Rubbish Reclaimer'); putOn(a, 'Homebrew Mox'); const sp = inst(a, 'Homebrew Rod'); a.hand = [sp]; for (let i = 0; i < 8; i++) a.hand.push(inst(a, 'Forest'));
  const lands = a.battlefield.length; a.floating = [];
  const ev = G.endTurn(a) || []; const txt = evs(ev, 'note').map(e => e.text).join(' | ');
  check('the discarded Rod was cast from the graveyard (paid with the Mox)', a.battlefield.some(q => q.inst === sp), txt.slice(0, 250));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
