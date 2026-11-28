// T-145: the unread sentences of each non-ok line:  node tools/engine/t145-unread.js "Card" ...   (or --builtin: every card of the built-in decks)
const L=require('./lib.js'),G=L.engine(),fs=require('fs'),path=require('path');
let names=process.argv.slice(2);
if(names[0]==='--builtin'){const s=new Set();const d=path.join(__dirname,'../../goldfish/static/decks');for(const f of fs.readdirSync(d))for(const l of fs.readFileSync(path.join(d,f),'utf8').split('\n')){const m=l.match(/^\d+x?\s+(.+?)(?:\s+\(\w+\).*)?$/);if(m&&L.db().byName.get(m[1].trim()))s.add(m[1].trim());}names=[...s];}
for(const n of names){const c=L.db().byName.get(n);if(!c)continue;const a=G.analyze(Object.assign({qty:1},c),['W','U','B','R','G']);const cov=(a.a||a).coverage||[];for(const r of cov)if(r.status==='partial'&&r.unread)console.log(n,'|',(r.text||'').slice(0,120),'=>',r.unread.map(u=>u.slice(0,90)).join(' ## '))}
