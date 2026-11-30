// Teach commanders, slice 4 (TC4): the activated abilities of Plagon, Shabraz, Super-Skrull, Prossh and Saheeli, built from their Oracle text.
// Run:  node tests/run.js teach-cmdr-4        (SIM=<old sim.js> shows the failing-before side)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Plagon, Lord of the Beach', 'Shabraz, the Skyshark', 'Super-Skrull', 'Prossh, Skyraider of Kher', "Saheeli, the Sun's Brilliance"];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const FILL = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const WALL = card('Tough Wall', 'Creature — Wall', 'Defender', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], power: '1', toughness: '5', keywords: ['Defender'] });
const HUMAN = card('Plain Human', 'Creature — Human Soldier', '', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], power: '2', toughness: '2' });
const BEAR = card('Plain Bear', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, colors: ['G'], power: '2', toughness: '2' });
const ETBMAN = card('Enter Man', 'Creature — Elf', 'When Enter Man enters, draw a card.', { mana_cost: '{2}{G}', cmc: 3, colors: ['G'], power: '2', toughness: '2' });
const ROCK = card('Plain Rock', 'Artifact', '', { mana_cost: '{2}', cmc: 2 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 10 });
const cards = NAMES.map(find).concat([FILL, WALL, HUMAN, BEAR, ETBMAN, ROCK, FOREST]);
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

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
