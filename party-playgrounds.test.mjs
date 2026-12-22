import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
import './public/party-motion.js';
const C=globalThis.PartyCore;
const room=(g,n=4)=>{
 const s={people:Array.from({length:n},(_,char)=>({char}))};
 C.world(s,g,50000);return s
};
const tick=(s,ms=50)=>C.tick(s,s.world.at+ms);
function place(p,x,z,extra={}){
 Object.assign(p,{x,z,vx:0,vz:0,mx:0,mz:0},extra)
}
// Bubble assist catches short, imprecise swipes, respects cancel and keeps
// bank shots outside its cone. The replay uses exactly the accepted move.
{
 const b=[{x:-2,z:0,score:0},{x:2,z:0,score:0}];
 const s={phase:'aim',people:[{},{}],game:1,start:b,input:{},turn:1};
 assert.deepEqual(C.bubbleAim(.02,.01,b[0],b),[.02,.01]);
 assert.deepEqual(C.bubbleAim(0,-1,b[0],b),[0,-1]);
 const guide=C.bubbleAim(.12,.02,b[0],b);
 assert.ok(guide[0]>.75&&guide[0]<1);
 assert.equal(guide[1],0);
 assert.ok(C.input(s,0,[.12,.02]));
 assert.deepEqual(s.input[0],guide);
 assert.equal(C.input(s,0,[.4,0]),false);
 assert.ok(C.input(s,1,[0,0]));
 C.advance(s,50100);
 assert.ok(s.start[0].score>=1);
 assert.deepEqual(C.simulate(1,1,s.last.start,s.last.moves,true).end,s.start)
}
// A successful whack scores exactly one even in a crowd. No one has to own
// a star to be a valid target. During the shield, no rival can score twice.
for(const n of [2,4,7,12]){
 const s=room(6,n),w=s.world,[self,...rivals]=w.b;
 place(self,0,0);
 rivals.forEach((q,i)=>place(q,Math.cos(i),Math.sin(i),{score:i}));
 C.drive(w,0,[0,0],'skill');
 assert.equal(self.struck,n-1);
 assert.equal(self.score,1);
 assert.deepEqual(rivals.map(q=>q.score),rivals.map((_,i)=>i));
 assert.ok(rivals.every(q=>q.brace>w.t+1.5));
 w.items=[];tick(s,1250);
 place(rivals[0],0,1);
 C.drive(w,0,[0,0],'skill');
 assert.equal(self.score,1);
 assert.equal(self.struck,0)
}
// Photo positions matter more than a precisely timed pose. A newcomer who
// steers into the frame still gets four points without ever finding Pose.
for(const pose of [false,true]){
 const s=room(7,2),w=s.world;
 tick(s,3300);
 const [{x,z}]=w.items;
 place(w.b[0],x,z,{started:true});
 place(w.b[1],x+1.55,z,{started:true});
 if(pose)C.drive(w,1,[0,0],'skill');
 tick(s,1200);
 assert.deepEqual(w.photo.gains,[5,pose?5:4]);
 assert.deepEqual(w.photo.winners,[0,1])
}
// Only a deliberate nudge enables follow. A second steering input overrides
// it, and releasing steers back toward a toy. The descent still allows Dash.
for(const n of [2,4,7,12]){
 const s=room(8,n),w=s.world,k=w.lead,j=(k+1)%n,p=w.b[k],toy=w.b[j];
 const forecast=C.motion(),before=JSON.stringify(w);
 forecast.accept({...s,me:k,now:w.at},w.at,50,false);
 forecast.input(w.at+10,[1,0],1);
 forecast.frame(w.at+200);
 assert.equal(JSON.stringify(w),before);
 tick(s,300);
 assert.equal(Math.hypot(p.x,p.z),0);
 for(let i=0;i<n;i++)if(i!==k)place(w.b[i],-4.5+(i%4),-2.9+Math.floor(i/4)*1.1);
 place(toy,2,0);
 C.drive(w,k,[1,0]);tick(s,150);
 C.drive(w,k,[0,0]);tick(s,400);
 assert.equal(C.clawTarget(w,true),j);
 const tracked=p.x;
 C.drive(w,k,[-1,0]);tick(s,100);
 assert.ok(p.x<tracked);
 C.drive(w,k,[0,0]);tick(s,300);
 assert.equal(C.clawTarget(w,true),j);
 C.drive(w,k,[0,0],'skill');tick(s,300);
 C.drive(w,j,[0,0],'skill');tick(s,500);
 assert.equal(w.claw.misses,1);
 assert.equal(w.claw.caught,-1);
 tick(s,C.clawTiming.result);
 assert.equal(w.claw.round,2);
 assert.ok(!w.claw.follow)
}
// A vacuum hit spills two socks. The other hazards do not take points.
// Each grants a short shield and returns control before the shield ends.
for(const g of [3,9,10]){
 const s=room(g,2),w=s.world,p=w.b[0];
 if(g===3)w.items=[];
 else if(g===9)w.items=w.items.filter(a=>a.kind==='rock');
 else w.items=w.items.slice(0,1);
 tick(s,g===9?w.rocksAt*1000-50:2000);
 const {x,z}=g===3?{x:1.7,z:0}:w.items[0];
 place(p,x,z,{safe:0,score:6});
 tick(s);
 assert.equal(p.score,g===10?4:6);
 assert.ok(p.hit&&p.dizzy&&p.safe>w.t+1.5,'Shield failed in game '+g);
 const safe=p.safe;
 tick(s,450);
 assert.ok(!p.dizzy&&!p.hit);
 assert.equal(p.safe,safe);
 assert.equal(p.score,g===10?4:6)
}
// A dropped sock is a real, single-use pickup for either player. Check
// timing, wall landings, empty pockets, rejoin and simultaneous recovery.
for(const purse of [0,1,2,7])for(const [x,z] of [[0,0],[4.15,3.1],[-4.15,-3.1]]){
 const s=room(10,2),w=s.world,[p,q]=w.b;
 w.items.length=1;tick(s,1850);
 Object.assign(w.items[0],{x,z});
 w.lock={fromX:x,fromZ:z,x:1,z:2,launch:3,end:4};
 place(p,x,z,{started:true,safe:0,score:purse});
 place(q,-3,2.8,{started:true,safe:6});
 tick(s);
 const lost=Math.min(2,purse),loose=w.items.slice(1);
 assert.equal(p.score,purse-lost);
 assert.equal(loose.length,lost);
 if(lost)assert.ok(p.tag.includes('−'+lost));
 for(const sock of loose){
  assert.equal(sock.kind,'sock');
  assert.deepEqual([sock.fromX,sock.fromZ],[x,z]);
  assert.ok(Math.abs(sock.x)<=4.4&&Math.abs(sock.z)<=3.2);
  assert.ok(Math.hypot(sock.x-x,sock.z-z)>1.1&&sock.expires>sock.readyAt)
 }
 tick(s,300);
 assert.equal(p.score,purse-lost);
 assert.equal(w.items.length,lost+1);
 if(lost)place(p,loose[0].x,loose[0].z);
 if(lost===2)place(q,loose[1].x,loose[1].z);
 tick(s);
 assert.equal(p.score+q.score,purse-lost,'no midair catches');
 const copy=JSON.parse(JSON.stringify(s));
 tick(s);tick(copy);
 assert.deepEqual(copy.world,w);
 assert.equal(w.items.length,1);
 assert.equal(q.score,Number(lost===2));
 if(lost===2){
  assert.equal(q.snagFrom,0);assert.equal(q.snagAt,p.snaggedAt);
  assert.equal(q.flash,'Snag +1')
 }else assert.equal(q.snagAt,undefined);
 assert.equal(p.snagAt,undefined);
 assert.equal(p.score+q.score,purse);
 tick(s,100);
 assert.equal(p.score+q.score,purse)
}
// The launch immunity from a successful jump prevents a spill on landing.
{
 const s=room(10,2),w=s.world,p=w.b[0];
 w.items.length=1;tick(s,1800);
 w.lock={fromX:0,fromZ:0,x:4,z:0,launch:3,end:4};
 place(p,0,0,{score:5,started:true,safe:0});place(w.b[1],-4,3);
 C.drive(w,0,[0,0],'skill');tick(s,900);
 assert.equal(p.score,8);assert.ok(!p.air&&p.safe>w.t);
 assert.equal(p.spilledAt,undefined);
 assert.equal(w.items.length,4)
}
// Closing in on a target after a dry spell is enough. A stationary player
// at the same distance cannot farm it. Closer players retain priority.
for(const g of [3,6,10]){
 for(const moving of [false,true]){
  const s=room(g,2),w=s.world,[p,q]=w.b;
  for(let i=0;i<5;i++)tick(s,1000);
  place(p,0,0,{safe:10,dizzy:0,hit:0,lastPickup:0,lastStar:0,score:0});
  place(q,-2.6,0);
  const offset=g===10?1:0;
  w.items=w.items.slice(0,offset);
  w.items.push({x:.95,z:0,kind:g===10?'sock':'star'});
  C.drive(w,0,moving?[.25,0]:[0,0]);
  tick(s);
  assert.equal(p.score,moving?(g===3?3:1):0,'Pickup in game '+g)
 }
}
console.log('Seven playgrounds passed aiming, steering recovery, shields, scoring and catch-up checks.');

// Even when aimed straight into the glass, Dash must travel along an
// available edge. In open space the toy must keep its chosen direction.
for(const [x,z] of [[4.75,0],[-4.75,0],[0,3.5],[0,-3.5],[4.75,3.5],[-4.75,-3.5]]){
 const s=room(8,2),w=s.world,k=w.lead,j=1-k,toy=w.b[j],claw=w.b[k];
 place(toy,x,z);place(claw,x*.93,z*.93);
 C.drive(w,k,[0,0],'skill');tick(s,300);
 C.drive(w,j,[Math.sign(x),Math.sign(z)],'skill');tick(s,300);
 assert.ok(Math.hypot(toy.x-x,toy.z-z)>1.4,'a blocked dash redirects along the cabinet');
 assert.ok(Math.abs(toy.x)<=4.75&&Math.abs(toy.z)<=3.5);
 assert.ok(toy.wait>1)
}
{
 const s=room(8,2),w=s.world,j=1-w.lead,toy=w.b[j];
 place(toy,0,0);
 C.drive(w,j,[0,-1],'skill');tick(s,300);
 assert.equal(toy.x,0);assert.ok(toy.z<-2)
}
console.log('Clawfather toy dash redirects at all cabinet edges and respects open steering.');
