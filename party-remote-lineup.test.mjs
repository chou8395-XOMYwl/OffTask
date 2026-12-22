// One persistent four-phone Remote room. Reload a browser while switching
// from shared practice to scoring, then replay its last in-flight request.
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
const seats=[0,1,2,3],uuid=()=>crypto.randomUUID();
const keys=seats.map(uuid),ids=seats.map(uuid);
let now=1800000000000,code,where='lobby';
Date.now=()=>now;
let seed=176;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;

async function call(i,action='poll',data={},expected=200){
 const body=JSON.stringify({code,action,key:keys[i],...data});
 const res=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
 const raw=await res.text(),s=JSON.parse(raw);
 assert.equal(res.status,expected,where+' '+action+' '+s.error);
 if(expected===200){
  assert.equal(s.partyMode,'remote');
  assert.equal(s.me,i,where+' seat');
  assert.equal(s.host,i===0,where+' host');
  assert(!s.link&&!s.screenOn&&!s.waitingSeat);
  assert(!keys.some(k=>raw.includes(k)));
  assert(!s.input&&!s.cards&&!s.extra&&!s.warmup?.saved)
 }
 return s
}
function board(s){
 // Compare public scores and positions. Omit cards, votes and private cues.
 return [s.game,s.turn,s.leg,s.phase,s.until,s.warmup,s.people,s.sidesBySeat,
  s.start,s.teamResult,s.duel?.stage,s.duel?.tiles,s.quick?.open,s.world?.at,
  s.world?.b.map(p=>[p.seq,p.score,p.x,p.z])]
}
async function sync(){
 const host=await call(0);
 for(const i of seats){
  const r=i?await call(i):host;
  assert.deepEqual(board(r),board(host),where+' shared '+host.phase);
  assert.equal(r.direct.id,ids[i]);
  assert.deepEqual(r.direct.peers,seats.filter(j=>j!==i).map(seat=>({seat,id:ids[seat]})))
 }
 return host
}
const turn=s=>({phase:s.phase,turn:s.turn});
async function play(s,i){
 const g=s.game,q=s.quick;
 const data={...turn(s),warmupId:s.warmup?.id};
 let action='move';
 if(s.world){
  action='drive';
  if(g===43){
   now=s.world.born+Math.round(1000*s.world.play.go);
   assert.equal((await sync()).world.play.cue,1)
  }
  now+=350;
  Object.assign(data,{seq:1,vector:[1,0],skill:'skill'});
  if(g===41||g===43)Object.assign(data,{beat:C.festival.buttonKey(s.world,i),pressedAt:now});
  if(g===41)data.vector[0]=C.festival.games[41].prompt(s.world,i);
  if(g===38)data.aimX=.1
 }else if(q){
  action='taps';
  now=g===45?q.hurdles[0]-C.taps.cone(q,q.hurdles[0]).ideal:q.first??q.open+200;
  data.batch=[[1,C.taps.expected(q,s.start[i]),now]]
 }else{
  now=s.jet?s.jet.red-300:now+800;
  data.value={duel:0,aim:[.8,0],draw:[10050,105,5400,5001],write:s.warmup?'Practice only':'Live entry',
   team:s.jet?{body:2,boost:1,at:now}:0}[s.phase];
  assert.notEqual(data.value,undefined,where)
 }
 const sent=await call(i,action,data);
 if(s.world)assert.equal(sent.world.b[i].seq,1,where);
 else if(q)assert.equal(sent.start[i].seq,1,where);
 else if(g===14)assert.equal(sent.duel.tiles[0],i);
 else if(g===21||g===26)assert.equal(sent.duel.stage,g===21?'seek':'dodge');
 else assert(sent.people[i].ready,where);
 const observed=await sync();
 assert.deepEqual(board(observed),board(sent),where+' remote input');
 if(g===43)assert.equal(observed.world.b[i].prize,1);
 if(s.phase==='write')assert.equal(observed.choices.length,0);
 return {action,data}
}

code=(await call(0,'create',{partyMode:'remote',directId:ids[0]})).code;
for(const i of seats.slice(1))await call(i,'join',{char:i,directId:ids[i]});
assert.equal(C.menu.length,51);
for(const game of C.menu){
 where=C.teams.title(game,4);
 const intro=await call(0,'start',{game,intro:true});
 const practice=await call(0,'groupPractice',turn(intro));
 now=practice.until;
 const first=await sync();
 const input=[21,26].includes(game)?first.lead:3;
 const packet=await play(first,input);
 // The hidden phone drops out of the preview list without losing its seat.
 const hidden={hidden:true,visibilityStamp:now};
 await call(3,'poll',hidden);
 const reset=await call(0,'startScoring',{id:first.warmup.id});
 assert(!reset.direct.peers.some(p=>p.seat===3));
 assert(!reset.warmup&&reset.warmed);
 now=reset.until;
 const back=await call(3,'join',{visibilityStamp:now});
 assert.equal(back.phase,first.phase);
 ids[3]=uuid();
 await call(3,'poll',{directId:ids[3]});
 await call(3,'poll',hidden); // A late background signal from the old tab.
 const live=await sync();
 assert.deepEqual(board(back),board(live),where+' rejoined');
 assert(!live.warmup&&!live.people.some(p=>p.ready));
 assert(!JSON.stringify(live).includes('Practice only'));
 assert(live.world?live.world.b.every(p=>!p.seq):live.start.every(p=>!p.seq&&!p.score));
 // Late practice drives act as a read. Other inputs get a round change.
 const status=packet.action==='drive'?200:409;
 const retry=await call(input,packet.action,packet.data,status);
 if(status===409)assert(retry.roundChanged);
 assert.deepEqual(board(await call(0)),board(live),where+' late practice packet');
 await play(live,input);
 let s=await call(0);
 if(game===18){
  assert.equal(s.phase,'draw');assert.equal(s.people[input].ready,true);
  assert(!s.race&&!s.builders);
  for(const i of [0,1,2])s=await call(i,'move',{...turn(s),value:[12112,2104]});
  assert.equal(s.phase,'bet');
  for(const i of seats)s=await call(i,'move',{...turn(s),value:i%2});
  assert.equal(s.phase,'race');
  now=s.since+C.sprintObstacle(1,0).open+10;
  const jumped=await call(3,'emote',{...turn(s),value:3});
  assert.equal(jumped.jumps[3],1);
  assert.deepEqual(jumped.power,[0,.5]);
  assert.deepEqual((await call(3,'join')).jumps,jumped.jumps);
  assert.deepEqual((await call(0)).power,jumped.power)
 }
 for(let n=0;s.phase!=='done'&&n<80;n++){
  assert(s.until>now,where+' stalled in '+s.phase);
  // Keep all four active even through long drawing or driving stages.
  now=Math.min(now+8000,s.until);
  s=await sync()
 }
 assert.equal(s.phase,'done',where);
 assert(s.start.length===4&&s.start.every(p=>Number.isFinite(p.score)),where);
 if(live.quick||game===43)assert(s.start[input].score>0,where+' scored after reconnect');
 assert.deepEqual(board(await call(3,'join')),board(s),where+' final scores');
 await call(0,'freePlay',{game});
 const plaza=await sync();
 assert.equal(plaza.phase,'lobby');
 assert(!plaza.start&&!plaza.warmup&&plaza.people.length===4)
}
db.close();
console.log('All 51 Remote games passed group practice, peer replacement, stale input, shared scores and free-play return.');
