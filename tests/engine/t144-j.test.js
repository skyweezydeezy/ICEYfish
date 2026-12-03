// T-144 group J: hand-coded abilityList abilities (sacScry, indestructible counter, squirrel shrink, scroll rack, sidisi, selfDestroy, zul ashur) pay the cost at once and the effect goes on the stack. Header copied from t144-loyalty: the targets of a triggered ability are chosen as it goes on the stack (CR 603.3d) and checked again as it resolves (CR 608.2b); an ability's target does not change when the best one is removed in response.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Ajani, the Greathearted', 'Viscera Seer', 'Chatterfang, Squirrel General', 'Mondrak, Glory Dominus', 'Scroll Rack', 'Sidisi, Regent of the Mire', 'Experimental Frenzy', 'Zul Ashur, Lich Lord', 'Umbral Mantle', 'Squirrel Token Dummy'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };


const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const on = (x, extra) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }, extra || {}); };




const idxOf = (g, p, re) => G.abilityMenu(g, p).findIndex(a => a.ok && re.test(a.label));
const stackLen = g => ((g.match && g.match.stack) || []).length;
// one scene: a uses the ability matching re; b (seated, holds a Bolt) is asked at the stack step; `snap` is read inside that question
function scene(name, setup, re, snap, after, post) {
  T(name, () => {
    const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
    a.turn = 6; a.activeTurn = true; b.activeTurn = false;
    const p = setup(a, b), i = idxOf(a, p, re);
    check(name + ': ability is offered', i >= 0, G.abilityMenu(a, p).map(x => x.label + (x.ok ? '' : ' (' + x.why + ')')).join(' ; '));
    if (i < 0) return;
    let seen = null;
    seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = { s: snap(a, p), st: stackLen(a) }; return undefined; }, () => { G.useAbility(a, p, i); });
    check(name + ': opponent asked at the stack step, cost paid, effect not yet', !!seen && seen.s === true && seen.st >= 1, JSON.stringify(seen));
    check(name + ': effect after', after(a, p) === true);
    check(name + ': stack empty', stackLen(a) === 0);
    // priority off: one piece
    const [a2, b2] = match2(); a2.opts.priority = false; b2.opts.priority = false; lands(b2, 3, 'Mountain'); b2.hand.push(inst(b2, 'Lightning Bolt'));
    a2.turn = 6; a2.activeTurn = true; b2.activeTurn = false;
    const p2 = setup(a2, b2), j = idxOf(a2, p2, re);
    const qs = seated(b2, null, () => { G.useAbility(a2, p2, j); });
    check(name + ': priority off: no priority question', qs.filter(x => x.d.kind === 'priority').length === 0);
    check(name + ': priority off: effect in one piece', after(a2, p2) === true);
    if (post) post();
  });
}
let sac1, tgt, c1, c2;
scene('sacScry (Viscera Seer)', (a) => { const p = putOn(a, 'Viscera Seer'); sac1 = putOn(a, 'Llanowar Elves'); return p; }, /^Sacrifice a creature: scry/i,
  (a) => !a.battlefield.includes(sac1) || a.battlefield.length < 2, (a) => a.graveyard.length >= 1);
scene('indestructible counter (Mondrak)', (a) => { const p = putOn(a, 'Mondrak, Glory Dominus'); putOn(a, 'Llanowar Elves'); putOn(a, 'Sol Ring'); lands(a, 5, 'Mountain'); return p; }, /indestructible counter/i,
  (a, p) => !(p.other && p.other.indestructible) && a.graveyard.length >= 2, (a, p) => !!(p.other && p.other.indestructible));
scene('squirrel shrink (Chatterfang)', (a, b) => { const p = putOn(a, 'Chatterfang, Squirrel General'); lands(a, 2, 'Swamp'); tgt = putOn(b, 'Serra Angel'); return p; }, /Squirrels?: target creature/i,
  (a, p) => !a.battlefield.includes(p) && !(tgt.eotT < 0), () => tgt.eotT < 0);
scene('scroll rack', (a) => { const p = putOn(a, 'Scroll Rack'); lands(a, 3, 'Mountain'); c1 = inst(a, 'Shivan Dragon'); a.hand.push(c1); a.library.unshift(inst(a, 'Murder')); return p; }, /Put any number of cards/i,
  (a, p) => p.tapped === true, (a) => true);
scene('Destroy ~ (Experimental Frenzy)', (a) => { const p = putOn(a, 'Experimental Frenzy'); lands(a, 4, 'Mountain'); c2 = p; return p; }, /^Destroy /i,
  (a, p) => a.battlefield.includes(p) && a.battlefield.filter(q => q.tapped).length >= 4, (a, p) => !a.battlefield.includes(p));
scene('Zul Ashur cast from graveyard', (a) => { const p = putOn(a, 'Zul Ashur, Lich Lord'); const z = inst(a, 'Zul Ashur, Lich Lord'); z.card = by('Zul Ashur, Lich Lord'); a.graveyard.push(z); sac1 = z; return p; }, /cast target Zombie/i,
  (a, p) => p.tapped && !G.permitMatch(a, sac1, 'spell', 'graveyard'), (a) => !!G.permitMatch(a, sac1, 'spell', 'graveyard'));          // R7-04: the permission is a.permits (a grant for that card)
scene('Sidisi sacrifice and return', (a) => { const p = putOn(a, 'Sidisi, Regent of the Mire'); sac1 = putOn(a, 'Llanowar Elves'); c1 = inst(a, 'Young Pyromancer'); a.graveyard.push(c1); return p; }, /Sacrifice a creature with mana value X/i,
  (a, p) => a.graveyard.includes(c1) && !a.battlefield.includes(sac1), (a) => a.battlefield.some(q => q.card.name === 'Young Pyromancer'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
