import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
const make=(g,n=2,roles={})=>{
 const s={people:Array.from({length:n},(_,char)=>({name:'Guest'+char,char})),...roles};
 C.world(s,g,10000);
 return s
};
const tick=(s,ms=50)=>C.tick(s,s.world.at+ms);
const put=(p,x,z)=>Object.assign(p,{x,z,vx:0,vz:0,mx:0,mz:0});
const press=(s,i,v=[0,0])=>C.drive(s.world,i,v,'skill');
// Raw knockback is deterministic, serializable, and independent of a game's
// usual acceleration. Holding the stick toward your rival cannot cancel it.
for(const g of [3,5,7,9,10,30,31]){
 const s=make(g),w=s.world,[p,q]=w.b;
 if(g===3||g===9)w.items=[];
 if(g===10)w.items=[put(w.items[0],4,2)];
 put(p,-1.2,0);put(q,0,0);q.score=9;
 C.drive(w,1,[-1,0]);
 assert.equal(C.shove(w,p,q),true);
 tick(s,100);
 const resumed=JSON.parse(JSON.stringify(s));
 tick(s,150);tick(resumed,150);
 assert.ok(Math.abs(q.x-1.55)<.0001,g+' distance '+q.x);
 assert.equal(q.x,resumed.world.b[1].x);
 assert.equal(C.shove(w,p,q),false);
 assert.equal(q.score,9);
 assert.equal(w.fx.filter(e=>e.kind==='bump').length,1);
 tick(s,100);assert.ok(q.x<1.55);
 tick(s,550);assert.ok(C.shove(w,p,q))
}
// Never move a teammate, a departed player, or a rival already in the air.
{
 const s=make(5,4,{sides:[0,0,1,1]}),w=s.world,[a,b,c,d]=w.b;
 c.left=true;d.air=.1;
 for(const victim of [a,b,c,d])assert.equal(C.shove(w,a,victim),false);
 assert.ok(!w.fx.length);
 d.air=0;put(d,a.x,a.z);
 assert.equal(C.shove(w,a,d),true);
 assert.ok(Number.isFinite(d.vx+d.vz)&&Math.hypot(d.vx,d.vz)>0)
}
// An actual landing is required. Switching the attacker's seat cannot
// change the result. Jump together to cancel the wave.
for(const g of [3,10])for(const seat of [0,1])for(const dodge of [false,true]){
 const s=make(g),w=s.world,p=w.b[seat],q=w.b[1-seat];
 if(g!==10)w.items=[];
 put(p,-.5,0);put(q,.5,0);
 if(g===10)w.items=[put(w.items[0],4,2)];
 press(s,seat);if(dodge)press(s,1-seat);
 tick(s,750);assert.equal(q.shoveAt,undefined);
 tick(s,300);
 assert.equal(q.shoveBy,dodge?undefined:seat);
 assert.ok(dodge?q.x===.5:q.x>1.6,g+' did not move a landing rival')
}
// Chomp expands catch range immediately. A counterbite on the same
// frame prevents displacement. Departing before the pulse cancels it.
for(const seat of [0,1])for(const reply of ['none','bite','leave']){
 const s=make(9),w=s.world,p=w.b[seat],q=w.b[1-seat];
 put(p,-.6,0);put(q,.6,0);press(s,seat);
 if(reply==='bite')press(s,1-seat);
 if(reply==='leave')s.people[seat].left=true;
 tick(s,350);
 assert.equal(p.air,0);assert.equal(q.x>1.9,reply==='none');
 assert.equal(q.shoveBy,reply==='none'?seat:undefined)
}
// Sprint only hits the first rival and never spills a drink or costs points.
for(const seat of [0,1]){
 const s=make(5,4,{sides:[0,1,0,1]}),w=s.world,p=w.b[seat],q=w.b[1-seat];
 const mate=w.b[seat+2],other=w.b[3-seat];
 put(p,-1.42,0);put(q,-.18,0);put(mate,-.76,.73);put(other,1.07,0);
 q.score=6;press(s,seat,[1,0]);tick(s,400);
 assert.equal(q.shoveBy,seat);assert.equal(q.bag,1);assert.equal(q.score,6);
 assert.equal(mate.shoveAt,undefined);assert.equal(other.shoveAt,undefined);
 assert.ok(q.x>.65)
}
// A pose can displace a player across the scoring line. A bag carrier
// can use Ding to keep the manager out of range without bumping teammates.
{
 const s=make(7),w=s.world,[p,q]=w.b,{x,z}=w.items[0];
 tick(s,4100);put(p,x,z);put(q,x+1.08,z);press(s,0);tick(s,400);
 assert.deepEqual(w.photo.winners,[0]);assert.equal(q.shoveBy,0)
}
{
 const s=make(4,3,{lead:1}),w=s.world,[p,boss,mate]=w.b;
 put(p,0,0);put(boss,1.2,0);put(mate,0,1.2);
 mate.bag=p.bag=1;press(s,0);tick(s,250);
 assert.equal(boss.shoveBy,0);assert.equal(mate.shoveBy,undefined);
 assert.ok(boss.x>2.5&&p.bag&&mate.guard)
}
// A driver who has left the room should never shove someone from a stale boost.
for(const g of [0,5,13]){
 const s=make(g),w=s.world,[p,q]=w.b;
 const z=g===13?-2.5:0;
 w.t=1;w.at+=1000;
 put(p,0,z);put(q,.87,z);
 press(s,0,[1,0]);s.people[0].left=true;tick(s,200);
 assert.ok(!w.fx.some(e=>e.kind==='bump'));assert.equal(q.bumpAt,undefined)
}
// One protected sprint may scatter several guards but each guard is hit once.
{
 const s=make(36,4,{sides:[0,1,1,1],lead:0}),w=s.world;
 tick(s,500);press(s,0,[1,0]);
 for(let step=0;step<8;step++){
  const b=w.b[0];
  w.b.slice(1).forEach((q,i)=>put(q,b.x+.22,b.z+(i-1)*.24));
  tick(s)
 }
 for(const id of [1,2,3])assert.equal(w.fx.filter(e=>e.kind==='bump'&&e.by===id).length,1)
}
console.log('Passed shove trajectories, dodges, recoveries, team protection, photo contests and departures.');
