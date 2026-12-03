// WK-OS: the watch-list lines of cards O-S (docs/teach/oracle-probe-queue-weak.txt): each is played on a board that SHOWS its effect, in a linked 1v1, and the state is checked.
// Built here: Primal Might (+X/+X then the fight), Regal Force (green-creature count), Second Harvest, Shamanic Revelation (ferocious counts power 4+ only),
// Rite of Flame (+{R} per copy in every graveyard), shield counters (Singer of Swift Rivers), Ruthless Lawbringer (sacrifices to destroy something worth more),
// Oath of Teferi (a tapped permanent is blinked when nothing has an enters ability).
const X = require('./ct51-lib.js')(['Oath of Teferi', 'Plague Belcher', 'Polukranos, Unchained', 'Primal Might', 'Primo, the Unbounded', 'Primordial Hydra', 'Purphoros, God of the Forge', 'Pyretic Ritual', 'Pyroblast', 'Pyrokinesis', 'Quandrix Command', 'Ram Through', 'Red Elemental Blast', 'Regal Force', 'Return of the Wildspeaker', "Rishkar's Expertise", 'Rishkar, Peema Renegade', 'Rite of Flame', 'Rite of Replication', 'Roalesk, Apex Hybrid', 'Rockalanche', 'Rosie Cotton of South Lane', 'Royal Treatment', 'Ruthless Lawbringer', 'Samwise the Stouthearted', 'Scourge of Valkas', 'Seal Away', 'Second Harvest', 'Seething Song', 'Selfless Spirit', 'Shamanic Revelation', 'Shatterskull Smashing // Shatterskull, the Hammer Pass', 'Singer of Swift Rivers', 'Skrelv, Defector Mite', 'Skyclave Pick-Axe', 'Skyshroud Claim', 'Snakeskin Veil', 'Snapback', 'Snapcaster Mage', 'Sneak Attack', 'Spatial Contortion', 'Steel Hellkite', 'Steelbane Hydra', 'Stonecoil Serpent', 'Sublime Epiphany', "Summoner's Pact", 'Syphon Mind', 'Mulldrifter', 'Dragon Fodder', 'Doom Blade', 'Lightning Bolt', 'Forest', 'Counterspell']);
const { G, D, check, inst, putOn, lands, T, duel, cast } = X;
const pw = (g, p) => G.powerOf(g, p), tf = (g, p) => G.toughnessOf(g, p);
function scene() { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Mountain'); lands(s.a, 3, 'Forest'); lands(s.a, 3, 'Island'); lands(s.a, 2, 'Plains'); lands(s.a, 2, 'Swamp'); return s; }
const txt = ev => ev.map(e => e.text || '').join('|');
const has = (g, n) => g.battlefield.some(p => p.card.name === n);
const castX = (g, n, extra) => { const i = inst(g, n); i.extraX = extra; g.hand.push(i); const ev = G.castCard(g, i) || []; G.sba(g, ev); G.flushLeaves(g, ev); return { i, ev }; };
const baseP = n => X.by(n).a.power;

T('Oath of Teferi: exiles a permanent with an enters ability and it returns at the end step, drawing again', () => {
  const s = scene(); const m = putOn(s.a, 'Mulldrifter'); putOn(s.a, 'Llanowar Elves'); const h0 = s.a.hand.length;
  cast(s.a, 'Oath of Teferi', true); check('Mulldrifter is exiled', !s.a.battlefield.includes(m) && (s.a.endFlicker || []).length === 1 && s.a.exile.some(i => i.card.name === 'Mulldrifter'));  // BLINK-A: it waits in exile (a new object comes back at the end step)
  G.endTurn(s.a); check('it is back at the end step and its enters trigger drew two cards', has(s.a, 'Mulldrifter') && s.a.hand.length >= h0 + 2, String(s.a.hand.length - h0));
});
T('Oath of Teferi: with nothing to replay it still exiles (a tapped permanent) and gives it back untapped', () => {
  const s = scene(); putOn(s.a, 'Memnite'); cast(s.a, 'Oath of Teferi', true); const n0 = (s.a.endFlicker || []).length;
  check('one permanent was exiled', n0 === 1, String(n0));
  const before = s.a.battlefield.length; G.endTurn(s.a); check('and it came back at the end step', s.a.battlefield.length === before + 1, before + ' -> ' + s.a.battlefield.length);
});
T('Plague Belcher: two -1/-1 counters on a creature you control', () => {
  const s = scene(); const r = cast(s.a, 'Plague Belcher', true); const p = s.a.battlefield.find(q => q.card.name === 'Plague Belcher');
  check('Belcher (the only creature) carries them: base power -2', p && pw(s.a, p) === baseP('Plague Belcher') - 2, p ? pw(s.a, p) + '/' + tf(s.a, p) : txt(r.ev));
});
T('enters-with-counters: Polukranos six, Primordial Hydra X, Primo twice X, Steelbane Hydra X, Stonecoil Serpent X', () => {
  let s = scene(); castX(s.a, 'Polukranos, Unchained', 0); let p = s.a.battlefield.find(q => q.card.name === 'Polukranos, Unchained'); check('Polukranos 6/6 (six counters)', p && pw(s.a, p) === 6 && p.counters === 6, p && String(p.counters));
  for (const [n, k] of [['Primordial Hydra', 1], ['Steelbane Hydra', 1], ['Stonecoil Serpent', 1], ['Primo, the Unbounded', 2]]) { s = scene(); castX(s.a, n, 3); p = s.a.battlefield.find(q => q.card.name === n); check(`${n} with X=4 has ${4 * k} counters`, p && p.counters === 4 * k, p && String(p.counters)); }
});
T('Primal Might: +X/+X until end of turn, then it fights the creature (the opponent\'s dies)', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); const ang = putOn(s.b, 'Serra Angel'); castX(s.a, 'Primal Might', 3);
  check('the Elves got +4/+4 (X=4): 5/5', pw(s.a, el) === 5 && tf(s.a, el) === 5, pw(s.a, el) + '/' + tf(s.a, el));
  check('the Angel took 4 and died; the Elves survived with 4 damage', !s.b.battlefield.includes(ang) && s.a.battlefield.includes(el) && (el.dmg || 0) === 4, 'dmg ' + el.dmg);
});
T('Pyroblast / Red Elemental Blast: destroy a blue permanent; a non-blue one is not a legal target', () => {
  for (const n of ['Pyroblast', 'Red Elemental Blast']) {
    let s = scene(); const mu = putOn(s.b, 'Mulldrifter'); putOn(s.b, 'Serra Angel'); cast(s.a, n, true); check(`${n}: the blue creature dies, the white one lives`, !s.b.battlefield.includes(mu) && has(s.b, 'Serra Angel'), s.b.battlefield.map(p => p.card.name).join());
    s = scene(); putOn(s.b, 'Serra Angel'); cast(s.a, n, true); check(`${n}: only a white creature: it survives`, has(s.b, 'Serra Angel'));
  }
});
T('mana rituals: Pyretic Ritual 3, Seething Song 5, Rite of Flame 2 (+1 for each copy in every graveyard)', () => {
  const pool = g => g.floating.length;
  for (const [n, k] of [['Pyretic Ritual', 3], ['Seething Song', 5], ['Rite of Flame', 2]]) { const s = scene(); cast(s.a, n, true); check(`${n} adds ${k}`, pool(s.a) === k, String(pool(s.a))); }
  let s = scene(); s.a.graveyard.push(inst(s.a, 'Rite of Flame')); s.b.graveyard.push(inst(s.b, 'Rite of Flame')); cast(s.a, 'Rite of Flame', true); check('Rite of Flame with a copy in each graveyard adds 4', s.a.floating.length === 4, String(s.a.floating.length));
});
T('Pyrokinesis / Snapback: a person exiles a card of the colour instead of paying; the damage / bounce happens', () => {
  for (const [spell, pitch, setup, done] of [['Pyrokinesis', 'Lightning Bolt', s => putOn(s.b, 'Serra Angel'), (s, t) => !s.b.battlefield.includes(t)], ['Snapback', 'Counterspell', s => putOn(s.b, 'Serra Angel'), (s, t) => !s.b.battlefield.includes(t) && s.b.hand.some(i => i.card.name === 'Serra Angel')]]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const t = setup(s); const sp = inst(s.a, spell), pc = inst(s.a, pitch); s.a.hand.push(sp, pc); D.seat(s.a); const qs = [];
    const ev = D.resolveSync([s.a, s.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === sp.iid)), q => { qs.push(q.kind); if (q.kind === 'mode') return q.options.find(o => o.mode === 'pitch') ? 'pitch' : undefined; return undefined; }) || [];
    check(`${spell}: cast with no mana by exiling ${pitch}; effect on the Angel`, s.a.exile.some(i => i.card.name === pitch) && done(s, t), qs.join() + ' ' + txt(ev).slice(0, 160));
  }
});
T('Quandrix Command: two counters on a creature and a bounce', () => {
  const s = scene(); const w = putOn(s.a, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); cast(s.a, 'Quandrix Command', true);
  check('Wurmcoil has two +1/+1 counters, the Angel went to hand', w.counters === 2 && !has(s.b, 'Serra Angel') && s.b.hand.some(i => i.card.name === 'Serra Angel'), String(w.counters));
});
T('Ram Through: its creature deals damage equal to its power to the other, and takes none back', () => {
  const s = scene(); const w = putOn(s.a, 'Wurmcoil Engine'); const ang = putOn(s.b, 'Serra Angel'); cast(s.a, 'Ram Through', true);
  check('the Angel is dead, Wurmcoil is undamaged', !s.b.battlefield.includes(ang) && !(w.dmg > 0), 'dmg ' + w.dmg);
});
T('Regal Force: draws a card for each green creature you control (itself included)', () => {
  const s = scene(); putOn(s.a, 'Llanowar Elves'); putOn(s.a, 'Serra Angel'); const h = s.a.hand.length; cast(s.a, 'Regal Force', true);
  check('two green creatures (Elves, Regal Force): draws two, not the white Angel', s.a.hand.length === h + 2, String(s.a.hand.length - h));
});
T('Return of the Wildspeaker / Rishkar\'s Expertise: draw cards equal to the greatest power; Expertise then casts a spell of mana value 5 or less free', () => {
  let s = scene(); putOn(s.a, 'Wurmcoil Engine'); let h = s.a.hand.length; cast(s.a, 'Return of the Wildspeaker', true); check('draws 6 (Wurmcoil)', s.a.hand.length === h + 6, String(s.a.hand.length - h));
  s = scene(); putOn(s.a, 'Wurmcoil Engine'); s.a.hand.push(inst(s.a, 'Serra Angel')); h = s.a.hand.length; cast(s.a, "Rishkar's Expertise", true);
  check('draws 6 and casts the Angel for free', has(s.a, 'Serra Angel') && s.a.hand.length >= h + 5, String(s.a.hand.length - h) + ' ' + s.a.battlefield.map(p => p.card.name).join());
});
T('Rishkar, Peema Renegade / Roalesk: +1/+1 counters on up to two creatures / two on another', () => {
  let s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Rishkar, Peema Renegade', true); check('Rishkar put a counter on the Elves', el.counters === 1, String(el.counters));
  s = scene(); const e2 = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Roalesk, Apex Hybrid', true); check('Roalesk put two counters on the Elves', e2.counters === 2, String(e2.counters));
});
T('Rockalanche: earthbend X (X = Forests): a land becomes a creature with X counters', () => {
  const s = scene(); const lc = s.a.battlefield.filter(p => p.asLand).length; cast(s.a, 'Rockalanche', true);
  const an = s.a.battlefield.filter(p => p.asLand && (p.counters || 0) >= 3); check('a land has three +1/+1 counters (3 Forests)', an.length === 1, an.length + ' of ' + lc);
});
T('Rite of Replication (kicked): five token copies of the creature', () => {
  const s = scene(); putOn(s.a, 'Llanowar Elves'); const i = inst(s.a, 'Rite of Replication'); s.a.hand.push(i); i.kicked = true; G.castCard(s.a, i, true);
  check('five Llanowar Elves tokens', s.a.battlefield.filter(p => p.token && p.card.name === 'Llanowar Elves').length === 5, X.names(s.a));
});
T('Rosie Cotton: when the Food enters, a +1/+1 counter on another creature', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Rosie Cotton of South Lane', true);
  check('the Elves got a counter (a token was created)', el.counters === 1 && s.a.battlefield.some(p => p.token && p.card.name === 'Food'), String(el.counters));
});
T('Royal Treatment: hexproof until end of turn and a Royal Role (+1/+1)', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Royal Treatment', true);
  check('the Elves are 2/2 and have hexproof', pw(s.a, el) === 2 && G.hasKw(s.a, el, 'hexproof'), pw(s.a, el) + '/' + tf(s.a, el));
});
T('Ruthless Lawbringer: sacrifices another creature to destroy a nonland permanent worth more', () => {
  let s = scene(); const el = putOn(s.a, 'Llanowar Elves'); const ang = putOn(s.b, 'Serra Angel'); cast(s.a, 'Ruthless Lawbringer', true);
  check('the Elves are sacrificed and the Angel is destroyed', !s.a.battlefield.includes(el) && !s.b.battlefield.includes(ang));
  s = scene(); const e2 = putOn(s.a, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Ruthless Lawbringer', true); check('it will not give up a Wurmcoil Engine to kill a mana elf', s.a.battlefield.includes(e2));
});
T('Samwise: returns a permanent card that went to the graveyard from the battlefield this turn', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 2, 'Swamp'); cast(s.b, 'Doom Blade', true); s.b.activeTurn = false; s.a.activeTurn = true;
  check('the Elves died', !s.a.battlefield.includes(el) && s.a.graveyard.some(i => i.card.name === 'Llanowar Elves')); cast(s.a, 'Samwise the Stouthearted', true);
  check('the Elves are back in hand', s.a.hand.some(i => i.card.name === 'Llanowar Elves'), s.a.hand.map(i => i.card.name).join());
});
T('Scourge of Valkas: damage equal to the Dragons you control when a Dragon enters; {R}: +1/+0', () => {
  const s = scene(); putOn(s.b, 'Wurmcoil Engine'); const sc0 = putOn(s.a, 'Scourge of Valkas'); const l0 = s.b.life; cast(s.a, 'Steel Hellkite', true);
  check('Steel Hellkite entering: 2 damage (two Dragons)', s.b.life === l0 - 2 || s.b.battlefield.every(p => (p.dmg || 0) === 0) === false, 'life ' + l0 + ' -> ' + s.b.life);
  lands(s.a, 3, 'Mountain'); const m = G.abilityMenu(s.a, sc0), i = m.findIndex(x => /gets \+1\/\+0/.test(x.label)), p0 = pw(s.a, sc0); G.useAbility(s.a, sc0, i); check('{R}: Scourge +1/+0', pw(s.a, sc0) === p0 + 1, p0 + ' -> ' + pw(s.a, sc0));
});
T('Seal Away: exiles a TAPPED creature an opponent controls; an untapped one stays', () => {
  let s = scene(); const a1 = putOn(s.b, 'Serra Angel'); a1.tapped = true; cast(s.a, 'Seal Away', true); check('the tapped Angel is exiled', !s.b.battlefield.includes(a1) && s.b.exile.some(i => i.card.name === 'Serra Angel'));
  s = scene(); const a2 = putOn(s.b, 'Serra Angel'); cast(s.a, 'Seal Away', true); check('an untapped Angel is not touched', s.b.battlefield.includes(a2));
});
T('Second Harvest: a copy of every token you control', () => {
  const s = scene(); cast(s.a, 'Dragon Fodder', true); const k0 = s.a.battlefield.filter(p => p.token).length; cast(s.a, 'Second Harvest', true);
  check('the tokens doubled (2 -> 4)', k0 === 2 && s.a.battlefield.filter(p => p.token).length === 4, k0 + ' -> ' + s.a.battlefield.filter(p => p.token).length);
});
T('Selfless Spirit: sacrifice it and your creatures are indestructible until end of turn', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); const sp = putOn(s.a, 'Selfless Spirit'); const m = G.abilityMenu(s.a, sp); G.useAbility(s.a, sp, m.findIndex(x => /indestructible/.test(x.label)));
  check('the Spirit is gone and the Elves are indestructible', !s.a.battlefield.includes(sp) && G.hasKw(s.a, el, 'indestructible'));
  s.b.activeTurn = true; lands(s.b, 2, 'Swamp'); cast(s.b, 'Doom Blade', true); check('Doom Blade on the Elves does nothing', s.a.battlefield.includes(el));
});
T('Shamanic Revelation: draws for each creature; ferocious gains 4 life per creature with power 4+ only', () => {
  const s = scene(); putOn(s.a, 'Llanowar Elves'); putOn(s.a, 'Wurmcoil Engine'); const h = s.a.hand.length, l = s.a.life; cast(s.a, 'Shamanic Revelation', true);
  check('draws two cards and gains 4 life (only Wurmcoil has power 4+)', s.a.hand.length === h + 2 && s.a.life === l + 4, (s.a.hand.length - h) + ' cards, life ' + l + ' -> ' + s.a.life);
});
T('Shatterskull Smashing: X=6 doubles to 12 damage divided between two creatures', () => {
  const s = scene(); lands(s.a, 6, 'Mountain'); const ang = putOn(s.b, 'Serra Angel'), w = putOn(s.b, 'Wurmcoil Engine'); castX(s.a, 'Shatterskull Smashing // Shatterskull, the Hammer Pass', 5);
  check('both die (12 damage: 4 + 6 lethal)', !s.b.battlefield.includes(ang) && !s.b.battlefield.includes(w), X.names(s.b));
});
T('Singer of Swift Rivers: a shield counter protects against damage and destruction once each', () => {
  let s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Singer of Swift Rivers', true); check('the Elves have a shield counter', el.other && el.other.shield === 1, JSON.stringify(el.other));
  s.b.activeTurn = true; lands(s.b, 3, 'Swamp'); lands(s.b, 3, 'Mountain'); const sg = s.a.battlefield.find(p => p.card.name === 'Singer of Swift Rivers'); s.a.battlefield.splice(s.a.battlefield.indexOf(sg), 1);
  cast(s.b, 'Lightning Bolt', true); check('Lightning Bolt: the damage is prevented, the counter removed, the Elves live', s.a.battlefield.includes(el) && (el.other.shield || 0) === 0 && !(el.dmg > 0), JSON.stringify(el.other) + ' dmg ' + el.dmg);
  cast(s.b, 'Doom Blade', true); check('the next removal kills it', !s.a.battlefield.includes(el));
  s = scene(); const e3 = putOn(s.a, 'Llanowar Elves'); G.addCounters ? 0 : 0; e3.other = { shield: 1 }; s.b.activeTurn = true; lands(s.b, 2, 'Swamp'); cast(s.b, 'Doom Blade', true);
  check('Doom Blade: destroy is replaced by removing the counter', s.a.battlefield.includes(e3) && (e3.other.shield || 0) === 0);
});
T('Skrelv, Defector Mite: toxic 1 for an attacker and can\'t be blocked by the colour of the opposing blockers', () => {
  const s = scene(); putOn(s.a, 'Llanowar Elves'); const sk = putOn(s.a, 'Skrelv, Defector Mite'); putOn(s.b, 'Serra Angel'); const m = G.abilityMenu(s.a, sk); const i = m.findIndex(x => /toxic 1/.test(x.label));
  check('usable with a white blocker out there', i >= 0 && m[i].ok, JSON.stringify(m.map(x => [x.ok, x.cost])));
  G.useAbility(s.a, sk, i); const el = s.a.battlefield.find(p => p.card.name === 'Llanowar Elves'); check('the Elves have toxic 1 and are unblockable by white', el.eotToxic === 1 && el.eotUnblockColor === 'W', el.eotToxic + ' ' + el.eotUnblockColor);
});
T('Skyclave Pick-Axe: attaches itself to a creature you control as it enters', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Skyclave Pick-Axe', true); const ax = s.a.battlefield.find(p => p.card.name === 'Skyclave Pick-Axe');
  check('attached to the Elves', ax && ax.attachedTo === el.iid);
});
T('Skyshroud Claim: two Forests from the library onto the battlefield', () => {
  const s = scene(); for (let i = 0; i < 5; i++) s.a.library.unshift(inst(s.a, 'Forest')); const f0 = s.a.battlefield.filter(p => p.card.name === 'Forest').length; cast(s.a, 'Skyshroud Claim', true);
  check('two more Forests', s.a.battlefield.filter(p => p.card.name === 'Forest').length === f0 + 2, String(s.a.battlefield.filter(p => p.card.name === 'Forest').length - f0));
});
T('Snakeskin Veil: a +1/+1 counter and hexproof until end of turn', () => {
  const s = scene(); const el = putOn(s.a, 'Llanowar Elves'); cast(s.a, 'Snakeskin Veil', true); check('counter and hexproof', el.counters === 1 && G.hasKw(s.a, el, 'hexproof'), String(el.counters));
});
T('Snapcaster Mage: the instant in the graveyard gains flashback (cast it for its mana cost, then it is exiled)', () => {
  const s = scene(); putOn(s.b, 'Serra Angel'); s.a.graveyard.push(inst(s.a, 'Lightning Bolt')); const l0 = s.b.life; cast(s.a, 'Snapcaster Mage', true);
  check('Lightning Bolt was flashed back: exiled, 3 damage dealt', s.a.exile.some(i => i.card.name === 'Lightning Bolt') && (s.b.life === l0 - 3 || s.b.battlefield.some(p => p.dmg === 3)), 'life ' + s.b.life);
});
T('Sneak Attack: puts a creature from hand onto the battlefield with haste and it is sacrificed at the end step', () => {
  const s = scene(); const sn = putOn(s.a, 'Sneak Attack'); s.a.hand.push(inst(s.a, 'Wurmcoil Engine')); const m = G.abilityMenu(s.a, sn); G.useAbility(s.a, sn, 0);
  const w = s.a.battlefield.find(p => p.card.name === 'Wurmcoil Engine'); check('Wurmcoil is on the battlefield with haste', !!w && !w.sick);
  G.endTurn(s.a); check('and is sacrificed at the end step', !s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), X.names(s.a));
});
T('Spatial Contortion: +3/-3 kills a creature with toughness 3 or less', () => {
  const s = scene(); const el = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Spatial Contortion', true); check('the Elves die', !s.b.battlefield.includes(el));
});
T('Purphoros / Steel Hellkite: the pump abilities', () => {
  const s = scene(); const e1 = putOn(s.a, 'Llanowar Elves'); const pu = putOn(s.a, 'Purphoros, God of the Forge'); const hk = putOn(s.a, 'Steel Hellkite'); const p0 = pw(s.a, e1);
  let m = G.abilityMenu(s.a, pu); G.useAbility(s.a, pu, m.findIndex(x => /get \+1\/\+0/.test(x.label))); check('Purphoros: creatures you control get +1/+0', pw(s.a, e1) === p0 + 1, p0 + ' -> ' + pw(s.a, e1));
  m = G.abilityMenu(s.a, hk); const h0 = pw(s.a, hk); G.useAbility(s.a, hk, m.findIndex(x => /gets \+1\/\+0/.test(x.label))); check('Steel Hellkite: +1/+0', pw(s.a, hk) === h0 + 1);
});
T('Sublime Epiphany: a token copy of your creature (and the draw mode)', () => {
  const s = scene(); putOn(s.a, 'Llanowar Elves'); const h = s.a.hand.length; cast(s.a, 'Sublime Epiphany', true);
  check('a token copy of Llanowar Elves, and a card drawn', s.a.battlefield.some(p => p.token && p.card.name === 'Llanowar Elves') && s.a.hand.length === h + 1);
});
T("Summoner's Pact: fetches a green creature; unpaid at the next upkeep it loses the game", () => {
  const s = scene(); const r = cast(s.a, "Summoner's Pact", true); check('a green creature is in hand', s.a.hand.some(i => /Creature/.test(i.card.type_line) && (i.card.colors || []).includes('G')), s.a.hand.map(i => i.card.name).join());
  check('the pact is waiting', (s.a.pacts || []).length === 1); const paid = (() => { const t = scene(); cast(t.a, "Summoner's Pact", true); t.a.turn += 1; const e = G.beginTurn(t.a); return e.some(x => /Paid for a pact/.test(x.text || '')); })(); check('with the mana at the next upkeep it is paid', paid); s.a.battlefield = s.a.battlefield.filter(p => !p.asLand); s.a.turn += 1; G.beginTurn(s.a);
  check('with no mana at the upkeep the opponent wins', !!s.a.match && s.a.match.reason === 'pact', JSON.stringify(s.a.match && s.a.match.winner && s.a.match.reason));
});
T('Syphon Mind: each other player discards a card and you draw for each', () => {
  const s = scene(); for (let i = 0; i < 3; i++) s.b.hand.push(inst(s.b, 'Forest')); const b0 = s.b.hand.length, h = s.a.hand.length; cast(s.a, 'Syphon Mind', true);
  check('the opponent discarded one, you drew one', s.b.hand.length === b0 - 1 && s.a.hand.length === h + 1);
});
X.done();
