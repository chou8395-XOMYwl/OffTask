import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
const room=(game,n)=>{
 const s={people:Array.from({length:n},(_,char)=>({name:'Friend'+char,char})),input:{}};
 C.lobby(s,20000);
 assert.ok(C.intro(s,game,20000));
 C.update(s,s.until);assert.equal(s.phase,'action');
 const w=s.world,b=w.b[w.lead],others=w.b.filter(p=>p!==b);
 assert.equal(b.team,0);assert.ok(others.every(p=>p.team===1));
 const q=w.play,drive=(p,x=0,z=0,skill=true)=>C.drive(w,w.b.indexOf(p),[x,z],skill?'skill':null);
 const at=t=>C.tick(s,w.born+Math.round(t*1000));
 return {s,w,b,others,q,drive,at}
};
for(let n=2;n<=12;n++){
 // The same timing saves every seat. Crossing the ring twice never double counts.
 {
  const {s,w,b,others,q,drive,at}=room(35,n);
  assert.equal(q.need,Math.ceil((n-1)/5));
  drive(b);assert.equal(q.stage,'windup');
  const launch=q.launch;
  drive(b);assert.equal(q.launch,launch);
  at(.95);others.forEach(p=>drive(p));at(1.7);
  assert.ok(others.every(p=>p.pass===1));assert.deepEqual(q.scores,[0,1]);
  at(3.8);assert.deepEqual(q.scores,[0,1]);
  at(4);drive(b);at(5.8);assert.deepEqual(q.scores,[1,1]);
  assert.ok(others.every(p=>p.pass===-1));
  C.update(s,s.until);
  assert.equal(s.phase,'done');assert.deepEqual(q.scores,[1,1],'The other seven waves had no inputs');
  assert.deepEqual(s.teamResult.values,q.scores)
 }
 {
  const {s,w,b,others,q,drive,at}=room(36,n);
  assert.equal(q.need,Math.ceil((n-1)/4));
  // A protected dash clears a crowd. Repeated skill input can't extend it.
  at(.5);others.forEach(p=>{p.x=b.x+.6;p.z=b.z;drive(p)});
  drive(b,1);const expiry=q.immune;at(.7);drive(b,1);assert.equal(q.immune,expiry);
  at(1.1);assert.equal(q.tags,0);
  for(let k=0;k<5;k++){drive(b,1,0,false);at(1.6+.5*k)}
  assert.equal(q.win,0);assert.deepEqual(q.scores,[1,0]);
  at(5.5);assert.equal(q.dir,-1);assert.equal(q.dodged,false);
  for(let k=0;k<q.need;k++){
   const p=others[k];p.x=b.x;p.z=b.z;drive(p);
   at(5.5+.45*(k+1));assert.equal(q.tags,k+1)
  }
  assert.equal(q.win,1);assert.deepEqual(q.scores,[1,1]);
  C.update(s,s.until);
  assert.equal(s.phase,'done');assert.deepEqual(q.scores,[1,1],'Idle rounds do not pay out');
  assert.deepEqual(s.teamResult.values,q.scores)
 }
 for(const g of [35,36]){
  const {s,w,q,at}=room(g,n);
  if(n>2)s.people[w.b.indexOf(w.b.find(p=>p.team===1))].left=true;
  at(8.5);const snap=C.snapshot(s,-1,false,w.at);
  const cfg=C.festival.games[g];
  assert.ok(cfg.hint(snap.world,-1));
  for(let i=0;i<n;i++)assert.ok(cfg.hint(snap.world,i));
  const copy=JSON.parse(JSON.stringify(s));C.update(copy,s.until);C.update(s,s.until);
  assert.deepEqual(copy.start,s.start);
  assert.deepEqual(q.scores,[0,0],'Unattended rounds remain scoreless')
 }
}
// No phantom stomp for an idle giant. A moving survivor earns the missed wave.
{
 const {w,b,others,q,drive,at}=room(35,8);
 drive(others[0],1,0,false);at(2.2);
 assert.equal(q.missed,true);assert.deepEqual(q.scores,[0,1]);
 at(4.2);drive(b);at(5.4);
 const late=others[0];
 assert.ok(q.radius>0);
 // A jumper crossing during the last two network ticks can still recover.
 late.x=q.origin.x+.1;late.z=q.origin.z+.1;
 assert.equal(late.crossed,null);
 at(5.45);assert.ok(late.crossed);drive(late);at(5.5);assert.equal(late.pass,1)
}
// Even a stationary dash goes toward the goal. The shared speed strip
// activates once per player, including guards.
{
 const {w,b,others,q,drive,at}=room(36,5);
 at(.6);drive(b);at(.85);assert.ok(b.x>-2.9);
 at(10.6);assert.ok(q.track!=null);
 for(const p of [b,others[0]]){p.x=0;p.z=q.track}
 at(10.7);assert.ok(b.zip>w.t&&others[0].zip>w.t);
 at(11.7);assert.ok(b.zip<w.t&&others[0].zip<w.t)
}
for(const g of [35,36]){
 const s={practice:true,people:[{name:'Practice',char:3}],input:{}};
 for(const boss of [0,1]){
  C.lobby(s,20000);
  assert.ok(C.intro(s,g,20000));
  assert.equal(s.lead,boss);
  assert.equal(s.people.filter(p=>p.bot).length,3);
  C.update(s,s.until);
  const w=s.world,initial=w.b.map(p=>[p.x,p.z]);
  C.tick(s,w.born+1150);
  assert.ok(w.b.slice(1).some((p,i)=>Math.hypot(p.x-initial[i+1][0],p.z-initial[i+1][1])>.2));
  C.update(s,s.until);
  assert.equal(w.play.scores.reduce((a,b)=>a+b),g===35?9:7);
  assert.deepEqual(s.teamResult.values,w.play.scores)
 }
}
// A moving giant can chase without also having to time a button press.
{
 const {q,b,drive,at}=room(35,6);
 drive(b,.5,0,false);at(2.1);assert.equal(q.stage,'windup');
 at(3.95);assert.equal(q.stage,'result');assert.equal(q.scores[0]+q.scores[1],1)
}
// One tap starts a full crossing. A heartbeat won't cancel it and an
// untouched second run remains idle.
{
 const {q,b,drive,at}=room(36,6);
 at(.6);drive(b);at(.95);drive(b,0,0,false);
 at(3.8);assert.equal(q.win,0);assert.equal(q.scores[0],1);
 at(8);assert.equal(b.x,4);assert.equal(b.guideUntil,0)
}
console.log('Jelly Quake and Crown Dash passed at 2–12 seats. Verified jump timing, dash immunity, guard tags, goal changes, timeouts, exits, bots and complete synchronized scoring.');

// The first solo race is one player against three computer guards.
// Check both no-stick timing and a runner who steers through a gap.
{
 const stats=[];
 for(const mode of ['tap','steer']){
  let scored=0,wins=0;
  for(let k=0;k<32;k++){
   const s={practice:true,people:[{name:'Rookie',char:1}],input:{}};
   C.lobby(s,10000);C.intro(s,36,10000);C.update(s,s.until);
   const w=s.world,q=w.play,b=w.b[0];
   assert.equal(w.lead,0);assert.equal(w.b.length,4);
   w.seed=1007+k*163;
   while(w.at<s.until){
    if(q.stage==='go'&&w.t-q.begin>=.75+(k%2)*.2){
     if(mode==='tap'){
      if(!q.dodged)C.drive(w,0,[0,0],'skill')
     }else if(w.t*10%1===0){
      const z=(-1)**q.num*2.7-b.z;
      const close=w.b.slice(1).some(p=>C.festival.len(p,b)<2.25);
      C.drive(w,0,[q.dir,Math.max(-.9,Math.min(.9,z))],close?'skill':null)
     }
    }
    C.tick(s,w.at+50)
   }
   scored+=q.scores[0];wins+=Number(q.scores[0]>3)
  }
  assert.ok(wins>=4&&wins<=30,mode+' should be competitive against practice guards');
  stats.push({mode,scored,wins})
 }
 console.log('Crown Dash across 32 solo races per strategy',stats)
}
// Both runners and live guards see their own prompt at close range.
{
 const {w,b,others,at}=room(36,4),g=C.festival.games[36];
 at(.55);assert.match(g.hint(w,w.lead),/Steer/);
 others[0].x=b.x+.8;others[0].z=b.z;
 assert.match(g.hint(w,w.lead),/Dash now/);
 assert.match(g.hint(w,w.b.indexOf(others[0])),/Tag now/);
}

// Mint really stops a splash, switches ends, and remains available even
// when a late, large-room ring would otherwise reach the whole board.
{
 const {w,q,b,others,drive,at}=room(35,12),game=C.festival.games[35];
 const p=others[0],i=w.b.indexOf(p);
 p.x=3.8;p.z=0;
 assert.match(game.hint(w,i),/Safe!/);
 drive(b);at(1.85);
 assert.equal(p.pass,1);
 at(4.05);assert.match(game.hint(w,i),/LEFT/);
 drive(b);at(5.9);assert.equal(p.pass,-1);
 at(32.05);p.x=4;p.z=0;drive(b);at(33.9);
 assert.ok(q.reach>6&&p.pass===1);
}
// The first waves teach Jump earlier than the last ones. A 600 ms
// player can earn points before the final sprint for safety.
for(const n of [3,7,12]){
 const {w,q,b,others,drive,at}=room(35,n),game=C.festival.games[35];
 const seen=[];
 for(let j=0;j<9;j++){
  at(j*4+.1);drive(b);
  const due=new Map();
  while(q.stage!=='result'){
   for(const p of others){
    if(!due.has(p)&&game.hint(w,w.b.indexOf(p)).startsWith('Jump now'))due.set(p,w.at+600);
    if(due.get(p)===w.at)drive(p)
   }
   at(w.t+.05)
  }
  seen.push(q.winner)
 }
 assert.equal(seen[0],1);
 assert.equal(seen[8],0);
 assert.equal(q.scores[0]+q.scores[1],9)
}
// A neutral Dash starts running immediately. The shield is spent only
// on approach and a tag started during its tail can land after expiry.
{
 const {w,q,b,others,drive,at}=room(36,6),p=others[0];
 at(.55);drive(b);at(.75);
 assert.ok(q.pending&&b.x>-4);
 assert.equal(q.immune,0);
 p.x=b.x+.8;p.z=b.z;
 at(.8);assert.ok(!q.pending&&q.immune>w.t&&p.dizzy>0);
 const until=q.immune;
 at(Math.floor((until-.08)*20)/20);
 p.x=b.x+.2;p.z=b.z;drive(p);
 at(Math.floor(until*20)/20);
 assert.equal(q.tags,0);
 at(Math.floor(until*20)/20+.05);
 assert.equal(q.tags,1);
 assert.ok(Number.isFinite(q.immune))
}

// An aimed strike can cut through the mint lane. The angle is locked
// on press and the same outline is sent to the TV and every handset.
for(const n of [2,4,7,12]){
 for(const move of ['stay','step','jump','late']){
  const {s,w,q,b,others,drive,at}=room(35,n);
  const game=C.festival.games[35],p=others[0],i=w.b.indexOf(p);
  others.forEach((v,j)=>{v.x=4-.05*j;v.z=0});
  drive(b,1,0);assert(q.stripe?.fast);
  assert.equal(q.stripe.x,1);assert.equal(q.stripe.z,0);
  assert.match(game.hint(w,i),/stripe/);
  assert.match(game.banner(w),/stripe/);
  const frozen={...q.stripe};
  at(.1);drive(b,0,1,false);at(.15);
  assert.deepEqual(q.stripe,frozen);
  for(const seat of [-1,i,w.lead])
   assert.deepEqual(C.snapshot(s,seat,false,w.at).world.play.stripe,frozen);
  if(move==='step'){
   for(const v of others)drive(v,0,1,false);
   at(.75);assert.match(game.hint(w,i),/Clear/);
  }
  if(move==='jump'){
   at(.5);for(const v of others)drive(v)
  }
  if(move==='late'){
   at(.85);assert.equal(p.pass,0);for(const v of others)drive(v)
  }
  at(1.85);
  assert.equal(q.stage,'result');
  assert.equal(q.hits,move==='stay'?n-1:0);
  assert.deepEqual(q.scores,move==='stay'?[1,0]:[0,1]);
  at(4.1);
  assert.equal(q.stripe,null);
  drive(b);assert.equal(q.stripe,null,'a neutral tap restores the ring')
 }
}
// A diagonal stripe clips to the board even in a corner, and a stationary
// player just off its edge stays clear when the giant crosses the center.
{
 const {w,q,b,others,drive,at}=room(35,3);
 b.x=-4.5;b.z=-3.28;
 at(1.1);drive(b,1,1);
 assert.equal(q.stripe.fast,false);
 const shallow=q.stripe.half*Math.SQRT2;
 others.forEach((p,i)=>{p.x=0;p.z=b.z-b.x-shallow+(i?.05:-.05)});
 const points=[];
 const ctx=new Proxy({lineTo:(x,y)=>points.push([x,y]),moveTo:(x,y)=>points.push([x,y])},{get:(o,k)=>o[k]??(()=>{})});
 C.festival.games[35].fallback(ctx,w,(x,z)=>[x,z,1]);
 assert(points.length>=6&&points.every(([x,z])=>Math.abs(x)<=4.971&&Math.abs(z)<=3.731));
 at(2.9);assert.deepEqual(others.map(p=>p.pass),[1,-1]);
 assert.equal(q.hits,1)
}

// A late fast stripe still gives every screen the same actionable
// call with at least 350 ms to spare. One jump clears the entire hit.
{
 const {w,b,others,drive,q,at}=room(35,4),game=C.festival.games[35];
 at(32.1);for(const p of others){p.x=2;p.z=0}
 drive(b,1,0);assert.equal(q.num,9);
 while(!game.banner(w).includes('Jump now')){assert.equal(q.stage,'windup');at(w.t+.05)}
 assert(q.launch-w.t>=.35-1e-6);
 for(const p of others)drive(p);
 at(33.95);assert.equal(q.hits,0);assert.equal(q.winner,1)
}
// Neutral Tag moves the guard toward the runner's lane. The stick
// overrides the guidance, including on a controller-only phone.
{
 const {w,others,b,drive,at}=room(36,4),guard=others[0];
 at(.55);guard.z=2;b.z=-2;
 drive(guard);at(.75);
 assert(guard.z<2&&guard.guideUntil>w.t);
 assert(guard.wait<.4);
 drive(guard,0,1,false);at(.85);
 assert.equal(guard.guideUntil,0)
}

// Rehearsal teaches aim without locking the player into a stripe. A turn
// of the stick updates the count. Releasing restores the ordinary ring.
{
 const {s,w,b,drive,q,others}=room(35,4),g=C.festival.games[35];
 assert.match(g.hint(w,w.lead),/stick/);assert.match(g.hint(w,-1),/stick/);
 others.forEach((p,i)=>Object.assign(p,{x:3,z:i-1}));
 drive(b,1,0,false);
 assert.match(g.hint(C.snapshot(s,w.lead,true,w.at).world,w.lead),/3 in your stripe/);
 assert.equal(g.inRange(w,w.lead),true);
 drive(b,0,1,false);assert.match(g.hint(w,w.lead),/0 lined up/);
 assert.equal(g.inRange(w,w.lead),false);
 assert.equal(q.stage,'chase');assert.equal(q.stripe,null);
 drive(b);assert.equal(q.stripe,null);assert.equal(q.stage,'windup')
}
// The opening adjustment applies only to three guards and the first run.
for(const n of [2,4,8,12]){
 const {q,at}=room(36,n),first=q.range;
 at(5.05);const later=q.range;
 assert.ok(Math.abs(later-first-(n===4?.15:0))<1e-9);
 at(10.05);assert.equal(q.range,later)
}

// A green prompt means the guard can reach the crown now. Do not
// advertise a second dash on the runner or a tag through the shield.
{
 const {w,q,b,others,drive,at}=room(36,4),g=C.festival.games[36];
 const p=others[0],i=w.b.indexOf(p);
 assert.equal(g.inRange(w,i),false);
 at(.55);p.x=b.x+.8;p.z=b.z;
 assert(g.inRange(w,i)&&g.inRange(w,w.lead));
 p.x=b.x+q.range+.001;assert.equal(g.inRange(w,i),false);
 p.x=b.x+.8;drive(b,1);
 assert(q.immune>w.t);
 assert(!g.inRange(w,i)&&!g.inRange(w,w.lead))
}
