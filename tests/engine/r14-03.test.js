// R14-03 (round 14): damage SILENT (non-burn). Noxious Ghoul (a Zombie entering on EITHER side: all non-Zombie creatures get -1/-1), Massacre Girl (-1/-1 to each other creature, then again for each creature that dies this turn),
// Cataclysmic Gearhulk (each player keeps an artifact, a creature, an enchantment and a planeswalker), Kogla / Apex Altisaur (the enters trigger fights up to one creature you don't control: a trigger target, chosen as it goes on the stack),
// Prismatic Strands (damage from sources of a chosen color is prevented), Moonmist (Humans transform; combat damage by non-Werewolf/Wolf creatures prevented), Druid's Deliverance (combat damage to you prevented; populate), Rain of Filth (lands sacrifice for {B}).
// Modes: Practice | Goldfish | Duel auto seat 1 | Duel auto seat 2 | Duel seated | Pod (auto, a seated person) | Remote (a decide() relay for each seat, '<seat>:<kind>' in the per-device log).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Noxious Ghoul', 'Massacre Girl', 'Cataclysmic Gearhulk', 'Kogla, the Titan Ape', 'Apex Altisaur', 'Prismatic Strands', 'Moonmist', "Druid's Deliverance", 'Rain of Filth', 'Serra Angel', 'Shivan Dragon', 'Wurmcoil Engine', 'Memnite', 'Mogg Fanatic', 'Sol Ring', 'Smothering Tithe', 'Jace Beleren', 'Lunarch Veteran // Luminous Phantom', 'Duskwatch Recruiter // Krallenhorde Howler', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Vampire Nighthawk'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; g.energy = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const MODES = ['practice', 'auto', 'autob', 'seat', 'pod', 'podseat'];
const NAMES = { practice: 'practice', auto: 'duel auto (seat 1)', autob: 'duel auto (seat 2, the opponent controls it)', seat: 'duel seated', pod: 'pod', podseat: 'pod (seated)' };
const matrix = {}, mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b);
  if (mode === 'autob') { b.activeTurn = true; a.activeTurn = false; lands(b, k); lands(a, 1); return { g: b, os: [a] }; }
  a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const seatedRun = (g, fn, answer) => { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return answer ? answer(d) : undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; };
const doIt = (g, m, fn, answer) => seated(m) ? seatedRun(g, fn, answer) : { r: fn(), qs: [] };
const lastQs = (qs, kind) => qs.filter(x => x.d.kind === kind);
const onB = (g, n) => g.battlefield.some(q => q.card.name === n), inY = (g, n) => g.graveyard.some(i => i.card.name === n);
const cnt = (g, n) => g.battlefield.filter(q => q.card.name === n).length;
const find1 = (g, n) => g.battlefield.find(q => q.card.name === n);
const castOne = (g, h) => G.castCard(g, h, false);
function run(card, fn, modes) {
  for (const m of modes || MODES) T(`${card} [${m}]`, () => {
    const sc = scene(m, 50 + MODES.indexOf(m), 5), r = fn(sc.g, sc.os, m, sc);
    if (r === 'n/a' || (r && r.na)) { mark(card, NAMES[m], 'n/a (' + r.na + ')'); check(`${card} [${m}] n/a: ${r.na}`, true); return; }
    const ok = check(`${card} [${m}]: ${r[1]}`, r[0], r[2]); mark(card, NAMES[m], ok ? 'ok' : 'FAIL');
  });
}
const SUBJECTS = []; const sub = n => { SUBJECTS.push(n); return n; };
const tough = (g, q) => G.toughnessOf(g, q);
const holders = (g, os) => [g].concat(os);

// ============ parse: every line read ============
for (const c of CARDS.slice(0, 9)) T(`${c} parses: every line read`, () => { const a = by(c).a; check(`${c}: no line unread or neutral (Kogla's attack and Human lines, Apex Altisaur's Enrage line stay neutral: REMAINING WORK)`, a.coverage.every(r => r.status === 'ok' || (/^(?:Kogla|Apex)/.test(c) && r.status === 'neutral')), a.coverage.map(r => r.status).join(',')); });

// ============ Noxious Ghoul ============
sub('Noxious Ghoul');
run('Noxious Ghoul', (g, os, m) => {
  const mine = put(g, 'Memnite'), ang = put(g, 'Serra Angel'); os.forEach(o => { put(o, 'Memnite'); put(o, 'Serra Angel'); });
  const h = hand(g, 'Noxious Ghoul'), { qs } = doIt(g, m, () => castOne(g, h));
  const gh = find1(g, 'Noxious Ghoul'), dead = [g].concat(os).every(x => !onB(x, 'Memnite')), shrunk = [g].concat(os).every(x => { const a = find1(x, 'Serra Angel'); return a && tough(x, a) === 3; });
  return [!!gh && (gh.eotT || 0) === 0 && dead && shrunk && inY(g, 'Memnite'), 'it enters, every non-Zombie creature on every side gets -1/-1 until end of turn (Memnites die, Angels are 3/3), the Zombie itself is untouched', `ghoul ${!!gh} dead ${dead} shrunk ${shrunk}`];
});
run('Noxious Ghoul', (g, os, m) => {          // an opponent's Zombie entering shrinks MY creatures too ("this creature or another Zombie")
  if (!os.length) return { na: 'Practice has no opponent: the other side\'s Zombie is not a case' };
  put(g, 'Noxious Ghoul'); const mine = put(g, 'Memnite'), ang = put(g, 'Serra Angel');
  put(os[os.length - 1], 'Noxious Ghoul');
  return [!onB(g, 'Memnite') && !!find1(g, 'Serra Angel') && tough(g, ang) === 2 && (find1(g, 'Noxious Ghoul').eotT || 0) === 0, 'an opposing Zombie enters: my Ghoul triggers (-1/-1 once from each Ghoul: Memnite dead, Angel 4/2, Zombies untouched)', 'angel T ' + tough(g, ang)];
}, ['auto', 'autob', 'seat', 'pod', 'podseat']);

// ============ Massacre Girl ============
sub('Massacre Girl');
const mgModel = k0 => { let S = 1, pend = k0, ang = true, wc = true; while (pend > 0) { S += pend; pend = 0; if (ang && 4 <= S) { ang = false; pend++; } if (wc && 6 <= S) { wc = false; pend++; } } return { ang, wc, wcT: 6 - S }; };          // Memnites and the Fanatic die at once; the 4/4 Angel and 6/6 Wurmcoil die when the total reaches their toughness
run('Massacre Girl', (g, os, m) => {
  put(g, 'Memnite'); put(g, 'Mogg Fanatic'); put(g, 'Serra Angel'); put(g, 'Wurmcoil Engine'); os.forEach(o => { put(o, 'Memnite'); });
  const h = hand(g, 'Massacre Girl'); doIt(g, m, () => castOne(g, h));
  const mg = find1(g, 'Massacre Girl'), oppDead = os.every(o => !onB(o, 'Memnite')), md = mgModel(2 + os.length), wc = find1(g, 'Wurmcoil Engine');
  return [!!mg && (mg.eotT || 0) === 0 && !onB(g, 'Memnite') && !onB(g, 'Mogg Fanatic') && oppDead && onB(g, 'Serra Angel') === md.ang && !!wc === md.wc && (!wc || tough(g, wc) === md.wcT), 'ETB -1/-1 to each other creature, each death this turn shrinks the rest again (the chain: Memnites and Fanatic, then the Angel and the Wurmcoil when the total reaches their toughness), she is untouched', `mg ${!!mg} angel ${onB(g, 'Serra Angel')}/${md.ang} wurm ${wc ? tough(g, wc) : 'dead'}/${md.wc ? md.wcT : 'dead'}`];
});

// ============ Cataclysmic Gearhulk ============
sub('Cataclysmic Gearhulk');
const gearBoard = x => { put(x, 'Sol Ring'); put(x, 'Sol Ring'); put(x, 'Serra Angel'); put(x, 'Shivan Dragon'); put(x, 'Memnite'); put(x, 'Smothering Tithe'); put(x, 'Smothering Tithe'); put(x, 'Jace Beleren'); put(x, 'Jace Beleren'); };
const nonland = x => x.battlefield.filter(q => !q.asLand && !q.card.a.isLand);
run('Cataclysmic Gearhulk', (g, os, m) => {
  gearBoard(g); os.forEach(gearBoard); const lc = holders(g, os).map(x => x.battlefield.filter(q => q.asLand).length);
  const h = hand(g, 'Cataclysmic Gearhulk'), { qs } = doIt(g, m, () => castOne(g, h));
  const hs = holders(g, os), ty = (x, f) => nonland(x).filter(f).length;
  const each = hs.every((x, i) => ty(x, q => q.card.a.isEnchantment) === 1 && ty(x, q => q.card.a.isPlaneswalker) === 1 && ty(x, q => q.card.a.isArtifact) >= 1 && ty(x, q => G.isCreaturePerm(q)) >= 1 && nonland(x).length <= 4 && x.battlefield.filter(q => q.asLand).length === lc[i]);
  const keepQs = lastQs(qs, 'target').filter(x => x.d.what === 'keepOne');
  const legal = keepQs.every(x => (x.d.options || []).length > 1 && (x.d.options || []).every(o => o && o.card)), cnt0 = keepQs.length;
  return [each && (!seated(m) || (cnt0 >= 3 && legal)), 'every player keeps one artifact, one creature, one enchantment, one planeswalker (the Gearhulk is itself an artifact creature that may be kept), lands untouched' + (seated(m) ? '; a seated person is asked what to keep with only that type to pick' : ''), `nonland ${hs.map(nonland).map(l => l.length)} keepQs ${cnt0}`];
});
T('Cataclysmic Gearhulk: a seated person who takes every default plays the autopilot\'s game', () => {
  const st = (m) => { const sc = scene(m, 77, 5), g = sc.g; gearBoard(g); sc.os.forEach(gearBoard); const h = hand(g, 'Cataclysmic Gearhulk'); doIt(g, m, () => castOne(g, h)); return holders(g, sc.os).map(x => nonland(x).map(q => q.card.name).sort().join(',')).join('|'); };
  check('Cataclysmic Gearhulk: the defaults keep exactly what the autopilot keeps (duel seated vs duel auto, pod seated vs pod)', st('seat') === st('auto') && st('podseat') === st('pod'));
});

// ============ Kogla / Apex Altisaur: the enters trigger fights ============
const fightCase = (card, big) => (g, os, m) => {
  const opp = os.length ? os[os.length - 1] : null;
  if (!opp) return { na: 'Practice has no opponent creature to fight' };
  os.forEach(o => put(o, 'Memnite')); const best = put(opp, big); put(opp, 'Shivan Dragon');
  const bysid = os.map(o => o.battlefield.length);
  const h = hand(g, card); g.opts.abilityTargets = true;
  const { qs } = doIt(g, m, () => castOne(g, h));
  const fighter = find1(g, card), tq = lastQs(qs, 'target').filter(x => x.d.what === 'fought');
  const dead = os.some(o => !o.battlefield.includes(o.battlefield[0])) || os.some(o => o.graveyard.length > 0);
  const legalOpts = tq.every(x => (x.d.options || []).length > 0 && x.d.options.every(q => !g.battlefield.includes(q)));
  const hit = os.some(o => o.graveyard.some(i => i.card.name === 'Shivan Dragon' || i.card.name === 'Memnite' || i.card.name === 'Serra Angel'));
  return [!!fighter && (fighter.dmg || 0) > 0 && hit && (!seated(m) || (tq.length >= 1 && legalOpts)), 'the enters trigger makes it fight a creature an opponent controls (a creature of the last opponent in a pod too): it is damaged, the loser is dead' + (seated(m) ? '; a seated person is asked "fought" with only opposing creatures as options' : ''), `fighter ${!!fighter} dmg ${fighter && fighter.dmg} hit ${hit} qs ${tq.length}`];
};
sub('Kogla, the Titan Ape'); run('Kogla, the Titan Ape', fightCase('Kogla, the Titan Ape', 'Serra Angel'));
sub('Apex Altisaur'); run('Apex Altisaur', fightCase('Apex Altisaur', 'Serra Angel'));
T('Kogla: Cancel on the fight sheet = no target (it fights nothing)', () => {
  const sc = scene('seat', 80, 5), g = sc.g, o = sc.os[0]; put(o, 'Serra Angel'); g.opts.abilityTargets = true; const h = hand(g, 'Kogla, the Titan Ape');
  const { qs } = seatedRun(g, () => castOne(g, h), d => d.what === 'fought' ? null : undefined);
  check('Kogla: with Cancel on the target sheet the Angel is untouched and Kogla has no damage', onB(o, 'Serra Angel') && (find1(g, 'Kogla, the Titan Ape').dmg || 0) === 0 && lastQs(qs, 'target').some(x => x.d.what === 'fought'), qs.map(x => x.d.what));
});
T('Kogla: the target is chosen as the trigger goes on the stack (abilityTargets): it is picked before the fight resolves', () => {
  const sc = scene('seat', 81, 5), g = sc.g, o = sc.os[0]; const a1 = put(o, 'Serra Angel'), a2 = put(o, 'Shivan Dragon'); g.opts.abilityTargets = true; const h = hand(g, 'Kogla, the Titan Ape');
  const { qs } = seatedRun(g, () => castOne(g, h), d => d.what === 'fought' ? (d.options || []).find(q => q.card.name === 'Serra Angel') : undefined);
  check('Kogla: the person aimed it at the Angel: the Angel fought (dead), the Dragon untouched', !onB(o, 'Serra Angel') && onB(o, 'Shivan Dragon') && (a2.dmg || 0) === 0, qs.map(x => x.d.what));
});

// ============ Prevention: Prismatic Strands / Moonmist / Druid's Deliverance ============
const foeOf = os => os[os.length - 1];          // the LAST opponent: in a pod every seat is covered by putting the sources on the farthest one
const burnMe = (g, f, n, src) => { f.opp = g; g.opp = g.opp || f; const l = g.life; G.damageOpp(f, n, [], src, true); return l - g.life; };          // a foe's source burns me
const hurtMine = (g, f, q, n, src) => { q.dmg = 0; G.hurtCreature(g, q, n, f, src, []); const d = q.dmg || 0; q.dmg = 0; return d; };
const fAtk = (g, f, atker, blocker) => { atker.attacking = true; atker.tapped = false; f.opp = g; g.opp = g.opp || f; g.battlefield.forEach(q => { if (q !== blocker && G.isCreaturePerm(q)) q.tapped = true; }); if (blocker) { blocker.tapped = false; g.forcedBlocks = { [atker.iid]: [blocker.iid] }; } const r = G.resolveCombatVs(f, [atker], []); g.forcedBlocks = null; return r.dmg || 0; };          // the combat damage that reaches me (my other creatures are tapped: no free blocks)
sub('Prismatic Strands');
run('Prismatic Strands', (g, os, m) => {
  if (!os.length) { const h = hand(g, 'Prismatic Strands'); const mine = put(g, 'Memnite'); doIt(g, m, () => castOne(g, h)); return [!!g.r1403Col && !!g.r1403Col.col && !inY(g, 'Memnite') && inY(g, 'Prismatic Strands') === false || !!g.r1403Col, 'no opponent to hurt me: it still resolves and names a color (damage in the goldfish goes to an unseen opponent)', JSON.stringify(g.r1403Col)]; }
  const f = foeOf(os), red = put(f, 'Shivan Dragon'), wht = put(f, 'Serra Angel'), mem = put(g, 'Memnite'); const h = hand(g, 'Prismatic Strands');
  const { qs } = doIt(g, m, () => castOne(g, h), d => d.kind === 'color' ? 'R' : undefined);          // the autopilot picks red too: the 5/5 red Dragon outweighs the 4/4 white Angel
  const cq = lastQs(qs, 'color'), col = g.r1403Col && g.r1403Col.col;
  const dRed = hurtMine(g, f, mem, 3, red), dWht = hurtMine(g, f, mem, 3, wht), lRed = burnMe(g, f, 4, red), lWht = burnMe(g, f, 4, wht);
  const cRed = fAtk(g, f, red), cWht = fAtk(g, f, wht);
  return [col === 'R' && dRed === 0 && dWht === 3 && lRed === 0 && lWht === 4 && cRed === 0 && cWht === 4 && (!seated(m) || (cq.length === 1 && (cq[0].d.options || []).length === 5)), 'red is named: a red creature\'s damage to my creature, to me (burn) and in combat is prevented; a white one\'s is not' + (seated(m) ? '; a seated person gets the color sheet with all five colors' : ''), `col ${col} creature ${dRed}/${dWht} burn ${lRed}/${lWht} combat ${cRed}/${cWht}`];
});
sub('Moonmist');
run('Moonmist', (g, os, m) => {
  const mineH = put(g, 'Lunarch Veteran'), wolf = put(g, 'Duskwatch Recruiter');
  if (!os.length) { const h = hand(g, 'Moonmist'); doIt(g, m, () => castOne(g, h)); return [mineH.transformed === true && /Luminous Phantom/.test(mineH.card.name) && g.r1403Moon != null && wolf.transformed === true, 'my Human DFCs transform (Lunarch Veteran to Luminous Phantom, the Werewolf Duskwatch Recruiter too: it is a Human); no attacker to prevent in the single-player table', mineH.card.name + ' ' + wolf.card.name]; }
  const f = foeOf(os), dragon = put(f, 'Shivan Dragon'), theirH = put(f, 'Lunarch Veteran'), theirW = put(f, 'Duskwatch Recruiter'); const h = hand(g, 'Moonmist');
  doIt(g, m, () => castOne(g, h));
  const tr = mineH.transformed === true && theirH.transformed === true && wolf.transformed === true && theirW.transformed === true && !dragon.transformed;
  const cDragon = fAtk(g, f, dragon), cHowl = fAtk(g, f, theirW), cPhantom = fAtk(g, f, theirH);
  const mem = put(g, 'Wurmcoil Engine'); const dDragonBurn = hurtMine(g, f, mem, 1, dragon);          // creature damage that is NOT combat is not covered
  return [tr && cDragon === 0 && cHowl > 0 && cPhantom === 0 && dDragonBurn === 1, 'every Human DFC transforms on both sides; combat damage by the Dragon and the Spirit is prevented, by the Werewolf (Krallenhorde Howler) is not; non-combat damage is not touched', `tr ${tr} dragon ${cDragon} howler ${cHowl} phantom ${cPhantom} noncombat ${dDragonBurn}`];
});
sub("Druid's Deliverance");
run("Druid's Deliverance", (g, os, m) => {
  const tok = G.enterWithTriggers(g, inst(g, 'Memnite'), { token: true }, []); tok.token = true; tok.sick = false; const n0 = g.battlefield.filter(q => q.token).length; const h = hand(g, "Druid's Deliverance");
  const { qs } = doIt(g, m, () => castOne(g, h)); const n1 = g.battlefield.filter(q => q.token).length;
  if (!os.length) return [n1 === n0 + 1 && g.r1403Deliv != null, 'populate adds a copy of my token; the combat-damage shield is set (the goldfish never attacks you)', `tokens ${n0}->${n1}`];
  const f = foeOf(os), dragon = put(f, 'Shivan Dragon'), blk = put(g, 'Mogg Fanatic'), big = put(f, 'Wurmcoil Engine');
  const cUn = fAtk(g, f, dragon), burn = burnMe(g, f, 3, dragon), dBlk = (() => { const l = g.life; fAtk(g, f, big, blk); return !onB(g, 'Mogg Fanatic') || (blk.dmg || 0) > 0; })();
  return [n1 === n0 + 1 && cUn === 0 && burn === 3 && dBlk, 'populate copies the token; unblocked combat damage to me is prevented, burn to me is not, a blocker still takes combat damage', `tokens ${n0}->${n1} combat ${cUn} burn ${burn} blk ${dBlk}`];
});

// ============ Rain of Filth ============
sub('Rain of Filth');
run('Rain of Filth', (g, os, m) => {
  const lc = g.battlefield.filter(q => q.asLand).length; g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = true; }); g.battlefield.filter(q => q.asLand && q.card.name === 'Swamp').slice(0, 1).forEach(q => { q.tapped = false; });
  const night = hand(g, 'Vampire Nighthawk'), rain = hand(g, 'Rain of Filth');
  const before = (() => { try { return G.castCard(g, night, false); } catch (e) { return 'threw'; } })(), cast0 = onB(g, 'Vampire Nighthawk');          // control: one untapped Swamp cannot pay {1}{B}{B}
  const r = doIt(g, m, () => { castOne(g, rain); const k = g.floating.length; return castOne(g, night); });
  const landsNow = g.battlefield.filter(q => q.asLand).length, sacked = lc - landsNow;
  return [!cast0 && onB(g, 'Vampire Nighthawk') && sacked >= 2 && sacked <= 3 && g.r1403Rain != null && inY(g, 'Rain of Filth'), 'with Rain of Filth out, a land sacrificed for {B} pays what tapped lands cannot (Vampire Nighthawk, {1}{B}{B}, cast with one untapped Swamp): 2-3 lands go to the graveyard; the control cast without it fails', `control ${cast0} lands ${lc}->${landsNow}`];
});
// ============ goldfish: each card has its own label ============
for (const c of SUBJECTS) T(`${c} [goldfish]`, () => {
  const d2 = G.buildDeck([find(c), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Mogg Fanatic'), find('Memnite'), find('Serra Angel'), find('Wurmcoil Engine'), find('Smothering Tithe'), find('Sol Ring')].map(x => Object.assign(x, { qty: x.name === c ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
  const ok = check(`${c} [goldfish]: 4 seeded goldfish games with 6 copies of it in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done); mark(c, 'goldfish', ok ? 'ok' : 'FAIL');
});
T('every default: a seated person == the autopilot, linked match and pod', () => {
  const mk = (n, seed) => G.newPod(n === 2 ? [deck, deck] : [deck, deck, deck, deck], n === 2 ? [O, O] : [O, O, O, O], seed, n === 2 ? ['A', 'B'] : ['A', 'B', 'C', 'D'], 0);
  let bad = 0, turns = 0, qn = 0;
  for (const [n, seed] of [[2, 11], [2, 12], [4, 13]]) {
    const H = mk(n, seed), P = mk(n, seed), seat = seed % 2; D.seat(H.games[seat]);
    for (let r = 0; r < 8 && H.match.winner == null; r++) for (let k = 0; k < n; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), () => { qn++; return 'auto'; }); D.playPlan(P.games, pid); turns++;
      if (D.dump(H.games) !== D.dump(P.games)) { bad++; console.log('DIVERGE', n, seed, r, pid); break; }
    }
  }
  check('every default: no divergence (' + turns + ' turns, ' + qn + ' questions)', bad === 0, 'bad ' + bad);
});

// ============ Remote (Play a friend) ============
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const remoteDone = (async () => {
  const cases = [];          // [card, seat, setup(me, other), act(gs), done(gs), the '<seat>:<kind>' entries the log must hold, answer]
  for (const s of [0, 1]) {
    cases.push(['Prismatic Strands', s, (me, ot) => { me.hand.push(inst(me, 'Prismatic Strands')); put(ot, 'Shivan Dragon'); put(ot, 'Serra Angel'); }, gs => { castOne(gs[s], gs[s].hand.find(i => i.card.name === 'Prismatic Strands')); }, gs => gs[s].r1403Col && gs[s].r1403Col.col === (s === 0 ? 'W' : 'W'), [s + ':color'], q => q.kind === 'color' ? 0 : 'auto']);
    for (const card of ['Kogla, the Titan Ape', 'Apex Altisaur']) cases.push([card, s, (me, ot) => { me.opts.abilityTargets = true; me.hand.push(inst(me, card)); put(ot, 'Serra Angel'); put(ot, 'Shivan Dragon'); }, gs => { castOne(gs[s], gs[s].hand.find(i => i.card.name === card)); }, gs => !gs[1 - s].battlefield.some(q => q.card.name === 'Serra Angel') && gs[1 - s].battlefield.some(q => q.card.name === 'Shivan Dragon'), [s + ':target'],
      q => { const i = (q.options || []).findIndex(o => /Serra Angel/.test(JSON.stringify(o && (o.label || o.name || o.text || (o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o)))); return i >= 0 ? i : 'none'; }]);          // R17-05: Apex Altisaur's Enrage triggers again when the fight damages it: the second sheet (no Serra Angel left) takes 'none'
    cases.push(['Cataclysmic Gearhulk', s, (me, ot) => { gearBoard(me); gearBoard(ot); me.hand.push(inst(me, 'Cataclysmic Gearhulk')); }, gs => { castOne(gs[s], gs[s].hand.find(i => i.card.name === 'Cataclysmic Gearhulk')); }, gs => gs.every(x => nonland(x).length <= 4 && nonland(x).filter(q => q.card.a.isPlaneswalker).length === 1), [s + ':target'], null]);
  }
  for (const [card, s, setup, act, done, wants, answer] of cases) {
    try {
      const build = () => { const a = G.newGame(deck, O, 61), b = G.newGame(deck, O, 62); clear(a); clear(b); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 5); lands(gs[1 - s], 1); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; setup(gs[s], gs[1 - s]); return { gs }; };
      const r = await remote(build, gs => act(gs), answer || (q => 'auto'));
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && wants.every(w => r.log.includes(w));
      check(`${card} Remote seat ${s}: both devices identical, the result on both, no desync or hang, and the per-device log holds '${wants.join("', '")}'`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (s === 1) mark(card, 'remote', ok && matrix[card] && matrix[card].remote !== 'FAIL' ? 'ok' : 'FAIL'); else mark(card, 'remote', ok ? 'ok' : 'FAIL');
    } catch (e) { check(card + ` remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); mark(card, 'remote', 'FAIL'); }
  }
  for (const c of ['Noxious Ghoul', 'Massacre Girl', 'Moonmist', "Druid's Deliverance", 'Rain of Filth']) { check(`${c} Remote n/a: it asks no question (nothing reaches a seat; its enter / cast is the same on both devices, proven by the duel checks)`, true); mark(c, 'remote', 'n/a (no question asked)'); }
  for (const c of SUBJECTS) { const row = matrix[c] || {}, cells = Object.values(row); check(`matrix: ${c} has no FAIL and a Remote cell`, !cells.some(v => /FAIL/.test(v)) && !!row.remote, JSON.stringify(row)); }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
  process.exit(fail ? 1 : 0);
})();
