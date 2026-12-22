// Exercise the real controller, display and mirrored-phone network code.
// Give each route a deterministic four millisecond hop and independent timers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-traffic.js';
import './public/party-motion.js';
const C=globalThis.PartyCore,script=['link','feedback'].map(name=>readFileSync('public/party-'+name+'.js','utf8')).join('\n');
let now=100000;
const channels=new Set(),events=new Set(),sent=[];
function later(fn,ms){
 const task={at:now+ms,fn};events.add(task);return task
}
function advance(ms){
 const end=now+ms;
 while(events.size){
  const next=[...events].sort((a,b)=>a.at-b.at)[0];if(next.at>end)break;
  events.delete(next);now=next.at;next.fn()
 }
 now=end
}
class Tab {
 constructor(name){this.name=name;channels.add(this)}
 postMessage(data){
  assert(Buffer.byteLength(data)<=1024);
  sent.push({route:this.name,data,packet:JSON.parse(data)});
  for(const c of channels)if(c!==this&&c.name===this.name)later(()=>c.onmessage?.({data}),4)
 }
 close(){channels.delete(this)}
}
const DateStub={now:()=>now};
function device(){
 const env={PartyCore:C,BroadcastChannel:Tab,Date:DateStub,setTimeout:later,clearTimeout:t=>events.delete(t)};
 runInNewContext(script,env);
 const inputs=[];
 let mirror=true,motion;
 const f=env.PartyFeedback.create({clock:DateStub.now,getMotion:()=>({
  remote(at,i,v,seq){inputs.push({at,i,v:[...v],seq});motion?.remote(at,i,v,seq)}
 }),wantsPreview:()=>mirror});
 return {f,inputs,frame:()=>motion.frame(now),view(s,show=true){
  mirror=show;f.update(s);motion=null;
  if(s.world?.g<0){motion=C.motion();motion.accept(s,now,240,false)}
 }}
}
const tv=device(),other=device(),pads=Array.from({length:12},device);
const seats=pads.map((_,seat)=>({seat,id:'pad'+seat}));
const room={people:seats.map(({seat:char})=>({name:'P'+char,char})),input:{}};
C.lobby(room,now);
const snap=(me,hub='living',assigned=seats)=>({
 ...structuredClone(C.snapshot(room,me,me===0,now)),code:'TEST',
 link:me<0?{id:hub,hub:true,peers:assigned}:{id:'pad'+me,hub:false,peers:[{seat:-1,id:hub}]}
});
function setup(){
 tv.view(snap(-1,'living',seats.slice(0,10)));other.view(snap(-1,'den',seats.slice(10)));
 for(let i=0;i<12;i++)pads[i].view(snap(i,i>=10?'den':'living'),i!==2);
 advance(5)
}
setup();
const start=now;
pads[0].f.push(1,[1,0],'jump');
advance(4);
assert.deepEqual(tv.inputs,[{at:start+4,i:0,v:[1,0],seq:1}]);
advance(4);
assert.equal(pads[0].inputs.length,0);
assert.equal(pads[2].inputs.length,0,'a button-only phone opted out');
for(const i of [1,3,4,5,6,7,8,9])assert.deepEqual(pads[i].inputs,[{at:start+8,i:0,v:[1,0],seq:1}]);
assert.equal(other.inputs.length+pads[10].inputs.length+pads[11].inputs.length,0,'wrong house');
advance(8); // First 16 ms display frame, before a room reply at 240 ms.
for(const p of [tv,pads[1],pads[9]])assert(p.frame()[0].x>room.world.b[0].x);
for(const p of [other,pads[10],pads[2]])assert.equal(p.frame()[0].x,room.world.b[0].x);
const original=snap(1),before=JSON.stringify(original);
const shown=pads[1].f.draw(structuredClone(original.world),now);
assert(shown.b[0].air>0);assert.equal(shown.fx.filter(f=>f.by===0&&f.kind==='jump').length,1);
assert.equal(JSON.stringify(original),before);
const raw=sent.find(q=>q.packet.action==='jump').packet;
const from0=[...channels].find(c=>c.name.includes('pad0:0:living'));
const from1=[...channels].find(c=>c.name.includes('pad1:1:living'));
// A packet's optional seat field cannot impersonate a different pairing.
// Private extras and unrecognized actions do not survive the second hop.
advance(30);
from0.onmessage({data:JSON.stringify({...raw,n:10,at:now,seq:2,seat:8,action:'my private answer',v:[-1,0],aimX:3.25,score:30})});
advance(5);
assert.equal(tv.inputs.at(-1).i,0);assert.equal(pads[1].inputs.at(-1).i,0);
assert.deepEqual(pads[1].inputs.at(-1).v,[-1,0]);
for(const p of sent.filter(p=>p.packet.moves)){
 assert(!/answer|aimX|score|seat|pad0|living|TEST/.test(p.data))
}
const seen=tv.inputs.length;
for(const bad of [{round:0},{at:now-999},{phase:'write'},{seq:null},{v:[99,0]},{n:1},{v:[0,'bad']}]){
 from0.onmessage({data:JSON.stringify({...raw,at:now,n:11,seq:3,...bad})})
}
from1.onmessage({data:JSON.stringify({moves:[[0,{...raw,n:30,seq:40}]]})});
advance(40);assert.equal(tv.inputs.length,seen);assert.equal(pads[1].inputs.length,seen);
// The last small change gets delivered even if the player then holds still.
pads[4].f.push(1,[1,0],'',true);advance(5);
pads[4].f.push(2,[.89,.13],'',true);advance(5);
pads[4].f.push(2,[.83,.22],'',true);advance(22);
assert.deepEqual(tv.inputs.at(-1).v,[.83,.22]);
advance(30);assert.deepEqual(pads[1].inputs.at(-1).v,[.83,.22]);
pads[4].f.push(3,[.8,.3],'',true);advance(2);
pads[4].f.push(4,[.78,.33],'',true);advance(2);
pads[4].f.push(5,[0,0],'',true);advance(55);
assert.deepEqual(tv.inputs.at(-1).v,[0,0]);assert.deepEqual(pads[1].inputs.at(-1).v,[0,0]);
// Transfer the same phones to a playing host instead of a TV.
const stale=from0.onmessage;
tv.f.close();other.f.close();
pads[0].view({...snap(0),link:{hub:true,id:'pad0',peers:seats.slice(1)}});
for(let i=1;i<12;i++)pads[i].view({...snap(i),link:{hub:false,id:'pad'+i,peers:[{id:'pad0',seat:0}]}});
advance(5);
stale({data:JSON.stringify({...raw,at:now,n:13,seq:5})});
pads[0].f.push(7,[0,-1]);advance(5);
assert.deepEqual(pads[11].inputs.at(-1),{at:now-1,v:[0,-1],i:0,seq:7});
pads[3].f.push(7,[0,1]);advance(9);
assert.equal(pads[0].inputs.at(-1).i,3);assert.equal(pads[11].inputs.at(-1).i,3);
const burst=sent.length;
for(let j=0;j<48;j++){
 for(const pad of pads)pad.f.push(8+j,[.8,j/70],'',true);
 advance(8)
}
advance(62);
const repeated=sent.slice(burst).filter(e=>e.packet.moves);
assert(repeated.some(m=>m.packet.moves.length>1));
assert(repeated.length<750,'continuous twelve-player motion must be batched');
for(let i=1;i<12;i++)assert.deepEqual(pads[i].inputs.at(-1).v,[.8,47/70]);
for(const pad of pads)pad.f.close();
assert.equal(channels.size,0);
// Exercise every game using each real room's starting phase. All generic
// cues stay anonymous, and secret targets never reach other controllers.
let movement=0,taps=0,privateGame=0,others=0;
for(const g of C.menu){
 C.lobby(room,now);assert(C.intro(room,g,now));now=room.until;C.update(room,now);
 if(room.phase==='quick')now=room.extra.open+10;
 setup();sent.length=0;
 const n=pads[1].inputs.length,base=snap(-1);
 pads[0].f.push(1,[0,.67],'skill');
 advance(16);
 if(base.world&&[38,41,43,59].includes(g)){
  assert.equal(sent.length,1);assert.deepEqual(sent[0].packet.v,[0,0]);
  assert.equal(pads[1].inputs.length,n);privateGame++
 }else if(base.world){
  assert.equal(pads[1].inputs.length,n+1,'missing peer motion '+g);movement++;
  const board=tv.f.draw(structuredClone(base.world),now);
  if(g===5||g===42)assert(board.b[0].boost>0&&!base.world.b[0].boost);
  if(g===7)assert(board.b[0].pose>0&&!base.world.b[0].pose);
  if(g===35)assert.equal(!!board.b[0].air,board.lead!==0);
  assert.equal(board.b[0].score,base.world.b[0].score);
  if(g===44){
   assert.equal(board.b[0].ink,.67);assert.notEqual(board.b[0].z,base.world.b[0].z);
   assert.equal(board.b[0].score,0);assert.equal(board.b[0].paint,'')
  }
 }else if(base.quick){
  assert(tv.f.pulses[0]>0&&pads[1].f.pulses[0]>0);
  assert(!sent.some(p=>/action|\.67|skill|score/.test(p.data)));taps++
 }else{
  assert.equal(sent.length,0);others++
 }
 const count=sent.length;
 const expired={...snap(0),warmup:{id:'old',ends:now-1}};
 pads[0].view(expired);pads[0].f.push(2,[1,0]);advance(30);
 assert.equal(sent.length,count,'old practice packet '+g)
}
for(const p of [...pads,tv,other])p.f.close();
assert.equal(channels.size,0);
assert.equal(movement+taps+privateGame+others,51);
console.log('Verified 12-seat relay, two isolated TVs, opt-out and a playing host across 51 games.',{movement,taps,privateGame,others});
