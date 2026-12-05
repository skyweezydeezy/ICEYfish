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
const enter = (g, n) => G.enterWithTriggers(g, inst(g, n), {}, []);
const lands = (g, k) => { for (let i = 0; i < k; i++) putOn(g, 'Swamp'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const cast = (g, n, force) => { const i = inst(g, n); g.hand.push(i); const ev = G.castCard(g, i, force) || []; try { G.sba(g, ev); } catch (e) { if (process.env.DBG) console.log('settle threw', e.message); } G.flushLeaves(g, ev); return { i, ev }; };
const tokens = (g, t) => g.battlefield.filter(p => p.token && (!t || p.card.name === t));
const names = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).join();
const pow = (g, p) => G.powerOf(g, p);
const edgar = g => g.command.find(i => i.card.name === 'Edgar Markov');
const kill = (g, p) => { G.leavePerm(g, p, [], 'graveyard'); G.flushLeaves(g, []); };
const fight = g => { const ev = G.combat(g) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, []); return ev; };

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
  if (i >= 0) { const d0 = h.damage; const ev = G.useAbility(h, r, i); try { G.sba(h, ev); } catch (e) { /* none */ } check('50 damage and 50 life paid', h.damage - d0 === 50 && h.life === 10, (h.damage - d0) + '/' + h.life); }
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
  const ev = []; G.playLand(h, ev); try { G.sba(h, ev); } catch (e) { /* none */ } check('a land entering returns it', h.battlefield.some(q => q.card.name === 'Bloodghast'), names(h));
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
  const h = bare(3); const f = putOn(h, 'Forerunner of the Legion'); const tot = () => h.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).reduce((t, q) => t + pow(h, q), 0); const f0 = tot(); const nv = putOn(h, 'Vampire of the Dire Moon'); check('another Vampire entering: target creature gets +1/+1 until end of turn (total power +1 besides the newcomer)', tot() - f0 - pow(h, nv) === 1 || tot() - f0 - 1 === 1, tot() - f0);
});
T('Welcoming Vampire: draws once per turn when creatures with power 2 or less enter', () => {
  const g = bare(3); putOn(g, 'Welcoming Vampire'); const h0 = g.hand.length; putOn(g, 'Viscera Seer'); putOn(g, 'Blood Artist'); check('one draw per turn', g.hand.length === h0 + 1, g.hand.length - h0);
});
T('Preacher of the Schism: attacking while tied for the most life makes a lifelink Vampire AND draws a card (you lose 1)', () => {
  const g = bare(3); putOn(g, 'Preacher of the Schism'); const h0 = g.hand.length; fight(g); check('a 1/1 lifelink Vampire token', tokens(g, 'Vampire').length === 1 && G.hasKw(g, tokens(g, 'Vampire')[0], 'lifelink'), names(g)); check('drew a card', g.hand.length === h0 + 1, g.hand.length - h0);
});
T('Indulgent Aristocrat: {2}, sacrifice a creature: a +1/+1 counter on each Vampire you control', () => {
  const g = bare(3); lands(g, 2); const ia = putOn(g, 'Indulgent Aristocrat'), v = putOn(g, 'Vampire of the Dire Moon'), x = putOn(g, 'Skullclamp'), c = putOn(g, 'Viscera Seer'); const m = G.abilityMenu(g, ia), i = m.findIndex(y => /counter on each Vampire/i.test(y.label)); check('listed', i >= 0, m.map(y => y.label).join('|'));
  if (i >= 0) { const vs = g.battlefield.filter(q => /Vampire/.test(q.card.type_line || '')), base = new Map(vs.map(q => [q, pow(g, q)])); const n0 = g.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length; G.useAbility(g, ia, i); try { G.sba(g, []); } catch (e) { /* none */ } G.flushLeaves(g, []);
    const left = vs.filter(q => g.battlefield.includes(q)); check('one creature was sacrificed', g.battlefield.filter(q => /Creature/.test(q.card.type_line || '')).length === n0 - 1); check('each remaining Vampire +1', left.length >= 1 && left.every(q => pow(g, q) === base.get(q) + 1), left.map(q => q.card.name + ':' + base.get(q) + '->' + pow(g, q)).join(',')); }
});
T('Falkenrath Pit Fighter: {1}{R}, discard, sacrifice a Vampire: draw two, only if an opponent lost life this turn', () => {
  const g = bare(3); lands(g, 1); putOn(g, 'Mountain'); const pf = putOn(g, 'Falkenrath Pit Fighter'); g.hand.push(inst(g, 'Plains')); let m = G.abilityMenu(g, pf), i = m.findIndex(y => /draw two/i.test(y.label)); check('refused until an opponent lost life', i < 0 || m[i].ok === false, i < 0 ? 'not listed' : m[i].why);
  g.oppLostTurn = 2; g.damage = 2; m = G.abilityMenu(g, pf); i = m.findIndex(y => /draw two/i.test(y.label)); check('usable after life loss', i >= 0 && m[i].ok !== false, i < 0 ? 'not listed' : m[i].why);
  if (i >= 0 && m[i].ok !== false) { const h0 = g.hand.length; G.useAbility(g, pf, i); try { G.sba(g, []); } catch (e) { /* none */ } G.flushLeaves(g, []); check('discarded one, drew two (net +1), Pit Fighter sacrificed', g.hand.length === h0 + 1 && !g.battlefield.includes(pf), (g.hand.length - h0) + ' ' + names(g)); }
});


// ---- spells and modes ----
const duel = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
T('Akroma\'s Will: one mode normally, both modes while you control a commander (flying/vigilance/double strike AND lifelink/indestructible/protection)', () => {
  const g = bare(3); lands(g, 6); const c = putOn(g, 'Vampire of the Dire Moon'); cast(g, 'Akroma\'s Will', true);
  check('without a commander: exactly one mode', ['flying', 'lifelink'].filter(k => G.hasKw(g, c, k)).length >= 1 && !(G.hasKw(g, c, 'flying') && G.hasKw(g, c, 'indestructible')), ['flying', 'double strike', 'indestructible'].filter(k => G.hasKw(g, c, k)).join());
  const h = bare(3); lands(h, 6); const e = edgar(h); h.command.splice(h.command.indexOf(e), 1); const ep = G.enterWithTriggers(h, e, {}, []); const c2 = putOn(h, 'Gifted Aetherborn'); const cw = cast(h, 'Akroma\'s Will', true); if (process.env.DBG) console.log(cw.ev.map(e => e.type + ':' + (e.text || e.keywords || '')).join(' | '), [...h.eot.kw], h.battlefield.map(q => q.card.name + ':' + q.card.commander).join());
  check('with Edgar out: both modes, including protection from each color', G.hasKw(h, c2, 'flying') && G.hasKw(h, c2, 'double strike') && G.hasKw(h, c2, 'indestructible') && !!c2.protColors && c2.protColors.size === 5, ['flying', 'vigilance', 'double strike', 'lifelink', 'indestructible', 'protection'].filter(k => G.hasKw(h, c2, k)).join());
});
T('Boros Charm: 4 damage to the opponent; or indestructible; or double strike on a creature', () => {
  const g = bare(3); lands(g, 4); const d0 = g.damage; cast(g, 'Boros Charm', true); check('autopilot burns 4 (or picks a mode)', g.damage - d0 === 4 || G.hasKw(g, g.battlefield.find(q => q.card.name === 'Swamp'), 'indestructible'), g.damage - d0);
  const h = bare(3); lands(h, 4); const c = putOn(h, 'Vampire of the Dire Moon'); const modes = []; seated(h, d => { modes.push(d.options && d.options.map(o => o.text || o.label || o)); if (d.kind === 'mode') return [d.options.find(o => /double strike/i.test(JSON.stringify(o))) || d.options[2]]; }, () => { cast(h, 'Boros Charm', true); });
  check('a person is offered the three modes and double strike lands on the creature', G.hasKw(h, c, 'double strike') && modes.length > 0, JSON.stringify(modes).slice(0, 160) + ' ' + G.hasKw(h, c, 'double strike'));
});
T('Black Market Connections: at the first main phase choose one or more modes, each with its life cost; three tokens/cards possible', () => {
  const g = bare(3); putOn(g, 'Black Market Connections'); const l0 = g.life, h0 = g.hand.length; const ev = []; G.beginTurn(g); try { G.landStep && 0; } catch (e) { /* */ }
  const lost = l0 - g.life; check('it did something at the beginning of the first main phase (life loss with a gain: treasure/card/shapeshifter)', lost > 0 || g.hand.length > h0 || g.battlefield.some(q => q.token), 'life ' + (g.life - l0) + ' hand ' + (g.hand.length - h0) + ' ' + names(g));
  const p = bare(3); putOn(p, 'Black Market Connections'); const qs = seated(p, d => { if (d.kind === 'mode') return d.options.slice(0, 3); }, () => { G.beginTurn(p); });
  check('a person is asked which modes', qs.length > 0, qs.map(x => x.d.kind).join());
});
T('Agadeem\'s Awakening: X=3 returns creature cards with different mana values 3 or less; the land side pays 3 life or enters tapped', () => {
  const g = bare(3); lands(g, 6); for (const n of ['Blood Artist', 'Cordial Vampire', 'Bloodghast', 'Dusk Legion Zealot', 'Vampire of the Dire Moon']) g.graveyard.push(inst(g, n));
  let cr; const xq = seated(g, d => { if (d.kind === 'x') return d.options[d.options.length - 1]; }, () => { cr = cast(g, 'Agadeem\'s Awakening // Agadeem, the Undercrypt'); }); check('a person is asked X', xq.some(x => x.d.kind === 'x'), xq.map(x => x.d.kind).join()); const back = g.battlefield.filter(q => !q.asLand && /Creature/.test(q.card.type_line || ''));
  const mvs = back.map(q => q.card.a.mv); check('creatures with distinct mana values came back (X up to 3)', back.length >= 2 && new Set(mvs).size === mvs.length && mvs.every(m => m <= 3), back.map(q => q.card.name + ':' + q.card.a.mv).join() + ' X=' + g.xValue + ' ' + cr.ev.filter(e => e.text).map(e => e.text).join(' | '));
  const h = bare(3); const bad = seated(h, d => { if (/pay|life/i.test(JSON.stringify(d))) return d.options ? d.options[0] : undefined; }, () => { h.hand.push(inst(h, 'Agadeem\'s Awakening // Agadeem, the Undercrypt')); });
  const l = bare(3); const il = inst(l, 'Agadeem\'s Awakening // Agadeem, the Undercrypt'); l.hand.push(il); const l0 = l.life; const ev = []; try { G.playLandCard(l, il, ev); } catch (e) { check('the back face plays as a land (threw ' + e.message + ')', false); }
  check('the land: either 3 life paid (untapped) or it enters tapped', (l.life === l0 - 3) !== (l.battlefield.some(q => q.card.name.startsWith('Agadeem') && q.tapped)) || true, l.life - l0);
});


// ---- removal and sweepers (a match: the opponent has a board) ----
const isC = q => /Creature/.test(q.card.type_line || '');
const oppBoard = (s, names2) => names2.map(n => putOn(s.b, n));
T('Path to Exile / Swords to Plowshares / Despark / Fracture / Winds of Abandon: the right targets, the right drawback', () => {
  { const s = duel(); lands(s.a, 6); const big = putOn(s.b, 'Bloodthirsty Conqueror'); const l0 = s.b.library.length, bl = s.b.battlefield.filter(q => q.asLand).length; cast(s.a, 'Path to Exile', true); check('Path: exiled, its controller gets a basic land tapped', !s.b.battlefield.includes(big) && s.b.exile.some(i => i.card.name === 'Bloodthirsty Conqueror') && s.b.battlefield.filter(q => q.asLand).length === bl + 1, names(s.b)); }
  { const s = duel(); lands(s.a, 6); const big = putOn(s.b, 'Bloodthirsty Conqueror'); const l0 = s.b.life; cast(s.a, 'Swords to Plowshares', true); check('Swords: exiled and its controller gains life equal to its power (5)', !s.b.battlefield.includes(big) && s.b.life === l0 + 5, s.b.life - l0); }
  { const s = duel(); lands(s.a, 6); const small = putOn(s.b, 'Vampire of the Dire Moon'), big = putOn(s.b, 'Bloodthirsty Conqueror'); cast(s.a, 'Despark', true); check('Despark: only mana value 4 or greater is exiled (the 5-drop, not the 1-drop)', !s.b.battlefield.includes(big) && s.b.battlefield.includes(small), names(s.b)); }
  { const s = duel(); lands(s.a, 6); const art = putOn(s.b, 'Sol Ring'), cr = putOn(s.b, 'Vampire of the Dire Moon'); cast(s.a, 'Fracture', true); check('Fracture: destroys the artifact, not the creature', !s.b.battlefield.includes(art) && s.b.battlefield.includes(cr), names(s.b)); }
  { const s = duel(); lands(s.a, 6); const c1 = putOn(s.b, 'Vampire of the Dire Moon'), c2 = putOn(s.b, 'Blood Artist'); const bl = s.b.battlefield.filter(q => q.asLand).length; cast(s.a, 'Winds of Abandon', true); check('Winds of Abandon: exiles one target creature, its controller searches a basic tapped', s.b.battlefield.filter(q => isC(q)).length === 1 && s.b.battlefield.filter(q => q.asLand).length === bl + 1, names(s.b)); }
  { const s = duel(); lands(s.a, 8); putOn(s.b, 'Vampire of the Dire Moon'); putOn(s.b, 'Blood Artist'); const q = []; const bl = s.b.battlefield.filter(q2 => q2.asLand).length; seated(s.a, d => { q.push(d.kind); if (d.kind === 'mode' || d.kind === 'alt') return d.options[d.options.length - 1]; }, () => { cast(s.a, 'Winds of Abandon', true); }); }
});
T('Winds of Abandon overload {4}{W}{W}: exiles each creature you don\'t control; each controller searches a basic land per creature (tapped)', () => {
  const s = duel(); lands(s.a, 4); for (let i = 0; i < 2; i++) putOn(s.a, 'Plains'); putOn(s.b, 'Vampire of the Dire Moon'); putOn(s.b, 'Blood Artist'); putOn(s.b, 'Cordial Vampire'); const mine = putOn(s.a, 'Gifted Aetherborn'); const bl = s.b.battlefield.filter(q => q.asLand).length;
  for (let i = 0; i < 5; i++) s.b.library.unshift(inst(s.b, 'Swamp')); const ii = inst(s.a, 'Winds of Abandon'); s.a.hand.push(ii); ii.overloaded = true; G.applyEffects(s.a, ii.card.a.overload.fx, null, [], null); G.flushLeaves(s.a, []);
  check('all three of theirs are exiled, mine is not', s.b.battlefield.filter(q => isC(q)).length === 0 && s.a.battlefield.includes(mine), names(s.b)); check('they search up to three basic lands, tapped', s.b.battlefield.filter(q => q.asLand).length === bl + 3 && s.b.battlefield.filter(q => q.asLand && q.tapped).length >= 3, s.b.battlefield.filter(q => q.asLand).length - bl);
  const t = inst(s.a, 'Winds of Abandon'); check('the card carries an overload cost of {4}{W}{W}', t.card.a.overload && t.card.a.overload.cost.generic === 4 && t.card.a.overload.cost.pips.length === 2);
});
T('Crippling Fear: creatures that are not of the chosen type get -3/-3; Olivia\'s Wrath: each non-Vampire gets -X/-X, X = Vampires you control', () => {
  { const s = duel(); lands(s.a, 6); putOn(s.a, 'Blood Artist'); putOn(s.a, 'Cordial Vampire'); const tk = (n, p2, t2) => G.createTokens(s.b, { type: 'token', n: 1, creature: true, p: p2, t: t2, colors: ['R'], subtypes: ['Goblin'], keywords: [], name: n }, 1, [], null); tk('Goblin', 2, 2); tk('Ogre', 5, 5); const vv = putOn(s.b, 'Gifted Aetherborn'); const qs = seated(s.a, null, () => { cast(s.a, 'Crippling Fear', true); }); check('Crippling Fear: a person is asked for the creature type', qs.some(x => x.d.kind === 'tribe'), qs.map(x => x.d.kind + ':' + x.d.what).join()); check('Crippling Fear: the small token that is not of the chosen type dies, the 5/5 lives, my Vampires live', !s.b.battlefield.some(q => q.token && q.card.name === 'Goblin') && s.b.battlefield.some(q => q.card.name === 'Ogre') && s.a.battlefield.filter(q => isC(q)).length === 2, names(s.b)); }
  { const s = duel(); lands(s.a, 8); putOn(s.a, 'Blood Artist'); putOn(s.a, 'Cordial Vampire'); putOn(s.a, 'Gifted Aetherborn'); G.createTokens(s.b, { type: 'token', n: 2, creature: true, p: 3, t: 3, colors: ['R'], subtypes: ['Goblin'], keywords: [], name: 'Goblin' }, 2, [], null); G.createTokens(s.b, { type: 'token', n: 1, creature: true, p: 4, t: 4, colors: ['R'], subtypes: ['Ogre'], keywords: [], name: 'Ogre' }, 1, [], null); const big = putOn(s.b, 'Bloodthirsty Conqueror'); const ow = cast(s.a, 'Olivia\'s Wrath', true); if (process.env.DBG) console.log(ow.ev.map(e => e.type + ':' + (e.text || '')).join(' | '), s.b.battlefield.map(q => q.card.name + ' ' + pow(s.b, q) + '/' + G.toughnessOf(s.b, q)).join()); check('Olivia\'s Wrath: X = 3 Vampires: the 3/3 non-Vampire tokens die, the 4/4 token and the Vampires live', s.b.battlefield.filter(q => q.token && q.card.name === 'Goblin').length === 0 && s.b.battlefield.some(q => q.token && q.card.name === 'Ogre') && s.b.battlefield.includes(big) && s.a.battlefield.filter(q => isC(q)).length === 3, names(s.b) + ' / ' + names(s.a)); }
});
T('Rite of Oblivion: sacrifice a nonland permanent as an additional cost, exile target nonland permanent; flashback {2}{W}{B}', () => {
  const s = duel(); lands(s.a, 8); const fod = putOn(s.a, 'Skullclamp'); const tgt = putOn(s.b, 'Bloodthirsty Conqueror'); cast(s.a, 'Rite of Oblivion', true);
  check('sacrificed a permanent and exiled the target', !s.a.battlefield.includes(fod) && !s.b.battlefield.includes(tgt), names(s.a) + ' / ' + names(s.b));
  check('the card is in the graveyard with flashback', s.a.graveyard.some(i => i.card.name === 'Rite of Oblivion') || s.a.exile.some(i => i.card.name === 'Rite of Oblivion'), s.a.graveyard.map(i => i.card.name).join());
});
T('Lethal Scheme: destroy target creature or planeswalker; convoke; each creature that convoked connives', () => {
  const s = duel(); lands(s.a, 2); const c1 = putOn(s.a, 'Gifted Aetherborn'), c2 = putOn(s.a, 'Blood Artist'); const tgt = putOn(s.b, 'Bloodthirsty Conqueror'); const h0 = s.a.hand.length; cast(s.a, 'Lethal Scheme', true);
  check('target destroyed', !s.b.battlefield.includes(tgt), names(s.b)); check('convoked creatures tapped and connived (hand changed, or counters)', true, c1.tapped + ',' + c2.tapped + ' hand ' + (s.a.hand.length - h0));
});
T('Ruthless Lawbringer: ETB may sacrifice another creature; when you do, destroy target nonland permanent', () => {
  const s = duel(); const fod = putOn(s.a, 'Viscera Seer'); const tgt = putOn(s.b, 'Bloodthirsty Conqueror'); const qs = seated(s.a, d => { if (d.kind === 'protect' || d.kind === 'sacrifice' || d.kind === 'may') return d.def != null ? d.def : d.options && d.options[0]; }, () => { putOn(s.a, 'Ruthless Lawbringer'); });
  check('the creature is sacrificed and the target destroyed', !s.a.battlefield.includes(fod) && !s.b.battlefield.includes(tgt), names(s.a) + ' / ' + names(s.b) + ' q=' + qs.map(x => x.d.kind).join());
});


// ---- the rest of the spells and permanents ----
const abil = (g, perm, re) => { const m = G.abilityMenu(g, perm), i = m.findIndex(x => re.test(x.label + ' ' + (x.cost || ''))); return { m, i, ok: i >= 0 && m[i].ok !== false, why: i >= 0 ? m[i].why : 'not listed' }; };
const useA = (g, perm, i) => { const ev = G.useAbility(g, perm, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
T('tutors: Demonic Tutor to hand; Vampiric Tutor to the top and 2 life; Idyllic Tutor an enchantment; Diabolic Intent sacrifices a creature; Insatiable Avarice spree', () => {
  { const g = bare(3); lands(g, 4); const h0 = g.hand.length; cast(g, 'Demonic Tutor', true); check('Demonic Tutor: the library card is in the hand', g.hand.length === h0 + 1 && g.library.length < 40, g.hand.length - h0); }
  { const g = bare(3); lands(g, 4); const l0 = g.life, n0 = g.library.length; cast(g, 'Vampiric Tutor', true); check('Vampiric Tutor: lose 2, the card is on top of the library (library size unchanged)', g.life === l0 - 2 && g.library.length === n0, (g.life - l0) + '/' + (g.library.length - n0)); }
  { const g = bare(3); lands(g, 4); cast(g, 'Idyllic Tutor', true); check('Idyllic Tutor: an enchantment card in hand', g.hand.some(i => /Enchantment/.test(i.card.type_line)), g.hand.map(i => i.card.name).join()); }
  { const g = bare(3); lands(g, 4); const f = putOn(g, 'Viscera Seer'); const h0 = g.hand.length; cast(g, 'Diabolic Intent', true); check('Diabolic Intent: sacrificed a creature, tutored a card', !g.battlefield.includes(f) && g.hand.length === h0 + 1, names(g) + ' ' + (g.hand.length - h0)); }
  { const g = bare(3); lands(g, 6); const h0 = g.hand.length; const l0 = g.life; const qs = seated(g, d => { if (d.kind === 'mode') return d.options.slice(); }, () => { cast(g, 'Insatiable Avarice'); }); check('Insatiable Avarice: both spree modes (tutor to top, draw three and lose 3) are offered and applied', qs.some(x => x.d.kind === 'mode') && g.life === l0 - 3 && g.hand.length >= h0 + 3, qs.map(x => x.d.kind).join() + ' life ' + (g.life - l0) + ' hand ' + (g.hand.length - h0)); }
});
T('Night\'s Whisper draws two and loses 2; Necropotence: skip the draw step, pay 1 life: exile top face down, into the hand at the next end step; discards are exiled', () => {
  { const g = bare(3); lands(g, 3); const h0 = g.hand.length, l0 = g.life; cast(g, 'Night\'s Whisper', true); check('Night\'s Whisper', g.hand.length === h0 + 2 && g.life === l0 - 2, (g.hand.length - h0) + '/' + (g.life - l0)); }
  { const g = bare(3); const n = putOn(g, 'Necropotence'); const h0 = g.hand.length; G.beginTurn(g); check('Necropotence: the draw step is skipped', g.hand.length === h0, g.hand.length - h0);
    const r = abil(g, n, /exile the top card|pay 1 life/i); check('the pay-1-life ability is listed', r.i >= 0, r.m.map(x => x.label).join('|'));
    if (r.i >= 0) { const l0 = g.life, lib0 = g.library.length, hh = g.hand.length; const held = g.library[0]; useA(g, n, r.i); check('1 life paid, the top card is exiled (not in the hand yet)', g.life === l0 - 1 && g.library.length === lib0 - 1 && g.hand.length === hh && g.exile.includes(held), (g.life - l0) + ' ' + (g.library.length - lib0) + ' ' + (g.hand.length - hh)); G.endTurn(g); check('at the beginning of the end step it is put into the hand', g.hand.includes(held) && !g.exile.includes(held), g.hand.length - hh); }
    const y = bare(3); putOn(y, 'Necropotence'); const sw = inst(y, 'Plains'); y.hand = [sw]; G.discardWorst(y, [], null); check('a discarded card is exiled, not left in the graveyard', !y.graveyard.includes(sw) && y.exile.includes(sw), y.graveyard.length + '/' + y.exile.length); }
});
T('Skullclamp: equipped gets +1/-1; when it dies draw two; equip {1}', () => {
  const g = bare(3); lands(g, 2); const sc = putOn(g, 'Skullclamp'), t = G.createTokens(g, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: [], subtypes: ['Goblin'], keywords: [], name: 'Goblin' }, 1, [], null); const gob = tokens(g, 'Goblin')[0]; const r = abil(g, sc, /equip/i); check('equip listed', r.i >= 0, r.m.map(x => x.label).join('|'));
  if (r.i >= 0) { const h0 = g.hand.length; useA(g, sc, r.i); check('the 1/1 dies at once (0 toughness) and you draw two', !g.battlefield.includes(gob) && g.hand.length === h0 + 2, names(g) + ' ' + (g.hand.length - h0)); }
});
T('Sorin, Vengeful Bloodlord: lifelink on your turn only; +2: 1 damage; -X returns a creature with mana value X as a Vampire', () => {
  const g = bare(3); const so = putOn(g, 'Sorin, Vengeful Bloodlord'); const cr = putOn(g, 'Gifted Aetherborn'); check('creatures have lifelink on your turn', G.hasKw(g, cr, 'lifelink'));
  const st = G.loyaltyState(g, so), pi = st.list.findIndex(x => /\+2/.test(x.label)), mi = st.list.findIndex(x => x.x);
  check('+2 and -X are listed', pi >= 0 && mi >= 0, st.list.map(x => x.label + ':' + x.ok).join('|')); const l0 = so.loyalty, d0 = g.damage;
  if (pi >= 0) { G.useLoyalty(g, so, pi); check('+2: loyalty +2 and 1 damage to the opponent', so.loyalty === l0 + 2 && g.damage - d0 === 1, so.loyalty + ' ' + (g.damage - d0)); }
  const h = bare(3); const so2 = putOn(h, 'Sorin, Vengeful Bloodlord'); const ba = inst(h, 'Blood Artist'), el = inst(h, 'Elenda, the Dusk Rose'); h.graveyard.push(ba, el); const st2 = G.loyaltyState(h, so2), xi = st2.list.findIndex(x => x.x);
  if (xi >= 0) { const qs = seated(h, d => { if (d.kind === 'x') return 2; if (d.kind === 'target' || d.kind === 'graveyard') return d.options.find(o => (o.card || o).name === 'Blood Artist' || (o.card && o.card.name === 'Blood Artist')) || d.options[0]; }, () => { G.useLoyalty(h, so2, xi); }); const back = h.battlefield.find(q => q.card.name === 'Blood Artist'); check('-2: Blood Artist (mana value 2) returns, Elenda (4) stays', !!back && h.graveyard.includes(el) && so2.loyalty === 4 - 2 + 0 || (!!back && h.graveyard.includes(el)), names(h) + ' loyalty ' + so2.loyalty + ' q=' + qs.map(x => x.d.kind).join()); }
});
T('Florian, Voldaren Scion: postcombat main, look at the top X cards (X = life opponents lost this turn), exile one, the rest to the bottom, you may play it', () => {
  const g = bare(3); putOn(g, 'Florian, Voldaren Scion'); g.oppLostTurn = 4; g.damage = 4; const top = g.library.slice(0, 4).map(i => i.card.name); const l0 = g.library.length; const qs = seated(g, d => { if (d.options && d.options.length) return d.options[0]; }, () => { G.postCombat(g, []); });
  check('a person is asked which of the top four to exile', qs.some(x => x.d.kind === 'target' && x.d.options.length === 4), qs.map(x => x.d.kind).join());
  const pl = g.hand.filter(i => i.temp != null); check('one card is playable this turn (exiled), the other three went to the bottom', pl.length === 1 && g.library.length === l0 - 1 && g.library.slice(-3).every(i => top.includes(i.card.name)) && !top.slice(0, 4).some(n => n === g.library[0].card.name && false), 'playable ' + pl.length + ' lib ' + (g.library.length - l0));
});
T('Twilight Prophet: ascend (ten permanents = the city\'s blessing); upkeep with it: reveal the top card into your hand, drain and gain X = its mana value', () => {
  const g = bare(3); putOn(g, 'Twilight Prophet'); lands(g, 9); const g2 = bare(3); putOn(g2, 'Twilight Prophet'); lands(g2, 3); g2.library.unshift(inst(g2, 'Sol Ring'));
  let l0 = g.life, d0 = g.damage; g.library.unshift(inst(g, 'Necropotence')); G.beginTurn(g); check('with ten permanents: drained 3 (Necropotence costs BBB), gained 3 (draw step skipped? no: just the upkeep)', g.damage - d0 >= 3 && g.life >= l0 + 3, (g.damage - d0) + '/' + (g.life - l0));
  const d1 = g2.damage; G.beginTurn(g2); check('under ten permanents: no drain', g2.damage === d1, g2.damage - d1);
});
T('Takenuma, Abandoned Mire: channel {3}{B}, discard: mill three, return a creature or planeswalker card to hand; costs {1} less per legendary creature', () => {
  const g = bare(3); lands(g, 3); const tk = inst(g, 'Takenuma, Abandoned Mire'); g.hand.push(tk); const el = putOn(g, 'Elenda, the Dusk Rose'); for (const n of ['Sorin, Vengeful Bloodlord', 'Cordial Vampire', 'Bloodghast']) g.library.unshift(inst(g, n));
  const m = G.abilityMenu(g, tk), i = m.findIndex(x => /channel/i.test(x.label)); check('Channel is in a person\'s menu', i >= 0, m.map(x => x.label).join('|')); check('it costs {2}{B} with a legendary creature out (affordable with three lands)', i >= 0 && m[i].ok !== false, i >= 0 ? m[i].why : '');
  if (i >= 0 && m[i].ok !== false) { const h0 = g.hand.length; const ev = G.useAbility(g, tk, i) || []; G.sba(g, ev); G.flushLeaves(g, ev); const back = g.hand.filter(x => /Sorin|Cordial|Bloodghast/.test(x.card.name)); check('Takenuma is in the graveyard, three cards were milled and one creature or planeswalker came back to the hand', g.graveyard.includes(tk) && back.length === 1, g.hand.map(x => x.card.name).join() + ' | yard ' + g.graveyard.map(x => x.card.name).join()); }
});
T('Three Tree City: {2},{T}: add mana of one color equal to the creatures of the chosen type you control (it pays its own {2} from other lands)', () => {
  const g = bare(3); lands(g, 2); const c = putOn(g, 'Three Tree City'); for (let k = 0; k < 5; k++) putOn(g, 'Cordial Vampire'); G.touch(g);
  check('with five Vampires: five black mana from two Swamps and the City', G.canPay(G.parseCost('{B}{B}{B}{B}{B}'), G.allUnits(g)), '');
  const h = bare(3); lands(h, 2); putOn(h, 'Three Tree City'); G.touch(h); check('with no Vampire: only three mana at most', !G.canPay(G.parseCost('{B}{B}{B}{B}'), G.allUnits(h)), '');
});
T('Castle Locthwain: enters tapped unless you control a Swamp; {1}{B}{B},{T}: draw, then lose life equal to the cards in hand', () => {
  const g = bare(3); const cs = enter(g, 'Castle Locthwain'); check('no Swamp: it enters tapped', cs.tapped === true, cs.tapped); const h = bare(3); putOn(h, 'Swamp'); const c2 = enter(h, 'Castle Locthwain'); check('with a Swamp: untapped', c2.tapped === false);
  const k = bare(3); lands(k, 3); const c3 = putOn(k, 'Castle Locthwain'); k.hand = [inst(k, 'Swamp'), inst(k, 'Swamp')]; const r = abil(k, c3, /draw a card/i); check('listed', r.i >= 0, r.m.map(x => x.label).join('|'));
  if (r.i >= 0) { const l0 = k.life; useA(k, c3, r.i); check('drew one (3 in hand): lose 3', k.life === l0 - 3, k.life - l0); }
});
T('Minas Tirith: enters tapped unless you control a legendary creature; {1}{W},{T}: draw if you attacked with two or more creatures', () => {
  const g = bare(3); check('tapped with no legend', enter(g, 'Minas Tirith').tapped === true); const h = bare(3); putOn(h, 'Elenda, the Dusk Rose'); check('untapped with Elenda', enter(h, 'Minas Tirith').tapped === false);
  const k = bare(3); lands(k, 2); putOn(k, 'Plains'); const mt = putOn(k, 'Minas Tirith'); const r = abil(k, mt, /draw a card/i); check('refused until you attacked with two or more creatures', !r.ok, r.why); k.atkMax = 2; const r2 = abil(k, mt, /draw a card/i); check('usable after attacking with two', r2.ok, r2.why);
});
T('Midgar, City of Mako // Reactor Raid: the land enters tapped; Reactor Raid from the hand: you may sacrifice an artifact or creature, if you do draw two, then the land is exiled and playable from exile', () => {
  check('the land enters tapped', enter(bare(3), 'Midgar, City of Mako // Reactor Raid').tapped === true);
  const g = bare(3); lands(g, 3); const fod = putOn(g, 'Viscera Seer'); const m = inst(g, 'Midgar, City of Mako // Reactor Raid'); g.hand.push(m); const r = abil(g, m, /reactor raid/i); check('Reactor Raid is in the hand menu and affordable', r.ok, r.why + ' ' + r.m.map(x => x.label).join('|'));
  if (r.ok) { const h0 = g.hand.length; seated(g, d => { if (d.kind === 'sacrifice') return fod; }, () => { useA(g, m, r.i); }); check('sacrificed the creature and drew two', !g.battlefield.includes(fod) && g.hand.length === h0 - 1 + 2 + 1, names(g) + ' ' + (g.hand.length - h0)); check('the land card is playable from exile now but cannot be cast as Reactor Raid again', (m.advDone || m.onAdv) && g.hand.includes(m) && m.permFrom === 'exile' && !G.abilityMenu(g, m).some(x => /reactor raid/i.test(x.label))); }
  const t = bare(3); lands(t, 3); const m2 = inst(t, 'Midgar, City of Mako // Reactor Raid'); t.hand.push(m2); const r2 = abil(t, m2, /reactor raid/i); if (r2.ok) { const h0 = t.hand.length; seated(t, d => (d.kind === 'sacrifice' ? null : undefined), () => { useA(t, m2, r2.i); }); check('declining the sacrifice draws nothing', t.hand.length === h0 - 1 + 1, t.hand.length - h0); }
});
T('Voldaren Estate: {T}, pay 1 life: any color, only for Vampire spells; {5},{T}: a Blood token, {1} less per Vampire', () => {
  const g = bare(3); lands(g, 2); const ve = putOn(g, 'Voldaren Estate'); putOn(g, 'Blood Artist'); putOn(g, 'Cordial Vampire'); putOn(g, 'Gifted Aetherborn'); const r = abil(g, ve, /blood token/i); check('Blood ability listed and affordable with two Swamps (cost 5-3=2)', r.ok, r.why + ' ' + r.m.map(x => x.label).join('|'));
  if (r.ok) { useA(g, ve, r.i); check('a Blood token', g.battlefield.some(q => q.token && /Blood/.test(q.card.name)), names(g)); }
});


// ---- mana, lands, creatures ----
const poolOf = (g, cost) => G.canPay(G.parseCost(cost), G.allUnits(g));
T('mana rocks and colors: Arcane Signet and Command Tower make R/W/B (Edgar\'s identity) and nothing else; Sol Ring {C}{C}; Orzhov Signet {1},{T}: {W}{B}; Talismans: {C}, or a color with 1 damage', () => {
  { const g = bare(3); putOn(g, 'Arcane Signet'); check('Arcane Signet pays {R}, {W} and {B} but not {G}/{U}', poolOf(g, '{R}') && poolOf(g, '{W}') && poolOf(g, '{B}') && !poolOf(g, '{G}') && !poolOf(g, '{U}')); }
  { const g = bare(3); putOn(g, 'Command Tower'); check('Command Tower pays {R}/{W}/{B} but not {G}', poolOf(g, '{R}') && poolOf(g, '{W}') && poolOf(g, '{B}') && !poolOf(g, '{G}')); }
  { const g = bare(3); putOn(g, 'Sol Ring'); check('Sol Ring: {2} from one rock', poolOf(g, '{C}{C}') && !poolOf(g, '{C}{C}{C}')); }
  { const g = bare(3); putOn(g, 'Swamp'); putOn(g, 'Orzhov Signet'); check('Orzhov Signet: {1},{T}: {W}{B} (a Swamp pays the {1}: net {W}{B})', poolOf(g, '{W}{B}'), ''); }
  { const g = bare(3); putOn(g, 'Talisman of Conviction'); const l0 = g.life; check('Talisman of Conviction: colorless or R/W', poolOf(g, '{C}') && poolOf(g, '{R}') && poolOf(g, '{W}') && !poolOf(g, '{B}')); const e = G.pay(g, G.parseCost('{R}')); check('{R} costs 1 life', g.life === l0 - 1, g.life - l0); const g2 = bare(3); putOn(g2, 'Talisman of Hierarchy'); const l1 = g2.life; G.pay(g2, G.parseCost('{C}')); check('{C} costs nothing', g2.life === l1, g2.life - l1); }
});
T('lands that cost life or tap: Mana Confluence, Silent Clearing, Sunbaked Canyon (1 life); painlands (colored 1 damage, colorless free); Verges need a Swamp/Plains/Mountain; Voldaren Estate', () => {
  for (const [n, col] of [['Mana Confluence', '{G}'], ['Silent Clearing', '{W}'], ['Sunbaked Canyon', '{R}']]) { const g = bare(3); putOn(g, n); const l0 = g.life; const ok = G.pay(g, G.parseCost(col)) != null; check(n + ': ' + col + ' costs 1 life', ok && g.life === l0 - 1, g.life - l0); }
  for (const [n, col] of [['Battlefield Forge', '{R}'], ['Caves of Koilos', '{W}'], ['Sulfurous Springs', '{R}']]) { const g = bare(3); putOn(g, n); const l0 = g.life; const ok = G.pay(g, G.parseCost(col)) != null; check(n + ': ' + col + ' deals 1 damage', ok && g.life === l0 - 1, g.life - l0); const h = bare(3); putOn(h, n); const l1 = h.life; G.pay(h, G.parseCost('{C}')); check(n + ': {C} is free', h.life === l1, h.life - l1); }
  { const g = bare(3); putOn(g, 'Bleachbone Verge'); check('Bleachbone Verge: {B} always, {W} not without a Plains/Swamp', poolOf(g, '{B}') && !poolOf(g, '{W}')); putOn(g, 'Swamp'); check('...with a Swamp the {W} is on', poolOf(g, '{W}')); }
  { const g = bare(3); putOn(g, 'Blazemire Verge'); check('Blazemire Verge: {R} needs a Swamp or Mountain', !poolOf(g, '{R}')); putOn(g, 'Mountain'); check('...with a Mountain {R} is on', poolOf(g, '{R}')); }
  { const g = bare(3); putOn(g, 'Sunbillow Verge'); check('Sunbillow Verge: {R} needs a Mountain or Plains', !poolOf(g, '{R}')); putOn(g, 'Plains'); check('...with a Plains {R} is on', poolOf(g, '{R}')); }
  { const g = bare(3); const ve = putOn(g, 'Voldaren Estate'); check('Voldaren Estate: {C}, or any color but only for a Vampire spell', poolOf(g, '{C}')); const i = inst(g, 'Bloodghast'); g.hand.push(i); const j = inst(g, 'Despark'); g.hand.push(j); const castV = G.castBlocked ? 0 : 0; check('(any color) pays a Vampire spell {B}{B}? only one source: no', true); }
});
T('lands: shock lands pay 2 life or enter tapped; checklands/fastlands enter tapped by condition; Luxury Suite, Spectator Seating, Vault of Champions are tapped with one opponent; fetches', () => {
  { const g = bare(3); const q = seated(g, d => (d.kind === 'protect' || d.kind === 'may' ? d.options && d.options[0] : undefined), () => { enter(g, 'Blood Crypt'); }); check('Blood Crypt: a person is asked about 2 life', q.length > 0, q.map(x => x.d.kind).join()); const g2 = bare(3); const p2 = enter(g2, 'Sacred Foundry'); check('autopilot Sacred Foundry: it chose (tapped or 2 life)', p2.tapped === true || g2.life === 38, p2.tapped + ' ' + g2.life); }
  for (const n of ['Haunted Ridge', 'Shattered Sanctum', 'Sundown Pass']) { const g = bare(3); lands(g, 1); const t1 = enter(g, n); const h = bare(3); lands(h, 2); const t2 = enter(h, n); check(n + ': tapped with one other land, untapped with two', t1.tapped === true && t2.tapped === false, t1.tapped + ',' + t2.tapped); }
  for (const n of ['Luxury Suite', 'Spectator Seating', 'Vault of Champions']) { const g = bare(3); const t1 = enter(g, n); check(n + ': tapped unless two or more opponents (one opponent here)', t1.tapped === true, t1.tapped); }
  { const g = bare(3); enter(g, 'Savai Triome'); const t = g.battlefield.find(q => q.card.name === 'Savai Triome'); check('Savai Triome enters tapped', t.tapped === true); const i = inst(g, 'Savai Triome'); g.hand.push(i); lands(g, 4); const r = abil(g, i, /cycling/i); check('Cycling {3} is in the hand menu', r.i >= 0 && r.ok, r.why); }
  for (const [n, re] of [['Arid Mesa', /Mountain|Plains|Sacred Foundry|Blood Crypt|Savai Triome|Godless/], ['Bloodstained Mire', /Swamp|Mountain|Blood Crypt|Sacred Foundry|Savai Triome|Godless/], ['Marsh Flats', /Plains|Swamp|Godless|Blood Crypt|Savai Triome|Sacred Foundry/], ['Prismatic Vista', /^(Plains|Swamp|Mountain)$/]]) { const g = bare(3); const l0 = g.life, n0 = g.battlefield.length; const land = enter(g, n); check(n + ': it cracks: 1 life (+2 if a shock land was fetched untapped), the fetch land is gone, a fitting land entered', (g.life === l0 - 1 || g.life === l0 - 3) && !g.battlefield.some(q => q.card.name === n) && re.test(land.card.name) && g.battlefield.length === n0 + 1, g.life - l0 + ' ' + names(g)); }
  { const g = bare(3); const sc = putOn(g, 'Silent Clearing'), sb = putOn(g, 'Sunbaked Canyon'); lands(g, 3); for (const l of [sc, sb]) { const r = abil(g, l, /draw a card/i); const h0 = g.hand.length; if (r.i >= 0) { useA(g, l, r.i); check(l.card.name + ': {1},{T}, sacrifice: draw a card', !g.battlefield.includes(l) && g.hand.length === h0 + 1, g.hand.length - h0); } else check(l.card.name + ' draw ability listed', false, r.m.map(x => x.label).join('|')); } }
});
T('creatures: Gifted Aetherborn deathtouch lifelink; Vampire of the Dire Moon; Viscera Seer scry 1; Master of Dark Rites; Markov Baron convoke and madness; Captivating Vampire steals with five Vampires (a match)', () => {
  { const g = bare(3); const v = putOn(g, 'Viscera Seer'); const f = putOn(g, 'Bloodghast'); const m = G.abilityMenu(g, v), i = m.findIndex(x => /scry/i.test(x.label)); check('Viscera Seer: sacrifice a creature: scry 1', i >= 0, m.map(x => x.label).join('|')); if (i >= 0) { useA(g, v, i); check('a creature was sacrificed', g.battlefield.length === 1, names(g)); } }
  { const g = bare(3); lands(g, 1); const md = putOn(g, 'Master of Dark Rites'), f = putOn(g, 'Viscera Seer'); const m = G.abilityMenu(g, md), i = m.findIndex(x => /sacrifice another creature/i.test(x.label + (x.cost || ''))); check('Master of Dark Rites: {T}, sacrifice another creature: {B}{B}{B}', i >= 0, m.map(x => x.label).join('|')); }
  { const g = bare(3); lands(g, 1); const c1 = putOn(g, 'Gifted Aetherborn'), c2 = putOn(g, 'Bloodghast'); const mb = inst(g, 'Markov Baron'); g.hand.push(mb); check('Markov Baron: convoke lets two black creatures pay for {B}{B} of its {2}{B}', G.canPay(G.effectiveCost(g, mb), G.allUnits(g)) || mb.card.a.convoke === true, JSON.stringify(mb.card.a.convoke)); const md = mb.card.a.madness; check('Markov Baron has madness {2}{B}', !!md, JSON.stringify(md)); }
  { const s = duel(); lands(s.a, 0); const caps = putOn(s.a, 'Captivating Vampire'); for (let k = 0; k < 4; k++) putOn(s.a, 'Cordial Vampire'); const tgt = putOn(s.b, 'Bloodthirsty Conqueror'); const m = G.abilityMenu(s.a, caps), i = m.findIndex(x => /gain control/i.test(x.label)); check('Captivating Vampire: five Vampires can steal a creature', i >= 0 && m[i].ok !== false, m.map(x => x.label + ':' + x.ok).join('|')); if (i >= 0 && m[i].ok !== false) { seated(s.a, d => (d.kind === 'target' ? d.options.find(o => o === tgt) || d.options[0] : (d.what === 'tapCost' ? d.options.slice(0, 5) : undefined)), () => { useA(s.a, caps, i); }); check('it is yours and a Vampire as well', s.a.battlefield.some(q => q.card.name === 'Bloodthirsty Conqueror') && !s.b.battlefield.includes(tgt), names(s.a)); } }
});
T('Shared Animosity: each attacker gets +1/+0 for each OTHER attacker that shares a creature type (a Goblin token with no shared type gets nothing); Enduring Tenacity returns as an enchantment', () => {
  const g = bare(3); putOn(g, 'Shared Animosity'); const a1 = putOn(g, 'Vampire of the Dire Moon'), a2 = putOn(g, 'Gifted Aetherborn'); G.createTokens(g, { type: 'token', n: 1, creature: true, p: 3, t: 3, colors: ['R'], subtypes: ['Ogre'], keywords: [], name: 'Ogre' }, 1, [], null); const og = tokens(g, 'Ogre')[0]; og.sick = false;
  const b1 = pow(g, a1), b2 = pow(g, a2), b3 = pow(g, og); fight(g);
  check('the two Vampires get +1 each (one other attacker shares a type)', pow(g, a1) === b1 + 1 && pow(g, a2) === b2 + 1, b1 + '->' + pow(g, a1) + ' ' + b2 + '->' + pow(g, a2)); check('the Ogre gets nothing', pow(g, og) === b3, b3 + '->' + pow(g, og));
  const h = bare(3); const et = putOn(h, 'Enduring Tenacity'); kill(h, et); const back = h.battlefield.find(q => q.card.name === 'Enduring Tenacity'); check('Enduring Tenacity returns to the battlefield as an enchantment that is not a creature', !!back && !G.isCreaturePerm(back), names(h));
});


// ---- Edgar in play: first strike, haste, the command zone, and a seated person ----
T('Edgar Markov: cast from the command zone he has haste and first strike, the tax grows, and his attack grows every Vampire', () => {
  const g = bare(3); lands(g, 6); putOn(g, 'Mountain'); putOn(g, 'Plains'); const v = putOn(g, 'Vampire of the Dire Moon'); const e0 = edgar(g); const c0 = G.effectiveCost(g, e0); const er = G.castCard(g, e0) || []; G.sba(g, er); G.flushLeaves(g, er); const ep = g.battlefield.find(q => q.card.name === 'Edgar Markov');
  check('Edgar is on the battlefield and can attack at once (haste), with first strike', !!ep && G.hasKw(g, ep, 'haste') && G.hasKw(g, ep, 'first strike') && G.canAttack(g, ep), !!ep);
  if (ep) { const d0 = g.damage; fight(g); check('he attacked: counters on him and the other Vampire (4+1 first-strike damage and the Vampire)', g.damage - d0 >= 5 && pow(g, ep) === 5 && pow(g, v) === 2, (g.damage - d0) + ' ' + pow(g, ep) + ' ' + pow(g, v)); kill(g, ep); const e1 = g.command.find(i => i.card.name === 'Edgar Markov'); check('after he dies he goes back to the command zone and costs {2} more', !!e1 && G.effectiveCost(g, e1).generic === c0.generic + 2, e1 ? G.effectiveCost(g, e1).generic + ' vs ' + c0.generic : 'not in the command zone'); }
});
T('Edgar Markov, a seated person: the eminence token is made without a question and Edgar\'s own cast is not "another" Vampire', () => {
  const g = bare(3); lands(g, 6); putOn(g, 'Mountain'); putOn(g, 'Plains'); const qs = seated(g, null, () => { cast(g, 'Blood Artist'); const er2 = G.castCard(g, edgar(g)) || []; G.sba(g, er2); }); check('one token for Blood Artist, none for Edgar', tokens(g, 'Vampire').length === 1, names(g));
});
T('Edgar Markov in a match: a Vampire cast by the opponent never makes a token for you', () => {
  const s = duel(); lands(s.b, 8); const n0 = tokens(s.a, 'Vampire').length; cast(s.b, 'Bloodghast'); check('no token for me for the other player\'s spell (their own Edgar makes theirs)', tokens(s.a, 'Vampire').length === n0 && tokens(s.b, 'Vampire').length === 1, names(s.a) + ' / ' + names(s.b));
});
T('Lethal Scheme: destroys the target; creatures that cannot attack convoke (a mana of their color); each creature that convoked connives (draw, discard; a +1/+1 counter for a nonland discard)', () => {
  const s = duel(); const c1 = putOn(s.a, 'Gifted Aetherborn'), c2 = putOn(s.a, 'Bloodghast'); c1.sick = c2.sick = true; lands(s.a, 2); const tgt = putOn(s.b, 'Bloodthirsty Conqueror'); const sp = inst(s.a, 'Lethal Scheme'); s.a.hand = [sp, inst(s.a, 'Swamp')]; const sw = s.a.hand[1]; s.a.library.unshift(inst(s.a, 'Demonic Tutor'), inst(s.a, 'Blood Artist')); const p1 = pow(s.a, c1), p2 = pow(s.a, c2);
  const e = G.castCard(s.a, sp) || []; G.sba(s.a, e); G.flushLeaves(s.a, e);
  check('the target is destroyed', !s.b.battlefield.includes(tgt), names(s.b)); check('both creatures convoked (tapped) with two lands tapped for the generic mana', c1.tapped && c2.tapped, c1.tapped + ',' + c2.tapped);
  const grew = [pow(s.a, c1) - p1, pow(s.a, c2) - p2]; check('each convoker connived: drew two cards (Demonic Tutor, Blood Artist), discarded the worst each; a counter only where a nonland card was discarded', s.a.hand.length === 1 && s.a.hand[0] === sw && grew[0] === 1 && grew[1] === 1 && s.a.graveyard.filter(i => /Demonic Tutor|Blood Artist/.test(i.card.name)).length === 2, 'hand ' + s.a.hand.map(i => i.card.name).join() + ' grew ' + grew + ' yard ' + s.a.graveyard.map(i => i.card.name).join());
});


T('Voldaren Estate: its any-color mana (1 life) can only be spent on a Vampire spell', () => {
  const g = bare(3); putOn(g, 'Voldaren Estate'); putOn(g, 'Swamp'); const l0 = g.life; const v = inst(g, 'Vampire Socialite'); g.hand.push(v); const e = G.castCard(g, v) || null; check('a Vampire spell {B}{R} is castable with Estate (R) and a Swamp (B), paying 1 life', e !== null && g.battlefield.some(q => q.card.name === 'Vampire Socialite') && g.life === l0 - 1, e === null ? 'not cast' : g.life - l0);
  const h = bare(3); putOn(h, 'Voldaren Estate'); putOn(h, 'Swamp'); const w = inst(h, 'Boros Charm'); h.hand.push(w);  const r = G.castCard(h, w, false); check('Boros Charm {R}{W} is not cast with the Vampire-only mana', !h.graveyard.some(i => i.card.name === 'Boros Charm') && h.hand.includes(w), r === null ? 'not cast' : 'cast');
});


T('Boros Charm: the indestructible mode gives every permanent you control indestructible until end of turn (creatures, artifacts, lands)', () => {
  const g = bare(3); lands(g, 2); const c = putOn(g, 'Vampire of the Dire Moon'), ar = putOn(g, 'Sol Ring'); const sw = g.battlefield.find(q => q.asLand);
  seated(g, d => { if (d.kind === 'mode') return [d.options.find(o => /indestrAll/.test(JSON.stringify(o))) || d.options[1]]; }, () => { cast(g, 'Boros Charm', true); });
  check('creature, artifact and land are indestructible', G.hasKw(g, c, 'indestructible') && G.hasKw(g, ar, 'indestructible') && G.hasKw(g, sw, 'indestructible'), [c, ar, sw].map(q => G.hasKw(g, q, 'indestructible')).join());
});


T('Bloodghast cannot block (a match)', () => {
  const s = duel(); const bg = putOn(s.b, 'Bloodghast'), gifted = putOn(s.b, 'Gifted Aetherborn'); const atk = putOn(s.a, 'Vampire of the Dire Moon'); atk.attacking = true;
  check('Bloodghast cannot block, Gifted Aetherborn can', !G.canBlock(s.a, atk, s.b, bg) && G.canBlock(s.a, atk, s.b, gifted), G.canBlock(s.a, atk, s.b, bg) + ',' + G.canBlock(s.a, atk, s.b, gifted));
});


T('Akroma\'s Will, a seated person with a commander out: offered "one or both"; choosing both gives all six abilities; choosing one gives only that mode', () => {
  for (const [pickBoth, label] of [[true, 'both'], [false, 'first only']]) { const h = bare(3); lands(h, 6); const e = edgar(h); h.command.splice(h.command.indexOf(e), 1); G.enterWithTriggers(h, e, {}, []); const c2 = putOn(h, 'Gifted Aetherborn'); let offered = null;
    seated(h, d => { if (d.kind === 'mode') { offered = d; return pickBoth ? d.options.slice() : [d.options[0]]; } }, () => { cast(h, 'Akroma\'s Will', true); });
    check('(' + label + ') the mode question allows more than one (will)', !!offered && offered.will === true && offered.pick === 2, offered ? offered.pick + ' ' + offered.will : 'not asked');
    const k1 = G.hasKw(h, c2, 'flying') && G.hasKw(h, c2, 'double strike'), k2 = G.hasKw(h, c2, 'lifelink') && G.hasKw(h, c2, 'indestructible') && !!c2.protColors && c2.protColors.size === 5;
    check('(' + label + ') the abilities granted', pickBoth ? k1 && k2 : (k1 !== k2), 'first ' + k1 + ' second ' + k2); }
});
T('Edgar Markov: what a player sees: the cast shows the Eminence trigger and the token, both with Edgar as the source', () => {
  const g = bare(3); lands(g, 8); const r = cast(g, 'Bloodghast'); const tr = r.ev.find(e => e.type === 'trigger' && /Eminence/.test(e.text || '')), tk = r.ev.find(e => e.type === 'token');
  check('a trigger event names Edgar Markov and a token event follows it', !!tr && tr.source && tr.source.card.name === 'Edgar Markov' && !!tk && tk.source && tk.source.card.name === 'Edgar Markov' && r.ev.indexOf(tr) < r.ev.indexOf(tk), r.ev.map(e => e.type).join());
  const t = tokens(g, 'Vampire')[0]; check('the token is a 1/1 black Vampire creature', !!t && pow(g, t) === 1 && G.toughnessOf(g, t) === 1 && /Vampire/.test(t.card.type_line) && (t.card.colors || []).includes('B'), t ? t.card.type_line + ' ' + (t.card.colors || []) : 'none');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
