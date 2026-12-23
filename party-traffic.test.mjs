// Synthetic slow links without random timing or external network access.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
import './public/party-traffic.js';
const C=globalThis.PartyCore;
const tv={me:-1,people:[{}],phase:'lobby',world:{},screens:[{}]};
const player={...tv,me:0,screenOn:true};
// A cold restore may be compiling shaders. Do not give an active
// room that same timeout once the first snapshot arrives.
const warmStart=C.traffic.create();
assert.equal(warmStart.timeout(null,'poll'),4200);
assert.equal(warmStart.timeout(tv,'poll'),750);
for(const room of [tv,{...tv,phase:'action'}, {...tv,phase:'quick',world:null,quick:{}},
 {...tv,phase:'duel',world:null,duel:{}},{...tv,me:0,link:{hub:true,peers:[{seat:1}]}}]){
 const net=C.traffic.create();
 net.begin(false,0);net.end(false);net.sample(20);
 assert.equal(net.delay(room,20,400),36);
 assert.equal(net.blocked(room,35),21);
 assert.equal(net.blocked(room,56),0);
 net.begin(false,56);
 assert.equal(net.nextRead(room),90);
 assert.equal(net.blocked(room,146),0,'allow one read to overtake a stalled TV read');
 net.begin(false,146);
 assert.ok(net.blocked(room,346)>0,'limit to two overlapping TV reads');
 net.end(false);
 assert.equal(net.blocked(room,350),0);
 assert.equal(net.timeout(room,'poll'),750);
 assert.equal(net.timeout(room,'create'),8500);
 net.stalled();assert(net.timeout(room,'poll')>1000);
 for(let j=0;j<10;j++)net.stalled();
 assert(net.timeout(room,'drive')<=3200);
}
{
 const net=C.traffic.create();
 net.begin(false,0);net.end(false);
 assert.equal(net.delay({...tv,people:[]},30,420),420);
 assert.equal(net.delay({...tv,screens:Array(12)},30,105),75);
 assert.equal(net.delay(player,30,170),170);
 assert.equal(net.delay({...tv,world:null,phase:'vote'},15,550),550);
 net.begin(true,0);net.begin(true,30);
 assert.equal(net.drive([1,0],[.7,.6],false,0,89,false),null);
 assert.equal(net.drive([1,0],[-1,0],false,0,3,false),0);
 // Send a lateral reversal or a full run following a tiny first sample
 // through the fast slot even on a busy connection.
 for(const sign of [1,-1]){
  assert.equal(net.drive([sign*.55,.82],[-sign*.55,.82],false,0,5,false),0);
  assert.equal(net.drive([0,.11],[sign*.9,.2],false,0,7,false),0);
  assert.equal(net.drive([sign*.15,.95],[-sign*.16,.94],false,0,7,false),58);
 }
 net.begin(true,35);
 assert.equal(net.drive([-1,0],[0,0],false,0,4,false),0);
 assert.equal(net.drive([-1,0],[-1,0],true,1,4,false),0);
 net.begin(true,40);
 assert.equal(net.drive([1,0],[0,0],false,0,3,false),null);
 assert.equal(net.blocked(player,45),90);
 assert.equal(net.blocked(player,136),0);
 net.end(true);
 assert.equal(net.drive([-1,0],[0,0],false,0,1,false),0);
 for(let j=0;j<3;j++)net.end(true);
 assert.equal(net.drive([0,0],[0,0],true,0,1000,false),null);
 assert.equal(net.drive([1,0],[1,0],true,0,65,false),175);
 assert.equal(net.drive([1,0],[.95,.05],false,0,64,false),1)
}
{
 const net=C.traffic.create(),hub={...player,link:{hub:true,peers:[{}]}};
 net.begin(true,100);
 assert.equal(net.delay(hub,110,200),8,'A pending drive cannot postpone room reads');
 net.end(true);net.sample(40,100);
 assert.equal(net.delay(hub,140,200),30,'A confirmed drive should also count as a read');
 net.begin(true,145);
 assert(net.blocked(hub,152)>0);
 assert.equal(net.blocked(hub,152,true),0,'A stale drive cannot block recovery');
 net.begin(false,152);
 assert(net.blocked(hub,155,true)>0,'Recovery still respects the room poll limit');
 net.end(false);net.end(true)
}
{
 for(const phase of ['intro','aim','team','draw','write','vote','guess','bet','reveal','race']){
  const net=C.traffic.create(),s={...tv,phase,world:null,people:[{},{},{},{}]};
  net.sample(120);net.begin(false,100);
  assert(net.delay(s,220,580)<=100);
  const reserve=net.nextRead(s);
  assert(reserve>=240&&reserve<500);
  assert.equal(net.blocked(s,100+reserve),0);
  net.begin(false,100+reserve);
  assert(net.blocked(s,2000)>0);
  assert(net.timeout(s,'poll')<2500);
  assert(net.timeout(s,'groupPractice')<2000);
  assert(net.timeout(s,'startScoring')<2000);
  assert(net.timeout({...s,warmup:{id:'x'}},'move')<2000);
  assert.equal(net.timeout(s,'move'),8500);
 }
 const net=C.traffic.create(),precision={...player,world:{g:38},phase:'action'};
 net.sample(240);net.begin(false,0);
 assert.equal(net.blocked(precision,net.nextRead(precision)),0);
 net.begin(false,340);assert(net.blocked(precision,700)>0)
}
{
 const pending=[],acks=[],flush=()=>new Promise(r=>setImmediate(r));
 let t=10000,events=[],live=true;
 const dispatch=C.traffic.taps({time:()=>t,active:()=>live&&events,
  send:batch=>new Promise(resolve=>pending.push({batch,resolve})),
  reply:seq=>{acks.push(seq);events=events.filter(e=>e[0]>seq)}});
 const tap=n=>{events.push([n,0,t]);dispatch()};
 tap(1);t+=80;tap(2);t+=80;tap(3);
 assert.equal(pending.length,2);
 assert.deepEqual(pending[1].batch.map(e=>e[0]),[1,2]);
 pending[1].resolve(2);await flush();
 assert.equal(pending.length,3);assert.deepEqual(pending[2].batch.map(e=>e[0]),[3]);
 pending[0].resolve(1);await flush();
 assert.equal(pending.length,3,'no duplicate batch on a late response');
 live=false;pending[2].resolve(3);await flush();
 assert.deepEqual(acks,[2,1],'no stale delivery to a new round');
 live=true;events=[];t+=100;tap(4);
 pending.at(-1).resolve(4);await flush();
 t+=45;tap(5);assert.equal(pending.length,5,'fast connections send immediately after ACK');
 pending.at(-1).resolve(5);await flush();assert.deepEqual(events,[])
}
console.log('Couch, Hybrid, delayed reads, stalled writes, sharp turns, stop priority, duplicate taps and phase changes passed.');
