// A phone should see its own burst immediately. The rival's path must
// still agree with an identical steering-only input until the room replies.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore;
function setup(game,n){
 const room={people:Array.from({length:n},(_,char)=>({name:'P'+char,char})),input:{}};
 C.lobby(room,10000);assert(C.intro(room,game,10000));C.update(room,room.until);
 const w=room.world,other=game===4?w.lead:0,me=(other+1)%n;
 for(const [i,p] of w.b.entries())Object.assign(p,{x:-4,z:(i%6)-3,started:true});
 Object.assign(w.b[me],{x:0,z:0,dx:1,dz:0});
 Object.assign(w.b[other],{x:1,z:0});
 return {room,w,me,other}
}
for(const game of [4,5,6,7,30,32,34,42])for(const n of [4,12])for(const wait of [0,.1]){
 const {room,w,me,other}=setup(game,n),at=w.at;
 w.b[me].wait=wait;
 const view=structuredClone(C.snapshot(room,me,false,at)),saved=JSON.stringify(view);
 const press=C.motion(),steer=C.motion();
 for(const m of [press,steer]){
  m.accept(view,at,0,false);m.frame(at);
  m.input(at+8,[1,0],1,m===press?'skill':'');
  m.remote(at+54,other,[0,.55],1);
  m.input(at+117,[0,0],2)
 }
 for(let ms=16;ms<=240;ms+=16){
  const a=press.frame(at+ms),b=steer.frame(at+ms);
  for(let i=0;i<n;i++)if(i!==me)assert.deepEqual(a[i],b[i],'speculative contact in '+game+' at '+ms);
  if(game===5&&!wait&&ms===16)assert(a[me].boost>0&&!b[me].boost,'local Sprint was delayed')
 }
 assert.equal(JSON.stringify(view),saved);
 // A confirmed hammer hit should show up immediately on the next sample.
 if(game===6&&!wait){
  C.drive(w,me,[1,0],'skill');w.b[me].seq=1;C.tick(room,at+100);
  const ack=structuredClone(C.snapshot(room,me,false,w.at));
  press.accept(ack,at+245,0,false);
  const hit=press.frame(at+261)[other];
  assert(hit.air>0&&hit.vx>0,'missing confirmed hit')
 }
}
// A turn already shown on a slow link must not rewind when the local
// player taps after a few frames, or when another tap follows it.
{
 const {room,w,me,other}=setup(7,4),at=w.at;
 const view=structuredClone(C.snapshot(room,me,false,at));
 const press=C.motion(),steer=C.motion();
 for(const m of [press,steer]){
  m.accept(view,at,158,false);
  m.remote(at+15,other,[0,1],1);m.frame(at+32);m.frame(at+64);
  m.remote(at+80,other,[0,-1],2);m.frame(at+96);m.frame(at+128);
  m.input(at+129,[1,0],1,m===press?'skill':'');
  m.input(at+176,[0,0],2,m===press?'skill':'')
 }
 for(let ms=144;ms<=320;ms+=16)
  assert.deepEqual(press.frame(at+ms)[other],steer.frame(at+ms)[other],'replayed earlier steering');
}
console.log('Remote contacts kept local bursts immediate, and other players followed their own inputs until confirmation.');
