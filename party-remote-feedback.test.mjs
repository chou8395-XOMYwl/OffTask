// Direct transports bind the sender's seat and deliver one packet at a time.
// Exercise the actual preview and motion code without a real peer connection.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-traffic.js';
import './public/party-motion.js';
import './public/party-feedback.js';
const C=globalThis.PartyCore;
let now=100000;
Date.now=()=>now;
const ids=Array.from({length:12},()=>crypto.randomUUID());
function roomFor(n){
 const r={people:ids.slice(0,n).map((_,char)=>({char,name:'P'+char})),input:{},partyMode:'remote'};
 C.lobby(r,now);return r
}
function view(r,me){
 const peers=r.people.flatMap((p,seat)=>seat===me?[]:[{seat,id:ids[seat]}]);
 return {...structuredClone(C.snapshot(r,me,!me,now)),partyMode:'remote',code:'TEST',direct:{id:ids[me],peers}}
}
function phone(me){
 const p={allowed:ids[me],connected:true,out:[],tv:[],seen:[]};
 const motion=C.motion();
 globalThis.PartyDirect={create({receive,exchange}){
  assert.equal(typeof exchange,'function');
  p.receive=receive;
  return {update(s){p.session=s},close(){p.session=null},ready:()=>p.connected,
   push(packet){assert(p.session);p.out.push(structuredClone(packet))}}
 }};
 globalThis.PartyLink={create({receive}){
  p.fromTV=receive;
  return {update(){},close(){},push(msg){p.tv.push(msg)},relay(){assert.fail('Remote previews cannot be relayed')}}
 }};
 p.f=PartyFeedback.create({clock:Date.now,directExchange:()=>{},allowDirect:id=>id===p.allowed,
  getMotion:()=>({remote(...args){p.seen.push(args);motion.remote(...args)}})});
 p.frame=()=>motion.frame(now);
 p.update=s=>{if(s.world?.g<0)motion.accept(s,now,120,false);p.f.update(s)};
 return p
}
// A complete room gets motion on the first frame after arrival, before a poll.
for(const n of [2,4,12]){
 const room=roomFor(n),pads=room.people.map((_,i)=>phone(i));
 for(const [i,p] of pads.entries()){
  p.update(view(room,i));assert(p.session.directReady);p.frame();
  p.f.push(1,[1,0],'punch');
  assert.equal(p.tv.length,0);
  assert.deepEqual(Object.keys(p.out[0]).sort(),['action','at','n','phase','round','seq','turn','v'])
 }
 now+=30;
 for(const p of pads)for(const [i,q] of pads.entries())if(p!==q)p.receive(i,{...q.out[0],seat:9,score:100});
 now+=16;
 for(const [i,p] of pads.entries()){
  assert.equal(p.seen.length,n-1);
  p.frame().forEach((b,j)=>assert.equal(b.x>room.world.b[j].x,j!==i));
  const w=p.f.draw(structuredClone(p.session.world),now);
  assert(w.b.every(b=>!b.hit&&!b.score));assert.equal(w.fx.filter(e=>e.kind==='punch').length,n-1);
  assert.equal(p.out.length,1,'public preview was echoed');p.f.close()
 }
}
// A departing seat can be filled before the next poll with exactly the
// same name and avatar. No release was sent by the outgoing player.
{
 const r=roomFor(2),sender=phone(0),receiver=phone(1),control=phone(1);
 sender.update(view(r,0));receiver.update(view(r,1));receiver.frame();
 sender.f.push(20,[1,0],'jump');receiver.receive(0,sender.out[0]);
 now+=32;
 assert(receiver.frame()[0].x>r.world.b[0].x);
 const fresh=view(r,1);fresh.direct.peers[0].id=crypto.randomUUID();
 receiver.update(fresh);control.update(structuredClone(fresh));
 for(let frame=0;frame<8;frame++){
  assert.deepEqual(receiver.frame()[0],control.frame()[0],'movement carried across seat reuse');
  now+=16
 }
 assert(!receiver.f.draw(structuredClone(fresh.world),now).b[0].air);
 receiver.receive(0,{...sender.out[0],v:[-1,0],at:now,seq:1,n:1});
 now+=16;assert(receiver.frame()[0].x<control.frame()[0].x);
 for(const p of [sender,receiver,control])p.f.close()
}
// Start an incoming wind-up before the next poll. Score, health and the
// room stay untouched and the next confirmed action clears the preview.
{
 const r=roomFor(2),sender=phone(0),receiver=phone(1);
 C.intro(r,46,now);now=r.until;C.update(r,now);now+=900;C.update(r,now);
 const snap=view(r,1),original=structuredClone(snap.world);
 sender.update(view(r,0));receiver.update(snap);
 sender.f.push(1,[-1,0],'skill');
 now+=140;receiver.receive(0,sender.out[0]);
 const w=receiver.f.draw(structuredClone(snap.world),now);
 assert.equal(w.b[0].arm,-1);
 assert.equal(w.b[0].land,sender.out[0].at-w.born+125,'date the punch from the press');
 assert.equal(w.b[0].score,original.b[0].score);
 assert.deepEqual(w.b[1],original.b[1]);
 assert.deepEqual(snap.world,original);
 const ack=structuredClone(original);
 ack.b[0].actionSeq={skill:1};
 assert.deepEqual(receiver.f.draw(ack,now),ack);
 assert.equal(receiver.f.draw(structuredClone(original),now).b[0].land,0);
 receiver.f.close();sender.f.close()
}
const room=roomFor(12),a=phone(0),b=phone(1);
a.update(view(room,0));b.update(view(room,1));
a.f.push(10,[1,0]);a.f.push(11,[0,0]);
const [turn,stop]=a.out;
b.receive(0,stop);b.receive(0,turn);b.receive(0,stop);
for(const invalid of [{v:[1,2]},{n:0},{round:0},{turn:999},{phase:'intro'},{at:now-351},{at:now+251}]){
 b.receive(0,{...turn,n:3,seq:12,...invalid})
}
b.receive(1,turn);b.fromTV(0,turn);
assert.deepEqual(b.seen,[[now,0,[0,0],11]]);
// If the room update won the race, a delayed hint must not undo it.
const confirmed=view(room,1);confirmed.world.b[0].seq=12;b.update(confirmed);
b.receive(0,{...turn,n:5,seq:12});assert.equal(b.seen.length,1);
// Same name, character and seat but a different public handle. Forget old
// sequence watermarks and in-flight actions. A partial roster keeps polling.
b.receive(0,{...turn,n:6,seq:13,action:'jump'});
assert(b.f.draw(structuredClone(confirmed.world),now).b[0].air>0);
const partial=view(room,1);partial.direct.peers.shift();b.update(partial);
assert.equal(partial.directReady,false);
assert(!b.f.draw(structuredClone(partial.world),now).b[0].air);
b.receive(0,{...turn,n:7,seq:14});assert.equal(b.seen.length,2);
const replaced=view(room,1);replaced.direct.peers[0].id=crypto.randomUUID();
b.connected=false;b.update(replaced);assert.equal(replaced.directReady,false);
b.connected=true;b.update(replaced);assert(replaced.directReady);
b.receive(0,{...turn,n:1,seq:1});assert.equal(b.seen.length,3);
b.allowed=null;b.update(view(room,1));assert(!b.session);
b.f.push(2,[1,0]);b.receive(0,{...turn,n:8,seq:15});assert.equal(b.out.length,0);assert.equal(b.seen.length,3);
b.allowed=ids[1];
for(const flag of ['bot','left']){
 const incomplete=view(room,1);incomplete.people[0][flag]=true;
 incomplete.direct.peers.shift();b.update(incomplete);
 assert(incomplete.directReady,'absent players should not slow connected peers');
 b.receive(0,{...turn,n:9,seq:16});assert.equal(b.seen.length,3)
}
const plain=view(room,1);delete plain.direct;
b.update(plain);b.f.push(1,[1,0]);b.receive(0,turn);
assert.equal(b.out.length,0);assert.equal(b.seen.length,3);assert(!b.session);
const tv={...view(room,1),partyMode:'couch',direct:undefined,link:{hub:false,id:'phone',peers:[{id:'tv',seat:-1}]}};
b.update(tv);b.receive(0,turn);b.f.push(1,[1,0]);
assert.equal(b.seen.length,3);assert.equal(b.tv.length,1);assert.equal(b.out.length,0);
let moves=0,taps=0,privateGames=0;
for(const g of C.menu){
 C.lobby(room,now);assert(C.intro(room,g,now));now=room.until;C.update(room,now);
 if(room.phase==='quick')now=room.extra.open+10;
 const s=view(room,1);a.update(view(room,0));b.update(s);
 a.out.length=b.seen.length=0;
 const original=JSON.stringify(s);
 a.f.push(1,[0,.67],'skill');
 if(s.quick){
  const [packet]=a.out;
  assert.deepEqual(Object.keys(packet).sort(),['at','n','phase','round','seq','turn']);
  b.receive(0,packet);assert.equal(b.f.pulses[0],now);
  // The second tap was dropped. Only the new server sequence should pulse.
  const ack=structuredClone(s);
  ack.start[0]={...ack.start[0],seq:1,at:now};now+=20;b.update(ack);
  assert.equal(b.f.pulses[0],now-20);
  const next=structuredClone(ack);
  next.start[0]={...next.start[0],seq:2,at:now};b.update(next);
  assert.equal(b.f.pulses[0],now);taps++
 }else if(s.world&&![38,41,43,59].includes(g)){
  assert.equal(a.out.length,1);b.receive(0,a.out[0]);assert.equal(b.seen.length,1);
  const w=b.f.draw(structuredClone(s.world),now);
  assert.equal(w.b[0].score,s.world.b[0].score);
  if(g===44){assert.equal(w.b[0].ink,.67);assert.equal(w.b[0].paint,'')}
  moves++
 }else{
  assert.equal(a.out.length,0,'private action sent for '+g);
  b.receive(0,{...turn,seq:1,phase:s.phase,turn:s.turn,round:s.world?.born,at:now,action:'skill'});
  assert.equal(b.seen.length,0);
  if(s.world)assert.deepEqual(b.f.draw(structuredClone(s.world),now),s.world);
  privateGames++
 }
 assert.equal(JSON.stringify(s),original);
 const before=a.out.length,received=b.seen.length;
 b.update({...s,warmup:{id:'expired',ends:now}});
 if(before)b.receive(0,{...a.out[0],n:1000,seq:1000,at:now});
 assert.equal(b.seen.length,received);
 a.update({...view(room,0),warmup:{id:'expired',ends:now}});
 a.f.push(2,[0,1]);assert.equal(a.out.length,before)
}
assert.deepEqual([moves,taps,privateGames],[35,6,10]);
assert.equal(a.tv.length,0);assert.equal(b.tv.length,1);
a.f.close();b.f.close();assert(!a.session&&!b.session);
console.log('Verified public Remote previews, session identity, fallback and private inputs across all 51 games.');
