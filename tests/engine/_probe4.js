const X = require('./ct51-lib.js')(['Worldgorger Dragon','Animate Dead','Sol Ring','Mulldrifter','Serra Angel','Swamp','Island']);
const { G, D, check, putOn, lands, inst, T, duel, by } = X;
const onBf = (g, n) => g.battlefield.find(q => q.card.name === n);
const txt = ev => ev.map(e=>e.text).filter(Boolean).join(' | ').slice(0,900);
T('worldgorger commander', () => { const g=X.bare(); const c=putOn(g,'Serra Angel'); c.card=Object.assign({},c.card,{commander:true}); putOn(g,'Mulldrifter'); const ev=[]; X.putOn(g,'Worldgorger Dragon',false,ev); console.log('bf',X.names(g),'ex',g.exile.map(i=>i.card.name),'cmd',g.command.map(i=>i.card.name)); });
T('worldgorger loop', () => { const g=X.bare(); lands(g,4,'Swamp'); const t0=Date.now(); const d=X.inst(g,'Worldgorger Dragon'); g.graveyard.push(d); const ad=X.inst(g,'Animate Dead'); g.hand.push(ad); const ev=G.castCard(g,ad,true)||[]; G.flushLeaves(g,ev); console.log('ms',Date.now()-t0,'bf',X.names(g),'ex',g.exile.length,'gy',g.graveyard.map(i=>i.card.name), txt(ev).slice(0,400)); });
