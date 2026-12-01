// Teach ct52, batch 2, part F: Shatterskull Smashing (X damage divided, twice X from 6) and the lines that could not be built (they read 'partial').
const SS = 'Shatterskull Smashing // Shatterskull, the Hammer Pass';
const X = require('./ct51-lib.js')([SS, 'Nightmare Moon // Princess Luna', 'Karn Liberated', 'Discord, Lord of Disharmony', 'Applejack', 'Fluttershy', 'Pinkie Pie', 'Rarity', 'Lightning Bolt']);
const { G, D, check, by, inst, putOn, lands, T, seated, duel, cast, has, inGy, names } = X;
const run = (X0, setup) => { const s = duel(); const big = putOn(s.b, 'Wurmcoil Engine'), ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'); if (setup) setup(s, { big, ang, el }); lands(s.a, 8, 'Mountain'); const i = inst(s.a, SS); i.extraX = X0 - 1; s.a.hand.push(i); const ev = G.castCard(s.a, i, true) || []; G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev); return { s, big, ang, el }; };
T('Shatterskull Smashing: X damage divided among up to two targets; twice X when X is 6 or more; damage is MARKED (a big creature survives a small share)', () => {
  { const r = run(6); check('X = 6 deals 12: Wurmcoil Engine (6) and Serra Angel (4) are both destroyed (two targets at most: the Elves live)', !has(r.s.b, r.big) && !has(r.s.b, r.ang) && has(r.s.b, r.el), names(r.s.b)); }
  { const r = run(4); check('X = 4 (no doubling): Serra Angel (toughness 4) dies, Wurmcoil Engine (6) does not', !has(r.s.b, r.ang) && has(r.s.b, r.big), names(r.s.b)); }
  { const s = duel(); const big = putOn(s.b, 'Wurmcoil Engine'); lands(s.a, 8, 'Mountain'); const i3 = inst(s.a, SS); i3.extraX = 2; s.a.hand.push(i3); const qs = seated(s.a, (d) => d.kind === 'target' && d.what === 'divideX' ? [big] : undefined, () => { G.castCard(s.a, i3, true); }); G.flushLeaves(s.b, []);
    check('a person chooses the target: 3 damage to Wurmcoil Engine is marked (it lives, damage 3), not removal', has(s.b, big) && big.dmg === 3, 'dmg ' + big.dmg + ' asked ' + qs.map(x => x.d.kind + ':' + (x.d.what || ''))); }
});
T('lines that cannot be built read PARTIAL, never neutral: Nightmare Moon (night, "anypony may help pay"), Karn Liberated -14 (restart the game), the My Little Pony toy/art cards', () => {
  for (const [n, re] of [['Nightmare Moon // Princess Luna', /nighttime/], ['Nightmare Moon // Princess Luna', /Anypony may activate/], ['Nightmare Moon // Princess Luna', /outside the game with a moon/], ['Karn Liberated', /Restart the game/], ['Applejack', /Family Gathering/], ['Discord, Lord of Disharmony', /random nonland Magic card name/], ['Fluttershy', /creature with a tail/], ['Pinkie Pie', /smile in its art/], ['Rarity', /My Little Pony/]]) { const r = by(n).a.coverage.find(v => re.test(v.text)); check(n + ': "' + String(re).slice(1, 24) + '" reads partial', !!r && r.status === 'partial', r && r.status); }
});
X.done();
