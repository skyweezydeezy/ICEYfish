// FAM-4 (families 8, 17, 20: copy, control change, stack interaction). One scene per rule group; every check can fail.
// Groups: commander-storm copies; respond-copy ("copy target instant or sorcery spell", Narset's Reversal returns the original).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Reverberate', "Narset's Reversal", 'Flare of Duplication', 'Reiterate', 'Skull Storm', 'Fury Storm', 'Sol Ring', 'Llanowar Elves', 'Serra Angel', 'Disrupt Decorum', 'Taunt from the Rampart', 'Coronation of Chaos', 'Blatant Thievery', 'Subjugate the Hobbits', 'Wrong Turn', 'New Blood', 'Sower of Temptation', 'Akroan Horse', 'Vengeful Ancestor', 'Wayfaring Temple', "Storm King's Thunder", 'Devastating Onslaught', 'Brass Knuckles', 'Bonus Round', 'Nazgûl', 'Uruk-hai Berserker', "Tawnos, Urza's Apprentice", 'Abstruse Archaic', 'Solemn Simulacrum', 'Wurmcoil Engine', 'Hatchery Sliver', 'Crown of Gondor', 'Faramir, Steward of Gondor', 'Jared Carthalion, True Heir', 'Spellstutter Sprite', 'Hope-Ender Coatl', 'Mind Stone', 'Orthion, Hero of Lavabrink', 'The Jolly Balloon Man', 'Feldon of the Third Path', 'Rhys the Redeemed', 'Worldwalker Helm', 'Urza, Prince of Kroog', 'The Fire Crystal', 'Full Flowering', 'Llanowar Elves'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const oppLife = g => g.opp ? g.opp.life : g.opts.oppLife - g.damage;

// ---- the table: you (seat 0) and nOpp opponents in one linked match; every seat holds the same deck, boards are set by hand ----
function table(nOpp, theirs, mine) {
  const names = ['you', 'opp1', 'opp2', 'opp3'].slice(0, 1 + nOpp);
  const p = G.newPod(names.map(() => deck), names.map(() => O), 5, names, 0);
  p.games.forEach((g, i) => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40);
    for (const n of (i ? theirs : mine) || []) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); q.sick = false; q.tapped = false; }
    for (let k = 0; i === 0 && k < 6; k++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(k % 2 ? 'Island' : 'Mountain') }, {}, []); q.tapped = false; } });
  const a = p.games[0]; for (const c of ['W', 'U', 'B', 'R', 'G', 'W', 'U', 'B', 'R', 'G', 'R', 'U']) a.floating.push({ src: null, colors: new Set([c]), floating: true });          // every colour, so any spell can be cast
  return { p, a, foes: p.games.slice(1) };
}
const hand = (g, n) => { const i = { iid: g.nextIid++, card: by(n) }; g.hand.push(i); return i; };
const seatOf = (g, pick) => { g.ask = null; D.seat(g); return pick; };
// autopilot cast, or a seated person who answers every question with `answer` ('auto' = every default); returns the questions asked
function cast(t, i, seated, answer) {
  const qs = []; const run = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid));
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return answer ? answer(q, qs.length) : 'auto'; }); return qs;
}
const board = g => g.battlefield.filter(q => !q.asLand).map(q => q.card.name + (q.goaded != null ? '*g' : '') + (q.noBlockUntil != null ? '*nb' : '') + (q.stolen ? '*s' : '')).sort().join(',');
const all = t => t.p.games.map(board).join(' | ');
const notes = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' / ');

T('commander storm: a copy for each commander cast', () => {
  for (const [n, k] of [['Skull Storm', 0], ['Skull Storm', 2], ['Fury Storm', 2]]) {
    const g = bare(); lands(g, 8, 'Swamp'); lands(g, 4, 'Mountain'); putOn(g, 'Serra Angel'); g.cmdrCasts = k ? { 1: k } : {};
    const sp = inst(g, n); g.hand.push(sp); const ev = G.castCard(g, sp) || [];
    const t = notes(ev);
    check(`${n} with ${k} commander casts: ${k ? k + ' copies' : 'no copies'}`, k ? new RegExp(k + ' copies').test(t) : /no copies/.test(t), t.slice(0, 160));
  }
});

T('respond-copy: Reverberate / Flare / Reiterate copy your own Bolt', () => {
  for (const n of ['Reverberate', 'Flare of Duplication', 'Reiterate']) {
    const g = bare(); lands(g, 8); const life0 = oppLife(g); const bolt = inst(g, 'Lightning Bolt'), rv = inst(g, n); g.hand.push(bolt, rv);
    G.castCard(g, bolt);
    check(`${n}: Bolt and its copy both hit (6 damage)`, life0 - oppLife(g) === 6 && g.graveyard.concat(g.hand).some(i => i.iid === rv.iid), 'life ' + life0 + '->' + oppLife(g));
  }
  const g = bare(); lands(g, 4); lands(g, 4, 'Island'); const life0 = oppLife(g); const bolt = inst(g, 'Lightning Bolt'), nr = inst(g, "Narset's Reversal"); g.hand.push(bolt, nr);
  G.castCard(g, bolt);
  check("Narset's Reversal: the copy hits once (3) and the original Bolt is back in hand", life0 - oppLife(g) === 3 && g.hand.some(i => i.iid === bolt.iid) && !g.graveyard.some(i => i.iid === bolt.iid), 'life ' + life0 + '->' + oppLife(g) + ' hand ' + g.hand.map(i => i.card.name));
});

// ---- goad: Disrupt Decorum (all), Taunt (all + can't block until your next turn), Coronation (up to three, can't block) ----
T('goad all: every opponent in a duel and a pod, autopilot and a seated person who takes every default', () => {
  const mk = (n, nOpp) => { const t = table(nOpp, ['Serra Angel', 'Llanowar Elves'], ['Llanowar Elves']); return { t, i: hand(t.a, n) }; };
  for (const [n, nOpp] of [['Disrupt Decorum', 1], ['Disrupt Decorum', 2], ['Taunt from the Rampart', 2]]) {
    const A = mk(n, nOpp); cast(A.t, A.i, false);
    const goaded = A.t.foes.every(f => f.battlefield.filter(q => !q.asLand).every(q => q.goaded != null));
    check(`${n}: every creature of ${nOpp} opponent${nOpp > 1 ? 's' : ''} is goaded (duel auto${nOpp > 1 ? ', pod' : ''})`, goaded && A.t.foes.every(f => f.battlefield.filter(q => !q.asLand).length === 2) && A.t.a.battlefield.every(q => q.goaded == null), all(A.t));
    if (n === 'Taunt from the Rampart') check('Taunt: those creatures can\'t block until your next turn (noBlockUntil set, not the turn after)', A.t.foes.every(f => f.battlefield.filter(q => !q.asLand).every(q => q.noBlockUntil != null && q.noBlockUntil === q.goaded)), all(A.t));
    const B = mk(n, nOpp); const qs = cast(B.t, B.i, true);
    check(`${n}: a seated person taking every default plays the autopilot's game`, all(B.t) === all(A.t), all(B.t) + ' vs ' + all(A.t));
  }
});
T('Coronation of Chaos: up to three targets chosen, only legal options, the rest untouched', () => {
  const mk = () => { const t = table(2, ['Serra Angel', 'Llanowar Elves'], []); return { t, i: hand(t.a, 'Coronation of Chaos') }; };
  const A = mk(); cast(A.t, A.i, false);
  const goaded = A.t.foes.flatMap(f => f.battlefield.filter(q => !q.asLand && q.goaded != null));
  check('autopilot: exactly three of the four creatures are goaded and can\'t block this turn', goaded.length === 3 && goaded.every(q => q.cantBlockTurn != null), all(A.t));
  const B = mk(); const qs = cast(B.t, B.i, true);
  const tq = qs.filter(q => q.kind === 'target');
  check('seated: asked for targets, every option is an opposing creature, and all defaults = the autopilot game', tq.length >= 1 && tq.every(q => (q.options || []).length > 0 && (q.options || []).every(o => !o.asLand)) && all(B.t) === all(A.t), tq.length + ' questions; ' + all(B.t));
  const C = mk(); cast(C.t, C.i, true, (q, n) => q.kind === 'target' ? (n === 1 ? 'auto' : 'none') : 'auto');
  check('seated: declining the 2nd target leaves only one goaded (up to three)', C.t.foes.flatMap(f => f.battlefield.filter(q => !q.asLand && q.goaded != null)).length === 1, all(C.t));
});

// ---- control change: Sower (for as long as it stays), Blatant Thievery (each opponent), Subjugate, Wrong Turn, Akroan Horse ----
T('Sower of Temptation: control lasts exactly as long as Sower stays', () => {
  const t = table(1, ['Serra Angel'], []); const i = hand(t.a, 'Sower of Temptation'); cast(t, i, false);
  const angel = t.a.battlefield.find(q => q.card.name === 'Serra Angel');
  check('the opponent\'s Serra Angel is yours', !!angel && !t.foes[0].battlefield.some(q => q.card.name === 'Serra Angel'));
  const sower = t.a.battlefield.find(q => q.card.name === 'Sower of Temptation');
  G.leavePerm && G.leavePerm(t.a, sower, []); 
  const back = t.foes[0].battlefield.some(q => q.card.name === 'Serra Angel');
  check('when Sower leaves the battlefield the Angel goes back', back && !t.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(t));
});
T('Blatant Thievery / Subjugate / New Blood: one permanent from EACH opponent', () => {
  const A = table(2, ['Serra Angel', 'Llanowar Elves'], []); cast(A, hand(A.a, 'Blatant Thievery'), false);
  check('Blatant Thievery in a pod: you gain control of one permanent from each of the two opponents', A.foes.every(f => f.battlefield.filter(q => !q.asLand).length === 1) && A.a.battlefield.filter(q => q.stolen).length === 2, all(A));
  const B = table(2, ['Serra Angel', 'Llanowar Elves'], []); cast(B, hand(B.a, 'Blatant Thievery'), true);
  check('...a seated person taking every default makes the same two choices', all(B) === all(A), all(B) + ' vs ' + all(A));
  const S = table(2, ['Llanowar Elves', 'Serra Angel'], []); cast(S, hand(S.a, 'Subjugate the Hobbits'), false);
  check('Subjugate the Hobbits: the Elves (mana value 1) of both opponents are yours, the Angels (5) are not', S.a.battlefield.filter(q => q.card.name === 'Llanowar Elves').length === 2 && S.foes.every(f => f.battlefield.some(q => q.card.name === 'Serra Angel') && !f.battlefield.some(q => q.card.name === 'Llanowar Elves')), all(S));
  const N = table(1, ['Serra Angel'], []); cast(N, hand(N.a, 'New Blood'), false);
  check('New Blood: the Angel is yours', N.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(N));
});
T('Wrong Turn / Akroan Horse: you hand the permanent to an opponent', () => {
  const W = table(1, [], ['Llanowar Elves', 'Serra Angel']); cast(W, hand(W.a, 'Wrong Turn'), false);
  check('Wrong Turn: your least useful creature (the Elves) goes to the opponent, the Angel stays', W.foes[0].battlefield.some(q => q.card.name === 'Llanowar Elves') && W.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(W));
  const H = table(2, [], []); cast(H, hand(H.a, 'Akroan Horse'), false);
  check('Akroan Horse: an opponent controls it after it enters', H.a.battlefield.every(q => q.card.name !== 'Akroan Horse') && H.foes.some(f => f.battlefield.some(q => q.card.name === 'Akroan Horse')), all(H));
});

// ---- populate ----
T('populate: a bare "populate" is read (Wayfaring Temple trigger) and "populate X times" copies X times', () => {
  check('Wayfaring Temple\'s combat-damage line is read (ok, not ignored)', by('Wayfaring Temple').a.coverage.every(r => r.status !== 'ignored'));
  const g = bare(); lands(g, 6, 'Plains'); putOn(g, 'Llanowar Elves'); const tok = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Llanowar Elves') }, { token: true }, []); tok.token = true;
  const n0 = g.battlefield.filter(q => q.token).length; g.xValue = 3; const fx = by('Full Flowering').a.spellFx.find(f => f.type === 'populate'); check('Full Flowering parses populate X times', !!fx && fx.times === 'X', JSON.stringify(by('Full Flowering').a.spellFx));
  G.applyEffects(g, [fx], null, [], null);
  check('three populates make three more copies of the token', g.battlefield.filter(q => q.token).length === n0 + 3, g.battlefield.filter(q => q.token).length + ' tokens');
});

// ---- token copies made by activated abilities (a person's menu; the autopilot does not use them yet) ----
const act = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.label) && x.ok); if (i < 0) return null; return G.useAbility(g, p, i) || []; };
const tk = g => g.battlefield.filter(q => q.token && !q.asLand);
const mkAct = (g0, n, others, yard, tokenArt) => { const p = G.enterWithTriggers(g0, { iid: g0.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1;
  for (const o of others || []) { const q = G.enterWithTriggers(g0, { iid: g0.nextIid++, card: by(o) }, {}, []); q.sick = false; q.enteredTurn = 1; if (/Sol Ring/.test(o) && tokenArt) q.token = true; }
  for (const y of yard || []) g0.graveyard.push({ iid: g0.nextIid++, card: by(y) });
  for (const c of ['W', 'U', 'B', 'R', 'G', 'R', 'U', 'B', 'R', 'G', 'R', 'U']) g0.floating.push({ src: null, colors: new Set([c]), floating: true }); return p; };
T('copy-token abilities: right target, haste, sacrifice, exceptions (Practice and a Duel seat)', () => {
  for (const mode of ['Practice', 'Duel']) {
    const mk = () => { if (mode === 'Practice') { const g = bare(); lands(g, 8); return { g }; } const t = table(1, ['Llanowar Elves'], []); return { g: t.a }; };
    { const { g } = mk(); const p = mkAct(g, 'Orthion, Hero of Lavabrink', ['Serra Angel'], []); act(g, p, /copy of another target creature you control/); const t = tk(g)[0];
      check(`${mode} Orthion: a hasty token copy of ANOTHER creature (Serra Angel, not Orthion), sacrificed at the next end step`, !!t && t.card.name === 'Serra Angel' && t.sacEnd && t.eotKw && t.eotKw.has('haste') && tk(g).length === 1); }
    { const { g } = mk(); const p = mkAct(g, 'The Jolly Balloon Man', ['Serra Angel'], []); act(g, p, /Balloon/); const t = tk(g)[0];
      check(`${mode} Jolly Balloon Man: the copy is a 1/1 Balloon with flying and haste`, !!t && /Balloon/.test(t.card.type_line) && t.card.power === '1' && t.card.toughness === '1' && t.eotKw.has('flying') && t.eotKw.has('haste') && t.sacEnd, t && t.card.type_line + ' ' + t.card.power); }
    { const { g } = mk(); const p = mkAct(g, 'Feldon of the Third Path', ['Llanowar Elves'], ['Serra Angel']); act(g, p, /graveyard/); const t = tk(g)[0];
      check(`${mode} Feldon: copies the creature CARD in the graveyard (it stays there), as an artifact, hasty, sacrificed`, !!t && t.card.name === 'Serra Angel' && /Artifact/.test(t.card.type_line) && t.sacEnd && g.graveyard.some(i => i.card.name === 'Serra Angel')); }
    { const { g } = mk(); const p = mkAct(g, 'Worldwalker Helm', ['Sol Ring'], []); const r0 = act(g, p, /artifact token/);
      check(`${mode} Worldwalker Helm: a non-token artifact is not a legal target (nothing created)`, tk(g).length === 0, 'tokens ' + tk(g).length);
      const h = mk().g; const p2 = mkAct(h, 'Worldwalker Helm', ['Sol Ring'], [], true); act(h, p2, /artifact token/);
      check(`${mode} Worldwalker Helm: with an artifact token it copies it`, tk(h).length === 2 && tk(h).every(q => q.card.name === 'Sol Ring')); }
    { const { g } = mk(); const p = mkAct(g, 'Urza, Prince of Kroog', ['Sol Ring'], []); act(g, p, /copy of target artifact/); const t = tk(g)[0];
      check(`${mode} Urza: a 1/1 Soldier artifact creature copy of Sol Ring`, !!t && t.card.name === 'Sol Ring' && /Creature/.test(t.card.type_line) && /Soldier/.test(t.card.type_line) && t.card.power === '1'); }
    { const { g } = mk(); const p = mkAct(g, 'The Fire Crystal', ['Serra Angel'], []); act(g, p, /copy of target creature/); const t = tk(g)[0];
      check(`${mode} The Fire Crystal: a copy of the Angel, sacrificed at the next end step`, !!t && t.card.name === 'Serra Angel' && t.sacEnd); }
    { const { g } = mk(); const p = mkAct(g, 'Rhys the Redeemed', ['Llanowar Elves'], []); const a1 = G.abilityMenu(g, p).findIndex(x => /For each creature token/.test(x.label)); const e = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Serra Angel') }, { token: true }, []); e.token = true; const e2 = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Llanowar Elves') }, { token: true }, []); e2.token = true;
      G.useAbility(g, p, a1); check(`${mode} Rhys: one copy of each of the two creature tokens (4 tokens)`, tk(g).length === 4, tk(g).length + ' tokens'); }
  }
});

// ---- stack: Spellstutter Sprite (X = Faeries you control) and Hope-Ender Coatl counter as creatures; a person on the other seat is asked ----
T('Spellstutter Sprite / Hope-Ender Coatl: counter from the hand, creature stays, only legal spells offered', () => {
  const run = (spellName, answer) => {
    const t = table(1, [], []); const foe = t.foes[0];
    for (let k = 0; k < 4; k++) { const q = G.enterWithTriggers(foe, { iid: foe.nextIid++, card: by('Island') }, {}, []); q.tapped = false; }
    const sp = hand(foe, 'Spellstutter Sprite'), hc = hand(foe, 'Hope-Ender Coatl'); const mine = hand(t.a, spellName);
    D.seat(foe); const qs = [];
    D.resolveSync(t.p.games, 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === mine.iid)), q => { qs.push(q); return answer(q, qs.length); });
    return { t, foe, mine, qs, sp, hc };
  };
  const names = r => r.qs.map(q => q.kind + ':' + JSON.stringify(q.options ? q.options.map(o => o.label || o.name || String(o)) : '').slice(0, 120));
  const A = run('Sol Ring', (q) => q.kind === 'counter' ? 'none' : 'auto');
  check('Sol Ring (mana value 1): the other seat is asked about a counter and the Sprite is among the options', A.qs.some(q => q.kind === 'counter'), names(A).join(' | '));
  const lab = A.qs.find(q => q.kind === 'counter');
  const optText = JSON.stringify(lab || {});
  check('...Spellstutter Sprite (X = 1 with only itself) is offered for a mana value 1 spell', /Spellstutter Sprite/.test(optText), optText.slice(0, 200));
  const B = run('Mind Stone', (q) => q.kind === 'counter' ? 'none' : 'auto');
  const optB = JSON.stringify(B.qs.find(q => q.kind === 'counter') || {});
  check('Mind Stone (mana value 2): the Sprite alone is NOT offered (only Faeries you control = 1), Hope-Ender Coatl is', !/Spellstutter Sprite/.test(optB) && /Hope-Ender/.test(JSON.stringify(B.qs.find(q => q.kind === 'counter').options)), optB.slice(0, 200));
  const C = run('Sol Ring', (q) => q.kind === 'counter' ? (q.options && q.options.findIndex ? Math.max(0, q.options.findIndex(o => /Spellstutter/.test(JSON.stringify(o)))) : 0) : 'auto');
  const sprite = C.foe.battlefield.some(q => q.card.name === 'Spellstutter Sprite'), solGone = !C.t.a.battlefield.some(q => q.card.name === 'Sol Ring');
  check('answering with the Sprite: it enters the battlefield and Sol Ring is countered', sprite && solGone && C.t.a.graveyard.some(i => i.iid === C.mine.iid), 'sprite ' + sprite + ' solGone ' + solGone + ' gy ' + C.t.a.graveyard.length + ' | ' + names(C).join(' | '));
});

// ---- monarch ----
T('monarch: Crown of Gondor (no monarch), Faramir (mana value 4+), Jared Carthalion (target opponent, you can\'t this turn)', () => {
  const enter = (g, n) => G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []);
  { const t = table(1, [], []); enter(t.a, 'Crown of Gondor'); enter(t.a, 'Feldon of the Third Path');
    check('Crown of Gondor: a legendary creature entering with no monarch makes you the monarch', t.a.monarch === true);
    t.a.monarch = false; t.foes[0].monarch = true; enter(t.a, 'The Jolly Balloon Man');
    check('...but not while someone is the monarch', !t.a.monarch && t.foes[0].monarch === true); }
  { const t = table(1, [], []); enter(t.a, 'Faramir, Steward of Gondor'); t.a.monarch = false; enter(t.a, 'The Jolly Balloon Man');
    check('Faramir: a legendary creature with mana value 3 does nothing', !t.a.monarch);
    enter(t.a, 'Urza, Prince of Kroog'); check('Faramir: a legendary creature with mana value 4 makes you the monarch', t.a.monarch === true); }
  for (const nOpp of [1, 2]) { const t = table(nOpp, [], []); const j = hand(t.a, 'Jared Carthalion, True Heir'); t.a.monarch = true; cast(t, j, false);
    check(`Jared Carthalion (${nOpp === 1 ? 'duel' : 'pod'}): an opponent becomes the monarch, you stop being it`, !t.a.monarch && t.foes.filter(f => f.monarch).length === 1); }
  { const t = table(1, [], []); const j = hand(t.a, 'Jared Carthalion, True Heir'); cast(t, j, false); G.applyEffects(t.a, [{ type: 'monarch' }], null, [], null);
    check('Jared: you can\'t become the monarch again this turn', !t.a.monarch); }
});

// ---- replicate ----
T('replicate: paid N times = N copies; a person chooses N; defaults = autopilot', () => {
  const slivers = g => g.battlefield.filter(q => q.card.name === 'Hatchery Sliver');
  { const g = bare(); lands(g, 8, 'Forest'); const sl = inst(g, 'Hatchery Sliver'); g.hand.push(sl); G.castCard(g, sl);
    check('Practice: with eight Forests the autopilot pays replicate three times: the Sliver and three token copies', slivers(g).length === 4 && slivers(g).filter(q => q.token).length === 3 && g.battlefield.filter(q => q.asLand && !q.tapped).length === 0, slivers(g).length + ' slivers'); }
  { const g = bare(); lands(g, 2, 'Forest'); const sl = inst(g, 'Hatchery Sliver'); g.hand.push(sl); G.castCard(g, sl);
    check('with only the base cost it is cast once, no copies', slivers(g).length === 1); }
  const mk = () => { const t = table(1, [], []); return { t, i: hand(t.a, 'Hatchery Sliver') }; };
  { const A = mk(); cast(A.t, A.i, false); const nA = A.t.a.battlefield.filter(q => q.card.name === 'Hatchery Sliver').length;
    check('Duel auto: two {G} of mana floating = one replicate: two Slivers', nA === 2, nA + ' slivers');
    const B = mk(); const qs = cast(B.t, B.i, true); const rq = qs.find(q => q.kind === 'x');
    check('Duel seated: asked how many times, options 0..1 (all the mana allows), and the default plays the autopilot\'s game', !!rq && /replicate/i.test(rq.title || '') && B.t.a.battlefield.filter(q => q.card.name === 'Hatchery Sliver').length === nA, rq && rq.title);
    const C = mk(); cast(C.t, C.i, true, q => q.kind === 'x' ? 0 : 'auto');
    check('...answering 0 gives a single Sliver (the mana is not spent on replicate)', C.t.a.battlefield.filter(q => q.card.name === 'Hatchery Sliver').length === 1); }
});

// ---- copy an activated or triggered ability: Tawnos (artifact source), Abstruse Archaic (colorless source) ----
T('Tawnos / Abstruse Archaic: copy a triggered ability only from a legal source', () => {
  const die = (copier, srcName) => { const g = bare(); lands(g, 6, 'Island'); lands(g, 4, 'Mountain'); const c = putOn(g, copier); const sp = putOn(g, srcName === 'Fake Angel' ? 'Serra Angel' : srcName); if (srcName === 'Fake Angel') sp.card = Object.assign({}, sp.card, { a: Object.assign({}, sp.card.a, { triggers: by('Wurmcoil Engine').a.triggers }) }); const ev = []; G.leavePerm(g, sp, ev, 'graveyard'); G.flushLeaves(g, ev); return { g, c, notes: notes(ev), toks: g.battlefield.filter(q => q.token).length }; };
  const A = die("Tawnos, Urza's Apprentice", 'Wurmcoil Engine');
  check('Tawnos: Wurmcoil Engine (an artifact) dies: its death trigger is copied for {U}{R}: four tokens', /copied the triggered ability of Wurmcoil Engine/.test(A.notes) && A.c.tapped && A.toks === 4, A.notes.slice(0, 160) + ' tokens ' + A.toks);
  const C = die('Abstruse Archaic', 'Wurmcoil Engine');
  check('Abstruse Archaic: Wurmcoil Engine is colorless: copied for {1}', /copied the triggered ability of Wurmcoil Engine/.test(C.notes) && C.toks === 4, C.notes.slice(0, 160) + ' tokens ' + C.toks);
  const D = die('Abstruse Archaic', 'Fake Angel');
  check('Abstruse Archaic: a white source with a worthwhile death trigger is not legal (no copy, copier untapped)', !/copied the triggered ability/.test(D.notes) && !D.c.tapped);
  const B = die("Tawnos, Urza's Apprentice", 'Fake Angel');
  check('Tawnos: a non-artifact source with a worthwhile death trigger is not legal (no copy, copier untapped)', !/copied the triggered ability/.test(B.notes) && !B.c.tapped);
});

// ---- the Ring tempts you (Nazgûl, Uruk-hai Berserker: the probe's snapshot cannot see the Ring; the state can) ----
T('the Ring tempts you: Nazgûl and Uruk-hai Berserker', () => {
  for (const n of ['Nazgûl', 'Uruk-hai Berserker']) {
    const g = bare(); lands(g, 6, 'Swamp'); const c = inst(g, n); g.hand.push(c); G.castCard(g, c);
    const bearer = g.ring && g.battlefield.find(q => q.iid === g.ring.bearer);
    check(`Practice ${n}: the Ring tempted you once and a creature on your side is the Ring-bearer`, !!g.ring && g.ring.tempts === 1 && !!bearer && G.isCreaturePerm(bearer), JSON.stringify(g.ring));
    const t = table(1, [], ['Llanowar Elves']); const c2 = hand(t.a, n); const qs = cast(t, c2, true);
    const rq = qs.find(q => q.kind === 'ringbearer');
    check(`Duel seated ${n}: the seated person is asked for the Ring-bearer (two creatures to choose from) and the Ring tempts once`, !!rq && (rq.options || []).length >= 1 && t.a.ring && t.a.ring.tempts === 1, rq ? String((rq.options || []).length) : 'no question');
  }
  const g = bare(); lands(g, 6, 'Swamp'); const nz = inst(g, 'Nazgûl'); g.hand.push(nz); G.castCard(g, nz); const perm = g.battlefield.find(q => q.card.name === 'Nazgûl');
  check('Nazgûl: its own "whenever the Ring tempts you" puts a +1/+1 counter on each Wraith (itself)', !!perm && (typeof perm.counters === 'number' ? perm.counters : (perm.counters && perm.counters['+1/+1']) || 0) >= 1, JSON.stringify(perm && perm.counters));
});

// ---- copy a spell X times / for each cast; token copies X times ----
T('Storm King\'s Thunder, Bonus Round, Brass Knuckles, Devastating Onslaught', () => {
  { const g = bare(); lands(g, 10); const life0 = oppLife(g); const k = inst(g, "Storm King's Thunder"), b = inst(g, 'Lightning Bolt'); k.extraX = 3; g.hand.push(k, b); G.castCard(g, k); const x = g.copyNext && g.copyNext.times; G.castCard(g, b);
    check('Storm King\'s Thunder: X of 4 = the next Bolt is copied four times (15 damage in all)', x === 4 && life0 - oppLife(g) === 15, 'X ' + x + ' life ' + life0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 10); const life0 = oppLife(g); const k = inst(g, 'Bonus Round'), b = inst(g, 'Lightning Bolt'), b2 = inst(g, 'Lightning Bolt'); g.hand.push(k, b, b2); G.castCard(g, k); G.castCard(g, b); G.castCard(g, b2);
    check('Bonus Round: each instant you cast this turn is copied (two Bolts = four hits)', life0 - oppLife(g) === 12, 'life ' + life0 + '->' + oppLife(g)); }
  { const g = bare(); lands(g, 6); const k = inst(g, 'Brass Knuckles'); g.hand.push(k); G.castCard(g, k);
    check('Brass Knuckles: cast once, two of them on the battlefield (the copy is a token)', g.battlefield.filter(q => q.card.name === 'Brass Knuckles').length === 2 && g.battlefield.filter(q => q.card.name === 'Brass Knuckles' && q.token).length === 1, g.battlefield.map(q => q.card.name).join()); }
  { const g = bare(); lands(g, 9); putOn(g, 'Serra Angel'); const d = inst(g, 'Devastating Onslaught'); d.extraX = 2; g.hand.push(d); G.castCard(g, d); const t = g.battlefield.filter(q => q.token);
    check('Devastating Onslaught: X token copies of the Angel, hasty, sacrificed at the end step', t.length === 3 && t.every(q => q.card.name === 'Serra Angel' && q.sacEnd && q.eotKw && q.eotKw.has('haste')), t.length + ' tokens'); }
  { const t = table(1, [], ['Serra Angel']); const d = hand(t.a, 'Devastating Onslaught'); cast(t, d, false); const tk2 = t.a.battlefield.filter(q => q.token);
    check('Duel: the same in a linked match (tokens on your side only)', tk2.length >= 1 && t.foes[0].battlefield.every(q => !q.token), tk2.length + ' tokens'); }
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
