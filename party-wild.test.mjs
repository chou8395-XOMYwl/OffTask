import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
import './public/party-guide.js';
const C=globalThis.PartyCore;
const room=(game,n=4,extra={})=>{
 const s={people:Array.from({length:n},(_,char)=>({char})),...extra};
 C.world(s,game,50000);
 return s
};
const tick=(s,ms=50)=>C.tick(s,s.world.at+ms);
const place=(p,x,z,extra={})=>Object.assign(p,{x,z,vx:0,vz:0,mx:0,mz:0},extra);
const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const input=(s,j,v=[0,0])=>C.drive(s.world,j,v,'skill');
// The stripe pays a flat bonus on a full cart. Empty and partial carts rebound safely.
for(const bag of [0,1,2,3,4,5,7]){
 const s=room(0),w=s.world,p=w.b[0];
 w.items=[];place(p,-4,-3,{bag,started:true});tick(s,400);
 assert.equal(p.score,bag>=3?3:0);assert.ok(p.z>-2);
 assert.equal(p.bag,bag>=3?0:bag)
}
// A single launch through a narrow opening counts both opponents, once each.
// Browser playback, JSON round trip and authoritative result must agree.
{
 const board=[[-2,0],[.5,.8],[.5,-.8]].map(([x,z])=>({x,z,score:0}));
 const moves=[[1,0],[0,0],[0,0]];
 const replay=C.simulate(1,1,board,moves,true);
 const result=C.simulate(1,1,JSON.parse(JSON.stringify(board)),moves);
 assert.equal(replay.frames.at(-1).b[0].combo,2);
 assert.equal(replay.end[0].score,3);
 assert.deepEqual(replay.end,result.end);
 assert.deepEqual(board.map(p=>p.score),[0,0,0])
}
// Grounded rivals are bobbled on landing. Synchronized jumpers stay in place.
for(const hop of [false,true]){
 const s=room(3),[p,q]=s.world.b;
 place(p,0,0);place(q,1,0);input(s,0);if(hop)input(s,1);
 tick(s,850);
 assert.ok(p.landAt>0);assert.equal(!!q.brace,!hop);
 assert.equal(near(p,q)>1.02,!hop)
}
// Escort a bag carrier through a scrum. Dings don't stack into a permanent shield.
{
 const s=room(4,5,{lead:4}),[p,q,r,far,boss]=s.world.b;
 place(p,-1,0);place(q,0,0,{bag:1});place(r,0,1);place(far,3,3,{bag:1});place(boss,.6,0);
 input(s,0);assert.ok(q.guard);assert.ok(!far.guard);
 tick(s,100);const left=q.guard;input(s,2);assert.equal(q.guard,left);assert.equal(q.bag,1)
}
// Any sprint press works, regardless of the saved meter on an old board.
for(const risk of [.5,.73]){
 const s=room(5,2),p=s.world.b[0];
 place(p,0,0,{tilt:risk});input(s,0,[1,0]);tick(s,250);
 assert.equal(p.tilt,0);assert.ok(p.boost);assert.ok(p.x>1.2);
 tick(s,500);assert.ok(!p.boost)
}
// One point per successful swing. No score loss or immediate repeat hit.
{
 const s=room(6),[p,q,r,z]=s.world.b;
 place(p,0,0);place(q,1,0,{score:3});place(r,0,1.5,{score:3});place(z,2.2,0);
 input(s,0);assert.ok(q.vx>0&&r.vz>0);
 assert.deepEqual([p.score,q.score,r.score],[1,3,3]);assert.equal(p.struck,2);
 input(s,3);assert.equal(q.score,3);assert.equal(z.score,0)
}
// A pose can shove across the outer half of the ring. A second simultaneous
// pose cannot launch the same victim a second time.
{
 const s=room(7),[p,q,r]=s.world.b;
 place(p,0,0);place(q,1.37,0);place(r,1.37,1);input(s,0);
 const vel=q.vx;assert.ok(vel>0);input(s,2);assert.equal(q.vx,vel);assert.equal(q.vz,0)
}
// Losing a grab widens the next ring. A catch shrinks it again.
for(const n of [4,8,12]){
 const s=room(8,n),w=s.world,r=w.claw.radius,k=w.lead;
 const grab=()=>{input(s,k);tick(s,C.clawTiming.drop+C.clawTiming.result)};
 grab();assert.ok(w.claw.radius>r);assert.equal(w.claw.misses,1);
 place(w.b[(k+1)%n],.6,0);grab();
 assert.equal(w.claw.catches,1);assert.equal(w.claw.radius,r)
}
// CPU seats never take a multiplayer turn. Solo players can try either role.
{
 const s=room(8,4,{people:[{},{},{},{bot:true}]}),roles=[s.world.lead];
 for(let j=0;j<2;j++)roles.push(C.world(s,8,50000+j).lead);
 assert.deepEqual(roles.sort(),[0,1,2]);
 const solo=room(8,4,{people:[{},{bot:true},{bot:true},{bot:true}],practice:true});
 assert.equal(solo.world.lead,0);
 assert.equal(C.world(solo,8,55000).lead,1);
 assert.equal(C.world(solo,8,88000).lead,0)
}
// Reach gold before it lands. A well-timed Chomp can reach a star
// beyond the circle. Rocks have their own earlier beat and safe recovery.
for(const range of [.7,1.5,1.95])for(const bite of [false,true]){
 const s=room(9,1),w=s.world,p=w.b[0];
 w.items=[{kind:'meteor',x:0,z:0},{kind:'rock',x:-1.5,z:0}];
 place(p,-1.5,0,{started:true});tick(s,100);
 assert.match(C.meteorHint(w,0),/pink/);
 tick(s,2600);assert.ok(p.dizzy);assert.equal(p.score,0);
 tick(s,450);assert.equal(p.dizzy,0);
 place(p,range,0);if(bite)input(s,0);
 tick(s,300);assert.equal(p.score,0);
 tick(s);assert.equal(p.score,range<=(bite?C.chompRange:C.catchRange)?2:0);
 assert.ok(w.meteorDone);assert.equal(C.meteorTarget(w,p),null)
}
// A long poll must not lose a shower. Each player can only eat one
// star per wave, and one star can only go to a single active player.
for(const n of [1,2,4,8,12]){
 const s=room(9,n),w=s.world;
 const replay=JSON.parse(JSON.stringify(s));tick(replay,30000);
 for(let i=1;i<=9;i++){
  assert.equal(w.shower,i);assert.ok(w.rocksAt<w.meteorAt);
  assert.ok(w.items.some(a=>a.kind==='rock'));
  const stars=w.items.filter(a=>a.kind==='meteor');
  assert.equal(stars.length,n===2&&i>=3&&i%2?1:Math.max(2,Math.ceil(n*.65)));
  for(const p of w.b)assert.ok(C.meteorTarget(w,p));
  tick(s,Math.round((w.skyNext-w.t)*1000))
 }
 assert.equal(w.shower,9);assert.ok(w.meteorDone);
 assert.deepEqual(w,replay.world)
}
for(const seat of [0,1]){
 const s=room(9,2),w=s.world;
 tick(s,3300);w.items=[{kind:'meteor',x:0,z:0}];
 place(w.b[seat],.4,0,{started:true});
 place(w.b[1-seat],-.53,0,{started:true});
 input(s,seat);input(s,1-seat);tick(s,200);
 assert.equal(w.b[seat].score,2);assert.equal(w.b[1-seat].score,0)
}
// A joint jump awards both players but releases one spill. Bonus
// socks expire rather than multiplying after every pickup.
{
 const s=room(10,2),w=s.world;
 w.items.length=1;
 place(w.b[0],-.37,0);place(w.b[1],.37,0);
 input(s,0);input(s,1);tick(s);
 assert.deepEqual(w.b.map(p=>p.score),[3,3]);assert.equal(w.items.length,4);
 const [bot,sock]=w.items;
 place(w.b[0],sock.x,sock.z);tick(s,300);
 assert.equal(w.b[0].score,4);assert.equal(w.items.length,3);
 tick(s,2450);assert.deepEqual(w.items,[bot])
}
// One leap per revolution, even while the bar is under the player
// for multiple ticks. Missing a jump never deletes earlier points.
for(const [at,score] of [[0,0],[1450,1],[1900,3]]){
 const s=room(3,1),w=s.world,p=w.b[0];
 w.items=[];place(p,2,.18,{started:true});
 if(at){tick(s,at);assert.equal(C.leapCue(w,p),score===3);input(s,0)}
 tick(s,2150-at);assert.equal(p.score,score);assert.equal(!!p.safe,!at);
 tick(s,150);assert.equal(p.score,score)
}
// Stick releases sent by the phone cannot cut a neutral cart launch
// short. Steering manually takes over without waiting for the next tap.
{
 const s=room(0,1),w=s.world,p=w.b[0];
 place(p,-2,0);w.items=[{kind:'apple',x:.5,z:0}];
 input(s,0);C.drive(w,0,[0,0]);tick(s,300);assert.equal(p.score,1);
 C.drive(w,0,[0,-1]);tick(s,100);assert.ok(p.vz<-3)
}
// A player who enters the mallet ring during the downswing can be hit,
// but the remainder of the same animation can't award a second point.
for(const early of [false,true]){
 const s=room(6,3),w=s.world,[p,q,r]=w.b;w.items=[];
 place(p,0,0);place(q,2.1,0);place(r,-3,2);
 input(s,0);if(!early)tick(s,200);
 C.drive(w,1,[-1,0]);tick(s,150);
 assert.equal(p.score,early?1:0);assert.equal(!!q.air,early);
 place(r,0,-1.1);tick(s);assert.equal(p.score,early?1:0)
}
// A charge freezes the target on the ground, giving time to sidestep.
// Serialization or a missed poll must not cause an unannounced retarget.
{
 const s=room(10),w=s.world;
 tick(s,2000);tick(s,1000);
 const q=w.lock,bot=w.items[0],target=w.b[w.lastTarget];
 assert.ok(q&&q.launch-q.start>=.85);
 const other=JSON.parse(JSON.stringify(s));
 place(target,0,-3);
 tick(s,550);tick(other,550);
 assert.equal(bot.x,q.fromX);assert.equal(bot.z,q.fromZ);
 tick(s,750);tick(other,750);assert.deepEqual(bot,other.world.items[0]);assert.deepEqual(w.lock,q);
 assert.ok(bot.x!==q.fromX||bot.z!==q.fromZ);
 assert.ok(C.vacuumWarning(w,bot))
}
// A clean gate boost triggers turbo once. On release, the kart drives itself.
for(const [track,{gates}] of C.tracks.entries()){
 const s=room(13),w=s.world,p=w.b[0];w.track=track;
 const end=gates[0];place(p,end.x-1.27,end.z,{launch:1});input(s,0);
 tick(s,100);assert.equal(p.next,1);assert.equal(p.flash,'Turbo!');assert.ok(p.turbo>0);
 C.drive(w,0,[0,0]);tick(s,300);assert.ok(Math.hypot(p.vx,p.vz)>2);assert.equal(p.timedGate,-1);
 assert.ok(gates.every(q=>C.onRoad(q,gates)))
}
// Complete every real-time action game in every room size. Human-style input
// at 200ms intervals, including a serialized join part way through each match.
let games=0;
for(let n=2;n<=12;n++)for(const game of [0,3,4,5,6,7,8,9,10,13]){
 let s=room(game,n),warning=0,locks=0;
 for(let j=0;j<150;j++){
  const w=s.world;
  for(const [i,p] of w.b.entries()){
   const goal=game===13?C.raceGates(w)[p.next]:game===5?w.items[p.table]:null;
   const angle=2.26*i+Math.floor(j/5)*.89;
   const v=goal?[goal.x-p.x,goal.z-p.z]:[Math.cos(angle),Math.sin(angle)];
   const danger=game===10&&C.vacuumWarning(w,p);
   C.drive(w,i,v,(game===5?p.wait<=0:game===10?danger:(i+j)%4===0)?'skill':null);
   if(danger)warning++
  }
  const oldLock=w.lock;
  tick(s,200);
  if(w.lock&&!oldLock)locks++;
  assert.ok(w.b.every(p=>Number.isFinite(p.x+p.z+p.vx+p.vz+p.score)&&p.score>=0));
  if(j===47)s=JSON.parse(JSON.stringify(s));
  if(w.claw?.phase==='done')break
 }
 if(game===10)assert.ok(locks>=4&&warning>0);
 if(game===5)assert.ok(s.world.b.every(p=>p.served>0));
 if(game===13)assert.ok(s.world.b.every(p=>p.laps>0));
 games++
}
console.log('Wild rounds passed',games,'simulated action games plus ricochets, team help, pose protection, chase warnings, gate-assist and comeback checks.');

// The blade starts in a clear gap, and every room gets enough time to react.
for(let n=2;n<=12;n++){
 const s=room(3,n),w=s.world;
 tick(s,2050);
 assert(w.b.every(p=>!p.firstLoss&&!p.safe),'the starting bar caught seat '+n)
}
{
 const s=room(10,2),w=s.world;
 w.t=3.65;const vacuum=w.items[0];
 Object.assign(vacuum,{x:0,z:0});
 w.lock={fromX:0,fromZ:0,x:3,z:0,launch:4,end:4.4};
 assert(!C.vacuumWarning(w,{x:-1.86,z:0}));
 assert(C.vacuumWarning(w,{x:2,z:0}))
}

// Clear the hazard and use that same jump to send TWO rivals flying.
// A miss or a blocked landing awards nothing, even after reconnecting.
for(const game of [3,10])for(const clear of [false,true])for(const block of [false,true]){
 const s=room(game,3),w=s.world,[p,q,r]=w.b;
 place(p,2,.18,{started:true});place(q,-3,1.1);place(r,-3,-1.1);
 if(game===3){w.items=[];if(clear)tick(s,1900)}
 else{
  w.items.length=1;
  place(w.items[0],clear?2:-4,0)
 }
 input(s,0);tick(s,750);
 assert.equal(C.chargedLanding(w,p),clear);
 // Prevent extra pickup points and isolate the last landing tick.
 if(game===10){w.items.length=1;place(w.items[0],-3,-2)}
 for(const [b,x] of [[q,.99],[r,-.99]])place(b,p.x+x,p.z,{brace:block?w.t+1:0});
 const replay=JSON.parse(JSON.stringify(s)),before=p.score;
 tick(s);tick(replay);
 assert.equal(p.score,before+Number(clear&&!block));
 assert.equal(p.comboAt===w.t,clear&&!block);
 assert.equal(q.shoveBy===0,!block);assert.equal(r.shoveBy===0,!block);
 assert.deepEqual(replay.world.b.map(p=>p.score),w.b.map(p=>p.score));
 tick(s,250);input(s,0);
 assert.equal(C.chargedLanding(w,p),false,'a later jump does not inherit a cleared hazard')
}
console.log('Landing combos passed real hazard clears, contested landings, immunity and serialized replay.');
