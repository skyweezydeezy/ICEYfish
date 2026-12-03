// INT-C (v317 integration): ONE implementation of the enters-trigger counters after merging CT61 (Mystic Snake, Spellstutter Sprite) onto v316 (fam-4's Sprite
// from hand, FIX-350B's Torpor gate). Oracle:
//   Spellstutter Sprite: "When this creature enters, counter target spell with mana value X or less, where X is the number of Faeries you control."
//     Changelings are Faeries (702.73a); X is counted when the trigger resolves; Torpor Orb / Elesh Norn (on ANY seat) stop the trigger.
//   Mystic Snake: "When this creature enters, counter target spell." Torpor Orb stops it too.
//   Hope-Ender Coatl: "When you cast this spell, counter target spell an opponent controls unless they pay {1}." A CAST trigger: Torpor Orb does not stop it.
// Run: node tests/run.js int-c
const X = require('./ct51-lib.js')(['Spellstutter Sprite', 'Mystic Snake', 'Hope-Ender Coatl', 'Torpor Orb', 'Changeling Outcast', 'Faerie Seer', 'Wrath of God', 'Serra Angel', 'Memnite']);
const { G, check, putOn, lands, T, duel, cast, inst } = X;
const isOn = (g, n) => g.battlefield.some(p => p.card.name === n);
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };

T('one parse: Spellstutter Sprite reads ok with the enters-trigger counter (faerieX), no leftover faerieMv', () => {
  const s = duel(); const sp = inst(s.b, 'Spellstutter Sprite'), k = sp.card.a.counter;
  check('counter.etbCreature and faerieX; no faerieMv / creature path', k && k.etbCreature && k.faerieX && !k.faerieMv && !k.creature, JSON.stringify(k));
  check('an etb trigger with counterPendingSpell', sp.card.a.triggers.some(t => t.kinds.includes('etb') && t.fx.some(f => f.type === 'counterPendingSpell' && f.faerieX)));
});

T('Duel auto: changelings are Faeries: Sprite + three Changeling Outcasts = X 4 counters Wrath of God (mv 4); without them it does not', () => {
  for (const ch of [3, 0]) {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); lands(s.b, 2, 'Island');
    for (let i = 0; i < ch; i++) putOn(s.b, 'Changeling Outcast'); const ang = putOn(s.b, 'Serra Angel'); const sp = inst(s.b, 'Spellstutter Sprite'); s.b.hand.push(sp);
    cast(s.a, 'Wrath of God', true);
    if (ch) check('3 changelings + Sprite: Wrath countered, Angel lives, Sprite entered', X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(ang) && isOn(s.b, 'Spellstutter Sprite'), X.names(s.b));
    else check('no other Faerie: Wrath (mv 4 > 1) resolves, the Sprite stays in hand', !s.b.battlefield.includes(ang) && s.b.hand.includes(sp), X.names(s.b));
  }
});

T('X on resolution: counterPendingSpell re-counts the Faeries (a Faerie gone before it resolves: out of reach, the spell is not countered)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains');
  const seers = [putOn(s.b, 'Faerie Seer'), putOn(s.b, 'Faerie Seer')]; const spr = putOn(s.b, 'Spellstutter Sprite');
  const sp = inst(s.a, 'Wrath of God'); s.a.pendingSpell = { inst: sp, caster: s.a };
  s.b.pendingSpell = s.a.pendingSpell; s.b.battlefield.splice(s.b.battlefield.indexOf(seers[0]), 1);          // one Seer left the battlefield before the trigger resolved: X = 2
  const ev = []; G.applyEffects(s.b, [{ type: 'counterPendingSpell', faerieX: true }], spr, ev, null);
  check('X = 2 < mv 4: not countered', !s.a.pendingSpell.exiled, ev.map(e => e.text).join('|'));
  s.b.battlefield.push(seers[0], putOn(s.b, 'Faerie Seer')); const ev2 = []; G.applyEffects(s.b, [{ type: 'counterPendingSpell', faerieX: true }], spr, ev2, null);
  check('X = 4: countered', !!s.a.pendingSpell.exiled, ev2.map(e => e.text).join('|'));
});

T('Pod: Torpor Orb on a THIRD seat (neither caster nor responder) stops Mystic Snake and Spellstutter Sprite; Hope-Ender Coatl (cast trigger) still counters', () => {
  for (const card of ['Mystic Snake', 'Spellstutter Sprite', 'Hope-Ender Coatl']) for (const torpor of [false, true]) {
    const gs = pod4(); lands(gs[0], 5, 'Plains'); if (torpor) putOn(gs[2], 'Torpor Orb');
    if (card === 'Mystic Snake') { lands(gs[1], 2, 'Forest'); lands(gs[1], 2, 'Island'); } else lands(gs[1], 4, 'Island');
    if (card === 'Spellstutter Sprite') for (let i = 0; i < 4; i++) putOn(gs[1], 'Faerie Seer');
    gs[1].hand.push(inst(gs[1], card));
    cast(gs[0], 'Serra Angel', true);
    const res = isOn(gs[0], 'Serra Angel'), stop = torpor && card !== 'Hope-Ender Coatl';
    check(`${card}, Torpor Orb on seat 3 ${torpor ? 'on' : 'off'}: Serra Angel ${stop ? 'resolves' : 'is countered'}`, stop ? res : (!res && X.inGy(gs[0], 'Serra Angel')), X.names(gs[0]) + ' / ' + X.names(gs[1]));
    if (card !== 'Hope-Ender Coatl') check(`${card} entered the battlefield either way (the creature spell resolves)`, isOn(gs[1], card), X.names(gs[1]));
  }
});
X.done();
