// Keep one room through all four free-play selections. A reloaded phone can
// replay one practice request after the host launches the scored match.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
}}};
let now=Date.now();
Date.now=()=>now;
const turn=s=>({phase:s.phase,turn:s.turn});
function shared(s){
 return [s.game,s.phase,s.turn,s.until,s.sidesBySeat,s.teamResult,s.start,
  s.people.map(p=>[p.name,p.char,p.ready,p.total,p.earned,p.flight,p.boom]),
  s.duel?.tiles,s.jet,s.quick?.broken,s.quick?.first,s.quick?.cargo?.[0]]
}
async function exercise(partyMode,n){
 const tv=partyMode!=='remote',guest=n-1,phones=Array.from({length:n},(_,i)=>i);
 const devices=tv?[n,...phones]:phones,keys=devices.map(()=>crypto.randomUUID());
 const directId=phones.map(()=>crypto.randomUUID());
 let code,where=partyMode;
 async function call(i,action='poll',args={},status=200){
  const body=JSON.stringify({code,action,key:keys[i],...args});
  const res=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
  const raw=await res.text(),s=JSON.parse(raw);
  assert.equal(res.status,status,where+' '+action+' '+s.error);
  assert(!keys.some(key=>raw.includes(key)));
  if(status!==200)return s;
  assert.equal(s.me,i===n?-1:i,where+' seat');
  assert.equal(s.host,i===0,where+' host');
  if(i===n)assert.equal(s.card,null);
  assert.equal(s.waitingSeat,undefined);
  assert(!s.input&&!s.cards&&!s.extra&&!s.warmup?.saved);
  return s
 }
 const profile=i=>({char:i,name:'Player '+i,directId:directId[i],screenId:1});
 code=(await call(tv?n:0,'create',{tv,partyMode,...profile(0)})).code;
 for(const i of phones.slice(tv?0:1))await call(i,'join',profile(i));
 // Advance against the real persisted clock without artificially expiring
 // the TV lease or the host while a long stage is on screen.
 async function until(time){
  assert(time>=now,where);
  while(now+4000<time){
   now+=4000;
   for(const i of devices)await call(i)
  }
  now=time;
  const states=await Promise.all(devices.map(i=>call(i)));
  const host=states[devices.indexOf(0)];
  for(const s of states){
   assert.equal(s.screenOn,tv);
   assert.deepEqual(shared(s),shared(host),where+' shared board')
  }
  return host
 }
 async function play(s){
  let action='move',data={...turn(s),warmupId:s.warmup?.id};
  if(s.quick){
   if(s.game===11)assert(s.quick.cargo[0].includes('b'));
   if(s.game===28)assert(s.quick.rhythm);
   await until(s.quick.first??s.quick.open+200);
   action='taps';
   const key=C.taps.expected(s.quick,s.start[0]);
   // Leave a crack on the shared practice bridge, then take a clean
   // step on the real one. A miss must not lock the next match.
   data.batch=[[1,s.warmup&&s.game===29?(key+1)%3:key,now]]
  }else if(s.game===14){
   assert.equal(s.phase,'duel');
   assert(s.duel.tiles.every(k=>k===-1));
   data.value=4
  }else assert.fail('Unexpected board '+s.game);
  const first=await call(0,action,data);
  if(s.quick){
   assert.equal(first.start[0].seq,1);
   if(s.game===11)assert.equal(first.start[0].loot,'gold');
   if(s.game===28)assert.equal(first.start[0].note,0);
   if(s.warmup&&s.game===29)assert(first.quick.broken[0]);
   else assert(first.start[0].score>0,where);
   assert.deepEqual(shared(await call(0,action,data)),shared(first),where+' tap retry')
  }else if(s.game===14)assert.equal(first.duel.tiles[4],0);
  assert.deepEqual(shared(await call(tv?n:guest)),shared(first));
  return {action,data}
 }
 for(const game of n===1?[14]:[11,14,28,29]){
  where=partyMode+' '+n+' seats '+C.teams.title(game,n);
  const intro=await call(0,'start',{game,intro:true});
  const warm=await call(0,'groupPractice',turn(intro));
  const packet=await play(await until(warm.until));
  if(!tv)await call(guest,'poll',{hidden:true,visibilityStamp:now});
  const reset=await call(0,'startScoring',{id:warm.warmup.id});
  assert.equal(reset.phase,'intro');
  assert(!reset.warmup&&!reset.start&&!reset.teamResult);
  assert.deepEqual(reset.sidesBySeat,intro.sidesBySeat);
  now+=300;
  const back=await call(guest,'join',{visibilityStamp:now});
  assert.deepEqual(shared(back),shared(reset));
  if(!tv)assert.equal((await call(0)).direct.peers.find(p=>p.seat===guest).id,directId[guest]);
  const live=await until(reset.until);
  assert(live.start.every(p=>!p.score&&!p.seq&&!p.falls)&&!live.people.some(p=>p.ready));
  if(game===29)assert(!live.quick.broken.some(Boolean));
  assert((await call(0,packet.action,packet.data,409)).roundChanged);
  assert.deepEqual(shared(await call(0)),shared(live),where+' stale practice input');
  await play(live);
  let result=await call(0);
  for(let step=0;step<24&&result.phase!=='done';step++)result=await until(result.until);
  assert.equal(result.phase,'done',where);
  if(n===1){
   assert(result.people[1].bot);
   assert(result.start[1].score>0,where+' CPU opponent played')
  }else assert(result.start[0].score>0,where+' host earned points');
  assert.deepEqual(shared(await call(guest,'join')),shared(result),where+' resume results');
  await call(0,'freePlay',{game});
  const plaza=await until(now);
  assert.equal(plaza.phase,'lobby');
  assert.equal(plaza.people.length,n);
  assert.equal(plaza.game,-1);
  assert(!plaza.start&&!plaza.teamResult&&!plaza.quick&&!plaza.duel&&!plaza.jet);
  assert(plaza.people.every(p=>!p.total&&!p.earned&&!p.bot))
 }
}
for(const [mode,n] of [['couch',2],['hybrid',12],['remote',4],['couch',1]])await exercise(mode,n);
db.close();
console.log('Remixed games passed shared practice, stale packet replay, reconnect, scoring and free-play return.');
