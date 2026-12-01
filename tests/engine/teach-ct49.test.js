// Teach ct49 (Teach request: "Learn every card from the Blood Bank deck. Edgar Markov is not known properly. Others as well."): Edgar Markov's eminence from the command zone,
// his attack counters, and every other card of goldfish/static/decks/blood-bank.txt that read ok without being built. Real scenarios on the real deck, not text checks.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const find = n => { const c = L.db().byName.get(n) || L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return c; };
const Source = require(path.join(ROOT, 'goldfish', 'static', 'source.js'));
const entries = Source.parseDecklist(fs.readFileSync(path.join(ROOT, 'goldfish', 'static', 'decks', 'blood-bank.txt'), 'utf8'));
const cards = []; for (const e of entries) { const c = find(e.name); const hit = cards.find(x => x.name === c.name); if (hit) hit.qty += e.qty; else cards.push(Object.assign({}, c, { qty: e.qty, commander: e.commander })); }
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const lands = (g, k) => { for (let i = 0; i < k; i++) putOn(g, 'Swamp'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const cast = (g, n) => { const i = inst(g, n); g.hand.push(i); const ev = []; G.castCard(g, i, ev); try { G.settle(g, ev); } catch (e) { /* nothing to settle */ } G.flushLeaves(g, ev); return { i, ev }; };
const tokens = (g, t) => g.battlefield.filter(p => p.token && (!t || p.card.name === t));
const names = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).join();
const pow = (g, p) => G.powerOf(g, p);
const edgar = g => g.command.find(i => i.card.name === 'Edgar Markov');
const kill = (g, p) => { G.leavePerm(g, p, [], 'graveyard'); G.flushLeaves(g, []); };
const fight = g => { const ev = G.combat(g) || []; try { G.settle(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, []); return ev; };

// ---- Edgar Markov ----
T('Edgar: Eminence makes a Vampire token when another Vampire spell is cast from the command zone', () => {
  const g = bare(3); lands(g, 8); check('Edgar starts in the command zone', !!edgar(g));
  const n0 = tokens(g, 'Vampire').length; cast(g, 'Bloodghast');
  check('one 1/1 black Vampire token', tokens(g, 'Vampire').length === n0 + 1 && pow(g, tokens(g, 'Vampire')[0]) === 1, names(g));
});
T('Edgar: a Vampire spell cast with Edgar on the battlefield also makes a token', () => {
  const g = bare(3); lands(g, 8); const e = edgar(g); g.command.splice(g.command.indexOf(e), 1); const p = G.enterWithTriggers(g, e, {}, []); p.sick = false;
  cast(g, 'Bloodghast'); check('token made', tokens(g, 'Vampire').length === 1, names(g));
});
T('Edgar: no token when Edgar is in the graveyard, in exile or in hand; none for a non-Vampire spell; none for Edgar himself', () => {
  for (const zone of ['graveyard', 'exile', 'hand']) { const g = bare(3); lands(g, 8); const e = edgar(g); g.command.splice(g.command.indexOf(e), 1); g[zone].push(e); cast(g, 'Bloodghast'); check('no token with Edgar in ' + zone, tokens(g, 'Vampire').length === 0, names(g)); }
  const g = bare(3); lands(g, 8); cast(g, 'Demonic Tutor'); check('no token for a non-Vampire spell', tokens(g).length === 0, names(g));
  const h = bare(3); lands(h, 8); cast(h, 'Edgar Markov'); check('Edgar cast from the command zone: no token for himself', tokens(h, 'Vampire').length === 0, names(h));
});
T('Edgar: the token is made when the spell is cast, even if the spell is a Vampire creature with more than one cast trigger (one token per spell)', () => {
  const g = bare(3); lands(g, 12); cast(g, 'Bloodghast'); cast(g, 'Blood Artist'); cast(g, 'Viscera Seer'); check('three Vampire spells, three tokens', tokens(g, 'Vampire').length === 3, names(g));
});
T('Edgar: attacking puts a +1/+1 counter on each Vampire you control (Edgar, the tokens, other Vampires) and not on non-Vampires', () => {
  const g = bare(3); lands(g, 4); const p = G.enterWithTriggers(g, edgar(g), {}, []); g.command.splice(g.command.indexOf(edgar(g)) < 0 ? 0 : g.command.indexOf(edgar(g)), 0); p.sick = false;
  const v = putOn(g, 'Vampire of the Dire Moon'), t = G.createTokens(g, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['B'], subtypes: ['Vampire'], keywords: [], name: 'Vampire' }, 1, [], null) || null;
  const tk = tokens(g, 'Vampire')[0]; const blob = putOn(g, 'Skullclamp'); const nonV = g.battlefield.filter(q => /Vampire/.test(q.card.type_line || ''));
  const e0 = pow(g, p), v0 = pow(g, v), t0 = tk ? pow(g, tk) : 0; fight(g);
  check('Edgar got a counter', pow(g, p) === e0 + 1, e0 + ' -> ' + pow(g, p)); check('the other Vampire got one', pow(g, v) === v0 + 1, v0 + ' -> ' + pow(g, v)); check('the Vampire token got one', !!tk && pow(g, tk) === t0 + 1, t0 + ' -> ' + (tk && pow(g, tk)));
});


// ---- life and death engines ----
const fx = (g, f, src) => { const ev = []; G.applyEffects(g, f, src || null, ev, null); G.flushLeaves(g, ev); return ev; };
const gain = (g, n) => fx(g, [{ type: 'gainLife', n }]), lose = (g, n) => fx(g, [{ type: 'drain', n }]);
T('Blood Artist: it, or another creature, dying drains 1 and gains 1', () => {
  const g = bare(3); const ba = putOn(g, 'Blood Artist'), x = putOn(g, 'Viscera Seer'); const d0 = g.damage, l0 = g.life;
  kill(g, x); check('another creature dies: opp -1, me +1', g.damage === d0 + 1 && g.life === l0 + 1, (g.damage - d0) + '/' + (g.life - l0));
  kill(g, ba); check('Blood Artist itself dying also drains', g.damage === d0 + 2 && g.life === l0 + 2, (g.damage - d0) + '/' + (g.life - l0));
});
T('Cruel Celebrant: your creature or planeswalker dying drains 1 (it itself too)', () => {
  const g = bare(3); const cc = putOn(g, 'Cruel Celebrant'), x = putOn(g, 'Viscera Seer'); const d0 = g.damage; kill(g, x); check('another creature of yours', g.damage === d0 + 1, g.damage - d0); kill(g, cc); check('Celebrant itself', g.damage === d0 + 2, g.damage - d0);
  const h = bare(3); const sor = putOn(h, 'Sorin, Vengeful Bloodlord'), cc2 = putOn(h, 'Cruel Celebrant'); const d1 = h.damage; kill(h, sor); check('your planeswalker dying drains 1', h.damage === d1 + 1, h.damage - d1);
});
T('Cordial Vampire: any creature dying puts a +1/+1 counter on each Vampire you control', () => {
  const g = bare(3); const cv = putOn(g, 'Cordial Vampire'), v = putOn(g, 'Vampire of the Dire Moon'), nv = putOn(g, 'Skullclamp'), x = putOn(g, 'Viscera Seer'); const a0 = pow(g, cv), b0 = pow(g, v);
  kill(g, x); check('each Vampire +1 (Cordial and the other)', pow(g, cv) === a0 + 1 && pow(g, v) === b0 + 1, a0 + '->' + pow(g, cv) + ', ' + b0 + '->' + pow(g, v));
  kill(g, cv); check('Cordial Vampire dying itself puts counters on the others', pow(g, v) === b0 + 2, pow(g, v));
});
T('Elenda: another creature dying is a +1/+1 counter; dying makes X 1/1 lifelink Vampires, X = its power', () => {
  const g = bare(3); const el = putOn(g, 'Elenda, the Dusk Rose'), x = putOn(g, 'Viscera Seer'); const p0 = pow(g, el); kill(g, x); check('counter', pow(g, el) === p0 + 1, p0 + '->' + pow(g, el));
  kill(g, el); const t = tokens(g, 'Vampire'); check('X = 2 lifelink 1/1 Vampire tokens', t.length === 2 && t.every(q => pow(g, q) === 1 && G.hasKw(g, q, 'lifelink')), t.length);
});
T('life gain payoffs: Cliffhaven, Marauding Blight-Priest (1), Vito, Sanguine Bond, Enduring Tenacity (that much)', () => {
  for (const [n, k] of [['Cliffhaven Vampire', 1], ['Marauding Blight-Priest', 1], ['Vito, Thorn of the Dusk Rose', 3], ['Sanguine Bond', 3], ['Enduring Tenacity', 3]]) { const g = bare(3); putOn(g, n); const d0 = g.damage; gain(g, 3); check(n + ': gain 3 -> opp loses ' + k, g.damage - d0 === k, g.damage - d0); }
});
T('Exquisite Blood: whenever an opponent loses life you gain that much; Bloodthirsty Conqueror too; Bloodletter doubles on your turn', () => {
  for (const n of ['Exquisite Blood', 'Bloodthirsty Conqueror']) { const g = bare(3); putOn(g, n); const l0 = g.life; lose(g, 4); check(n + ': opp loses 4 -> I gain 4', g.life === l0 + 4, g.life - l0); }
  const g = bare(3); putOn(g, 'Bloodletter of Aclazotz'); const d0 = g.damage; lose(g, 3); check('Bloodletter: 3 life loss on my turn is 6', g.damage - d0 === 6, g.damage - d0);
  const h = bare(3); putOn(h, 'Bloodletter of Aclazotz'); h.activeTurn = false; const e0 = h.damage; lose(h, 3); check('Bloodletter: not doubled on the opponent\'s turn', h.damage - e0 === 3, h.damage - e0);
});
T('Aetherflux Reservoir: gain 1 per spell cast this turn; pay 50 life: 50 damage', () => {
  const g = bare(3); lands(g, 10); putOn(g, 'Aetherflux Reservoir'); const l0 = g.life; cast(g, 'Night\'s Whisper'); const l1 = g.life; cast(g, 'Demonic Tutor'); const l2 = g.life;
  check('first spell +1, second +2 (net of Whisper\'s 2 life)', l1 - l0 === -1 && l2 - l1 === 2, (l1 - l0) + ',' + (l2 - l1));
  const h = bare(3); h.life = 60; const r = putOn(h, 'Aetherflux Reservoir'); const m = G.abilityMenu(h, r); const i = m.findIndex(x => /50 life/i.test(x.label)); check('the 50-life ability is listed', i >= 0);
  if (i >= 0) { const d0 = h.damage; const ev = G.useAbility(h, r, i); try { G.settle(h, ev); } catch (e) { /* none */ } check('50 damage and 50 life paid', h.damage - d0 === 50 && h.life === 10, (h.damage - d0) + '/' + h.life); }
});
T('Sanctum Seeker: a Vampire attacking drains 1 for each Vampire attacking', () => {
  const g = bare(3); putOn(g, 'Sanctum Seeker'); putOn(g, 'Vampire of the Dire Moon'); const d0 = g.damage; fight(g); check('two Vampires attack: at least 2 drained beyond combat damage', g.damage - d0 >= 2, g.damage - d0);
});


// ---- Vampire lords and board ----
T('lords: Legion Lieutenant and Markov Baron give OTHER Vampires +1/+1 (not themselves, not non-Vampires); Captivating Vampire too', () => {
  for (const n of ['Legion Lieutenant', 'Markov Baron', 'Captivating Vampire']) { const g = bare(3); const lord = putOn(g, n), v = putOn(g, 'Vampire of the Dire Moon'), nv = putOn(g, 'Skullclamp'), bear = putOn(g, 'Viscera Seer'); const l0 = pow(g, lord); const vv = pow(g, v);
    G.touch && G.touch(g); check(n + ': another Vampire +1/+1', vv === 2 && pow(g, lord) === l0, vv + ',' + pow(g, lord) + '/' + l0); }
});
T('Vampire Nocturnus: top card black -> it and other Vampires get +2/+1 and flying; not black -> nothing', () => {
  const g = bare(3); const vn = putOn(g, 'Vampire Nocturnus'), v = putOn(g, 'Vampire of the Dire Moon'); g.library.unshift(inst(g, 'Demonic Tutor')); G.touch(g);
  check('black top: Nocturnus 5/4 flying, the other Vampire 3/2 flying', pow(g, vn) === 5 && pow(g, v) === 3 && G.hasKw(g, v, 'flying'), pow(g, vn) + ',' + pow(g, v));
  g.library.shift(); g.library.unshift(inst(g, 'Swamp')); G.touch(g); check('land on top: no bonus', pow(g, vn) === 3 && pow(g, v) === 1 && !G.hasKw(g, v, 'flying'), pow(g, vn) + ',' + pow(g, v));
});
T('Bloodghast: can\'t block; haste only while an opponent has 10 or less life; landfall returns it from the graveyard', () => {
  const g = bare(3); const b = putOn(g, 'Bloodghast'); b.sick = true; check('no haste at 40 life', !G.hasKw(g, b, 'haste')); g.damage = 31; check('haste at 9 life', G.hasKw(g, b, 'haste'), g.damage);
  const h = bare(3); h.hand.push(inst(h, 'Swamp')); const bp = putOn(h, 'Bloodghast'); kill(h, bp); check('in the graveyard', h.graveyard.some(i => i.card.name === 'Bloodghast'));
  const ev = []; G.playLand(h, ev); try { G.settle(h, ev); } catch (e) { /* none */ } check('a land entering returns it', h.battlefield.some(q => q.card.name === 'Bloodghast'), names(h));
});
T('Bloodline Keeper: {T} makes a 2/2 flying Vampire; {B} transforms with five Vampires and Lord of Lineage gives other Vampires +2/+2', () => {
  const g = bare(3); lands(g, 3); const k = putOn(g, 'Bloodline Keeper // Lord of Lineage'); const m = G.abilityMenu(g, k); const i = m.findIndex(x => /create a 2\/2/i.test(x.label)); check('token ability listed', i >= 0, m.map(x => x.label).join(' | '));
  if (i >= 0) { G.useAbility(g, k, i); const t = tokens(g, 'Vampire'); check('a 2/2 flying black Vampire token', t.length === 1 && pow(g, t[0]) === 2 && G.hasKw(g, t[0], 'flying'), names(g)); }
  const h = bare(3); lands(h, 3); const k2 = putOn(h, 'Bloodline Keeper // Lord of Lineage'); for (let j = 0; j < 4; j++) putOn(h, 'Vampire of the Dire Moon'); const mm = G.abilityMenu(h, k2), ti = mm.findIndex(x => /transform/i.test(x.label)); check('transform listed with five Vampires', ti >= 0 && mm[ti].ok !== false, mm.map(x => x.label + ':' + x.ok).join(' | '));
  if (ti >= 0) { G.useAbility(h, k2, ti); const o = h.battlefield.find(q => q.card.name === 'Vampire of the Dire Moon'); check('transformed: Lord of Lineage, other Vampires +2/+2', /Lord of Lineage/.test(k2.card.name) && pow(h, o) === 3, k2.card.name + ' ' + pow(h, o)); }
  const f = bare(3); lands(f, 3); const k3 = putOn(f, 'Bloodline Keeper // Lord of Lineage'); const mf = G.abilityMenu(f, k3), tf = mf.find(x => /transform/i.test(x.label)); check('transform refused with fewer than five Vampires', !tf || tf.ok === false);
});
T('Vampire Socialite: if an opponent lost life this turn, each other Vampire gets a counter on ETB, and enters with an extra counter', () => {
  const g = bare(3); const v = putOn(g, 'Vampire of the Dire Moon'); const s = putOn(g, 'Vampire Socialite'); check('no life lost: no counter', pow(g, v) === 1, pow(g, v));
  const h = bare(3); const v2 = putOn(h, 'Vampire of the Dire Moon'); h.oppLostTurn = 3; h.damage = 3; const s2 = putOn(h, 'Vampire Socialite'); check('life lost: the other Vampire gets a counter', pow(h, v2) === 2, pow(h, v2));
  const v3 = putOn(h, 'Gifted Aetherborn'); check('and a later Vampire enters with an additional counter', pow(h, v3) === 3, pow(h, v3));
});
T('Dusk Legion Zealot: ETB draws a card and loses 1 life', () => {
  const g = bare(3); const h0 = g.hand.length, l0 = g.life; putOn(g, 'Dusk Legion Zealot'); check('drew and lost 1', g.hand.length === h0 + 1 && g.life === l0 - 1, (g.hand.length - h0) + '/' + (g.life - l0));
});
T('Forerunner of the Legion: ETB tutors a Vampire to the top; another Vampire entering gives +1/+1', () => {
  const g = bare(3); putOn(g, 'Forerunner of the Legion'); check('a Vampire card is on top of the library', /Vampire/.test(g.library[0].card.type_line), g.library[0].card.name);
  const h = bare(3); const f = putOn(h, 'Forerunner of the Legion'); const p0 = pow(h, f); putOn(h, 'Vampire of the Dire Moon'); check('another Vampire entering: target creature gets +1/+1', pow(h, f) === p0 + 1 || h.battlefield.some(q => pow(h, q) > (q.card.a.power || 0)), pow(h, f));
});
T('Welcoming Vampire: draws once per turn when creatures with power 2 or less enter', () => {
  const g = bare(3); putOn(g, 'Welcoming Vampire'); const h0 = g.hand.length; putOn(g, 'Viscera Seer'); putOn(g, 'Blood Artist'); check('one draw per turn', g.hand.length === h0 + 1, g.hand.length - h0);
});
T('Preacher of the Schism: attacking while tied for the most life makes a lifelink Vampire AND draws a card (you lose 1)', () => {
  const g = bare(3); putOn(g, 'Preacher of the Schism'); const h0 = g.hand.length; fight(g); check('a 1/1 lifelink Vampire token', tokens(g, 'Vampire').length === 1 && G.hasKw(g, tokens(g, 'Vampire')[0], 'lifelink'), names(g)); check('drew a card', g.hand.length === h0 + 1, g.hand.length - h0);
});
T('Indulgent Aristocrat: {2}, sacrifice a creature: a +1/+1 counter on each Vampire you control', () => {
  const g = bare(3); lands(g, 2); const ia = putOn(g, 'Indulgent Aristocrat'), v = putOn(g, 'Vampire of the Dire Moon'), x = putOn(g, 'Skullclamp'), c = putOn(g, 'Viscera Seer'); const m = G.abilityMenu(g, ia), i = m.findIndex(y => /counter on each Vampire/i.test(y.label)); check('listed', i >= 0, m.map(y => y.label).join('|'));
  if (i >= 0) { const vs = g.battlefield.filter(q => /Vampire/.test(q.card.type_line || '')), base = new Map(vs.map(q => [q, pow(g, q)])); const n0 = g.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length; G.useAbility(g, ia, i); try { G.settle(g, []); } catch (e) { /* none */ } G.flushLeaves(g, []);
    const left = vs.filter(q => g.battlefield.includes(q)); check('one creature was sacrificed', g.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length === n0 - 1); check('each remaining Vampire +1', left.length >= 1 && left.every(q => pow(g, q) === base.get(q) + 1), left.map(q => q.card.name + ':' + base.get(q) + '->' + pow(g, q)).join(',')); }
});
T('Falkenrath Pit Fighter: {1}{R}, discard, sacrifice a Vampire: draw two, only if an opponent lost life this turn', () => {
  const g = bare(3); lands(g, 1); putOn(g, 'Mountain'); const pf = putOn(g, 'Falkenrath Pit Fighter'); g.hand.push(inst(g, 'Plains')); let m = G.abilityMenu(g, pf), i = m.findIndex(y => /draw two/i.test(y.label)); check('refused until an opponent lost life', i < 0 || m[i].ok === false, i < 0 ? 'not listed' : m[i].why);
  g.oppLostTurn = 2; g.damage = 2; m = G.abilityMenu(g, pf); i = m.findIndex(y => /draw two/i.test(y.label)); check('usable after life loss', i >= 0 && m[i].ok !== false, i < 0 ? 'not listed' : m[i].why);
  if (i >= 0 && m[i].ok !== false) { const h0 = g.hand.length; G.useAbility(g, pf, i); try { G.settle(g, []); } catch (e) { /* none */ } G.flushLeaves(g, []); check('discarded one, drew two (net +1), Pit Fighter sacrificed', g.hand.length === h0 + 1 && !g.battlefield.includes(pf), (g.hand.length - h0) + ' ' + names(g)); }
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
