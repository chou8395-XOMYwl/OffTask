// Real lobby simulation and render prediction. The transport in this test is
// an in-memory packet queue, so we can reorder inputs and control arrival time.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
import './public/party-feedback.js';
const C=globalThis.PartyCore;
let t=100000;
Date.now=()=>t;
const peers=[],packets=[];
globalThis.PartyLink={create({receive}){
 peers.push(receive);
 return {push(msg){packets.push(JSON.parse(JSON.stringify(msg)))},update(){},close(){}}
}};
const room={people:Array.from({length:12},(_,char)=>({char,name:'Seat'+char}))};
C.lobby(room,t);
const tv=()=>({...structuredClone(C.snapshot(room,-1,false,t)),code:'TV01',link:{hub:true,peers:[]}});
const phone=(s,me)=>({...s,me,link:{hub:false,peers:[]}});
const motion=C.motion(),make=()=>PartyFeedback.create({clock:Date.now,getMotion:()=>motion});
const screen=make(),pads=room.people.map(make);
const initial=tv(),saved=JSON.stringify(initial);
function update(s){
 if(s.world)motion.accept(s,t,40,false);
 screen.update(s);pads.forEach((p,i)=>p.update(phone(s,i)))
}
function draw(s){
 const poses=motion.frame(t);
 return screen.draw({...s.world,b:s.world.b.map((p,i)=>({...p,...poses[i]}))},t)
}
const deliver=(i,index=packets.length-1)=>peers[0](i,packets[index]);
update(initial);draw(initial);
assert.equal(C.playDelay({...initial,people:[]},10,420),420);
assert.equal(C.playDelay({...initial,people:[{}]},10,420),75);
assert.equal(C.playDelay({...initial,phase:'action'},25,170),50);
assert.equal(C.playDelay({...initial,phase:'quick',world:null,quick:{}},150,205),24);
assert.equal(C.playDelay({...initial,phase:'write',world:null},14,460),460);
t+=3;
for(let i=0;i<12;i++){
 pads[i].push(1,[1,0],i?'':'punch');
 deliver(i)
}
t+=16;
const first=draw(initial);
assert.ok(first.b.every((p,i)=>p.x>initial.world.b[i].x&&p.vx>0));
assert.equal(first.fx.filter(f=>f.kind==='punch').length,1);
assert.ok(first.b[0].moves.punch);
assert.ok(first.b.every(p=>!p.dizzy&&!p.hit&&!p.score),'preview awarded a hit');
assert.equal(JSON.stringify(initial),saved);
t+=33;
const before=draw(initial).b[0].x;
pads[0].push(2,[-1,0]);deliver(0);
deliver(0,0); // obsolete right turn
t+=16;
const reversed=draw(initial).b[0].x;
assert.ok(reversed<before);
pads[0].push(3,[0,0]);deliver(0);deliver(0,0);
t+=16;
assert.equal(draw(initial).b[0].x,reversed);
assert.equal(JSON.stringify(initial),saved);
// No signal can author a game event, move the wrong seat or resurrect a
// stopped stick after a newer acknowledgement.
const event=packets[0];
for(const edit of [{phase:'done'},{round:0},{at:t-800},{v:[null,0]},{v:[1,1e7]},{turn:777}]){
 peers[0](0,{...event,n:500,seq:777,action:'jump',...edit})
}
t+=17;
assert.equal(draw(initial).b[0].moves.jump,undefined);
const ack=tv();
ack.world.b[0].seq=3;ack.world.b[0].actionSeq={punch:1};
ack.world.b[0].moves={punch:t};ack.world.b[0].x=reversed;
ack.world.fx=[{by:0,kind:'punch',at:t}];
update(ack);
peers[0](0,{...event,n:12});
t+=30;
const received=draw(ack);
assert.equal(received.fx.filter(e=>e.by===0&&e.kind==='punch').length,1);
assert.equal(received.b[0].moves.punch,first.b[0].moves.punch);
t+=330;
assert.ok(Math.abs(draw(ack).b[0].x-reversed)<.035);
assert.equal(ack.world.b[0].moves.punch,ack.world.fx[0].at);
const late=structuredClone(ack);
late.world.b[2].moves={punch:t-400};late.world.b[2].actionSeq={punch:6};
update(late);
assert.ok(t-draw(late).b[2].moves.punch<100);
const quick={...ack,world:null,turn:10,game:15,phase:'quick',quick:{open:t-20,end:t+1200},
 start:room.people.map(()=>({seq:0,at:0,score:0}))};
update(quick);
pads[2].push(1,[-1,0],'secret');
assert.equal(packets.at(-1).v,undefined);assert.equal(packets.at(-1).action,undefined);
deliver(2);const pulse=screen.pulses[2];assert.equal(pulse,t);
t+=200;
const confirmed=structuredClone(quick);
confirmed.start[2]={seq:1,at:t-100,score:1};
update(confirmed);deliver(2);
assert.equal(screen.pulses[2],pulse);
assert.equal(quick.start[2].score,0);
const fresh=structuredClone(confirmed);
fresh.start[2]={seq:2,at:t-20,score:2};
update(fresh);assert.equal(screen.pulses[2],t);
const count=packets.length;
update({...quick,quick:null,phase:'write',turn:11});
pads[0].push(5,[-1,0],'skill');
assert.equal(packets.length,count);
screen.close();pads.forEach(p=>p.close());
console.log('Twelve controllers moved on frame one. Reversals, release, fallback, delayed punch, stale packets and tap acknowledgement passed.');
