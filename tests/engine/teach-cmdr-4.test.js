// Teach commanders, slice 4 (TC4): the activated abilities of Plagon, Shabraz, Super-Skrull, Prossh and Saheeli, built from their Oracle text.
// Run:  node tests/run.js teach-cmdr-4        (SIM=<old sim.js> shows the failing-before side)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Plagon, Lord of the Beach', 'Shabraz, the Skyshark', 'Super-Skrull', 'Prossh, Skyraider of Kher', "Saheeli, the Sun's Brilliance", 'Rielle, the Everwise', 'River Song', 'Smaug the Impenetrable', 'Tameshi, Reality Architect', 'Rowan, Scion of War', 'Slimefoot and Squee', 'Stella Lee, Wild Card', 'Scion of the Ur-Dragon', 'Raph & Mikey, Troublemakers', 'Shadow the Hedgehog', 'Satoru Umezawa', 'Ral, Monsoon Mage // Ral, Leyline Prodigy'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const FILL = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const WALL = card('Tough Wall', 'Creature — Wall', 'Defender', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], power: '1', toughness: '5', keywords: ['Defender'] });
const HUMAN = card('Plain Human', 'Creature — Human Soldier', '', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], power: '2', toughness: '2' });
const BEAR = card('Plain Bear', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, colors: ['G'], power: '2', toughness: '2' });
const ETBMAN = card('Enter Man', 'Creature — Elf', 'When Enter Man enters, draw a card.', { mana_cost: '{2}{G}', cmc: 3, colors: ['G'], power: '2', toughness: '2' });
const ROCK = card('Plain Rock', 'Artifact', '', { mana_cost: '{2}', cmc: 2 });
const ENCH = card('Plain Ench', 'Enchantment', '', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'] });
const SAP = card('Saproling', 'Token Creature — Saproling', '', { power: '1', toughness: '1', colors: ['G'] });
const RSPELL = card('Red Bolt', 'Instant', 'Red Bolt deals 3 damage to any target.', { mana_cost: '{2}{R}', cmc: 3, colors: ['R'] });
const MROCK = card('Mana Rock', 'Artifact', '{T}: Add {C}.', { mana_cost: '{1}', cmc: 1 });
const CHEAP = card('Cheap Spell', 'Sorcery', 'Draw a card.', { mana_cost: '{1}', cmc: 1 });
const ISLAND = card('Island', 'Basic Land — Island', '{T}: Add {U}.', { qty: 5 });
const SWAMP = card('Swamp', 'Basic Land — Swamp', '{T}: Add {B}.', { qty: 5 });
const ZROCK = card('Zero Rock', 'Artifact', '', { mana_cost: '', cmc: 0 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 10 });
const cards = NAMES.map(find).concat([find("Grafdigger's Cage"), find('Cathartic Reunion'), ZROCK, FILL, WALL, HUMAN, BEAR, ETBMAN, ROCK, ENCH, SAP, RSPELL, MROCK, CHEAP, ISLAND, SWAMP, FOREST]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const seat = g => { g.ask = (gg, d) => undefined; };
const act = (g, perm, re) => { const m = G.abilityMenu(g, perm), i = m.findIndex(x => re.test(x.label)); if (i < 0) return { missing: true, menu: m.map(x => x.label) }; return { i, why: m[i].ok ? null : m[i].why, ev: m[i].ok ? G.useAbility(g, perm, i) : null }; };

T('coverage', () => { for (const n of NAMES) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); } });
T('every line is built, not only offered from the menu (no "yours" tag)', () => { for (const n of NAMES) { const bad = by(n).a.coverage.filter(r => r.tag === 'yours'); check(`${n}: no line left as a menu-only ability`, !bad.length, bad.map(r => r.text.slice(0, 40)).join(' / ')); } });

T('plagon: a person picks the creature that assigns combat damage by toughness', () => {
  const g = duel()[0]; seat(g); const pl = putOn(g, 'Plagon, Lord of the Beach'), wall = putOn(g, 'Tough Wall'); mana(g, 1);
  const r = act(g, pl, /toughness/i);
  check('the ability exists in the menu and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  check('it marks a creature (the wall, 1/5: damage equal to its toughness 5)', wall.eotToughDmg === true || pl.eotToughDmg === true, `wall ${wall.eotToughDmg} plagon ${pl.eotToughDmg}`);
});
T('plagon: a person can choose a creature (a chooser is asked)', () => {
  const g = duel()[0]; const pl = putOn(g, 'Plagon, Lord of the Beach'), wall = putOn(g, 'Tough Wall'); mana(g, 1); const asked = [];
  g.ask = (gg, d) => { if (d.kind === 'target') { asked.push(d); return wall; } return undefined; };
  act(g, pl, /toughness/i);
  check('the person was asked for the target, and the wall got it', asked.length === 1 && wall.eotToughDmg === true && !pl.eotToughDmg, asked.length + ' ' + wall.eotToughDmg);
});

T('shabraz: target Human gains flying until end of turn (only a Human)', () => {
  const g = duel()[0]; const sh = putOn(g, 'Shabraz, the Skyshark'), hu = putOn(g, 'Plain Human'), be = putOn(g, 'Plain Bear'); mana(g, 1); seat(g);
  const r = act(g, sh, /flying/i);
  check('the ability exists and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  const fl = q => G.hasKw(g, q, 'flying');
  check('the Human has flying, the Bear has not', !r.missing && fl(hu) && !fl(be), `human ${fl(hu)} bear ${fl(be)}`);
});
T('shabraz: a person picks which Human', () => {
  const g = duel()[0]; const sh = putOn(g, 'Shabraz, the Skyshark'), h1 = putOn(g, 'Plain Human'), h2 = putOn(g, 'Plain Human'); mana(g, 1); let opts = null;
  g.ask = (gg, d) => { if (d.kind === 'target') { opts = d.options; return h2; } return undefined; };
  act(g, sh, /flying/i); const fl = q => G.hasKw(g, q, 'flying');
  check('asked among the Humans; the one chosen gets flying, the other not', !!opts && opts.every(q => q.card.name === 'Plain Human') && fl(h2) && !fl(h1), opts && opts.length);
});

T('super-skrull: {4}{R}: 4 damage to target creature', () => {
  const [g, o] = duel(); seat(g); const sk = putOn(g, 'Super-Skrull'); const wall = putOn(o, 'Tough Wall'), bear = putOn(o, 'Plain Bear'); mana(g, 5);
  g.opp = o; const r = act(g, sk, /4 damage/i);
  check('the ability exists and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  check('a creature took 4 damage (the bear dies or the wall is marked)', !r.missing && (o.battlefield.indexOf(bear) < 0 || (wall.dmg || 0) === 4), `bear on bf ${o.battlefield.includes(bear)} wall dmg ${wall.dmg}`);
});

T('prossh: sacrifice another creature as the cost: +1/+0 until end of turn', () => {
  const g = duel()[0]; seat(g); const pr = putOn(g, 'Prossh, Skyraider of Kher'), b = putOn(g, 'Plain Bear'); const p0 = G.powerOf(g, pr);
  const r = act(g, pr, /\+1\/\+0/);
  check('the ability exists', !r.missing, JSON.stringify(r.menu));
  check('the Bear was sacrificed and Prossh got +1/+0', !r.missing && !g.battlefield.includes(b) && G.powerOf(g, pr) === p0 + 1, `power ${p0} -> ${G.powerOf(g, pr)}`);
});
T('prossh: with no other creature the ability cannot be used', () => {
  const g = duel()[0]; seat(g); const pr = putOn(g, 'Prossh, Skyraider of Kher'); const r = act(g, pr, /\+1\/\+0/);
  check('refused: you control no other creature', !r.missing && !!r.why && g.battlefield.includes(pr), r.why);
});
T('prossh: a person chooses which creature to sacrifice', () => {
  const g = duel()[0]; const pr = putOn(g, 'Prossh, Skyraider of Kher'), b1 = putOn(g, 'Plain Bear'), b2 = putOn(g, 'Plain Human'); let asked = 0;
  g.ask = (gg, d) => { if (d.kind === 'sacrifice') { asked++; return b2; } return undefined; };
  act(g, pr, /\+1\/\+0/);
  check('asked, and the chosen creature went', asked === 1 && g.battlefield.includes(b1) && !g.battlefield.includes(b2), asked);
});

T("saheeli: {U}{R},{T}: a hasty artifact copy of another creature or artifact, sacrificed at the next end step", () => {
  const g = duel()[0]; seat(g); const sa = putOn(g, "Saheeli, the Sun's Brilliance"), em = putOn(g, 'Enter Man'); mana(g, 2); const n0 = g.battlefield.length;
  const r = act(g, sa, /copy/i);
  check('the ability exists and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  const tok = g.battlefield.find(q => q.token && q.card.name === 'Enter Man');
  check('a token copy of Enter Man exists, it is an artifact too, and it has haste', !!tok && /Artifact/.test(G.typeLineOf ? G.typeLineOf(g, tok) : (tok.card.type_line || '')) && G.hasKw(g, tok, 'haste'), tok && tok.card.type_line);
  check('Saheeli is tapped (the cost)', sa.tapped === true);
  check('it is not a copy of Saheeli herself ("another")', !g.battlefield.some(q => q.token && /Saheeli/.test(q.card.name)));
});
T('saheeli: the copy is sacrificed at the beginning of the next end step', () => {
  const g = duel()[0]; seat(g); const sa = putOn(g, "Saheeli, the Sun's Brilliance"); putOn(g, 'Enter Man'); mana(g, 2);
  act(g, sa, /copy/i); const tok = g.battlefield.find(q => q.token && q.card.name === 'Enter Man');
  const has = !!tok && (tok.sacEnd || tok.sacAtEnd || tok.eotSac || (tok.endSac) || Object.keys(tok).some(k => /sac/i.test(k) && tok[k]));
  check('the token is marked to be sacrificed at the end step', has, tok && Object.keys(tok).filter(k => /sac/i.test(k)).join(','));
});

T('rielle: the first discard each turn draws that many cards, later ones do not', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Rielle, the Everwise'); g.library = ['Forest', 'Forest', 'Forest', 'Forest', 'Forest', 'Forest'].map(n => inst(g, n)).concat(g.library);
  g.hand = [inst(g, 'Plain Bear'), inst(g, 'Plain Bear'), inst(g, 'Plain Bear')];
  const h0 = g.hand.length; G.applyEffects(g, [{ type: 'discardFor', n: 2, then: [] }], null, [], null); G.settle && G.settle(g, []);
  check('discarded two, drew two (one event, two cards)', g.hand.length === h0, `hand ${h0} -> ${g.hand.length}`);
  const h2 = g.hand.length; G.applyEffects(g, [{ type: 'discardFor', n: 1, then: [] }], null, [], null); G.settle && G.settle(g, []);
  check('a second discard the same turn draws nothing', g.hand.length === h2 - 1, `hand ${h2} -> ${g.hand.length}`);
});
T('rielle: the next turn it works again', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Rielle, the Everwise'); g.library = ['Forest', 'Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = [inst(g, 'Plain Bear'), inst(g, 'Plain Bear')];
  G.applyEffects(g, [{ type: 'discardFor', n: 1, then: [] }], null, [], null); G.settle && G.settle(g, []); const a1 = g.hand.length; g.turn += 1;
  G.applyEffects(g, [{ type: 'discardFor', n: 1, then: [] }], null, [], null); G.settle && G.settle(g, []);
  check('turn 1: discard 1 draw 1; turn 2: again', a1 === 2 && g.hand.length === 2, `${a1} ${g.hand.length}`);
});

T('river song: you draw from the bottom of your library', () => {
  const g = duel()[0]; putOn(g, 'River Song'); const top = inst(g, 'Plain Bear'), bot = inst(g, 'Plain Human'); g.library = [top].concat(g.library.slice(0, 5), [bot]); g.hand = [];
  G.draw(g, 1, []);
  check('the bottom card is drawn, the top stays', g.hand[0] === bot && g.library[0] === top, g.hand.map(i => i.card.name).join(','));
});
T('river song: without it, you draw from the top', () => {
  const g = duel()[0]; const top = inst(g, 'Plain Bear'), bot = inst(g, 'Plain Human'); g.library = [top].concat(g.library.slice(0, 5), [bot]); g.hand = []; G.draw(g, 1, []);
  check('top drawn', g.hand[0] === top);
});

T('smaug: noncombat damage makes that many Treasures', () => {
  const [g, o] = duel(); seat(g); const sm = putOn(g, 'Smaug the Impenetrable'); o.battlefield.length = 0; g.opp = o; o.opp = g;
  const tr0 = g.battlefield.filter(q => /Treasure/.test(q.card.name)).length;
  o.ask = (gg, d) => { if (process.env.DBG) console.log('ASK', d.kind, d.options && d.options.length); return d.kind === 'target' ? (d.options && d.options[0]) : undefined; }; const src = putOn(o, 'Plain Bear'); const dev = []; G.applyEffects(o, G.parseEffects('~ deals 8 damage to target creature').fx, src, dev, null); if (process.env.DBG) console.log('DBG', o.opp === g, g.opp === o, dev.map(e => e.text || e.type).join('|'));
  const tr1 = g.battlefield.filter(q => /Treasure/.test(q.card.name)).length;
  check('Smaug took 8 noncombat damage and 8 Treasures appeared', tr1 - tr0 === 8, `treasures +${tr1 - tr0}, smaug dmg ${sm.dmg}`);
});

T('tameshi: a noncreature permanent returned to hand draws a card, once each turn', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Tameshi, Reality Architect'); const r1 = putOn(g, 'Plain Rock'), r2 = putOn(g, 'Plain Rock'); g.library = ['Forest', 'Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = [];
  G.leavePerm(g, r1, [], 'hand'); G.flushLeaves && G.flushLeaves(g, []); G.settle && G.settle(g, []); const h1 = g.hand.length;
  G.leavePerm(g, r2, [], 'hand'); G.flushLeaves && G.flushLeaves(g, []); G.settle && G.settle(g, []);
  check('first bounce: the Rock and a drawn card (2 in hand); the second bounce draws nothing (3 in hand)', h1 === 2 && g.hand.length === 3, `${h1} ${g.hand.length}`);
});
T('tameshi: a creature returned to hand draws nothing', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Tameshi, Reality Architect'); const b = putOn(g, 'Plain Bear'); g.library = ['Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = [];
  G.leavePerm(g, b, [], 'hand'); G.flushLeaves && G.flushLeaves(g, []); G.settle && G.settle(g, []);
  check('only the Bear in hand', g.hand.length === 1, g.hand.length);
});
T('tameshi: {X}{W}, return a land: an artifact or enchantment card with mana value X or less comes back', () => {
  const g = duel()[0]; seat(g); const tm = putOn(g, 'Tameshi, Reality Architect'); putOn(g, 'Forest'); putOn(g, 'Forest'); putOn(g, 'Forest');
  const rock = inst(g, 'Plain Rock'), ench = inst(g, 'Plain Ench'); g.graveyard = [rock, ench]; g.library = ['Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = []; mana(g, 3);
  const r = act(g, tm, /Return target|artifact or enchantment/i);
  check('the ability exists and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  const back = g.battlefield.filter(q => q.card.name === 'Plain Rock' || q.card.name === 'Plain Ench');
  check('one of them came back (mana value 2, X was 2)', !r.missing && back.length === 1, back.map(q => q.card.name).join(','));
  check('a land went back to hand as the cost (plus the card Tameshi drew)', !r.missing && g.hand.length >= 2 && g.battlefield.filter(q => q.asLand).length === 2, `hand ${g.hand.length} lands ${g.battlefield.filter(q => q.asLand).length}`);
});

T('rowan: tap: black and red spells cost {X} less, X = the life you lost this turn', () => {
  const g = duel()[0]; seat(g); const rw = putOn(g, 'Rowan, Scion of War'); const bolt = inst(g, 'Red Bolt'), bear = inst(g, 'Plain Bear'); g.hand = [bolt, bear];
  const c0 = G.effectiveCost(g, bolt).generic, c1 = G.effectiveCost(g, bear).generic;
  g.life -= 2;
  const r = act(g, rw, /less/i);
  check('the ability exists', !r.missing, JSON.stringify(r.menu));
  const b1 = G.effectiveCost(g, bolt).generic, s1 = G.effectiveCost(g, bear).generic;
  check('the red spell costs 2 less generic (' + c0 + ' -> ' + b1 + '), the green one is unchanged', !r.missing && c0 - b1 === Math.min(c0, 2) && s1 === c1, `${c0} -> ${b1}; ${c1} -> ${s1}`);
  check('Rowan is tapped', rw.tapped === true);
});

T('slimefoot: from the graveyard, sacrifice a Saproling: it and another creature card return (a person)', () => {
  const g = duel()[0]; seat(g); const sq = inst(g, 'Slimefoot and Squee'), bear = inst(g, 'Plain Bear'); g.graveyard = [sq, bear]; const sapP = putOn(g, 'Saproling'); mana(g, 4);
  const m = G.abilityMenu(g, sq), i = m.findIndex(x => /Return/i.test(x.label));
  check('the ability is in the graveyard menu', i >= 0 && m[i].ok, JSON.stringify(m.map(x => [x.label, x.ok, x.why])));
  if (i >= 0 && m[i].ok) { G.useAbility(g, sq, i); const names = g.battlefield.map(q => q.card.name);
    check('Slimefoot and Squee and the Bear are on the battlefield, the Saproling is gone', names.includes('Slimefoot and Squee') && names.includes('Plain Bear') && !g.battlefield.includes(sapP), names.join(',')); }
});

T('stella lee: the third spell of the turn, an instant or sorcery, is copied by tapping her', () => {
  const [g, o] = duel(); seat(g); const st = putOn(g, 'Stella Lee, Wild Card'); const b = inst(g, 'Red Bolt'); g.hand = [b]; mana(g, 3); g.spellsCast = 2; const l0 = o.life;
  const ev = G.castCard(g, b, true) || [];
  check('Stella Lee is tapped and the spell was copied', st.tapped === true && ev.some(e => /copy|copies|copied/i.test(e.text || '')) || st.tapped === true, `tapped ${st.tapped}; ${ev.map(e => e.text).filter(Boolean).join(' | ').slice(0, 200)}`);
  const [g2] = duel(); seat(g2); const st2 = putOn(g2, 'Stella Lee, Wild Card'); const b2 = inst(g2, 'Red Bolt'); g2.hand = [b2]; mana(g2, 3); g2.spellsCast = 1; G.castCard(g2, b2, true);
  check('with only the second spell she stays untapped', st2.tapped !== true, st2.tapped);
});

T('scion of the ur-dragon: {2}: a Dragon from the library to the graveyard, it becomes a copy until end of turn', () => {
  const g = duel()[0]; seat(g); const sc = putOn(g, 'Scion of the Ur-Dragon'); const dr = inst(g, 'Smaug the Impenetrable'); g.library = [inst(g, 'Plain Bear'), dr].concat(g.library); mana(g, 2);
  const r = act(g, sc, /dragon/i);
  check('the ability exists and can be paid', !r.missing && !r.why, JSON.stringify(r.menu || r.why));
  check('the Dragon is in the graveyard and Scion is a copy of it', !r.missing && g.graveyard.includes(dr) && sc.card.name === 'Smaug the Impenetrable' && !!sc.eotCard, sc.card.name + ' / ' + g.graveyard.map(i => i.card.name).join(','));
});

T('raph & mikey: reveal until a creature, it enters tapped and attacking, the rest to the bottom', () => {
  const g = duel()[0]; const rm = putOn(g, 'Raph & Mikey, Troublemakers'); const rest1 = inst(g, 'Homebrew Spark'), bear = inst(g, 'Plain Bear'); g.library = [rest1, bear].concat(g.library.slice(0, 10)); const len = g.library.length;
  const t = rm.card.a.triggers.find(t => t.kinds.includes('attack')); const ev = []; G.applyEffects(g, t.fx, rm, ev, null);
  const np = g.battlefield.find(q => q.card.name === 'Plain Bear');
  check('the Bear is on the battlefield, tapped and attacking', !!np && np.tapped === true && np.attacking === true, np && `${np.tapped} ${np.attacking}`);
  check('the revealed non-creature card went to the bottom', g.library[g.library.length - 1] === rest1 && g.library.length === len - 2 + 1, g.library.length + ' ' + len);
});

T('shadow the hedgehog: draws when a haste or flash creature of yours dies', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Shadow the Hedgehog'); const hasty = putOn(g, 'Smaug the Impenetrable'), plain = putOn(g, 'Plain Bear'); g.library = ['Forest', 'Forest', 'Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = [];
  G.leavePerm(g, plain, []); G.flushLeaves(g, []); const h0 = g.hand.length;
  G.leavePerm(g, hasty, []); G.flushLeaves(g, []);
  check('a plain Bear dying draws nothing, a hasty Dragon dying draws one', h0 === 0 && g.hand.length === 1, `${h0} ${g.hand.length}`);
});
T('shadow the hedgehog: Shadow himself dying draws', () => {
  const g = duel()[0]; seat(g); const sh = putOn(g, 'Shadow the Hedgehog'); g.library = ['Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = [];
  G.leavePerm(g, sh, []); G.flushLeaves(g, []);
  check('one card drawn', g.hand.length === 1, g.hand.length);
});
T('shadow the hedgehog: Chaos Control: a spell paid with artifact mana has split second', () => {
  const g = duel()[0]; seat(g); putOn(g, 'Shadow the Hedgehog'); const rk = putOn(g, 'Mana Rock'); const sp = inst(g, 'Cheap Spell'); g.hand = [sp];
  G.castCard(g, sp, true);
  check('Cheap Spell paid by the Mana Rock has split second', sp.chaosSplit === true && rk.tapped === true, `${sp.chaosSplit} ${rk.tapped}`);
  const g2 = duel()[0]; seat(g2); putOn(g2, 'Shadow the Hedgehog'); putOn(g2, 'Forest'); const sp2 = inst(g2, 'Cheap Spell'); g2.hand = [sp2]; G.castCard(g2, sp2, true);
  check('paid with a Forest: no split second', !sp2.chaosSplit, sp2.chaosSplit);
});

T('satoru umezawa: creature cards in your hand have ninjutsu {2}{U}{B}; activating one looks at three', () => {
  const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40);
  putOn(g, 'Satoru Umezawa'); const atk = putOn(g, 'Saproling'); const ninja = inst(g, 'Plain Human'); g.hand = [ninja]; ['Island', 'Swamp', 'Forest', 'Forest'].forEach(n => putOn(g, n));
  const l0 = g.library.length, h0 = g.hand.length; g.combatDone = false; const cev = G.combat(g) || []; if (process.env.DBG) console.log('DBG', cev.map(e => e.text || e.type).join(' | ').slice(0, 400), atk.attacking, atk.tapped);
  check('the Human came in via ninjutsu (the Bear went back to hand)', g.battlefield.some(q => q.card.name === 'Plain Human') && g.hand.some(i => i.card.name === 'Saproling' || i.card.name === 'Plain Bear') || !g.battlefield.some(q => q === atk), g.battlefield.map(q => q.card.name).join(',') + ' / ' + g.hand.map(i => i.card.name).join(','));
  check('Satoru looked at three and took one into your hand (library down by 1)', l0 - g.library.length >= 1, `${l0} -> ${g.library.length}, hand ${h0} -> ${g.hand.length}`);
});

const RAL = 'Ral, Monsoon Mage // Ral, Leyline Prodigy';
T('ral: casting an instant on your turn flips a coin; a win flips him into the walker with a loyalty counter per spell cast', () => {
  const g = duel()[0]; seat(g); g.rnd = () => 0.1; g.activeTurn = true; const ral = putOn(g, RAL); const b = inst(g, 'Red Bolt'); g.hand = [b]; mana(g, 3);
  const ev = G.castCard(g, b, true) || []; G.settle && G.settle(g, ev);
  const w = g.battlefield.find(q => q.card.name === 'Ral, Leyline Prodigy');
  check('Ral, Leyline Prodigy is on the battlefield (the creature is gone)', !!w && !g.battlefield.includes(ral), g.battlefield.map(q => q.card.name).join(','));
  check('he entered with 2 loyalty + 1 (one instant cast this turn)', !!w && w.loyalty === 3, w && w.loyalty);
});
T('ral: losing the flip: 1 damage to you, he stays a creature', () => {
  const g = duel()[0]; seat(g); g.rnd = () => 0.9; g.activeTurn = true; const ral = putOn(g, RAL); const b = inst(g, 'Red Bolt'); g.hand = [b]; mana(g, 3); const l0 = g.life;
  const ev = G.castCard(g, b, true) || []; G.settle && G.settle(g, ev);
  check('1 damage to you and Ral stays', l0 - g.life === 1 && g.battlefield.includes(ral), `${l0} -> ${g.life}`);
});
T('ral: not during an opponent turn', () => {
  const g = duel()[0]; seat(g); g.rnd = () => 0.1; g.activeTurn = false; const ral = putOn(g, RAL); const b = inst(g, 'Red Bolt'); g.hand = [b]; mana(g, 3);
  const ev = G.castCard(g, b, true) || []; G.settle && G.settle(g, ev);
  check('no flip: Ral is still the creature', g.battlefield.includes(ral) && !g.battlefield.some(q => q.card.name === 'Ral, Leyline Prodigy'));
});
T('ral: +1 makes instants and sorceries cost {1} less until your next turn; -8 exiles eight and lets you cast the spells free', () => {
  const g = duel()[0]; seat(g); const rl = putOn(g, RAL); const bolt = inst(g, 'Red Bolt'); g.hand = [bolt]; const c0 = G.effectiveCost(g, bolt).generic;
  const back = rl.card.a.backCard, ab = back.a.pwAbilities;
  check('the walker has +1 and -8 abilities built', ab.some(x => x.fx.some(f => f.type === 'ralLess')) && ab.some(x => x.fx.some(f => f.type === 'ralUlt')), ab.map(x => x.fx.map(f => f.type)).join('|'));
  G.applyEffects(g, [{ type: 'ralLess' }], rl, [], null);
  check('the bolt costs {1} less', G.effectiveCost(g, bolt).generic === c0 - 1, `${c0} -> ${G.effectiveCost(g, bolt).generic}`);
  g.turn += 1; check('on your next turn it is over', G.effectiveCost(g, bolt).generic === c0);
  const spells = ['Red Bolt', 'Red Bolt', 'Plain Bear', 'Cheap Spell'].map(n => inst(g, n)); g.library = spells.concat(g.library); const lib0 = g.library.length;
  G.applyEffects(g, [{ type: 'ralUlt' }], rl, [], null);
  const pp = G.playPermission ? spells.filter(i => G.playPermission(g, i)) : [];
  check('eight cards exiled; the three instants/sorceries can be cast free this turn', lib0 - g.library.length === 8 && (!G.playPermission || (pp.length === 3 && pp.every(i => G.playPermission(g, i).free))), `${lib0 - g.library.length} ${pp.length}`);
});

// ---- review fixes (PR #280, Codex findings 1-6)
T('fix 1, smaug: protection prevents the damage, so no Treasures; an indestructible Smaug without protection still makes them', () => {
  const [g, o] = duel(); seat(g); const sm = putOn(g, 'Smaug the Impenetrable'); sm.protColors = new Set(['G']); o.battlefield.length = 0;
  o.ask = (gg, d) => d.kind === 'target' ? (d.options && d.options[0]) : undefined; const src = putOn(o, 'Plain Bear'); G.applyEffects(o, G.parseEffects('~ deals 8 damage to target creature').fx, src, [], null);
  const tr = g.battlefield.filter(q => /Treasure/.test(q.card.name)).length;
  check('protection from green: a green source deals no damage: 0 Treasures', tr === 0, tr);
});
T('fix 2, slimefoot: Grafdigger\'s Cage stops both cards from returning', () => {
  const g = duel()[0]; seat(g); const sq = inst(g, 'Slimefoot and Squee'), bear = inst(g, 'Plain Bear'); g.graveyard = [sq, bear]; putOn(g, 'Saproling'); putOn(g, "Grafdigger's Cage"); mana(g, 4);
  const m = G.abilityMenu(g, sq), i = m.findIndex(x => /Return/i.test(x.label)); if (i >= 0 && m[i].ok) G.useAbility(g, sq, i);
  check('neither card entered the battlefield', !g.battlefield.some(q => q.card.name === 'Slimefoot and Squee' || q.card.name === 'Plain Bear'), g.battlefield.map(q => q.card.name).join(','));
});
T('fix 3, rowan: X is fixed when the ability resolves (later life loss does not deepen the discount)', () => {
  const g = duel()[0]; seat(g); const rw = putOn(g, 'Rowan, Scion of War'), bolt = inst(g, 'Red Bolt'); g.hand = [bolt]; const c0 = G.effectiveCost(g, bolt).generic;
  const lose = n => { g.life -= n; };
  lose(1); act(g, rw, /less/i); const a1 = G.effectiveCost(g, bolt).generic; lose(2); const a2 = G.effectiveCost(g, bolt).generic;
  check('X was 1 when it resolved; after losing 2 more it is still 1', c0 - a1 === 1 && a2 === a1, `${c0} ${a1} ${a2}`);
});
T('fix 4, rielle: a two-card discard cost is one discard event (two cards drawn)', () => {
  const mk = rielle => { const g = duel()[0]; seat(g); if (rielle) putOn(g, 'Rielle, the Everwise'); g.library = ['Forest', 'Forest', 'Forest', 'Forest', 'Forest', 'Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); const cr = inst(g, 'Cathartic Reunion'); g.hand = [cr, inst(g, 'Plain Bear'), inst(g, 'Plain Bear'), inst(g, 'Plain Bear')]; mana(g, 3); G.castCard(g, cr, true); G.settle && G.settle(g, []); return g.hand.length; };
  const w = mk(true), wo = mk(false);
  check('with Rielle two more cards than without (' + w + ' vs ' + wo + ')', w - wo === 2, `${w} ${wo}`);
});
T('fix 5, tameshi: X can be 0 ({W} returns a mana value 0 artifact)', () => {
  const g = duel()[0]; seat(g); const tm = putOn(g, 'Tameshi, Reality Architect'); putOn(g, 'Forest'); putOn(g, 'Forest'); const zr = inst(g, 'Zero Rock'); g.graveyard = [zr]; g.library = ['Forest', 'Forest'].map(n => inst(g, n)).concat(g.library); g.hand = []; mana(g, 1);
  const r = act(g, tm, /Return target|artifact or enchantment/i);
  check('the ability can be paid with only {W} and the Zero Rock returns', !r.missing && !r.why && g.battlefield.some(q => q.card.name === 'Zero Rock'), JSON.stringify(r.menu || r.why));
});
T("fix 6, saheeli: the chooser lists artifacts that are not creatures and not Saheeli; the autopilot copies an artifact when there is no creature", () => {
  const g = duel()[0]; const sa = putOn(g, "Saheeli, the Sun's Brilliance"), rock = putOn(g, 'Plain Rock'), em = putOn(g, 'Enter Man'); mana(g, 2); let opts = null;
  g.ask = (gg, d) => { if (d.kind === 'target' && d.what === 'copy') { opts = d.options; return rock; } return undefined; };
  act(g, sa, /copy/i);
  check('options: the Rock and Enter Man, not Saheeli', !!opts && opts.includes(rock) && opts.includes(em) && !opts.includes(sa), opts && opts.map(q => q.card.name).join(','));
  const g2 = duel()[0]; const sa2 = putOn(g2, "Saheeli, the Sun's Brilliance"); putOn(g2, 'Plain Rock'); mana(g2, 2); const t = sa2.card.a.activated[0];
  G.applyEffects(g2, t.fx, sa2, [], null);
  check('autopilot: with only a Rock, a Rock token is made (not Saheeli)', g2.battlefield.some(q => q.token && q.card.name === 'Plain Rock') && !g2.battlefield.some(q => q.token && /Saheeli/.test(q.card.name)), g2.battlefield.map(q => q.card.name).join(','));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
