// TEACH commanders, slice 1 (lines 1-50 of the owner's list). Batch 1: the activated and triggered lines the engine had ignored or only half read:
// Azami (tap an untapped Wizard: draw), Anje Falkenrath (loot, madness untap), Brallin (target Shark gains trample), Captain Sisay (legendary tutor),
// Breya (sacrifice two artifacts, choose one), Cormela (dies: instant or sorcery back), Ellivere (an enchanted creature hits a player: draw).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Azami, Lady of Scrolls', 'Cecily, Haunted Mage', 'Anje Falkenrath', 'Brallin, Skyshark Rider', 'Marauding Mako', 'Captain Sisay', 'Breya, Etherium Shaper', 'Cormela, Glamour Thief', 'Ellivere of the Wild Court',
  'Fiery Temper', 'Lightning Bolt', 'Sol Ring', 'Mind Stone', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Elvish Mystic', 'Counterspell', 'Shabraz, the Skyshark', 'Goblin Chieftain', 'Avatar Aang // Aang, Master of Elements', 'Borborygmos and Fblthp', 'Grizzly Bears', 'Mons\'s Goblin Raiders', 'Wrath of God', 'Anhelo, the Painter', 'Natural Order', 'The Gitrog Monster', 'Teferi, Temporal Archmage', 'Ashling, the Limitless', 'Ashling, Flame Dancer', 'Regal Force'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const fake = Object.assign({}, find('Regal Force'), { id: 'fake-test-elemental', front_oracle: 'When this creature enters, draw three cards.', faces: [], cov: null, name: 'Test Elemental', mana_cost: '{6}{R}', cmc: 7, oracle_text: 'When this creature enters, draw three cards.', power: '5', toughness: '5', type_line: 'Creature — Elemental' });          // a big Elemental whose enter trigger is worth {4}
cards.push(fake);
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), {}, [], o); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const menu = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };

T('coverage: every line of the batch reads ok', () => {
  for (const n of ['Azami, Lady of Scrolls', 'Anje Falkenrath', 'Brallin, Skyshark Rider', 'Captain Sisay', 'Breya, Etherium Shaper', 'Cormela, Glamour Thief', 'Ellivere of the Wild Court']) {
    const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
    check(n + ': no ignored or approximated line', bad.length === 0, bad.map(r => r.status + ' ' + r.text.slice(0, 40)).join('; '));
  }
});

T('Azami: tap an untapped Wizard you control: draw a card', () => {
  const g = bare(); const az = putOn(g, 'Azami, Lady of Scrolls'); const ce = putOn(g, 'Cecily, Haunted Mage'); az.sick = true; ce.sick = true;          // summoning sick Wizards can be tapped: it is not the {T} symbol
  const h0 = g.hand.length, i = menu(g, az, /Draw a card/);
  check('the menu lists it, usable with two untapped Wizards (both summoning sick)', i >= 0 && G.abilityMenu(g, az)[i].ok, i);
  const qs = seated(g, d => d.what === 'tcTap' ? ce : undefined, () => G.useAbility(g, az, i));
  check('a person chooses which Wizard to tap (Cecily), draws a card', qs.some(x => x.d.what === 'tcTap' && x.d.options.length === 2) && ce.tapped && !az.tapped && g.hand.length === h0 + 1, `${g.hand.length - h0} drawn`);
  const w = bare(); const a2 = putOn(w, 'Azami, Lady of Scrolls'); const j = menu(w, a2, /Draw a card/);
  G.useAbility(w, a2, j); const k = menu(w, a2, /Draw a card/);
  check('with the only Wizard tapped it can no longer be used and says why', !G.abilityMenu(w, a2)[k].ok && /untapped Wizard/.test(G.abilityMenu(w, a2)[k].why || ''), G.abilityMenu(w, a2)[k].why);
  const x = bare(); const a3 = putOn(x, 'Azami, Lady of Scrolls'); putOn(x, 'Cecily, Haunted Mage'); const h1 = x.hand.length; x.combatDone = true; G.useAbilities(x);
  check('the autopilot taps both Wizards after combat and draws two cards', x.hand.length === h1 + 2 && a3.tapped, x.hand.length - h1);
  const y = bare(); putOn(y, 'Azami, Lady of Scrolls'); const h2 = y.hand.length; G.useAbilities(y);
  check('before combat the autopilot keeps the Wizards untapped (they may attack)', y.hand.length === h2);
});

T('Anje Falkenrath: {T}, discard a card: draw a card; discarding a madness card untaps her', () => {
  const g = bare(); const an = putOn(g, 'Anje Falkenrath'); const m = inst(g, 'Fiery Temper'), b = inst(g, 'Lightning Bolt'); g.hand = [m, b];
  const i = menu(g, an, /Draw a card/);
  check('the menu lists the loot', i >= 0 && G.abilityMenu(g, an)[i].ok);
  const qs = seated(g, d => d.kind === 'discard' ? b : undefined, () => G.useAbility(g, an, i));
  check('a person chooses the discard (Lightning Bolt): it goes to the graveyard, a card is drawn, Anje is tapped', qs.some(x => x.d.kind === 'discard') && g.graveyard.some(c => c === b) && g.hand.length === 2 && an.tapped, `${g.hand.length} in hand`);
  const h = bare(); const an2 = putOn(h, 'Anje Falkenrath'); const m2 = inst(h, 'Fiery Temper'); h.hand = [m2]; h.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; });          // no mana: Madness can't be paid
  const j = menu(h, an2, /Draw a card/); seated(h, d => d.kind === 'discard' ? m2 : undefined, () => G.useAbility(h, an2, j));
  check('discarding a card with madness untaps Anje (she can loot again)', !an2.tapped && h.graveyard.includes(m2), `tapped ${an2.tapped}`);
  const w = bare(); const an3 = putOn(w, 'Anje Falkenrath'); w.hand = [inst(w, 'Mountain')]; const k = menu(w, an3, /Draw a card/); G.useAbility(w, an3, k);
  check('a card without madness leaves her tapped', an3.tapped);
  const e = bare(); const an4 = putOn(e, 'Anje Falkenrath'); e.hand = []; const q = menu(e, an4, /Draw a card/);
  check('with an empty hand the loot is not offered', !G.abilityMenu(e, an4)[q].ok && /hand is empty/.test(G.abilityMenu(e, an4)[q].why || ''), G.abilityMenu(e, an4)[q].why);
});

T("Brallin, Skyshark Rider: {R}: target Shark gains trample", () => {
  const g = bare(); const br = putOn(g, 'Brallin, Skyshark Rider'); lands(g, 2, 'Mountain');
  const i0 = menu(g, br, /Target Shark gains trample/);
  check('with no Shark on the battlefield it is listed but not usable', i0 >= 0 && !G.abilityMenu(g, br)[i0].ok && /Shark/.test(G.abilityMenu(g, br)[i0].why || ''), G.abilityMenu(g, br)[i0].why);
  const mk = putOn(g, 'Marauding Mako'); const sh = putOn(g, 'Shabraz, the Skyshark');
  const i = menu(g, br, /Target Shark gains trample/);
  const qs = seated(g, d => d.what === 'tcShark' ? mk : undefined, () => G.useAbility(g, br, i));
  check('a person chooses which Shark (Marauding Mako, not Shabraz): it has trample, the other does not', qs.some(x => x.d.what === 'tcShark' && x.d.options.length === 2) && G.hasKw(g, mk, 'trample') && !G.hasKw(g, sh, 'trample'));
});

T('Captain Sisay: {T}: search for a legendary card', () => {
  const g = bare(); const sy = putOn(g, 'Captain Sisay'); g.library.unshift(inst(g, 'Elvish Mystic')); g.library.push(inst(g, 'Goblin Chieftain'));
  const i = menu(g, sy, /Search your library for a legendary card/);
  check('listed and usable', i >= 0 && G.abilityMenu(g, sy)[i].ok, i);
  const lib0 = g.library.length; const qs = seated(g, d => d.kind === 'search' ? (d.options || []).find(o => /Anje|Azami|Cecily|Brallin|Breya|Cormela|Ellivere|Sisay/.test(o.card ? o.card.name : o.name || '')) : undefined, () => G.useAbility(g, sy, i));
  check('it finds a legendary card into the hand and taps Sisay', g.hand.some(c => c.card.a.isLegendary) && g.library.length === lib0 - 1 && sy.tapped, g.hand.map(c => c.card.name).join(','));
  check('a person was offered only legendary cards', qs.some(x => x.d.kind === 'search' && (x.d.options || []).length && (x.d.options || []).every(o => (o.card || o).a ? (o.card || o).a.isLegendary : true)), qs.length);
});

T('Breya: {2}, sacrifice two artifacts: choose one', () => {
  const g = bare(); const br = putOn(g, 'Breya, Etherium Shaper'); lands(g, 2, 'Mountain');
  const sr = putOn(g, 'Sol Ring'), ms = putOn(g, 'Mind Stone');
  const i = menu(g, br, /Choose one/);
  check('listed (with the thopter tokens it enters with, four artifacts to give)', i >= 0 && G.abilityMenu(g, br)[i].ok, G.abilityMenu(g, br)[i] && G.abilityMenu(g, br)[i].why);
  const life = g.life, dmg = g.damage;
  const qs = seated(g, d => d.kind === 'mode' ? d.options.find(o => /gain 5 life/i.test(o.text)) : d.kind === 'sacrifice' ? d.options.find(o => o === sr || o === ms) : undefined, () => G.useAbility(g, br, i));
  check('a person is asked for the artifacts (two questions) and the mode (gain 5 life): both artifacts are sacrificed, 5 life gained', qs.filter(x => x.d.kind === 'sacrifice').length === 2 && qs.some(x => x.d.kind === 'mode' && x.d.options.length === 3) && g.life === life + 5 && !g.battlefield.includes(sr) && !g.battlefield.includes(ms), `life +${g.life - life}`);
  const h = bare(); const b2 = putOn(h, 'Breya, Etherium Shaper'); lands(h, 2, 'Mountain'); const d0 = h.damage; h.battlefield.filter(q => q.token).forEach(q => { q.card.a.isArtifact = true; });
  const j = menu(h, b2, /Choose one/);
  seated(h, d => d.kind === 'mode' ? d.options.find(o => /3 damage/i.test(o.text)) : undefined, () => G.useAbility(h, b2, j));
  check('mode one: 3 damage to the opponent', h.damage === d0 + 3 || (h.opp && h.opp.life <= 37), `damage ${h.damage - d0}`);
  const e = bare(); const b3 = putOn(e, 'Breya, Etherium Shaper'); lands(e, 2, 'Mountain'); e.battlefield = e.battlefield.filter(q => q === b3 || q.asLand);
  const k = menu(e, b3, /Choose one/);
  check('with only Breya herself as an artifact it is not usable (two are needed)', !G.abilityMenu(e, b3)[k].ok && /artifacts/.test(G.abilityMenu(e, b3)[k].why || ''), G.abilityMenu(e, b3)[k].why);
});

T('Cormela: when she dies, return up to one instant or sorcery from the graveyard to hand', () => {
  const g = bare(); const co = putOn(g, 'Cormela, Glamour Thief'); const bolt = inst(g, 'Lightning Bolt'); g.graveyard = [bolt];
  const ev = []; G.leavePerm(g, co, ev); G.flushLeaves(g, ev);
  check('she dies: Lightning Bolt returns to the hand', g.hand.includes(bolt) && !g.graveyard.includes(bolt), g.hand.map(c => c.card.name).join(','));
  const h = bare(); const c2 = putOn(h, 'Cormela, Glamour Thief'); const m = inst(h, 'Mountain'); h.graveyard = [m];
  const e2 = []; G.leavePerm(h, c2, e2); G.flushLeaves(h, e2);
  check('with no instant or sorcery in the graveyard nothing returns (a land stays)', h.graveyard.includes(m) && !h.hand.includes(m));
});

T('Ellivere: an enchanted creature you control deals combat damage to a player: draw', () => {
  const g = bare(); const mk = putOn(g, 'Marauding Mako'); const el = putOn(g, 'Ellivere of the Wild Court');
  check('the Virtuous Role is attached to the other creature (Marauding Mako)', g.battlefield.some(q => q.attachedTo === mk.iid && q.card.a.isEnchantment), g.battlefield.map(q => q.card.name).join(','));
  const tr = el.card.a.triggers.find(t => t.enchanted);
  check('the trigger exists and needs an enchanted creature', !!tr && tr.kinds.includes('combatDamage'));
  const h0 = g.hand.length; mk.sick = false; el.sick = true; G.combat(g);
  check('the enchanted Mako connects: a card is drawn (Ellivere herself, unenchanted and sick, does not draw)', g.hand.length === h0 + 1, g.hand.length - h0);
  const h = bare(); const mk2 = putOn(h, 'Marauding Mako'); const el2 = putOn(h, 'Ellivere of the Wild Court'); h.battlefield = h.battlefield.filter(q => !q.card.a.isEnchantment);
  const n0 = h.hand.length; mk2.sick = false; el2.sick = true; G.combat(h);
  check('without the Role on it, a creature that connects draws nothing', h.hand.length === n0, h.hand.length - n0);
});

T('Ellivere: the Virtuous Role is a real Aura token', () => {
  const g = bare(); const mk = putOn(g, 'Marauding Mako'); const mk2 = putOn(g, 'Elvish Mystic'); const el = putOn(g, 'Ellivere of the Wild Court');
  const role = g.battlefield.find(q => /Role/.test(q.card.type_line || '') && q.attachedTo != null);
  check('one Virtuous Role token exists, attached to a creature that is not Ellivere', !!role && role.attachedTo !== el.iid && role.card.name === 'Virtuous Role', role && role.card.name);
  const host = g.battlefield.find(q => q.iid === role.attachedTo);
  check('the enchanted creature gets +1/+1 for each enchantment you control (the Role is one)', G.powerOf(g, host) === (host.card.a.power || 0) + 1, G.powerOf(g, host) + ' vs base ' + host.card.a.power);
  const other = host === mk ? mk2 : mk;
  const qs = seated(g, d => d.what === 'tcRole' ? other : undefined, () => G.applyEffects(g, [{ type: 'tcRole', name: 'Virtuous Role' }], el, [], null));
  const roles = g.battlefield.filter(q => /Role/.test(q.card.type_line || ''));
  check('a person chooses the creature; a second Role on the same creature replaces the first (only one Role of yours per creature)', qs.some(x => x.d.what === 'tcRole' && x.d.options.length === 2) && roles.length === 2 && roles.filter(r => r.attachedTo === other.iid).length === 1, roles.map(r => r.attachedTo).join(','));
  const ev = []; G.applyEffects(g, [{ type: 'tcRole', name: 'Virtuous Role' }], el, ev, null); G.applyEffects(g, [{ type: 'tcRole', name: 'Virtuous Role' }], el, ev, null);
  check('the same creature twice: still one Role on it', g.battlefield.filter(q => /Role/.test(q.card.type_line || '') && q.attachedTo === host.iid).length <= 1);
});

T('Cecily: with eleven or more cards in hand she may cast an instant or sorcery for free', () => {
  const g = bare(); const ce = putOn(g, 'Cecily, Haunted Mage');
  const tr = ce.card.a.triggers.find(t => t.kinds.includes('attack'));
  check('the attack trigger draws, loses 1 life, then offers the free cast', !!tr && tr.fx.map(f => f.type).join() === 'draw,loseLife,tcFree');
  g.hand = []; for (let i = 0; i < 9; i++) g.hand.push(inst(g, 'Mountain')); g.hand.push(inst(g, 'Lightning Bolt'));
  const life = g.life, bolt = g.hand[9]; const dmg0 = g.damage;
  const qs = seated(g, d => d.what === 'tcFree' ? bolt : undefined, () => { const ev = []; G.applyEffects(g, tr.fx, ce, ev, null); });
  check('ten cards + the draw = eleven: a person is asked, picks Lightning Bolt: it is cast without mana and leaves the hand; 1 life lost', qs.some(x => x.d.what === 'tcFree') && !g.hand.includes(bolt) && g.graveyard.includes(bolt) && g.life === life - 1, `hand ${g.hand.length}, life ${g.life - life}`);
  const h = bare(); const c2 = putOn(h, 'Cecily, Haunted Mage'); h.hand = []; for (let i = 0; i < 8; i++) h.hand.push(inst(h, 'Mountain')); h.hand.push(inst(h, 'Lightning Bolt'));
  const b2 = h.hand[8]; G.applyEffects(h, tr.fx, c2, [], null);
  check('with only ten cards after the draw nothing is cast', h.hand.includes(b2) && h.hand.length === 10);
  const i2 = bare(); const c3 = putOn(i2, 'Cecily, Haunted Mage'); i2.hand = []; for (let i = 0; i < 9; i++) i2.hand.push(inst(i2, 'Mountain')); i2.hand.push(inst(i2, 'Lightning Bolt')); const b3 = i2.hand[9];
  seated(i2, d => d.what === 'tcFree' ? null : undefined, () => G.applyEffects(i2, tr.fx, c3, [], null));
  check('a person may decline: the Bolt stays in hand', i2.hand.includes(b3));
  const j = bare(); const c4 = putOn(j, 'Cecily, Haunted Mage'); j.hand = []; for (let i = 0; i < 9; i++) j.hand.push(inst(j, 'Mountain')); j.hand.push(inst(j, 'Lightning Bolt')); const b4 = j.hand[9]; G.applyEffects(j, tr.fx, c4, [], null);
  check('the autopilot casts it', !j.hand.includes(b4));
});

T('Borborygmos and Fblthp: discard lands for twice that much damage; {1}{U} third from the top', () => {
  const g = bare(); const bo = putOn(g, 'Borborygmos and Fblthp');
  g.hand = [inst(g, 'Mountain'), inst(g, 'Forest'), inst(g, 'Island'), inst(g, 'Lightning Bolt')];
  const tr = bo.card.a.triggers.find(t => t.kinds.includes('attack')); const l0 = g.hand.filter(i => i.card.a.isLand).length;
  const qs = seated(g, d => d.kind === 'x' && d.what === 'amount' ? 2 : undefined, () => { const ev = []; G.applyEffects(g, tr.fx, bo, ev, null); });
  check('a person is asked how many land cards (0 to all) and discards exactly that many after drawing', qs.some(x => x.d.kind === 'x' && x.d.what === 'amount') && g.graveyard.filter(i => i.card.a.isLand).length === 2, g.graveyard.map(i => i.card.name).join());
  const h = bare(); const b2 = putOn(h, 'Borborygmos and Fblthp'); h.hand = [inst(h, 'Lightning Bolt')]; const n0 = h.graveyard.length; G.applyEffects(h, tr.fx, b2, [], null);
  check('with no land card in hand nothing is discarded', h.graveyard.length === n0);
  const i = bare(); const b3 = putOn(i, 'Borborygmos and Fblthp'); const lib0 = i.library.length; lands(i, 2, 'Island');
  const k = menu(i, b3, /third from the top/);
  check('the {1}{U} ability is listed and usable', k >= 0 && G.abilityMenu(i, b3)[k].ok);
  G.useAbility(i, b3, k);
  check('it leaves the battlefield and sits third from the top of the library', !i.battlefield.includes(b3) && i.library.length === lib0 + 1 && i.library[2] && i.library[2].card.name === b3.card.name, i.library.slice(0, 3).map(x => x.card.name).join());
});

T('Avatar Aang: four kinds of bending in a turn transform him; Aang, Master of Elements', () => {
  const g = bare(); const aa = putOn(g, 'Avatar Aang // Aang, Master of Elements'); const forest = putOn(g, 'Forest'); const bear = putOn(g, 'Elvish Mystic'); lands(g, 4, 'Mountain');
  const h0 = g.hand.length, cnt = () => g.hand.length - h0;
  G.pay(g, { generic: 1, pips: [], x: 0, wb: true });
  check('waterbend: Aang draws a card', cnt() === 1, cnt());
  G.applyEffects(g, [{ type: 'earthbend', n: 1 }], null, [], null);
  check('earthbend: another card', cnt() === 2, cnt());
  seated(g, d => d.what === 'airbend' ? bear : undefined, () => G.applyEffects(g, [{ type: 'airbend', pool: 'creature', optional: true }], null, [], null));
  check('airbend: another card; not transformed yet', cnt() === 3 && !aa.transformed, `${cnt()} ${aa.transformed}`);
  aa.sick = false; aa.tapped = false; G.combat(g);
  check('firebending 2 as he attacks: the fourth kind, a card and he transforms', cnt() >= 4 && (aa.transformed || aa.card.name === 'Aang, Master of Elements'), `${cnt()} ${aa.card.name}`);
  const bo = inst(g, 'Lightning Bolt'), cs = inst(g, 'Counterspell'), eb = inst(g, 'Elvish Mystic');
  const fmt = c => c.generic + '/' + c.pips.map(x => x.join('')).join('');
  check('Aang, Master of Elements: Lightning Bolt {R} costs nothing, Counterspell {U}{U} costs {U}, Elvish Mystic {G} nothing', aa.card.name === 'Aang, Master of Elements' && fmt(G.effectiveCost(g, bo)) === '0/' && fmt(G.effectiveCost(g, cs)) === '0/U' && fmt(G.effectiveCost(g, eb)) === '0/', [bo, cs, eb].map(i => fmt(G.effectiveCost(g, i))).join(' '));
  const bg = bare(); const a2 = putOn(bg, 'Avatar Aang // Aang, Master of Elements'); G.pay(bg, { generic: 1, pips: [], x: 0, wb: true }); G.pay(bg, { generic: 1, pips: [], x: 0, wb: true });
  check('the same kind twice does not count as four', !a2.transformed && a2.card.name !== 'Aang, Master of Elements');
  const cg = bare(); const a3 = putOn(cg, 'Avatar Aang // Aang, Master of Elements'); G.transformPerm ? G.transformPerm(cg, a3, [], true) : null;
});

T('Anhelo, the Painter: the first instant or sorcery each turn has casualty 2', () => {
  const g = bare(); const an = putOn(g, 'Anhelo, the Painter'); const fodder = putOn(g, 'Elvish Mystic'); fodder.card.a.power = 2; lands(g, 6, 'Mountain');
  const b1 = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'), b3 = inst(g, 'Lightning Bolt'); g.hand = [b1, b2, b3]; const d0 = g.damage;
  const qs = seated(g, d => d.kind === 'sacrifice' ? fodder : undefined, () => G.castCard(g, b1));
  const first = g.damage - d0;
  check('a person is asked to sacrifice a creature with power 2 or greater (Anhelo himself has 2, the Mystic is given a 2 here): copy resolves, 6 damage in all', qs.some(x => x.d.kind === 'sacrifice' && /Casualty 2/.test(x.d.ability) && x.d.optional) && !g.battlefield.includes(fodder) && first === 6, `damage ${first}`);
  const qs2 = seated(g, d => d.kind === 'sacrifice' ? an : undefined, () => G.castCard(g, b2));
  check('the second instant this turn has no casualty: no question, 3 damage', !qs2.some(x => x.d.kind === 'sacrifice') && g.battlefield.includes(an) && g.damage - d0 === first + 3, `damage ${g.damage - d0}`);
  const h = bare(); const a2 = putOn(h, 'Anhelo, the Painter'); lands(h, 3, 'Mountain'); const bb = inst(h, 'Lightning Bolt'); h.hand = [bb]; const e0 = h.damage;
  seated(h, d => d.kind === 'sacrifice' ? null : undefined, () => G.castCard(h, bb));
  check('a person may decline the sacrifice: one Bolt, 3 damage, Anhelo stays', h.damage - e0 === 3 && h.battlefield.includes(a2));
  const i = bare(); putOn(i, 'Anhelo, the Painter'); const sm = putOn(i, 'Elvish Mystic'); sm.card.a.power = 1; lands(i, 3, 'Mountain');
  const bc = inst(i, 'Lightning Bolt'); i.hand = [bc]; const f0 = i.damage; const qs3 = seated(i, d => d.kind === 'sacrifice' ? d.options[0] : undefined, () => G.castCard(i, bc));
  check('only creatures with power 2 or greater are offered (Anhelo 2/2 counts, the 1-power Mystic does not)', qs3.every(x => !x.d.options || x.d.options.every(o => G.powerOf(i, o) >= 2)), qs3.length);
});

T('Ashling, the Limitless: evoke {4} for Elementals; a sacrificed nontoken Elemental is copied', () => {
  const g = bare(); const as = putOn(g, 'Ashling, the Limitless'); const fd = putOn(g, 'Ashling, Flame Dancer');
  const sac = (gg, q) => { const sv = gg.battlefield.slice(); gg.battlefield = gg.battlefield.filter(x => x === q || x.card.name === 'Ashling, the Limitless'); const own = gg.battlefield.find(x => x.card.name === 'Ashling, the Limitless'); G.applyEffects(gg, [{ type: 'sacAnother' }], own, [], null); };
  sac(g, fd);
  const tok = g.battlefield.find(q => q.token && q.card.name === fd.card.name);
  check('sacrificing a nontoken Elemental makes a token copy with haste', !!tok && !tok.sick && G.hasKw(g, tok, 'haste'), g.battlefield.map(q => q.card.name + (q.token ? '*' : '')).join());
  if (tok) sac(g, tok);
  check('sacrificing the token does not copy again', g.battlefield.filter(q => q.token && q.card.name === fd.card.name).length === 0);
  const h = bare(); putOn(h, 'Ashling, the Limitless'); const f2 = putOn(h, 'Ashling, Flame Dancer'); sac(h, f2); const t2 = h.battlefield.find(q => q.token && q.card.name === f2.card.name);
  lands(h, 5, 'Mountain'); h.activeTurn = true;
  check('with no five colours of mana the token is sacrificed at the end step', !!t2 && (G.endTurn(h), !h.battlefield.includes(t2)));
  const i = bare(); putOn(i, 'Ashling, the Limitless'); const f3 = putOn(i, 'Ashling, Flame Dancer'); sac(i, f3); const t3 = i.battlefield.find(q => q.token && q.card.name === f3.card.name);
  for (const n of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) putOn(i, n);
  check('with {W}{U}{B}{R}{G} available it is paid and the token stays', !!t3 && (G.endTurn(i), i.battlefield.includes(t3)));
  const j = bare(); putOn(j, 'Ashling, the Limitless'); lands(j, 4, 'Mountain'); for (let k = 0; k < 2; k++) putOn(j, 'Elvish Mystic'); const rf = inst(j, 'Test Elemental'); j.hand = [rf];
  G.castPhase(j);
  check('a seven-mana Elemental with a draw-two enter trigger is cast for evoke {4}: it enters and is sacrificed', !j.hand.includes(rf) && (j.graveyard.includes(rf) || j.battlefield.some(q => q.inst === rf)), `hand ${j.hand.length} gy ${j.graveyard.map(i => i.card.name)}`);
  const k = bare(); const mk = inst(k, 'Mountain'); k.hand = [inst(k, 'Test Elemental')]; lands(k, 4, 'Mountain'); for (let n = 0; n < 2; n++) putOn(k, 'Elvish Mystic'); G.castPhase(k);
  check('without Ashling, it stays in hand (no evoke)', k.hand.some(i => i.card.name === 'Test Elemental'));
});

// ---- review findings on PR #279 (Codex bot, verified against the code)
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
T('review 1: Breya (autopilot) keeps the removal she chose before paying', () => {
  const [g, o] = match2(); const br = putOn(g, 'Breya, Etherium Shaper'); lands(g, 2, 'Mountain'); const az = putOn(o, 'Azami, Lady of Scrolls'); g.combatDone = false;
  G.useAbilities(g);
  check('opposing Azami dies to the -4/-4 (the Thopters were the cost)', !o.battlefield.includes(az) && g.battlefield.filter(q => q.token && q.card.a.isArtifact).length === 0, o.battlefield.map(q => q.card.name).join());
});
T('review 2: discarding a land to Anje notifies landToYard (The Gitrog Monster draws)', () => {
  const g = bare(); const an = putOn(g, 'Anje Falkenrath'); const gm = putOn(g, 'The Gitrog Monster'); g.hand = [inst(g, 'Mountain')]; const h0 = g.hand.length;
  const lib0 = g.library.length; G.useAbility(g, an, menu(g, an, /Draw a card/));
  check('Gitrog sees the land go to the graveyard: an extra card is drawn (loot draw + Gitrog)', g.library.length <= lib0 - 2, `library ${lib0} -> ${g.library.length}`);
});
T('review 3: Breya cannot be activated with only two Treasures for mana; a failed payment resolves nothing', () => {
  const g = bare(); const br = putOn(g, 'Breya, Etherium Shaper'); g.battlefield = g.battlefield.filter(q => q === br);
  const t1 = G.createTokensForTest ? null : null;
  const tr = []; for (let i = 0; i < 2; i++) { const t = putOn(g, 'Sol Ring'); t.card = Object.assign({}, t.card); tr.push(t); }          // two artifacts that are also the only mana
  const life = g.life; const i = menu(g, br, /Choose one/);
  seated(g, d => d.kind === 'sacrifice' ? d.options.find(o => tr.includes(o)) : d.kind === 'mode' ? d.options.find(o => /gain 5/i.test(o.text)) : undefined, () => { if (G.abilityMenu(g, br)[i].ok) G.useAbility(g, br, i); });
  check('no life is gained and no artifact is lost when {2} cannot be paid after the sacrifices', g.life === life && tr.every(t => g.battlefield.includes(t)), `life ${g.life - life}, kept ${tr.filter(t => g.battlefield.includes(t)).length}`);
});
T('review 4: Breya damage can hit a planeswalker', () => {
  const [g, o] = match2(); const br = putOn(g, 'Breya, Etherium Shaper'); lands(g, 2, 'Mountain'); const pw = putOn(o, 'Teferi, Temporal Archmage'); pw.loyalty = 4; const l0 = o.life;
  const i = menu(g, br, /Choose one/);
  seated(g, d => d.kind === 'mode' ? d.options.find(x => /3 damage/i.test(x.text)) : d.what === 'tcBreyaDmg' ? pw : undefined, () => G.useAbility(g, br, i));
  check('a person aims the 3 damage at the planeswalker: loyalty 4 -> 1, the player is untouched', pw.loyalty === 1 && o.life === l0, `loyalty ${pw.loyalty}, life ${o.life - l0}`);
});
T('review 5: Ellivere can put the Role on your own hexproof creature', () => {
  const g = bare(); const hx = putOn(g, 'Marauding Mako'); hx.card = Object.assign({}, hx.card, { a: Object.assign({}, hx.card.a, { kw: new Set(['hexproof']) }) }); const el = putOn(g, 'Ellivere of the Wild Court');
  const role = g.battlefield.find(q => /Role/.test(q.card.type_line || '') && q.attachedTo != null);
  check('the only other creature has hexproof: the Role still goes on it (hexproof stops opponents only)', !!role && role.attachedTo === hx.iid, role && role.attachedTo);
});
T('review 6: Breya -4/-4 on an indestructible creature with damage', () => {
  const [g, o] = match2(); const br = putOn(g, 'Breya, Etherium Shaper'); const az = putOn(o, 'Azami, Lady of Scrolls'); az.card = Object.assign({}, az.card, { a: Object.assign({}, az.card.a, { kw: new Set(['indestructible']), toughness: 6, power: 6 }) }); az.dmg = 2;
  G.applyEffects(g, [{ type: 'tcShrink', n: 4, pickT: az }], br, [], null);
  check('toughness 6-4 = 2 with 2 damage is lethal damage, but indestructible survives it', o.battlefield.includes(az));
  const b2 = match2(); const az2 = putOn(b2[1], 'Azami, Lady of Scrolls'); az2.card = Object.assign({}, az2.card, { a: Object.assign({}, az2.card.a, { kw: new Set(['indestructible']), toughness: 4, power: 4 }) });
  G.applyEffects(b2[0], [{ type: 'tcShrink', n: 4, pickT: az2 }], putOn(b2[0], 'Breya, Etherium Shaper'), [], null);
  check('toughness 0 dies even when indestructible', !b2[1].battlefield.includes(az2));
});

// ---- review findings on PR #285 (Codex bot on the integration branch)
T('review 285-1: Cecily cannot cast Natural Order for free without a green creature to sacrifice', () => {
  const g = bare(); const ce = putOn(g, 'Cecily, Haunted Mage'); const tr = ce.card.a.triggers.find(t => t.kinds.includes('attack'));
  g.hand = []; for (let i = 0; i < 10; i++) g.hand.push(inst(g, 'Mountain')); const no = inst(g, 'Natural Order'); g.hand.push(no);
  seated(g, d => d.what === 'tcFree' ? no : undefined, () => G.applyEffects(g, tr.fx, ce, [], null));
  check('the additional cost (sacrifice a green creature) is still mandatory: Natural Order stays in hand, nothing sacrificed', g.hand.includes(no) && g.battlefield.includes(ce), `hand has it: ${g.hand.includes(no)}`);
});
T('review 285-2: bending kinds from your turn do not carry into an opponent turn', () => {
  const [g, o] = match2(); const aa = putOn(g, 'Avatar Aang // Aang, Master of Elements'); const mk = putOn(g, 'Elvish Mystic'); putOn(g, 'Forest');
  G.pay(g, { generic: 1, pips: [], x: 0, wb: true }); G.applyEffects(g, [{ type: 'earthbend', n: 1 }], null, [], null); g.battlefield.forEach(q => { if (q.card.a.firebending) q.sick = false; });
  g.bendSet.kinds.add('fire');          // three kinds on your turn
  g.seq = (g.seq || 0) + 1; if (o) o.seq = g.seq; g.match && (g.match.seq = (g.match.seq || 0) + 1);          // the opponent's turn: the shared turn counter moves, g.turn does not
  seated(g, d => d.what === 'airbend' ? mk : undefined, () => G.applyEffects(g, [{ type: 'airbend', pool: 'creature', optional: true }], null, [], null));
  check('the fourth kind on the next (opponent) turn does not transform him', aa.card.name !== 'Aang, Master of Elements' && !aa.transformed, aa.card.name);
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
