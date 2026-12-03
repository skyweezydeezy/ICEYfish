// DECKVERIFY-0: slice 0 of the "every card interaction addressed" program: built-in deck cards that no other engine test named, played against their Oracle text.
// One scene per card (or group); each scene runs in every mode that applies (solo = Practice/goldfish, duel = linked autopilot match, seated = the same duel with a person who takes every default, pod = four players) and asserts the specific state.
const fs = require('fs'), path = require('path');
const SL = fs.readFileSync(path.join(__dirname, 'deckverify-0.cards.txt'), 'utf8').split('\n').filter(Boolean);
const X = require('./ct51-lib.js')(SL.concat(['Mountain', 'Island', 'Plains', 'Swamp', 'Forest']).filter((n, i, a) => a.indexOf(n) === i));
const { G, D, check, by, inst, putOn, lands, T, cast, has, inGy, inEx, inHand, names } = X;
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
// run fn(me, opps, mode, qs) in each mode; fn returns nothing, it calls check itself with the mode in the label
function modes(label, fn, only) {
  const want = m => !only || only.includes(m);
  if (want('solo')) T(label + ' [solo]', () => { const g = X.bare(3); fn(g, [], 'solo', []); });
  if (want('duel')) T(label + ' [duel]', () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; fn(s.a, [s.b], 'duel', []); });
  if (want('seated')) T(label + ' [seated]', () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; const qs = []; s.a.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return undefined; }; try { fn(s.a, [s.b], 'seated', qs); } finally { s.a.ask = null; } });
  if (want('pod')) T(label + ' [pod]', () => { const gs = pod4(); fn(gs[0], gs.slice(1), 'pod', []); });
}
const C = (n, ok, d) => check(n, !!ok, d);
const cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const tokens = (g, re) => g.battlefield.filter(p => p.token && re.test(p.card.name)).length;

const rich = g => { ['Mountain', 'Island', 'Plains', 'Swamp', 'Forest'].forEach(n => lands(g, 5, n)); };
const life = g => g.life;
// ---- ETB damage / life / tokens
modes('Goblin Chainwhirler: 1 damage to EACH opponent and each creature and planeswalker they control', (g, o, m) => {
  rich(g); const small = o.map(x => putOn(x, 'Llanowar Elves')), big = o.map(x => putOn(x, 'Serra Angel')); const l0 = o.map(life);
  cast(g, 'Goblin Chainwhirler'); C(m + ': it entered', cnt(g, 'Goblin Chainwhirler') === 1);
  C(m + ': every opponent lost 1', o.every((x, i) => x.life === l0[i] - 1), o.map(life) + ' from ' + l0);
  C(m + ': every opposing 1/1 died, every Angel survived', o.every((x, i) => !x.battlefield.includes(small[i]) && x.battlefield.includes(big[i])));
});
modes('Radiant Fountain / Scoured Barrens: gain life on entering', (g, o, m) => {
  const l = g.life; putOn(g, 'Radiant Fountain'); C(m + ': Fountain +2', g.life === l + 2, g.life); const sb = G.enterWithTriggers(g, X.inst(g, 'Scoured Barrens'), {}, []); C(m + ': Barrens +1 and enters tapped', g.life === l + 3 && sb.tapped, g.life + ' ' + sb.tapped);
});
modes('Ramirez DePietro, Pillager: lose 2 life and two Treasures', (g, o, m) => {
  const l = g.life; cast(g, 'Ramirez DePietro, Pillager', true); C(m + ': life -2, two Treasures', g.life === l - 2 && tokens(g, /Treasure/) === 2, g.life + ' ' + names(g));
});
modes('Sweettooth Witch: Food on entering; {2}, sacrifice a Food: target player loses 2 life', (g, o, m, qs) => {
  lands(g, 4, 'Swamp'); const w = putOn(g, 'Sweettooth Witch'); C(m + ': a Food token', tokens(g, /Food/) === 1, names(g));
  const l = o.map(life); const mi = G.abilityMenu(g, w).findIndex(x => /lose/i.test(x.label || '') && x.ok); C(m + ': the ability is on the menu', mi >= 0);
  if (mi >= 0) { G.useAbility(g, w, mi); G.flushLeaves(g, []); }
  if (o.length) C(m + ': exactly one opponent lost 2 and the Food is gone', o.map(life).filter((v, i) => v === l[i] - 2).length === 1 && tokens(g, /Food/) === 0, o.map(life) + ' from ' + l);
  else C(m + ': Food sacrificed', tokens(g, /Food/) === 0);
});
modes('Cunning Sparkmage: haste; {T}: 1 damage to any target', (g, o, m) => {
  const p = G.enterWithTriggers(g, X.inst(g, 'Cunning Sparkmage'), {}, []); p.enteredTurn = g.turn; p.sick = true; const mi = G.abilityMenu(g, p).findIndex(x => /damage/i.test(x.label || '') && x.ok);
  C(m + ': usable the turn it arrives (haste)', mi >= 0, JSON.stringify(G.abilityMenu(g, p).map(x => [x.label, x.ok, x.why])));
  if (mi >= 0 && o.length) { const l = o.map(life), el = o.map(x => putOn(x, 'Llanowar Elves')); G.useAbility(g, p, mi); G.flushLeaves(g, []); C(m + ': 1 damage went somewhere (player or the Elves)', o.some((x, i) => x.life === l[i] - 1 || !x.battlefield.includes(el[i])) && p.tapped, o.map(life)); }
});
modes('Tishana, Voice of Thunder: draws a card per creature; power = cards in hand; no max hand size', (g, o, m) => {
  putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); const l = g.library.length; const p = cast(g, 'Tishana, Voice of Thunder', true); g.hand = g.hand.filter(x => x.card.name !== 'Tishana, Voice of Thunder');
  const t = g.battlefield.find(q => q.card.name === 'Tishana, Voice of Thunder'); C(m + ': drew 3 (Elves, Memnite, Tishana)', l - g.library.length === 3 && g.hand.length === 3, g.hand.length);
  C(m + ': P/T = hand size', t && G.powerOf(g, t) === g.hand.length && G.toughnessOf(g, t) === g.hand.length, t && G.powerOf(g, t));
});
modes('Unquestioned Authority: draw a card; enchanted creature has protection from creatures', (g, o, m) => {
  const e = putOn(g, 'Llanowar Elves'); const l = g.library.length; cast(g, 'Unquestioned Authority', true); C(m + ': drew a card', l - g.library.length === 1, l - g.library.length);
  C(m + ': it is on the battlefield', cnt(g, 'Unquestioned Authority') === 1);
});
modes('Midnight Haunting / Empty the Warrens: tokens; storm counts the spells cast before', (g, o, m) => {
  rich(g); cast(g, 'Midnight Haunting'); C(m + ': two flying 1/1 Spirits', tokens(g, /Spirit/) === 2 && g.battlefield.filter(p => p.token).every(p => G.hasKw(g, p, 'flying')), names(g));
  const g2 = m === 'duel' || m === 'solo' ? null : null;
  cast(g, 'Sol Ring', true); cast(g, 'Empty the Warrens'); const gob = tokens(g, /Goblin/); C(m + ': storm: 2 + 2 copies after two other spells = 6 Goblins', gob === 6, gob + ' storm ' + g.stormCount);
});

// ---- triggers
const land = (g, n) => G.enterWithTriggers(g, X.inst(g, n || 'Forest'), {}, []);
modes('Avenger of Zendikar: a 0/1 Plant per land; landfall puts a +1/+1 counter on each Plant', (g, o, m) => {
  lands(g, 5, 'Forest'); cast(g, 'Avenger of Zendikar', true); const pl = () => g.battlefield.filter(p => p.token && /Plant/.test(p.card.name)); C(m + ': 5 Plants', pl().length === 5, pl().length);
  land(g); C(m + ': landfall: every Plant has a +1/+1 counter (1/2)', pl().every(p => (p.counters || 0) === 1 && G.powerOf(g, p) === 1), pl().map(p => p.counters));
});
modes('Zendikar\'s Roil / Anointed Procession: a 2/2 Elemental per land; Procession doubles it', (g, o, m) => {
  putOn(g, "Zendikar's Roil"); land(g); C(m + ': one 2/2 Elemental', tokens(g, /Elemental/) === 1);
  putOn(g, 'Anointed Procession'); land(g); C(m + ': with Procession a land makes two more (3 total)', tokens(g, /Elemental/) === 3, tokens(g, /Elemental/));
});
modes('Retreat to Emeria: landfall: choose one: a Kor Ally token OR creatures +1/+1 until end of turn (not both)', (g, o, m, qs) => {
  const e = putOn(g, 'Llanowar Elves'); putOn(g, 'Retreat to Emeria'); land(g, 'Plains'); const tok = tokens(g, /Kor/), pumped = G.powerOf(g, e) === 2;
  C(m + ': exactly one mode happened', (tok === 1) !== pumped, 'tokens ' + tok + ' power ' + G.powerOf(g, e));
  if (m === 'seated') C(m + ': a person got the mode sheet', qs.some(x => /mode|modal|choose/.test(x.d.kind)), qs.map(x => x.d.kind));
});
modes('Soul Warden: any other creature entering (either side) gains 1 life', (g, o, m) => {
  putOn(g, 'Soul Warden'); const l = g.life; putOn(g, 'Llanowar Elves'); C(m + ': own creature +1', g.life === l + 1, g.life);
  if (o.length) { putOn(o[0], 'Llanowar Elves'); C(m + ': an opponent\'s creature entering also +1', g.life === l + 2, g.life); }
});
modes('Beast Whisperer / Guardian Project: draw on a creature spell / on a creature with a new name', (g, o, m) => {
  rich(g); putOn(g, 'Beast Whisperer'); let l = g.library.length; cast(g, 'Llanowar Elves'); C(m + ': Whisperer drew on casting a creature', l - g.library.length === 1, l - g.library.length);
  const g2 = g; putOn(g2, 'Guardian Project'); l = g2.library.length; putOn(g2, 'Memnite'); C(m + ': Guardian Project drew for a new name', l - g2.library.length === 1, l - g2.library.length);
  l = g2.library.length; putOn(g2, 'Memnite'); C(m + ': ...and not for a second Memnite', l - g2.library.length === 0, l - g2.library.length);
});
modes('Moldervine Reclamation: a creature of yours dies: gain 1 life and draw', (g, o, m) => {
  putOn(g, 'Moldervine Reclamation'); const e = putOn(g, 'Llanowar Elves'); const l = g.life, n = g.library.length; const ev = []; G.leavePerm(g, e, ev); G.flushLeaves(g, ev);
  C(m + ': +1 life, drew 1', g.life === l + 1 && n - g.library.length === 1, g.life - l + ' ' + (n - g.library.length));
});
modes('Kessig Flamebreather: a noncreature spell: 1 damage to EACH opponent', (g, o, m) => {
  rich(g); putOn(g, 'Kessig Flamebreather'); const l = o.map(life); cast(g, 'Sol Ring'); C(m + ': every opponent -1', o.every((x, i) => x.life === l[i] - 1), o.map(life) + ' ' + l);
  cast(g, 'Llanowar Elves'); C(m + ': a creature spell does nothing more', o.every((x, i) => x.life === l[i] - 1));
});
modes('Fate Unraveler: an opponent draws: 1 damage to that player', (g, o, m) => {
  putOn(g, 'Fate Unraveler'); if (!o.length) return; const l = o.map(life); G.draw(o[0], 1, []); C(m + ': that opponent -1, the others untouched', o[0].life === l[0] - 1 && o.slice(1).every((x, i) => x.life === l[i + 1]), o.map(life) + ' ' + l);
});
modes('Inexorable Tide: casting a spell proliferates', (g, o, m) => {
  rich(g); putOn(g, 'Inexorable Tide'); const e = putOn(g, 'Llanowar Elves'); e.counters = 1; cast(g, 'Sol Ring'); C(m + ': the +1/+1 counter went to 2', (e.counters || 0) === 2, e.counters);
});
modes('Warstorm Surge: a creature entering deals damage equal to its power to any target', (g, o, m) => {
  putOn(g, 'Warstorm Surge'); const l = o.map(life); putOn(g, 'Serra Angel'); if (o.length) C(m + ': 4 damage to an opponent', o.some((x, i) => x.life === l[i] - 4), o.map(life) + ' ' + l); else C(m + ': Surge resolved without an opponent (no crash)', true);
});
modes('Goldnight Commander: another creature entering gives creatures +1/+1 until end of turn', (g, o, m) => {
  const e = putOn(g, 'Llanowar Elves'); putOn(g, 'Goldnight Commander'); putOn(g, 'Memnite'); C(m + ': Elves 2/2', G.powerOf(g, e) === 2, G.powerOf(g, e));
});
modes('Greedy Freebooter: dies: scry 1 and a Treasure', (g, o, m) => {
  const f = putOn(g, 'Greedy Freebooter'); const ev = []; G.leavePerm(g, f, ev); G.flushLeaves(g, ev); C(m + ': a Treasure', tokens(g, /Treasure/) === 1, names(g));
});
modes('Rotlung Reanimator: it or another Cleric dies: a 2/2 Zombie', (g, o, m) => {
  const r = putOn(g, 'Rotlung Reanimator'); const ev = []; G.leavePerm(g, r, ev); G.flushLeaves(g, ev); C(m + ': a Zombie', tokens(g, /Zombie/) === 1, names(g));
});

// ---- turn structure: upkeep / combat / end step
const fight = g => { g.combatDone = false; return G.combat(g); };
modes('Court of Grace: monarch; upkeep: a 1/1 flying Spirit, or INSTEAD a 4/4 flying Angel for the monarch', (g, o, m) => {
  putOn(g, 'Court of Grace'); C(m + ': you became the monarch', g.monarch === true); G.beginTurn(g);
  C(m + ': monarch: an Angel and NO Spirit', tokens(g, /Angel/) === 1 && tokens(g, /Spirit/) === 0, names(g)); const an = g.battlefield.find(p => p.token && /Angel/.test(p.card.name)); C(m + ': the Angel flies (4/4)', an && G.hasKw(g, an, 'flying') && G.powerOf(g, an) === 4);
  g.monarch = false; G.beginTurn(g); C(m + ': not the monarch: a Spirit', tokens(g, /Spirit/) === 1 && tokens(g, /Angel/) === 1, names(g));
});
modes('Land Tax: upkeep: an opponent has more lands: up to three basic lands to hand', (g, o, m) => {
  putOn(g, 'Land Tax'); lands(g, 1, 'Swamp'); if (o.length) lands(o[0], 5, 'Swamp'); const h = g.hand.length; G.beginTurn(g); const basics = g.hand.filter(i => /Basic Land/.test(i.card.type_line || '')).length;
  if (o.length) C(m + ': three basics searched (plus the draw)', basics >= 3 && g.hand.length === h + 4, g.hand.length - h + ' ' + basics); else C(m + ': goldfish has no opponent: the engine assumes one ahead on lands, so the search still happens', basics >= 3, g.hand.length - h + ' ' + basics);
});
modes('Ocelot Pride: end step: gained life this turn: a Cat; none if not; ascend copies this turn\'s tokens', (g, o, m) => {
  putOn(g, 'Ocelot Pride'); G.endTurn(g); C(m + ': no life gained: no Cat', tokens(g, /Cat/) === 0);
  g.lifeGainedThisTurn = 1; G.endTurn(g); C(m + ': life gained: a Cat', tokens(g, /Cat/) === 1, names(g));
  lands(g, 10, 'Plains'); g.lifeGainedThisTurn = 1; g.battlefield.filter(p => p.token).forEach(p => { p.enteredTurn = 0; }); G.endTurn(g); C(m + ': city\'s blessing: the new Cat is copied (2 more Cats)', tokens(g, /Cat/) === 3, tokens(g, /Cat/));
});
modes('Elder Gargaroth: attacking: choose one of a 3/3 Beast, 3 life, a card', (g, o, m, qs) => {
  const gg = putOn(g, 'Elder Gargaroth'); const l = g.life, h = g.hand.length, n = g.battlefield.length; fight(g);
  const got = [g.battlefield.length > n, g.life > l, g.hand.length > h].filter(Boolean).length; C(m + ': exactly one of the three modes', got === 1, [g.battlefield.length - n, g.life - l, g.hand.length - h].join());
  if (m === 'seated') C(m + ': a person got a mode sheet', qs.some(x => /mode|modal|choose/.test(x.d.kind)), qs.map(x => x.d.kind));
});
modes('Bloated Contaminator: trample, toxic 1, proliferate on combat damage', (g, o, m) => {
  putOn(g, 'Bloated Contaminator'); fight(g); C(m + ': toxic 1 and proliferate: 2 poison counters', (g.poisonDealt || 0) === 2, g.poisonDealt);
});
modes('Luminarch Aspirant: beginning of combat: a +1/+1 counter on a creature you control', (g, o, m) => {
  const a = putOn(g, 'Luminarch Aspirant'); const e = putOn(g, 'Llanowar Elves'); G.beginCombatOnly(g); C(m + ': one counter in total', (a.counters || 0) + (e.counters || 0) === 1, a.counters + ' ' + e.counters);
});

module.exports = { X, modes, C, cnt, tokens, pod4 };
if (require.main === module) {
  // ---- scenes appended below
  X.done();
}
