import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
const C=globalThis.PartyCore;
function room(game,n,options={}){
 const s={people:Array.from({length:n},(_,i)=>({char:i})),...options};
 C.world(s,game,10000);
 return s
}
function step(s,ms=50){C.tick(s,s.world.at+ms)}
function place(p,x,z,extra={}){
 Object.assign(p,{x,z,vx:0,vz:0,mx:0,mz:0},extra)
}
// Three drivers retain their points, even after back-to-back boosted collisions.
{
 const s=room(0,3),w=s.world,[p,q,r]=w.b;
 w.items=[{kind:'bell',x:0,z:-3}];
 place(p,-1,0);place(q,0,0,{bag:2,score:8});place(r,1,0,{bag:4});
 C.drive(w,0,[1,0],'skill');step(s);
 assert.equal(p.bag,0);assert.equal(q.bag,2);assert.equal(q.score,8);assert.ok(q.hit&&w.fx.length);
 place(p,0,0,{mx:1});place(q,-2,0);step(s);
 assert.equal(r.bag,4);assert.equal(p.bag,0);
 place(p,0,-3);step(s);assert.equal(p.score,0);assert.equal(p.bag,0)
}
for(const g of [4,5]){
 const s=room(g,4,{people:[{},{bot:true},{bot:true},{bot:true}]});
 assert.equal(s.world.sides,undefined);
 if(g===4)assert.equal(s.world.items[6].kind,'cartwheel')
}
// A coin is worth three points but takes one slot, just like an apple.
// Check each seat in a crowded market, well away from the top rail.
for(let n=1;n<=12;n++){
 const s=room(0,n),w=s.world;
 w.b.forEach((p,i)=>place(p,(i%4-1.5)*2,(Math.floor(i/4)-1)*1.75,{started:true}));
 let score=0;
 for(const [index,kind] of ['coin','apple','apple','apple','apple','coin'].entries()){
  w.items=w.b.map(({x,z})=>({x,z,kind}));step(s);
  const slots=(index+1)%3;
  score+=(kind==='coin'?3:1)+(slots?0:3);
  for(const p of w.b){
   assert.equal(p.score,score);assert.equal(p.bag,slots);
   if(!slots){assert.equal(p.bankedAt,w.t);assert.equal(p.tag,'Bonus +3')}
  }
 }
 w.items=[];step(s,850);
 assert.ok(w.b.every(p=>p.score===score&&!p.bag&&!p.tag))
}
// The solo monster can only take carried bags. Ding blocks a close
// encounter and a replacement bag is protected through the next crossing.
{
 const s=room(4,1),w=s.world,p=w.b[0];
 const meet=()=>{
  const m=C.monsterAt((w.at+50-w.born)/1000);
  place(p,m.x,m.z);step(s);
  assert.equal(w.items[6].x,m.x);assert.equal(w.items[6].z,m.z)
 };
 meet();assert.equal(p.stolenAt,undefined);
 place(p,-4.1,0,{score:6});step(s);assert.equal(p.bag,1);
 meet();assert.ok(p.retry&&!p.bag);assert.equal(p.score,6);
 assert.equal(p.flash,'Bag stolen!');
 place(p,-4.1,0);step(s);assert.ok(!p.retry&&p.guard>1.5);
 meet();assert.equal(p.bag,1);
 place(p,4.17,0);step(s);assert.equal(p.score,9);
 step(s,1800);place(p,-4.1,0);step(s);assert.equal(p.guard,0);
 C.drive(w,0,[0,0],'skill');meet();assert.ok(p.guard&&p.bag)
}
for(const n of [2,3,4,8,9,12]){
 const s=room(4,n,{lead:n-1}),w=s.world,boss=w.b[n-1],q=w.b[0];
 assert.equal(w.lead,n-1);assert.equal(w.sides[n-1],0);
 assert.ok(w.sides.slice(0,-1).every(v=>v===1));
 assert.equal(w.items.length,6);assert.equal(w.tagValue,n>8?3:n>2?2:1);
 // Switch lanes with a bag to use another room's bell.
 place(q,-4.1,-2.65);step(s);assert.equal(q.bag,1);
 place(q,4.17,2.65);step(s);assert.equal(q.score,1);assert.equal(q.bag,0);
 place(boss,0,0);place(q,1.19,0,{guard:0,bag:1});step(s);
 assert.equal(boss.score,0);
 C.drive(w,n-1,[0,0],'skill');step(s);
 assert.equal(q.bag,0);assert.ok(q.guard);assert.equal(boss.score,w.tagValue);
 place(q,-4.1,0);step(s);assert.ok(q.bag&&q.guard>=1);
 place(q,0,0);place(boss,0,1.1);C.drive(w,0,[1,0],'skill');step(s);
 assert.ok(q.bag&&boss.z>1.1);
}
{
 const s=room(5,4,{sides:[1,0,0,1]}),w=s.world,[p,q,r,mate]=w.b;
 assert.deepEqual(w.sides,[1,0,0,1]);
 place(p,0,0,{tilt:.8});place(mate,1,0,{tilt:.8});place(q,-1,0,{tilt:.7});place(r,3,0,{tilt:.7});
 C.drive(w,0,[0,0],'skill');
 assert.ok(p.boost);assert.ok(!mate.boost&&!q.boost&&!r.boost);
 assert.equal(q.tilt,.7);assert.equal(r.tilt,.7);
 C.drive(w,1,[0,0],'skill');step(s);
 assert.ok(p.boost&&q.boost);assert.ok(w.b.every(v=>v.tilt===0&&v.bag===1));
 const dest=w.items[p.table];place(p,dest.x,dest.z);step(s);
 assert.equal(p.score,3);assert.equal(p.served,1)
}
// A straight rear-end bump can leave the attacking kart behind its
// rival. Give it a passing line and verify the overtake on every track.
for(const course of C.tracks.keys()){
 const s=room(13,2),w=s.world,[p,q]=w.b;
 w.track=course;
 step(s,1000);
 place(p,-2,-2.15,{launch:1});place(q,-.7,-2.5,{launch:1});
 C.drive(w,0,[1,0]);C.drive(w,1,[1,0]);step(s);assert.ok(p.draft);
 C.drive(w,0,[1,0],'skill');step(s,200);assert.ok(q.slow&&q.hit);
 C.drive(w,0,[0,0]);C.drive(w,1,[0,0]);step(s,600);assert.equal(q.slow,0);assert.ok(p.score>q.score&&q.score>0,'The pass takes the lead by track position')
}
// Opposing runners steering directly at their bells must be able to pass.
for(const n of [2,3,4,8,12]){
 const s=room(5,n),w=s.world;
 for(let j=0;j<35;j++){
  w.b.forEach((p,i)=>{
   const goal=w.items[p.table];
   C.drive(w,i,[goal.x-p.x,goal.z-p.z],p.wait<=0?'skill':null)
  });
  step(s,100)
 }
 assert.ok(w.b.every(p=>p.served>0),'Blocked crossing in Cup Clash')
}
// Each row should reach the opening gate in the same short window.
for(let course=0;course<C.tracks.length;course++){
 const s=room(13,12),w=s.world,at=[];
 w.track=course;
 for(let k=0;k<40;k++){
  w.b.forEach((p,i)=>{
   const goal=C.raceGates(w)[p.next];
   C.drive(w,i,[goal.x-p.x,goal.z-p.z]);
   if(p.next&&!at[i])at[i]=w.t
  });
  step(s)
 }
 assert.equal(at.filter(Boolean).length,12);
 assert.ok(Math.max(...at)-Math.min(...at)<.35)
}
console.log('Brawls passed automatic basket bonuses, solo theft and shields, any-bell deliveries, Burst, Ding, cup sprints, drafting and fair grid starts.');

// First-timer path. A single thumb suffices for each basic move. No held
// stick or aim assist from the test harness is needed to collect points.
{
 const s=room(0,1),w=s.world,p=w.b[0];
 w.items=[{kind:'apple',x:0,z:-1}];place(p,0,0);
 C.drive(w,0,[0,0],'skill');step(s,150);
 assert.equal(p.score,1);assert.equal(p.bag,1);
 w.items=[];step(s,800);assert.equal(p.score,1);assert.equal(p.bag,1)
}
{
 const s=room(4,1),w=s.world,p=w.b[0];
 place(p,-3.1,-2.65);step(s);assert.equal(p.bag,1);
 place(p,3.03,2.65);step(s);assert.equal(p.bag,0);
 assert.equal(p.score,3,'Even a solo guest can use any bell')
}
for(const n of [2,4,8,12]){
 const s=room(5,n),w=s.world;
 for(let k=0;k<60;k++){
  if(k%9===0)w.b.forEach((p,i)=>C.drive(w,i,[0,0],'skill'));
  step(s,200)
 }
 assert.ok(w.b.every(p=>p.served&&p.score===3*p.served&&!p.dizzy&&p.bag===1));
 for(const [track] of C.tracks.entries()){
  const run=room(13,n),world=run.world;
  world.track=track;
  for(let k=0;k<100;k++){
   world.b.forEach((p,i)=>{
    if(i!==n-1&&(!p.started||C.boostZone(world,p))&&p.wait<=.05)C.drive(world,i,[0,0],'skill')
   });
   step(run,200)
  }
  assert.equal(world.b[n-1].score,0,'An idle kart cannot earn points');
  for(const p of world.b.slice(0,-1)){
   assert.ok(p.laps>=2&&p.score>=2000,'Boost-only driver reaches at least lap 3')
  }
 }
}
console.log('Tap-only carts, sprints, five auto-drive courses, idle score protection and any-bell service passed.');

// Each new porter can answer one opening rush. The window cannot
// refresh on re-entry or apply to a further bag.
for(const n of [4,8,12])for(const answer of [false,true]){
 const s=room(4,n,{lead:n-1}),w=s.world,boss=w.b[w.lead],p=w.b[0];
 place(boss,1,0);place(p,.3,0,{bag:1,guard:0});step(s);
 const until=p.dingUntil;
 assert.ok(until>w.t+.35&&p.bag===1);
 place(boss,3,0);step(s,100);
 place(boss,1,0);step(s,200);
 assert.equal(p.dingUntil,until);assert.equal(p.bag,1);
 if(answer)C.drive(w,0,[0,0],'skill');
 step(s,200);
 assert.equal(p.bag,Number(answer));assert.equal(boss.score,answer?0:w.tagValue);
 if(answer)assert.equal(w.saveBell.by,0);
 step(s,2100);
 place(boss,1,0);place(p,.3,0,{guard:0,bag:1});step(s);
 assert.equal(p.bag,0);assert.equal(p.dingUntil,until)
}

// Two steals in one beat open a single room-wide save. A teammate
// far from the carrier can still protect the bag with the same button.
for(const n of [4,8,12])for(const late of [false,true]){
 const s=room(4,n,{lead:n-1}),w=s.world,boss=w.b[w.lead],[a,b,c]=w.b;
 place(boss,0,0);place(a,0,.1,{bag:1,score:1});place(b,0,2.45);
 place(c,-2.25,-2.65,{bag:1,score:1});
 step(s);assert.equal(a.bag,0);assert.equal(w.alarmUntil,undefined);
 const small=C.bellReach(w);
 step(s,1000);
 assert.ok(C.bellReach(w)>=small&&C.bellReach(w)<C.brawlRadius.ding);
 place(b,.1,0,{bag:1,score:1});step(s);
 assert.equal(b.bag,0);assert.equal(boss.score,2*w.tagValue);
 assert.ok(w.alarmUntil>w.t+1);assert.equal(C.bellReach(w),small);
 place(a,1.85,2.65);place(b,1.85,-2.65);
 if(late)step(s,1250);
 C.drive(w,0,[0,0],'skill');
 assert.equal(boss.score,2*w.tagValue,'a shield never removes earned points');
 if(late){assert(!w.teamBell&&!c.guard);continue}
 assert.equal(w.teamBell.by,0);assert.equal(w.alarmUntil,0);assert(c.guard>1);
 const until=c.guard,stamp=w.teamBell.at;
 step(s,100);C.drive(w,1,[0,0],'skill');
 assert.equal(w.teamBell.at,stamp);assert.ok(c.guard<until,'no extension');
 place(c,.2,0);step(s,950);assert.equal(c.bag,1);
 step(s,300);assert.equal(c.bag,0);assert.equal(boss.score,3*w.tagValue);
 assert.equal(w.alarmUntil,0,'each pair can only trigger one rescue')
}
for(const n of [2,3,4,8,12]){
 const s=room(4,n,{lead:n-1}),w=s.world,boss=w.b[w.lead];
 place(boss,0,0);step(s,1700);C.drive(w,w.lead,[1,0],'skill');
 assert.ok(C.bellReach(w)<C.brawlRadius.ding);
 if(n<=4)assert.equal(C.bellReach(w),C.brawlRadius.burst+w.tagReach);
 place(w.b[0],1,0,{bag:1,score:1});step(s);step(s,1450);
 place(boss,0,0);place(w.b[0],.1,0,{bag:1,guard:0});step(s);
 assert.equal(w.alarmUntil,undefined,'two spaced tags do not trigger a save')
}
console.log('Bell Brawl passed single-use team shields, expired calls and charged ring bounds.');
