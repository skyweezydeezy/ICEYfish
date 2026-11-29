// T-146 (engine fixes 2, task A): "destroy target nonblack creature" and kin keep their colour / type exclusion: the autopilot, a seated person's pick list and the
// resolution check all skip illegal targets, and a spell with no legal target is not cast.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Doom Blade', 'Go for the Throat', 'Cast Down', 'Utter End', 'Shriekmaw', 'Snuff Out', 'Shoot the Sheriff', 'Serra Angel', 'Vampire Nighthawk', 'Llanowar Elves', 'Command Tower', 'Sol Ring', 'Birds of Paradise', 'Forest', 'Mountain'];
const find = n => Object.assign({}, L.db().byName.get(n), { qty: 1 });
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const lands = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const fx = n => by(n).a.spellFx.find(f => f.type === 'removal');
check('Doom Blade: the parser keeps the colour exclusion', !!fx('Doom Blade') && fx('Doom Blade').excl && fx('Doom Blade').excl.col.join() === 'B');
check('Go for the Throat: nonartifact; Cast Down: nonlegendary', fx('Go for the Throat').excl.not.join() === 'artifact' && fx('Cast Down').excl.not.join() === 'legendary');
check('Shriekmaw (trigger): nonartifact, nonblack', (() => { const f = by('Shriekmaw').a.triggers.flatMap(t => t.fx).find(x => x.type === 'removal'); return !!f && f.excl.not.join() === 'artifact' && f.excl.col.join() === 'B'; })());
check('Utter End (nonland permanent) is unchanged: no exclusion record', !fx('Utter End').excl);
check('Shoot the Sheriff (non-outlaw) is not approximated: no exclusion record', !(fx('Shoot the Sheriff') || {}).excl);
// real opponent: a black and a nonblack creature
{ const [g, b] = mirror(); const blk = put(b, 'Vampire Nighthawk'), ang = put(b, 'Serra Angel'); lands(g, 4); g.hand = [{ iid: g.nextIid++, card: by('Doom Blade') }]; G.castPhase(g);
  check('Doom Blade (autopilot): takes the nonblack creature and spares the black one', !b.battlefield.includes(ang) && b.battlefield.includes(blk), b.battlefield.map(q => q.card.name)); }
{ const [g, b] = mirror(); const blk = put(b, 'Vampire Nighthawk'); lands(g, 4); g.hand = [{ iid: g.nextIid++, card: by('Doom Blade') }]; G.castPhase(g);
  check('Doom Blade: only black creatures on their side: not cast, they keep it, the card stays in hand', b.battlefield.includes(blk) && g.hand.length === 1); }
{ const [g, b] = mirror(); const blk = put(b, 'Vampire Nighthawk'); const ev = []; G.applyEffects(g, by('Doom Blade').a.spellFx, null, ev, null);
  check('Doom Blade forced with no legal target: nothing dies', b.battlefield.includes(blk)); }
{ const [g, b] = mirror(); const bot = put(b, 'Sol Ring'), ang = put(b, 'Serra Angel'); lands(g, 4); g.hand = [{ iid: g.nextIid++, card: by('Go for the Throat') }]; G.castPhase(g);
  check('Go for the Throat: an artifact is not a legal target (it takes the Angel)', !b.battlefield.includes(ang) && b.battlefield.includes(bot)); }
{ const [g, b] = mirror(); const ev = []; const elves = put(b, 'Llanowar Elves'); G.applyEffects(g, by('Shriekmaw').a.triggers.find(t => t.fx.some(f => f.type === 'removal')).fx, null, ev, null);
  check('Shriekmaw trigger: kills a nonblack nonartifact creature', !b.battlefield.includes(elves)); }
{ const [g, b] = mirror(); const blk = put(b, 'Vampire Nighthawk'); G.applyEffects(g, by('Shriekmaw').a.triggers.find(t => t.fx.some(f => f.type === 'removal')).fx, null, [], null);
  check('Shriekmaw trigger: a black creature survives', b.battlefield.includes(blk)); }
// a seated person: the pick list leaves the black creature out
{ const [g, b] = mirror(); const blk = put(b, 'Vampire Nighthawk'), ang = put(b, 'Serra Angel'); lands(g, 4);
  const qs = seated(g, (d, q) => d.options && d.options[0], () => G.applyEffects(g, by('Doom Blade').a.spellFx, null, [], null));
  const q = qs.find(x => x.d.kind === 'target' && x.d.what === 'removal');
  check('Doom Blade (seated person): the pick list holds the Angel and not the black creature', !!q && q.d.options.includes(ang) && !q.d.options.includes(blk), q && q.d.options.map(o => o.card.name)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
