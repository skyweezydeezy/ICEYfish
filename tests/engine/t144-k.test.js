// T-144 group K: the autopilot routines zombieAbilities, deathTaxAbilities and raiderAbilities (G.useAbilities): the cost is paid when the ability is activated, the effect resolves after the opponent had priority.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Hullbreaker Horror', 'Redirect Lightning', 'Murder', 'Lightning Bolt', 'Wurmcoil Engine', 'Serra Angel', 'Shivan Dragon', 'Mountain', 'Swamp', 'Island', 'Sol Ring', 'Llanowar Elves', 'Young Pyromancer', 'Cemetery Reaper', 'Priest of Forgotten Gods', 'Reckless Lackey', 'Greed', 'Serra Angel'];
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
const tok = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) { const p = putOn(g, name || 'Llanowar Elves'); p.token = true; o.push(p); } return o; };




// scene: [seat, setup() -> {snap(), done()}]: runs G.useAbilities with the opponent seated holding a Lightning Bolt
const scene = (title, mk, snap, after, extra) => {
  T(title + ': cost paid when the opponent is asked, effect after', () => {
    const [a, b] = match2(); on(a); on(b); lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.activeTurn = true; b.activeTurn = false; a.turn = 6;
    const ctx = mk(a, b); let seen = null;
    seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = snap(a, b, ctx); return undefined; }, () => { G.useAbilities(a); });
    check(title + ': the opponent was asked at the stack step', !!seen);
    check(title + ': at that moment only the cost was paid', seen && seen.cost === true && seen.eff === false, JSON.stringify(seen));
    check(title + ': afterwards the effect happened', after(a, b, ctx), '');
    check(title + ': the stack is empty afterwards', (a.match.stack || []).length === 0);
  });
  T(title + ': with opts.priority off it resolves in one piece and nothing is asked', () => {
    const [a, b] = match2(); a.opts.priority = false; b.opts.priority = false; lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt')); a.activeTurn = true; b.activeTurn = false; a.turn = 6;
    const ctx = mk(a, b);
    const qs = seated(b, null, () => { G.useAbilities(a); });
    check(title + ': no priority question', qs.filter(x => x.d.kind === 'priority').length === 0);
    check(title + ': effect happened', after(a, b, ctx), '');
  });
};
scene('Cemetery Reaper (zombieAbilities)', (a, b) => { const r = putOn(a, 'Cemetery Reaper'); const ls = lands(a, 3, 'Swamp'); b.graveyard.push(inst(b, 'Serra Angel')); return { r, ls }; },
  (a, b, c) => ({ cost: c.ls.filter(l => l.tapped).length === 3 || c.r.tapped, eff: a.battlefield.some(q => q.token && /Zombie/.test(q.card.name || '')) }),
  (a, b, c) => a.battlefield.some(q => q.token && /Zombie/.test(q.card.name || '')) && b.graveyard.length === 0 && b.exile.length === 1);
scene('Priest of Forgotten Gods (deathTaxAbilities)', (a, b) => { const r = putOn(a, 'Priest of Forgotten Gods'); const ts = tok(a, 4); b.battlefield.push(Object.assign(putOn(b, 'Serra Angel'))); return { r, ts }; },
  (a, b, c) => ({ cost: c.r.tapped && a.battlefield.filter(q => c.ts.includes(q)).length === 2, eff: b.battlefield.filter(q => q.card.name === 'Serra Angel').length < 1 }),
  (a, b, c) => b.battlefield.filter(q => q.card.name === 'Serra Angel').length < 2 && b.life === 38);
scene('Reckless Lackey (raiderAbilities)', (a, b) => { const r = putOn(a, 'Reckless Lackey'); lands(a, 3, 'Mountain'); a.combatDone = true; a.hand = []; return { r, h0: a.hand.length }; },
  (a, b, c) => ({ cost: !a.battlefield.includes(c.r), eff: a.hand.length > c.h0 }),
  (a, b, c) => !a.battlefield.includes(c.r) && a.hand.length === c.h0 + 1 && a.battlefield.some(q => q.token && /Treasure/.test(q.card.name || '')));
scene('Greed (raiderAbilities)', (a, b) => { const r = putOn(a, 'Greed'); lands(a, 3, 'Swamp'); a.combatDone = true; a.hand = []; a.life = 30; return { r, h0: 0 }; },
  (a, b, c) => ({ cost: a.life < 30, eff: a.hand.length > c.h0 }),
  (a, b, c) => a.life < 30 && a.hand.length === c.h0 + 1);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
