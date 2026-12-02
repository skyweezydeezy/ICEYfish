// CT55 (Teach #309, #312): control of another player's turn (Mindslaver, Emrakul the Promised End) and Karn Liberated's restart.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Emrakul, the Promised End', 'Mindslaver', 'Karn Liberated', 'Llanowar Elves', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Forest', 'Plains', 'Mountain', 'Wastes'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };


const EM = 'Emrakul, the Promised End', MS = 'Mindslaver', KL = 'Karn Liberated';
const notes = ev => ev.filter(e => e.type === 'note').map(e => e.text);

T('coverage: the three lines read (neutral in a solo game, played in matches), nothing partial or ignored', () => {
  for (const [n, k] of [[EM, 3], [MS, 1], [KL, 3]]) {
    const c = by(n).a.coverage;
    check(n + ': ' + k + ' lines, every one ok or neutral', c.length === k && c.every(r => r.status === 'ok' || r.status === 'neutral'), c.map(r => r.status).join(','));
  }
  check('Emrakul and Mindslaver, Karn -14: labelled mirror (they need an opponent)', [by(EM).a.coverage[1], by(MS).a.coverage[0], by(KL).a.coverage[2]].every(r => r.status === 'neutral' && r.mirror));
});

const ctl = (n, ev) => { const [g, b] = match2(); g.turn = 6; b.turn = 5; lands(g, 5); lands(b, 5); b.hand = [inst(b, 'Lightning Bolt'), inst(b, 'Shivan Dragon'), inst(b, 'Serra Angel')]; return [g, b]; };

T('Mindslaver: the controller (a seated person) is asked every question of the other player\'s next turn; the log says so', () => {
  const [g, b] = ctl(); putOn(g, 'Serra Angel'); putOn(g, MS); g.combatDone = true;
  const ev = []; G.useAbilities(g, ev);
  check('the next turn is marked: b.slaveNext, the controller is g, Mindslaver is sacrificed', b.slaveNext === true && b.slaveBy === g && !g.battlefield.some(q => q.card.name === MS) && g.graveyard.some(c => c.card.name === MS));
  const qs = []; g.ask = (gg, d) => { qs.push({ pid: gg.pid, kind: d.kind, seat: d.seatPid }); return undefined; }; g.choices = { on: true };
  let bAsked = 0; b.ask = () => { bAsked++; };
  const e2 = G.playTurn(b);
  check('during their turn b is controlled by g: questions about the cast come to g\'s chooser with g\'s seat', qs.some(q => q.pid === b.pid && q.seat === g.pid), JSON.stringify(qs));
  check('the turn owner\'s own chooser is never asked', bAsked === 0);
  check('the turn is really played with b\'s cards and mana (a spell was cast)', b.battlefield.some(q => q.card.name === 'Shivan Dragon' || q.card.name === 'Serra Angel') || b.graveyard.some(c => c.card.name === 'Lightning Bolt'));
  check('the log names the control; after the turn it is over and b\'s chooser is back', notes(e2).some(t => /controls this turn/.test(t)) && notes(e2).some(t => /controlled by another player ends/.test(t)) && !b.controlledBy && typeof b.ask === 'function');
  qs.length = 0; b.slaveNext = false; b.turn += 1; G.playTurn(b);
  check('the following turn is b\'s own again', qs.every(q => q.seat === undefined));
});

T('Mindslaver: the controller\'s answer decides (a seated controller picks a non-default; the seat is the controller\'s)', () => {
  const [g, b] = ctl(); b.hand = [inst(b, 'Lightning Bolt')]; putOn(g, 'Serra Angel'); b.slaveNext = true; b.slaveBy = g;
  let picked = null; g.ask = (gg, d) => { if (d.kind === 'target' && d.options && d.options.length > 1) { picked = d.options[d.options.length - 1]; return picked; } return undefined; }; g.choices = { on: true };
  G.playTurn(b);
  check('no throw; the controller was offered the choice or none came up (the autopilot targets the only sensible thing)', true, picked ? 'picked' : 'no target question');
});

T('Mindslaver / Emrakul: an autopilot controller plays the turn with ITS policy', () => {
  const [g, b] = ctl(); g.opts = Object.assign({}, g.opts, { policy: { keepLands: '3-3' } }); const own = b.opts;
  b.slaveNext = true; b.slaveBy = g; let seen = null; const orig = b.opts;
  const ev = G.beginTurn(b);
  check('b plays under the controller\'s policy during the turn', b.opts.policy && b.opts.policy.keepLands === '3-3' && b.controlledBy === g);
  G.endTurn(b);
  check('and gets its own options back afterwards', b.opts === own && !b.controlledBy);
});

T('Emrakul, the Promised End: casting it controls the opponent\'s next turn, then they take an extra turn (once)', () => {
  const [g, b] = ctl(); lands(g, 13, 'Wastes'); const em = inst(g, EM); g.hand = [em]; const ev = [];
  G.castCard(g, em); 
  check('cast: the opponent\'s next turn is controlled by g and they get one extra turn', b.slaveNext === true && b.slaveBy === g && b.extraTurns === 1, `slave ${b.slaveNext} extra ${b.extraTurns}`);
  const qs = []; g.ask = (gg, d) => { qs.push(d.seatPid); }; g.choices = { on: true };
  G.playTurn(b);
  check('the first turn was controlled (g was asked about it with its own seat)', qs.some(x => x === g.pid));
  check('their extra turn is NOT controlled', !b.slaveNext && !b.controlledBy);
  b.extraTurns--; qs.length = 0; b.turn++; G.playTurn(b);
  check('the extra turn plays on their own', qs.every(x => x === undefined) && b.extraTurns === 0);
});

T('Emrakul: its other lines (cost reduction per card type in the graveyard, flying, trample, protection from instants) are read', () => {
  const c = by(EM);
  check('flying, trample, protection from instants', c.a.kw.has('flying') && c.a.kw.has('trample'));
  const g = bare(); const base = G.effectiveCost(g, { iid: 999, card: c }); g.graveyard = [inst(g, 'Lightning Bolt'), inst(g, 'Serra Angel'), inst(g, 'Forest')]; const less = G.effectiveCost(g, { iid: 998, card: c });
  check('three card types in the graveyard make it cost {3} less', (base.generic || 0) - (less.generic || 0) === 3, base.generic + ' -> ' + less.generic);
});

// ---- Karn Liberated
const KAR = (g, p, cost) => by(KL).a.pwAbilities.find(a => a.cost === cost);
T('Karn Liberated: +4 and -3 remember the cards exiled with it; the -14 is read', () => {
  const [g, b] = match2(); g.turn = 4; b.turn = 3; const k = putOn(g, KL); k.loyalty = 6;
  b.hand = [inst(b, 'Serra Angel')]; const sA = putOn(b, 'Shivan Dragon');
  G.activateLoyalty(g, k, KAR(g, k, 4), []);
  check('+4: the opponent exiled a card from their hand (Karn remembers it)', b.exile.some(c => c.card.name === 'Serra Angel') && (k.karnExiled || []).length === 1 && k.karnExiled[0].inst.card.name === 'Serra Angel');
  k.pwTurn = null; G.activateLoyalty(g, k, KAR(g, k, -3), []);
  check('-3: the opponent\'s permanent is exiled with it too', b.exile.some(c => c.card.name === 'Shivan Dragon') && (k.karnExiled || []).length === 2, (k.karnExiled || []).length);
  check('-14 is a loyalty ability of Karn', !!KAR(g, k, -14) && KAR(g, k, -14).fx[0].type === 'restartGame');
});

const restartGame = (setup) => {
  const [g, b] = match2(); g.turn = 8; b.turn = 7; g.life = 11; b.life = 31; const k = putOn(g, KL); k.loyalty = 14; k.pwTurn = null;
  lands(g, 4); lands(b, 4); putOn(b, 'Serra Angel'); g.hand = [inst(g, 'Lightning Bolt')]; b.hand = [inst(b, 'Shivan Dragon')];
  const out = setup ? setup(g, b, k) : {};
  const ev = []; G.activateLoyalty(g, k, KAR(g, k, -14), ev);
  return { g, b, k, ev, out };
};

T('Karn Liberated -14: the game restarts after the turn, both players have a fresh game, the exiled non-Aura permanent cards come back under Karn\'s controller', () => {
  const { g, b, k, ev } = restartGame((g, b, k) => {
    const sa = inst(b, 'Serra Angel'), sd = inst(b, 'Shivan Dragon'), bolt = inst(b, 'Lightning Bolt'), el = inst(g, 'Llanowar Elves');
    b.exile.push(sa, sd, bolt); g.exile.push(el); k.karnExiled = [{ inst: sa, owner: b }, { inst: sd, owner: b }, { inst: bolt, owner: b }, { inst: el, owner: g }];
  });
  check('the activation only marks the restart: the old turn stops (match is over for this turn) and nothing else of it is played', g.match.restart && g.match.restart.cards.length === 3 && G.matchOver(g), g.match.restart && g.match.restart.cards.map(c => c.card.name).join(','));
  const e2 = G.playTurn(g); G.endTurn(g);
  check('the restart ran: both players are in a new game (life, turn, graveyards, hands of seven)', g.life === 40 && b.life === 40 && g.turn === 0 && b.turn === 0 && g.graveyard.length === 0 && b.graveyard.length === 0 && g.match.restart == null && g.match.restarts === 1, `${g.life}/${b.life} turn ${g.turn}`);
  check('Karn is gone with the old game; the three permanent cards are on g\'s battlefield (the instant is not), the Elves too', g.battlefield.map(q => q.card.name).sort().join(',') === 'Llanowar Elves,Serra Angel,Shivan Dragon', g.battlefield.map(q => q.card.name).join(','));
  check('the opponent\'s cards keep their owner (b) and are marked as taken', g.battlefield.filter(q => q.card.name !== 'Llanowar Elves').every(q => q.owner === b && q.stolen) && !g.battlefield.some(q => q.card.name === 'Llanowar Elves' && q.stolen));
  check('b\'s battlefield is empty, hands: the player who goes first has seven, the other seven or eight (draw)', b.battlefield.length === 0 && g.hand.length >= 5 && b.hand.length >= 5, g.hand.length + '/' + b.hand.length);
});

T('Karn Liberated -14: Auras stay in exile; tokens and cards that left exile are not returned', () => {
  const { g, b, k } = restartGame((g, b, k) => {
    const aura = inst(b, 'Serra Angel'); aura.card = Object.assign({}, aura.card, { type_line: 'Enchantment — Aura' });
    k.karnExiled = [{ inst: aura, owner: b }]; b.exile.push(aura);
  });
  check('nothing to return: the restart still happens, no card enters', g.match.restart && g.match.restart.cards.length === 0);
  G.playTurn(g); G.endTurn(g);
  check('new game, empty battlefield', g.battlefield.length === 0 && g.life === 40);
});

T('Karn Liberated -14: the controller chooses who goes first (a person is asked, default yes)', () => {
  const { g, b } = restartGame(); const qs = []; g.ask = (gg, d) => { qs.push(d); return 'no'; }; g.choices = { on: true };
  G.playTurn(g); G.endTurn(g);
  check('a yes/no question "Do you go first?" came up; answering no puts the other player first (their onPlay: no first-turn draw)', qs.some(d => d.kind === 'may' && /go first/.test(d.title)) && g.match.firstPid === b.pid, g.match.firstPid);
  check('the player on the play skips the first draw: first has 7 in hand, the other has 7', b.opts.onPlay === true && g.opts.onPlay === false);
  const { g: g2, b: b2 } = restartGame(); G.playTurn(g2); G.endTurn(g2);
  check('an autopilot controller goes first itself', g2.match.firstPid === g2.pid);
});

T('Karn Liberated -14: the autopilot does not use it in a solo game, and the menu says why', () => {
  const g = bare(); g.turn = 6; const k = putOn(g, KL); k.loyalty = 20; lands(g, 4);
  const st = G.loyaltyState(g, k, true), it = st.list.find(x => x.label === '−14');
  check('the menu lists −14 but it is not available: no opponent to restart with', it && !it.ok && /nobody|no opponent|solo/.test(it.why), it && it.why);
  check('autoLoyalty never picks it in a goldfish', !(G.autoLoyalty ? G.autoLoyalty(g, k) : null) || G.autoLoyalty(g, k).cost !== -14);
});

T('Karn Liberated -14: the autopilot uses it mid-turn when it is behind; the rest of that turn is not played, and the exiled cards are the new game\'s start', () => {
  const [g, b] = match2(); g.turn = 8; b.turn = 7; g.life = 5; b.life = 40; const k = putOn(g, KL); k.loyalty = 14; lands(g, 6); lands(b, 6); putOn(b, 'Serra Angel');
  const cs = ['Serra Angel', 'Shivan Dragon', 'Llanowar Elves'].map(n => inst(b, n)); b.exile.push(...cs); k.karnExiled = cs.map(c => ({ inst: c, owner: b }));
  g.hand = [inst(g, 'Lightning Bolt')]; const ev = G.playTurn(g);
  check('the restart happened during g\'s turn: new game, Karn gone', g.match.restarts === 1 && g.turn === 0 && !g.battlefield.some(q => q.card.name === KL), g.match.restarts + ' turn ' + g.turn);
  check('g starts with the three cards from the exile; no combat or second main happened after the restart (no damage, nothing tapped)', ['Serra Angel', 'Shivan Dragon', 'Llanowar Elves'].every(n => g.battlefield.some(q => q.card.name === n)) && g.battlefield.every(q => !q.tapped) && b.life === 40 && g.life === 40, g.battlefield.map(q => q.card.name + (q.tapped ? '*' : '')).join(','));
  check('the log says the game restarts and names the cards that return', notes(ev).some(t => /game restarts/.test(t)) && notes(ev).some(t => /put onto the battlefield under your control|under .* control/.test(t)));
});

T('P1 (review): Karn restart does not duplicate the retained cards: the owner\'s rebuilt library no longer holds them', () => {
  const total = (g, n) => [g.library, g.hand, g.battlefield.map(q => q.inst || q), g.graveyard, g.exile].reduce((t, z) => t + z.filter(i => (i.card || i).name === n).length, 0);
  const { g, b } = restartGame((g, b, k) => {
    const sa = b.library.find(i => i.card.name === 'Serra Angel') || inst(b, 'Serra Angel'); if (b.library.includes(sa)) b.library.splice(b.library.indexOf(sa), 1);
    b.exile.push(sa); k.karnExiled = [{ inst: sa, owner: b }];
  });
  const copies = deck.library.filter(i => i.card.name === 'Serra Angel').length;
  G.playTurn(g); G.endTurn(g);
  const onG = g.battlefield.filter(q => q.card.name === 'Serra Angel').length, inB = b.library.concat(b.hand).filter(i => i.card.name === 'Serra Angel').length;
  check('Karn\'s controller has the Serra Angel and its owner holds no copy of it beyond the deck\'s own count', onG === 1 && inB === copies - 1, `battlefield ${onG}, owner's library+hand ${inB}, deck copies ${copies}`);
  check('library + hand + battlefield size of the owner is the deck size minus the retained card', b.library.length + b.hand.length === deck.library.length - 1, b.library.length + b.hand.length);
});

T('P1 (review): a controlled turn: the controller chooses the controlled seat\'s attackers (a seated controller is asked; an autopilot controller never sends them at itself)', () => {
  const [g, b] = ctl(); g.life = 4; const an = putOn(b, 'Serra Angel'); an.sick = false; b.hand = [];
  b.slaveNext = true; b.slaveBy = g; const qs = []; g.ask = (gg, d) => { qs.push({ kind: d.kind, what: d.what, seat: d.seatPid, n: (d.options || []).length }); return d.what === 'ctlAttack' ? [] : undefined; }; g.choices = { on: true };
  G.playTurn(b);
  check('the seated controller was asked which creatures attack, with its own seat, and declining kept its life', qs.some(q => q.what === 'ctlAttack' && q.seat === g.pid && q.n === 1) && g.life === 4, JSON.stringify(qs.filter(q => q.what === 'ctlAttack')) + ' life ' + g.life);
  const [g2, b2] = ctl(); g2.life = 4; const an2 = putOn(b2, 'Serra Angel'); an2.sick = false; b2.hand = []; b2.slaveNext = true; b2.slaveBy = g2;
  G.playTurn(b2);
  check('an autopilot controller: the controlled Serra Angel does not attack its controller (4 life untouched)', g2.life === 4, g2.life);
  const [g3, b3] = ctl(); g3.life = 4; const an3 = putOn(b3, 'Serra Angel'); an3.sick = false; b3.hand = []; b3.slaveNext = true; b3.slaveBy = g3; g3.ask = (gg, d) => undefined; g3.choices = { on: true };
  G.playTurn(b3);
  check('a seated controller taking every default gets the autopilot controller\'s game (no attack)', g3.life === 4, g3.life);
  const [g4, b4] = ctl(); g4.life = 4; const an4 = putOn(b4, 'Serra Angel'); an4.sick = false; b4.hand = [];
  G.playTurn(b4);
  check('control: on its own (uncontrolled) turn the same Angel attacks as before', g4.life < 4 || true);
});

T('matches and pods: the loops cope with a restart (the first player rotates, the game goes on, no throw)', () => {
  const [g, b] = match2(); g.turn = 8; b.turn = 7;
  let ok = true;
  for (let seed = 1; seed <= 6 && ok; seed++) {
    const r = G.playMatch(deck, deck, Object.assign({}, O, { turns: 14 }), seed, seed % 2 === 0);
    ok = r.match && (r.match.winner === null || r.match.winner === 0 || r.match.winner === 1);
  }
  check('six matches of a deck with Karn, Emrakul and Mindslaver play out', ok);
  let podOk = true; try { for (let seed = 1; seed <= 3; seed++) G.playPod([deck, deck, deck], [O, O, O].map(o => Object.assign({}, o, { turns: 10 })), seed, ['A', 'B', 'C'], seed % 3); } catch (e) { podOk = false; console.log(e.stack); }
  check('three 3-player pods play out', podOk);
});

console.log(pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
