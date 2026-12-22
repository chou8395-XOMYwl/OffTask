import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
const C=globalThis.PartyCore;
function room(game,n=2,bots=false){
 const s={people:Array.from({length:n},(_,char)=>({char,bot:bots&&char>0}))};
 const random=Math.random;
 try{Math.random=()=>n*.031;C.world(s,game,10000)}finally{Math.random=random}
 if(!bots)s.world.items=[];
 return s
}
const tick=(s,ms=50)=>C.tick(s,s.world.at+ms);
const use=(s,i,v=[0,0])=>C.drive(s.world,i,v,'skill');
const place=(p,x,z,extra={})=>Object.assign(p,{x,z,vx:0,vz:0,mx:0,mz:0},extra);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
// A boost along a parallel lane cannot steal through empty space.
{
 const s=room(0),w=s.world,[p,q]=w.b;
 place(p,-2,0);place(q,0,C.brawlRadius.cart+.01,{bag:2});
 use(s,0,[1,0]);tick(s,500);
 assert.ok(p.x>q.x);assert.equal(q.bag,2);assert.equal(q.bumpAt,undefined)
}
// Bumper contact gives both players recoil without taking either cart’s cargo.
for(const driver of [0,1])for(const boost of ['neither','one','both']){
 const s=room(0),w=s.world,p=w.b[driver],q=w.b[1-driver];
 place(p,-1.39,0,{bag:2});place(q,0,0,{bag:4,score:9});
 C.drive(w,driver,[1,0],boost==='neither'?null:'skill');
 if(boost==='both')use(s,1-driver,[-1,0]);
 if(boost!=='both'){tick(s);assert.equal(p.bumpAt,undefined);assert.equal(q.bag,4)}
 tick(s);
 assert.equal(p.bumpAt,w.t);assert.equal(p.bumpAt,q.bumpAt);
 assert.equal(p.bumpX,-1);assert.equal(q.bumpX,1);
 assert.ok(p.vx<0&&q.vx>0&&p.hit&&q.hit);
 assert.ok(distance(p,q)>=C.brawlRadius.cart-.001);
 assert.deepEqual([p.bag,q.bag],[2,4]);assert.equal(p.score,0);
 assert.equal(q.score,9);assert.equal(w.fx[0].kind,'punch')
}
// Checkout works at either corner and the center. No repeated bank for a
// driver holding the stick up, and no loss of the already banked score.
for(const x of [-4.64,0,4.64]){
 const s=room(0,1),w=s.world,p=w.b[0];place(p,x,-2.35,{bag:5,score:6});
 use(s,0,[0,-1]);tick(s);
 assert.equal(p.bankedAt,w.t);assert.equal(p.bankValue,3);
 assert.equal(p.score,9);assert.equal(p.bag,0);assert.ok(!p.boost&&p.vz>0);
 tick(s,200);assert.ok(p.z>-1.3);tick(s,600);assert.equal(p.score,9)
}
// Old rooms have a single checkout bell, bananas and four types of prizes.
// Converting those boards must preserve existing scores and player inputs.
for(const game of [0,6]){
 const s=room(game),w=s.world,p=w.b[0];place(p,0,0,{score:2});delete p.started;
 w.items=(game===0?['banana','bell','apple','coin']:['hammer','ruler','glue','balloon']).map((kind,i)=>({kind,x:i-2,z:0}));
 tick(s);
 if(game===0){
  assert.deepEqual(w.items.map(a=>a.kind),['apple','coin']);
  assert.deepEqual([p.bag,p.score],[1,3])
 }else{
  assert.ok(w.items.every(a=>a.kind==='star'));
  assert.equal(p.score,3)
 }
}
// Hammers work on the first frame. A sweep clears empty-handed rivals, too.
// Every score is protected. A second player cannot farm the landing grace period.
{
 const s=room(6,5),w=s.world,[p,q,r,empty,far]=w.b;
 place(p,0,0);place(q,1,0,{score:3});place(r,0,-C.brawlRadius.hammer,{score:1});
 place(empty,-1.2,0);place(far,0,C.brawlRadius.hammer+.01,{score:4});
 use(s,0);
 assert.deepEqual(w.b.map(a=>a.score),[1,3,1,0,4]);
 assert.equal(p.struck,3);assert.equal(p.loot,0);assert.equal(p.wait,.95);
 assert.equal(p.dx,1);assert.equal(p.stamp,w.at);assert.equal(p.swingAt,w.t);
 assert.ok(q.vx>10&&r.vz<-10&&empty.vx<-10&&!far.hit);
 assert.equal(q.bonkAt,w.t);assert.equal(q.brace,1.75);assert.equal(q.air,.55);
 tick(s,700);
 assert.ok(!q.air&&q.x>2.2&&q.brace>w.t);
 place(far,q.x-.95,q.z);use(s,4);
 assert.equal(q.score,3);assert.equal(far.wait,.52);assert.equal(far.struck,0);
 tick(s,600);use(s,4);assert.equal(far.score,4);assert.equal(far.struck,0);
 tick(s,650);use(s,4);assert.equal(q.score,3);assert.equal(far.score,5)
}
// The last seat can push an earlier one into a corner after its move.
for(const sign of [-1,1]){
 const s=room(6),[p,q]=s.world.b;
 place(p,sign*4.749,sign*3.499);place(q,sign*4.68,sign*3.426);tick(s);
 assert.ok(Math.abs(p.x)<=4.75&&Math.abs(p.z)<=3.5)
}
// One phone plus AI seats. Polling at 200 ms and stepping every 50 ms must
// produce the same round after reconnecting through a serialized snapshot.
let hits=0,bonks=0;
for(let n=2;n<=12;n++)for(const game of [0,6]){
 const s=room(game,n,true),w=s.world;
 let copy=JSON.parse(JSON.stringify(s));
 for(let j=0;j<140;j++){
  const p=w.b[0],dist=q=>distance(p,q);
  const goal=game===0&&p.bag>=3?{x:p.x,z:-3.1}:w.items.reduce((a,b)=>dist(a)<dist(b)?a:b);
  const skill=game===0||w.b.some(q=>q!==p&&q.score&&dist(q)<C.brawlRadius.hammer);
  for(const state of [s,copy])C.drive(state.world,0,[goal.x-p.x,goal.z-p.z],skill?'skill':null);
  tick(s,200);for(let frame=0;frame<4;frame++)tick(copy);
  if(j===60)copy=JSON.parse(JSON.stringify(copy));
  assert.ok(w.b.every(q=>Math.abs(q.x)<=4.75&&Math.abs(q.z)<=3.5&&q.score>=0&&q.bag>=0));
  hits+=w.b.filter(q=>q.bumpAt>w.t-.199).length;
  bonks+=w.b.filter(q=>q.bonkAt>w.t-.199).length
 }
 assert.ok(w.b.every(q=>q.score>0),game+' with '+n+' seats');
 assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(copy.world)))
}
assert.ok(hits>100&&bonks>100);
console.log('Bumper Carts and Hammer Time passed contact, recoil, bank, swing, grace period and 22 full round replays with 2–12 seats.');
