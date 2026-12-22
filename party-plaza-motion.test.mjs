// Drive the real plaza with a clocked input/reply queue. Browsers can batch
// touch events immediately before a frame or send several between paints.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';

const C=globalThis.PartyCore,epoch=100000;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function plaza(){
 const room={people:[{char:1,name:'Local'},{char:2,name:'Guest'}]};
 C.lobby(room,epoch);
 Object.assign(room.world.b[1],{x:4.5,z:3.25});
 return room
}
function run(rtt,period,early,gap){
 const s=plaza(),motion=C.motion(),queue=[];
 const snapshot=t=>structuredClone(C.snapshot(s,0,true,epoch+t));
 const initial=snapshot(0),saved=JSON.stringify(initial);
 motion.accept(initial,0,rtt,false);
 let seq=0,lastWrite=-Infinity,previous=motion.frame(0)[0],travel=0;
 const release=2208;
 function send(t,vector){
  if(vector)motion.input(t,vector,++seq);
  // Lose a burst of requests in the middle of the stroke.
  if(gap&&t>=340&&t<=890)return;
  queue.push({at:t+rtt/2,seq,vector})
 }
 let v,stop;
 for(let t=1;t<=release+rtt+1300;t++){
  if(t<release&&(t+early)%period===0){
   const angle=t/240-1.3;
   v=[Math.round(Math.cos(angle)*100)/100,Math.round(Math.sin(angle)*100)/100];
   motion.input(t,v);
   // A local pointer sample and a less frequent write can share a timestamp.
   if(t-lastWrite>=Math.max(65,rtt/2)){send(t,v);lastWrite=t}
  }else if(t===release){
   motion.input(t,[0,0]);send(t,[0,0])
  }
  if(t%175===0)send(t);
  for(const req of queue){
   if(req.at===t){
    C.update(s,epoch+t);
    if(req.vector){
     if(epoch+t-s.world.at>=50)s.world.at=epoch+t;
     C.drive(s.world,0,req.vector);
     s.world.b[0].seq=req.seq
    }
    req.state=snapshot(t)
   }
   if(req.at+rtt/2===t)motion.accept(req.state,t,rtt,false)
  }
  if(t%16)continue;
  const p=motion.frame(t)[0],step=distance(p,previous);
  if(t<release){
   if(t>=32)assert((p.x-previous.x)*v[0]+(p.z-previous.z)*v[1]>.015,
    'A held curved swipe stalled or moved backwards at '+t+'ms, RTT '+rtt);
   assert(step<.19,'A position correction overrode the stick');
   travel+=step
  }else if(t<release+rtt){
   if(!stop)stop=p;
   assert.equal(distance(p,stop),0,'An old reply undid a release')
  }else assert(step<.11,'The release acknowledgement teleported the runner');
  previous=p
 }
 assert(travel>11&&travel<18,'Unexpected travel across the sweep');
 assert(distance(s.world.b[0],previous)<.01,'Prediction failed to reconcile to the room');
 assert.equal(JSON.stringify(initial),saved);
}
let trials=0;
for(const rtt of [150,240,400])for(const period of [8,16])for(const early of [0,2,6])for(const gap of [false,true]){
 run(rtt,period,early,gap);trials++
}

// The TV follows the same curved stroke over its direct controller link,
// including pointer updates landing at the exact display timestamp.
{
 const room=plaza(),motion=C.motion();
 motion.accept(C.snapshot(room,-1,false,epoch),0,240,false);
 let prev=motion.frame(0)[0];
 for(let t=16;t<=704;t+=16){
  const angle=t/240-1.3;
  motion.remote(t,0,[Math.cos(angle),Math.sin(angle)],t);
  const p=motion.frame(t)[0];
  if(t>16)assert(distance(p,prev)>.05);
  prev=p
 }
 motion.remote(705,0,[0,0],705);
 assert.equal(distance(prev,motion.frame(800)[0]),0)
}

// Extended drift is corrected gradually, while an intentional jump to a
// castle still cuts to the designated landing on the next frame.
{
 const room=plaza(),motion=C.motion(),s=C.snapshot(room,0,true,epoch);
 motion.accept(s,0,240,false);
 motion.input(1,[1,0],1);
 const before=motion.frame(500)[0];
 motion.input(500,[0,0],2);
 const recovered=structuredClone(s);
 recovered.world.b[0].seq=2;
 assert(distance(before,s.world.b[0])>2.75);
 motion.accept(recovered,501,240,false);
 assert(distance(motion.frame(517)[0],before)<.11);
 assert(distance(motion.frame(1700)[0],s.world.b[0])<.01);
 const landing=structuredClone(recovered);
 landing.world.b[0].x=2.5;
 motion.accept(landing,1710,200,false,true);
 assert.equal(motion.frame(1726)[0].x,2.5)
}
console.log('Plaza curved swipes, release, delayed replies and packet gaps passed '+trials+' trials.');
