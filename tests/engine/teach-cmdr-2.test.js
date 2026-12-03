// Teach commanders slice 2 (lines 51-100 of docs/teach/commanders-2026-11-30.txt): every rules line of the cards below reads 'ok' or 'neutral'
// and does what the card says. Each check was written to FAIL on the engine before the line was built.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SETS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const real = {};
for (const f of fs.readdirSync(SETS)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SETS, f), 'utf8')).cards) if (!c.ref && c.oracle_text !== undefined && !real[c.name]) real[c.name] = c; }
const get = n => { if (!real[n]) throw new Error('not in the database: ' + n); return Object.assign({ qty: 1 }, real[n]); };
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const BEAR = card('Grizzly Bears', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] });
const BIG = card('Big Dragon', 'Creature — Dragon', 'Flying', { mana_cost: '{4}{R}{R}', cmc: 6, power: '6', toughness: '6', colors: ['R'], keywords: ['Flying'] });
const BOLT = card('Test Bolt', 'Instant', 'Test Bolt deals 3 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['G'] });
const MOUNTAIN = card('Mountain', 'Basic Land — Mountain', '{T}: Add {R}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['R'] });
const DESERT = card('Test Desert', 'Land — Desert', '{T}: Add {C}.', { mana_cost: '', cmc: 0, produced_mana: ['C'] });
const GEAR = card('Test Gizmo', 'Artifact', '{T}: Add {C}{C}{C}.', { mana_cost: '{2}', cmc: 2, produced_mana: ['C'] });
const ISLAND = card('Island', 'Basic Land — Island', '{T}: Add {U}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['U'] });
const PLAINS = card('Plains', 'Basic Land — Plains', '{T}: Add {W}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['W'] });
const WIZ = card('Test Wizard', 'Creature — Human Wizard', '', { mana_cost: '{U}', cmc: 1, power: '1', toughness: '1', colors: ['U'] });
const LEG = n => card(n, 'Legendary Creature — Elf', '', { mana_cost: '{1}', cmc: 1, power: '1', toughness: '1' });
const SORC = card('Test Lash', 'Sorcery', 'Test Lash deals 2 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const ASSN = card('Test Assassin', 'Creature — Human Assassin', '', { mana_cost: '{4}{B}{B}', cmc: 6, power: '3', toughness: '3', colors: ['B'] });
const VAMP = card('Test Vampire', 'Creature — Vampire', '', { mana_cost: '{B}', cmc: 1, power: '1', toughness: '1', colors: ['B'] });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { mana_cost: '', cmc: 0, qty: 30, produced_mana: ['B'] });
const NAMES = ['Ezio Auditore da Firenze', 'Gale, Waterdeep Prodigy', 'Grenzo, Dungeon Warden', 'Grolnok, the Omnivore', 'Evelyn, the Covetous', 'Haldan, Avid Arcanist', 'Extus, Oriq Overlord // Awaken the Blood Avatar', 'Kalamax, the Stormsire', 'Ketramose, the New Dawn', "Hashaton, Scarab's Fist", 'Inalla, Archmage Ritualist', 'Kethis, the Hidden Hand', 'Flubs, the Fool', 'Katara, Waterbending Master', 'Halana, Kessig Ranger', 'Jan Jansen, Chaos Crafter', 'Jaws, Relentless Predator', 'Jeska, Thrice Reborn', 'Gorma, the Gullet', 'Hazezon, Shaper of Sand', 'Kess, Dissident Mage'];
const cards = NAMES.map(get).concat([BEAR, BIG, BOLT, FOREST, MOUNTAIN, DESERT, GEAR, ISLAND, PLAINS, WIZ, SORC, ASSN, VAMP, SWAMP, LEG('Elf One'), LEG('Elf Two'), LEG('Elf Three')]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = []; return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const lib = (g, n, k) => { for (let i = 0; i < (k || 1); i++) g.library.push(inst(g, n)); };

T('coverage', () => {
  for (const n of NAMES) {
    const a = by(n).a; check(`${n}: every line 'ok' or 'neutral'`, a.coverage.length > 0 && a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), a.coverage.map(r => r.status + ' ' + r.text.slice(0, 40)).join(' | '));
  }
});

T('Flubs: casting a spell with cards still in hand makes you discard a card', () => {
  const g = bare(3); putOn(g, 'Flubs, the Fool'); putOn(g, 'Mountain'); lib(g, 'Forest', 3);
  g.hand = [inst(g, 'Test Bolt'), inst(g, 'Big Dragon')];
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('one card of the hand is discarded (not drawn)', g.hand.length === 0 && g.library.length === 3, g.hand.length + ' in hand, library ' + g.library.length);
  check('the Dragon went to the graveyard', g.graveyard.some(i => i.card.name === 'Big Dragon'));
});
T('Flubs: casting your last card draws one', () => {
  const g = bare(3); putOn(g, 'Flubs, the Fool'); putOn(g, 'Mountain'); lib(g, 'Forest', 3);
  g.hand = [inst(g, 'Test Bolt')];
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('with no cards left in hand you draw a card', g.hand.length === 1 && g.library.length === 2, g.hand.length + ' in hand, library ' + g.library.length);
});
T('Flubs: playing a land with an empty hand draws, with cards discards', () => {
  const g = bare(3); putOn(g, 'Flubs, the Fool'); lib(g, 'Mountain', 3);
  g.hand = [inst(g, 'Forest')]; G.playLandCard(g, g.hand[0], false);
  check('the land was the last card: draw one', g.hand.length === 1, g.hand.length);
  const h = bare(3); putOn(h, 'Flubs, the Fool'); lib(h, 'Mountain', 3);
  h.hand = [inst(h, 'Forest'), inst(h, 'Big Dragon')]; G.playLandCard(h, h.hand[0], false);
  check('with a card left: discard it', h.hand.length === 0 && h.graveyard.some(i => i.card.name === 'Big Dragon'), h.hand.length);
});

T('Katara: attacking draws a card per experience counter, then discards one', () => {
  const g = bare(3); const k = putOn(g, 'Katara, Waterbending Master'); lib(g, 'Forest', 6); g.experience = 3;
  g.hand = [inst(g, 'Big Dragon')]; g.combatDone = false;
  G.combat(g); G.flushLeaves(g, []);
  check('three cards drawn, one discarded', g.hand.length === 3 && g.library.length === 3, g.hand.length + ' hand, ' + g.library.length + ' library');
});
T('Katara: with no experience counters nothing happens', () => {
  const g = bare(3); putOn(g, 'Katara, Waterbending Master'); lib(g, 'Forest', 6); g.experience = 0; g.hand = [inst(g, 'Big Dragon')];
  G.combat(g); G.flushLeaves(g, []);
  check('no draw, no discard', g.hand.length === 1 && g.library.length === 6, g.hand.length);
});
T('Katara: a person may decline', () => {
  const g = bare(3); putOn(g, 'Katara, Waterbending Master'); lib(g, 'Forest', 6); g.experience = 2; g.hand = [inst(g, 'Big Dragon')];
  const qs = seated(g, d => d.kind === 'protect' ? null : undefined, () => { G.combat(g); G.flushLeaves(g, []); });
  check('asked, declined: nothing drawn', g.hand.length === 1 && g.library.length === 6 && qs.some(x => x.d.kind === 'protect'), qs.map(x => x.d.kind).join(','));
});

const oppBoard = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); g.activeTurn = true; b.activeTurn = false; return [g, b]; };
const treasures = (g, n) => G.createTokens(g, { type: 'token', n, creature: false, artifact: true, name: 'Treasure' }, n, [], null);
const lands = (g, n, name) => { for (let k = 0; k < n; k++) putOn(g, name || 'Forest'); };

T('Halana: another creature entering, pay {2}: it deals damage equal to its power to target creature', () => {
  const [g, b] = oppBoard(); putOn(g, 'Halana, Kessig Ranger'); lands(g, 2); const victim = putOn(b, 'Grizzly Bears');
  const d = G.enterWithTriggers(g, inst(g, 'Big Dragon'), {}, []); G.flushLeaves(g, []); G.flushLeaves(b, []);
  check('the 6-power Dragon killed the Bears', !b.battlefield.includes(victim) && b.graveyard.some(i => i.card.name === 'Grizzly Bears'), b.battlefield.map(q => q.card.name).join(','));
  check('the {2} was paid', g.battlefield.filter(q => q.card.name === 'Forest' && q.tapped).length === 2, g.battlefield.filter(q => q.tapped).length);
});
T('Halana: no mana, no damage', () => {
  const [g, b] = oppBoard(); putOn(g, 'Halana, Kessig Ranger'); const victim = putOn(b, 'Grizzly Bears');
  G.enterWithTriggers(g, inst(g, 'Big Dragon'), {}, []); G.flushLeaves(g, []); G.flushLeaves(b, []);
  check('the Bears are untouched', b.battlefield.includes(victim) && !victim.dmg);
});
T('Halana: a person is asked to pay', () => {
  const [g, b] = oppBoard(); putOn(g, 'Halana, Kessig Ranger'); lands(g, 2); const victim = putOn(b, 'Grizzly Bears');
  const qs = seated(g, d => d.kind === 'protect' ? null : undefined, () => { G.enterWithTriggers(g, inst(g, 'Big Dragon'), {}, []); G.flushLeaves(g, []); });
  check('asked, declined: the Bears live and no mana was spent', b.battlefield.includes(victim) && !g.battlefield.some(q => q.tapped) && qs.some(x => x.d.kind === 'protect'), qs.map(x => x.d.kind).join(','));
});

T('Jan Jansen: a spare Treasure becomes two Constructs; the autopilot taps Jan for it', () => {
  const g = bare(3); const jan = putOn(g, 'Jan Jansen, Chaos Crafter'); treasures(g, 3);
  const t0 = g.battlefield.filter(q => /Treasure/.test(q.card.name)).length;
  G.useAbilities(g);
  const cons = g.battlefield.filter(q => /Construct/.test(q.card.name));
  check('two Construct artifact creature tokens', cons.length === 2 && cons.every(q => G.isCreaturePerm(q) && q.card.a.isArtifact && G.powerOf(g, q) === 1), cons.length + ' Constructs, Treasures ' + t0 + ' -> ' + g.battlefield.filter(q => /Treasure/.test(q.card.name)).length);
  check('Jan is tapped, one Treasure was sacrificed', jan.tapped && g.battlefield.filter(q => /Treasure/.test(q.card.name)).length === t0 - 1);
});
T('Jan Jansen: a Construct is sacrificed for two Treasures when a spell is just out of reach', () => {
  const g = bare(3); const jan = putOn(g, 'Jan Jansen, Chaos Crafter'); lands(g, 4);
  G.applyEffects(g, [{ type: 'token', n: 1, tapped: false, creature: true, name: 'Construct', p: 1, t: 1, colors: [], keywords: [], artifact: true, subtypes: ['Construct'] }], null, [], null);
  g.hand = [inst(g, 'Big Dragon')]; // mana value 6 with four mana: two Treasures would make six
  G.useAbilities(g);
  const tr = g.battlefield.filter(q => /Treasure/.test(q.card.name)).length;
  check('two Treasures, the Construct is gone', tr === 2 && !g.battlefield.some(q => /Construct/.test(q.card.name)), tr);
});

T('Jaws: a noncreature artifact sacrificed deals 1 damage to each opponent', () => {
  const [g, b] = oppBoard(); putOn(g, 'Jaws, Relentless Predator'); treasures(g, 1);
  const j = g.battlefield.find(q => q.card.name === 'Jaws, Relentless Predator'), l0 = b.life;
  G.applyEffects(g, [{ type: 'sacAnother' }], j, [], null); G.flushLeaves(g, []);
  check('the Treasure is gone', !g.battlefield.some(q => /Treasure/.test(q.card.name)));
  check('the opponent lost 1 life', b.life === l0 - 1, l0 + ' -> ' + b.life);
});
T('Jaws: a creature sacrificed does nothing; a destroyed noncreature artifact pings', () => {
  const [g, b] = oppBoard(); const j = putOn(g, 'Jaws, Relentless Predator'); putOn(g, 'Grizzly Bears'); const l0 = b.life;
  G.applyEffects(g, [{ type: 'sacAnother' }], j, [], null); G.flushLeaves(g, []);
  check('a creature sacrifice is not 1 damage', b.life === l0, l0 + ' -> ' + b.life);
  const gz = putOn(b, 'Test Gizmo');
  G.applyEffects(g, [{ type: 'removal', how: 'destroy', what: 'artifact' }], null, [], null); G.flushLeaves(b, []);
  check('their Gizmo is destroyed', !b.battlefield.includes(gz));
  check('Jaws pinged for it', b.life === l0 - 1, l0 + ' -> ' + b.life);
});

T('Jeska: enters with a loyalty counter for each time you have cast a commander from the command zone', () => {
  const g = bare(3); g.cmdrCasts = { 11: 2, 12: 1 };
  const j = G.enterWithTriggers(g, inst(g, 'Jeska, Thrice Reborn'), {}, []);
  check('three loyalty counters', j.loyalty === 3, j.loyalty);
  const h = bare(3); const k = G.enterWithTriggers(h, inst(h, 'Jeska, Thrice Reborn'), {}, []);
  check('no commander casts: no counters', k.loyalty === 0, k.loyalty);
});

T('Gorma: nontoken creatures enter with a +1/+1 counter for each creature that died under your control this turn', () => {
  const g = bare(3); const gm = putOn(g, 'Gorma, the Gullet'); const a1 = putOn(g, 'Grizzly Bears'), a2 = putOn(g, 'Grizzly Bears');
  G.leavePerm(g, a1, [], 'graveyard'); G.leavePerm(g, a2, [], 'graveyard'); G.flushLeaves(g, []);
  const d = G.enterWithTriggers(g, inst(g, 'Big Dragon'), {}, []);
  check('the Dragon has two +1/+1 counters', (d.counters || 0) === 2 && G.powerOf(g, d) === 8, d.counters);
  const [h, b] = oppBoard(); putOn(h, 'Gorma, the Gullet'); const v = putOn(b, 'Grizzly Bears'); G.leavePerm(b, v, [], 'graveyard'); G.flushLeaves(b, []);
  const e = G.enterWithTriggers(h, inst(h, 'Big Dragon'), {}, []);
  check('their creature dying does not count', !(e.counters > 0), e.counters);
});
T('Gorma: it applies to itself, and not to tokens', () => {
  const g = bare(3); const a1 = putOn(g, 'Grizzly Bears'); G.leavePerm(g, a1, [], 'graveyard'); G.flushLeaves(g, []);
  const gm = G.enterWithTriggers(g, inst(g, 'Gorma, the Gullet'), {}, []);
  check('Gorma itself enters with a counter', (gm.counters || 0) === 1, gm.counters);
  G.applyEffects(g, [{ type: 'token', n: 1, tapped: false, creature: true, name: 'Spirit', p: 1, t: 1, colors: [], keywords: [], artifact: false, subtypes: [] }], null, [], null);
  const tk = g.battlefield.find(q => q.token && /Spirit/.test(q.card.name));
  check('a token gets none', tk && !(tk.counters > 0), tk && tk.counters);
});

T('Hazezon: a Desert land card in the graveyard can be played, other lands cannot', () => {
  const g = bare(3); putOn(g, 'Hazezon, Shaper of Sand'); g.graveyard = [inst(g, 'Forest'), inst(g, 'Test Desert')]; g.hand = [];
  G.landStep(g);
  check('the Desert was played (it left the graveyard)', !g.graveyard.some(i => i.card.name === 'Test Desert') && (g.battlefield.some(q => q.card.name === 'Test Desert') || g.hand.some(i => i.card.name === 'Test Desert')));
  check('the Forest stays', g.graveyard.some(i => i.card.name === 'Forest'));
});

T('Kess: the instant cast from the graveyard is exiled, not put back in the graveyard', () => {
  const [g, b] = oppBoard(); putOn(g, 'Kess, Dissident Mage'); lands(g, 1, 'Mountain'); g.hand = []; g.graveyard = [inst(g, 'Test Bolt')];
  g.life = 40; G.castPhase(g);
  check('the Bolt was cast from the graveyard (3 damage)', b.life === 37, b.life);
  check('and it is in exile, not the graveyard', g.exile.some(i => i.card.name === 'Test Bolt') && !g.graveyard.some(i => i.card.name === 'Test Bolt'), 'exile ' + g.exile.length + ' yard ' + g.graveyard.length);
});

T('Extus: casting an instant returns a nonlegendary creature card (not a legendary one) from the graveyard', () => {
  const [g, b] = oppBoard(); putOn(g, 'Extus, Oriq Overlord // Awaken the Blood Avatar'); lands(g, 1, 'Mountain'); g.hand = [inst(g, 'Test Bolt')];
  g.graveyard = [inst(g, 'Elf One'), inst(g, 'Grizzly Bears')];
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('the Grizzly Bears came back to hand', g.hand.some(i => i.card.name === 'Grizzly Bears') && !g.graveyard.some(i => i.card.name === 'Grizzly Bears'), g.hand.map(i => i.card.name).join(','));
  check('the legendary Elf stays', g.graveyard.some(i => i.card.name === 'Elf One'));
});
T('Extus: only legendary creatures in the graveyard: nothing returns', () => {
  const [g, b] = oppBoard(); putOn(g, 'Extus, Oriq Overlord // Awaken the Blood Avatar'); lands(g, 1, 'Mountain'); g.hand = [inst(g, 'Test Bolt')]; g.graveyard = [inst(g, 'Elf One')];
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('nothing in hand', !g.hand.some(i => i.card.name === 'Elf One'), g.hand.length);
});

T('Kalamax: the first instant each turn is copied while it is tapped; each copy of an instant gives a +1/+1 counter', () => {
  const [g, b] = oppBoard(); const k = putOn(g, 'Kalamax, the Stormsire'); k.tapped = true; lands(g, 2, 'Mountain'); g.hand = [inst(g, 'Test Bolt'), inst(g, 'Test Bolt')];
  const l0 = b.life; G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('the Bolt and its copy: 6 damage', b.life === l0 - 6, l0 + ' -> ' + b.life);
  check('Kalamax got a +1/+1 counter for the copy', (k.counters || 0) === 1, k.counters);
  const l1 = b.life; G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('the second instant this turn is not copied', b.life === l1 - 3, l1 + ' -> ' + b.life);
});
T('Kalamax: untapped, no copy', () => {
  const [g, b] = oppBoard(); const k = putOn(g, 'Kalamax, the Stormsire'); lands(g, 1, 'Mountain'); g.hand = [inst(g, 'Test Bolt')]; const l0 = b.life;
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('only the 3 damage, no counter', b.life === l0 - 3 && !(k.counters > 0), b.life + ' ' + k.counters);
});

T('Ketramose: cannot attack or block with fewer than seven cards in exile', () => {
  const g = bare(3); const k = putOn(g, 'Ketramose, the New Dawn'); g.exile = []; for (let i = 0; i < 6; i++) g.exile.push(inst(g, 'Forest'));
  check('6 in exile: cannot attack', !G.canAttack(g, k));
  g.exile.push(inst(g, 'Forest'));
  check('7 in exile: can attack', G.canAttack(g, k));
});
T('Ketramose: a card exiled from a graveyard on your turn draws a card and loses 1 life', () => {
  const [g, b] = oppBoard(); putOn(g, 'Ketramose, the New Dawn'); lib(g, 'Forest', 3); b.graveyard = [inst(b, 'Grizzly Bears')]; const l0 = g.life; G.useAbilities(g);
  G.applyEffects(g, [{ type: 'yardExileOne' }], null, [], null); G.useAbilities(g);
  check('the Bears are exiled', b.exile.some(i => i.card.name === 'Grizzly Bears') || g.exile.some(i => i.card.name === 'Grizzly Bears'));
  check('you drew a card and lost 1 life', g.hand.length === 1 && g.life === l0 - 1 + (g.life - (l0 - 1) > 0 ? 0 : 0) && g.library.length === 2, g.hand.length + ' ' + (l0 - g.life));
});
T('Ketramose: a permanent exiled from the battlefield counts too, a card going elsewhere does not', () => {
  const [g, b] = oppBoard(); putOn(g, 'Ketramose, the New Dawn'); lib(g, 'Forest', 3); const v = putOn(b, 'Grizzly Bears');
  G.leavePerm(b, v, [], 'graveyard'); G.flushLeaves(b, []); G.useAbilities(g);
  check('a creature dying draws nothing', g.hand.length === 0);
  const w = putOn(b, 'Grizzly Bears'); G.leavePerm(b, w, [], 'exile'); G.flushLeaves(b, []); G.useAbilities(g);
  check('a creature exiled from the battlefield draws one', g.hand.length === 1, g.hand.length);
});

T('Hashaton: discard a creature card, pay {2}{U}: a tapped 4/4 black Zombie copy', () => {
  const g = bare(3); putOn(g, "Hashaton, Scarab's Fist"); lands(g, 2); lands(g, 1, 'Island'); g.hand = [inst(g, 'Big Dragon')];
  G.applyEffects(g, [{ type: 'discardFor', n: 1, then: [] }], null, [], null); G.flushLeaves(g, []); G.useAbilities(g);
  const t = g.battlefield.find(q => q.token && /Big Dragon/.test(q.card.name));
  check('a token copy of Big Dragon', !!t);
  check('it is a tapped 4/4 black Zombie', t && t.tapped && G.powerOf(g, t) === 4 && G.toughnessOf(g, t) === 4 && G.colorsOf(g, t.card).join() === 'B' && /\bZombie\b/.test(t.card.type_line) && !/\bDragon\b/.test(t.card.type_line), t && (t.tapped + ' ' + G.powerOf(g, t) + '/' + G.toughnessOf(g, t) + ' ' + t.card.type_line + ' ' + G.colorsOf(g, t.card)));
  check('{2}{U} was paid', g.battlefield.filter(q => q.asLand && q.tapped).length === 3);
});
T('Hashaton: a noncreature discard does nothing', () => {
  const g = bare(3); putOn(g, "Hashaton, Scarab's Fist"); lands(g, 2); lands(g, 1, 'Island'); g.hand = [inst(g, 'Test Bolt')];
  G.applyEffects(g, [{ type: 'discardFor', n: 1, then: [] }], null, [], null); G.flushLeaves(g, []); G.useAbilities(g);
  check('no token, no mana spent', !g.battlefield.some(q => q.token) && !g.battlefield.some(q => q.asLand && q.tapped));
});

T('Inalla: a nontoken Wizard entering makes a hasty token copy for {1} while Inalla is in the command zone', () => {
  const g = bare(3); g.command = [inst(g, 'Inalla, Archmage Ritualist')]; lands(g, 1);
  const w = G.enterWithTriggers(g, inst(g, 'Test Wizard'), {}, []); G.flushLeaves(g, []); G.useAbilities(g);
  const tk = g.battlefield.filter(q => q.token && /Test Wizard/.test(q.card.name));
  check('one token copy of the Wizard', tk.length === 1, tk.length);
  check('with haste and exiled at the next end step', tk[0] && !tk[0].sick && tk[0].exileEnd === true, tk[0] && (tk[0].sick + ' ' + tk[0].exileEnd));
});
T('Inalla: no token for a non-Wizard, and none when Inalla is elsewhere', () => {
  const g = bare(3); g.command = [inst(g, 'Inalla, Archmage Ritualist')]; lands(g, 1);
  G.enterWithTriggers(g, inst(g, 'Grizzly Bears'), {}, []); G.flushLeaves(g, []); G.useAbilities(g);
  check('no token for a Bear', !g.battlefield.some(q => q.token));
  const h = bare(3); lands(h, 1); G.enterWithTriggers(h, inst(h, 'Test Wizard'), {}, []); G.flushLeaves(h, []); G.useAbilities(h);
  check('no Inalla, no token', !h.battlefield.some(q => q.token));
});
T('Inalla: tap five untapped Wizards: the opponent loses 7 life', () => {
  const [g, b] = oppBoard(); putOn(g, 'Inalla, Archmage Ritualist'); for (let k = 0; k < 4; k++) putOn(g, 'Test Wizard'); g.combatDone = true; const l0 = b.life;
  G.useAbilities(g); G.flushLeaves(g, []);
  check('the opponent lost 7', b.life === l0 - 7, l0 + ' -> ' + b.life);
  check('five Wizards are tapped', g.battlefield.filter(q => /Wizard/.test(q.card.type_line) && q.tapped).length === 5);
});
T('Inalla: four Wizards cannot', () => {
  const [g, b] = oppBoard(); for (let k = 0; k < 4; k++) putOn(g, 'Test Wizard'); g.combatDone = true; putOn(g, 'Inalla, Archmage Ritualist').tapped = true; const l0 = b.life;
  G.useAbilities(g); check('no life loss', b.life === l0, b.life);
});

T('Kethis: exile two legendary cards from the graveyard: the third may be cast from there this turn', () => {
  const g = bare(3); putOn(g, 'Kethis, the Hidden Hand'); lands(g, 2); g.graveyard = [inst(g, 'Elf One'), inst(g, 'Elf Two'), inst(g, 'Elf Three')]; g.hand = [];
  G.useAbilities(g); G.flushLeaves(g, []);
  check('two legendary cards were exiled', g.exile.length === 2 && g.graveyard.length === 1, g.exile.length + ' exiled, ' + g.graveyard.length + ' in the graveyard');
  G.castPhase(g);
  check('the last one was cast from the graveyard', g.battlefield.some(q => /^Elf/.test(q.card.name)) && g.graveyard.length === 0, g.battlefield.map(q => q.card.name).join(','));
});
T('Kethis: two legendary cards alone: nothing to play, nothing exiled', () => {
  const g = bare(3); putOn(g, 'Kethis, the Hidden Hand'); lands(g, 2); g.graveyard = [inst(g, 'Elf One'), inst(g, 'Elf Two')];
  G.useAbilities(g); check('nothing exiled', g.exile.length === 0 && g.graveyard.length === 2);
});

T('Ezio: Assassin spells have freerunning {B}{B} after an Assassin or your commander dealt combat damage this turn', () => {
  const g = bare(3); g.hand = [inst(g, 'Test Assassin')]; const c0 = G.effectiveCost(g, g.hand[0]);
  putOn(g, 'Ezio Auditore da Firenze'); g.freerunTurn = g.turn; const c1 = G.effectiveCost(g, g.hand[0]);
  check('full price without Ezio: six mana', c0.generic + c0.pips.length === 6, JSON.stringify(c0));
  check('freerunning {B}{B} with Ezio', c1.generic === 0 && c1.pips.length === 2, JSON.stringify(c1));
  g.freerunTurn = null; const c2 = G.effectiveCost(g, g.hand[0]);
  check('no combat damage this turn: full price', c2.generic + c2.pips.length === 6, JSON.stringify(c2));
});
T('Ezio: combat damage to a player with 10 or less life, pay {W}{U}{B}{R}{G}: that player loses the game', () => {
  const [g, b] = oppBoard(); putOn(g, 'Ezio Auditore da Firenze'); for (const n of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) putOn(g, n); b.life = 5; g.combatDone = false;
  G.combat(g); G.flushLeaves(g, []);
  check('the opponent lost the game', G.matchOver(g) || b.dead || b.life <= 0, 'life ' + b.life + ' over ' + G.matchOver(g));
  const [h, c] = oppBoard(); putOn(h, 'Ezio Auditore da Firenze'); for (const n of ['Plains', 'Island', 'Swamp', 'Mountain']) putOn(h, n); c.life = 30; h.combatDone = false;
  G.combat(h); G.flushLeaves(h, []);
  check('three damage only (no mana / too much life): not lost', !G.matchOver(h) && !c.dead && c.life > 0, 'life ' + c.life);
});

T('Gale: casting an instant from your hand casts a sorcery from your graveyard; it is exiled afterwards', () => {
  const [g, b] = oppBoard(); putOn(g, 'Gale, Waterdeep Prodigy'); lands(g, 2, 'Mountain'); g.hand = [inst(g, 'Test Bolt')]; g.graveyard = [inst(g, 'Test Lash')]; const l0 = b.life;
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('Bolt 3 + Lash 2 damage', b.life === l0 - 5, l0 + ' -> ' + b.life);
  check('the Lash is exiled, not in the graveyard', g.exile.some(i => i.card.name === 'Test Lash') && !g.graveyard.some(i => i.card.name === 'Test Lash'), 'exile ' + g.exile.length);
});
T('Gale: an instant in the graveyard is not cast by an instant (other type only)', () => {
  const [g, b] = oppBoard(); putOn(g, 'Gale, Waterdeep Prodigy'); lands(g, 2, 'Mountain'); g.hand = [inst(g, 'Test Bolt')]; g.graveyard = [inst(g, 'Test Bolt')]; const l0 = b.life;
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('only the one Bolt', b.life === l0 - 3, l0 + ' -> ' + b.life);
});

T('Grenzo: {2}: the bottom card goes to the graveyard; a creature with power <= Grenzo\'s comes onto the battlefield', () => {
  const g = bare(3); const gr = putOn(g, 'Grenzo, Dungeon Warden'); lands(g, 2); lib(g, 'Forest', 2); g.library.push(inst(g, 'Grizzly Bears')); g.combatDone = true;
  G.useAbilities(g); G.flushLeaves(g, []);
  check('the Bears (power 2) entered', g.battlefield.some(q => q.card.name === 'Grizzly Bears'), g.battlefield.map(q => q.card.name).join(','));
  check('it was the bottom card', g.library.length === 2 && g.library.every(i => i.card.name === 'Forest'));
  const h = bare(3); putOn(h, 'Grenzo, Dungeon Warden'); lands(h, 2); lib(h, 'Forest', 2); h.library.push(inst(h, 'Big Dragon')); h.combatDone = true;
  G.useAbilities(h); G.flushLeaves(h, []);
  check('a 6-power Dragon stays in the graveyard', !h.battlefield.some(q => q.card.name === 'Big Dragon') && h.graveyard.some(i => i.card.name === 'Big Dragon'));
});

T('Grolnok: a permanent card milled is exiled with a croak counter and may be played from exile', () => {
  const g = bare(3); putOn(g, 'Grolnok, the Omnivore'); lands(g, 2); lib(g, 'Forest', 1); g.library.unshift(inst(g, 'Test Bolt')); g.library.unshift(inst(g, 'Grizzly Bears'));
  G.applyEffects(g, [{ type: 'mill', n: 2 }], null, [], null);
  const bears = g.exile.find(i => i.card.name === 'Grizzly Bears');
  check('the Bears are exiled with a croak counter', bears && bears.exCtr === 'croak' && !g.graveyard.some(i => i.card.name === 'Grizzly Bears'));
  check('an instant stays in the graveyard', g.graveyard.some(i => i.card.name === 'Test Bolt') && !g.exile.some(i => i.card.name === 'Test Bolt'));
  G.castPhase(g);
  check('the Bears were cast from exile', g.battlefield.some(q => q.card.name === 'Grizzly Bears'), g.battlefield.map(q => q.card.name).join(','));
});
T('Grolnok: without Grolnok a milled card goes to the graveyard', () => {
  const g = bare(3); lib(g, 'Grizzly Bears', 1); G.applyEffects(g, [{ type: 'mill', n: 1 }], null, [], null);
  check('graveyard', g.graveyard.length === 1 && g.exile.length === 0);
});

T('Evelyn: she or another Vampire entering exiles the top card of each player\'s library with a collection counter', () => {
  const [g, b] = oppBoard(); lib(g, 'Forest', 2); lib(b, 'Grizzly Bears', 2);
  G.enterWithTriggers(g, inst(g, 'Evelyn, the Covetous'), {}, []); G.flushLeaves(g, []); G.useAbilities(g);
  const ex = g.exile.concat(b.exile).filter(i => i.exCtr === 'collection');
  check('two cards exiled with collection counters (one from each library)', ex.length === 2 && g.library.length === 1 && b.library.length === 1, ex.length + ' ' + g.library.length + ' ' + b.library.length);
  G.enterWithTriggers(g, inst(g, 'Test Vampire'), {}, []); G.flushLeaves(g, []); G.useAbilities(g);
  check('another Vampire does it too', g.exile.concat(b.exile).filter(i => i.exCtr === 'collection').length === 4);
  const g2 = bare(3), b2 = bare(4); G.linkMatch(g2, b2); lib(g2, 'Forest', 2); lib(b2, 'Grizzly Bears', 2); G.enterWithTriggers(g2, inst(g2, 'Evelyn, the Covetous'), {}, []); G.enterWithTriggers(g2, inst(g2, 'Grizzly Bears'), {}, []); G.flushLeaves(g2, []);
  check('a non-Vampire does not', g2.exile.length + b2.exile.length === 2);
});
T('Evelyn: once each turn one exiled card may be played, with mana of any color', () => {
  const [g, b] = oppBoard(); putOn(g, 'Evelyn, the Covetous'); lands(g, 3); lib(g, 'Forest', 2); lib(b, 'Test Bolt', 2);
  G.applyEffects(g, [{ type: 'tc2Evelyn' }], null, [], null); G.applyEffects(g, [{ type: 'tc2Evelyn' }], null, [], null);
  G.castPhase(g);
  const granted = g.hand.filter(i => i.temp != null && i.anyMana), cast = g.graveyard.concat(g.exile).filter(i => i.card.name === 'Test Bolt' || i.card.name === 'Forest');
  check('one Bolt was played from exile, the other stays (once each turn)', g.exile.filter(i => i.card.name === 'Test Bolt').length === 1 && g.exile.length === 3, g.exile.map(i => i.card.name).join(','));
  check('Evelyn\'s permission was used once (g.permitUsed, R7-04: a.permits)', Object.keys(g.permitUsed || {}).length === 1);
});

T('Haldan: a noncreature card exiled with a fetch counter may be played with mana of any color; a creature may not', () => {
  const g = bare(3); putOn(g, 'Haldan, Avid Arcanist'); lands(g, 1, 'Forest'); const bolt = inst(g, 'Test Bolt'), bear = inst(g, 'Grizzly Bears');
  for (const i of [bolt, bear]) { i.exCtr = 'fetch'; i.exBy = g; g.exile.push(i); }
  G.castPhase(g);
  check('the Bolt is playable (cast with a Forest: any color)', !g.exile.includes(bolt), g.exile.map(i => i.card.name).join(','));
  check('the creature stays in exile', g.exile.includes(bear));
});

T('review fixes: Kalamax does not copy a sorcery cast after the first instant', () => {
  const [g, b] = oppBoard(); const k = putOn(g, 'Kalamax, the Stormsire'); k.tapped = true; lands(g, 2, 'Mountain'); g.hand = [inst(g, 'Test Bolt'), inst(g, 'Test Lash')];
  G.castCard(g, g.hand[0], true); G.flushLeaves(g, []); const l1 = b.life; G.castCard(g, g.hand[0], true); G.flushLeaves(g, []);
  check('the Lash is not copied (2 damage)', b.life === l1 - 2, l1 + ' -> ' + b.life);
});
T('review fixes: Kethis exiles the two cards as the cost, before the effect resolves', () => {
  const g = bare(3); putOn(g, 'Kethis, the Hidden Hand'); lands(g, 2); g.graveyard = [inst(g, 'Elf One'), inst(g, 'Elf Two'), inst(g, 'Elf Three')];
  G.useAbilities(g);
  check('two exiled at once', g.exile.length === 2);
});
T('review fixes: Jaws pings for an artifact destroyed by a sweep', () => {
  const [g, b] = oppBoard(); putOn(g, 'Jaws, Relentless Predator'); putOn(b, 'Test Gizmo'); const l0 = b.life;
  G.applyEffects(g, [{ type: 'sweep', what: 'artifact' }], null, [], null);
  check('the Gizmo is gone and Jaws dealt 1', !b.battlefield.some(q => q.card.name === 'Test Gizmo') && b.life === l0 - 1, l0 + ' -> ' + b.life);
});

T('Grolnok: when Grolnok leaves, a card granted from exile can no longer be cast or played', () => {
  const h = bare(3); const gr2 = putOn(h, 'Grolnok, the Omnivore'); lands(h, 2); const b2 = inst(h, 'Grizzly Bears'); b2.exCtr = 'croak'; h.exile.push(b2);
  G.landStep(h); const granted = !G.castBlocked(h, b2) && !!G.permitMatch(h, b2, 'spell', 'exile');          // R7-04: the permission is a.permits (permitMatch), not a grant to the hand
  G.leavePerm(h, gr2, [], 'graveyard'); G.flushLeaves(h, []);
  G.castOne(h);
  check('it was granted while Grolnok was there', granted);
  check('after Grolnok left it is not cast and is back in exile', !h.battlefield.some(q => q.card.name === 'Grizzly Bears') && h.exile.includes(b2), h.battlefield.map(q => q.card.name).join(','));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
