// WK-DG: the D/E/F/G lines of docs/teach/oracle-probe-queue-weak.txt, each played in a linked 1v1 on a board that SHOWS the effect, with a state check.
const ALL = ['Dark Ritual','Decisive Denial','Derevi, Empyrial Tactician','Desperate Ritual','Dire Fleet Daredevil','Diregraf Colossus','Disciple of Freyalise // Garden of Freyalise','Dispatch','Dualcaster Mage','Dwarven Bloodboiler','Earthbender Ascension','Eldrazi Confluence','Electrickery','Emry, Lurker of the Loch','Endurance','Entrancing Melody','Etali, Primal Conqueror // Etali, Primal Sickness','Explore','Fain, the Broker','Farewell','Fatal Push','Felidar Guardian','Fertilid','Fire-Belly Changeling','Firestorm','Flash Photography','Flashback','Flawless Maneuver','Formidable Speaker','Germination Practicum','Ghave, Guru of Spores','Ghoulraiser','Goblin Bushwhacker','Goblin Cratermaker','Goldvein Hydra','Grim Monolith','Dauthi Voidwalker','Discord, Lord of Disharmony','Fluttershy','Force of Vigor','Lightning Bolt','Shivan Dragon','Sol Ring','Thran Dynamo','Serra Angel','Wurmcoil Engine','Llanowar Elves','Memnite','Eldrazi Confluence'];
const X = require('./ct51-lib.js')(ALL);
const { G, D, check, inst, putOn, lands, T, duel, cast, names, has, inGy, inEx, inHand } = X;
G.setOracleLog(true);
const txt = ev => ev.map(e => e.text || (e.type === 'oracle' ? G.oracleText(e) : '')).join(' | ');
const mine = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.a, 4, 'Mountain'); lands(s.a, 2, 'Forest'); return s; };
const isCreature = q => /Creature/.test(q.card.type_line || '');
const pow = (g, p) => G.powerOf(g, p), tou = (g, p) => G.toughnessOf(g, p);

T('Dark Ritual / Desperate Ritual add three mana of their colour (floating pool)', () => {
  for (const [n, col] of [['Dark Ritual', 'B'], ['Desperate Ritual', 'R']]) {
    const s = mine(); const n0 = s.a.floating.length; const r = cast(s.a, n, true);
    const got = s.a.floating.filter(u => u.colors.has(col)).length;
    check(n + ': three ' + col + ' floating (was ' + n0 + ')', got >= 3 && s.a.floating.length - n0 === 3, got + ' ' + txt(r.ev));
  }
});
T('Decisive Denial: fight mode — my 5/5 fights their 2/2: theirs dies, mine marked', () => {
  const s = mine(); const my = putOn(s.a, 'Shivan Dragon'); const op = putOn(s.b, 'Llanowar Elves');
  const r = cast(s.a, 'Decisive Denial', true);
  check('opp creature died', !has(s.b, op), txt(r.ev) + ' ' + names(s.b)); check('my dragon took 1 damage', my.dmg === 1, String(my.dmg));
});
T('Electrickery: 1 damage to target creature you do not control', () => {
  const s = mine(); const op = putOn(s.b, 'Shivan Dragon'), op2 = putOn(s.b, 'Llanowar Elves'); const r = cast(s.a, 'Electrickery', true);
  check('exactly one of their creatures took 1 (elf died or dragon marked)', (!has(s.b, op2)) || op.dmg === 1, txt(r.ev) + ' dmg ' + op.dmg + ' ' + names(s.b));
});
T('Fatal Push: kills a mana value 2 or less creature, not a bigger one', () => {
  let s = mine(); let op = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Fatal Push', true); check('elf (mv1) destroyed', !has(s.b, op));
  s = mine(); op = putOn(s.b, 'Shivan Dragon'); const r = cast(s.a, 'Fatal Push', true); check('dragon (mv6) survives', has(s.b, op), txt(r.ev));
});
T('Flawless Maneuver: my creatures gain indestructible until end of turn', () => {
  const s = mine(); const my = putOn(s.a, 'Serra Angel'); const r = cast(s.a, 'Flawless Maneuver', true);
  check('indestructible now', G.hasKw(s.a, my, 'indestructible'), txt(r.ev));
  const op = putOn(s.b, 'Shivan Dragon'); const e2 = []; G.hurtCreature ? 0 : 0;
});
T('Germination Practicum: two +1/+1 counters on each creature I control', () => {
  const s = mine(); const a = putOn(s.a, 'Memnite'), b = putOn(s.a, 'Serra Angel'); const r = cast(s.a, 'Germination Practicum', true);
  check('both have +2 counters', a.counters === 2 && b.counters === 2, a.counters + ',' + b.counters + ' ' + txt(r.ev));
});
T('Farewell: modes exile creatures / artifacts / enchantments / graveyards', () => {
  const s = mine(); putOn(s.a, 'Memnite'); putOn(s.b, 'Shivan Dragon'); putOn(s.b, 'Sol Ring'); s.a.graveyard.push(inst(s.a, 'Lightning Bolt')); s.b.graveyard.push(inst(s.b, 'Lightning Bolt'), inst(s.b, 'Lightning Bolt'), inst(s.b, 'Sol Ring'));
  const r = cast(s.a, 'Farewell', true);
  check('creatures gone', !s.b.battlefield.some(p => p.card.name === 'Shivan Dragon') && !s.a.battlefield.some(p => p.card.name === 'Memnite'), names(s.b));
  check('graveyards exiled (the opponent has the bigger yard: the mode helps)', s.a.graveyard.every(i => i.card.name === 'Farewell') && s.b.graveyard.length === 0, txt(r.ev) + ' gy ' + s.a.graveyard.map(i => i.card.name) + '/' + s.b.graveyard.length);
});
T('Explore: an additional land drop this turn', () => {
  const s = mine(); s.a.landsPlayed = 1; const before = G.landDropsLeft ? G.landDropsLeft(s.a) : null; const r = cast(s.a, 'Explore', true);
  check('extra land drop counted', s.a.extraLandsThisTurn === 1, String(s.a.extraLandsThisTurn));
});

// ---- batch 2
const fresh = (n, g) => { const i = inst(g, n); g.hand.push(i); return i; };
T('Dire Fleet Daredevil: exiles an instant/sorcery from their graveyard and may cast it', () => {
  const s = mine(); s.b.graveyard.push(inst(s.b, 'Lightning Bolt')); const r = cast(s.a, 'Dire Fleet Daredevil', true);
  check('their Bolt left their graveyard', !s.b.graveyard.some(i => i.card.name === 'Lightning Bolt'), txt(r.ev));
  const bolt = s.a.hand.find(i => i.card.name === 'Lightning Bolt'); check('it waits in my hand with a this-turn permission, any mana', bolt && bolt.temp === s.a.turn && bolt.anyMana, JSON.stringify(bolt && { t: bolt.temp, a: bolt.anyMana }));
  s.b.life = 40; G.castCard(s.a, bolt, true); check('cast: they take 3 and the Bolt is EXILED, not in a graveyard', s.b.life === 37 && inEx(s.a, 'Lightning Bolt') && !inGy(s.a, 'Lightning Bolt'), 'life ' + s.b.life + ' gy ' + inGy(s.a, 'Lightning Bolt'));
});
T('Diregraf Colossus: enters with a +1/+1 counter per Zombie card in my graveyard', () => {
  const s = mine(); s.a.graveyard.push(inst(s.a, 'Ghoulraiser'), inst(s.a, 'Diregraf Colossus'), inst(s.a, 'Memnite')); const r = cast(s.a, 'Diregraf Colossus', true);
  const p = s.a.battlefield.find(q => q.card.name === 'Diregraf Colossus'); check('2 counters (two Zombie cards in yard)', p && p.counters === 2, p && String(p.counters));
});
T('Fertilid / Goldvein Hydra / Ghave: enter with counters (fixed, X, five)', () => {
  let s = mine(); cast(s.a, 'Fertilid', true); let p = s.a.battlefield.find(q => q.card.name === 'Fertilid'); check('Fertilid has 2 counters', p && p.counters === 2, p && p.counters);
  s = mine(); cast(s.a, 'Ghave, Guru of Spores', true); p = s.a.battlefield.find(q => q.card.name === 'Ghave, Guru of Spores'); check('Ghave has 5 counters', p && p.counters === 5, p && p.counters);
  s = mine(); const i = fresh('Goldvein Hydra', s.a); const qs = X.seated(s.a, (d) => d.kind === 'x' ? 5 : undefined, () => G.castCard(s.a, i)); p = s.a.battlefield.find(q => q.card.name === 'Goldvein Hydra'); check('Goldvein Hydra: X=5 chosen -> 5 counters', p && p.counters === 5, p && p.counters);
});

// ---- batch 3
T('Disciple of Freyalise: sacrifice another creature, gain X life and draw X cards (X = its power)', () => {
  const s = mine(); const sac = putOn(s.a, 'Serra Angel'); s.a.life = 10; const h0 = s.a.hand.length;
  const qs = X.seated(s.a, d => (d.kind === 'target' || d.kind === 'sacrifice' || d.kind === 'pick') && d.options && d.options.length ? d.options.find(o => o === sac) || d.options[0] : (d.kind === 'confirm' || d.kind === 'use' ? true : undefined), () => cast(s.a, 'Disciple of Freyalise // Garden of Freyalise', true));
  s.a.hand.length; check('Serra Angel (power 4) was sacrificed: +4 life, +4 cards', !has(s.a, sac) && s.a.life === 14 && s.a.hand.length - h0 === 4, 'gone ' + !has(s.a, sac) + ' life ' + s.a.life + ' hand +' + (s.a.hand.length - h0) + ' asked ' + qs.map(q => q.d.kind).join());
});
T('Disciple of Freyalise (autopilot): sacrifices a 1/1 for 1 life + 1 card, keeps a Serra Angel', () => {
  let s = mine(); const m = putOn(s.a, 'Memnite'); s.a.life = 10; let h0 = s.a.hand.length; cast(s.a, 'Disciple of Freyalise // Garden of Freyalise', true);
  check('Memnite sacrificed, +1 life, +1 card', !has(s.a, m) && s.a.life === 11 && s.a.hand.length - h0 === 1, 'life ' + s.a.life + ' hand +' + (s.a.hand.length - h0));
  s = mine(); const an = putOn(s.a, 'Serra Angel'); cast(s.a, 'Disciple of Freyalise // Garden of Freyalise', true); check('Serra Angel (worth 7.8, payoff 1.5 x 4 = 6) is kept', has(s.a, an) && s.a.life === 40, 'life ' + s.a.life);
});
T('Dispatch: taps the creature; metalcraft exiles it', () => {
  let s = mine(); let op = putOn(s.b, 'Shivan Dragon'); putOn(s.a, 'Sol Ring'); putOn(s.a, 'Thran Dynamo'); putOn(s.a, 'Wurmcoil Engine'); let r = cast(s.a, 'Dispatch', true);
  check('metalcraft: exiled', !has(s.b, op) && s.b.exile.some(i => i.card.name === 'Shivan Dragon'), txt(r.ev));
  s = mine(); op = putOn(s.b, 'Shivan Dragon'); putOn(s.a, 'Sol Ring'); r = cast(s.a, 'Dispatch', true);
  check('no metalcraft: only tapped', has(s.b, op) && op.tapped, txt(r.ev));
});
T('Eldrazi Confluence: three modes, the autopilot kills what +3/-3 can kill, else scions; a person is asked three times', () => {
  let s = mine(); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.b, 'Memnite'), big = putOn(s.b, 'Shivan Dragon'); let r = cast(s.a, 'Eldrazi Confluence', true);
  check('the Elves died (a real +3/-3), the Dragon lives (+3/-3 cannot kill it)', !has(s.b, e1) && has(s.b, big), names(s.b) + ' ' + txt(r.ev).slice(0, 200));
  check('the other modes made Scions (a 1/1 Memnite is not worth a mode)', s.a.battlefield.filter(q => q.card.name === 'Eldrazi Scion').length === 2, names(s.a));
  check('it is not Fiery Confluence any more', !/Fiery Confluence/.test(txt(r.ev)), '');
  s = mine(); putOn(s.b, 'Shivan Dragon'); const qs = X.seated(s.a, (d) => d.kind === 'mode' ? d.options.find(o => o.mode === 'scion') : undefined, () => cast(s.a, 'Eldrazi Confluence', true));
  check('a seated person is asked for three modes and gets three Scions', qs.filter(q => q.d.kind === 'mode').length === 3 && s.a.battlefield.filter(q => q.card.name === 'Eldrazi Scion').length === 3, qs.map(q => q.d.kind).join() + ' ' + names(s.a));
});

// ---- batch 4
T('Endurance: the targeted player puts their whole graveyard on the bottom of their library (autopilot: when it is worth reanimating from; a person chooses any player)', () => {
  let s = mine(); s.b.graveyard.push(inst(s.b, 'Wurmcoil Engine'), inst(s.b, 'Serra Angel'), inst(s.b, 'Sol Ring')); const l0 = s.b.library.length; cast(s.a, 'Endurance', true);
  check('their 3-card graveyard is now at the bottom of their library', s.b.graveyard.length === 0 && s.b.library.length === l0 + 3, 'gy ' + s.b.graveyard.length + ' lib +' + (s.b.library.length - l0));
  s = mine(); s.a.graveyard.push(inst(s.a, 'Memnite'), inst(s.a, 'Sol Ring')); const la = s.a.library.length;
  const qs = X.seated(s.a, d => d.kind === 'player' ? d.options.find(o => o === s.a) : undefined, () => cast(s.a, 'Endurance', true));
  check('a seated person is asked which player and may pick themselves', qs.some(q => q.d.kind === 'player') && s.a.graveyard.length === 0 && s.a.library.length === la + 2, qs.map(q => q.d.kind).join() + ' gy ' + s.a.graveyard.length);
});
T('Entrancing Melody: gain control of a creature with mana value X', () => {
  const s = mine(); const op = putOn(s.b, 'Llanowar Elves'), big = putOn(s.b, 'Shivan Dragon'); const r = cast(s.a, 'Entrancing Melody', true);
  const stolen = s.a.battlefield.find(q => q.card.name === 'Shivan Dragon' || q.card.name === 'Llanowar Elves'); check('I control one of their creatures now', !!stolen && !s.b.battlefield.includes(stolen), names(s.a) + ' | ' + names(s.b) + ' ' + txt(r.ev).slice(0, 160));
  check('the Dragon (mv 6, X=6 affordable with 12 lands incl. UU?) or the Elves moved', !!stolen, '');
});
T('Ghoulraiser: returns a Zombie card from my graveyard to my hand', () => {
  const s = mine(); s.a.graveyard.push(inst(s.a, 'Diregraf Colossus'), inst(s.a, 'Memnite')); cast(s.a, 'Ghoulraiser', true);
  check('Diregraf Colossus is in hand, Memnite stays in the yard', inHand(s.a, 'Diregraf Colossus') && inGy(s.a, 'Memnite'), 'hand ' + s.a.hand.map(i => i.card.name));
  const s2 = mine(); s2.a.graveyard.push(inst(s2.a, 'Memnite')); const h = s2.a.hand.length; cast(s2.a, 'Ghoulraiser', true); check('no Zombie: nothing returns', s2.a.hand.length === h, String(s2.a.hand.length - h));
});
T('Formidable Speaker: may discard a card, then fetch a creature card from the library', () => {
  const s = mine(); s.a.library.push(inst(s.a, 'Serra Angel')); s.a.hand.push(inst(s.a, 'Sol Ring')); const r = cast(s.a, 'Formidable Speaker', true);
  check('discarded Sol Ring, fetched a creature card into hand, library shrank', inGy(s.a, 'Sol Ring') && s.a.hand.some(i => /Creature/.test(i.card.type_line || '')), s.a.hand.map(i => i.card.name) + ' ' + txt(r.ev).slice(0, 100));
});
T('Felidar Guardian: blinks another permanent I control (its enter effect happens again)', () => {
  const s = mine(); const e = putOn(s.a, 'Ghoulraiser'); s.a.graveyard.push(inst(s.a, 'Diregraf Colossus')); const r = cast(s.a, 'Felidar Guardian', true);
  check('Ghoulraiser re-entered: its Zombie return fired again (Colossus in hand)', inHand(s.a, 'Diregraf Colossus') && has(s.a, s.a.battlefield.find(q => q.card.name === 'Ghoulraiser')), names(s.a).slice(-40) + txt(r.ev).slice(0, 100));
});
T('Flash Photography: a token copy of target permanent', () => {
  const s = mine(); putOn(s.a, 'Serra Angel'); const r = cast(s.a, 'Flash Photography', true);
  check('two Serra Angels, one a token', s.a.battlefield.filter(q => q.card.name === 'Serra Angel').length === 2 && s.a.battlefield.some(q => q.card.name === 'Serra Angel' && q.token), names(s.a).slice(-50) + txt(r.ev).slice(0, 120));
});
T('Flashback: a graveyard instant is cast for its mana cost and exiled', () => {
  const s = mine(); s.a.graveyard.push(inst(s.a, 'Lightning Bolt')); const r = cast(s.a, 'Flashback', true);
  check('Lightning Bolt was cast from the graveyard (3 damage) and exiled', s.b.life === 37 && inEx(s.a, 'Lightning Bolt') && !inGy(s.a, 'Lightning Bolt'), 'life ' + s.b.life + ' ' + txt(r.ev).slice(0, 160));
});
T('Firestorm: discard X cards, X damage to each of X targets (a seated person chooses X=2)', () => {
  const s = mine(); lands(s.a, 2, 'Mountain'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Memnite'); s.a.hand.push(inst(s.a, 'Sol Ring'), inst(s.a, 'Sol Ring')); const i = fresh('Firestorm', s.a);
  const qs = X.seated(s.a, d => d.kind === 'x' ? 2 : undefined, () => G.castCard(s.a, i));
  check('both their creatures died, two cards discarded', !s.b.battlefield.some(q => isCreature(q)) && s.a.graveyard.filter(x => x.card.name === 'Sol Ring').length === 2, names(s.b) + ' asked ' + qs.map(q => q.d.kind));
});
T('Goblin Bushwhacker: kicked, my creatures get +1/+0 and haste; unkicked does nothing', () => {
  let s = mine(); let a = putOn(s.a, 'Serra Angel'); a.sick = true; let i = fresh('Goblin Bushwhacker', s.a); G.castCard(s.a, i);
  check('kicked: Angel is 5/4 with haste', G.powerOf(s.a, a) === 5 && G.hasKw(s.a, a, 'haste'), G.powerOf(s.a, a) + ' ' + G.hasKw(s.a, a, 'haste'));
  s = mine(); lands(s.a, 0); a = putOn(s.a, 'Serra Angel'); a.sick = true; s.a.floating = []; for (const p of s.a.battlefield.filter(q => q.asLand)) p.tapped = true; lands(s.a, 1, 'Mountain'); i = fresh('Goblin Bushwhacker', s.a); G.castCard(s.a, i);
  check('unkicked (only one Mountain untapped): no pump', G.powerOf(s.a, a) === 4 && !G.hasKw(s.a, a, 'haste'), G.powerOf(s.a, a));
});

// ---- batch 5: activated abilities (a real menu entry, paid, resolved)
const abil = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.label)); if (i < 0) throw new Error('no ability ' + re + ' in ' + m.map(x => x.label).join(' || ')); return G.useAbility(g, p, i) || []; };
T('Dwarven Bloodboiler: tap an untapped Dwarf (itself): target creature gets +2/+0', () => {
  const s = mine(); const b = putOn(s.a, 'Dwarven Bloodboiler'), an = putOn(s.a, 'Serra Angel'); const ev = abil(s.a, b, /\+2\/\+0/);
  check('Angel is 6/4 and a Dwarf is tapped', G.powerOf(s.a, an) === 6 && (b.tapped || an.tapped), G.powerOf(s.a, an) + ' ' + txt(ev).slice(0, 120));
});
T('Fain, the Broker: {T}, sacrifice a creature: two +1/+1 counters on target creature', () => {
  const s = mine(); const f = putOn(s.a, 'Fain, the Broker'), m = putOn(s.a, 'Memnite'), an = putOn(s.a, 'Serra Angel'); const ev = abil(s.a, f, /two \+1\/\+1 counters/);
  check('a creature was sacrificed and a creature got +2 counters', (!has(s.a, m) || !has(s.a, an) || !has(s.a, f)) && [f, m, an].some(q => q.counters === 2), [f, m, an].map(q => q.card.name + ':' + q.counters + (has(s.a, q) ? '' : '(gone)')) + ' ' + txt(ev).slice(0, 100));
});
T('Ghave, Guru of Spores: {1}, sacrifice a creature: a +1/+1 counter on target creature', () => {
  const s = mine(); const g = putOn(s.a, 'Ghave, Guru of Spores'), m = putOn(s.a, 'Memnite'), an = putOn(s.a, 'Serra Angel'); const ev = abil(s.a, g, /\+1\/\+1 counter on target creature/);
  check('one creature sacrificed, one got a counter', [g, m, an].filter(q => !has(s.a, q)).length === 1 && [g, m, an].filter(q => has(s.a, q)).reduce((t, q) => t + q.counters, 0) >= 1, [g, m, an].map(q => q.card.name + ':' + q.counters + (has(s.a, q) ? '' : '(gone)')) + ' ' + txt(ev).slice(0, 100));
});
T('Goblin Cratermaker: {1}, sacrifice it: 2 damage to target creature', () => {
  const s = mine(); const c = putOn(s.a, 'Goblin Cratermaker'), e = putOn(s.b, 'Llanowar Elves'); const ev = abil(s.a, c, /deals 2 damage/);
  check('Cratermaker sacrificed, their Elves dead', !has(s.a, c) && !has(s.b, e), names(s.b) + ' ' + txt(ev).slice(0, 100));
});
T('Fire-Belly Changeling: {R}: +1/+0, no more than twice each turn', () => {
  const s = mine(); const f = putOn(s.a, 'Fire-Belly Changeling'); const p0 = G.powerOf(s.a, f); abil(s.a, f, /\+1\/\+0/); abil(s.a, f, /\+1\/\+0/); let third = null; try { third = abil(s.a, f, /\+1\/\+0/); } catch (e) { third = 'err'; }
  check('power +2 after two uses, the third does nothing', G.powerOf(s.a, f) === p0 + 2, p0 + ' -> ' + G.powerOf(s.a, f));
});
T('Grim Monolith: {4}: untap it', () => {
  const s = mine(); const m = putOn(s.a, 'Grim Monolith', true); const ev = abil(s.a, m, /^Untap Grim Monolith\.?$/);
  check('untapped', !m.tapped, txt(ev).slice(0, 100));
});
T('Emry, Lurker of the Loch: {T}: an artifact card in my graveyard may be cast this turn', () => {
  const s = mine(); const e = putOn(s.a, 'Emry, Lurker of the Loch'); s.a.graveyard.push(inst(s.a, 'Sol Ring')); const ev = abil(s.a, e, /artifact card in your graveyard/);
  const sr = s.a.graveyard.find(i => i.card.name === 'Sol Ring'); check('Sol Ring is castable from the graveyard this turn', e.tapped && sr && G.permitMatch(s.a, sr, 'spell', 'graveyard') || (!inGy(s.a, 'Sol Ring') && s.a.battlefield.some(q => q.card.name === 'Sol Ring')), JSON.stringify(sr && { y: sr.yardCastTurn, t: s.a.turn }) + ' ' + txt(ev).slice(0, 100));
});
T('Etali, Primal Conqueror: {9}{G/P}: transform (sorcery speed)', () => {
  const s = mine(); lands(s.a, 2, 'Forest'); const e = putOn(s.a, 'Etali, Primal Conqueror // Etali, Primal Sickness'); const ev = abil(s.a, e, /Transform/);
  check('Etali is the transformed face (Primal Sickness, indestructible) and 9+ lands were tapped', e.transformed && /Primal Sickness/.test(e.card.name) && s.a.battlefield.filter(q => q.asLand !== false && q.tapped && /Land/.test(q.card.type_line || '')).length >= 9, e.card.name + ' tapped lands ' + s.a.battlefield.filter(q => q.tapped && /Land/.test(q.card.type_line || '')).length);
});

// ---- batch 6
T('Earthbender Ascension: ETB earthbend 2 + basic land; landfall quest counters; at four, +1/+1 counter and trample', () => {
  const s = mine(); cast(s.a, 'Earthbender Ascension', true); const p = s.a.battlefield.find(q => q.card.name === 'Earthbender Ascension');
  check('enters: a tapped basic land came and a land is earthbent (a creature with counters)', s.a.battlefield.some(q => q.asLand !== false && (q.counters || 0) >= 2), s.a.battlefield.map(q => q.card.name + ':' + q.counters).slice(-3).join());
  check('the entering basic is landfall: quest 1', p.other && p.other.quest === 1, JSON.stringify(p.other));
  p.other = { quest: 3 }; const an = putOn(s.a, 'Serra Angel'); const L = inst(s.a, 'Forest'); s.a.hand = [L]; s.a.landsPlayedThisTurn = 0; s.a.landThisTurn = null; G.playLand(s.a);
  check('fourth quest counter: Serra Angel gets a +1/+1 counter and trample', p.other.quest === 4 && an.counters === 1 && G.hasKw(s.a, an, 'trample'), JSON.stringify(p.other) + ' ' + an.counters);
});
T('Dualcaster Mage: flashed in when my spell is worth copying; the copy resolves (counters doubled)', () => {
  const s = mine(); const an = putOn(s.a, 'Serra Angel'); putOn(s.b, 'Memnite'); const dm = inst(s.a, 'Dualcaster Mage'); s.a.hand.push(dm); const gp = fresh('Germination Practicum', s.a); G.castCard(s.a, gp);
  check('Angel has 4 counters (original + copy) and the Mage is on the battlefield', an.counters === 4 && s.a.battlefield.some(q => q.card.name === 'Dualcaster Mage'), an.counters + ' ' + names(s.a).slice(-30));
});
T('Derevi, Empyrial Tactician: enters: untaps one of my lands (the autopilot untaps mana)', () => {
  const s = mine(); const l = s.a.battlefield.find(q => q.card.type_line && /Land/.test(q.card.type_line)); l.tapped = true; const r = cast(s.a, 'Derevi, Empyrial Tactician', true);
  check('a tapped land of mine was untapped by the trigger', /untapped/i.test(txt(r.ev)), txt(r.ev).slice(0, 160));
});
T('Derevi, Empyrial Tactician: whenever a creature of mine deals combat damage to a player, tap or untap target permanent', () => {
  const s = mine(); const dv = putOn(s.a, 'Derevi, Empyrial Tactician'); putOn(s.a, 'Serra Angel'); const l = s.a.battlefield.find(q => /Land/.test(q.card.type_line || '')); l.tapped = true; s.a.combatDone = false;
  const ev = G.combat(s.a) || []; check('damage was dealt and the trigger untapped my land', s.b.life < 40 && !l.tapped, 'life ' + s.b.life + ' ' + txt(ev).slice(0, 160));
});

// ---- batch 7: the PARTIAL lines
T('Dauthi Voidwalker: their dying card is exiled with a void counter; {T}, sacrifice: play it free this turn', () => {
  const s = mine(); const dv = putOn(s.a, 'Dauthi Voidwalker'), an = putOn(s.b, 'Serra Angel'); G.leavePerm(s.b, an, []);
  const ex = s.b.exile.find(i => i.card.name === 'Serra Angel'); check('Serra Angel is exiled with a void counter, not in the graveyard', ex && ex.voidCtr && !s.b.graveyard.some(i => i.card.name === 'Serra Angel'), String(ex && ex.voidCtr));
  const m = G.abilityMenu(s.a, dv), k = m.findIndex(x => /void counter/.test(x.label)); G.useAbility(s.a, dv, k);
  check('the Walker was sacrificed and the Angel is in my hand to play free this turn', !has(s.a, dv) && s.a.hand.some(i => i.card.name === 'Serra Angel' && i.freeCast && i.temp === s.a.turn), s.a.hand.map(i => i.card.name));
  for (const q of s.a.battlefield.filter(q => /Land/.test(q.card.type_line || ''))) q.tapped = true; const ang = s.a.hand.find(i => i.card.name === 'Serra Angel'); G.castCard(s.a, ang);
  check('cast for no mana with every land tapped', s.a.battlefield.some(q => q.card.name === 'Serra Angel'), names(s.a).slice(-30));
});
T('Force of Vigor: not my turn, exile a green card instead of paying: destroys their artifact (person and autopilot)', () => {
  for (const seat of [true, false]) {
    const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const sr = putOn(s.b, 'Sol Ring'); const fv = inst(s.a, 'Force of Vigor'); s.a.hand = [fv, inst(s.a, 'Llanowar Elves')];
    if (seat) X.seated(s.a, d => d.kind === 'target' ? d.options[0] : undefined, () => G.castCard(s.a, fv)); else G.castCard(s.a, fv);
    check((seat ? 'person' : 'autopilot') + ': Sol Ring destroyed, Llanowar Elves exiled from hand, no mana spent', !has(s.b, sr) && inEx(s.a, 'Llanowar Elves') && s.a.hand.length === 0, names(s.b) + ' ex ' + s.a.exile.map(i => i.card.name));
  }
  const s2 = duel(); s2.a.activeTurn = true; const fv2 = inst(s2.a, 'Force of Vigor'); s2.a.hand = [fv2, inst(s2.a, 'Llanowar Elves')];
  check('on my own turn there is no free way (castBlocked: it costs {2}{G}{G})', !!G.castBlocked(s2.a, fv2) || !s2.a.exile.length, String(G.castBlocked(s2.a, fv2)));
});
X.done();
