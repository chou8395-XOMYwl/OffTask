// Press a real game action on a simulated phone. Compare the next frame
// on the handset, the linked TV and another Remote phone before HTTP acks.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-traffic.js';
import './public/party-feedback.js';
import './public/party-motion.js';
const C=globalThis.PartyCore;
let now=100000;
const clock=Date.now;
Date.now=()=>now;
function start(game,n){
 const room={people:Array.from({length:n},(_,i)=>({char:i,name:'P'+i})),input:{}};
 C.lobby(room,now);
 assert(C.intro(room,game,now));
 now=room.until;
 C.update(room,now);
 return room
}
const peers=Array.from({length:12},(_,seat)=>({seat,id:crypto.randomUUID()}));
function screen(room,me,kind,reduced=false){
 const s=structuredClone(C.snapshot(room,me,me===0,now));
 s.code='PLAY';
 const n=s.people.length;
 if(kind==='remote'){
  s.partyMode='remote';s.direct={id:peers[me].id,peers:peers.slice(0,n).filter(p=>p.seat!==me)}
 }else if(kind==='tv'){
  s.partyMode='couch';s.link={id:'pair',hub:me===-1,peers:peers.slice(0,n)}
 }
 const out=[];
 let direct,link;
 globalThis.PartyDirect={create({receive}){
  direct=receive;return {ready:()=>true,update(){},close(){},push:packet=>out.push(packet)}
 }};
 globalThis.PartyLink={create({receive}){
  link=receive;return {update(){},close(){},push:packet=>out.push(packet)}
 }};
 globalThis.matchMedia=()=>({matches:reduced});
 const f=PartyFeedback.create({clock:Date.now,getMotion:()=>null,directExchange(){}});
 f.update(s);
 return {
  f,out,s,receive:kind==='remote'?direct:link,
  frame:()=>f.draw({...s.world,b:s.world.b.map(p=>({...p}))},now)
 }
}
let count=0;
for(const g of [52,54,55,56,57,58,60])for(const n of [2,4,12]){
 const room=start(g,n);
 for(const kind of ['remote','tv','http'])for(const reduced of [false,true]){
  const sender=screen(room,0,kind,reduced);
  const other=kind==='http'?null:screen(room,kind==='tv'?-1:1,kind,reduced);
  const row=other?[sender,other]:[sender];
  const saved=row.map(p=>structuredClone(p.s.world));
  const at=now;
  // The first local frame must not depend on a free write slot.
  sender.f.windup(11,[.8,-.6]);
  now+=16;
  assert.notEqual(sender.frame().b[0].stageScale,saved[0].b[0].stageScale??1);
  assert.equal(sender.out.length,0);
  sender.f.push(11,[.8,-.6],'skill');
  if(other){
   now+=80;
   other.receive(0,sender.out[0])
  }
  now+=16;
  for(const [j,pad] of row.entries()){
   const w=pad.frame(),before=saved[j],p=w.b[0];
   assert.equal(p.stamp,j?at+96:at);
   assert(Math.abs(p.stageScale-(before.b[0].stageScale??1))>.005);
   if(!reduced)assert(Math.abs(p.stagePitch)>0);
   // Cosmetic effects only. No claims, collision, fake wave, rival
   // displacement, prizes, scoring, or leaked modification of the room.
   for(const key of ['stamp','stageScale','stagePitch','stageY','stageRoll']){
    if(key in before.b[0])p[key]=before.b[0][key];else delete p[key]
   }
   assert.deepEqual(w,before);
   assert.deepEqual(pad.s.world,before);
   count++
  }
  sender.s.world.b[0].actionSeq={skill:11};
  assert.deepEqual(sender.frame(),sender.s.world,'acknowledged action replayed');
  now+=260;
  if(other)assert.deepEqual(other.frame(),other.s.world,'stale preview');
  const p=sender.s.world.b[0];
  for(const blocked of [{hit:1},{wait:1},{dizzy:1},{left:true},{out:true},{shoveUntil:1}]){
   sender.s.world.b[0]={...p,...blocked};
   sender.f.windup(12,[1,0]);
   assert.deepEqual(sender.frame(),sender.s.world,'preview while blocked')
  }
  for(const a of row)a.f.close();
  now=at
 }
 const s=structuredClone(C.snapshot(room,0,true,now)),before=structuredClone(s);
 const m=C.motion();m.accept(s,now,160,false);
 m.frame(now);
 m.input(now+1,[1,0],1,'skill');
 for(const t of [17,33,72,129,160,250]){
  const p=m.frame(now+t)[0];
  if(g===56&&t===17)assert(p.carve>0&&p.stageRoll<0,'board lean took a round trip');
  if(g===60&&t===17)assert(p.boost>0&&Number.isFinite(p.burstX+p.burstZ),'invalid dash trail');
  for(const key of ['score','prize','landing','hit','owner','swarm'])assert(!(key in p))
 }
 assert.deepEqual(s,before)
}
// Keep an unconfirmed knockback from playing on the sender's phone
// until the room decides who was actually in range.
for(const g of [52,54,55,57,60]){
 const room=start(g,2);
 const w=room.world;
 Object.assign(w.b[0],{x:0,z:0,started:true});
 Object.assign(w.b[1],{x:1,z:0,started:true});
 if(g===54){w.play.owner=1;w.play.available=0}
 if(g===60)w.b[1].swarm=2;
 const s=structuredClone(C.snapshot(room,0,true,now));
 const m=C.motion();
 m.accept(s,now,0,false);m.input(now,[0,0],1,'skill');
 const idle=C.motion();
 idle.accept(s,now,0,false);idle.input(now,[0,0],1);
 for(let t=16;t<=208;t+=16){
  const actor=m.frame(now+t)[1],before=idle.frame(now+t)[1];
  // A glancing body contact can separate two moving players, but
  // no blast, tackle or steal should fling the second actor.
  assert(Math.hypot(actor.vx-before.vx,actor.vz-before.vz)<.01,'speculative knockback in '+g)
 }
}
Date.now=clock;
console.log('Verified',count,'first-frame actor cues under simulated delay, blocked taps, stale inputs, acknowledgement and safe forecasts.');
