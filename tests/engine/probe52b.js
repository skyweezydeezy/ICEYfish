const X = require('./ct51-lib.js')(['Shatterskull Smashing // Shatterskull, the Hammer Pass']);
const { G, D, check, by, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, offered } = X;
const N='Shatterskull Smashing // Shatterskull, the Hammer Pass';
console.log(JSON.stringify(X.by(N).a.spellFx), JSON.stringify(X.by(N).a.cost));
const s = duel(); const a1 = putOn(s.b, 'Serra Angel'), a2 = putOn(s.b, 'Wurmcoil Engine'), a3 = putOn(s.b, 'Llanowar Elves'); lands(s.a, 4, 'Mountain'); s.a.xValue = 3; const ev = cast(s.a, N, true); console.log('b', names(s.b), 'dmg', s.b.battlefield.map(p => p.card.name + ':' + (p.dmg||0)).join());
