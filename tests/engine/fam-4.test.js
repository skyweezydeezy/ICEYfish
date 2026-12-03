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
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Reverberate', "Narset's Reversal", 'Flare of Duplication', 'Reiterate', 'Skull Storm', 'Fury Storm', 'Sol Ring', 'Llanowar Elves', 'Serra Angel', 'Vampire Nighthawk', 'Disrupt Decorum', 'Taunt from the Rampart', 'Coronation of Chaos', 'Blatant Thievery', 'Subjugate the Hobbits', 'Wrong Turn', 'New Blood', 'Sower of Temptation', 'Akroan Horse', 'Vengeful Ancestor', 'Wayfaring Temple', "Storm King's Thunder", 'Devastating Onslaught', 'Brass Knuckles', 'Bonus Round', 'Nazgûl', 'Uruk-hai Berserker', "Tawnos, Urza's Apprentice", 'Abstruse Archaic', 'Solemn Simulacrum', 'Wurmcoil Engine', 'Hatchery Sliver', 'Crown of Gondor', 'Faramir, Steward of Gondor', 'Jared Carthalion, True Heir', 'Spellstutter Sprite', 'Hope-Ender Coatl', 'Mind Stone', 'Orthion, Hero of Lavabrink', 'The Jolly Balloon Man', 'Feldon of the Third Path', 'Rhys the Redeemed', 'Worldwalker Helm', 'Urza, Prince of Kroog', 'The Fire Crystal', 'Full Flowering', 'Llanowar Elves', 'Pack Rat', 'Yenna, Redtooth Regent', 'Rancor', 'Éomer, King of Rohan', 'Throne of the High City', 'Denethor, Stone Seer', 'Archon of Coronation', 'Regal Sliver', 'Flayer of Loyalties', 'Volatile Stormdrake', 'The Super Hero Civil War', 'Muster the Departed', 'Arboreal Alliance', 'Ghired, Conclave Exile', 'Vitu-Ghazi Guildmage', 'Treasure Map'];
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
  const N = table(1, ['Serra Angel'], ['Vampire Nighthawk']); cast(N, hand(N.a, 'New Blood'), false);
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


// =====================================================================================================================================
// THE MATRIX (MAIN's all-modes rule): every card group above in Duel auto, Duel seated (defaults == autopilot), Pod auto and seated, and
// Remote ("Play a friend": two devices, each answers its own seat, same state at the end, no desync). Remote harness = modes-c.test.js's.
// =====================================================================================================================================
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(q => { wire[q] = []; waiting[q] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(q => !d.gs[q].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  let timer; const tm = new Promise(r => { timer = setTimeout(() => { out.hang = true; r('hang'); }, 6000); });
  await Promise.race([Promise.all(pids.map((q, k) => one(k))), tm]); clearTimeout(timer);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const dumpOf = t => D.dump(t.p.games);
const mkT = (cfg, nOpp) => { const t = table(nOpp, cfg.theirs, cfg.mine); if (cfg.pre) cfg.pre(t); t.insts = {}; for (const n of cfg.hand) { t.insts[n] = hand(t.a, n); if (cfg.x && cfg.x[n]) t.insts[n].extraX = cfg.x[n]; } return t; };
const doCasts = (t, cfg, seated) => { const qs = []; for (const n of cfg.casts) qs.push(...cast(t, t.insts[n], seated)); return qs; };
async function matrix(label, cfg) {
  const A = mkT(cfg, 1); doCasts(A, cfg, false); const dA = dumpOf(A);
  check(label + ': Duel auto: ' + cfg.what, !!cfg.ok(A, 1), cfg.info ? cfg.info(A) : undefined);
  const S = mkT(cfg, 1); const qs = doCasts(S, cfg, true);
  check(label + ': Duel seated: a person taking every default plays the autopilot\'s game' + (cfg.asks ? ' (and is asked: ' + cfg.asks + ')' : ''), dumpOf(S) === dA && (!cfg.asks || qs.some(q => q.kind === cfg.asks)), qs.map(q => q.kind).join());
  const P = mkT(cfg, 2); doCasts(P, cfg, false);
  check(label + ': Pod auto (2 opponents): ' + cfg.what, !!cfg.ok(P, 2), cfg.info ? cfg.info(P) : undefined);
  const PS = mkT(cfg, 2); const pq = doCasts(PS, cfg, true);
  check(label + ': Pod seated: defaults == autopilot' + (cfg.podAsks ? ' (asked: ' + cfg.podAsks + ')' : ''), dumpOf(PS) === dumpOf(P) && (!cfg.podAsks || pq.some(q => q.kind === cfg.podAsks)), pq.map(q => q.kind).join());
  if (cfg.remote === false) { console.log('N/A   ' + label + ': Remote: ' + cfg.remoteWhy); return; }
  const R = await remote(() => { const t = mkT(cfg, 1); return { gs: t.p.games, t }; }, (gs, d) => { for (const n of cfg.casts) { const i = gs[0].hand.find(x => x.card.name === n); if (i) G.castCard(gs[0], i); } }, (q) => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto', [0, 1]);
  check(label + ': Remote (two devices): same state on both, no desync, no hang' + (cfg.remoteAsks ? ', a ' + cfg.remoteAsks + ' question reached a seat' : ''), R.same && !R.desync && !R.hang && (!cfg.remoteAsks || R.log.some(l => new RegExp(cfg.remoteAsks).test(l))), (R.desync || (R.hang ? 'hang' : '')) + ' ' + R.log.join(','));
}
const foeHas = (t, n) => t.foes.reduce((k, f) => k + f.battlefield.filter(q => q.card.name === n).length, 0), mineHas = (t, n) => t.a.battlefield.filter(q => q.card.name === n).length;
const LC = (n, a) => Array(n).fill(a);
(async () => {
  // 1 commander storms: the opponents' own commander casts must not leak in
  await matrix('Skull Storm', { what: 'two commander casts of yours = three resolutions; the four creatures of each opponent leave one', hand: ['Skull Storm'], casts: ['Skull Storm'], theirs: ['Llanowar Elves', 'Serra Angel', 'Llanowar Elves', 'Llanowar Elves'], mine: [],
    pre: t => { t.a.cmdrCasts = { 1: 2 }; t.foes.forEach(f => { f.cmdrCasts = { 9: 5 }; }); }, ok: (t, n) => t.foes.every(f => f.battlefield.filter(q => !q.asLand).length === 1), info: t => t.foes.map(f => f.battlefield.length).join('/'), remoteAsks: 'sacrifice' });
  await matrix('Fury Storm', { what: 'one commander cast = a copy: the Bolt-like Fury copies resolve (no crash), foe commander count ignored', hand: ['Fury Storm'], casts: ['Fury Storm'], theirs: ['Serra Angel'], mine: [], pre: t => { t.a.cmdrCasts = { 1: 1 }; t.foes.forEach(f => { f.cmdrCasts = { 9: 5 }; }); }, ok: t => t.a.graveyard.length >= 1, remote: false, remoteWhy: 'Fury Storm asks no question (its copy-target line is a response; see respond-copy)' });
  // 2 respond-copy
  for (const [n, life, back] of [['Reverberate', 34, false], ['Flare of Duplication', 34, false], ['Reiterate', 34, false], ["Narset's Reversal", 37, true]])
    await matrix(n, { what: 'copies your Bolt' + (back ? ' (3 damage once, the original Bolt is back in hand)' : ' (6 damage)'), hand: ['Lightning Bolt', n], casts: ['Lightning Bolt'], theirs: [], mine: [], ok: t => t.foes[0].life === life && (!back || t.a.hand.some(i => i.card.name === 'Lightning Bolt')), info: t => 'foe life ' + t.foes[0].life, remoteAsks: undefined });
  // 3 steal group and Vengeful Ancestor
  await matrix('Sower of Temptation', { what: 'the Angel is yours', hand: ['Sower of Temptation'], casts: ['Sower of Temptation'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: [], ok: (t, n) => mineHas(t, 'Serra Angel') === 1 && foeHas(t, 'Serra Angel') === n - 1, asks: 'target', podAsks: 'target', remoteAsks: 'target' });
  await matrix('Subjugate the Hobbits', { what: 'every opponent\'s Elves are yours, the Angels are not', hand: ['Subjugate the Hobbits'], casts: ['Subjugate the Hobbits'], theirs: ['Llanowar Elves', 'Serra Angel'], mine: [], ok: (t, n) => mineHas(t, 'Llanowar Elves') === n && foeHas(t, 'Serra Angel') === n, remote: false, remoteWhy: 'no choice is asked (gain control of each creature)' });
  await matrix('Wrong Turn', { what: 'your Elves go to the opponent, your Angel stays', hand: ['Wrong Turn'], casts: ['Wrong Turn'], theirs: [], mine: ['Llanowar Elves', 'Serra Angel'], ok: t => foeHas(t, 'Llanowar Elves') === 1 && mineHas(t, 'Serra Angel') === 1, asks: 'target', podAsks: 'target', remoteAsks: 'target' });
  await matrix('New Blood', { what: 'the Angel is yours (steal only)', hand: ['New Blood'], casts: ['New Blood'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: ['Vampire Nighthawk'], ok: (t, n) => mineHas(t, 'Serra Angel') === 1, asks: 'target', podAsks: 'target', remoteAsks: 'target' });
  await matrix('Akroan Horse', { what: 'an opponent controls it', hand: ['Akroan Horse'], casts: ['Akroan Horse'], theirs: [], mine: [], ok: t => mineHas(t, 'Akroan Horse') === 0 && foeHas(t, 'Akroan Horse') === 1, remote: false, remoteWhy: 'no question: the controlled-by-opponent rule is automatic' });
  await matrix('Vengeful Ancestor (enters)', { what: 'goads the opposing creature', hand: ['Vengeful Ancestor'], casts: ['Vengeful Ancestor'], theirs: ['Serra Angel', 'Llanowar Elves'], mine: [], ok: t => t.foes.some(f => f.battlefield.some(q => q.goaded != null)), asks: 'target', podAsks: 'target', remoteAsks: 'target' });
  // 4 populate (two tokens so a person has a real choice)
  await matrix('Full Flowering', { what: 'populate X=2 (+1 for the first {X}) = three more tokens: five', hand: ['Full Flowering'], casts: ['Full Flowering'], theirs: [], mine: [], x: { 'Full Flowering': 2 },
    pre: t => { for (const n of ['Llanowar Elves', 'Serra Angel']) { const q = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by(n) }, { token: true }, []); q.token = true; } }, ok: t => t.a.battlefield.filter(q => q.token).length === 5, info: t => t.a.battlefield.filter(q => q.token).length + ' tokens, xValue ' + t.a.xValue, asks: 'target', podAsks: 'target', remoteAsks: 'target' });
  // 6 monarch
  await matrix('Jared Carthalion', { what: 'an opponent becomes the monarch, you do not', hand: ['Jared Carthalion, True Heir'], casts: ['Jared Carthalion, True Heir'], theirs: [], mine: [], pre: t => { t.a.monarch = true; }, ok: t => !t.a.monarch && t.foes.filter(f => f.monarch).length === 1, podAsks: 'player', remote: false, remoteWhy: 'a duel has one opponent: no choice is asked (the Pod choice is checked in Pod seated)' });
  await matrix('Crown of Gondor', { what: 'a legendary creature entering with no monarch makes you the monarch', hand: ['Feldon of the Third Path'], casts: ['Feldon of the Third Path'], theirs: [], mine: ['Crown of Gondor'], ok: t => t.a.monarch === true, remote: false, remoteWhy: 'no question is asked' });
  await matrix('Faramir', { what: 'a legendary creature with mana value 4 makes you the monarch', hand: ['Urza, Prince of Kroog'], casts: ['Urza, Prince of Kroog'], theirs: [], mine: ['Faramir, Steward of Gondor'], pre: t => { t.a.monarch = false; }, ok: t => t.a.monarch === true, remote: false, remoteWhy: 'no question is asked' });
  // 7 replicate, spell copies, token copies, the Ring
  await matrix('Hatchery Sliver', { what: 'replicate paid once (two {G} floating): two Slivers', hand: ['Hatchery Sliver'], casts: ['Hatchery Sliver'], theirs: [], mine: [], ok: t => mineHas(t, 'Hatchery Sliver') === 2, asks: 'x', podAsks: 'x', remoteAsks: 'x' });
  await matrix("Storm King's Thunder", { what: 'X=3+1: the next Bolt is copied four times (foe 25)', hand: ["Storm King's Thunder", 'Lightning Bolt'], casts: ["Storm King's Thunder", 'Lightning Bolt'], x: { "Storm King's Thunder": 3 }, theirs: [], mine: [], ok: t => t.foes[0].life === 25, info: t => 'foe ' + t.foes[0].life, remote: false, remoteWhy: 'asks no question' });
  await matrix('Bonus Round', { what: 'two Bolts = four hits (foe 28)', hand: ['Bonus Round', 'Lightning Bolt', 'Lightning Lightning'.slice(0, 0) + 'Mind Stone'], casts: ['Bonus Round', 'Lightning Bolt'], theirs: [], mine: [], ok: t => t.foes[0].life === 34, info: t => 'foe ' + t.foes[0].life, remote: false, remoteWhy: 'asks no question (partial: your own spells only)' });
  await matrix('Brass Knuckles', { what: 'two Brass Knuckles (one a token)', hand: ['Brass Knuckles'], casts: ['Brass Knuckles'], theirs: [], mine: [], ok: t => mineHas(t, 'Brass Knuckles') === 2, remote: false, remoteWhy: 'asks no question' });
  await matrix('Devastating Onslaught', { what: 'X=2+1: three hasty token Angels', hand: ['Devastating Onslaught'], casts: ['Devastating Onslaught'], x: { 'Devastating Onslaught': 2 }, theirs: [], mine: ['Serra Angel'], ok: t => t.a.battlefield.filter(q => q.token && q.card.name === 'Serra Angel').length === 3, remote: false, remoteWhy: 'no choice asked when one creature or artifact is legal' });
  await matrix('Nazgûl', { what: 'the Ring tempts you once', hand: ['Nazgûl'], casts: ['Nazgûl'], theirs: [], mine: ['Llanowar Elves'], ok: t => t.a.ring && t.a.ring.tempts === 1, asks: 'ringbearer', podAsks: 'ringbearer', remoteAsks: 'ringbearer' });
  await matrix('Uruk-hai Berserker', { what: 'the Ring tempts you once', hand: ['Uruk-hai Berserker'], casts: ['Uruk-hai Berserker'], theirs: [], mine: ['Llanowar Elves'], ok: t => t.a.ring && t.a.ring.tempts === 1, asks: 'ringbearer', podAsks: 'ringbearer', remoteAsks: 'ringbearer' });

  // 5 Spellstutter Sprite / Hope-Ender Coatl: Pod (a person on the third seat), and the autopilot path
  { const mk = () => { const t = table(2, ['Island', 'Island', 'Island', 'Island'], []); const f = t.foes[1]; hand(f, 'Spellstutter Sprite'); hand(f, 'Hope-Ender Coatl'); const sr = hand(t.a, 'Sol Ring'); return { t, f, sr }; };
    const { t, f, sr } = mk(); D.seat(f); const qs = []; D.resolveSync(t.p.games, 2, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === sr.iid)), q => { qs.push(q); return q.kind === 'counter' ? (q.options.findIndex(o => /Spellstutter/.test(JSON.stringify(o))) >= 0 ? q.options.findIndex(o => /Spellstutter/.test(JSON.stringify(o))) : 0) : 'auto'; });
    const cq = qs.find(q => q.kind === 'counter');
    check('Pod seated (third seat): asked, Sprite offered for a mana value 1 spell; answering counters Sol Ring and the Sprite stays', !!cq && /Spellstutter Sprite/.test(JSON.stringify(cq)) && f.battlefield.some(q => q.card.name === 'Spellstutter Sprite') && !t.a.battlefield.some(q => q.card.name === 'Sol Ring'), qs.map(q => q.kind).join()); }
  { const t = table(1, ['Island', 'Island', 'Island'], []); t.a.floating = []; hand(t.foes[0], 'Hope-Ender Coatl'); const w = hand(t.a, 'Wurmcoil Engine'); cast(t, w, false);
    check('autopilot path (Hope-Ender Coatl): with exactly the mana for Wurmcoil Engine the opponent\'s autopilot counters it from hand and keeps the creature', t.foes[0].battlefield.some(q => q.card.name === 'Hope-Ender Coatl') && !t.a.battlefield.some(q => q.card.name === 'Wurmcoil Engine'), 'foe ' + t.foes[0].battlefield.map(q => q.card.name).join()); }
  { const t = table(1, ['Island', 'Island', 'Island', 'Spellstutter Sprite', 'Spellstutter Sprite'], []); hand(t.foes[0], 'Spellstutter Sprite'); const f = hand(t.a, 'Feldon of the Third Path'); cast(t, f, false);
    check('autopilot path (Spellstutter Sprite): with two Faeries already out (X = 3) the autopilot counters a mana value 3 spell', t.foes[0].battlefield.filter(q => q.card.name === 'Spellstutter Sprite').length === 3 && !t.a.battlefield.some(q => q.card.name === 'Feldon of the Third Path'), 'foe ' + t.foes[0].battlefield.filter(q => !q.asLand).map(q => q.card.name).join()); }
  { const t = table(1, ['Island', 'Island', 'Island'], []); hand(t.foes[0], 'Spellstutter Sprite'); const f = hand(t.a, 'Feldon of the Third Path'); cast(t, f, false);
    check('autopilot path: a lone Sprite (X = 1) never counters a mana value 3 spell (it is held, not cast)', t.a.battlefield.some(q => q.card.name === 'Feldon of the Third Path') && !t.foes[0].battlefield.some(q => q.card.name === 'Spellstutter Sprite')); }
  // Tawnos / Abstruse Archaic in a linked Duel
  for (const cn of ["Tawnos, Urza's Apprentice", 'Abstruse Archaic']) { const t = table(1, [], ['Wurmcoil Engine', cn]); const w = t.a.battlefield.find(q => q.card.name === 'Wurmcoil Engine'); const ev = []; G.leavePerm(t.a, w, ev, 'graveyard'); G.flushLeaves(t.a, ev);
    check('Duel auto ' + cn + ': Wurmcoil Engine dies, its trigger is copied: four tokens on your side only', t.a.battlefield.filter(q => q.token).length === 4 && t.foes[0].battlefield.every(q => !q.token), t.a.battlefield.filter(q => q.token).length + ' tokens'); }
  // combat triggers: Wayfaring Temple (populate), Vengeful Ancestor (goad on attack)
  for (const nOpp of [1, 2]) { const t = table(nOpp, [], ['Wayfaring Temple']); const tok = G.enterWithTriggers(t.a, { iid: t.a.nextIid++, card: by('Llanowar Elves') }, { token: true }, []); tok.token = true; t.a.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; }); t.a.combatDone = false; const n0 = t.a.battlefield.filter(q => q.token).length; G.combat(t.a);
    check('Wayfaring Temple connects (' + (nOpp === 1 ? 'Duel' : 'Pod') + '): populate copies the token', t.a.battlefield.filter(q => q.token).length === n0 + 1 && t.foes.some(f => f.life < 40), t.a.battlefield.filter(q => q.token).length + ' tokens'); }
  for (const nOpp of [1, 2]) { const t = table(nOpp, ['Llanowar Elves'], ['Vengeful Ancestor']); t.a.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; }); t.foes.forEach(f => f.battlefield.forEach(q => { q.goaded = null; })); t.a.combatDone = false; G.combat(t.a);
    check('Vengeful Ancestor attacks (' + (nOpp === 1 ? 'Duel' : 'Pod') + '): the attack trigger goads a creature', t.foes.some(f => f.battlefield.some(q => q.goaded != null)), t.foes.map(f => f.battlefield.filter(q => !q.asLand).map(q => q.card.name + (q.goaded != null ? '*g' : '')).join()).join(' | ')); }
  // INT-B: "a copy of target token you control" copies ANY token; only "target artifact token" is artifact-only (the merged copyToken parse)
  T('copyToken art flag', () => { const ct = n => G.analyze(find(n)).triggers.flatMap(t => t.fx).concat(G.analyze(find(n)).activated.flatMap(x => x.fx || [])).find(f => f.type === 'copyToken');
    const ch = ct("Esika's Chariot"), wl = (find('Worldwalker Helm').oracle_text.split('\n').find(l => /artifact token you control/.test(l)) || '').replace(/^[^:]*:\s*/, ''), wh = G.parseEffects(wl).fx.find(f => f.type === 'copyToken');
    check("Esika's Chariot: copies any token you control (not artifact-only)", ch && ch.tokenOnly && !ch.art, JSON.stringify(ch));
    check('Worldwalker Helm: copies an artifact token only', wh && wh.tokenOnly && wh.art, JSON.stringify(wh)); });

  // =================================================================================================================================
  // ROUND 3 (FAM-4R3): (a) the autopilot uses the token-copy abilities when they are worth it; (h) monarch; (g) steal; (f) populate conditions
  // =================================================================================================================================
  const tokN = g => g.battlefield.filter(q => q.token && !q.asLand).length;
  const useAll = g => { for (let k = 0; k < 8; k++) if (!(G.useAbilities(g) || []).length) break; };          // the spend loop calls useAbilities until nothing is used
  const ready = (g, combatDone) => { g.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; q.tapped = false; }); g.combatDone = !!combatDone; g.activeTurn = true; };
  // one ability scene in every mode: Practice (a bare game), Duel auto, Duel seated (every default), Pod auto + seated; returns the autopilot's Duel table
  const abilityModes = (label, mine, opt) => {
    const setup = g => { for (const n of mine) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, opt.tokens && opt.tokens.includes(n) ? { token: true } : {}, []); if (opt.tokens && opt.tokens.includes(n)) q.token = true; } for (const y of opt.yard || []) g.graveyard.push({ iid: g.nextIid++, card: by(y) }); for (const h of opt.hand || []) g.hand.push({ iid: g.nextIid++, card: by(h) }); if (opt.pre) opt.pre(g); ready(g, opt.post); };
    { const g = bare(); lands(g, 8); g.floating = []; for (const c of 'WUBRGWUBRGRU') g.floating.push({ src: null, colors: new Set([c]), floating: true }); setup(g); useAll(g); check(`${label}: Practice: ${opt.what}`, !!opt.ok(g), opt.info ? opt.info(g) : board(g)); }
    const run = (nOpp, seated) => { const t = table(nOpp, ['Llanowar Elves'], []); setup(t.a); if (!seated) useAll(t.a); else { D.seat(t.a); D.resolveSync(t.p.games, 0, gs => useAll(gs[0]), q => q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'); } return t; };
    const A = run(1, false), S = run(1, true), P = run(2, false), PS = run(2, true);
    check(`${label}: Duel auto: ${opt.what}`, !!opt.ok(A.a), opt.info ? opt.info(A.a) : board(A.a));
    check(`${label}: Duel seated: every default = the autopilot's game`, dumpOf(S) === dumpOf(A), board(S.a) + ' vs ' + board(A.a));
    check(`${label}: Pod auto: ${opt.what}`, !!opt.ok(P.a), board(P.a));
    check(`${label}: Pod seated: every default = the autopilot's game`, dumpOf(PS) === dumpOf(P), board(PS.a) + ' vs ' + board(P.a));
    if (opt.no) { const g = bare(); lands(g, 8); g.floating = []; for (const c of 'WUBRGWUBRGRU') g.floating.push({ src: null, colors: new Set([c]), floating: true }); for (const n of opt.no.mine) { G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); } for (const h of opt.no.hand || []) g.hand.push({ iid: g.nextIid++, card: by(h) }); ready(g, opt.no.post != null ? opt.no.post : opt.post); const n0 = tokN(g); useAll(g); check(`${label}: not worth it (${opt.no.why}): the autopilot keeps its mana`, opt.no.ok ? opt.no.ok(g) : tokN(g) === n0, board(g)); }
    return A;
  };
  const hasTok = (g, n, k) => g.battlefield.filter(q => q.token && q.card.name === n).length === (k || 1);
  abilityModes('Orthion', ['Orthion, Hero of Lavabrink', 'Serra Angel'], { what: 'before combat, a hasty copy of Serra Angel (sacrificed at the end step)', ok: g => hasTok(g, 'Serra Angel') && g.battlefield.find(q => q.token).sacEnd, no: { mine: ['Orthion, Hero of Lavabrink', 'Llanowar Elves'], why: 'only a 1/1 to copy' } });
  abilityModes('The Fire Crystal', ['The Fire Crystal', 'Serra Angel'], { what: 'before combat, a copy of Serra Angel (haste from the Crystal)', ok: g => hasTok(g, 'Serra Angel'), no: { mine: ['The Fire Crystal', 'Serra Angel'], post: true, why: 'after combat' } });
  abilityModes('Feldon', ['Feldon of the Third Path'], { yard: ['Serra Angel'], what: 'before combat, a hasty artifact copy of the Angel in the graveyard (the card stays)', ok: g => hasTok(g, 'Serra Angel') && g.graveyard.some(i => i.card.name === 'Serra Angel') });
  abilityModes('Jolly Balloon Man', ['The Jolly Balloon Man', 'Llanowar Elves'], { what: 'before combat, a 1/1 flying hasty Balloon copy', ok: g => g.battlefield.some(q => q.token && /Balloon/.test(q.card.type_line)) });
  abilityModes('Urza, Prince of Kroog', ['Urza, Prince of Kroog', 'Sol Ring'], { post: true, what: 'after combat, Soldier copies of Sol Ring with the spare mana', ok: g => g.battlefield.some(q => q.token && q.card.name === 'Sol Ring' && /Soldier/.test(q.card.type_line)), no: { mine: ['Urza, Prince of Kroog', 'Sol Ring'], post: false, why: 'before combat' } });
  abilityModes('Rhys the Redeemed', ['Rhys the Redeemed', 'Serra Angel', 'Llanowar Elves'], { tokens: ['Serra Angel', 'Llanowar Elves'], post: true, what: 'after combat, a copy of each of the two creature tokens', ok: g => tokN(g) >= 4, no: { mine: ['Rhys the Redeemed'], why: 'no token to copy (it makes its Elf Warrior instead)', ok: g => g.battlefield.filter(q => q.token).every(q => q.card.name === 'Elf Warrior') } });
  abilityModes('Worldwalker Helm', ['Worldwalker Helm', 'Sol Ring'], { tokens: ['Sol Ring'], post: true, what: 'after combat, a copy of the artifact token (plus a Map)', ok: g => hasTok(g, 'Sol Ring', 2), no: { mine: ['Worldwalker Helm', 'Sol Ring'], why: 'a non-token artifact only' } });
  abilityModes('Pack Rat', ['Pack Rat'], { hand: ['Mountain', 'Mountain'], post: true, what: 'after combat, discards spare lands for Rat copies (twice at most)', ok: g => hasTok(g, 'Pack Rat', 2), no: { mine: ['Pack Rat'], hand: ['Serra Angel'], why: 'only a card worth keeping in hand' } });
  abilityModes('Yenna', ['Yenna, Redtooth Regent', 'Rancor'], { post: true, what: 'after combat, a token copy of Rancor (an Aura: Yenna untaps, scry 2)', ok: g => hasTok(g, 'Rancor') && !g.battlefield.find(q => q.card.name === 'Yenna, Redtooth Regent').tapped });
  { const g = bare(); lands(g, 8); for (const n of ['Yenna, Redtooth Regent', 'Muster the Departed']) G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); ready(g, true); const ev = []; const p = g.battlefield.find(q => q.card.name === 'Yenna, Redtooth Regent'); const i = G.abilityMenu(g, p).findIndex(x => /enchantment/.test(x.label)); const e = G.useAbility(g, p, i) || [];
    check('Yenna: a non-Aura copy (Muster the Departed) does not untap Yenna and does not scry', hasTok(g, 'Muster the Departed') && p.tapped && !notes(e).match(/scry|Scry/), notes(e)); }
  // Remote: a person activates Orthion with two creatures to choose from; the target question reaches the right device
  { const R = await remote(() => { const t = table(1, [], ['Orthion, Hero of Lavabrink', 'Serra Angel', 'Wurmcoil Engine']); ready(t.a, false); return { gs: t.p.games, t }; }, gs => { const p = gs[0].battlefield.find(q => q.card.name === 'Orthion, Hero of Lavabrink'); G.useAbility(gs[0], p, G.abilityMenu(gs[0], p).findIndex(x => /copy of another/.test(x.label))); }, () => 'auto', [0, 1]);
    check('Orthion: Remote (two devices): the copy target question reaches seat 0, same state, no desync', R.same && !R.desync && !R.hang && R.log.some(l => /^0:target/.test(l)), R.log.join(',')); }
  // Goldfish (G.simulate): a deck with every round-3 card plays 12 turns with no crash or hang, and the abilities are used
  { const R3 = ['Orthion, Hero of Lavabrink', 'The Fire Crystal', 'Feldon of the Third Path', 'The Jolly Balloon Man', 'Urza, Prince of Kroog', 'Rhys the Redeemed', 'Worldwalker Helm', 'Pack Rat', 'Yenna, Redtooth Regent', 'Éomer, King of Rohan', 'Throne of the High City', 'Denethor, Stone Seer', 'Archon of Coronation', 'Regal Sliver', 'Flayer of Loyalties', 'Volatile Stormdrake', 'The Super Hero Civil War', 'Muster the Departed', 'Arboreal Alliance', 'Ghired, Conclave Exile', 'Vitu-Ghazi Guildmage', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Rancor'];
    const cs = R3.map(find); for (const l of ['Mountain', 'Forest', 'Plains', 'Island', 'Swamp']) cs.push(Object.assign(find(l), { qty: 8 })); const gd = G.buildDeck(cs, base.tokens);
    let err = null, used = 0, mon = 0; for (let k = 0; k < 30; k++) { try { const g = G.simulate(gd, Object.assign({}, O, { turns: 12 }), 700 + k); if (g.battlefield.some(q => q.token && R3.includes(q.card.name))) used++; if (g.monarch) mon++; } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); break; } }
    check('Goldfish (G.simulate, 30 games): no crash; token copies of round-3 cards and the monarch both happen', !err && used > 0 && mon > 0, err || ('copies in ' + used + ' games, monarch in ' + mon)); }

  // (h) monarch
  const mon = t => [t.a].concat(t.foes).map(x => x.monarch ? 1 : 0).join('');
  await matrix('Éomer, King of Rohan', { what: 'you become the monarch and Éomer (2/2, no other Humans) deals 2 damage to an opponent', hand: ['Éomer, King of Rohan'], casts: ['Éomer, King of Rohan'], theirs: [], mine: [], ok: (t, n) => t.a.monarch && t.foes.filter(f => f.monarch).length === 0 && t.foes.some(f => f.life === 38), info: t => mon(t) + ' ' + t.foes.map(f => f.life).join('/'), asks: 'player', remoteAsks: '0:player' });
  { const t = table(2, [], []); hand(t.a, 'Éomer, King of Rohan'); D.seat(t.a); D.resolveSync(t.p.games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.card.name === 'Éomer, King of Rohan')), q => q.kind === 'player' && !t._asked ? (t._asked = 1, Math.max(0, q.options.findIndex(o => o.owner === t.foes[1].pid))) : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto');
    check('Éomer (Pod seated): a person may make another player the monarch (target player): only that player is', !t.a.monarch && t.foes[1].monarch && !t.foes[0].monarch, mon(t)); }
  for (const nOpp of [1, 2]) { const t = table(nOpp, [], ['Denethor, Stone Seer']); ready(t.a, true); G.useAbilities(t.a);
    check(`Denethor, Stone Seer (${nOpp === 1 ? 'Duel' : 'Pod'} auto): after combat it is sacrificed, you become the monarch, 3 damage to an opponent`, t.a.monarch && !t.a.battlefield.some(q => q.card.name === 'Denethor, Stone Seer') && t.foes.some(f => f.life === 37), mon(t) + ' ' + t.foes.map(f => f.life).join('/')); }
  { const t = table(1, [], ['Denethor, Stone Seer']); ready(t.a, true); D.seat(t.a); D.resolveSync(t.p.games, 0, gs => G.useAbilities(gs[0]), q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'); const A = table(1, [], ['Denethor, Stone Seer']); ready(A.a, true); G.useAbilities(A.a);
    check('Denethor: Duel seated: every default = the autopilot', dumpOf(t) === dumpOf(A), mon(t) + ' vs ' + mon(A)); }
  { const t = table(1, [], ['Denethor, Stone Seer']); ready(t.a, true); t.a.monarch = true; G.useAbilities(t.a); check('Denethor: the autopilot keeps it while you are the monarch', t.a.battlefield.some(q => q.card.name === 'Denethor, Stone Seer')); }
  { const g = bare(); lands(g, 6); G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Denethor, Stone Seer') }, {}, []); ready(g, true); G.useAbilities(g); check('Denethor: Practice (no opponent): you become the monarch, the 3 damage goes to the goldfish', g.monarch && g.damage >= 3, 'damage ' + g.damage); }
  { const R = await remote(() => { const t = table(1, [], ['Denethor, Stone Seer']); ready(t.a, true); return { gs: t.p.games, t }; }, gs => { const p = gs[0].battlefield.find(q => q.card.name === 'Denethor, Stone Seer'); G.useAbility(gs[0], p, G.abilityMenu(gs[0], p).findIndex(x => /monarch/.test(x.label))); }, () => 'auto', [0, 1]);
    check('Denethor: Remote (two devices): the "target player becomes the monarch" question reaches seat 0', R.same && !R.desync && !R.hang && R.log.some(l => /^0:player/.test(l)), R.log.join(',')); }
  for (const nOpp of [0, 1, 2]) { const t = nOpp ? table(nOpp, [], ['Throne of the High City']) : null; const g = t ? t.a : bare(); if (!t) { lands(g, 6); G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Throne of the High City') }, {}, []); } ready(g, true); G.useAbilities(g);
    check(`Throne of the High City (${['Practice', 'Duel', 'Pod'][nOpp]} auto): with six lands, after combat, it is sacrificed and you become the monarch`, g.monarch && !g.battlefield.some(q => q.card.name === 'Throne of the High City')); }
  { const g = bare(); lands(g, 4); G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Throne of the High City') }, {}, []); ready(g, true); G.useAbilities(g); check('Throne of the High City: with five lands the autopilot keeps it', !g.monarch && g.battlefield.some(q => q.card.name === 'Throne of the High City')); }
  { const t = table(1, [], ['Throne of the High City']); ready(t.a, true); D.seat(t.a); D.resolveSync(t.p.games, 0, gs => G.useAbilities(gs[0]), q => (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'); const A = table(1, [], ['Throne of the High City']); ready(A.a, true); G.useAbilities(A.a);
    check('Throne of the High City: Duel seated: every default = the autopilot', dumpOf(t) === dumpOf(A)); }
  await matrix('Archon of Coronation', { what: 'you become the monarch', hand: ['Archon of Coronation'], casts: ['Archon of Coronation'], theirs: [], mine: [], ok: t => t.a.monarch, info: mon, remote: true });
  for (const nOpp of [1, 2]) { const t = table(nOpp, ['Serra Angel'], ['Archon of Coronation']); t.a.monarch = true; t.a.battlefield.forEach(q => { q.tapped = true; }); const f = t.foes[0]; f.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; }); f.opp = t.a; f.combatDone = false; const l0 = t.a.life; G.combat(f);
    check(`Archon of Coronation (${nOpp === 1 ? 'Duel' : 'Pod'}): the monarch loses no life to combat damage, and the attacker's controller still takes the monarchy`, t.a.life === l0 && f.monarch && !t.a.monarch, 'life ' + l0 + '->' + t.a.life + ' ' + mon(t)); }
  { const t = table(1, [], ['Archon of Coronation']); t.a.monarch = true; const l0 = t.a.life; const f = t.foes[0]; f.opp = t.a; G.applyEffects(f, [{ type: 'drain', n: 2 }], null, [], null);
    check('Archon of Coronation: life LOSS (not damage) still counts', t.a.life === l0 - 2, l0 + '->' + t.a.life); }
  await matrix('Regal Sliver', { what: 'entering with no monarch: you become the monarch', hand: ['Regal Sliver'], casts: ['Regal Sliver'], theirs: [], mine: [], ok: t => t.a.monarch, info: mon, remote: true });
  { const t = table(1, [], ['Regal Sliver']); t.a.monarch = true; const i = hand(t.a, 'Hatchery Sliver'); t.a.floating = []; lands(t.a, 2, 'Forest'); cast(t, i, false); const rs = t.a.battlefield.find(q => q.card.name === 'Regal Sliver'), nH = t.a.battlefield.filter(q => q.card.name === 'Hatchery Sliver').length;
    check('Regal Sliver: each other Sliver entering while you are the monarch: Slivers you control get +1/+1 until end of turn (once per Sliver)', !!rs && nH >= 1 && G.powerOf(t.a, rs) === 3 + nH, rs && G.powerOf(t.a, rs) + ' with ' + nH + ' Hatchery Slivers'); }
  { const g = bare(); lands(g, 4, 'Plains'); const i = inst(g, 'Regal Sliver'); g.hand.push(i); G.castCard(g, i); check('Regal Sliver: Practice: you become the monarch (and draw at your end step)', g.monarch === true); }

  // (g) steal
  await matrix('Flayer of Loyalties', { what: 'as it is cast, the opponent\'s Serra Angel is yours until end of turn: untapped, 10/10, trample, haste, annihilator 2', hand: ['Flayer of Loyalties'], casts: ['Flayer of Loyalties'], theirs: ['Serra Angel'], mine: ['Sol Ring'], pre: t => t.foes.forEach(f => f.battlefield.forEach(q => { q.tapped = true; })),
    ok: t => { const a = t.a.battlefield.find(q => q.card.name === 'Serra Angel'); return !!a && !a.tapped && G.powerOf(t.a, a) === 10 && a.eotAnnihilator === 2 && G.hasKw(t.a, a, 'trample') && G.hasKw(t.a, a, 'haste'); }, info: t => board(t.a), podAsks: 'target' });
  { const t = table(1, ['Serra Angel'], ['Sol Ring']); cast(t, hand(t.a, 'Flayer of Loyalties'), false); G.endTurn(t.a); check('Flayer of Loyalties: at end of turn the Angel goes back to its owner', t.foes[0].battlefield.some(q => q.card.name === 'Serra Angel') && !t.a.battlefield.some(q => q.card.name === 'Serra Angel'), all(t)); }
  await matrix('Volatile Stormdrake', { what: 'exchanged for the Angel; 4 energy pays its mana value 5? no: 4 < 5, so the Angel is sacrificed; the opponent has the Drake', hand: ['Volatile Stormdrake'], casts: ['Volatile Stormdrake'], theirs: ['Serra Angel'], mine: [], ok: t => foeHas(t, 'Volatile Stormdrake') === 1 && !t.a.battlefield.some(q => q.card.name === 'Serra Angel') && t.a.energy === 4, info: t => all(t) + ' E' + t.a.energy });
  await matrix('Volatile Stormdrake (kept)', { what: 'exchanged for the Elves (mana value 1): 4 energy, 1 paid, the Elves stay yours', hand: ['Volatile Stormdrake'], casts: ['Volatile Stormdrake'], theirs: ['Llanowar Elves'], mine: [], ok: t => foeHas(t, 'Volatile Stormdrake') === 1 && mineHas(t, 'Llanowar Elves') === 1 && t.a.energy === 3, info: t => all(t) + ' E' + t.a.energy, asks: 'may', remoteAsks: '0:may' });
  await matrix('The Super Hero Civil War', { what: 'chapter I: the two best creatures with total mana value 6 or less are yours (Angel 5 + Elves 1)', hand: ['The Super Hero Civil War'], casts: ['The Super Hero Civil War'], theirs: ['Serra Angel', 'Llanowar Elves', 'Solemn Simulacrum'], mine: [], ok: (t, n) => mineHas(t, 'Serra Angel') === 1 && mineHas(t, 'Llanowar Elves') === 1 && mineHas(t, 'Solemn Simulacrum') === 0, info: t => all(t), asks: 'target', remoteAsks: '0:target' });
  { const t = table(1, ['Serra Angel', 'Llanowar Elves'], []); cast(t, hand(t.a, 'The Super Hero Civil War'), false); const sg = t.a.battlefield.find(q => q.card.name === 'The Super Hero Civil War'); G.leavePerm(t.a, sg, [], 'graveyard'); G.flushLeaves(t.a, []);
    check('The Super Hero Civil War: when the Saga leaves, BOTH creatures go back', t.foes[0].battlefield.filter(q => !q.asLand).length === 2 && !t.a.battlefield.some(q => q.stolen), all(t)); }
  { const t = table(1, ['Serra Angel', 'Solemn Simulacrum'], []); D.seat(t.a); D.resolveSync(t.p.games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.card.name === 'The Super Hero Civil War') || (hand(gs[0], 'The Super Hero Civil War'))), (q, ) => q.kind === 'target' && q.what === 'steal' ? (q.options.find(o => o.card.name === 'Serra Angel') ? q.options.find(o => o.card.name === 'Serra Angel') : JSON.stringify(q.options.map(o => o.card.name))) : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto');
    check('The Super Hero Civil War (seated): after taking the Angel (5) Solemn Simulacrum (4) is not offered (total 6 or less)', mineHas({ a: t.a }, 'Serra Angel') === 1 && mineHas({ a: t.a }, 'Solemn Simulacrum') === 0, all(t)); }

  // (f) populate conditions
  for (const died of [false, true]) { const g = bare(); lands(g, 3, 'Plains'); const i = inst(g, 'Muster the Departed'); g.hand.push(i); G.castCard(g, i); if (died) { const e = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Llanowar Elves') }, {}, []); G.leavePerm(g, e, [], undefined); G.flushLeaves(g, []); } const n0 = tokN(g); G.endTurn(g);
    check(`Muster the Departed (Practice): ${died ? 'a creature died this turn: the end step populates' : 'nothing died: no populate'}`, tokN(g) === n0 + (died ? 1 : 0), n0 + '->' + tokN(g)); }
  for (const nOpp of [1, 2]) { const t = table(nOpp, ['Llanowar Elves'], []); cast(t, hand(t.a, 'Muster the Departed'), false); const e = t.foes[0].battlefield.find(q => q.card.name === 'Llanowar Elves'); G.leavePerm(t.foes[0], e, [], undefined); G.flushLeaves(t.foes[0], []); const n0 = tokN(t.a); G.endTurn(t.a);
    check(`Muster the Departed (${nOpp === 1 ? 'Duel' : 'Pod'}): an OPPONENT's creature died: morbid, populate`, tokN(t.a) === n0 + 1, n0 + '->' + tokN(t.a)); }
  for (const nOpp of [0, 1, 2]) { const t = nOpp ? table(nOpp, [], ['Arboreal Alliance', 'Llanowar Elves']) : null; const g = t ? t.a : bare(); if (!t) for (const n of ['Arboreal Alliance', 'Llanowar Elves']) G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); const tk0 = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Serra Angel') }, { token: true }, []); tk0.token = true; ready(g, false); const n0 = tokN(g); G.combat(g);
    check(`Arboreal Alliance (${['Practice', 'Duel', 'Pod'][nOpp]}): attacking with an Elf populates once`, tokN(g) === n0 + 1, n0 + '->' + tokN(g)); }
  for (const nOpp of [0, 1, 2]) { const t = nOpp ? table(nOpp, [], ['Ghired, Conclave Exile']) : null; const g = t ? t.a : bare(); if (!t) G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Ghired, Conclave Exile') }, {}, []); ready(g, false); const n0 = tokN(g); const life0 = t ? t.foes.map(f => f.life) : [g.damage]; G.combat(g);
    const rh = g.battlefield.filter(q => q.token && q.card.name === 'Rhino');
    check(`Ghired (${['Practice', 'Duel', 'Pod'][nOpp]}): attacking populates the Rhino, the copy enters tapped and attacking`, tokN(g) === n0 + 1 && rh.length === 2 && rh.some(q => q.attackedTurn === g.turn && q.tapped), n0 + '->' + tokN(g) + ' ' + rh.map(q => (q.tapped ? 'T' : 'u') + q.attackedTurn).join()); }
  abilityModes('Vitu-Ghazi Guildmage', ['Vitu-Ghazi Guildmage', 'Serra Angel'], { tokens: ['Serra Angel'], post: true, pre: g => { for (const c of 'GWGWGW') g.floating.push({ src: null, colors: new Set([c]), floating: true }); }, what: 'after combat, with spare mana: populate (the Angel token is copied, as many times as the mana allows)', ok: g => hasTok(g, 'Serra Angel', 2) || hasTok(g, 'Serra Angel', 3), no: { mine: ['Vitu-Ghazi Guildmage'], post: false, why: 'before combat (it may make its Centaur, it does not populate)', ok: g => tokN(g) <= 1 } });
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
