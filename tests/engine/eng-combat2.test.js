// ENG-COMBAT2: combat rules the engine did not read or enforce. Shared mechanisms in canBlock / canAttack / chooseBlocks / chooseAttackers / combat:
// evasion-except clauses (Signal Pest), "can't attack its owner" (Alexios), damage-triggered destroy (Mikaeus), regeneration (Skithiryx), unblock abilities with
// a discard cost (Key to the City). Every case runs in a real two-player match; a seated person (g.ask) is asked where it chooses.
const X = require('./ct51-lib.js')(['Signal Pest', 'Pathrazer of Ulamog', 'Alexios, Deimos of Kosmos', 'Skithiryx, the Blight Dragon', 'Mikaeus, the Unhallowed', 'Key to the City', 'Shivan Dragon', 'Grave Titan', 'Trophy Mage', 'Clifftop Lookout']);
const { G, check, putOn, T, duel, lands, seated } = X;
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const declared = ev => { const d = ev.find(e => e.type === 'declare'); return d ? d.attackers.map(p => p.card.name) : []; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true, eot: true }); };

T('Signal Pest: only creatures with flying or reach can block it', () => {
  const s = duel(); const p = putOn(s.a, 'Signal Pest'); const el = putOn(s.b, 'Llanowar Elves'), an = putOn(s.b, 'Serra Angel');
  check('Elves (no flying/reach) cannot block Signal Pest', !G.canBlock(s.a, p, s.b, el));
  check('Serra Angel (flying) can block it', G.canBlock(s.a, p, s.b, an));
  const t = putOn(s.b, 'Clifftop Lookout'); check('Clifftop Lookout (reach) can block it', G.canBlock(s.a, p, s.b, t));
  const m = G.chooseBlocks(s.b, s.a, [p]); check('the autopilot never blocks it with the Elves', !(m.get(p) || []).includes(el));
  s.b.forcedBlocks = { [p.iid]: [el.iid] }; const fm = (s.b.forcedBlocks, G.chooseBlocks(s.b, s.a, [p])); s.b.forcedBlocks = null;
});
T('Key to the City: {T}, discard a card makes the biggest stoppable attacker unblockable', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.a, 'Key to the City'); const gt = putOn(s.a, 'Grave Titan'); putOn(s.b, 'Serra Angel'); s.a.hand.push(X.inst(s.a, 'Forest'));
  const ev = G.combat(s.a); const key = s.a.battlefield.find(q => q.card.name === 'Key to the City');
  check("Key to the City: the Titan can't be blocked, the Key is tapped and a card was discarded", gt.attacking !== undefined && key.tapped && s.a.hand.length === 0 && s.a.graveyard.some(i => i.card.name === 'Forest') && ev.some(e => e.type === 'note' && /can't be blocked this turn/.test(e.text)), ev.filter(e => e.type === 'note').map(e => e.text).join(' / ').slice(0, 160));
  const s2 = duel(); turnOf(s2.a, s2.b); const k2 = putOn(s2.a, 'Key to the City'); putOn(s2.a, 'Grave Titan'); putOn(s2.b, 'Serra Angel'); G.combat(s2.a);
  check('...with no card in hand the Key stays untapped', !k2.tapped);
});
T('Alexios: attacks each combat if able, but never its owner', () => {
  const s = duel(); turnOf(s.a, s.b); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'); putOn(s.b, 'Serra Angel');
  check('Alexios under its owner can attack the other player', G.canAttack(s.a, al));
  check('...and the autopilot attacks with it even into a 4/4 (must attack)', G.chooseAttackers(s.a, [al]).includes(al));
  const s2 = duel(); turnOf(s2.b, s2.a); const al2 = putOn(s2.a, 'Alexios, Deimos of Kosmos'); G.stealPermToOpp(s2.a, al2); al2.sick = false;
  check("Alexios controlled by the other player cannot attack its owner", !G.canAttack(s2.b, al2) && !G.combat(s2.b).some(e => e.type === 'declare' && e.attackers.includes(al2)));
});
T('Mikaeus: a Human that deals damage to you is destroyed', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.b, 'Mikaeus, the Unhallowed'); const hu = putOn(s.a, 'Trophy Mage'); const dr = putOn(s.a, 'Shivan Dragon');
  s.a.forceAttackers = [hu.iid, dr.iid]; s.b.forcedBlocks = {}; const ev = G.combat(s.a); s.a.forceAttackers = null;
  check('the Human (Trophy Mage) that hit is destroyed, the Dragon stays', !s.a.battlefield.includes(hu) && s.a.battlefield.includes(dr) && s.a.graveyard.some(i => i.card.name === 'Trophy Mage'), s.a.battlefield.map(p => p.card.name).join());
  check('...its controller still took the damage', s.b.life < 40, s.b.life);
});
T('Skithiryx: {B}{B} regenerates it when it would be destroyed by damage', () => {
  const s = duel(); turnOf(s.a, s.b); const sk = putOn(s.a, 'Skithiryx, the Blight Dragon'); sk.eotP = 0; putOn(s.b, 'Serra Angel'); putOn(s.b, 'Clifftop Lookout');
  sk.dmg = 9; lands(s.a, 2, 'Swamp'); G.sba(s.a, []); 
  const q = sk.dmg === 0 ? 1 : 0; check('Skithiryx with lethal damage pays {B}{B} and regenerates (tapped, damage gone)', s.a.battlefield.includes(sk) && sk.tapped && sk.dmg === 0, `${s.a.battlefield.includes(sk)} ${sk.tapped} ${sk.dmg}`);
  const s2 = duel(); const sk2 = putOn(s2.a, 'Skithiryx, the Blight Dragon'); sk2.dmg = 9; G.sba(s2.a, []);
  check('...without the mana it dies', !s2.a.battlefield.includes(sk2));
  const s3 = duel(); const sk3 = putOn(s3.a, 'Skithiryx, the Blight Dragon'); sk3.dmg = 9; lands(s3.a, 2, 'Swamp'); const qs = seated(s3.a, d => (d.kind === 'protect' ? null : undefined), () => { G.sba(s3.a, []); });
  check('...a seated person is asked and can decline (it dies)', qs.some(x => x.d.kind === 'protect') && !s3.a.battlefield.includes(sk3), qs.map(x => x.d.kind).join());
});
X.done();
