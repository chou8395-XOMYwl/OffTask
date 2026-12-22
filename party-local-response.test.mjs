// Use real plaza prediction with deterministic display times. These are
// input-to-render samples, excluding transport and physical display latency.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore;
const room={people:[{char:0,name:'Local'},{char:1,name:'Other'}]};
C.lobby(room,100000);
const initial=C.snapshot(room,0,true,100000),saved=JSON.stringify(initial);
function run(tv,lag,start){
 const m=C.motion(),s=tv?{...initial,me:-1}:initial;
 m.accept(s,0,lag,false);
 const input=(t,v,n)=>{
  if(tv)m.remote(t,0,v,n);
  else{
   m.input(t,v); // pointer event
   m.input(t,v,n) // same update forwarded to the room
  }
 };
 let x=m.frame(start)[0].x;
 for(const [offset,direction,seq] of [[0,1,1],[224,-1,2],[448,0,3]]){
  const at=start+offset;
  input(at,[direction,0],seq);
  for(let dt=16;dt<=224;dt+=16){
   const p=m.frame(at+dt)[0];
   if(direction)assert.ok((p.x-x)*direction>0,'stick must move every frame without jumping back');
   else assert.equal(p.x,x,'release must stop immediately');
   x=p.x
  }
 }
}
let trials=0;
for(const ms of [0,30,100,240,300])for(let start=0;start<50;start++){
 run(false,ms,start);run(true,ms,start);trials++
}
assert.equal(JSON.stringify(initial),saved);
console.log('Plaza starts, reversals and stops responded within one 16 ms frame in '+trials+' local and '+trials+' TV simulations.');
// A repeated direction should not continually reset the prediction.
for(const tv of [false,true]){
 const a=C.motion(),b=C.motion();
 for(const m of [a,b]){
  m.accept({...initial,me:tv?-1:0},0,70,false);
  if(tv)m.remote(4,0,[1,0],1);else m.input(4,[1,0],1)
 }
 for(let t=16;t<220;t+=16){
  assert.deepEqual(a.frame(t),b.frame(t));
  if(tv)b.remote(t,0,[1,0],t);else b.input(t,[1,0],t)
 }
}
// Suppress visual movement when offline, knocked away or falling. This
// compares against the ordinary physics forecast before the next tick.
for(const patch of [null,{hit:.4},{dizzy:.5},{fall:.6},{launched:true},{left:true}]){
 const s=structuredClone(initial);
 Object.assign(s.world.b[0],patch);
 const a=C.motion(),b=C.motion();
 a.input(-3,[1,0]); // a touch while the first room reply is arriving
 for(const m of [a,b])m.accept(s,0,0,!patch);
 a.input(1,[1,0],1);
 assert.deepEqual(a.frame(17),b.frame(17))
}
// New knockback interrupts an already running prediction, and the bridge
// never draws a normal step off the walkable area.
for(const [x,z] of [[4.75,0],[-4.75,0],[0,3.5],[0,-3.5]]){
 const s=structuredClone(initial),m=C.motion();
 Object.assign(s.world.b[0],{x,z});
 m.accept(s,0,0,false);m.input(1,[Math.sign(x),Math.sign(z)],1);
 const p=m.frame(17)[0];
 assert.equal(p.x,x);assert.equal(p.z,z)
}
{
 const m=C.motion(),hit=structuredClone(initial);
 m.accept(initial,0,0,false);m.input(1,[1,0],1);
 const before=m.frame(17)[0];
 Object.assign(hit.world.b[0],{x:before.x,hit:1,dizzy:.5,vx:-12,seq:1});
 m.accept(hit,17,0,false);
 assert(m.frame(33)[0].x<before.x)
}
