// WK-AC (oracle-probe watch list, cards A-C): every line the probe saw "applied but nothing visible changed" (NOOP) or the engine called PARTIAL is
// played here on a board that SHOWS the effect, and the state is checked against the Oracle text (not the card's power and toughness).
// Linked 1v1 duels (priority on) for the opponent's cards; a seated person (g.ask) where the card gives a choice.
const X = require('./ct51-lib.js')(["Abdel Adrian, Gorion's Ward", "Akroma's Will", 'Ancient Animus', 'Animation Module', 'Applied Geometry', 'Axgard Cavalry', 'Banishing Knack', 'Basalt Monolith', 'Battle Cry Goblin', 'Become Immense', 'Benevolent Hydra', 'Berserk', "Bloodchief's Thirst", 'Blossoming Defense', 'Boromir, Warden of the Tower', "Bouncer's Beatdown", 'Brightstone Ritual', 'Bruna, the Fading Light', 'Cabal Ritual', 'Cackling Counterpart', 'Camaraderie', 'Captivating Crew', 'Carrion Feeder', 'Chrome Mox', 'Coalition Relic', 'Contagion Engine', 'Craterhoof Behemoth', 'Culling the Weak', 'Cut Down', 'Ainok Strike Leader', 'Avatar Kyoshi, Earthbender', 'Aven Interrupter', 'Borne Upon a Wind', 'Goblin Chieftain', 'Kiora, the Rising Tide', 'Grave Titan', 'Doom Blade', 'Swords to Plowshares', 'Wrath of God', 'Settle the Wreckage']);
const { G, D, check, inst, putOn, lands, T, duel, cast, names } = X;
const pw = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const kw = (g, p, ...ks) => ks.every(k => G.hasKw(g, p, k));
const menu = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label) && x.ok);
const use = (g, p, i) => { const ev = G.useAbility(g, p, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };
const mana = (g, c) => (g.floating || []).filter(m => m.colors && m.colors.has(c)).length;

// ---- Abdel Adrian: the autopilot exiles the permanents that come back with an enter trigger; a seated person picks any number; they return when it leaves
T('Abdel Adrian (autopilot)', () => { const g = X.bare(); lands(g, 5, 'Plains'); const t = putOn(g, 'Grave Titan'), e = putOn(g, 'Llanowar Elves'); const r = cast(g, "Abdel Adrian, Gorion's Ward");
  check('Abdel: Grave Titan (an enter trigger) is exiled, the Elves stay', !X.has(g, t) && X.has(g, e) && X.inEx(g, 'Grave Titan'));
  check('Abdel: a 1/1 white Soldier token for the permanent exiled', g.battlefield.filter(p => p.token && /Soldier/.test(p.card.type_line || '') && pw(g, p) === '1/1').length === 1, names(g)); });
T('Abdel Adrian (person picks; permanents return when it leaves)', () => { const g = duel().a; lands(g, 5, 'Plains'); const e = putOn(g, 'Llanowar Elves'), a = putOn(g, 'Serra Angel');
  X.seated(g, (d) => d.kind === 'target' && d.what === 'abdel' ? [e, a] : undefined, () => { cast(g, "Abdel Adrian, Gorion's Ward"); });
  check('Abdel (person): both chosen permanents are exiled and two Soldiers appear', X.inEx(g, 'Llanowar Elves') && X.inEx(g, 'Serra Angel') && g.battlefield.filter(p => p.token && /Soldier/.test(p.card.type_line || '')).length === 2, names(g));
  const ab = g.battlefield.find(p => p.card.name === "Abdel Adrian, Gorion's Ward"); G.leavePerm(g, ab, [], 'graveyard'); G.flushLeaves(g, []);
  check('Abdel leaves: the exiled permanents come back', g.battlefield.some(p => p.card.name === 'Llanowar Elves') && g.battlefield.some(p => p.card.name === 'Serra Angel'), names(g)); });

// ---- Akroma's Will
T("Akroma's Will", () => { const g = X.bare(); lands(g, 5, 'Plains'); const a = putOn(g, 'Llanowar Elves'), b = putOn(g, 'Serra Angel'); cast(g, "Akroma's Will");
  check("Akroma's Will: every creature gains flying, vigilance and double strike", kw(g, a, 'flying', 'vigilance', 'double strike') && kw(g, b, 'double strike'));
  check("Akroma's Will: no lifelink without a commander", !G.hasKw(g, a, 'lifelink')); });

// ---- Ancient Animus: the counter only if it is legendary, then it fights target creature an opponent controls
T('Ancient Animus', () => { for (const [n, leg] of [['Serra Angel', false], ['Kiora, the Rising Tide', true]]) { const s = duel(); lands(s.a, 2, 'Forest'); const m = putOn(s.a, n), e = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Ancient Animus');
  check('Animus (' + n + '): ' + (leg ? 'a +1/+1 counter, ' : 'no counter, ') + 'then it fights and kills the Elves', (m.counters || 0) === (leg ? 1 : 0) && !X.has(s.b, e) && (m.dmg || 0) === 1, 'counters ' + m.counters + ' dmg ' + m.dmg); } });

// ---- Animation Module: {3},{T}: another counter of a kind on a permanent; the Servo for a +1/+1 counter ({1})
T('Animation Module', () => { const g = X.bare(); lands(g, 4, 'Plains'); const mod = putOn(g, 'Animation Module'), c = putOn(g, 'Llanowar Elves'); c.counters = 1; use(g, mod, 0);
  check('Animation Module: the +1/+1 counter becomes two, and paying {1} makes a Servo', c.counters === 2 && g.battlefield.some(p => p.token && /Servo/.test(p.card.name)), 'counters ' + c.counters + ' ' + names(g));
  const g2 = X.bare(); lands(g2, 4, 'Plains'); const m2 = putOn(g2, 'Animation Module'); g2.experience = 2; use(g2, m2, 0); check('Animation Module: with no counter on a permanent, an experience counter on the player', g2.experience === 3, g2.experience); });

// ---- Applied Geometry: a copy that is a 0/0 Fractal in addition, with six +1/+1 counters
T('Applied Geometry', () => { for (const mode of ['bare', 'duel']) { let g; if (mode === 'bare') g = X.bare(); else g = duel().a; lands(g, 4, 'Forest'); lands(g, 2, 'Island'); putOn(g, 'Serra Angel'); cast(g, 'Applied Geometry'); const t = g.battlefield.find(p => p.token);
  check('Applied Geometry (' + mode + '): a Serra Angel Fractal token, 6/6 (0/0 + six counters), still flying', !!t && /Angel Fractal/.test(t.card.type_line) && pw(g, t) === '6/6' && t.counters === 6 && G.hasKw(g, t, 'flying'), t && (t.card.type_line + ' ' + pw(g, t))); }
  const g = X.bare(); lands(g, 4, 'Forest'); lands(g, 2, 'Island'); putOn(g, 'Sol Ring'); cast(g, 'Applied Geometry'); const r = g.battlefield.find(p => p.token);
  check('Applied Geometry: copying a non-creature artifact makes an artifact creature 6/6', !!r && /Artifact Creature — Fractal/.test(r.card.type_line) && pw(g, r) === '6/6', r && r.card.type_line);
  const h = X.bare(); lands(h, 4, 'Forest'); lands(h, 2, 'Island'); const a1 = putOn(h, 'Llanowar Elves'), a2 = putOn(h, 'Serra Angel'); let opts = null;
  X.seated(h, (d) => { if (d.kind === 'target' && d.what === 'copy') { opts = d.options.map(o => o.card.name); return a1; } }, () => { cast(h, 'Applied Geometry'); });
  check('Applied Geometry (person): offered every non-Aura permanent of theirs, and the Elves chosen are copied', !!opts && opts.includes('Serra Angel') && h.battlefield.some(p => p.token && /Llanowar/.test(p.card.name)), opts && opts.join()); });

// ---- Axgard Cavalry: the haste goes to a summoning-sick creature, not to the Cavalry that just tapped
T('Axgard Cavalry', () => { const g = X.bare(); lands(g, 3, 'Mountain'); const c = putOn(g, 'Axgard Cavalry'), b = putOn(g, 'Serra Angel'); b.sick = true; use(g, c, 0);
  check('Axgard Cavalry: the sick Serra Angel gains haste (autopilot aims it), the Cavalry is tapped', G.hasKw(g, b, 'haste') && c.tapped && !(c.eotKw && c.eotKw.has('haste'))); });

// ---- Banishing Knack: the creature gains "{T}: return target nonland permanent to its owner's hand" until end of turn
T('Banishing Knack', () => { const s = duel(); lands(s.a, 2, 'Island'); const m = putOn(s.a, 'Llanowar Elves'), o = putOn(s.b, 'Serra Angel'); cast(s.a, 'Banishing Knack'); const i = menu(s.a, m, /Return target nonland permanent/i);
  check('Banishing Knack: the creature has the bounce ability this turn', i >= 0, G.abilityMenu(s.a, m).map(x => x.label).join('|')); if (i >= 0) { use(s.a, m, i); check('...using it returns their Serra Angel to its owner\'s hand', !X.has(s.b, o) && s.b.hand.some(h => h.card.name === 'Serra Angel')); } });

// ---- Basalt Monolith: {3}: untap it
T('Basalt Monolith', () => { const g = X.bare(); lands(g, 3, 'Plains'); const b = putOn(g, 'Basalt Monolith'); b.tapped = true; const i = menu(g, b, /^Untap/i); use(g, b, i);
  check('Basalt Monolith: {3} untaps it', i >= 0 && !b.tapped && g.battlefield.filter(p => p.asLand && p.tapped).length === 3); });

// ---- Battle Cry Goblin: Goblins +1/+0 and haste, nothing else
T('Battle Cry Goblin', () => { const g = X.bare(); lands(g, 4, 'Mountain'); const c = putOn(g, 'Battle Cry Goblin'), d = putOn(g, 'Goblin Chieftain'), o = putOn(g, 'Llanowar Elves'); c.sick = true; const p0 = G.powerOf(g, c), q0 = G.powerOf(g, d); use(g, c, menu(g, c, /Goblins you control get/i));
  check('Battle Cry Goblin: Goblins get +1/+0 and haste, the Elves do not', G.powerOf(g, c) === p0 + 1 && G.powerOf(g, d) === q0 + 1 && G.hasKw(g, c, 'haste') && !G.hasKw(g, o, 'haste') && G.powerOf(g, o) === 1); });

// ---- Become Immense / Blossoming Defense / Cut Down
T('Become Immense', () => { const g = X.bare(); lands(g, 5, 'Forest'); const a = putOn(g, 'Llanowar Elves'); cast(g, 'Become Immense'); check('Become Immense: +6/+6', pw(g, a) === '7/7', pw(g, a)); });
T('Blossoming Defense', () => { const g = X.bare(); lands(g, 5, 'Forest'); const a = putOn(g, 'Llanowar Elves'); cast(g, 'Blossoming Defense'); check('Blossoming Defense: +2/+2 and hexproof', pw(g, a) === '3/3' && G.hasKw(g, a, 'hexproof')); });
T('Cut Down', () => { const s = duel(); lands(s.a, 2, 'Swamp'); const e = putOn(s.b, 'Llanowar Elves'), w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Cut Down');
  check('Cut Down: kills the creature with total power and toughness 5 or less (Elves), never Wurmcoil Engine (12)', !X.has(s.b, e) && X.has(s.b, w));
  const t = duel(); lands(t.a, 2, 'Swamp'); const w2 = putOn(t.b, 'Wurmcoil Engine'); cast(t.a, 'Cut Down'); check('Cut Down: no legal target, nothing dies', X.has(t.b, w2)); });

// ---- Benevolent Hydra
T('Benevolent Hydra', () => { const g = X.bare(); lands(g, 6, 'Forest'); const h0 = X.inst(g, 'Benevolent Hydra'); h0.extraX = 3; g.hand.push(h0); G.castCard(g, h0, false); const h = g.battlefield.find(p => p.card.name === 'Benevolent Hydra');
  check('Hydra: enters with X (4) +1/+1 counters', !!h && h.counters === 4, h && h.counters); const o = putOn(g, 'Llanowar Elves'); h.sick = false; const i = menu(g, h, /Put a \+1\/\+1 counter on another/i); use(g, h, i);
  check('Hydra: {T}, remove a counter: another creature gets counters (its own replacement adds one: two)', h.counters === 3 && o.counters === 2 && h.tapped, 'hydra ' + h.counters + ' other ' + o.counters); });

// ---- Berserk: trample and +X/+0 where X is its power; destroyed at the next end step if it attacked
T('Berserk', () => { const g = X.bare(); lands(g, 2, 'Forest'); const a = putOn(g, 'Serra Angel'); a.attacking = true; a.attackedTurn = g.turn; cast(g, 'Berserk');
  check('Berserk: trample and +4/+0 (X = its power)', pw(g, a) === '8/4' && G.hasKw(g, a, 'trample'), pw(g, a)); G.endTurn(g);
  check('Berserk: it attacked, so it is destroyed at the end step', !X.has(g, a)); const g2 = X.bare(); lands(g2, 2, 'Forest'); const b = putOn(g2, 'Serra Angel'); cast(g2, 'Berserk'); G.endTurn(g2); check('Berserk: it did not attack, it survives', X.has(g2, b)); });

// ---- Bloodchief's Thirst: mana value 2 or less, or any creature/planeswalker when kicked
T("Bloodchief's Thirst", () => { const s = duel(); lands(s.a, 1, 'Swamp'); const e = putOn(s.b, 'Llanowar Elves'), w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, "Bloodchief's Thirst");
  check("Bloodchief's Thirst (unkicked): destroys the mana value 1 creature, not Wurmcoil Engine", !X.has(s.b, e) && X.has(s.b, w));
  const t = duel(); lands(t.a, 4, 'Swamp'); const w2 = putOn(t.b, 'Wurmcoil Engine'); cast(t.a, "Bloodchief's Thirst"); check("Bloodchief's Thirst (kicked with {2}{B}): destroys any creature", !X.has(t.b, w2)); });

// ---- Boromir: sacrifice, indestructible creatures, the Ring tempts you
T('Boromir', () => { const g = X.bare(); const a = putOn(g, 'Llanowar Elves'), b = putOn(g, 'Boromir, Warden of the Tower'); use(g, b, menu(g, b, /indestructible/i));
  check('Boromir: sacrificed, the other creatures are indestructible and the Ring tempts you', !X.has(g, b) && G.hasKw(g, a, 'indestructible') && g.ring && g.ring.tempts === 1, JSON.stringify(g.ring)); });

// ---- Bouncer's Beatdown: X damage (greatest power among your creatures); it is exiled if it would die
T("Bouncer's Beatdown", () => { const s = duel(); lands(s.a, 3, 'Forest'); putOn(s.a, 'Wurmcoil Engine'); const e = putOn(s.b, 'Serra Angel'); cast(s.a, "Bouncer's Beatdown");
  check("Bouncer's Beatdown: 6 damage kills the Angel and it is exiled instead", !X.has(s.b, e) && X.inEx(s.b, 'Serra Angel') && !X.inGy(s.b, 'Serra Angel')); });

// ---- the rituals
T('Brightstone Ritual', () => { const g = X.bare(); lands(g, 2, 'Mountain'); putOn(g, 'Battle Cry Goblin'); putOn(g, 'Goblin Chieftain'); const before = mana(g, 'R'); cast(g, 'Brightstone Ritual'); check('Brightstone Ritual: {R} for each Goblin (two) on the battlefield', mana(g, 'R') - before === 2, mana(g, 'R')); });
T('Cabal Ritual', () => { const g = X.bare(); lands(g, 2, 'Swamp'); g.floating = []; cast(g, 'Cabal Ritual'); check('Cabal Ritual: {B}{B}{B}', mana(g, 'B') === 3, mana(g, 'B'));
  const h = X.bare(); lands(h, 2, 'Swamp'); h.floating = []; for (let i = 0; i < 7; i++) h.graveyard.push(X.inst(h, 'Llanowar Elves')); cast(h, 'Cabal Ritual'); check('Cabal Ritual, threshold (seven cards): {B}{B}{B}{B}{B} INSTEAD (not eight)', mana(h, 'B') === 5, mana(h, 'B'));
  const k = X.bare(); lands(k, 2, 'Swamp'); k.floating = []; for (let i = 0; i < 6; i++) k.graveyard.push(X.inst(k, 'Llanowar Elves')); cast(k, 'Cabal Ritual'); check('Cabal Ritual: six cards in the graveyard is not threshold', mana(k, 'B') === 3, mana(k, 'B')); });
T('Culling the Weak', () => { const g = X.bare(); lands(g, 1, 'Swamp'); const a = putOn(g, 'Llanowar Elves'); a.token = true; g.floating = []; cast(g, 'Culling the Weak');
  check('Culling the Weak: sacrifices a creature (the token fodder) and adds {B}{B}{B}{B}', !X.has(g, a) && mana(g, 'B') === 4, names(g) + ' ' + mana(g, 'B'));
  const h = X.bare(); lands(h, 1, 'Swamp'); const b = putOn(h, 'Llanowar Elves'); h.floating = []; const i = X.inst(h, 'Culling the Weak'); h.hand.push(i); X.seated(h, (d) => d.kind === 'sacrifice' ? b : undefined, () => { G.castCard(h, i, false); });
  check('Culling the Weak (person): chooses the creature to sacrifice', !X.has(h, b) && mana(h, 'B') === 4); });

// ---- Bruna: the cast trigger returns an Angel or Human from the graveyard
T('Bruna, the Fading Light', () => { const g = X.bare(); lands(g, 7, 'Plains'); g.graveyard.push(X.inst(g, 'Serra Angel')); cast(g, 'Bruna, the Fading Light'); check('Bruna: when cast, Serra Angel returns from the graveyard to the battlefield', g.battlefield.some(p => p.card.name === 'Serra Angel') && !X.inGy(g, 'Serra Angel') && g.battlefield.some(p => /Bruna/.test(p.card.name))); });

// ---- Cackling Counterpart / Camaraderie / Craterhoof / Contagion Engine
T('Cackling Counterpart', () => { const g = X.bare(); lands(g, 3, 'Island'); putOn(g, 'Serra Angel'); cast(g, 'Cackling Counterpart'); check('Cackling Counterpart: a token copy of Serra Angel', g.battlefield.filter(p => p.card.name === 'Serra Angel').length === 2 && g.battlefield.some(p => p.token && p.card.name === 'Serra Angel')); });
T('Camaraderie', () => { const g = X.bare(); lands(g, 3, 'Forest'); lands(g, 3, 'Plains'); putOn(g, 'Llanowar Elves'); const e = putOn(g, 'Serra Angel'); const l = g.life, h = g.hand.length; cast(g, 'Camaraderie');
  check('Camaraderie: X = 2 creatures: gain 2, draw 2, creatures get +1/+1', g.life - l === 2 && g.hand.length - h === 2 && pw(g, e) === '5/5', (g.life - l) + ' ' + (g.hand.length - h) + ' ' + pw(g, e)); });
T('Craterhoof Behemoth', () => { const g = X.bare(); lands(g, 8, 'Forest'); const a = putOn(g, 'Llanowar Elves'); putOn(g, 'Llanowar Elves'); cast(g, 'Craterhoof Behemoth');
  check('Craterhoof: three creatures: trample and +3/+3', pw(g, a) === '4/4' && G.hasKw(g, a, 'trample'), pw(g, a)); });
T('Contagion Engine', () => { const s = duel(); lands(s.a, 6, 'Plains'); const e1 = putOn(s.b, 'Serra Angel'), e2 = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Contagion Engine');
  check('Contagion Engine: a -1/-1 counter on each of their creatures (the Elves die)', pw(s.b, e1) === '3/3' && !X.has(s.b, e2), pw(s.b, e1)); });

// ---- Captivating Crew: take their creature, untapped, with haste, until end of turn (the menu path a seated person uses)
T('Captivating Crew', () => { const s = duel(); lands(s.a, 4, 'Mountain'); const c = putOn(s.a, 'Captivating Crew'), w = putOn(s.b, 'Serra Angel'); w.tapped = true; use(s.a, c, menu(s.a, c, /Gain control/i));
  check('Captivating Crew: their Serra Angel is mine, untapped, with haste', X.has(s.a, w) && !X.has(s.b, w) && !w.tapped && G.hasKw(s.a, w, 'haste')); });

// ---- Carrion Feeder / Chrome Mox / Coalition Relic
T('Carrion Feeder', () => { const g = X.bare(); const f = putOn(g, 'Carrion Feeder'), e = putOn(g, 'Llanowar Elves'); use(g, f, 0); check('Carrion Feeder: sacrifice a creature, a +1/+1 counter on it', f.counters === 1 && !X.has(g, e) && pw(g, f) === '2/2', pw(g, f)); });
T('Chrome Mox', () => { const s = duel(); s.a.hand.push(X.inst(s.a, 'Serra Angel')); const m0 = X.inst(s.a, 'Chrome Mox'); s.a.hand.push(m0); G.castCard(s.a, m0, false); const m = s.a.battlefield.find(p => p.card.name === 'Chrome Mox');
  check('Chrome Mox: imprints (exiles) the Serra Angel from hand', !!m && X.inEx(s.a, 'Serra Angel'), s.a.exile.map(i => i.card.name).join());
  const t = putOn(s.b, 'Serra Angel'); const sw = X.inst(s.a, 'Swords to Plowshares'); s.a.hand.push(sw); G.castCard(s.a, sw, false);
  check('Chrome Mox: taps for {W} (the exiled card\'s color) and pays for Swords to Plowshares', !X.has(s.b, t) && X.inEx(s.b, 'Serra Angel')); });
T('Coalition Relic', () => { const g = X.bare(); const r = putOn(g, 'Coalition Relic'); use(g, r, menu(g, r, /charge counter/i)); check('Coalition Relic: {T}: a charge counter', r.tapped && r.other && r.other.charge === 1, JSON.stringify(r.other)); });

// ---- Ainok Strike Leader: sacrifice, creature tokens (only) become indestructible; the autopilot answers a sweeper with it
T('Ainok Strike Leader', () => { const g = X.bare(); const a = putOn(g, 'Ainok Strike Leader'), t = putOn(g, 'Llanowar Elves'), n = putOn(g, 'Serra Angel'); t.token = true; use(g, a, menu(g, a, /tokens you control gain indestructible/i));
  check('Ainok: sacrificed; the creature token is indestructible, the nontoken creature is not', !X.has(g, a) && G.hasKw(g, t, 'indestructible') && !G.hasKw(g, n, 'indestructible'));
  const s = duel(); s.b.battlefield.length = 0; const ak = putOn(s.b, 'Ainok Strike Leader'), tk = putOn(s.b, 'Llanowar Elves'), tk2 = putOn(s.b, 'Llanowar Elves'); tk.token = true; tk2.token = true; lands(s.a, 4, 'Plains'); s.a.activeTurn = true; s.b.activeTurn = false;
  const w = X.inst(s.a, 'Wrath of God'); s.a.hand.push(w); const ev = G.castCard(s.a, w, true) || []; try { G.sba(s.a, ev); G.sba(s.b, ev); } catch (e) { /* none */ } G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev);
  check('Ainok (autopilot, in answer to Wrath of God): sacrificed, the two tokens survive the wrath', !X.has(s.b, ak) && X.has(s.b, tk) && X.has(s.b, tk2), names(s.b)); });

// ---- Avatar Kyoshi: hexproof during your turn only
T('Avatar Kyoshi, Earthbender', () => { const s = duel(); lands(s.a, 3, 'Forest'); lands(s.b, 2, 'Swamp'); const k = putOn(s.a, 'Avatar Kyoshi, Earthbender'); turnOf(s, 'a');
  check('Kyoshi: hexproof on its controller\'s turn, not on the other player\'s', G.hasKw(s.a, k, 'hexproof') && (turnOf(s, 'b'), !G.hasKw(s.a, k, 'hexproof')));
  turnOf(s, 'a'); const d1 = X.inst(s.b, 'Doom Blade'); s.b.hand.push(d1); const ev = G.castCard(s.b, d1, true) || []; try { G.sba(s.a, ev); } catch (e) { /* none */ } G.flushLeaves(s.a, ev);
  check('Kyoshi: Doom Blade on my turn cannot target it (hexproof), it lives', X.has(s.a, k), names(s.a)); turnOf(s, 'b'); const d2 = X.inst(s.b, 'Doom Blade'); s.b.hand.push(d2); const ev2 = G.castCard(s.b, d2, true) || []; try { G.sba(s.a, ev2); } catch (e) { /* none */ } G.flushLeaves(s.a, ev2);
  check('Kyoshi: on their turn it has no hexproof and Doom Blade kills it', !X.has(s.a, k), names(s.a)); });

// ---- Aven Interrupter: flash; its enter trigger exiles the spell it was cast against, plotted (its owner casts it free on a later turn)
T('Aven Interrupter', () => { const s = duel(); turnOf(s, 'a'); lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Plains'); s.b.hand.push(X.inst(s.b, 'Aven Interrupter')); cast(s.a, 'Serra Angel');
  check('Aven Interrupter: cast in answer, it enters (a flash flier)', s.b.battlefield.some(p => p.card.name === 'Aven Interrupter'), names(s.b));
  const x = s.a.exile.find(i => i.card.name === 'Serra Angel');
  check('Aven Interrupter: Serra Angel is exiled, not on the battlefield, and plotted', !!x && x.plottedTurn != null && !s.a.battlefield.some(p => p.card.name === 'Serra Angel')); });

// ---- Borne Upon a Wind: flash for every spell this turn, and draw
T('Borne Upon a Wind', () => { const g = X.bare(); lands(g, 2, 'Island'); const h = g.hand.length; cast(g, 'Borne Upon a Wind'); check('Borne Upon a Wind: draws a card and every spell has flash this turn', g.hand.length - h === 1 && !!g.flashTurn, JSON.stringify(g.flashTurn) + ' hand ' + (g.hand.length - h)); });

X.done();
