// GAPS8 (ENGINE): the known engine gaps, each a shared mechanism with play tests.
//  1 shield counters (Falco Spara, Diamond City, Protection Magic, Singer of Swift Rivers, Titan of Industry, Proud Pack-Rhino, Summon: Magus Sisters)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Falco Spara, Pactweaver', 'Diamond City', 'Protection Magic', 'Singer of Swift Rivers', 'Titan of Industry', 'Lightning Bolt', 'Doom Blade', 'Serra Angel', 'Llanowar Elves', 'Wrath of God', 'Goliath Paladin', 'Safana, Calimport Cutthroat', 'Rilsa Rael, Kingpin', 'Tomb of Horrors Adventurer', 'Dungeon Delver', "Sarevok's Tome", 'Jin-Gitaxias // The Great Synthesis', 'Sheoldred // The True Scriptures', 'Urabrask // The Great Work', 'Elesh Norn // The Argent Etchings', 'Vincent Valentine // Galian Beast', 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger', 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time', 'Twilight Mire', 'Fire-Lit Thicket', 'Mystic Gate', 'Golgari Charm', 'Maelstrom Pulse', 'Orzhov Signet', 'Darkwater Catacombs', 'Telling Time', 'Portent', 'Huatli, Poet of Unity // Roar of the Fifth People', 'Citanul Stalwart', 'Mountain', 'Island', 'Forest', 'Swamp', 'Plains'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const sh = p => (p.other && p.other.shield) || 0;

// ---- 1 shield counters
T('1 Falco Spara enters with a shield counter; Diamond City too', () => {
  const g = bare(); const f = putOn(g, 'Falco Spara, Pactweaver'), c = putOn(g, 'Diamond City');
  check('Falco Spara has a shield counter', sh(f) === 1, sh(f)); check('Diamond City has a shield counter', sh(c) === 1, sh(c));
});
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const duel = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; return { a, b }; };
T('1 a spell that deals damage to a shielded creature: no damage, the counter goes; the next one kills', () => {
  const { a, b } = duel(); const el = putOn(b, 'Llanowar Elves'); el.other = { shield: 1 }; lands(a, 4); a.hand.push(inst(a, 'Lightning Bolt'), inst(a, 'Lightning Bolt'));
  G.castCard(a, a.hand[0]);
  check('Bolt #1: Llanowar Elves alive, no damage marked, shield counter gone', b.battlefield.includes(el) && !(el.dmg > 0) && sh(el) === 0 && b.life === 40, el.dmg + ' ' + sh(el) + ' ' + b.life);
  G.castCard(a, a.hand[0]);
  check('Bolt #2 kills it', !b.battlefield.includes(el));
});
T('1 a destroy spell on a shielded creature: it survives, the counter goes', () => {
  const { a, b } = duel(); const angel = putOn(b, 'Serra Angel'); angel.other = { shield: 1 }; lands(a, 4, 'Swamp'); a.hand.push(inst(a, 'Doom Blade'), inst(a, 'Doom Blade'));
  G.castCard(a, a.hand[0]);
  check('Doom Blade #1: Serra Angel survives and the shield counter is gone', b.battlefield.includes(angel) && sh(angel) === 0, sh(angel));
  G.castCard(a, a.hand[0]);
  check('Doom Blade #2 destroys it', !b.battlefield.includes(angel));
});
T('1 Wrath of God: each shielded creature loses one counter and stays; the rest die', () => {
  const { a, b } = duel(); const angel = putOn(b, 'Serra Angel'), el = putOn(b, 'Llanowar Elves'); angel.other = { shield: 2 }; lands(a, 4, 'Plains'); a.hand.push(inst(a, 'Wrath of God'));
  G.castCard(a, a.hand[0]);
  check('Serra Angel (2 shields) survives with 1, Llanowar Elves dies', b.battlefield.includes(angel) && sh(angel) === 1 && !b.battlefield.includes(el), sh(angel));
});
T('1 Singer of Swift Rivers / Protection Magic / Titan of Industry put the counter', () => {
  const g = bare(); const el = putOn(g, 'Llanowar Elves'); putOn(g, 'Singer of Swift Rivers');
  check('Singer: a shield counter on another creature you control', sh(el) === 1, sh(el));
  const g2 = bare(); const e2 = putOn(g2, 'Llanowar Elves'); lands(g2, 3, 'Island'); lands(g2, 3, 'Plains'); g2.hand.push(inst(g2, 'Protection Magic')); G.castCard(g2, g2.hand[0]);
  check('Protection Magic: a shield counter on a creature', sh(e2) === 1, sh(e2));
  const g3 = bare(); const e3 = putOn(g3, 'Llanowar Elves'); let asked = null;
  g3.ask = (gg, d) => { if (d.kind === 'mode') { asked = d; return d.options.filter(o => o.mode.some(m => m.kind === 'shield' || m.type === 'token')); } };
  putOn(g3, 'Titan of Industry'); g3.ask = null;
  check('Titan of Industry: the shield-counter mode is offered, and chosen it puts the counter on a creature you control', !!asked && g3.battlefield.some(q => sh(q) === 1), g3.battlefield.map(q => q.card.name + sh(q)).join(','));
});
T('1 combat: a shielded blocker takes no damage and keeps living; the counter goes', () => {
  const { a, b } = duel(); const atk = putOn(a, 'Llanowar Elves'); const blk = putOn(b, 'Llanowar Elves'); blk.other = { shield: 1 }; blk.dmg = 0;
  G.touch(a); G.touch(b); b.forcedBlocks = { [atk.iid]: [blk.iid] }; a.forceAttackers = [atk.iid]; a.combatDone = false; const ev = G.combat(a) || []; a.forceAttackers = null;
  check('Llanowar Elves (shield) lives after combat damage; shield counter gone', b.battlefield.includes(blk) && sh(blk) === 0, ev.filter(e => e.text).map(e => e.text).join(' | ').slice(0, 300));
});
T('1 Falco Spara: a person can pay its counter cost with its own shield counter (the autopilot does not spend it)', () => {
  const { a: g } = duel(); const f = putOn(g, 'Falco Spara, Pactweaver'); lands(g, 3); g.library.unshift(inst(g, 'Lightning Bolt'));
  const tp = G.topPlay(g), opt = tp && tp.options.find(o => o.via === 'counter');
  check('the shield counter is offered as the counter to remove', !!opt && opt.ok, JSON.stringify(opt && { ok: opt.ok, why: opt.why }));
  const g2 = bare(); putOn(g2, 'Falco Spara, Pactweaver'); lands(g2, 3); g2.library.unshift(inst(g2, 'Lightning Bolt'));
  G.beginTurn && 0; const evs = []; try { G.castPhase(g2, evs); } catch (e) { }
  check('the autopilot keeps its only (shield) counter: Falco still has it', sh(g2.battlefield.find(q => q.card.name.startsWith('Falco'))) === 1);
  g.ask = () => undefined; G.playTop(g, 'counter'); g.ask = null; G.flushLeaves(g, []);
  check('a person casting from the top with it: the counter is spent', sh(f) === 0 && g.library[0].card.name !== 'Lightning Bolt', sh(f) + ' ' + g.library[0].card.name);
});

// ---- 2 dungeons: the real Undercity
const texts = ev => ev.filter(e => e && e.text).map(e => e.text);
T('2 the Undercity is the nine-room dungeon; the autopilot walks the first listed branch to the Throne and the dungeon completes', () => {
  const g = bare(); g.initiative = true; g.library = g.library.filter(i => !i.card.a.isCreature); g.library.unshift(inst(g, 'Llanowar Elves')); const ev = []; const rooms = [];
  for (let i = 0; i < 5; i++) { const e = []; G.ventureDungeon(g, e, null, 'Undercity'); rooms.push(...texts(e).filter(t => /^Dungeon: Undercity/.test(t)).map(t => t.replace(/^Dungeon: Undercity, room (\d+) of 9: ([^(]+) .*/, '$1 $2'))); }
  check('Secret Entrance, Forge, Trap, Archives, Throne of the Dead Three', rooms.join(' | ') === '1 Secret Entrance | 2 Forge | 4 Trap | 7 Archives | 9 Throne of the Dead Three', rooms.join(' | '));
  check('the dungeon is completed once and the marker cleared', g.dungeonsDone === 1 && !g.dunU && g.dungeonsList.includes('Undercity'), g.dungeonsDone);
});
T('2 a seated person chooses the Undercity path (Lost Well, Stash, Catacombs) and every room does what it says', () => {
  const g = bare(); const el = putOn(g, 'Llanowar Elves'); g.library.unshift(inst(g, 'Plains')); const path = ['room:2', 'room:5', 'room:7']; const asked = [];
  g.ask = (gg, d) => { if (d.kind === 'mode') { asked.push(d.title); const want = path[asked.length - 1]; return d.options.find(o => o.mode === want) || undefined; } };
  const n0 = g.battlefield.length, h0 = g.hand.length;
  G.ventureDungeon(g, [], null, 'Undercity'); check('Secret Entrance puts a basic land in hand', g.hand.length === h0 + 1, g.hand.length);
  G.ventureDungeon(g, [], null, 'Undercity'); check('the person is asked which room next, and goes to Lost Well', g.dunU && g.dunU.room === 2, JSON.stringify(g.dunU));
  G.ventureDungeon(g, [], null, 'Undercity'); check('Stash makes a Treasure', g.battlefield.some(q => q.card.name === 'Treasure'));
  G.ventureDungeon(g, [], null, 'Undercity'); const sk = g.battlefield.find(q => q.card.name === 'Skeleton');
  check('Catacombs makes a 4/1 Skeleton with menace', !!sk && G.powerOf(g, sk) === 4 && G.toughnessOf(g, sk) === 1 && G.hasKw(g, sk, 'menace'), sk && G.powerOf(g, sk));
  g.ask = null;
});
T('2 Forge puts two +1/+1 counters, Trap takes 5 life, Arena goads, the Throne puts a creature in with three counters and hexproof until your next turn', () => {
  const { a, b } = duel(); const el = putOn(a, 'Llanowar Elves'); const foe = putOn(b, 'Llanowar Elves'); const life = b.life;
  const go = room => { a.dunU = { name: 'Undercity', room: room - 1 }; a.dunU.room = room; };
  a.dunU = { name: 'Undercity', room: 0 }; G.ventureDungeon(a, [], null, 'Undercity');          // Forge
  check('Forge: two +1/+1 counters on a creature', a.battlefield.some(q => (q.counters || 0) === 2), a.battlefield.map(q => q.counters).join());
  a.dunU = { name: 'Undercity', room: 1 }; G.ventureDungeon(a, [], null, 'Undercity');          // Trap
  check('Trap: the opponent loses 5 life', b.life === life - 5, b.life);
  a.dunU = { name: 'Undercity', room: 2 }; G.ventureDungeon(a, [], null, 'Undercity');          // Lost Well (first branch from room 2 is 4: Arena)
  check('moving on from Lost Well enters the Arena: the opponent\'s creature is goaded', foe.goaded != null, foe.goaded);
  a.library.unshift(inst(a, 'Serra Angel')); a.dunU = { name: 'Undercity', room: 6 }; G.ventureDungeon(a, [], null, 'Undercity');          // Archives is room 7: its next is 9
  a.library.unshift(inst(a, 'Serra Angel')); a.dunU = { name: 'Undercity', room: 7 }; G.ventureDungeon(a, [], null, 'Undercity');
  const an = a.battlefield.find(q => q.card.name === 'Serra Angel');
  check('Throne: Serra Angel enters with three +1/+1 counters and hexproof', !!an && an.counters === 3 && G.hasKw(a, an, 'hexproof'), an && an.counters);
});
T('2 Veils of Fear / Sandfall Cell: an opponent chooses for themselves (a seated opponent is asked); the autopilot pays only when it is cheap', () => {
  const enter = (idx, setup) => { const { a, b } = duel(); a.dun = { name: 'Tomb of Annihilation', room: idx }; const qs = []; setup(a, b, qs); const l0 = b.life, al = a.life; G.ventureDungeon(a, [], null); return { a, b, qs, lost: l0 - b.life, alost: al - a.life }; };
  const person = (b, qs, pay) => { b.ask = (gg, d) => { qs.push(d.kind + ':' + (d.why || '')); return d.kind === 'protect' ? (pay ? d.options[0] : null) : undefined; }; };
  let r = enter(0, (a, b, qs) => { b.hand = [inst(b, 'Wrath of God'), inst(b, 'Island')]; person(b, qs, true); });          // Trapped Entry -> Veils of Fear
  check('Veils of Fear: the seated opponent is asked, chooses to discard: no life lost, one card gone', r.qs.some(q => /discard a card or lose 2 life/.test(q)) && r.lost === 0 && r.b.hand.length === 1 && r.alost === 2, r.qs.join(' ; ') + ' lost ' + r.lost + ' hand ' + r.b.hand.length);
  r = enter(0, (a, b, qs) => { b.hand = [inst(b, 'Wrath of God')]; person(b, qs, false); });
  check('Veils of Fear: the seated opponent declines: loses 2 life and keeps the card', r.lost === 2 && r.b.hand.length === 1, r.lost);
  r = enter(0, (a, b) => { b.hand = [inst(b, 'Wrath of God'), inst(b, 'Island')]; });
  check('Veils of Fear: an autopilot opponent will not discard a good card for 2 life: loses the life', r.lost === 2 && r.b.hand.length === 2, r.lost + ' ' + r.b.hand.length);
  r = enter(1, (a, b, qs) => { putOn(b, 'Mountain'); putOn(b, 'Llanowar Elves'); person(b, qs, true); });          // Veils of Fear -> Sandfall Cell (room 3)
  check('Sandfall Cell: the seated opponent chooses to sacrifice something instead of losing 2 life', r.lost === 0 && r.b.battlefield.length === 1 && r.qs.some(q => /sacrifice/i.test(q)), r.lost + ' bf ' + r.b.battlefield.length + ' ' + r.qs.join(';'));
  r = enter(1, (a, b, qs) => { b.battlefield = []; });
  check('Sandfall Cell: an opponent with nothing to sacrifice loses 2 life', r.lost === 2, r.lost);
});
T('2 Safana, Calimport Cutthroat: a Treasure at your end step with the initiative, three after a completed dungeon, none without it', () => {
  const trs = g => g.battlefield.filter(q => q.card.name === 'Treasure').length;
  const mk = (init, done) => { const g = bare(); putOn(g, 'Safana, Calimport Cutthroat'); g.initiative = init; g.dungeonsDone = done; G.endTurn(g); return trs(g); };
  check('initiative: 1 Treasure', mk(true, 0) === 1, mk(true, 0)); check('initiative and a completed dungeon: 3 Treasures', mk(true, 1) === 3, mk(true, 1)); check('no initiative: none', mk(false, 1) === 0, mk(false, 1));
});
T('2 Rilsa Rael, Kingpin: an attacker gains deathtouch; +5/+0, first strike and menace after a completed dungeon', () => {
  const run = done => { const { a, b } = duel(); a.initiative = false; putOn(a, 'Rilsa Rael, Kingpin'); const el = putOn(a, 'Llanowar Elves'); a.dungeonsDone = done; G.touch(a); G.touch(b);
    a.forceAttackers = [el.iid]; a.combatDone = false; const ev = G.combat(a) || []; a.forceAttackers = null; return { a, el, ev }; };
  let r = run(0); const dt = r.el.eotKw && r.el.eotKw.has('deathtouch') || (r.ev.some(e => e.text && /Llanowar Elves gets \+0\/\+0 and deathtouch/.test(e.text)));
  check('no dungeon: deathtouch only', dt && !(r.el.eotP > 0), r.ev.filter(e => e.text && /gets/.test(e.text)).map(e => e.text).join('|'));
  r = run(1); check('completed a dungeon: +5/+0, first strike, menace as well', r.el.eotP === 5 && /\+5\/\+0 and deathtouch, first strike, menace/.test(r.ev.map(e => e.text || '').join('|')), r.el.eotP + ' ' + r.ev.filter(e => e.text && /gets/.test(e.text)).map(e => e.text).join('|'));
});
T('2 Tomb of Horrors Adventurer: the second spell each turn is copied (twice after a completed dungeon)', () => {
  const run = done => { const { a, b } = duel(); putOn(a, 'Tomb of Horrors Adventurer'); a.dungeonsDone = done; lands(a, 6); a.hand.push(inst(a, 'Lightning Bolt'), inst(a, 'Lightning Bolt')); const l0 = b.life, bolt = () => a.hand.find(i => i.card.name === 'Lightning Bolt'); G.castCard(a, bolt()); const mid = l0 - b.life; G.castCard(a, bolt()); return { mid, total: l0 - b.life }; };
  let r = run(0); check('no dungeon: Bolt #2 is copied once (3 + 3 + 3 = 9)', r.mid === 3 && r.total === 9, r.mid + ' ' + r.total);
  r = run(1); check('completed dungeon: Bolt #2 is copied twice (3 + 3 + 6 = 12)', r.total === 12, r.total);
});
T('2 Dungeon Delver: with a commander creature, room abilities trigger an additional time', () => {
  const run = (delver, cmdr) => { const g = bare(); g.initiative = false; const el = putOn(g, 'Llanowar Elves'); if (cmdr) el.card = Object.assign({}, el.card, { commander: true }); if (delver) putOn(g, 'Dungeon Delver'); const n0 = g.battlefield.length;
    g.dun = { name: 'Lost Mine of Phandelver', room: 0 }; g.dun.room = 0; const e = []; G.ventureDungeon(g, e, null);          // room 2: Goblin Lair (a Goblin token)
    return g.battlefield.filter(q => q.card.name === 'Goblin').length; };
  check('without the Background: one Goblin', run(false, true) === 1, run(false, true)); check('Background but no commander creature: one Goblin', run(true, false) === 1, run(true, false)); check('Background and a commander creature: two Goblins', run(true, true) === 2, run(true, true));
});
T("2 Sarevok's Tome: {3},{T}: exile to a nonland card and cast it free, only after a dungeon is completed", () => {
  const run = done => { const { a, b } = duel(); putOn(a, "Sarevok's Tome"); a.dungeonsDone = done; a.library = [inst(a, 'Island'), inst(a, 'Lightning Bolt')].concat(a.library); lands(a, 3); a.initiative = false; const l0 = b.life; G.useAbilities(a); return l0 - b.life; };
  check('no completed dungeon: nothing happens', run(0) === 0, run(0)); check('a completed dungeon: the Island is skipped and Lightning Bolt is cast free (3 damage)', run(1) === 3, run(1));
});
T('2 the Throne puts a creature in that takes the initiative: a venture from inside the last room completes that dungeon first, then starts the Undercity again', () => {
  const g = bare(); g.library = g.library.filter(i => !i.card.a.isCreature); g.library.unshift(inst(g, 'Rilsa Rael, Kingpin')); g.dunU = { name: 'Undercity', room: 6 };
  G.ventureDungeon(g, [], null, 'Undercity');
  check('one completed dungeon, and a new Undercity at Secret Entrance', g.dungeonsDone === 1 && g.dunU && g.dunU.room === 0, g.dungeonsDone + ' ' + JSON.stringify(g.dunU));
});

// ---- 3 conditional-transform cards: the "activate only if" part is a gate

const tryFlip = (name, setup, pay) => { const g = bare(); const p = putOn(g, name); setup(g, p); const before = p.card.name; lands(g, 6, pay || 'Island'); G.touch(g); const r = G.useAbility(g, p, 0); const now = g.battlefield.find(q => q.iid === p.iid) || g.battlefield.find(q => q.card.name !== before && /Saga/.test(q.card.type_line || '')); return { r, flipped: !!(now && now.card.name !== before || (now && now.card !== p.card)), g }; };
T('3 Jin-Gitaxias transforms only with seven or more cards in hand', () => {
  const six = tryFlip('Jin-Gitaxias // The Great Synthesis', g => { g.hand = Array.from({ length: 6 }, () => inst(g, 'Island')); }), seven = tryFlip('Jin-Gitaxias // The Great Synthesis', g => { g.hand = Array.from({ length: 7 }, () => inst(g, 'Island')); });
  check('six cards in hand: it does not transform', !six.flipped, six.flipped); check('seven cards in hand: it transforms', seven.flipped, seven.flipped);
});
T('3 Sheoldred transforms only when an opponent has eight or more cards in their graveyard', () => {
  const run = n => { const { a, b } = duel(); const p = putOn(a, 'Sheoldred // The True Scriptures'); b.graveyard = Array.from({ length: n }, () => inst(b, 'Island')); lands(a, 6, 'Swamp'); G.touch(a); G.useAbility(a, p, 0); return a.battlefield.some(q => q.card.name === 'The True Scriptures'); };
  check('seven in their graveyard: no', !run(7)); check('eight in their graveyard: yes', run(8));
});
T('3 Urabrask transforms only after three instant or sorcery spells this turn', () => {
  const run = n => { const g = bare(); const p = putOn(g, 'Urabrask // The Great Work'); g.istCast = n; lands(g, 6, 'Mountain'); G.touch(g); G.useAbility(g, p, 0); return g.battlefield.some(q => q.card.name === 'The Great Work'); };
  check('two spells: no', !run(2)); check('three spells: yes', run(3));
  const g = bare(); g.hand = []; lands(g, 8); const { a } = duel(); lands(a, 8); putOn(a, 'Urabrask // The Great Work'); a.hand.push(inst(a, 'Lightning Bolt'), inst(a, 'Lightning Bolt')); G.castCard(a, a.hand[0]); G.castCard(a, a.hand[0]);
  check('casting two real instants counts two', a.istCast === 2, a.istCast);
});
T('3 Elesh Norn: sacrificing three other creatures is a cost; with fewer she does not transform', () => {
  const run = n => { const g = bare(); const p = putOn(g, 'Elesh Norn // The Argent Etchings'); for (let i = 0; i < n; i++) putOn(g, 'Llanowar Elves'); lands(g, 6, 'Plains'); G.touch(g); G.useAbility(g, p, 0); return { saga: g.battlefield.some(q => q.card.name === 'The Argent Etchings'), left: g.battlefield.filter(q => q.card.name === 'Llanowar Elves').length }; };
  let r = run(2); check('two other creatures: nothing happens', !r.saga && r.left === 2, JSON.stringify(r)); r = run(4); check('four other creatures: three are sacrificed and she transforms', r.saga && r.left === 1, JSON.stringify(r));
});
T('3 Vincent Valentine transforms when it attacks', () => {
  const { a, b } = duel(); const v = putOn(a, 'Vincent Valentine // Galian Beast'); G.touch(a); G.touch(b); a.forceAttackers = [v.iid]; a.combatDone = false; G.combat(a); a.forceAttackers = null;
  check('the attack trigger flips it to Galian Beast', a.battlefield.some(q => q.card.name === 'Galian Beast' || !!q.transformed || !!q.card.isBackFace), a.battlefield.map(q => q.card.name).join());
});
T('3 Ajani, Nacatl Pariah transforms when another Cat you control dies', () => {
  const g = bare(); const aj = putOn(g, 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger'); const ev = []; G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 1, colors: ['W'], subtypes: ['Cat', 'Warrior'], keywords: [], artifact: false, name: 'Cat Warrior' }, 1, ev, null);
  const cat = g.battlefield.find(q => q.card.name === 'Cat Warrior'); const e2 = []; G.leavePerm(g, cat, e2); G.flushLeaves(g, e2);
  check('Ajani flips to Ajani, Nacatl Avenger', g.battlefield.some(q => q.transformed || q.card.isBackFace || q.card.name === 'Ajani, Nacatl Avenger'), g.battlefield.map(q => q.card.name).join());
  const g2 = bare(); putOn(g2, 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger'); const el = putOn(g2, 'Llanowar Elves'); const e3 = []; G.leavePerm(g2, el, e3); G.flushLeaves(g2, e3);
  check('a non-Cat dying does not flip it', !g2.battlefield.some(q => q.transformed || q.card.isBackFace || q.card.name === 'Ajani, Nacatl Avenger'));
});
T('3 Ojer Pakpatiq (its Temple face): {2}{U},{T}: transform only with no time counters on it', () => {
  const run = k => { const g = bare(); const p = putOn(g, 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time'); G.transformPerm(g, p, []); p.other = { time: k }; p.tapped = false; p.sick = false; lands(g, 4, 'Island'); G.touch(g);
    const idx = p.card.a.activated.findIndex(x => /transform/i.test(x.text)); G.useAbility(g, p, idx); return { idx, front: g.battlefield.some(q => q.card.name.startsWith('Ojer Pakpatiq')) }; };
  let r = run(0); check('no time counters: it transforms back to Ojer Pakpatiq', r.idx >= 0 && r.front, JSON.stringify(r)); r = run(3); check('three time counters: it stays the Temple', r.idx >= 0 && !r.front, JSON.stringify(r));
});

// ---- 4 filter mana: payment planning
T('4 filter lands in payment planning (canPay): a filter turns one colour into two of its pair, only if its own cost can be paid by another source', () => {
  const need = (names, cost) => { const g = bare(); names.forEach(n => putOn(g, n)); G.touch(g); return G.canPay(cost, G.manaUnits ? G.manaUnits(g) : G.allUnits(g)); };
  const BG = { generic: 0, pips: [['B'], ['G']], x: 0 }, BB = { generic: 0, pips: [['B'], ['B']], x: 0 };
  check('Forest + Twilight Mire pay {B}{G}', need(['Forest', 'Twilight Mire'], BG)); check('Swamp + Twilight Mire pay {B}{G}', need(['Swamp', 'Twilight Mire'], BG));
  check('Mountain + Twilight Mire cannot pay {B}{G} (the Mire\'s {B/G} cannot be paid by Mountain)', !need(['Mountain', 'Twilight Mire'], BG));
  check('Swamp + Twilight Mire pay {B}{B} (Swamp pays the filter cost, the filter gives {B}{B})', need(['Swamp', 'Twilight Mire'], BB));
  check('a filter cannot pay for itself: Twilight Mire alone cannot make {B}', !need(['Twilight Mire'], { generic: 0, pips: [['B']], x: 0 }));
  check('Orzhov Signet + Plains pay {W}{B}... the Signet\'s {1} paid by Plains, adding {W}{B}: {B}{W} total from two permanents', need(['Plains', 'Orzhov Signet'], { generic: 0, pips: [['W'], ['B']], x: 0 }));
});
T('4 filter lands in play: the autopilot casts a {B}{G} spell with a Forest and Twilight Mire, and a seated person is not asked for an impossible payment', () => {
  const play = (names, seat) => { const { a, b } = duel(); names.forEach(n => putOn(a, n)); b.hand = []; putOn(b, 'Llanowar Elves'); a.hand = [inst(a, 'Golgari Charm')]; G.touch(a); const qs = [];
    if (seat) a.ask = (gg, d) => { const q = D.question(gg, d); qs.push(d.kind); return undefined; }; let ev = null; try { ev = G.castCard(a, a.hand[0]); } finally { a.ask = null; } return { cast: !a.hand.length || !a.hand.some(i => i.card.name === 'Golgari Charm'), qs }; };
  let r = play(['Forest', 'Twilight Mire'], false); check('autopilot: Golgari Charm is cast (Forest pays the filter, the Mire makes {B}{G})', r.cast);
  r = play(['Forest', 'Twilight Mire'], true); check('seated person: Golgari Charm is cast too', r.cast, r.qs.join());
  r = play(['Mountain', 'Twilight Mire'], false); check('Mountain + Mire: it cannot be cast', !r.cast);
});
T('4 {1},{T}: Add {U}{B} lands (Darkwater Catacombs): one {C} alone, the pair when another source pays the {1}; two lands never make three mana', () => {
  const pay = (names, cost) => { const g = bare(); names.forEach(n => putOn(g, n)); G.touch(g); return !!G.canPay(cost, G.manaUnits(g)); };
  const UB = { generic: 0, pips: [['U'], ['B']], x: 0 };
  check('Darkwater Catacombs alone cannot make {U}{B}', !pay(['Darkwater Catacombs'], UB)); check('alone it makes no mana at all (FIX329-A: no separate {T}: Add {C})', !pay(['Darkwater Catacombs'], { generic: 1, pips: [], x: 0 }) && !pay(['Darkwater Catacombs'], { generic: 0, pips: [['C']], x: 0 }));
  check('Catacombs + Island make {U}{B} (the Island\'s mana pays the {1}: the same net-mana model as the Signets)', pay(['Darkwater Catacombs', 'Island'], UB)); check('Catacombs + Mountain make two mana of {C} and {U}{B}', pay(['Darkwater Catacombs', 'Mountain'], UB) && pay(['Darkwater Catacombs', 'Mountain'], { generic: 2, pips: [], x: 0 })); check('Catacombs + Island still make only two mana', !pay(['Darkwater Catacombs', 'Island'], { generic: 3, pips: [], x: 0 }));
});
T('4 filter lands never make a free {B}: Twilight Mire alone, Mire + Mountain', () => {
  const pay = (names, cost) => { const g = bare(); names.forEach(n => putOn(g, n)); G.touch(g); return !!G.canPay(cost, G.manaUnits(g)); }; const B = { generic: 0, pips: [['B']], x: 0 };
  check('Mire alone: no {B}', !pay(['Twilight Mire'], B)); check('Mire + Mountain: no {B}', !pay(['Twilight Mire', 'Mountain'], B)); check('Mire + Swamp: {B}{B}', pay(['Twilight Mire', 'Swamp'], { generic: 0, pips: [['B'], ['B']], x: 0 }));
  check('Mire + Plains: two mana of any kind it can make ({W} and {C})', pay(['Twilight Mire', 'Plains'], { generic: 1, pips: [['W']], x: 0 }));
});

// ---- 5 Telling Time, Portent (and Index: five cards, not in the card database yet)
const top3 = g => ['Serra Angel', 'Llanowar Elves', 'Mountain'].map(n => inst(g, n));
T('5 Telling Time: the autopilot takes the best card, keeps the next on top and puts the worst on the bottom', () => {
  const g = bare(); lands(g, 3, 'Island'); g.library = top3(g).concat(g.library.slice(3)); g.hand = [inst(g, 'Telling Time')]; const n = g.library.length; G.castCard(g, g.hand[0]);
  const hand = g.hand.map(i => i.card.name), top = g.library[0].card.name, bot = g.library[g.library.length - 1].card.name;
  check('one card in hand, one on top, one on the bottom; the library keeps all the others', hand.length === 1 && n === g.library.length + 1, hand.join() + ' | ' + top + ' | ' + bot);
  check('the three are three different cards of the top three', new Set([hand[0], top, bot]).size === 3 && [hand[0], top, bot].every(x => ['Serra Angel', 'Llanowar Elves', 'Mountain'].includes(x)), hand[0] + ',' + top + ',' + bot);
  check('the land is not the card taken', hand[0] !== 'Mountain', hand[0]);
});
T('5 Telling Time: a seated person is asked what goes to the hand, then what goes on top, and the choice is used', () => {
  const g = bare(); lands(g, 3, 'Island'); g.library = top3(g).concat(g.library.slice(3)); g.hand = [inst(g, 'Telling Time')]; const qs = [];
  g.ask = (gg, d) => { if (d.kind !== 'arrange') return undefined; qs.push(d.what); const q = D.question(gg, d); qs.push(q.title); return d.what === 'take' ? [d.options.find(i => i.card.name === 'Mountain')] : [d.options.find(i => i.card.name === 'Serra Angel')]; };
  G.castCard(g, g.hand[0]); g.ask = null;
  check('the hand question, then the top question, with their own words', qs[0] === 'take' && qs[2] === 'ontop' && /which card goes on top/.test(qs[3]), qs.join(' | '));
  check('Mountain to the hand, Serra Angel on top, Llanowar Elves on the bottom', g.hand.some(i => i.card.name === 'Mountain') && g.library[0].card.name === 'Serra Angel' && g.library[g.library.length - 1].card.name === 'Llanowar Elves', g.hand.map(i => i.card.name) + ' | ' + g.library[0].card.name + ' | ' + g.library[g.library.length - 1].card.name);
});
T('5 Portent: a seated person chooses the player, arranges that library and may have it shuffled; the autopilot arranges its own', () => {
  const { a, b } = duel(); lands(a, 2, 'Island'); b.library = top3(b).concat(b.library.slice(3)); a.hand = [inst(a, 'Portent')]; const qs = [];
  a.ask = (gg, d) => { qs.push(d.kind + (d.what ? ':' + d.what : '')); if (d.kind === 'player') return d.options.find(o => o === b); if (d.kind === 'arrange') return d.options.slice().sort((x, y) => (x.card.name === 'Mountain' ? -1 : 0) - (y.card.name === 'Mountain' ? -1 : 0)); if (d.kind === 'may') return 'no'; };
  G.castCard(a, a.hand[0]); a.ask = null;
  check('asked: which player, the order, and whether they shuffle', qs.join() === 'player,arrange:order,may' || (qs.includes('player') && qs.includes('arrange:order') && qs.includes('may')), qs.join());
  check('their library: Mountain is on top (the order the person gave)', b.library[0].card.name === 'Mountain', b.library.slice(0, 3).map(i => i.card.name).join());
  const g = bare(); lands(g, 2, 'Island'); g.library = top3(g).concat(g.library.slice(3)); g.hand = [inst(g, 'Portent')]; G.castCard(g, g.hand[0]);
  check('autopilot: its own library, the same three cards back on top, and no card drawn at the cast (the draw waits for the next upkeep: modes-b.test.js)', ['Serra Angel', 'Llanowar Elves', 'Mountain'].every(n => g.library.slice(0, 3).some(i => i.card.name === n)) && g.hand.length === 0, g.library.slice(0, 3).map(i => i.card.name).join() + ' hand ' + g.hand.length);
});
T('5 Index (not in the card database): the text reads as an arrange of the top five', () => {
  const a = G.analyze({ name: 'Index', type_line: 'Sorcery', mana_cost: '{U}', cmc: 1, oracle_text: 'Look at the top five cards of your library, then put them back in any order.', colors: ['U'], qty: 1 }), aa = a.a || a;
  check('one arrange effect of five cards, line ok', aa.spellFx.length === 1 && aa.spellFx[0].type === 'arrange' && aa.spellFx[0].n === 5 && aa.coverage.every(l => l.status === 'ok'), JSON.stringify(aa.spellFx) + aa.coverage.map(l => l.status));
});

// ---- 7 leftovers: Huatli, Poet of Unity // Roar of the Fifth People; Citanul Stalwart
T('7 Huatli: after chapter II every creature taps for {R}, {G} or {W} only (not any colour), for as long as the Saga stays', () => {
  const g = bare(); const h = putOn(g, 'Huatli, Poet of Unity // Roar of the Fifth People'); lands(g, 5, 'Mountain'); G.touch(g); G.useAbility(g, h, 0);
  const dino = g.battlefield.find(q => q.card.name === 'Dinosaur'); const cols = () => [...(G.manaUnits(g).find(u => u.src === dino) || { colors: [] }).colors].sort().join('');
  check('after chapter I the Dinosaur token makes no mana', cols() === '', cols());
  g.turn++; G.beginTurn(g); dino.sick = false; dino.tapped = false;
  check('after chapter II it taps for R, G or W', cols() === 'GRW', cols());
  g.turn++; G.beginTurn(g); dino.sick = false; dino.tapped = false; check('and still does on the next turn (chapter III): the Saga keeps the ability', cols() === 'GRW', cols());
  const BU = { generic: 0, pips: [['U']], x: 0 }; check('a {U} cannot be paid by it', !G.canPay(BU, G.manaUnits(g).filter(u => u.src === dino)));
});
T('7 Citanul Stalwart: {T}, tap an untapped artifact or creature that makes no mana: one mana of any colour', () => {
  const pay = (names, cost) => { const g = bare(); names.forEach(n => putOn(g, n)); G.touch(g); return !!G.canPay(cost, G.manaUnits(g)); };
  check('Citanul alone makes nothing', !pay(['Citanul Stalwart'], { generic: 1, pips: [], x: 0 }));
  check('Citanul + Serra Angel (it taps the Angel) make {U}', pay(['Citanul Stalwart', 'Serra Angel'], { generic: 0, pips: [['U']], x: 0 }));
  check('...but only one mana, not two (the Angel is tapped for it)', !pay(['Citanul Stalwart', 'Serra Angel'], { generic: 2, pips: [], x: 0 }));
});
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
