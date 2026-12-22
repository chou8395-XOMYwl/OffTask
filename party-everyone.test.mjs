import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-practice.js';
import './public/party-guide.js';
const C=globalThis.PartyCore,P=globalThis.PartyPractice;
const now=100000;
function make(n,practice=false){
 const room={practice,people:Array.from({length:n},(_,char)=>({char,name:'Original seat '+char})),input:{}};
 C.lobby(room,now);return room
}
assert.equal(C.startSeries(make(1),{mode:'everyone'},now),false);
let previews=0;
for(const n of [1,2,3,7,12]){
 for(const g of C.menu){
  const room=make(n,n===1);
  if(!C.intro(room,g,now))continue;
  const saved=JSON.stringify(room);
  assert.equal(P.start(C.snapshot(room,-1,false,now),now),undefined);
  const roles=new Set();
  for(let i=0;i<n;i++){
   const s=C.snapshot(room,i,i===0,now);
   const role=s.lead===i?'boss':s.sidesBySeat?.[i]??'player';
   if(roles.has(role))continue;
   roles.add(role);
   const before=JSON.stringify(s);
   const local=P.start(s,now);
   assert.ok(local&&local.game===g&&local.phase!=='intro','practice missing '+g);
   assert.equal(local.people[0].char,s.people[i].char);
   assert.ok(!local.people.some(p=>p.name.startsWith('Original')));
   assert.equal(local.series,null);
   assert.equal(local.sides?.[0],s.sidesBySeat?.[i],g+' switched team');
   if(g===13||g===8||[4,21,26,35,36,37].includes(g)&&s.sidesBySeat)
    assert.equal(local.people.length,s.people.length,g+' wrong practice size');
   if(g===26&&s.sidesBySeat)assert.equal(C.dodge.target(local),C.dodge.target(room));
   if(g===8||C.teams.bosses.includes(g)&&s.sidesBySeat)
    assert.equal((local.world?.lead??local.lead)===0,s.lead===i,g+' switched roles');
   if(g===12){
    const at=local.extra.jet.red-250;
    assert.ok(!C.accept(local,0,{body:2,boost:1,at},now+50));
    assert.ok(!(0 in local.input));
    assert.ok(C.accept(local,0,{body:2,boost:1,at},at));
   }
   const action=local.phase==='action';
   for(let dt=100;dt<15000;dt+=200){
    const time=now+dt;
    if(local.world)C.drive(local.world,0,[.5,-.6],dt%1000===100?'skill':null);
    P.advance(local,time);
    if(action&&dt<3000)assert.equal(local.phase,'action','practice ended before a turn in '+g+' / '+role);
    const snapshot=C.snapshot(local,0,true,time);
    if(snapshot.world)assert.ok(snapshot.world.b.every(p=>Number.isFinite(p.x+p.z)));
    if(['done','break','reveal'].includes(local.phase))break;
   }
   assert.equal(JSON.stringify(s),before);
   previews++;
  }
  assert.equal(JSON.stringify(room),saved);
 }
}
// A private crew rehearsal needs active partners, opponents and assists.
// Local seat zero must still earn every tap itself.
for(const g of [11,15,28]){
 const room=make(4);
 assert.ok(C.intro(room,g,now));
 const saved=JSON.stringify(room);
 for(const side of [0,1]){
  const i=room.sides.indexOf(side);
  const local=P.start(C.snapshot(room,i,i===0,now),now);
  const q=local.extra,me=local.start[0];
  P.advance(local,q.open-1);
  assert.ok(local.start.every(p=>p.seq===0));
  const duration=g===28?q.end-q.open-1:7000;
  for(let elapsed=0;elapsed<=duration;elapsed+=120)P.advance(local,q.open+elapsed);
  assert.equal(me.seq,0);
  assert.equal(me.score,0);
  assert.ok(local.start.slice(1).every(p=>p.pos>0&&p.miss<0));
  if(g===11)assert.ok(local.start.slice(1).every(p=>p.score>0&&p.tray>1),'partner and rivals collect loot');
  else if(g===28)assert.ok(local.start.slice(1).every(p=>p.done&&p.errors===1));
  else assert.ok(local.start.slice(1).every(p=>p.score===p.pos&&p.score>=18),'all crews practice repeated Build taps');
  const time=q.rhythm?q.end-1:q.open+duration+100;
  assert.ok(C.taps.submit(local,0,local.turn,[[1,q.rhythm?q.path.at(-1):C.taps.expected(q,me),time]],time));
  assert.equal(me.pos,1);
 }
 assert.equal(JSON.stringify(room),saved)
}
let series=0;
for(let n=1;n<=12;n++){
 for(let k=0;k<2;k++){
  const s=make(n,n===1);
  assert.ok(C.startSeries(s,{mode:'everyone'},now));
  assert.equal(s.series.playlist.length,8);
  assert.equal(new Set(s.series.playlist).size,8);
  assert.equal(s.series.playlist[0],38);
  if(n>=3)assert([41,50].includes(s.series.playlist[1]));
  let scores=Array.from({length:n},()=>[]),rounds=0;
  for(let j=0;j<1700&&s.phase!=='done';j++){
   if(s.phase==='intro'){
    assert.equal(s.game,s.series.playlist[rounds++]);
    assert.ok(C.lesson(C.snapshot(s,0,true,s.since)).goal);
   }
   if(s.phase==='action')for(let i=0;i<n;i++)C.drive(s.world,i,[Math.sin(i+j),Math.cos(j)],'skill');
   assert.notEqual(s.phase,'write');
   if(s.phase==='team')for(let i=0;i<n;i++){
    const at=s.extra.jet?.red-250;
    if(s.extra.jet)assert(C.accept(s,i,{body:0,boost:2,at},at));
    else C.accept(s,i,i%2,s.since+100)
   }
   if(s.phase==='vote')for(let i=0;i<n;i++)C.accept(s,i,s.choices.findIndex(c=>c.i!==i));
   if(s.phase==='draw')for(let i=0;i<n;i++)C.accept(s,i,[12032,7381]);
   if(s.phase==='aim')for(let i=0;i<n;i++)C.accept(s,i,[Math.cos(i),Math.sin(i)]);
   const before=s.people.map(p=>p.total);
   C.update(s,s.phase==='action'?Math.min(s.until,s.world.at+250):s.until);
   if(['break','done'].includes(s.phase)){
    for(let i=0;i<n;i++){
     const p=s.people[i];
     assert.equal(p.total,before[i]+p.earned);
     scores[i].push(p.earned+(s.phase==='done'?p.lowRound:0));
     assert.ok(p.earned>=0&&p.earned<=10);
    }
   }
  }
  assert.equal(s.phase,'done');
  assert.equal(rounds,8);
  for(let i=0;i<n;i++){
   const row=scores[i];
   assert.equal(row.length,8);
   assert.equal(s.people[i].lowRound,Math.min(...row));
   assert.equal(s.people[i].total,row.sort((a,b)=>b-a).slice(0,7).reduce((a,b)=>a+b,0));
   assert.ok(s.people[i].total<=70)
  }
  series++;
 }
}
console.log('Verified '+previews+' private practices across all 51 games, both sides and solo. '+series+' complete best-seven parties passed.');
