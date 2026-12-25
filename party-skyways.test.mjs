import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';
import {DatabaseSync} from 'node:sqlite';
import './public/party-motion.js';
import './public/party-director.js';
import {check,rig} from './scripts/spot-check.mjs';

const C=globalThis.PartyCore,F=C.festival,cloud=F.games[52],fruit=F.games[53];
let seed=3719;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(g,n,bots=false){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Sky '+char,bot:bots})),input:{}};
 C.world(s,g,10000);return s
}
const step=(s,t)=>C.tick(s,s.world.born+Math.round(t*1000));
const press=(w,i)=>C.drive(w,i,[0,0],'skill');
const set=(p,x,z)=>Object.assign(p,{x,z,started:true,vx:0,vz:0,mx:0,mz:0});
assert.equal(cloud.action,'Gust');assert.deepEqual(fruit.controls,['Bounce']);
// A gust inside the safe lane must move the rival before the strike.
// A simultaneous gust blocks it. The order of packets is irrelevant.
for(const actions of [[0],[1,0],[0,1]]){
 const s=room(52,2),w=s.world,a=w.play,[p,q]=w.b;
 step(s,a.end-.4);
 assert.equal(a.center,a.finish);
 for(const [j,b] of [p,q].entries()){
  set(b,0,0);b[a.axis]=a.center-.14+j*.92
 }
 for(const i of actions)press(w,i);
 step(s,a.end);
 assert.deepEqual(w.b.map(b=>b.score),actions.length===1?[2,0]:[1,1]);
 assert.equal(q.singed,actions.length===1);
 if(q.singed){
  assert.equal(q.shoveBy,0);
  assert(cloud.height(w,q)>.1);
  step(s,w.t+.3);assert(cloud.height(w,q)<0)
 }
 step(s,a.next+.05);
 assert.equal(a.round,2);
 assert(!q.singed&&!q.dizzy&&cloud.height(w,q)>0);
 assert(!q.out)
}
// A visible safety margin inside the line. Delayed state polls must
// never duplicate a result, and the lane can always be reached.
{
 const s=room(52,4),w=s.world,a=w.play;
 const axes=[];
 for(let k=1;k<=10;k++){
  const start=a.center;
  step(s,a.end-.55);
  assert.notEqual(a.center,start);
  assert(Math.abs(a.center)+a.radius<=(a.axis==='x'?4.65:3.4));
  for(const [i,b] of w.b.entries()){
   set(b,0,i-1.5);
   if(a.axis==='z')set(b,i-1.5,0);
   b[a.axis]=a.center+[0,.84*a.radius,-a.radius+.08,0][i];
   if(i===1)b[a.axis]=a.center+.49*a.radius;
   if(i===3)b.started=false
  }
  axes.push(a.axis);
  step(s,a.end+.58);
  assert.deepEqual(w.b.map(p=>p.score),[k,k,k,0]);
  step(s,a.end+.68)
 }
 assert.equal(new Set(axes).size,2);
 assert(a.finished);
 assert.deepEqual(w.b.map(p=>cloud.result(p.score)),['10 pts · 100%','10 pts · 51%','10 pts · 6%','0 pts']);
 const [first,second,third]=w.b;
 assert(first.score>second.score&&second.score>third.score&&first.score<11);
 assert(w.t<=cloud.seconds)
}
// All seats share the bell. A well timed packet arriving late gets the
// same result. An early reach can be corrected, but a successful
// tap cannot be upgraded by hammering the button.
{
 const s=room(53,12),w=s.world,a=w.play;
 const tap=(i,stamp)=>C.drive(w,i,[0,0],'skill',stamp,0);
 for(let k=1;k<=12;k++){
  const beat=a.beat;
  step(s,(beat-600)/1000);tap(3,beat-600);
  step(s,(beat-220)/1000);tap(2,beat-220);tap(2,beat-90);
  step(s,(beat-50)/1000);tap(0,beat-50);tap(3,beat-50);tap(5,beat-75);
  step(s,(beat+190)/1000);tap(1,beat-50);tap(4,beat+170);tap(6,beat);tap(7,beat+130);
  tap(8,a.open-85);tap(9,a.open-86);tap(10,a.close+60);tap(11,a.close+61);
  step(s,(a.settle+50)/1000);
  assert.deepEqual(w.b.slice(0,5).map(p=>p.height),[5*k,5*k,3*k,5*k,3*k]);
  assert.deepEqual(w.b.slice(8).map(p=>p.height),[3*k,0,3*k,0]);
  if(k===12){
   assert.equal(a.first,beat);
   assert.deepEqual(fruit.displayPoints(w),C.points(w));
   assert.equal(w.b[0].score,w.b[1].score);
   assert(w.b[1].score>w.b[2].score);
   assert.equal(fruit.result(w.b[0].score),(beat/1000).toFixed(2)+'s');
   assert.equal(fruit.result(w.b[2].score),'36m')
  }
 }
 step(s,fruit.seconds);assert(a.finished);
 const [first,late,sooner,recovered,grace,lessExact,exact,closer]=w.b;
 assert.equal(first.score,late.score);
 assert(exact.score>first.score&&first.score>lessExact.score);
 assert.equal(fruit.result(exact.score),(a.first/1000).toFixed(2)+'s · 100%');
 assert.equal(fruit.result(lessExact.score),(a.first/1000).toFixed(2)+'s · 82%');
 assert.equal(fruit.result(closer.score),'36m · 69%');
 assert(sooner.score<closer.score&&sooner.height===closer.height);
 assert.equal(recovered.score,first.score);assert.equal(grace.height,36)
}
// A touch moves the rocket on the next frame. Waiting for the gold
// cue never fakes a jump. A server reply cannot restart a local launch.
for(const n of [1,4,12]){
 const s=room(53,n),w=s.world,a=w.play,p=w.b[n-1],i=n-1;
 const height=(state,t)=>fruit.scenePose({...state,visualT:t/1000},state.b[i],i).y;
 const floor=height(w,0);
 step(s,.6);C.drive(w,i,[1,0],'skill',600,0);
 assert.match(fruit.hint(w,i),/Early/);
 for(let t=0;t<=a.open;t+=16)assert.equal(height(w,t),floor);
 const launch=a.beat+120,commit=a.settle;
 step(s,launch/1000);
 assert(fruit.timing({...w,visualT:launch/1000}).perfect);
 C.drive(w,i,[1,0],'skill',launch,0);
 assert.equal(p.amount,5);
 assert.match(fruit.banner(w,i),/Perfect/);
 assert.match(fruit.hint(w,i),/5m/);
 assert.equal(fruit.banner({...w,visualT:launch/1000}),'BOUNCE!');
 assert(height(w,launch+16)>floor+.08);
 const pending=structuredClone(w);
 assert.equal(p.score,0);
 assert.equal(fruit.displayPoints(w)[i],5);
 assert.equal(C.points(w)[i],0);
 step(s,commit/1000+.05);
 assert.equal(fruit.displayPoints(w)[i],5);
 assert.equal(p.score,5);
 for(let at=commit;at<commit+250;at+=16)assert.equal(height(pending,at),height(w,at));
 // v189 rooms restored with a queued tap retain their earned height.
 delete pending.b[i].launchMs;delete pending.play.round;
 const restored={...s,world:pending};
 step(restored,commit/1000+.05);
 assert.equal(pending.b[i].score,5);
 assert(Number.isFinite(height(pending,commit+220)))
}
// Keep the seat badges clear of the TV toolbar and phone timing prompt.
for(const [W,H,me,n] of [[1280,720,-1,2],[1280,720,-1,4],[1280,720,-1,12],[390,844,0,2],[320,568,0,4]]){
 const {spot,env}=rig(53,{W,H}),s=room(53,n),w=s.world,labels=[];
 for(let t=0;t<=24;t++)spot.frame(5+t*.045,{people:s.people,world:{...w,visualT:.5},me,now:w.born+500,phase:'action'});
 const paint=new Proxy({measureText:()=>({width:24}),fillText(label,x,y){if(me<0?/^P[0-9]+$/.test(label):label==="YOU")labels.push(y)}},{get:(o,k)=>o[k]??(()=>{})});
 env.Spot.overlay[53](w,me,{ctx:paint,project:(...args)=>spot.project(...args)});
 assert.equal(labels.length,me<0?n:1);
 assert(labels.every(y=>y+8<H*(1-spot.cam.safe.bottom)),'Overlay covers a rocket seat');
}
// The Spotlight view draws its own taller world. Verify the rendered
// outer seats too, including the unsettled tap and the room's echo.
for(const [W,H,me,still] of [[320,568,0,false],[844,390,11,false],[1280,720,-1,false],[390,844,11,true]]){
 const {spot}=rig(53,{W,H,still}),s=room(53,12),w=s.world,a=w.play,i=me<0?11:me;
 const frame=ms=>{
  spot.frame(5+ms/1000,{people:s.people,world:{...w,visualT:ms/1000},me,now:w.born+ms,phase:'action'});
  const seat=spot.cast.seats[i],[x,y]=spot.project(seat.x,seat.z,seat.y+.35);
  assert(x>12&&x<W-12&&y>0&&y<H,'outer rider must stay in frame');
  return seat.y
 };
 const grounded=frame(0),launch=a.beat+120,commit=a.settle;
 step(s,.6);C.drive(w,i,[1,0],'skill',600,0);
 for(const t of [600,a.open-20,a.open,a.beat,launch])assert.equal(frame(t),grounded);
 step(s,launch/1000);C.drive(w,i,[1,0],'skill',launch,0);
 assert(frame(launch+16)>grounded+.08,'3D rider must respond on the first frame');
 assert.equal(spot.cast.seats[(i+1)%12].y,grounded,'idle rivals stay grounded');
 const springs=spot.ctx.memo('springs')[i];
 assert.equal(springs.streak,1,'the last perfect millisecond counts');
 const before=frame(commit+50);
 step(s,(commit+50)/1000);
 assert.equal(frame(commit+50),before,'settling a jump must not move it');
 assert.equal(springs.streak,1,'only one launch per press');
 assert.equal(w.b[i].height,5);
 assert.equal(spot.cast.seats[(i+1)%12].y,grounded)
}
// Normal gold taps must suffice for 60 m even if nobody is perfect.
for(let seed=1;seed<=12;seed++){
 const s=room(53,2),w=s.world,a=w.play;
 a.seed=seed;
 for(let j=1;j<=20;j++){
  assert(a.active);
  const open=a.open,settle=a.settle;
  step(s,open/1000);
  C.drive(w,0,[1,0],'skill',open,0);
  assert.equal(fruit.labels(w,0)[0],'+3m');
  step(s,(settle+50)/1000);
  assert.equal(w.b[0].height,j*3)
 }
 assert(w.b[0].finishMs!=null&&w.b[0].finishMs<30000);
 assert.equal(w.b[1].height,0)
}
// The first legal touch wins even when the second request overtakes it.
// Replay never counts a second launch, moves a rival or leaks into a new beat.
{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
 const env={DB:{prepare(sql){
  const q=db.prepare(sql);
  return {bind(...args){return {first:()=>q.get(...args),run:()=>q.run(...args)}}}
 }}};
 const clock=Date.now;let now=1800000000000;
 Date.now=()=>now;
 try{
  for(const partyMode of ['remote','couch','hybrid']){
   const tv=partyMode!=='remote',keys=Array.from({length:3},()=>crypto.randomUUID());
   let code;
   async function call(i,action='poll',args={}){
    const body=JSON.stringify({action,code,key:keys[i],...args});
    const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
    const state=await res.json();
    assert.equal(res.status,200,partyMode+' '+action+' '+state.error);
    return state
   }
   const profile=i=>({name:'Pilot '+i,char:i});
   code=(await call(tv?2:0,'create',{tv,partyMode,...profile(0)})).code;
   for(let i=tv?0:1;i<2;i++)await call(i,'join',profile(i));
   now=(await call(0,'start',{game:53,intro:true})).until;
   const {turn,world}=await call(0),{born,play:a}=world;
   const tap=(i,seq,at)=>call(i,'drive',{phase:'action',turn,seq,
    vector:[1,0],button:0,skill:'skill',pressedAt:born+at});
   now=born+a.beat;
   await tap(0,2,a.beat);await tap(1,1,a.beat);now+=45;
   const partial=await tap(0,1,a.beat-180);
   assert.equal(partial.world.b[0].amount,3);
   assert.equal(partial.world.b[0].samples,1);
   assert.equal(partial.world.b[0].launchMs,a.beat-180);
   assert.equal(partial.world.b[1].amount,5);
   await tap(0,2,a.beat);
   now=born+a.settle+50;
   const shared=await call(tv?2:1);
   assert.deepEqual(shared.world.b.map(p=>p.height),[3,5]);
   assert(!JSON.stringify(shared).includes('tapHistory'));
   const next=shared.world.play;
   now=born+next.beat+90;
   await tap(0,3,next.beat);await tap(0,1,a.beat-180);
   now=born+next.settle+50;
   assert.deepEqual((await call(0)).world.b.map(p=>p.height),[8,5])
  }
 }finally{Date.now=clock;db.close()}
}
// Both solo formats use the normal 1–12-seat game lifecycle. A single
// poll after sleep replays the same bot decisions as incremental polling.
for(const g of [52,53])for(let n=1;n<=12;n++){
 const s=room(g,n,true),w=s.world,d=F.games[g];
 const state=JSON.parse(JSON.stringify(s));
 step(state,d.seconds);
 step(s,6.2);
 const restored=JSON.parse(JSON.stringify(s));
 for(let t=6.45;t<d.seconds;t+=.25)step(s,t);
 step(s,d.seconds);step(restored,d.seconds);
 assert(w.play.finished);
 assert.deepEqual(w.b,state.world.b);assert.deepEqual(w.b,restored.world.b);
 assert(w.b.every(p=>p.score>0&&Number.isFinite(p.x+p.z)));
 const idle=room(g,n);idle.people[n-1].left=n>1;
 for(let i=0;i<n;i++)C.drive(idle.world,i,[0,0]);
 step(idle,d.seconds);assert(idle.world.b.every(p=>p.score===0));
 const active=room(g,n);C.lobby(active,10100);assert(C.intro(active,g,10100));
 C.update(active,active.until);assert.equal(active.phase,'action');
 const now=active.since;
 const phone=C.snapshot(active,0,true,now),tv=C.snapshot(active,-1,false,now);
 const snapshot=JSON.stringify(phone);
 const motion=C.motion();motion.accept(phone,now,160,false);motion.input(now+1,[1,0],0,'skill');
 for(let dt=1;dt<650;dt+=16)assert(motion.frame(now+dt).every(p=>Number.isFinite(p.x+p.z)));
 assert.equal(JSON.stringify(phone),snapshot);
 assert.deepEqual(tv.world.play,phone.world.play);
 C.update(active,active.until);assert.equal(active.phase,'done')
}
// The Spotlight view of each game: framing, purity, finite numbers, budget.
check(52);check(53);
// The guide and the canvas fallback receive identical time, projection and
// seat state. Never mutate the room during a draw.
const noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
for(const g of [52,53])for(const reduce of [false,true]){
 globalThis.matchMedia=()=>({matches:reduce});
 const game=F.games[g];
 for(const n of [1,4,12]){
  const s=room(g,n,true),w=s.world;
  for(const t of [0,.4,1.3,2.9,3.6,3.95,4.35,8.05,14.55,22.85,28.9,game.seconds]){
   step(s,t);w.visualT=t;
   const copy=structuredClone(w);
   for(const [i,W,H] of [[-1,1280,720],[0,390,844],[n-1,840,390]]){
    const shot=PartyDirector.frame(g,W,H,i>=0,false,n>7,false,n);
    const u=H/shot.height;
    const project=(x,z,y=.14)=>[W/2+x*u,H*shot.center+u*(z*Math.sin(shot.pitch)+(shot.lift-y)*Math.cos(shot.pitch)),u];
    game.hud(w,i,{ctx,project});game.fallback(ctx,w,project,i);
    assert(game.banner(w)&&game.hint(w,i));
    for(const p of w.b){
     const v=game.scenePose?.(w,p,w.b.indexOf(p));const h=v?.y??game.height(w,p),[x,y]=project(v?.x??p.x,v?.z??p.z,h);
     assert(Number.isFinite(h+x+y));assert(x>0&&x<W&&y>0&&y<H)
    }
   }
   assert.deepEqual(copy,w)
  }
 }
}
console.log('Cloudburst and Rocket Orchard passed 1–12 seats, accuracy tiebreaks, safe edges, shoves, timed landings, shared finishes, idle inputs, replays, TV, Remote, Spotlight views and canvas.');
