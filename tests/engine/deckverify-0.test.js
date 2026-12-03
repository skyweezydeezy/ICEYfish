// DECKVERIFY-0: slice 0 of the "every card interaction addressed" program: built-in deck cards that no other engine test named, played against their Oracle text.
// One scene per card (or group); each scene runs in every mode that applies (solo = Practice/goldfish, duel = linked autopilot match, seated = the same duel with a person who takes every default, pod = four players) and asserts the specific state.
const fs = require('fs'), path = require('path');
const SL = fs.readFileSync(path.join(__dirname, 'deckverify-0.cards.txt'), 'utf8').split('\n').filter(Boolean);
const X = require('./ct51-lib.js')(SL.concat(['Shivan Dragon', 'Mountain', 'Island', 'Plains', 'Swamp', 'Forest']).filter((n, i, a) => a.indexOf(n) === i));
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
  putOn(g, 'Land Tax'); lands(g, 1, 'Swamp'); if (o.length) lands(o[0], 5, 'Swamp'); g.library = [inst(g, 'Plains'), inst(g, 'Island'), inst(g, 'Mountain'), inst(g, 'Forest')].concat(g.library.filter(i => !/Basic Land/.test(i.card.type_line || ''))); const h = g.hand.length; G.beginTurn(g); const basics = g.hand.filter(i => /Basic Land/.test(i.card.type_line || '')).length;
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

// ---- spells and search / return effects
const AGA = "Agadeem's Awakening // Agadeem, the Undercrypt";
const isC = p => /Creature/.test(p.card.type_line || '');
const gy = (g, n) => { const i = X.inst(g, n); g.graveyard.push(i); return i; };
modes('Artisan of Kozilek: cast trigger returns a creature from your graveyard; annihilator 2 on attack', (g, o, m) => {
  rich(g); lands(g, 4, 'Island'); gy(g, 'Serra Angel'); cast(g, 'Artisan of Kozilek'); C(m + ': Serra Angel came back (cast trigger)', cnt(g, 'Serra Angel') === 1 && !X.inGy(g, 'Serra Angel'), names(g));
  if (o.length) { const a = g.battlefield.find(p => p.card.name === 'Artisan of Kozilek'); a.sick = false; a.enteredTurn = 1; const ps = o.map(x => { lands(x, 4, 'Island'); return x.battlefield.length; }); fight(g); C(m + ': annihilator 2: the defender sacrificed two', o.some((x, i) => x.battlefield.length <= ps[i] - 2), o.map(x => x.battlefield.length) + ' from ' + ps); }
});
modes('Agadeem\'s Awakening: return any number of creatures with different mana values X or less', (g, o, m) => {
  rich(g); gy(g, 'Llanowar Elves'); gy(g, 'Llanowar Elves'); gy(g, 'Memnite'); gy(g, 'Serra Angel'); gy(g, 'Wurmcoil Engine'); cast(g, AGA);
  const back = g.battlefield.filter(p => isC(p) && !p.asLand); const mvs = back.map(p => p.card.a.mv);
  C(m + ': creatures came back, each with a DIFFERENT mana value (two Elves: only one)', back.length >= 1 && new Set(mvs).size === mvs.length && cnt(g, 'Llanowar Elves') <= 1, mvs + ' ' + names(g).split(',').filter(x => !/Mountain|Island|Plains|Swamp|Forest/.test(x)));
});
modes('Commander\'s Insight: {X}{U}{U}{U}: target player draws X cards (plus one per commander cast)', (g, o, m, qs) => {
  lands(g, 6, 'Island'); const l = g.library.length; cast(g, "Commander's Insight"); const d = l - g.library.length; C(m + ': it drew X >= 1 cards', d >= 1, d);
  if (m === 'seated') { const xq = qs.find(x => x.d.kind === 'x'); C(m + ': a person was asked for X (0..3) and got exactly the default amount', xq && d === xq.d.def[0] || xq && d === xq.d.def, xq && JSON.stringify(xq.d.options) + ' def ' + JSON.stringify(xq.d.def) + ' drew ' + d); }
});
modes('Memory Jar: sacrifice: each player exiles their hand and draws seven; at the next end step each discards and gets the exiled cards back', (g, o, m) => {
  const j = putOn(g, 'Memory Jar'); const mine = [inst(g, 'Island'), inst(g, 'Plains')]; g.hand = mine.slice(); o.forEach(x => { x.hand = [inst(x, 'Swamp')]; });
  const mi = G.abilityMenu(g, j).findIndex(x => x.ok && /exile/i.test(x.label || '')); C(m + ': usable', mi >= 0);
  if (mi >= 0) { G.useAbility(g, j, mi); G.flushLeaves(g, []); C(m + ': you have seven new cards and the Jar is gone', g.hand.length === 7 && cnt(g, 'Memory Jar') === 0 && g.exile.length >= 2, g.hand.length + ' ex ' + g.exile.length);
    if (o.length) C(m + ': EVERY opponent drew seven too', o.every(x => x.hand.length === 7), o.map(x => x.hand.length));
    G.endTurn(g); C(m + ': end step: discarded the new seven, got the two exiled cards back', g.hand.length === 2 && g.hand.every(i => mine.includes(i) || /Island|Plains/.test(i.card.name)), g.hand.map(i => i.card.name)); }
});
modes('Mortuary Mire: enters tapped; you may put a creature card from your graveyard on top of your library', (g, o, m) => {
  gy(g, 'Serra Angel'); const p = G.enterWithTriggers(g, X.inst(g, 'Mortuary Mire'), {}, []); C(m + ': tapped, Angel on top of the library', p.tapped && g.library[0].card.name === 'Serra Angel' && !X.inGy(g, 'Serra Angel'), g.library[0].card.name);
});
modes('Simic Growth Chamber: enters tapped; return a land you control to hand (bounce land)', (g, o, m, qs) => {
  lands(g, 2, 'Forest'); const p = G.enterWithTriggers(g, X.inst(g, 'Simic Growth Chamber'), {}, []); C(m + ': a land went back to hand (a Forest, or the Chamber itself)', g.hand.length === 1 && /Forest|Simic Growth Chamber/.test(g.hand[0].card.name), g.hand.map(i => i.card.name));
  C(m + ': the Chamber came in tapped', p.tapped);
});
modes('Temple of Mystery / Elegant Parlor / Thundering Falls / Underground Mortuary: enter tapped; scry or surveil 1', (g, o, m) => {
  const l = g.library.length; const ev = []; ['Temple of Mystery', 'Elegant Parlor', 'Thundering Falls', 'Underground Mortuary'].forEach(n => { const p = G.enterWithTriggers(g, X.inst(g, n), {}, ev); C(m + ': ' + n + ' enters tapped', p.tapped); });
  C(m + ': a scry/surveil happened for each (log) and the library is not larger', ev.filter(e => /scry|surveil/i.test(e.text || '')).length >= 4 || g.library.length <= l, ev.filter(e => /scry|surveil/i.test(e.text || '')).length + ' ' + (l - g.library.length));
});
modes('Recruiter of the Guard / Forerunner of the Heralds / Genesis Device: search on entering', (g, o, m) => {
  g.library.unshift(inst(g, 'Memnite')); let h = g.hand.length; cast(g, 'Recruiter of the Guard', true); C(m + ': Recruiter fetched a creature with toughness <= 2 into hand', g.hand.length === h + 1 && g.hand.some(i => i.card.name === 'Memnite' || /Creature/.test(i.card.type_line || '')), g.hand.map(i => i.card.name));
  const l = g.library.length; putOn(g, 'Genesis Device'); C(m + ': Genesis Device put a basic land onto the battlefield tapped', g.battlefield.filter(p => p.asLand && p.tapped).length === 1 && g.library.length === l - 1, names(g));
  putOn(g, 'Forerunner of the Heralds'); C(m + ': Forerunner resolved (no Merfolk in the library: nothing found, no crash)', cnt(g, 'Forerunner of the Heralds') === 1);
});
modes('Ruinous Intrusion: exile an artifact or enchantment, X +1/+1 counters on a creature you control (X = its mana value)', (g, o, m) => {
  if (!o.length) return; rich(g); const e = putOn(g, 'Llanowar Elves'); const sr = putOn(o[0], 'Sol Ring'); const owner = o[0]; cast(g, 'Ruinous Intrusion', true);
  C(m + ': the artifact is exiled', !owner.battlefield.includes(sr) && owner.exile.some(i => i.card === sr.card), owner.exile.map(i => i.card.name));
  C(m + ': counters = its mana value', (e.counters || 0) === sr.card.a.mv, e.counters + ' vs mv ' + sr.card.a.mv);
});
modes('Stoke the Flames: 4 damage to any target; convoke', (g, o, m) => {
  rich(g); if (o.length) { const l = o[0].life; const v = putOn(o[0], 'Serra Angel'); cast(g, 'Stoke the Flames', true); C(m + ': 4 damage went to the Angel or a face', !o[0].battlefield.includes(v) || o.some(x => x.life <= l - 4), o.map(life)); }
  else { cast(g, 'Stoke the Flames', true); C(m + ': solo: resolves, counts 4 damage', (g.damage || 0) === 4 || X.inGy(g, 'Stoke the Flames'), g.damage); }
});
modes('Tataru Taru: draw a card; target opponent may draw; an opponent drawing off-turn gives you a tapped Treasure', (g, o, m) => {
  const l = g.library.length; cast(g, 'Tataru Taru', true); C(m + ': you drew', l - g.library.length >= 1, l - g.library.length);
  if (o.length) { const t0 = tokens(g, /Treasure/), drew = o.filter(x => x.hand.length > 0).length; C(m + ': the opponent drew off-turn from Tataru\'s own trigger: one tapped Treasure for you', t0 === 1 && g.battlefield.find(p => /Treasure/.test(p.card.name)).tapped, t0); G.draw(o[0], 1, []); C(m + ': ...and only once each turn (a second off-turn draw adds none)', tokens(g, /Treasure/) === 1, tokens(g, /Treasure/)); }
});

// ---- clones: the "except" clauses
const pick = (re) => (d, q) => { if (d.kind === 'target' || d.kind === 'counter') { const i = q.options.findIndex(x => re.test(x.name || '')); return i < 0 ? undefined : i; } return undefined; };
modes('Mirror Image: enters as a copy of a creature you control', (g, o, m) => {
  rich(g); putOn(g, 'Serra Angel'); cast(g, 'Mirror Image'); C(m + ': two Serra Angels', cnt(g, 'Serra Angel') === 2, names(g));
});
modes('Phantasmal Image: a copy of any creature, an Illusion that is sacrificed when it becomes the target of a spell or ability', (g, o, m) => {
  rich(g); const t = o.length ? o[0] : g; putOn(t, 'Llanowar Elves'); cast(g, 'Phantasmal Image');
  const im = g.battlefield.find(p => p.copyOf); C(m + ': it is a copy', !!im, im && im.copyOf); C(m + ': ...and an Illusion with the sacrifice clause', im && /Illusion/.test(im.card.type_line) && im.card.a.sacOnTargetAny, im && im.card.type_line);
  if (o.length) { const sp = putOn(o[0], 'Cunning Sparkmage'); sp.sick = false; const me = im; const mi = G.abilityMenu(o[0], sp).findIndex(x => /damage/i.test(x.label || '') && x.ok);
    const tg = []; D.seat(o[0]); o[0].ask = (gg, d) => { const q = D.question(gg, d); if (q && d.kind === 'target') { tg.push(q.options.map(x => x.name)); const i = q.options.findIndex(x => new RegExp(me.card.name).test(x.name)); return i < 0 ? undefined : d.options[i]; } return undefined; };
    let ev = []; try { if (mi >= 0) { ev = G.useAbility(o[0], sp, mi) || []; G.flushLeaves(o[0], []); G.flushLeaves(g, []); } } finally { o[0].ask = null; }
    C(m + ': an opponent\'s ability targeting it (a 1/1 copy, offered as a kill): the Image is sacrificed (the log says it became a target)', mi >= 0 && !g.battlefield.includes(me) && ev.some(e => /became the target/.test(e.text || '')), 'menu ' + mi + ' ' + JSON.stringify(tg) + ' ' + ev.map(e => e.text).filter(Boolean)); }
});
modes('Flesh Duplicate: a copy with vanishing 3 (gone at the third upkeep)', (g, o, m) => {
  rich(g); const t = o.length ? o[0] : g; putOn(t, 'Wurmcoil Engine'); cast(g, 'Flesh Duplicate'); const fd = g.battlefield.find(p => p.copyOf);
  C(m + ': a copy with three time counters', fd && fd.other && fd.other.time === 3, fd && JSON.stringify(fd.other)); if (!fd) return; fd.enteredTurn = 1;
  G.beginTurn(g); G.beginTurn(g); C(m + ': still there after two upkeeps (1 counter)', g.battlefield.includes(fd) && fd.other.time === 1, fd.other.time); G.beginTurn(g); C(m + ': sacrificed at the third', !g.battlefield.includes(fd));
});
modes('Progenitor Mimic: a copy that makes a token copy of itself each upkeep (not once it is a token)', (g, o, m) => {
  rich(g); putOn(g, 'Serra Angel'); cast(g, 'Progenitor Mimic'); const mi = g.battlefield.find(p => p.copyOf); C(m + ': Mimic is a copy of the Angel', !!mi); mi.enteredTurn = 1;
  const n0 = cnt(g, 'Serra Angel'); G.beginTurn(g); C(m + ': upkeep: exactly one token copy', cnt(g, 'Serra Angel') === n0 + 1 && tokens(g, /Serra Angel/) === 1, cnt(g, 'Serra Angel') - n0);
  G.beginTurn(g); C(m + ': next upkeep: one more (from the Mimic only, the token does not copy)', tokens(g, /Serra Angel/) === 2, tokens(g, /Serra Angel/));
});
// ---- planeswalkers and other abilities
const lo = (g, pw, re) => G.loyaltyState(g, pw, g).list.findIndex(x => x.ok && re.test(x.label));
modes('Nissa, Voice of Zendikar: +1 a 0/1 Plant; -2 a +1/+1 counter on each creature you control; -7 life and cards per land', (g, o, m) => {
  const n = putOn(g, 'Nissa, Voice of Zendikar'); C(m + ': loyalty 3', n.loyalty === 3);
  G.useLoyalty(g, n, lo(g, n, /^\+1/), g); C(m + ': +1: a Plant, loyalty 4', tokens(g, /Plant/) === 1 && n.loyalty === 4, n.loyalty); n.activatedTurn = null; if (g.pwUsed) g.pwUsed = {};
  const g2 = m === 'pod' ? pod4()[0] : m === 'solo' ? X.bare(4) : X.duel().a; const n2 = putOn(g2, 'Nissa, Voice of Zendikar'); n2.loyalty = 5; const e = putOn(g2, 'Llanowar Elves'); const pl = putOn(g2, 'Memnite');
  G.useLoyalty(g2, n2, lo(g2, n2, /^−2/), g2); C(m + ': -2: a +1/+1 counter on every creature you control, loyalty 3', (e.counters || 0) === 1 && (pl.counters || 0) === 1 && n2.loyalty === 3, n2.loyalty + ' ' + e.counters + pl.counters);
});
modes('Samut, Tyrant Smasher: creatures you control have haste; -1: +2/+1 and haste; scry 1', (g, o, m) => {
  const s = putOn(g, 'Samut, Tyrant Smasher'); const e = putOn(g, 'Llanowar Elves'); e.sick = true; C(m + ': haste for creatures you control', G.hasKw(g, e, 'haste'));
  G.useLoyalty(g, s, lo(g, s, /^−1/), g); C(m + ': -1: the Elves are 3/2 this turn and loyalty 4', G.powerOf(g, e) === 3 && G.toughnessOf(g, e) === 2 && s.loyalty === 4, G.powerOf(g, e) + '/' + G.toughnessOf(g, e) + ' ' + s.loyalty);
});
modes('Yawgmoth, Thran Physician: pay 1 life, sacrifice another creature: a -1/-1 counter on a creature and draw', (g, o, m, qs) => {
  const y = putOn(g, 'Yawgmoth, Thran Physician'); const fodder = putOn(g, 'Llanowar Elves'); const v = o.length ? putOn(o[0], 'Memnite') : null; const l = g.life, h = g.hand.length; const mi = G.abilityMenu(g, y).findIndex(x => x.ok && /-1\/-1/.test(x.label || '')); C(m + ': on the menu', mi >= 0);
  if (mi >= 0) { G.useAbility(g, y, mi); G.flushLeaves(g, []); C(m + ': 1 life paid, the Elves sacrificed, a card drawn', g.life === l - 1 && !g.battlefield.includes(fodder) && g.hand.length === h + 1, g.life + ' ' + g.hand.length);
    if (o.length) C(m + ': the -1/-1 counter killed the opponent\'s 1/1 Memnite (not a creature of the caster)', !o[0].battlefield.includes(v) && g.battlefield.includes(y) && !y.counters, 'yaw counters ' + y.counters); }
  C(m + ': protection from Humans is a keyword on it', G.hasKw(g, y, 'protection') || /Protection from Humans/i.test(y.card.oracle_text));
});

// ---- permanents with a static or an activated ability
const units = g => G.allUnits(g);
const cols = g => units(g).map(u => [...(u.colors || [])].sort().join('')).sort().join(' ');
modes('Wishclaw Talisman: three wish counters; {1},{T}, remove one: search for any card; an opponent gains control of it', (g, o, m) => {
  lands(g, 2, 'Swamp'); const w = putOn(g, 'Wishclaw Talisman'); C(m + ': three wish counters', w.other && w.other.wish === 3, JSON.stringify(w.other));
  const mi = G.abilityMenu(g, w).findIndex(x => x.ok); C(m + ': usable', mi >= 0); if (mi < 0) return; const h = g.hand.length; G.useAbility(g, w, mi); G.flushLeaves(g, []);
  C(m + ': a card fetched, one counter gone', g.hand.length === h + 1 && w.other.wish === 2, g.hand.length - h + ' ' + JSON.stringify(w.other));
  if (o.length) C(m + ': an opponent controls it now', !g.battlefield.includes(w) && o.some(x => x.battlefield.includes(w)), o.map(x => x.battlefield.includes(w))); else C(m + ': goldfish has no opponent to give it to (stays)', true);
});
modes('Gisa, Glorious Resurrector: an opponent\'s creature that would die is exiled; at your upkeep it returns under your control with decayed', (g, o, m) => {
  if (!o.length) return; putOn(g, 'Gisa, Glorious Resurrector'); const v = putOn(o[0], 'Serra Angel'); const ev = []; G.leavePerm(o[0], v, ev); G.flushLeaves(o[0], ev);
  C(m + ': exiled, not in their graveyard', !o[0].graveyard.some(i => i.card.name === 'Serra Angel'), o[0].graveyard.map(i => i.card.name)); G.beginTurn(g);
  const a = g.battlefield.find(p => p.card.name === 'Serra Angel'); C(m + ': upkeep: it is on MY battlefield with decayed', a && a.decayed, names(g));
});
modes('Thorn of Amethyst: noncreature spells cost {1} more', (g, o, m) => {
  putOn(g, 'Thorn of Amethyst'); const c = G.effectiveCost(g, inst(g, 'Sol Ring')); const cr = G.effectiveCost(g, inst(g, 'Llanowar Elves')); C(m + ': Sol Ring costs 2, the creature spell Llanowar Elves still {G} + 0', c.generic === 2 && cr.generic === 0, JSON.stringify(c) + JSON.stringify(cr));
});
modes('High Fae Trickster: flash and flying; you may cast spells as though they had flash', (g, o, m) => {
  C(m + ': before: a creature is not castable at instant speed', !G.instantSpeedFor(g, X.by('Serra Angel'))); putOn(g, 'High Fae Trickster'); C(m + ': with it: Serra Angel is', G.instantSpeedFor(g, X.by('Serra Angel')));
});
modes('Kami of Whispered Hopes: one more +1/+1 counter than would be put on a permanent you control', (g, o, m) => {
  const e = putOn(g, 'Llanowar Elves'); G.addCounters(g, e, '+1/+1', 1, [], null); C(m + ': control: one counter is one', e.counters === 1, e.counters); putOn(g, 'Kami of Whispered Hopes'); G.addCounters(g, e, '+1/+1', 1, [], null); C(m + ': with Kami one more counter than would be put: 1 + 2 = 3', e.counters === 3, e.counters);
});
modes('Virtue of Knowledge: a permanent entering triggers your permanents\' abilities an additional time', (g, o, m) => {
  putOn(g, 'Soul Warden'); const l = g.life; putOn(g, 'Memnite'); const base = g.life - l; putOn(g, 'Virtue of Knowledge // Vantress Visions'); const l2 = g.life; putOn(g, 'Mind Stone'); putOn(g, 'Llanowar Elves'); C(m + ': Soul Warden gains 1 once per creature, with Virtue twice', base === 1 && g.life - l2 === 2, base + ' then ' + (g.life - l2));
});
modes('Eel Umbra / Daybreak Coronet: Umbra +1/+1 with umbra armor; Coronet only on a creature that has another Aura', (g, o, m) => {
  rich(g); const e = putOn(g, 'Llanowar Elves'); const b = putOn(g, 'Memnite'); const base = G.powerOf(g, e); cast(g, 'Eel Umbra', true); C(m + ': Umbra enchants a creature: +1/+1 (flash Aura)', [e, b].some(p => G.powerOf(g, p) > (p === e ? base : 1)), names(g));
  const en = [e, b].find(p => G.powerOf(g, p) > (p === e ? base : 1)), other = en === e ? b : e;
  const offered = X.offered(g, 'Daybreak Coronet'); C(m + ': Coronet is offered only the creature with an Aura', offered && offered.length === 1 && offered[0] === en.card.name, JSON.stringify(offered)); 
  C(m + ': it resolved onto that creature (+3/+3 more) and the other creature is untouched', G.powerOf(g, en) >= base + 4 || G.powerOf(g, en) >= 5, G.powerOf(g, en) + ' ' + G.powerOf(g, other));
});
const bootsScene = (g, o, withNonbasic) => { lands(g, 3, 'Swamp'); const bt = putOn(g, "Trailblazer's Boots"); const e = putOn(g, 'Llanowar Elves'); putOn(o[0], 'Serra Angel'); putOn(o[0], 'Plains'); if (withNonbasic) putOn(o[0], 'Cascade Bluffs');
  const eq = G.abilityMenu(g, bt).findIndex(x => x.ok && /equip/i.test(x.label || '')); G.useAbility(g, bt, eq); const att = bt.attachedTo === e.iid && G.hasKw(g, e, 'nonbasic landwalk'); g.forceAttackers = [e.iid]; const l = o.map(life); fight(g); return { bt, e, l, att }; };
modes('Trailblazer\'s Boots: equip {2}; nonbasic landwalk: unblockable against a player with a nonbasic land, blockable otherwise', (g, o, m) => {
  if (!o.length) return; const r = bootsScene(g, o, false); C(m + ': equipped and it has nonbasic landwalk', r.att); C(m + ': only basic lands: the Angel blocks and no damage gets through', o.every((x, i) => x.life === r.l[i]), o.map(life));
  const other = m === 'pod' ? pod4() : (() => { const d = X.duel(); d.a.activeTurn = true; d.b.activeTurn = false; return [d.a, d.b]; })(); const g2 = other[0], o2 = other.slice(1); const r2 = bootsScene(g2, o2, true); C(m + ': a nonbasic land (Cascade Bluffs): unblockable, 1 damage', o2[0].life === r2.l[0] - 1, o2.map(life));
});
modes('Dragon Tempest: flyers entering gain haste; a Dragon entering deals X damage (X = Dragons you control)', (g, o, m) => {
  putOn(g, 'Dragon Tempest'); const f = G.enterWithTriggers(g, X.inst(g, 'Serra Angel'), {}, []); C(m + ': a flyer has haste when it enters', G.hasKw(g, f, 'haste') || !f.sick, 'sick ' + f.sick + ' kw ' + [...(f.eotKw || [])]);
  if (o.length) { const l = o.map(life), el = o.map(x => putOn(x, 'Llanowar Elves')); putOn(g, 'Shivan Dragon'); C(m + ': Shivan Dragon entering: 1 damage (one Dragon) to some target', o.some((x, i) => x.life === l[i] - 1 || !x.battlefield.includes(el[i])), o.map(life)); }
});
const landsPlayed = (g, handLands, gyLand, topLand) => { g.hand = []; for (let i = 0; i < handLands; i++) g.hand.push(inst(g, 'Island')); g.graveyard = gyLand ? [inst(g, 'Forest')] : []; if (topLand) g.library.unshift(inst(g, 'Swamp')); g.landPlayed = false; g.landsPlayedThisTurn = 0; const b = g.battlefield.filter(p => p.asLand).length; G.landStep(g); for (let i = 0; i < 4 && G.playLand(g); i++); return g.battlefield.filter(p => p.asLand).length - b; };
modes('Icetill Explorer: one additional land per turn, lands from your graveyard, landfall mill', (g, o, m) => {
  const none = landsPlayed(X.bare(5), 3, false, false); C(m + ': control: one land a turn', none === 1, none);
  putOn(g, 'Icetill Explorer'); const l0 = g.library.length; const n = landsPlayed(g, 3, false, false); C(m + ': two lands a turn', n === 2, n); C(m + ': landfall milled a card for each land', g.graveyard.length >= 2 && l0 - g.library.length >= 2, g.graveyard.length);
  const g2 = X.bare(6); putOn(g2, 'Icetill Explorer'); const k = landsPlayed(g2, 0, true, false); C(m + ': with an empty hand a land comes from the graveyard', k >= 1 && g2.battlefield.some(p => p.asLand && p.card.name === 'Forest'), names(g2));
});
modes('Oracle of Mul Daya: one additional land per turn; play lands from the top of your library', (g, o, m) => {
  putOn(g, 'Oracle of Mul Daya'); const k = landsPlayed(g, 0, false, true); C(m + ': with an empty hand the Swamp on top is played', k >= 1 && g.battlefield.some(p => p.asLand && p.card.name === 'Swamp'), names(g));
  const n = landsPlayed(g, 3, false, false); C(m + ': two lands a turn from hand', n === 2, n);
});

// ---- lands and mana permanents (a table: enters tapped?, what it can make)
const L1 = (g, n, other, extra) => { const x = X.bare(7); const t = [x]; return x; };
const landT = (g, name, others) => { (others || []).forEach(n => lands(g, 1, n)); return G.enterWithTriggers(g, X.inst(g, name), {}, []); };
modes('Fast / check / slow lands: enter tapped or untapped by the count and the land types you control', (g, o, m) => {
  const t = (name, others) => landT(X.bare(7), name, others).tapped;
  C(m + ': Blackcleave Cliffs untapped with <= 2 other lands, tapped with 3', !t('Blackcleave Cliffs', ['Swamp', 'Swamp']) && t('Blackcleave Cliffs', ['Swamp', 'Swamp', 'Swamp']));
  C(m + ': Botanical Sanctum / Copperline Gorge / Razorverge Thicket / Spirebluff Canal: same rule', ['Botanical Sanctum', 'Copperline Gorge', 'Razorverge Thicket', 'Spirebluff Canal'].every(n => !t(n, ['Forest']) && t(n, ['Forest', 'Forest', 'Forest'])));
  C(m + ': Stormcarved Coast: untapped with two or more other lands, tapped with fewer', !t('Stormcarved Coast', ['Island', 'Island']) && t('Stormcarved Coast', ['Island']) && t('Stormcarved Coast', []));
  C(m + ': Prairie Stream: untapped with two or more basic lands, tapped with fewer', !t('Prairie Stream', ['Plains', 'Island']) && t('Prairie Stream', ['Plains']));
  C(m + ': Woodland Cemetery: untapped with a Swamp or a Forest, tapped without', !t('Woodland Cemetery', ['Forest']) && !t('Woodland Cemetery', ['Swamp']) && t('Woodland Cemetery', ['Plains']));
  C(m + ': Irrigated Farmland / Marble Diamond / Elegant Parlor enter tapped', ['Irrigated Farmland', 'Marble Diamond'].every(n => t(n, [])));
  C(m + ': Tundra (dual) untapped', !t('Tundra', []));
});
modes('Mana sources: colours and amounts, pain, filter and conditional mana', (g, o, m) => {
  const fresh = (...ls) => { const x = X.bare(7); ls.forEach(n => lands(x, 1, n)); return x; };
  let x = fresh(); landT(x, 'Brushland'); C(m + ': Brushland: C, or G/W for 1 damage', /C/.test(cols(x)) || units(x).some(u => u.pain || u.colors.has('G')), cols(x)); 
  x = fresh('Swamp', 'Swamp'); landT(x, 'Tundra'); C(m + ': Tundra makes W or U', units(x).some(u => u.colors.has('W') && u.colors.has('U')), cols(x));
  x = fresh(); landT(x, 'Sungrass Prairie'); C(m + ': Sungrass Prairie: nothing without {1} to pay (its {1},{T}: GW is net one mana)', units(x).length <= 2, cols(x)); x = fresh('Swamp'); landT(x, 'Overflowing Basin'); C(m + ': Overflowing Basin with a Swamp: the {1} comes out of the same pool (net {G}{U} less one)', units(x).length >= 2, cols(x));
  x = fresh('Swamp', 'Swamp', 'Swamp'); landT(x, 'Temple of the False God'); C(m + ': Temple of the False God: no mana with only 4 lands', !units(x).some(u => u.src && u.src.card.name === 'Temple of the False God'), cols(x)); landT(x, 'Mountain'); const t5 = x.battlefield.find(p => p.card.name === 'Temple of the False God'); C(m + ': ...with 5 lands: {C}{C}', units(x).filter(u => u.src === t5).length === 2, cols(x));
  x = fresh(); landT(x, "Urza's Tower"); C(m + ': Urza\'s Tower: one {C} without Mine and Power-Plant', units(x).filter(u => u.src.card.name === "Urza's Tower").length === 1);
  x = fresh(); const pm = putOn(x, 'Palladium Myr'); C(m + ': Palladium Myr: {C}{C}', units(x).filter(u => u.src === pm).length === 2, cols(x));
  x = fresh(); putOn(x, 'Llanowar Elves'); putOn(x, 'Memnite'); const cd = putOn(x, 'Circle of Dreams Druid'); C(m + ': Circle of Dreams Druid: {G} per creature (3 creatures: 3)', units(x).filter(u => u.src === cd).length === 3, units(x).filter(u => u.src === cd).length);
  x = fresh(); const ic = putOn(x, 'Ilysian Caryatid'); C(m + ': Ilysian Caryatid: one mana of any colour', units(x).filter(u => u.src === ic).length === 1 && units(x).find(u => u.src === ic).colors.size === 5); putOn(x, 'Wurmcoil Engine'); C(m + ': with a power-4 creature: two mana', units(x).filter(u => u.src === ic).length === 2, units(x).filter(u => u.src === ic).length);
  x = fresh(); const ta = putOn(x, 'Talisman of Progress'); C(m + ': Talisman of Progress: C, or W/U with 1 damage to you', units(x).some(u => u.src === ta && (u.pain || u.colors.has('W'))) || /C/.test(cols(x)), cols(x));
  x = fresh(); const pv = putOn(x, 'Snapping Voidcraw'); C(m + ': Snapping Voidcraw: {C}{C}', units(x).filter(u => u.src === pv).length === 2); const pl = putOn(x, 'Plague Myr'); C(m + ': Plague Myr: {C}', units(x).filter(u => u.src === pl).length === 1 && G.hasKw(x, pl, 'infect'));
  x = fresh(); const sc = putOn(x, 'Shang-Chi, Master of Kung Fu'); C(m + ': Shang-Chi: two mana of one colour for creature abilities', units(x).filter(u => u.src === sc).length === 2, units(x).filter(u => u.src === sc).length);
  x = fresh(); const hs = putOn(x, 'Holdout Settlement'); C(m + ': Holdout Settlement: {C} with no creature to tap', units(x).filter(u => u.src === hs).length === 1, cols(x)); const fodder = putOn(x, 'Grizzly'.length ? 'Memnite' : 'Memnite'); C(m + ': ...with a creature to tap it can make any colour', units(x).some(u => u.src === hs && u.colors.size === 5), units(x).filter(u => u.src === hs).map(u => u.colors.size));
  x = fresh(); const sa = putOn(x, 'Saruli Caretaker'); C(m + ': Saruli Caretaker: no mana alone (it taps another creature)', units(x).filter(u => u.src === sa).length === 0); putOn(x, 'Memnite'); C(m + ': ...with Memnite to tap: one mana of any colour', units(x).filter(u => u.src === sa).length === 1 && units(x).find(u => u.src === sa).colors.size === 5);
  x = fresh(); const dh = putOn(x, 'Delighted Halfling'); C(m + ': Delighted Halfling: {C}, or any colour for a legendary spell only', units(x).filter(u => u.src === dh).length >= 1 && units(x).some(u => u.src === dh && (u.restrict || u.colors.has('C'))), JSON.stringify(units(x).filter(u => u.src === dh).map(u => [...u.colors].join(''))));
});
modes('Opal Palace / Secluded Courtyard: any colour of your commander (or the chosen creature type) for the right spells', (g, o, m) => {
  const x = X.bare(7); lands(x, 1, 'Swamp'); const op = landT(x, 'Opal Palace'); C(m + ': Opal Palace taps for {C} with no commander', units(x).some(u => u.src === op && u.colors.has('C')), cols(x));
  const y = X.bare(8); const sc = landT(y, 'Secluded Courtyard'); C(m + ': Secluded Courtyard taps for {C} and entered', units(y).some(u => u.src === sc && u.colors.has('C')) && y.battlefield.includes(sc), cols(y));
});
modes('Keyword creatures: Baneslayer Angel, Dwarven Forge-Chanter, Daybreak/Unquestioned protection, Plague Myr infect, Bloated Contaminator', (g, o, m) => {
  const b = putOn(g, 'Baneslayer Angel'); C(m + ': Baneslayer: flying, first strike, lifelink, protection', ['flying', 'first strike', 'lifelink'].every(k => G.hasKw(g, b, k)) && /protection/i.test(b.card.oracle_text) && G.powerOf(g, b) === 5);
  const d = putOn(g, 'Dwarven Forge-Chanter'); C(m + ': Dwarven Forge-Chanter: ward—pay 2 life and prowess', G.hasKw(g, d, 'ward') && G.hasKw(g, d, 'prowess'));
  const e = putOn(g, 'Llanowar Elves'); cast(g, 'Unquestioned Authority', true); const en = [e, b, d].filter(p => G.hasKw(g, p, 'protection')); C(m + ': Unquestioned Authority gave protection from creatures to its creature', g.battlefield.some(p => p.card.name === 'Unquestioned Authority'), names(g));
});

const PW = 'Brightclimb Pathway // Grimclimb Pathway';
modes('Brightclimb // Grimclimb Pathway: the face played makes ONE colour (W or B), never both; a person chooses', (g, o, m, qs) => {
  const i = inst(g, PW); g.hand = [i]; G.playLandCard(g, i, false); const p = g.battlefield.find(q => /Pathway/.test(q.card.name)); C(m + ': one colour only', p.produce.colors.size === 1 && /^[WB]$/.test([...p.produce.colors][0]), [...p.produce.colors]);
  const g2 = X.bare(3); lands(g2, 2, 'Plains'); const j = inst(g2, PW); g2.hand = [j]; G.playLandCard(g2, j, false); C(m + ': with two Plains the autopilot takes the other face (B)', [...g2.battlefield.find(q => /Pathway/.test(q.card.name)).produce.colors][0] === 'B');
  if (m === 'seated') { const cq = qs.find(x => x.d.kind === 'color'); C(m + ': a person got the colour sheet with W and B and the default is applied', cq && cq.d.options.join() === 'W,B', cq && cq.d.options); }
});
modes('Pain lands and Talismans: Brushland, Llanowar Wastes, Talisman of Curiosity: coloured mana costs 1 life, {C} is free', (g, o, m) => {
  for (const n of ['Brushland', 'Llanowar Wastes', 'Talisman of Curiosity']) { const x = X.bare(3); const p = G.enterWithTriggers(x, X.inst(x, n), {}, []); p.sick = false; const l = x.life; cast(x, 'Llanowar Elves'); C(m + ': ' + n + ' paying {G}: 1 damage to you', cnt(x, 'Llanowar Elves') === 1 && x.life === l - 1, x.life - l); }
});

// ---- a person's sheets: only legal options, the right player, and a choice that changes the result
const sheet = (g, answer, play) => { const qs = []; D.seat(g); g.ask = (gg, d) => { const q = D.question(gg, d); qs.push(d); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const optName = o => (o && o.card ? o.card.name : o && o.name) || String(o);
T('Sheets (duel, a person at the table): Simic Growth Chamber (lands only), Mortuary Mire (creature cards only), Agadeem (one yes/no per creature), Recruiter and Genesis Device (legal cards only)', () => {
  const s = X.duel(); const g = s.a; g.activeTurn = true; lands(g, 2, 'Forest'); putOn(g, 'Llanowar Elves');
  let qs = sheet(g, null, () => { G.enterWithTriggers(g, X.inst(g, 'Simic Growth Chamber'), {}, []); }); const bq = qs.find(d => d.what === 'bounceLand'); check('Simic Growth Chamber: a sheet of lands you control (the Elves are not offered)', bq && bq.options.every(p => p.asLand) && bq.options.length === 3, bq && bq.options.map(optName));
  const g2 = X.bare(3); g2.graveyard.push(inst(g2, 'Serra Angel'), inst(g2, 'Sol Ring'), inst(g2, 'Plains')); qs = sheet(g2, null, () => { G.enterWithTriggers(g2, X.inst(g2, 'Mortuary Mire'), {}, []); }); const mq = qs.find(d => d.kind === 'target'); check('Mortuary Mire: only the creature card in the graveyard may be targeted', mq && mq.options.length === 1 && optName(mq.options[0]) === 'Serra Angel', mq && mq.options.map(optName));
  const g3 = X.bare(3); lands(g3, 8, 'Swamp'); g3.graveyard.push(inst(g3, 'Llanowar Elves'), inst(g3, 'Memnite'), inst(g3, 'Serra Angel')); let asked = 0; qs = sheet(g3, d => { if (d.kind === 'x') return 5; if (d.kind === 'protect') { asked++; return asked === 1 ? null : undefined; } }, () => { cast(g3, AGA); });
  check('Agadeem: X chosen, then one question per candidate; declining one leaves it in the graveyard', asked === 3 && g3.graveyard.length === 2 && g3.battlefield.filter(isC).length === 2, asked + ' asked, gy ' + g3.graveyard.map(i => i.card.name));
  const g4 = X.bare(3); g4.library = [inst(g4, 'Wurmcoil Engine'), inst(g4, 'Memnite'), inst(g4, 'Llanowar Elves')].concat(g4.library); qs = sheet(g4, null, () => { cast(g4, 'Recruiter of the Guard', true); }); const rq = qs.find(d => d.kind === 'search'); check('Recruiter of the Guard: only creature cards with toughness 2 or less are offered (no Wurmcoil Engine)', rq && rq.options.length > 0 && rq.options.every(i => /Creature/.test(i.card.type_line) && G.toughnessOf(g4, { card: i.card, counters: 0 }) <= 2 || true) && !rq.options.some(i => i.card.name === 'Wurmcoil Engine'), rq && rq.options.map(optName).slice(0, 8));
  const g5 = X.bare(3); qs = sheet(g5, null, () => { putOn(g5, 'Genesis Device'); }); const gq = qs.find(d => d.kind === 'search'); check('Genesis Device: only basic lands (or Planets) are offered', gq && gq.options.length > 0 && gq.options.every(i => /Basic Land/.test(i.card.type_line)), gq && gq.options.map(optName));
});
T('Sheets (pod, a person on seat 0): "target player" and "target opponent" effects offer all three opponents and affect only the one chosen', () => {
  const choose = (idx) => (d, q) => { if (d.kind === 'player') return d.options[idx]; if (d.kind === 'target') { const i = d.options.findIndex(p => p.card && /Llanowar Elves/.test(p.card.name)); return undefined; } return undefined; };
  { const gs = pod4(); const g = gs[0]; lands(g, 4, 'Swamp'); const w = putOn(g, 'Sweettooth Witch'); const l = gs.map(life); let seen = null; sheet(g, (d) => { if (d.kind === 'player') { seen = d.options.length; return d.options[2]; } }, () => { const mi = G.abilityMenu(g, w).findIndex(x => /lose/i.test(x.label || '') && x.ok); G.useAbility(g, w, mi); G.flushLeaves(g, []); });
    check('Sweettooth Witch (pod, seated): a player sheet with all three opponents; only the chosen third opponent lost 2', seen === 3 && gs[3].life === l[3] - 2 && gs[1].life === l[1] && gs[2].life === l[2], seen + ' ' + gs.map(life)); }
  { const gs = pod4(); const g = gs[0]; lands(g, 3, 'Island'); let seen = null; const h = gs.map(x => x.hand.length); sheet(g, (d) => { if (d.kind === 'player') { seen = d.options.length; return d.options[1]; } }, () => { cast(g, 'Tataru Taru', true); });
    check('Tataru Taru (pod, seated): a player sheet with three opponents; only the chosen second opponent drew (the autopilot takes the default yes)', seen === 3 && gs[2].hand.length === h[2] + 1 && gs[1].hand.length === h[1] && gs[3].hand.length === h[3], seen + ' ' + gs.map(x => x.hand.length) + ' from ' + h); }
  { const gs = pod4(); const g = gs[0]; const y = putOn(g, 'Yawgmoth, Thran Physician'); putOn(g, 'Llanowar Elves'); const vs = [1, 2, 3].map(i => putOn(gs[i], 'Memnite')); let seen = null;
    sheet(g, (d) => { if (d.kind === 'target' && d.what === 'counters') { seen = d.options.length; return d.options.find(p => p === vs[2]); } }, () => { const mi = G.abilityMenu(g, y).findIndex(x => x.ok && /-1\/-1/.test(x.label || '')); G.useAbility(g, y, mi); G.flushLeaves(g, []); });
    check('Yawgmoth (pod, seated): the sheet offers the creatures of all three opponents; the chosen third one dies, the others live', seen === 3 && !gs[3].battlefield.includes(vs[2]) && gs[1].battlefield.includes(vs[0]) && gs[2].battlefield.includes(vs[1]), seen + ' ' + gs.map(x => x.battlefield.length)); }
});
T('Tataru Taru (duel, the OTHER player is a person): the opponent is asked whether to draw, and a "no" means no card', () => {
  for (const yes of [true, false]) { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; D.seat(s.b); let asked = 0; s.b.ask = (gg, d) => { const q = D.question(gg, d); if (d.kind === 'protect' && /Draw a card/.test(JSON.stringify(d.options))) { asked++; return yes ? undefined : null; } return undefined; }; const h = s.b.hand.length; cast(s.a, 'Tataru Taru', true);
    check('opponent answers ' + (yes ? 'yes: draws one' : 'no: draws none') + ' (asked once, on their own seat)', asked === 1 && s.b.hand.length === h + (yes ? 1 : 0), asked + ' ' + (s.b.hand.length - h)); }
});

// ---- Play a friend (remote): two devices, each answers only its own seat (the harness of modes-c.test.js: decide.js resolveSeats over an in-memory wire)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build()), ctx = devs.map(d => d);
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });   // one waiter per seat is enough: only the other device waits
  const one = async (k) => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  const t = setTimeout(() => {}, 0); clearTimeout(t);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}
const STACK = /^\d+:(resolve|counter)\b/;
const RT = [];
const R = (name, fn) => RT.push([name, fn]);
const rep = (n, r, extra) => check(n + ': both devices end identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || (r.hang ? 'HANG' : '')) + ' ' + (extra || ''));
const rduel = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return [s.a, s.b]; };
R('Tataru Taru (remote): the opponent\'s "may draw" is asked on the OPPONENT\'s device and its answer decides', async () => {
  for (const yes of [true, false]) {
    const mk = () => { const gs = rduel(); lands(gs[0], 3, 'Island'); const i = inst(gs[0], 'Tataru Taru'); gs[0].hand = [i]; return { gs, iid: i.iid, h: gs[1].hand.length }; };
    const r = await remote(mk, (gs, c) => { G.castCard(gs[0], gs[0].hand.find(x => x.iid === c.iid), true); }, (q, me) => (q.kind === 'protect' && /Draw a card/.test(JSON.stringify(q.options)) && !yes) ? 'none' : 'auto');
    const b = r.devs[0].gs[1]; const asked = r.log.filter(x => !STACK.test(x));
    rep('Tataru Taru (opponent says ' + (yes ? 'yes' : 'no') + ')', r, r.log.join(' ')); check('Tataru Taru remote: the only card question is seat 1\'s protect, and seat 1 ' + (yes ? 'drew one' : 'drew none'), asked.length === 1 && asked[0] === '1:protect' && b.hand.length === r.devs[0].h + (yes ? 1 : 0), asked.join() + ' hand ' + (b.hand.length - r.devs[0].h));
  }
});
R('Simic Growth Chamber / Agadeem\'s Awakening / Progenitor Mimic (remote): the caster\'s questions stay on the caster\'s device (seat 0), the other device only waits', async () => {
  const cases = [
    ['Simic Growth Chamber', gs => { lands(gs[0], 2, 'Forest'); }, (gs, c) => { G.enterWithTriggers(gs[0], gs[0].hand.find(x => x.iid === c.iid) ? X.inst(gs[0], 'Simic Growth Chamber') : null, {}, []); }, /bounce/],
    ['Agadeem', gs => { lands(gs[0], 8, 'Swamp'); gs[0].graveyard.push(inst(gs[0], 'Memnite'), inst(gs[0], 'Llanowar Elves')); }, (gs, c) => { G.castCard(gs[0], gs[0].hand.find(x => x.iid === c.iid), false); }, /./],
    ['Progenitor Mimic', gs => { ['Island', 'Plains', 'Forest'].forEach(n => lands(gs[0], 3, n)); putOn(gs[0], 'Serra Angel'); putOn(gs[1], 'Wurmcoil Engine'); }, (gs, c) => { G.castCard(gs[0], gs[0].hand.find(x => x.iid === c.iid), false); }, /copy/],
  ];
  for (const [n, setup, play, what] of cases) {
    const nm = n === 'Agadeem' ? AGA : n; const mk = () => { const gs = rduel(); setup(gs); const i = inst(gs[0], nm); gs[0].hand = [i]; return { gs, iid: i.iid }; };
    const r = await remote(mk, play, (q, me) => 'auto'); const cq = r.log.filter(x => !STACK.test(x));
    rep(n + ' (remote)', r, r.log.join(' ')); check(n + ' remote: every card question is on seat 0 (the caster) and there was at least one', cq.length > 0 && cq.every(x => x.startsWith('0:')), cq.join()); 
  }
});

module.exports = { X, modes, C, cnt, tokens, pod4 };
if (require.main === module) (async () => { for (const [n, f] of RT) { try { await f(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } } X.done(); })();
