import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {api} from './worker/server.mjs';
import {DatabaseSync} from 'node:sqlite';
import './public/party-summit.js';
import './public/party-motion.js';

const C=globalThis.PartyCore,F=C.festival,g=49,def=F.games[g];
function room(n,bots=false,seed=49){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+char,bot:bots})),input:{}};
 const w=C.world(s,g,10000);w.seed=seed;F.start(s,w);
 return s
}
const drive=(s,i,v,b)=>C.drive(s.world,i,v,b==null?null:'skill',undefined,b);
const tick=(s,d=50)=>C.tick(s,s.world.at+d);
const count=w=>w.play.tiles.filter(Boolean).length;
const lit=(w,i)=>def.labels(w,i)[0]==='Jump!';
function race(s){
 while(['build','ready'].includes(s.world.play.mode))tick(s);
 assert.equal(s.world.play.mode,'race')
}
assert.equal(def.seconds,48);
assert.deepEqual(def.controls,['Cycle','Place']);
assert.equal(def.stick,true);

// One screen-space up press moves the ghost and the piece to a
// higher socket. The trigger stays in that column after building.
{
 const s=room(2),w=s.world,p=w.b[0];
 p.x=-1.1;p.z=1.62;
 const low=def.scenePose(w,p,0,0);
 drive(s,0,[0,-1]);tick(s,250);
 const high=def.scenePose(w,p,0,0);
 assert(high.y>low.y+.5&&high.x===low.x);
 drive(s,0,[0,0],1);
 const level=def.padY(w,p.pad),pad=p.pad;
 assert.equal(high.y,level+.09);
 race(s);
 assert.equal(def.padY(w,pad),level);
 assert.equal(w.play.tiles[pad].owner,0)
}
// Everyone uses the same collision plane. Spread the twelve ready
// mascots visually, without shifting takeoff or introducing blind lanes.
{
 const s=room(12),w=s.world;
 race(s);
 const surfaces=def.surfaces(w);
 assert.equal(new Set(surfaces.map(t=>t.y)).size,5);
 assert(surfaces.every((t,j)=>t.x===w.play.ledges[j]&&t.width>=1.3));
 for(const me of [-1,0,11]){
  const ready=w.b.map((p,i)=>def.scenePose(w,p,i,me));
  assert.equal(new Set(ready.map(p=>p.x+','+p.y)).size,12);
  assert(ready.every(p=>p.x>=-5&&p.x<=-3.7&&p.scale>0&&p.y>=surfaces[0].y));
  if(me>=0)assert(ready.every(p=>p.z<=ready[me].z))
 }
 const vectors=[[1,0],[.62,.78],[.74,-.95]];
 for(let j=0;j<4;j++){
  for(let i=0;i<12;i++)drive(s,i,vectors[i%3],0);
  tick(s,300);
  assert(w.b.every(p=>p.z===0&&p.x===w.b[0].x&&p.stageY>Math.max(surfaces[j].y,surfaces[j+1].y)));
  tick(s,250);
  assert(w.b.every(p=>p.stageY===surfaces[j+1].y));
  tick(s,100)
 }
 assert(w.b.every(p=>p.arrived&&p.score===8))
}
// Two traps at the same horizontal position hit only feet at their
// own height. A falling player can land on a newly built lower route.
{
 const s=room(4),w=s.world,a=w.play;
 race(s);
 a.tiles[3]={k:7,owner:0,born:0,victims:0};
 a.tiles[10]={k:1,owner:1,born:0,victims:0};
 const [low,high]=[w.b[2],w.b[3]];
 Object.assign(low,{x:0,stageY:def.padY(w,10)});
 Object.assign(high,{x:0,stageY:def.padY(w,3)});
 tick(s);
 assert(low.dizzy>0&&!low.slow&&!high.dizzy&&high.slow>0);
 assert.equal(a.tiles[3].victims,1<<3);
 assert.equal(a.tiles[10].victims,1<<2);
 const p=w.b[0];
 a.tiles[35]={k:4,owner:1,born:0,victims:0};
 Object.assign(p,{x:-3.3,drop:w.t,fallY:p.stageY});
 tick(s,250);
 assert.equal(p.stageY,def.padY(w,35));
 assert.equal(p.drop,0);assert.equal(p.lastPad,35);
 assert.equal(a.tiles[35].used,true)
}

// A short conveyor used to fling a cue-following player off the edge
// before their 300 ms reaction could register. The new lip catch also
// works on moving lifts. Ignoring the cue still leads to a fall.
for(const kind of [2,4,5])for(const reacts of [false,true]){
 const s=room(3),w=s.world;
 race(s);
 const p=w.b[0];
 w.play.tiles[17]={k:kind,born:0,owner:2,victims:0};
 Object.assign(p,{x:-.20,stageY:def.padY(w,17)});
 drive(s,0,[1,0]);tick(s);
 assert(lit(w,0));tick(s,300);
 assert(lit(w,0)&&!p.drop&&p.stageY===def.padY(w,17));
 if(reacts)drive(s,0,[1,0],0);
 for(let t=0;t<11;t++){drive(s,0,[1,0]);tick(s)}
 if(reacts)assert(!p.drop&&p.stageY===def.surfaces(w)[3].y);
 else assert(p.drop)
}

// Starter sockets stay spread across the horizon at TV-sized counts.
for(const n of [2,4,12])for(let seed=0;seed<42;seed++){
 const w=room(n,false,seed).world;
 const coords=w.b.map((p,i)=>def.scenePose(w,p,i,-1));
 assert.equal(new Set(coords.map(({x,y})=>x+','+y)).size,n);
 assert(Math.max(...coords.map(p=>p.x))-Math.min(...coords.map(p=>p.x))>=3.2);
 if(n===12)assert(new Set(coords.map(p=>p.x)).size>=4)
}

// Each seat can start with either tool, and the opener is distributed
// across seats even when builds start from the same public round count.
for(const n of [4,12]){
 const starts=Array(n).fill(0);
 for(let seed=1;seed<=96;seed++){
  const w=room(n,false,seed).world;
  const copy=room(n,false,seed).world;
  assert.deepEqual(w.b.map(p=>[p.x,p.z,p.tool]),copy.b.map(p=>[p.x,p.z,p.tool]));
  w.b.forEach((p,i)=>starts[i]+=p.tool)
 }
 assert(starts.every(k=>k>25&&k<71))
}
// Two builders can try the exact same socket. Both keep a unique pad.
// Undo never removes a rival's or a previous race's construction.
for(let n=1;n<=12;n++){
 const s=room(n),w=s.world,a=w.play;
 for(let r=1;r<=3;r++){
  assert.equal(a.round,r);
  const old=structuredClone(a.tiles);
  w.b.forEach(p=>{p.x=-1.1;p.z=.54});
  for(let i=0;i<n;i++)assert(drive(s,i,[0,0],1));
  assert.equal(count(w),n*r);
  assert.equal(new Set(w.b.map(p=>p.pad)).size,n);
  assert.deepEqual(def.labels(w,0),['Placed','Undo']);
  tick(s,150);
  const p=w.b[0],start=p.tool;
  drive(s,0,[0,0],1);assert.equal(count(w),n*r-1);
  tick(s,150);drive(s,0,[0,0],0);assert.equal(p.tool,(start+1)%3);
  tick(s,150);drive(s,0,[0,0],1);
  assert.equal(count(w),n*r);
  old.forEach((v,j)=>{if(v)assert.deepEqual(a.tiles[j],v)});
  race(s);assert.deepEqual(def.labels(w,0),['Jump!','Dash']);
  tick(s,8500);assert.equal(a.mode,'result');
  tick(s,750)
 }
 assert(w.play.finished&&w.t<=48);
 assert(w.b.every(p=>p.score===0));
 const idle=room(n);tick(idle,48000);
 assert.equal(count(idle.world),0);
 assert(idle.world.b.every(p=>!p.started&&!p.score));
 assert(idle.world.play.finished)
}
// A well-timed jump at each edge always clears the bare board. Blindly
// spamming the neutral button can recover but cannot win the speed race.
{
 const s=room(3),w=s.world;
 race(s);
 for(let j=0;j<170&&w.play.mode==='race';j++){
  for(let i=0;i<2;i++){
   const p=w.b[i];
   drive(s,i,[1,0],lit(w,i)?0:null)
  }
  if(j%3===0)drive(s,2,[0,0],0);
  tick(s)
 }
 assert(w.b.every(p=>p.arrived));
 assert.deepEqual(w.b.map(p=>p.score),[8,8,5]);
 assert.equal(w.play.arrived,3);
 assert(w.play.first-w.play.go<3.2);
 assert(w.t-w.play.first>1)
}
// A delayed input from the last safe patch of a platform can arrive
// just after falling begins. A tap from inside the pit cannot climb out.
for(const lag of [0,50,150,310]){
 const s=room(2),w=s.world,p=w.b[0];
 race(s);
 drive(s,0,[1,0]);
 for(let n=0;!p.drop&&n<19;n++)tick(s);
 assert(p.drop);
 C.drive(w,0,[1,0],'skill',w.t*1000-lag,0);
 assert.equal(p.jump!==null,lag===150)
}
// Trap points are awarded once per opponent and capped per builder.
// A dash can deliberately pass the same trap without a penalty.
{
 const s=room(5),w=s.world,a=w.play;
 race(s);
 a.tiles[10]={k:1,owner:0,born:0,victims:0};
 for(const [i,p] of w.b.entries()){p.x=0;p.stageY=def.padY(w,10);p.z=i-2}
 drive(s,4,[1,0],1);tick(s);
 assert.equal(w.b[0].trapPoints,2);
 assert.equal(w.b[4].dodgedAt,w.t);
 assert(w.b[4].dashAt>w.t&&w.b[4].dashAt-w.t<.31);
 assert(!w.b[0].dizzy&&!w.b[4].dizzy&&w.b[1].dizzy);
 assert.equal(w.b[0].score,5);
 tick(s,1000);
 w.b[0].trapPoints=0;
 Object.assign(w.b[1],{x:0,stageY:def.padY(w,10),lastPad:-1});
 tick(s);assert.equal(w.b[0].trapPoints,0);
 s.people[0].left=true;
 Object.assign(w.b[4],{x:0,stageY:def.padY(w,10),lastPad:-1});
 tick(s);assert.equal(w.b[0].trapPoints,0)
}
// Every socket type is interactive and traversable. The lift height
// agrees with the physics while a fan can displace a grounded rival.
for(let k=0;k<9;k++){
 const s=room(2),w=s.world,p=w.b[1];
 race(s);w.play.tiles[3]={k,owner:0,victims:0,born:0};
 p.x=0;p.stageY=def.padY(w,3);
 tick(s);
 if(k===0||k===6)assert(p.jump!==null);
 if(k===1)assert(p.dizzy>0);
 if(k===2)assert(p.stageY>0);
 if(k===3)assert(p.vx<0&&p.vz===0);
 if(k===4||k===5)assert(p.slide>w.t);
 if(k===7)assert(p.slow>w.t);
 if(k===8){
  const y=p.stageY;
  tick(s,250);
  assert.equal(p.stageY,y);assert.equal(p.x,0);assert.equal(p.jump,null);
  assert.equal(w.b[0].builtPoints,1)
 }
 for(let j=0;j<156&&!p.arrived;j++){
  drive(s,1,[1,0],lit(w,1)?0:null);
  tick(s)
 }
 assert(p.arrived,'piece '+k+' must be passable')
}
// Browser prediction cannot commit a piece to the live board.
{
 const s=room(4),w=s.world;
 const motion=C.motion(),view={world:w,me:0,people:s.people,now:w.at,phase:'action',game:g};
 const before=JSON.stringify(w);
 motion.accept(view,w.at,150,false);
 motion.input(w.at+10,[0,0],1,'skill',1,w.at+10);
 for(let t=10;t<610;t+=16)assert(motion.frame(w.at+t).every(p=>Number.isFinite(p.x+p.z)));
 assert.equal(JSON.stringify(w),before)
}
// A saved room must replay a jump, a trap, an active build and a finished
// race identically, even when a display misses the whole second stage.
let races=0,arrivals=0;
for(let n of [1,2,3,4,7,12])for(let trial=1;trial<=3;trial++){
 const s=room(n,true,trial*141),w=s.world;
 tick(s,500+trial*500);
 const other=JSON.parse(JSON.stringify(s));
 for(let ms=0;ms<48000;ms+=300)tick(s,300);
 tick(other,48000);
 assert.equal(JSON.stringify(w),JSON.stringify(other.world));
 assert.equal(count(w),3*n);assert(w.play.finished);
 assert(w.b.every(p=>Number.isInteger(p.score)&&p.score>=0&&p.score<=36));
 races+=n;arrivals+=w.b.filter(p=>p.score>=5).length
}
assert(arrivals>races*.84);


// The 300 ms cue-following player previously fell at the very first gap.
// Move a full field through every route, including a deliberately slow reaction.
{
 const paths=new Set();
 for(let seed=2;seed<8;seed++){
  const s=room(5,false,seed),w=s.world;
  for(let round=0;round<3;round++){
   race(s);
   paths.add(w.play.ledges.join(','));
   const due=w.b.map(()=>0);
   for(let n=0;n<170&&w.play.mode==='race';n++){
    for(let i=0;i<5;i++){
     if(lit(w,i)&&!due[i])due[i]=n+6+i;
     drive(s,i,[1,0],due[i]===n?0:null);
     if(due[i]===n)due[i]=0
    }
    tick(s);
    assert(w.b.every(p=>!p.drop))
   }
   assert.equal(w.play.arrived,5);
   tick(s,750)
  }
 }
 assert(paths.size>=3,'course should include different gap layouts');
}
// Regression for the playtest strategy of skipping every build and
// pressing Jump five times a second while holding right.
{
 let wins=0;
 for(let seed=1;seed<=16;seed++){
  const s=room(4,false,seed),w=s.world,a=w.play;
  s.people.slice(1).forEach(p=>p.bot=true);
  while(!a.finished&&w.t<48){
   if(a.mode==='race'&&Math.round((w.t-a.go)*1000)%200===0)drive(s,0,[1,0],0);
   tick(s)
  }
  if(w.b[0].score===Math.max(...w.b.map(p=>p.score)))wins++
 }
 assert(wins<=4,'skipping builds and mashing Jump should not outperform the CPU field')
}
// Meaningful bridge placement lets the builder skip a ledge and score once.
// A mid-air tap over a shortcut is a deliberate drop, never a heavy landing.
{
 const s=room(2),w=s.world,p=w.b[0],a=w.play;
 p.x=-3.3;p.z=-1.62;p.tool=0;
 drive(s,0,[0,0],1);race(s);
 const tile=a.tiles[7];assert.equal(tile.k,0);
 drive(s,0,[1,0],0);
 tick(s,250);
 assert.equal(def.labels(w,0)[0],'Drop!');
 drive(s,0,[1,0],0);tick(s,50);
 assert.equal(p.builtPoints,1);assert.equal(p.brake,0);
 assert.equal(tile.used,true);assert(p.jump!==null);
 tick(s,700);assert(p.x>=-.65,'spring should clear first terrace')
}
// Both simulated parties use the actual Worker to repeat the identical
// jumps, first from the host and then the guest, with opposite delays.
// The last action can arrive a quarter of a second after the first.
async function delayedFinishes(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
 const env={DB:{prepare(sql){
  const q=db.prepare(sql);
  return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
 }}};
 const real=Date.now;
 let now=real();Date.now=()=>now;
 try{
  for(const partyMode of ['couch','remote']){
   const tv=partyMode==='couch',keys=Array.from({length:5},()=>crypto.randomUUID());
   let code;
   async function send(i,action='poll',fields={}){
    const body=JSON.stringify({action,code,key:keys[i],...fields});
    const res=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
    const state=await res.json();assert.equal(res.status,200,state.error);
    return state
   }
   const profile=char=>({name:'P'+char,char,directId:crypto.randomUUID()});
   code=(await send(tv?4:0,'create',{tv,partyMode,...profile(0)})).code;
   for(let i=tv?0:1;i<4;i++)await send(i,'join',profile(i));
   async function seats(){for(const i of keys.keys())if(i!==4||tv)await send(i)}
   async function advance(to){
    assert(to>=now);
    while(to-now>3000){now+=3000;await seats()}
    now=to
   }
   const intro=await send(0,'start',{game:49,intro:true});
   await advance(intro.until);await seats();
   let s=await send(0),born=s.world.born;
   const results=[[8,8,8,8],[16,16,16,16],[24,24,24,21]];
   for(let round=1;round<=3;round++){
    assert.equal(s.world.play.mode,'build');
    const go=born+Math.round(s.world.play.end*1000)+750;
    await advance(go);await seats();s=await send(0);
    const lag=round===2?[250,150,50,0]:[0,50,150,250];
    const presses=[];
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     // On the last race seat 3 also pressed 200 ms later. Its genuine
     // deficit still counts regardless of the delay credit.
     const pressedAt=go+100+650*j+(round===3&&i===3?200:0);
     presses.push({i,when:pressedAt+lag[i],pressedAt,seq:round*100+j})
    }
    presses.sort((a,b)=>a.when-b.when);
    for(const {i,when,pressedAt,seq} of presses){
     await advance(when);
     await send(i,'drive',{phase:s.phase,turn:s.turn,vector:[1,0],seq,stage:round,mode:'race',skill:'skill',button:0,pressedAt})
    }
    await advance(go+3150);
    const host=await send(0);
    assert.deepEqual(host.world.b.map(p=>p.score),results[round-1],partyMode+' clock '+round);
    assert.equal(host.world.play.arrived,4);
    assert.deepEqual((await send(tv?4:2)).world,host.world);
    if(round<3){await advance(go+3900);s=await send(0)}
   }
  }
 }finally{Date.now=real;db.close()}
}
await delayedFinishes();

// Exercise the same 3D batches on a TV and phone and both canvas layers.
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const project=(x,z,y=0)=>[320+60*x,240+51*z-30*y,60];
for(const reduced of [false,true]){
 globalThis.matchMedia=()=>({matches:reduced});
 const root=new THREE.Group(),frame=def.art(root,sandbox.PartyArt.arenaTools);
 const s=room(12,true),w=s.world,built=root.children.length;
 for(let j=0;j<960&&!w.play.finished;j+=15){
  tick(s,750);
  const before=JSON.stringify(w);
  for(const seat of [-1,11]){
   frame(w,w.t,seat);
   def.hud(w,seat,{ctx,project,people:s.people});
   def.fallback(ctx,w,project,seat);
   assert.equal(JSON.stringify(w),before);
   assert.equal(root.children.length,built);
   root.traverse(obj=>{
    if(!obj.isInstancedMesh)return;
    assert(obj.count<=obj.instanceMatrix.count,obj.name+' exceeded capacity');
    assert(obj.instanceMatrix.array.every(Number.isFinite),obj.name+' geometry')
   });
   assert(def.banner(w)&&def.hint(w,seat))
  }
 }
}
console.log('Sabotage Summit passed 1–12 seats, 3 builds, 9 pieces, checkpoint recovery, trap limits, anti-mashing, TV/Remote photo finishes, reconnect, prediction and 3D/canvas checks.');

// An unused seat should not dictate the race duration. A runner who
// resumes during grace retains the full remaining opportunity to play.
{
 const s=room(2),w=s.world,a=w.play;
 race(s);
 for(let j=0;j<60&&!a.arrived;j++){drive(s,0,[1,0],lit(w,0)?0:null);tick(s)}
 assert.equal(a.arrived,1);
 tick(s,250);assert(a.graceEnd<a.end);assert.match(def.banner(w),/keep racing/);
 const back=structuredClone(s),limit=a.graceEnd;
 drive(back,1,[1,0],0);tick(back);assert.equal(back.world.play.graceEnd,null);
 while(w.t<limit)tick(s);
 assert.equal(a.mode,'result');assert(!w.b[1].score);
 tick(s,750);assert.equal(a.round,2);
 drive(s,0,[0,0],1);tick(s);assert(a.buildClose<a.end);
 drive(s,1,[1,0]);tick(s);assert.equal(a.buildClose,null)
}

// Every first-round loadout is safe. A local selection keeps its full
// white frame on both canvas and the shared 3D stage with 12 cursors.
{
 const s=room(12),w=s.world;
 for(const [i,p] of w.b.entries()){
  assert(p.tool===0||p.tool===1);
  assert(def.hint(w,i).startsWith(p.tool?'Bridge':'Spring'));
  Object.assign(p,{x:0,z:.54})
 }
 const options=['Spring','Bridge','Lift'],firstTool=w.b[0].tool;
 for(let k=0;k<3;k++){
  const name=options[(firstTool+k)%3];
  assert(def.hint(w,0).startsWith(name));
  drive(s,0,[0,0],0);tick(s,150)
 }
 const frames=me=>{
  const marks=[];
  const brush=new Proxy({fillRect(x,y,width,height){
   if(this.fillStyle==='#fff7d9'&&Math.abs(width-60*.984)<1e-6)marks.push([x,y])
  }},{get:(o,k)=>o[k]??noop});
  def.fallback(brush,w,project,me);
  return marks
 };
 assert.equal(frames(-1).length,0);
 assert.equal(frames(0).length,2);
 assert.deepEqual(frames(0),frames(11));
 drive(s,0,[0,0],1);
 assert.equal(frames(0).length,0)
}
// A deliberate tap one or two simulation ticks before touchdown chains
// immediately. Earlier blind taps still cause a heavy landing.
for(const early of [50,100,150]){
 const s=room(2),w=s.world,p=w.b[0];
 race(s);drive(s,0,[1,0],0);
 tick(s,550-early);
 const canChain=early<=100;
 assert.equal(lit(w,0),canChain);
 drive(s,0,[1,0],0);
 if(canChain)assert.equal(def.labels(w,0)[0],'Ready');
 tick(s,early);
 assert.equal(p.jump===w.t,canChain);
 assert.equal(p.brake>w.t,!canChain)
}

// A contested build cell stays legible even if every joystick aims at it.
// Neither the camera nor the shared hint preclaims a socket.
for(const n of [2,3,7,12]){
 const s=room(n),w=s.world;
 w.b.forEach(p=>{p.x=-1.1;p.z=.54});
 const before=structuredClone(w);
 for(const me of [-1,0,n-1]){
  const poses=w.b.map((p,i)=>def.scenePose(w,p,i,me));
  assert.equal(new Set(poses.map(p=>p.x+','+p.y)).size,n);
  assert(poses.every(p=>Math.abs(p.x+1.1)<.5));
  if(me>=0){
   assert.equal(poses[me].x,-1.1);
   assert.match(def.hint(w,me),/Place it first/);
   assert(poses.every(p=>p.z<=poses[me].z))
  }else{
   const labels=[];
   def.hud(w,me,{ctx:{save:noop,restore:noop,strokeText:noop,fillText:t=>labels.push(t)},project});
   assert.deepEqual(labels,[n===2?'P1 P2':n+' here'])
  }
 }
 assert.deepEqual(before,w);
 drive(s,0,[0,0],1);
 assert.match(def.hint(w,0),/Placed!/);
 if(n===2)assert.doesNotMatch(def.hint(w,1),/Shared spot/)
}

// Consecutive shelves in the same column keep distinct seat labels.
{
 const w=room(4).world,labels=[];
 w.b.forEach((b,i)=>{b.x=-1.1;b.z=(i-2.5)*1.08});
 const before=structuredClone(w);
 const poses=w.b.map((p,i)=>def.scenePose(w,p,i,-1));
 assert(poses.every(p=>p.grouped&&p.scale<.2));
 def.hud(w,-1,{ctx:{save:noop,restore:noop,strokeText:noop,fillText:t=>labels.push(t)},project});
 assert.deepEqual(labels.filter(t=>/^P/.test(t)),['P1','P2','P3','P4']);
 assert.deepEqual(w,before)
}
