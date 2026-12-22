import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';

const C=globalThis.PartyCore;
const seats=n=>Array.from({length:n},(_,char)=>({char}));
const room=(g,n=2)=>{
 const s={people:seats(n)};
 C.world(s,g,10000);
 return s
};
const step=(s,ms=50)=>C.tick(s,s.world.at+ms);

// A neutral input is sent by phone heartbeats and stick releases. A button
// can arrive on a separate packet. It must qualify even if the stick is idle.
for(const g of [0,3,6,7,8,9,10]){
 const s=room(g,4),w=s.world;
 for(const i of [0,1,2,3])C.drive(w,i,[0,0]);
 C.drive(w,0,[.02,-.03]);
 C.drive(w,1,[.5,0]);C.drive(w,1,[0,0]);
 C.use(w,2,'skill');
 C.drive(w,3,[0,0],'skill');
 step(s);
 assert.deepEqual(w.b.map(p=>p.started),[false,true,true,true],C.buttons[g]);
 const copy=JSON.parse(JSON.stringify(s));
 C.drive(copy.world,1,[0,0]);step(copy);
 assert.equal(copy.world.b[1].started,true)
}
// Place a prize directly beneath an untouched guest, as if an opponent
// had shoved them onto it. An active player in reach can still pick it up.
for(const [g,kind,value] of [[0,'coin',3],[3,'star',3],[6,'star',1],[9,'meteor',2],[10,'sock',1]]){
 const s=room(g),w=s.world,[p,q]=w.b;
 const index=g===10?1:0;
 if(g===9)step(s,w.meteorAt*1000-100);
 w.items.length=index;
 w.items.push({kind,x:2,z:0});
 Object.assign(p,{x:2,z:0});Object.assign(q,{x:2.57,z:0});
 C.drive(w,0,[0,0]);step(s);
 assert.deepEqual([p.score,p.bag,q.score],[0,0,0]);
 Object.assign(p,{x:2,z:0});Object.assign(q,{x:2.57,z:0});
 C.drive(w,1,[-.4,0]);C.drive(w,1,[0,0]);step(s);
 assert.deepEqual([p.score,p.bag,q.score],[0,0,value],'Contested pickup in game '+g)
}
// A lucky spawn at the exact center cannot take the camera bonus from a
// player who moved into the photo. A late starter can join the next shot.
{
 const s=room(7),w=s.world,[p,q]=w.b;
 for(let k=0;k<2;k++){
  step(s,w.born+w.flash*1000-w.at-50);
  const {x,z}=w.items[0];Object.assign(p,{x,z});Object.assign(q,{x:x+1.55,z});
  C.drive(w,1,[1,0]);C.drive(w,1,[0,0]);
  if(k)C.use(w,0,'skill');
  step(s);
  assert.deepEqual(w.photo.winners,k?[0,1]:[1]);
  assert.deepEqual(w.photo.gains,k?[6,4]:[0,5])
 }
}
// Survival standings use the same eligibility on the stage and after
// reconnect. A late player may still collect, and a new game starts fresh.
{
 const s=room(3,4),w=s.world;
 C.drive(w,1,[0,0],'skill');
 step(s,30000);
 const end={game:3,people:s.people,start:JSON.parse(JSON.stringify(w.b))};
 assert.deepEqual(C.survivors(s.people,w.b),[1]);
 C.awardSurvival(end);
 assert.deepEqual(end.start.map(p=>p.bonus||0),[0,5,0,0]);
 C.world(s,3,50000);
 assert.deepEqual(C.survivors(s.people,s.world.b),[])
}
// Bubble collisions stay physical. A timeout or tiny canceled swipe never
// scores from a ricochet or receives a free last-standing bonus.
for(const count of [4,12])for(const firstMove of [0,2]){
 let s={people:seats(count)};C.setup(s,1,10000);
 for(let round=1;round<=5;round++){
  if(round===firstMove)C.input(s,0,[.2,-.9]);
  C.input(s,1,[0,0]);C.input(s,2,[.03,.02]);
  C.advance(s,s.until);
  const replay=C.simulate(1,round,s.last.start,s.last.moves,true);
  assert.deepEqual(replay.end,s.start);
  const active=firstMove>0&&round>=firstMove?[0]:[];
  assert.deepEqual(C.survivors(s.people,replay.frames.at(-1).b),active);
  assert.deepEqual(C.survivors(s.people,s.start),active);
  s=JSON.parse(JSON.stringify(s));C.advance(s,s.until)
 }
 C.awardSurvival(s);
 assert.equal(s.start[0].bonus||0,firstMove?5:0);
 assert.ok(s.start.slice(firstMove?1:0).every(p=>!p.score&&!p.bonus))
}
{
 const board=[-2,0,1.5].map(x=>({x,z:0,score:0,started:false}));
 const replay=C.simulate(1,3,board,[[1,0],[0,0],[0,0]],true);
 assert.ok(replay.end[0].score>0);
 assert.ok(replay.frames.some(f=>f.b[1].hit&&f.b[2].hit));
 assert.equal(replay.end[1].score,0)
}
// Computer rivals are legitimate contestants in practice.
{
 const s={people:[{}, {bot:true}]},w=C.world(s,0,10000);
 assert.deepEqual(w.b.map(p=>p.started),[false,true]);
 C.setup(s,1,20000);C.advance(s,s.until);
 assert.deepEqual(s.start.map(p=>p.started),[false,true,true,true])
}
console.log('Verified participation, contested pickups, camera bonuses, survival, late joins, CPU seats and replay.');
