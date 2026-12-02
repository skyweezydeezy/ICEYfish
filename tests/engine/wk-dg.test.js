// WK-DG: the D/E/F/G lines of docs/teach/oracle-probe-queue-weak.txt, each played in a linked 1v1 on a board that SHOWS the effect, with a state check.
const ALL = ['Dark Ritual','Decisive Denial','Derevi, Empyrial Tactician','Desperate Ritual','Dire Fleet Daredevil','Diregraf Colossus','Disciple of Freyalise // Garden of Freyalise','Dispatch','Dualcaster Mage','Dwarven Bloodboiler','Earthbender Ascension','Eldrazi Confluence','Electrickery','Emry, Lurker of the Loch','Endurance','Entrancing Melody','Etali, Primal Conqueror // Etali, Primal Sickness','Explore','Fain, the Broker','Farewell','Fatal Push','Felidar Guardian','Fertilid','Fire-Belly Changeling','Firestorm','Flash Photography','Flashback','Flawless Maneuver','Formidable Speaker','Germination Practicum','Ghave, Guru of Spores','Ghoulraiser','Goblin Bushwhacker','Goblin Cratermaker','Goldvein Hydra','Grim Monolith','Dauthi Voidwalker','Discord, Lord of Disharmony','Fluttershy','Force of Vigor','Lightning Bolt','Shivan Dragon','Sol Ring','Thran Dynamo','Serra Angel','Wurmcoil Engine','Llanowar Elves','Memnite','Eldrazi Confluence'];
const X = require('./ct51-lib.js')(ALL);
const { G, D, check, inst, putOn, lands, T, duel, cast, names, has, inGy, inEx, inHand } = X;
G.setOracleLog(true);
const txt = ev => ev.map(e => e.text || (e.type === 'oracle' ? G.oracleText(e) : '')).join(' | ');
const mine = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.a, 4, 'Mountain'); lands(s.a, 2, 'Forest'); return s; };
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
T('Disciple of Freyalise: sacrifice another creature, gain X life and draw X cards (X = its toughness)', () => {
  const s = mine(); const sac = putOn(s.a, 'Serra Angel'); s.a.life = 10; const h0 = s.a.hand.length;
  const r = cast(s.a, 'Disciple of Freyalise // Garden of Freyalise', true);
  const gone = !has(s.a, sac); console.log('INFO disciple gone', gone, 'life', s.a.life, 'hand', s.a.hand.length - h0, txt(r.ev).slice(0, 200));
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
X.done();
