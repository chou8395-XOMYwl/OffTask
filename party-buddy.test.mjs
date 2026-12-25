import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-standings.js';
import './public/party-motion.js';
import './public/party-guide.js';
const C=globalThis.PartyCore,g=50,B=C.festival.games[g],G=globalThis.PartyStandings;
let seed=919;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(n){
 const s={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(s,10000);assert(C.intro(s,g,10100));
 const tv=C.snapshot(s,-1,false,10100);
 assert.deepEqual(tv.pairs.flat().toSorted((a,b)=>a-b),s.people.map((p,i)=>i));
 for(let i=0;i<n;i++){
  const phone=C.snapshot(s,i,i===0,10100);
  const mate=phone.pairs.find(t=>t.includes(i)).find(j=>j!==i);
  assert(C.lesson(phone).label.includes(s.people[mate].name.slice(0,9)))
 }
 s.series={round:1,rounds:1};
 C.update(s,s.until);assert.equal(s.phase,'action');
 return s
}
const crew=(w,p)=>w.play.pairs[p.pair];
function drive(w,i){
 const q=B.cue(w,i);
 assert(q.role&&q.lane&&q.label&&q.tip);
 return C.drive(w,i,q.vector,q.tap?'skill':null)
}
function run(s,style='play',during=()=>{}){
 const w=s.world,old=w.b.map(()=>0);
 for(let tick=0;tick<B.seconds*20;tick++){
  for(const [i,p] of w.b.entries()){
   if(p.left||s.people[i].bot)continue;
   const d=crew(w,p);
   if(style==='idle'||style==='solo'&&i!==0)continue;
   if(tick%7!==(style==='lag'?i%4:0))continue;
   if(style==='spam')C.drive(w,i,[0,0],'skill');
   else if(style==='vertical')C.drive(w,i,[0,d.stage%2?1:-1],'skill');
   else drive(w,i)
  }
  C.tick(s,w.at+50);
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const d=crew(w,p);
   assert(p.score>=old[i]);old[i]=p.score;
   assert(p.x>d.x-d.width*.5&&p.x<d.x+d.width*.5);
   assert(Math.abs(p.z)<=3.4);
   assert(Number.isFinite(p.stageY+p.stageRoll+p.stagePitch));
   if(!(tick%10)){assert(B.action(w,i));assert(B.hint(w,i))}
  }
  if(!(tick%10)){assert(B.banner(w));assert(B.hint(w,-1))}
  during(w,tick);
  if(w.play.finished)break
 }
 return w
}
for(let n=1;n<=12;n++){
 const s=room(n),w=s.world,lanes=w.play.pairs;
 assert.equal(lanes.length,Math.max(2,Math.floor(n/2)));
 if(n===2||n===3){
  assert.equal(lanes[0].seats.length,n);
  assert(lanes[0].seats.every(i=>!s.people[i].bot));
  assert(lanes[1].seats.every(i=>s.people[i].bot))
 }
 if(n%2&&n>1)assert.equal(lanes.filter(d=>d.seats.length===3).length,1);
 const stages=new Set();
 run(s,'lag',w=>{stages.add(lanes[0].stage)});
 assert.deepEqual([...stages],[0,1,2,3]);assert(w.play.finished);
 for(const d of lanes){
  assert(d.finish>6&&d.finish<24);
  assert.equal(B.result(d.score),d.finish.toFixed(2)+'s');
  for(const j of d.seats)assert.equal(w.b[j].score,d.score)
 }
 const finish=w.at,deadline=s.until;C.update(s,finish);
 assert.equal(s.phase,'done');assert(finish<deadline);
 for(const i of [0,-1,n-1]){
  const rows=G.rank(C.snapshot(s,i,false,finish));
  assert.equal(rows.length,lanes.length);
  for(const row of rows){
   assert.equal(G.points(row.score,g),B.result(row.score));
   assert(row.members.every(j=>s.start[j].score===row.score))
  }
 }
 for(const d of lanes)if(!s.people[d.seats[0]].bot){
  assert(d.seats.filter(j=>!s.people[j].bot).every(j=>s.people[j].earned===s.people[d.seats[0]].earned));
  assert(s.people[d.seats[0]].earned>0)
 }
}
// Teamwork beats blind taps and silent seats, without soft-locking a
// player whose teammate has put their phone down after the countdown.
for(const n of [2,3,9,12]){
 const w=run(room(n)),spam=run(room(n),'spam'),solo=run(room(n),'solo');
 const score=w=>crew(w,w.b[0]).score;
 assert(score(w)>score(solo));assert.equal(score(spam),0);assert.equal(score(run(room(n),'vertical')),0);
 assert(score(solo)>=16);assert(solo.b.slice(1,n).every(p=>p.score===0));
 const idle=run(room(n),'idle');
 assert(idle.b.slice(0,n).every(p=>!p.score&&!p.started))
}
// A previous room may be part-way through its course at rollout.
{
 const s=room(2),w=s.world,groups=w.play.pairs.map(d=>d.seats.slice());
 for(const d of w.play.pairs){
  d.stage=1;d.score=4;
  for(const k of ['side','spans','tilt','aim'])delete d[k];
  for(const i of d.seats)w.b[i].score=4
 }
 C.tick(s,w.at+100);
 assert.deepEqual(w.play.pairs.map(d=>d.seats),groups);
 assert(w.play.pairs.every(d=>d.stage===1&&d.side&&d.score===4));
 assert(w.b.every(p=>p.score===4&&(!p.auto||Number.isFinite(p.respond))));
 assert.equal(G.score(4,g),'4/16');
 assert.equal(G.points(4,g),'4 / 16')
}
// Drop the bridge operator, cannon pilot or second runner during each
// obstacle. The remaining human still gets a complete timed result.
for(const stage of [0,1,2,3])for(const j of [0,1]){
 const s=room(2);let left=false;
 run(s,'play',w=>{
  const d=w.play.pairs[0];
  if(!left&&d.stage===stage&&w.t-d.at>.26){
   left=true;s.people[d.seats[j]].left=true
  }
 });
 assert(left&&s.world.play.finished);
 assert(s.world.play.pairs[0].finish>0)
}
// The final synchronized pull gives a crew a short sprint. A slower
// handoff remains valid but cannot collect the speed bonus.
for(const delay of [0,400,550]){
 const s=room(2),w=s.world,d=w.play.pairs[0];
 for(let t=0;t<600&&!d.together;t++){
  if(t%4===0){drive(w,0);drive(w,1)}
  C.tick(s,w.at+50)
 }
 assert(d.together);
 C.drive(w,0,[0,0],'skill');
 if(delay)C.tick(s,w.at+delay);
 C.drive(w,1,[0,0],'skill');C.tick(s,w.at+50);
 assert(d.open);
 assert.equal(d.linkAt!=null,delay<=480);
 assert.equal(w.b[0].boost>0,delay<=480)
}
// The pilot slides both halves into place. The runner cannot dash
// past missing spans, and later takes over the cannon controls.
{
 const s=room(2),w=s.world,d=w.play.pairs[0];
 const advance=(ticks,move)=>{
  for(let j=0;j<ticks;j++){
   if(!(j%4))move();
   C.tick(s,w.at+50)
  }
 };
 const until=(goal,move=()=>{drive(w,0);drive(w,1)})=>{
  for(let t=0;t<180&&!goal();t++)advance(1,move);
  assert(goal(),JSON.stringify(d))
 };
 advance(25,()=>drive(w,1));
 assert(!d.open&&w.b[1].z>1);
 const side=d.side;
 until(()=>d.spans===1);
 assert(!d.open&&B.cue(w,0).vector[0]===-side);
 until(()=>d.stage===1);
 const before=d.carry;
 advance(23,()=>{drive(w,0);C.drive(w,1,[-B.cue(w,1).vector[0],0])});
 assert.equal(d.carry,before);
 assert(Math.abs(d.tilt)>.18);
 until(()=>d.stage===2);
 assert.equal(d.driver,1);
 assert.equal(B.cue(w,0).role,'Gunner');
 assert.equal(B.cue(w,1).role,'Aim');
 C.drive(w,0,[0,0],'skill');
 until(()=>d.open,()=>drive(w,1));
 assert.equal(d.flight,null);
 assert(B.cue(w,0).tap&&!B.cue(w,1).tap);
 advance(10,()=>drive(w,0));
 assert(w.b[0].stageY>1&&w.b[1].stageY<.5);
 until(()=>d.together);
 C.drive(w,0,[0,0],'skill');advance(26,()=>{});
 assert(!d.open&&w.b[0].signal==null);
 C.drive(w,1,[0,0],'skill');advance(5,()=>{});assert(!d.open);
 C.drive(w,0,[0,0],'skill');advance(2,()=>{});assert(d.open)
}

// Reload a four-person room during a cannon flight. Run prediction
// with delayed controls and make sure the actual score remains unchanged.
{
 const s=room(4);let replay;
 const w=run(s,'lag',(w,j)=>{
  if(!replay&&w.play.pairs.some(d=>d.flight!=null)){
   replay=JSON.parse(JSON.stringify(s));
   const phone=C.snapshot(s,2,false,w.at),before=JSON.stringify(w);
   const motion=C.motion();motion.accept(phone,w.at,170,false);
   motion.input(w.at+20,[0,-1],1,'skill');
   for(let t=0;t<320;t+=16)assert(motion.frame(w.at+t).every(p=>Number.isFinite(p.x+p.z)));
   assert.equal(before,JSON.stringify(w))
  }else if(replay){
   const r=replay.world;
   for(const [i,p] of r.b.entries())if(j%7===i%4)drive(r,i);
   C.tick(replay,r.at+50)
  }
 });
 assert.deepEqual(w.play,replay.world.play);
 assert.deepEqual(w.b.map(p=>p.score),replay.world.b.map(p=>p.score))
}

// Exercise every obstacle on both shared and handheld displays. The
// geometry pools are reused across room sizes and reduced-motion settings.
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const env={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),env);
let count=0;
for(const reduced of [false,true]){
 globalThis.matchMedia=()=>({matches:reduced});
 const root=new THREE.Group(),frame=B.art(root,env.PartyArt.arenaTools);
 const batches=root.children.filter(m=>m.isInstancedMesh),start=root.children.length;
 assert(batches.length>=5);
 for(const n of [12,11,3,1]){
  const s=room(n);
  run(s,'lag',(w,j)=>{
   if(j%8)return;
   const before=JSON.stringify(w);
   for(const me of [-1,n-1]){
    frame(w,w.t,me);count++;
    assert.equal(root.children.length,start);
    for(const m of batches){
     assert(m.count<=m.instanceMatrix.count);
     assert(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite))
    }
    B.fallback(ctx,w,(x,z)=>[x,z,1],me);
    const labels=[];
    B.hud(w,me,{ctx:{...ctx,save:noop,restore:noop,fillRect:noop,fillText:str=>labels.push(str)},
     project:(x,z)=>[600+85*x,400+85*z,85]});
    if(me<0){
     assert.equal(labels.length,w.b.length);
     for(const [i] of w.b.entries())assert(labels.includes('P'+(i+1)+' '+B.cue(w,i).label))
    }
    else{
     const d=crew(w,w.b[me]);
     assert.equal(labels.length,1);
     assert.equal(labels[0],(d.turn!=null?'NEXT ':'YOU ')+B.cue(w,me).label)
    }
   }
   assert.equal(before,JSON.stringify(w))
  })
 }
}
console.log('Buddy Breakdown verified 1–12 seats, trios, bridge, raft, cannon, lock, departures, crew scores, reconnects and',count,'display frames.');

// Keep the same human trio across rehearsal, a refresh, and the scored
// race. Comparing every timed snapshot catches room-only drift in the
// shared bridge and cannon that a local physics test cannot detect.
import {DatabaseSync} from 'node:sqlite';
import {api} from './worker/server.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const envDB={DB:{prepare(sql){
 const query=db.prepare(sql);
 return {bind(...args){return {first:async()=>query.get(...args),run:async()=>query.run(...args)}}}
}}};
let now=Date.now();Date.now=()=>now;
for(const partyMode of ['couch','remote']){
 const tv=partyMode==='couch',watch=tv?3:1,players=[0,1,2];
 const keys=Array.from({length:4},()=>crypto.randomUUID());
 let code;
 async function call(i,action='poll',data={}){
  const body=JSON.stringify({key:keys[i],action,code,...data});
  const res=await api(new Request('https://example.org/api/party',{method:'POST',body,headers:{'content-type':'application/json'}}),envDB);
  const s=await res.json();assert.equal(res.status,200,partyMode+' '+action+' '+s.error);
  assert.equal(s.me,i===3?-1:i);return s
 }
 const player=i=>({name:'Buddy '+i,char:i,directId:crypto.randomUUID()});
 code=(await call(tv?3:0,'create',{tv,partyMode,...player(0)})).code;
 for(const i of players.slice(tv?0:1))await call(i,'join',player(i));
 const intro=await call(0,'start',{game:g,intro:true});
 const warm=await call(0,'groupPractice',{turn:intro.turn,phase:'intro'});
 assert.deepEqual(warm.pairs,[[0,1,2],[3,4]]);
 now=warm.until;
 const trial=await call(0);
 await call(0,'drive',{phase:'action',turn:trial.turn,warmupId:trial.warmup.id,vector:B.cue(trial.world,0).vector,skill:'skill',seq:1});
 now+=900;assert((await call(watch)).world.b[0].docked);
 const start=await call(0,'startScoring',{id:trial.warmup.id});now=start.until;
 let live=await call(0),reloaded=false;
 assert(!live.world.b[0].docked);assert.deepEqual(live.world.play.pairs.map(d=>d.seats),warm.pairs);
 for(let j=1;j<100&&live.phase==='action';j++){
  if(live.world.play.pairs[0].flight!=null&&!reloaded){
   assert.deepEqual((await call(2,'join',player(2))).world,live.world);reloaded=true
  }
  for(const i of players){
   const {vector,tap}=B.cue(live.world,i);
   await call(i,'drive',{phase:'action',turn:live.turn,vector,skill:tap?'skill':'',seq:j})
  }
  now+=350;live=await call(0);
  const display=await call(watch);
  assert.equal(display.phase,live.phase);
  assert.deepEqual(display.world,live.world);
  assert.deepEqual(display.start,live.start)
 }
 assert(reloaded);assert.equal(live.phase,'done');
 assert(live.start[0].score>=16);
 assert(live.start.slice(0,3).every(p=>p.score===live.start[0].score));
 assert.equal(G.rank(live).length,2)
}
db.close();
console.log('Buddy Breakdown TV and Remote trios kept their seats, teammate, balance, launch and final times.');

// A connected idle pair must not hold up twelve-player rounds.
// The clock stops closing the moment one of them tries to steer.
{
 const s=room(12),w=s.world;
 for(let j=0;j<550&&w.play.graceEnd==null;j++){
  if(j%4===0)for(const [i,p] of w.b.entries())if(p.pair!==0)drive(w,i);
  C.tick(s,w.at+50)
 }
 assert(w.play.graceEnd!=null);assert.match(B.banner(w),/keep racing/);
 const resume=structuredClone(s),id=w.play.pairs[0].seats[0];
 C.drive(resume.world,id,[1,0]);C.tick(resume,w.at+50);
 assert.equal(resume.world.play.graceEnd,null);
 C.tick(s,w.at+3150);assert(w.play.finished);
 assert(w.play.pairs[0].seats.every(i=>w.b[i].score===0))
}

// Previewed roles agree with the next live dock, even when a crew
// member has left before the cannon and the remaining driver changes.
for(const missing of [false,true]){
 const w=room(3).world,d=w.play.pairs[0];
 if(missing)w.b[d.seats.at(-1)].left=true;
 for(let stage=1;stage<=3;stage++){
  d.turn=w.t;
  const team=d.seats.filter(i=>!w.b[i].left);
  const before=team.map(i=>B.cue(w,i));
  assert(before.every(q=>!q.tap&&!q.vector.some(Boolean)&&q.tip.startsWith('Next')));
  if(stage===2)assert.deepEqual(before.map(q=>q.role),missing?['Gunner','Aim']:['Gunner','Gunner','Aim']);
  w.t+=.7;B.step(w);assert.equal(d.stage,stage);
  team.forEach((i,j)=>{
   assert.equal(B.cue(w,i).label,before[j].label);
   assert.equal(B.cue(w,i).role,before[j].role)
  })
 }
}
