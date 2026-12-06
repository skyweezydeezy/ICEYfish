#!/usr/bin/env node
// Every-default sweep: a seated person who answers every question with the autopilot's pick must play the autopilot's game exactly.
// Every ordered pair of the fixture decks, seeds 11 and 12 (--seeds 23,24), the person in seat 0 or 1 by seed parity, up to 14 rounds;
// each turn is played with D.resolveSync(D.playPlan) beside a copy nobody plays, and D.dump is compared after every turn.
//   node tools/every-default-sweep.js            all pairs (about 2 minutes)
//   PRIORITY=1 node tools/every-default-sweep.js   the same with opts.priority on and a question at every step (T-127)
//   FUZZY=1 node tools/every-default-sweep.js     the same with "Guess unknown rules" on (T-131: guessed lines play like their template; the person must still play the autopilot's game)
//   node tools/every-default-sweep.js 0 4        part 0 of 4 (run the four parts side by side)
//   node tools/every-default-sweep.js --jobs=4   all pairs on 4 processes (default: one per core; --jobs=1 = in this process). The output is byte-identical to a single process:
//                                                every pair is a unit, units are played anywhere and merged in pair order (TOOL-REGRESS)
// Prints 'bad 0' when nothing differs; a DIVERGE line names the pair, seed, seat and round. Exit code 1 on any difference.
const fs=require('fs'),R=require('path').join(__dirname,'..'),G=require(R+'/goldfish/static/sim.js'),D=require(R+'/goldfish/static/decide.js');
if(process.env.FUZZY)G.setFuzzy(JSON.parse(fs.readFileSync(R+'/goldfish/static/data/fuzzy-index.json','utf8')));          // T-131: off unless asked for; the default sweep, the fingerprint and the bench never guess
const names=fs.readdirSync(R+'/tests/fixtures').filter(f=>f.endsWith('-loaded.json')).map(f=>f.replace('-loaded.json','')).filter(n=>!/combo-pieces|punishers|locks|chosen/.test(n));
const L={};names.forEach(n=>{const r=JSON.parse(fs.readFileSync(R+'/tests/fixtures/'+n+'-loaded.json','utf8'));L[n]=r;});
const O={turns:25,onPlay:false,minLands:2,maxLands:5,freeMulligan:true,minHandSize:5,oppLife:40,prioritizeCommander:true};
if(process.env.PRIORITY){O.priority=true;O.autoPass='never';}          // T-127: the priority round on, asking at every step: taking every default (Pass) must still be the autopilot's game
// GUIDE_PLANS=1: every fixture deck plays with a made-up combo-hold plan (its four cheapest spells as two two-card combos), so the seated person's
// defaults are compared with the autopilot's game WITH holds too (docs/guides/README.md)
const planOf=n=>{if(!process.env.GUIDE_PLANS)return {};const c=L[n].cards.filter(x=>!/\bLand\b/.test(x.type_line||'')&&!x.commander).sort((a,b)=>(a.cmc||0)-(b.cmc||0)).slice(0,4).map(x=>x.name);
 return {plan:{combos:[{slots:[[c[0]],[c[1]]]},{slots:[[c[2]],[c[3]]]}]}};};
const argv=process.argv.slice(2);
const flag=k=>{const i=argv.findIndex(a=>a===k||a.startsWith(k+'='));if(i<0)return null;return argv[i].includes('=')?argv[i].split('=')[1]:argv[i+1];};
const SEEDS=(flag('--seeds')||'11,12').split(',').map(Number);
const posn=argv.filter((a,i)=>/^\d+$/.test(a)&&!(argv[i-1]==='--seeds'||argv[i-1]==='--jobs'));
const part=+(posn[0]||0),parts=+(posn[1]||1);
const jobsArg=flag('--jobs');const JOBS=Math.max(1,jobsArg?parseInt(jobsArg,10)||1:((require('os').availableParallelism?require('os').availableParallelism():require('os').cpus().length)||1));
// one unit = one ordered pair (both seeds): returns what the old loop printed / counted for it
function runUnit(i,j){const r={n:0,qs:0,bad:0,lines:[],kinds:[]};const kinds={};
 for(const seed of SEEDS){const seat=seed%2;
  const mk=()=>G.newPod([names[i],names[j]].map(n=>G.buildDeck(L[n].cards,L[n].tokens)),[Object.assign({},O,{policy:planOf(names[i])}),Object.assign({},O,{policy:planOf(names[j])})],seed,[names[i],names[j]],0);
  const H=mk(),P=mk();D.seat(H.games[seat]);let ok=true;
  for(let rd=0;rd<14&&H.match.winner==null&&ok;rd++)for(let k=0;k<2;k++){if(H.match.winner!=null)break;const pid=H.match.order[k].pid;
   try{D.resolveSync(H.games,seat,gs=>D.playPlan(gs,pid),q=>{r.qs++;if(!(q.kind in kinds))r.kinds.push(q.kind);kinds[q.kind]=(kinds[q.kind]||0)+1;return 'auto';});}catch(e){r.lines.push(['ERR',names[i],names[j],seed,e.message].join(' '));ok=false;r.bad++;break;}
   const ep=D.playPlan(P.games,pid);r.n++;
   if(D.dump(H.games)!==D.dump(P.games)){ok=false;r.bad++;r.lines.push(['DIVERGE',names[i],'v',names[j],'seed',seed,'seat',seat,'round',rd,'pid',pid,'notes P:',ep.filter(e=>e.type==='note').map(e=>e.text).join(' | ').slice(0,300)].join(' '));break;}}
 }
 r.kinds=r.kinds.map(k=>[k,kinds[k]]);return r;}
const units=[];let idx=0;
for(let i=0;i<names.length;i++)for(let j=0;j<names.length;j++){if(i===j)continue;if((idx++)%parts!==part)continue;units.push([i,j]);}
if(process.argv.includes('--worker')){process.on('message',m=>{if(m==='end')process.exit(0);process.send({u:m,r:runUnit(...units[m])});});process.send('ready');}
else{
 const results=new Array(units.length);
 const finish=()=>{let bad=0,n=0,qs=0;const kinds={};
  for(const r of results){r.lines.forEach(l=>console.log(l));bad+=r.bad;n+=r.n;qs+=r.qs;for(const [k,c] of r.kinds)kinds[k]=(kinds[k]||0)+c;}
  console.log('part',part,'turns',n,'questions',qs,JSON.stringify(kinds),'bad',bad);
  if (bad) process.exit(1);process.exit(0);};
 const nw=Math.min(JOBS,units.length);
 if(nw<=1){units.forEach((u,k)=>{results[k]=runUnit(...u);});finish();}
 else{const cp=require('child_process');let next=0,done=0;
  for(let w=0;w<nw;w++){const c=cp.fork(__filename,[...process.argv.slice(2),'--worker'],{env:process.env});
   const give=()=>{if(next<units.length)c.send(next++);else c.send('end');};
   c.on('message',m=>{if(m==='ready')return give();results[m.u]=m.r;if(++done===units.length)finish();else give();});
   c.on('exit',code=>{if(code&&done<units.length){console.error('sweep worker exited '+code);process.exit(2);}});}}
}
