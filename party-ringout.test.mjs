import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';

const C=globalThis.PartyCore;
function plaza(n=2){
 const s={people:Array.from({length:n},(_,char)=>({name:'Player '+char,char}))};
 C.lobby(s,100000);
 return s
}
const advance=(s,ms)=>C.tick(s,s.world.at+ms);
function edge(s,axis,sign){
 const [a,b]=s.world.b;
 Object.assign(a,{x:0,z:0});
 Object.assign(b,{x:0,z:0,gate:2,score:4,seq:17});
 b[axis]=sign*(axis==='x'?4.45:3.2);
 a[axis]=b[axis]-sign*1.15;
 return [a,b]
}

// On each edge a clean punch sends someone over the side, removes them
// from contact, and drops them back in without losing a vote or a point.
for(const axis of ['x','z'])for(const sign of [-1,1]){
 const s=plaza(),w=s.world,[a,b]=edge(s,axis,sign);
 C.drive(w,0,[0,0],'punch');
 advance(s,50);
 assert.equal(b.fall,1.2);
 const start=b[axis];
 C.drive(w,1,[0,0],'fart');
 assert.equal(w.fx.length,1);
 advance(s,600);
 assert.ok(sign*(b[axis]-start)>.8);
 assert.equal(a.hit,0);
 const snap=C.snapshot(s,1,false,w.at),before=JSON.stringify(snap);
 for(const me of [-1,0,1]){
  const motion=C.motion();
  motion.accept({...snap,me},0,0,true);
  assert.ok(motion.frame(100)[1].fall>motion.frame(200)[1].fall);
  const landed=motion.frame(600)[1];
  assert.ok(landed.shield>1.7&&!landed.fall&&Math.abs(landed[axis])<2.8);
  assert.equal(JSON.stringify(snap),before)
 }
 advance(s,600);
 assert.equal(b.fall,0);assert.equal(b.shield,1.8);
 assert.deepEqual([b.gate,b.score,b.seq,b.out],[2,4,17,false]);
 assert.ok(Math.abs(b.x)<=2.6&&b.z>=-.76&&b.z<=1.96);
 Object.assign(a,{x:b.x-1,z:b.z});
 C.drive(w,0,[0,0],'punch');
 assert.equal(b.hit,0);
 advance(s,1800);
 assert.equal(b.shield,0);
 C.drive(w,0,[0,0],'punch');
 assert.ok(b.hit&&b.launched)
}

// A stroll to the rim, a gas cloud, a jumping dodge and a punch in the
// middle of the platform should never turn into an unintended knockout.
for(const skill of ['walk','jump','fart','center']){
 const s=plaza(),w=s.world,[a,b]=edge(s,'x',1);
 if(skill==='center'){a.x=-1;b.x=0}
 if(skill==='jump')C.drive(w,1,[0,0],'jump');
 if(skill!=='walk')C.drive(w,0,[0,0],skill==='fart'?'fart':'punch');
 for(let j=0;j<40;j++){
  C.drive(w,1,[1,0]);advance(s,50);
  assert.ok(!b.fall&&!b.shield&&b.x<=4.75)
 }
 assert.equal(b.x,4.75)
}

// A knock toward a castle should never change a vote. A deliberate tap
// still counts during a fall without teleporting anyone back to the board.
{
 const s=plaza(),w=s.world,[a,b]=w.b;
 C.startSeries(s,{mode:'vote',rounds:8},w.at);
 Object.assign(a,{x:0,z:.5});
 Object.assign(b,{x:0,z:-.6,gate:0});
 C.drive(w,1,[0,-1]);C.drive(w,0,[0,0],'punch');
 advance(s,650);assert.equal(b.gate,0);
 C.drive(w,1,[0,-1]);advance(s,50);assert.equal(b.gate,1);
 C.voteAt(s,0,1);C.voteAt(s,1,1);
 C.drive(w,0,[0,-1],'punch');
 assert.ok(b.launched);
 C.voteAt(s,1,2);
 assert.equal(b.x,0);assert.equal(b.gate,2);
 advance(s,100);
 assert.ok(b.fall);
 assert.ok(C.voteAt(s,1,0));assert.ok(b.z< -3);
 advance(s,1200);
 assert.equal(b.gate,0);
 assert.equal(C.snapshot(s,-1,false,w.at).votes[0],1);
 Object.assign(b,{x:0,z:-1.5});
 C.drive(w,1,[0,-1]);advance(s,50);
 assert.ok(b.shield);assert.equal(b.gate,1)
}

// A large pileup can return on the same frame. All twelve seats should
// be visible on distinct landing pads. Retaliation ends protection.
{
 const s=plaza(12),w=s.world;
 for(const p of w.b)Object.assign(p,{x:5.7,z:2,fall:.05});
 advance(s,50);
 for(const p of w.b){
  assert.ok(p.shield&&!p.fall);
  for(const q of w.b)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.2)
 }
 advance(s,350);
 C.drive(w,0,[1,0],'punch');
 assert.equal(w.b[0].shield,0);
 assert.ok(w.b.slice(1).every(p=>p.shield&&!p.hit))
}

// The room must keep ticking while the victim returns and the shield
// fades even after both phones have stopped sending joystick updates.
{
 const s=plaza(),w=s.world,[,b]=edge(s,'z',1);
 C.drive(w,0,[0,0],'punch');
 for(let i=1;i<=8;i++)C.update(s,100000+i*400);
 assert.equal(b.fall,0);assert.equal(b.shield,0)
}
console.log('Plaza passed all edges, safe walking, TV and phone return, 12 simultaneous landings, protection and parked-room recovery.');
