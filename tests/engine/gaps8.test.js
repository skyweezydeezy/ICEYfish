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
const NAMES = ['Falco Spara, Pactweaver', 'Diamond City', 'Protection Magic', 'Singer of Swift Rivers', 'Titan of Industry', 'Lightning Bolt', 'Doom Blade', 'Serra Angel', 'Llanowar Elves', 'Wrath of God', 'Mountain', 'Island', 'Forest', 'Swamp', 'Plains'];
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
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
