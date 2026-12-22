// Compare two otherwise identical timelines at the first draw after an
// input. Actual network travel, touch hardware and display scanout are
// outside this measurement. The kart still steers on its own on release.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore;
const live=C.menu.filter(g=>C.live.includes(g));
const steering=live.filter(g=>![38,41,43,44,46,47,48,53,59,61].includes(g));
assert.equal(live.length,39);
assert.equal(steering.length,29);
let seed=170390;
function room(game,n=4){
 const s={people:Array.from({length:n},(_,char)=>({name:'P'+char,char})),input:{}};
 const random=Math.random;
 try{
  Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
  C.lobby(s,10000);C.intro(s,game,10000);C.update(s,s.until);
  if(game===36)C.update(s,s.since+1700); // Wait for the chase to open.
  assert.equal(s.phase,'action');
  return s
 }finally{Math.random=random}
}
function distance(p,q){return Math.hypot(p.x-q.x,p.z-q.z)}
let checks=0;
for(const game of steering){
 const s=room(game);
 for(const tv of [false,true]){
  const view=structuredClone(C.snapshot(s,tv?-1:0,true,s.world.at));
  const saved=JSON.stringify(view);
  const x=view.world.b[0].x>0?-1:1;
  function drive(m,at,v,n){
   if(tv)m.remote(at,0,[v,0],n);
   else{
    // A drag can be followed immediately by its outbound packet.
    m.input(at,[v,0]);m.input(at,[v,0],n)
   }
  }
  for(const ms of [0,40,120,240,400])for(let t=0;t<50;t++){
   const [idle,held,turn,stop]=Array.from({length:4},()=>{
    const m=C.motion();m.accept(view,0,ms,false);m.frame(t);return m
   });
   for(const m of [held,turn,stop])drive(m,t,x,1);
   const label=' in '+C.teams.title(game,4)+' '+(tv?'TV':'phone')+' RTT '+ms+' offset '+t;
   assert(distance(held.frame(t+16)[0],idle.frame(t+16)[0])>.001,'No start'+label);
   for(const m of [held,turn,stop])m.frame(t+96);
   drive(turn,t+96,-x,2);drive(stop,t+96,0,2);
   const pose=held.frame(t+112)[0];
   assert(distance(pose,turn.frame(t+112)[0])>.001,'No reversal'+label);
   assert(distance(pose,stop.frame(t+112)[0])>.001,'No release'+label);
   checks+=3
  }
  assert.equal(JSON.stringify(view),saved,'Prediction changed a room snapshot')
 }
}
console.log(checks,'start, turn and release responses within the first 16 ms draw in all',steering.length,'stick arenas, on phones and TVs.');

// Multiple steering packets for one frame must preserve travel that has
// already appeared. Replaying an input must never replay a score or hit.
for(const game of live){
 const s=room(game,12),m=C.motion(),tv=C.motion();
 const snapshots=[];
 for(let t=0;t<1200;t+=8){
  if(t%160===0){
   const reply=structuredClone(C.snapshot(s,0,true,s.world.at));
   snapshots.push([reply,JSON.stringify(reply)]);
   m.accept(reply,t,240,false);tv.accept({...reply,me:-1},t,240,false)
  }
  for(let i=0;i<12;i++){
   const angle=i+t*.004,v=[Math.cos(angle),Math.sin(angle)];
   if(!i)m.input(t,v,t+1, t===176?'skill':'');
   if(steering.includes(game))tv.remote(t,i,v,t+1)
  }
  if(t%16===0)for(const motion of [m,tv]){
   const positions=motion.frame(t);
   assert.equal(positions.length,12);
   for(const p of positions){
    assert(Number.isFinite(p.x+p.z));
    for(const field of ['score','hit','prize','bag','credit','finishMs'])assert(!(field in p))
   }
  }
  if(t%160===152)C.update(s,s.world.at+150)
 }
 for(const [snap,saved] of snapshots)assert.equal(JSON.stringify(snap),saved,'Modified '+game+' while forecasting')
}
console.log('All '+live.length+' live games kept twelve-seat render forecasts separate from confirmed scores and hits.');

// The TV can see a stream of new directions before the room confirms
// older ones. A delayed reply must not undo the curve or jerk on release.
for(const ms of [80,160,240,400]){
 const s=room(40),m=C.motion(),born=s.world.at,queue=[];
 s.world.b.forEach((p,i)=>Object.assign(p,i?{x:-3.8,z:i*1.6-3}:{x:0,z:0}));
 const snap=t=>structuredClone(C.snapshot(s,-1,false,born+t));
 m.accept(snap(0),0,ms,false);
 let prev=m.frame(0)[0],seq=0,sent=-Infinity;
 const stop=960;
 for(let t=8;t<=stop+ms+900;t+=8){
  const v=t<stop?[Math.cos(t*.0065),Math.sin(t*.0065)]:[0,0];
  const write=t===stop||t<stop&&t-sent>=Math.max(ms/2,65);
  if(t<=stop)m.remote(t,0,v,seq+1);
  if(write){seq++;sent=t}
  if(write||t%104===0)queue.push({at:t+ms/2,seq,v:write?v:null});
  for(const packet of queue){
   if(t===packet.at){
    C.update(s,born+t);
    if(packet.v){C.drive(s.world,0,packet.v);s.world.b[0].seq=packet.seq}
    packet.reply=snap(t)
   }
   if(t===packet.at+ms/2)m.accept(packet.reply,t,ms,false)
  }
  if(t%16)continue;
  const p=m.frame(t)[0];
  if(t<stop)assert((p.x-prev.x)*v[0]+(p.z-prev.z)*v[1]>.001,'Room reply reversed the TV stick');
  assert(distance(p,prev)<.16,'A late reply jumped on screen');
  prev=p
 }
 assert(distance(prev,s.world.b[0])<.01,'Stopped character failed to match room')
}
console.log('Curved TV input, delayed acknowledgements and final positions matched through 400 ms round trips.');
