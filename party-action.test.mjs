import './party-bonks.test.mjs';
import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';

const C=globalThis.PartyCore;
function room(game,n,seed=0){
 const s={people:Array.from({length:n},(_,char)=>({char}))};
 const random=Math.random;
 try{
  Math.random=()=>seed*.00181731%1;
  C.world(s,game,10000)
 }finally{Math.random=random}
 return s
}
// A fresh board should not award points, fill a cart or hit a player before input.
for(const n of [4,12])for(const game of [0,3,6,9,10]){
 for(let seed=0;seed<200;seed++){
  const s=room(game,n,seed);
  if(game===0)assert.ok(s.world.items.every(a=>['coin','apple'].includes(a.kind)&&a.z>C.brawlRadius.checkout+.8));
  if(game===6)assert.ok(s.world.items.every(a=>a.kind==='star'));
  C.tick(s,10050);
  assert.ok(s.world.b.every(p=>!p.score&&!p.bag&&!p.dizzy),'Free pickup in game '+game+' seed '+seed)
 }
}
// Both carts are in reach. Award this coin to the nearer cart, regardless of seat.
for(const closer of [0,1]){
 const s=room(0,4),w=s.world;
 w.items=[{kind:'coin',x:0,z:0}];
 Object.assign(w.b[closer],{x:.28,z:0,started:true});
 Object.assign(w.b[1-closer],{x:-.6,z:0,started:true});
 C.tick(s,10050);
 assert.equal(w.b[closer].bag,1);assert.equal(w.b[closer].score,3);
 assert.equal(w.b[1-closer].bag,0);assert.equal(w.b[1-closer].score,0)
}
for(const n of [4,12]){
 // Empty a whole wave together. The next target must already be visible.
 const s=room(3,n),w=s.world;
 w.items.forEach(({x,z},i)=>Object.assign(w.b[i],{x,z,started:true}));
 C.tick(s,10050);
 assert.equal(w.b.reduce((total,p)=>total+p.score,0),3*w.items.length);
 assert.ok(w.items.some(a=>!(a.readyAt>w.t)));
 for(let j=0;j<4;j++){
  const s=room(7,n,j),w=s.world;
  let last=0,interval=Infinity;
  for(let k=0;k<7;k++){
   const {x,z}=w.items[0];
   assert.ok(w.flash-last<=interval&&w.flash>last);
   interval=w.flash-last;last=w.flash;
   C.tick(s,w.born+last*1000-400);
   Object.assign(w.b[0],{x,z});C.drive(w,0,[0,0],'skill');
   C.tick(s,w.born+last*1000);
   assert.ok(w.photo.winners.includes(0));
   assert.equal(w.shot,k+1)
  }
  C.tick(s,w.born+28000);
  assert.equal(w.shot,7);
  assert.equal(w.b[0].score,42)
 }
}
console.log('Action games passed 2,000 opening boards, contested coins, simultaneous star pickups and seven photo rounds.');
