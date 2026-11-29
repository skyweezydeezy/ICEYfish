// T-146 (CR 613.8): dependency between continuous effects of one layer, timestamps otherwise (613.7), loops fall back to timestamps (613.8b),
// an ability that applies in several layers is judged once (613.6). Synthetic effect records: the real cards are wired to this by the layer 4-6 stages.
const path = require('path');
const G = require(path.join(__dirname, '..', '..', 'goldfish', 'static', 'sim.js')), L = G.layers;
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const S = (...a) => new Set(a);
const sub = o => [...o.subtypes].sort().join('+');

// ---- Blood Moon + Urborg, Tomb of Yawgmoth (layer 4) ----
const lands = () => ({ objs: {
  forest: { types: S('Land'), subtypes: S('Forest'), abilities: S(), basic: true },
  urb: { types: S('Land'), subtypes: S(), abilities: S('urborg'), basic: false },
  tower: { types: S('Land'), subtypes: S('Urza\'s', 'Tower'), abilities: S('mana'), basic: false } } });
const moon = ts => ({ layer: '4', ts, group: 'moon', appliesTo: st => Object.keys(st.objs).filter(i => st.objs[i].types.has('Land') && !st.objs[i].basic),
  apply(st) { for (const i of this.appliesTo(st)) { st.objs[i].subtypes = S('Mountain'); st.objs[i].abilities = S(); } } });          // CR 305.7: loses abilities and land types
const urborg = ts => ({ layer: '4', ts, group: 'urborg', exists: st => st.objs.urb.abilities.has('urborg'), appliesTo: st => Object.keys(st.objs).filter(i => st.objs[i].types.has('Land')),
  apply(st) { for (const i of this.appliesTo(st)) st.objs[i].subtypes.add('Swamp'); } });

T('Blood Moon and Urborg: Blood Moon first whatever the timestamps; nothing but the printed land types change', () => {
  for (const [mt, ut] of [[1, 2], [2, 1]]) {
    const st = L.evaluate(lands(), [moon(mt), urborg(ut)]);
    check(`Moon ts ${mt}, Urborg ts ${ut}: Forest stays a Forest (no Swamp)`, sub(st.objs.forest) === 'Forest', sub(st.objs.forest));
    check(`   Urborg and the Tower are plain Mountains`, sub(st.objs.urb) === 'Mountain' && sub(st.objs.tower) === 'Mountain', sub(st.objs.urb) + ' ' + sub(st.objs.tower));
    check(`   Urborg lost its ability`, st.objs.urb.abilities.size === 0);
  }
});
T('Urborg alone: every land is also a Swamp', () => {
  const st = L.evaluate(lands(), [urborg(1)]);
  check('all three lands are Swamps', ['forest', 'urb', 'tower'].every(i => st.objs[i].subtypes.has('Swamp')), sub(st.objs.forest));
});
T('the order itself: the dependent effect goes after the one it depends on', () => {
  const st = lands(), m = moon(2), u = urborg(1);
  check('Urborg (older) depends on Blood Moon', L.dependsOn(u, m, st) === true);
  check('Blood Moon does not depend on Urborg', L.dependsOn(m, u, st) === false);
  check('order: Moon, Urborg', L.order([u, m], st).map(e => e.group).join() === 'moon,urborg');
});
T('without the check (plain timestamp order) the answer would be wrong, which is the bug this fixes', () => {
  const st = lands(); for (const e of [urborg(1), moon(2)].sort((a, b) => a.ts - b.ts)) if (!e.exists || e.exists(st)) e.apply(st);
  check('timestamp order alone leaves the Forest a Swamp', st.objs.forest.subtypes.has('Swamp'));
});

// ---- Loops: two effects that each depend on the other go by timestamp (613.8b) ----
T('a dependency loop falls back to timestamp order', () => {
  const log = [];
  const mk = (n, ts) => ({ layer: '4', ts, group: n, dependsOn: () => true, apply() { log.push(n); } });
  const st = { objs: {} }; L.evaluate(st, [mk('b', 2), mk('a', 1), mk('c', 3)]); 
  check('applied a, b, c', log.join() === 'a,b,c', log.join());
});
T('an effect that depends on a loop member waits for the loop, then the rest follow', () => {
  const log = [], x = { layer: '4', ts: 1, group: 'x', dependsOn: o => o.group === 'a' || o.group === 'b', apply() { log.push('x'); } };
  const a = { layer: '4', ts: 2, group: 'a', dependsOn: o => o.group === 'b', apply() { log.push('a'); } }, b = { layer: '4', ts: 3, group: 'b', dependsOn: o => o.group === 'a', apply() { log.push('b'); } };
  L.evaluate({ objs: {} }, [b, x, a]);
  check('a and b (loop, by timestamp) before x', log.join() === 'a,b,x', log.join());
});
T('effects with no hook are ordered by timestamp only and cost nothing', () => {
  const out = L.order([{ layer: '7c', ts: 3 }, { layer: '7c', ts: 1 }, { layer: '7c', ts: 2 }], { objs: {} }).map(e => e.ts);
  check('1,2,3', out.join() === '1,2,3');
});

// ---- Opalescence + Humility (layers 4, 6, 7b) ----
const board = () => ({ objs: {
  opal: { types: S('Enchantment'), subtypes: S(), abilities: S('opalescence'), mv: 4, p: null, t: null },
  humi: { types: S('Enchantment'), subtypes: S(), abilities: S('humility'), mv: 4, p: null, t: null },
  ward: { types: S('Enchantment'), subtypes: S(), abilities: S('lifelinkish'), mv: 2, p: null, t: null } } });
const isCr = o => o.types.has('Creature');
const opal4 = ts => ({ layer: '4', ts, group: 'opal', exists: st => st.objs.opal.abilities.has('opalescence'), appliesTo: st => Object.keys(st.objs).filter(i => i !== 'opal' && st.objs[i].types.has('Enchantment')), apply(st) { for (const i of this.appliesTo(st)) st.objs[i].types.add('Creature'); } });
const opal7 = ts => ({ layer: '7b', ts, group: 'opal', exists: st => st.objs.opal.abilities.has('opalescence'), appliesTo: st => Object.keys(st.objs).filter(i => i !== 'opal' && st.objs[i].types.has('Enchantment')), apply(st) { for (const i of this.appliesTo(st)) st.objs[i].p = st.objs[i].t = st.objs[i].mv; } });
const humi6 = ts => ({ layer: '6', ts, group: 'humi', exists: st => st.objs.humi.abilities.has('humility'), appliesTo: st => Object.keys(st.objs).filter(i => isCr(st.objs[i])), apply(st) { for (const i of this.appliesTo(st)) st.objs[i].abilities = S(); } });
const humi7 = ts => ({ layer: '7b', ts, group: 'humi', exists: st => st.objs.humi.abilities.has('humility'), appliesTo: st => Object.keys(st.objs).filter(i => isCr(st.objs[i])), apply(st) { for (const i of this.appliesTo(st)) st.objs[i].p = st.objs[i].t = 1; } });
const pt = o => o.p + '/' + o.t;
T('Opalescence older than Humility: the other enchantments, Humility included, are 1/1 without abilities; Opalescence stays an enchantment', () => {
  const st = L.evaluate(board(), [opal4(1), opal7(1), humi6(2), humi7(2)]);
  check('Humility is a 1/1 creature with no abilities', isCr(st.objs.humi) && pt(st.objs.humi) === '1/1' && st.objs.humi.abilities.size === 0, pt(st.objs.humi));
  check('the other enchantment is a 1/1 with no abilities', isCr(st.objs.ward) && pt(st.objs.ward) === '1/1' && st.objs.ward.abilities.size === 0);
  check('Opalescence is not a creature and keeps its ability', !isCr(st.objs.opal) && st.objs.opal.abilities.has('opalescence'));
});
T('Humility older than Opalescence: they are sized by their mana value, still without abilities', () => {
  const st = L.evaluate(board(), [humi6(1), humi7(1), opal4(2), opal7(2)]);
  check('Humility is a 4/4 with no abilities (its own effect kept applying: 613.6)', isCr(st.objs.humi) && pt(st.objs.humi) === '4/4' && st.objs.humi.abilities.size === 0, pt(st.objs.humi));
  check('the other enchantment is a 2/2 with no abilities', pt(st.objs.ward) === '2/2' && st.objs.ward.abilities.size === 0, pt(st.objs.ward));
});
T('chars() lists a permanent\'s effects in layer order', () => {
  const fs = require('fs'), root = path.join(__dirname, '..', '..');
  const r = JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', 'frodo-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
  const g = G.simulate(d, { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 41);
  let ok = true, n = 0; for (const p of g.battlefield) { const e = G.chars(g, p).effects.map(x => L.LAYER_ORDER.indexOf(x.layer)); n++; for (let i = 1; i < e.length; i++) if (e[i] < e[i - 1]) ok = false; }
  check('layers never go backwards on ' + n + ' permanents', ok && n > 3);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
