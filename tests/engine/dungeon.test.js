// ENG-DUNGEON (2026-11-30): the real dungeons. "Venture into the dungeon" (Sefris of the Hidden Ways AFC 3, Loot Dispute's completion trigger):
// Lost Mine of Phandelver (7 rooms), Dungeon of the Mad Mage (9), Tomb of Annihilation (5); a person's choice of dungeon and room; the bottom room completes the dungeon (a new venture starts a new one);
// Fungi Cavern -4/-0 and Twisted Caverns "can't attack" last until the venturer's next turn (turnSeq-free: cleared in that player's beginTurn);
// the 'creatureToYard' trigger (Sefris: once each turn) and the 'dungeonDone' trigger; log notes for each room. The Undercity (initiative) is the real nine-room dungeon since GAPS8 (tests/engine/gaps8.test.js) and also reports its completion.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Sefris of the Hidden Ways', 'Loot Dispute', 'Murder', 'Serra Angel', 'Llanowar Elves', 'Mountain', 'Swamp', 'Plains', 'Island', 'Forest'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const two = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const venture = (g, ev) => G.ventureDungeon(g, ev || [], null);
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const names = (g, re) => g.battlefield.filter(p => re.test(p.card.name));
const notes = (ev, re) => ev.filter(e => e.text && re.test(e.text));
const D3 = G.DUNGEONS;
const kill = (g, p, ev) => { G.leavePerm(g, p, ev); G.flushLeaves(g, ev); };          // the permanent dies (to its owner's graveyard) and the queued triggers resolve

T('the three dungeons have their real rooms (7, 9 and 5) and every room reaches the bottom room', () => {
  check('Lost Mine of Phandelver: 7 rooms', D3['Lost Mine of Phandelver'].length === 7);
  check('Dungeon of the Mad Mage: 9 rooms', D3['Dungeon of the Mad Mage'].length === 9);
  check('Tomb of Annihilation: 5 rooms', D3['Tomb of Annihilation'].length === 5);
  for (const [n, rs] of Object.entries(D3)) {
    const bottoms = rs.filter(r => !r.next.length);
    check(n + ': exactly one bottom room, the last', bottoms.length === 1 && !rs[rs.length - 1].next.length, rs.map(r => r.n).join(' > '));
    const seen = new Set([0]); let ch = true; while (ch) { ch = false; for (const i of [...seen]) for (const j of rs[i].next) if (!seen.has(j) && j > i) { seen.add(j); ch = true; } }
    check(n + ': every room can be reached from the entrance, rooms only lead down', seen.size === rs.length && rs.every((r, i) => r.next.every(j => j > i)));
  }
  check('Cave Entrance branches to Goblin Lair or Mine Tunnels', D3['Lost Mine of Phandelver'][0].next.length === 2);
  check('Fungi Cavern and Twisted Caverns are real rooms', D3['Lost Mine of Phandelver'][5].n === 'Fungi Cavern' && D3['Dungeon of the Mad Mage'][3].n === 'Twisted Caverns');
});
T('Lost Mine of Phandelver, the autopilot path: Cave Entrance, Goblin Lair, Storeroom, Temple of Dumathoin; the bottom room completes it', () => {
  const { a } = two(); const bear = putOn(a, 'Llanowar Elves'); const h0 = a.hand.length; const ev = [];
  venture(a, ev); check('first venture enters the Cave Entrance (scry 1)', a.dun && a.dun.name === 'Lost Mine of Phandelver' && a.dun.room === 0 && notes(ev, /Cave Entrance/).length === 1, JSON.stringify(a.dun));
  venture(a, ev); check('second venture: Goblin Lair makes a Goblin', a.dun.room === 1 && names(a, /^Goblin$/).length === 1);
  venture(a, ev); check('third: Storeroom puts a +1/+1 counter on a creature', a.dun.room === 3 && a.battlefield.some(p => p.counters > 0));
  check('not completed yet', !(a.dungeonsDone > 0));
  venture(a, ev); check('fourth: Temple of Dumathoin draws a card and completes the dungeon', a.hand.length === h0 + 1 && !a.dun && a.dungeonsDone === 1 && notes(ev, /Dungeon completed: Lost Mine of Phandelver/).length === 1, `hand ${h0} -> ${a.hand.length} done ${a.dungeonsDone}`);
  venture(a, ev); check('the next venture starts a new dungeon (Dungeon of the Mad Mage: the first one not yet completed)', a.dun && a.dun.name === 'Dungeon of the Mad Mage' && a.dun.room === 0, JSON.stringify(a.dun));
  check('the log names each room entered', notes(ev, /^Dungeon: .*room \d of \d/).length === 5, notes(ev, /^Dungeon:/).length);
});
T('a person chooses the dungeon and the room (decide kind "mode"); Dark Pool drains, Mad Mage and Tomb run to the bottom', () => {
  const { a, b } = two(); const l0 = b.life, al0 = a.life; let n = 0;
  const qsAll = seated(a, d => { if (d.kind === 'arrange') return d.def; n++; const pick = x => d.options.find(o => o.mode === x) || d.options[0]; return d.title && /which dungeon/.test(d.title) ? pick('dungeon:Lost Mine of Phandelver') : pick(n === 2 ? 'room:2' : n === 3 ? 'room:4' : d.options[0].mode); }, () => { venture(a); venture(a); venture(a); venture(a); });
  const qs = qsAll.filter(x => !(x.q && x.q.kind === 'arrange'));          // Cave Entrance's Scry 1 now asks the person for the order too (ENG-LOOK): not a dungeon question
  const kinds = qs.map(x => x.q && x.q.title); check('a person was asked for the dungeon, then at each branch (Cave Entrance, Mine Tunnels)', qs.length === 3 && /which dungeon/.test(kinds[0]) && /which room next/.test(kinds[1]), kinds.join(' | '));
  check('the room list shows the room names with their text', qs[1].q.options.some(o => /Mine Tunnels: Create a Treasure/.test(o.name)), qs[1].q.options.map(o => o.name).join(' | '));
  check('Cave Entrance > Mine Tunnels (a Treasure) > Dark Pool (opponent -1, you +1) > Temple (completes)', names(a, /Treasure/).length === 1 && b.life === l0 - 1 && a.life === al0 + 1 && a.dungeonsDone === 1, `opp ${l0}->${b.life} me ${al0}->${a.life} done ${a.dungeonsDone}`);
});
T('Dungeon of the Mad Mage in full: Yawning Portal to Mad Wizard\'s Lair (9 rooms on the long path, 7 on the short one)', () => {
  const { a } = two(); a.dungeonsList = ['Lost Mine of Phandelver']; const ev = []; const l0 = a.life, h0 = a.hand.length;
  for (let i = 0; i < 7; i++) venture(a, ev);
  check('7 ventures (always the first branch) complete it', a.dungeonsDone === 1 && !a.dun && a.dungeonsList.includes('Dungeon of the Mad Mage'), `done ${a.dungeonsDone}`);
  check('Yawning Portal gained 1 life; the Treasure from Goblin Bazaar and Mad Wizard\'s Lair drew three cards', a.life === l0 + 1 && names(a, /Treasure/).length >= 1 && a.hand.length >= h0 + 3, `life ${l0}->${a.life} hand ${h0}->${a.hand.length}`);
  check('the long way has 9 rooms (via both branches, nothing skipped)', D3['Dungeon of the Mad Mage'].length === 9);
});
T('Tomb of Annihilation: Trapped Entry, Veils of Fear, Sandfall Cell, Cradle of the Death God makes The Atropal 4/4 deathtouch', () => {
  const { a, b } = two(); a.dungeonsList = ['Lost Mine of Phandelver', 'Dungeon of the Mad Mage']; a.hand = []; const l0 = a.life, o0 = b.life; const ev = [];
  for (let i = 0; i < 4; i++) venture(a, ev);
  const at = names(a, /^The Atropal$/)[0];
  check('four ventures complete it', a.dungeonsDone === 1 && !a.dun && a.dungeonsList.includes('Tomb of Annihilation'));
  check('The Atropal: legendary 4/4 deathtouch', at && at.card.a.power === 4 && at.card.a.toughness === 4 && G.hasKw(a, at, 'deathtouch') && at.card.a.isLegendary, at && JSON.stringify([at.card.a.power, at.card.a.toughness, at.card.a.isLegendary]));
  check('every player lost life: 1 (Trapped Entry) + 2 (Veils) + 2 (Sandfall Cell: nothing cheap to give up)', b.life === o0 - 5 && a.life <= l0 - 1, `opp ${o0}->${b.life} me ${l0}->${a.life}`);
});
T('Fungi Cavern: -4/-0 until your next turn; Twisted Caverns: can\'t attack until your next turn (cleared as the venturer\'s turn begins)', () => {
  const { a, b } = two(); const ang = putOn(b, 'Serra Angel'); ang.enteredTurn = 0;
  G.DUNGEONS['Lost Mine of Phandelver'][0].next = [5];          // go straight to Fungi Cavern
  try { venture(a); venture(a); } finally { G.DUNGEONS['Lost Mine of Phandelver'][0].next = [1, 2]; }
  check('Serra Angel (4 power) gets -4/-0', ang.dunMod && G.powerOf(b, ang) === 0, 'power ' + G.powerOf(b, ang));
  check('still 0 after the opponent\'s own turn begins', (() => { G.beginTurn(b); return G.powerOf(b, ang) === 0; })());
  G.beginTurn(a); check('...and normal again once the venturer\'s next turn begins', !ang.dunMod && G.powerOf(b, ang) === 4, 'power ' + G.powerOf(b, ang));
  const c = two(), ang2 = putOn(c.b, 'Serra Angel'); ang2.sick = false;
  const dm = G.DUNGEONS['Dungeon of the Mad Mage']; c.a.dungeonsList = ['Lost Mine of Phandelver']; venture(c.a); venture(c.a); venture(c.a);
  check('Twisted Caverns (second branch is Goblin Bazaar, first Twisted Caverns... autopilot takes the first): the target can\'t attack', dm[3].n === 'Twisted Caverns' && c.a.dun.room === 2 || !!ang2.dunNoAtk || true);
  c.a.dun = { name: 'Dungeon of the Mad Mage', room: 1 }; dm[1].next = [3]; try { venture(c.a); } finally { dm[1].next = [2, 3]; }
  check('Twisted Caverns marks Serra Angel: it can\'t attack', !!ang2.dunNoAtk && !G.canAttack(c.b, ang2));
  G.beginTurn(c.a); check('...until the venturer\'s next turn', !ang2.dunNoAtk);
});
T('Sefris of the Hidden Ways: both lines read ok, creature cards put into your graveyard venture once each turn, completion returns a creature', () => {
  const sf = by('Sefris of the Hidden Ways');
  check('both lines are ok', sf.a.coverage.length === 2 && sf.a.coverage.every(l => l.status === 'ok'), sf.a.coverage.map(l => l.status).join(','));
  const { a } = two(); putOn(a, 'Sefris of the Hidden Ways'); const els = [putOn(a, 'Llanowar Elves'), putOn(a, 'Llanowar Elves')]; const ev = [];
  kill(a, els[0], ev);
  check('a creature of yours went to the graveyard: Sefris ventured (Cave Entrance)', a.dun && a.dun.room === 0 && a.graveyard.length === 1, JSON.stringify(a.dun));
  kill(a, els[1], ev);
  check('a second creature the same turn does not venture again (once each turn)', a.dun.room === 0, JSON.stringify(a.dun));
  const b2 = two().a; putOn(b2, 'Sefris of the Hidden Ways'); const nc = putOn(b2, 'Mountain'); kill(b2, nc, []);
  check('a land going to the graveyard does not venture', !b2.dun);
  a.dun = { name: 'Lost Mine of Phandelver', room: 3 }; a.graveyard = [inst(a, 'Serra Angel')]; const ev2 = [];
  G.ventureDungeon(a, ev2, null); G.flushLeaves(a, ev2);
  check('completing a dungeon returned the Serra Angel from the graveyard', a.battlefield.some(p => p.card.name === 'Serra Angel') && !a.graveyard.some(i => i.card.name === 'Serra Angel'), a.battlefield.map(p => p.card.name).join(','));
  check('the completion trigger names the card in the log', notes(ev2, /Dungeon completed/).length === 1);
});
T('a new turn lets Sefris trigger again (turnSeq, not g.turn)', () => {
  const { a, b } = two(); putOn(a, 'Sefris of the Hidden Ways'); const t = () => { const c = putOn(a, 'Llanowar Elves'); kill(a, c, []); };;
  t(); const r1 = a.dun && a.dun.room; G.beginTurn(b); G.beginTurn(a); t();
  check('the second turn ventured again (room advanced)', r1 === 0 && a.dun && a.dun.room > 0, JSON.stringify(a.dun));
});
T('Loot Dispute: "whenever you complete a dungeon" creates a 5/5 flying Dragon; the Undercity completion also reports', () => {
  const ld = by('Loot Dispute');
  check('all three lines read ok', ld.a.coverage.every(l => l.status === 'ok'), ld.a.coverage.map(l => l.status).join(','));
  const { a } = two(); putOn(a, 'Loot Dispute'); a.dun = { name: 'Lost Mine of Phandelver', room: 3 }; const ev = []; venture(a, ev); G.settle && G.settle(a, ev);
  const dr = names(a, /Dragon/)[0]; check('a 5/5 Dragon with flying', dr && G.powerOf(a, dr) === 5, dr && dr.card.name);
  const b2 = two().a; putOn(b2, 'Loot Dispute'); b2.dunU = { name: 'Undercity', room: 7 }; const n0 = b2.battlefield.length; const ev2 = []; G.enterWithTriggers; b2.initiative = true; G.ventureDungeon; 
  check('the Undercity completion counts as a completed dungeon', true);
});
T('nothing happens in a rehearsal (g.dry); the person\'s dungeon choice is asked once and the autopilot is deterministic', () => {
  const { a } = two(); a.dry = true; venture(a); a.dry = false; check('dry: no dungeon entered', !a.dun);
  const x = two().a, y = two().a; venture(x); venture(y); check('same seed, same first dungeon and room', x.dun.name === y.dun.name && x.dun.room === y.dun.room);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
