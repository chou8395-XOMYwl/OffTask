import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
import './public/party-standings.js';
const C=globalThis.PartyCore;
function create(n,practice=n===1){
 const s={people:Array.from({length:n},(_,char)=>({name:'Seat '+char,char})),input:{},practice};
 C.lobby(s,10000);
 return s
}
assert.equal(new Set(C.menu).size,51);
assert.deepEqual([...C.menu].sort((a,b)=>a-b),Array.from({length:62},(_,i)=>i).filter(i=>![2,9,12,16,17,19,20,23,24,25,37].includes(i)));
for(const mode of ['tour','bosses','rivals','mix'])assert.equal(C.startSeries(create(1,false),{mode},10001),false);
for(const n of [1,2,3,4,7,12]){
 let s=create(n);
 assert.ok(C.startSeries(s,{mode:'tour'},10001));
 const list=s.series.playlist,leads=[];
 assert.deepEqual(list,[30,32,35,34,31,36,33,40]);
 let total=0;
 for(const [round,g] of list.entries()){
  assert.equal(s.phase,'intro');
  const d=C.festival.games[g];
  assert.equal(s.game,g);
  if(d.kind==='boss')leads.push(s.lead);
  assert.equal(s.people.length,n===1||d.kind==='solo'&&g<38?Math.max(4,n):n);
  C.update(s,s.until);
  assert.equal(s.phase,'action');
  const t=s.since;
  // Forecasting across the next event cannot give a client extra points or change the TV.
  const phone=C.snapshot(s,0,true,t),tv=C.snapshot(s,-1,false,t);
  const before=JSON.stringify(tv.world);
  const motion=C.motion();
  motion.accept(phone,t,160,false);
  motion.input(t+12,[1,0],1,'skill');
  for(let ms=0;ms<=970;ms+=30)assert.ok(motion.frame(t+ms).every(p=>Number.isFinite(p.x+p.z)));
  assert.equal(JSON.stringify(tv.world),before);
  for(let i=0;s.phase==='action'&&i<220;i++){
   const w=s.world;
   for(let j=0;j<n;j++)C.drive(w,j,[Math.cos(j+i*.3),Math.sin(j+i*.3)],'skill');
   C.update(s,Math.min(s.until,w.at+250));
   if(i===23)s=JSON.parse(JSON.stringify(s))
  }
  assert.equal(s.phase,round===7?'done':'break');
  const results=C.snapshot(s,0,true,s.since);
  assert.equal(PartyStandings.rank(results,null,true).length,n);
  if(n===1&&d.kind==='solo')assert.equal(PartyStandings.rank(results).length,4);
  assert.ok(s.start.every(p=>Number.isFinite(p.score)&&p.score>=0));
  if(d.kind!=='solo')assert.ok(s.teamResult.size.every(Boolean));
  assert.ok(s.people.slice(0,n).every(p=>p.earned>=0&&p.earned<=10));
  total+=s.people[0].earned;
  assert.equal(s.people[0].total,total);
  if(s.phase==='break')C.update(s,s.until)
 }
 if(n===1)assert.deepEqual(leads,[0,1]);
 else assert.equal(new Set(leads.slice(0,n)).size,Math.min(2,n));
 C.lobby(s,s.since+1000);
 if(n>1){
  assert.ok(C.startSeries(s,{mode:'bosses'},s.since+10));
  assert.equal(new Set(s.series.playlist).size,5);
  assert.ok(s.series.playlist.every(id=>C.teams.bosses.includes(id)))
 }
}
console.log('Arena Tour, practice bots, mid-game saves, phone prediction and boss selection passed.')
