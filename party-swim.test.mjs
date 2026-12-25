import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {api} from './worker/server.mjs';
import './public/party-controls.js';
import './public/party-standings.js';
const C=globalThis.PartyCore,g=48,game=C.festival.games[g];
const L=[-1,0],R=[1,0],both=[0,-1],lift=[0,0];
function pool(n,bots=false){
 const people=Array.from({length:n},(_,char)=>({name:'Seat '+char,char,bot:bots}));
 const s={people,input:{},game:g,me:0,phase:'action'};
 C.world(s,g,10000);
 s.world.seed=5771;
 return s
}
const step=(s,t)=>C.tick(s,s.world.born+t);
const press=(s,i,t,v,lag=0)=>{
 step(s,t+lag);
 C.drive(s.world,i,v,'skill',t)
};

// A slower Remote link still earns the same underwater distance as a
// local phone, even when the release packet reaches a later simulation tick.
for(const lag of [0,90,220,250]){
 const s=pool(2),w=s.world,p=w.b[0];
 press(s,0,100,L);assert.equal(p.cm,125);
 assert(game.canDive(w,0,w.born+125));
 press(s,0,125,both,lag);assert.equal(p.cm,125);
 assert(!game.canDive(w,0,w.born+195));
 press(s,0,925,lift,lag);assert.equal(p.cm,1125);
 press(s,0,950,lift,lag);press(s,0,1000,both,lag);
 assert.equal(p.cm,1125);
 press(s,0,1230,R,lag);press(s,0,1610,L,lag);
 assert.equal(p.cm,1453);
 press(s,0,1980,L,lag);assert.equal(p.cm,1453);
 assert.match(game.hint(w,0),/right/);
 press(s,0,2350,R,lag);assert.equal(p.cm,1578);
 assert.equal(w.b[1].score,0)
}
{
 const s=pool(2),w=s.world;
 press(s,0,0,both);step(s,1650);
 assert.equal(w.b[0].cm,1125,'a missing release cannot propel an idle swimmer forever');
 press(s,1,1650,both);
 assert.equal(w.b[1].cm,0,'late chord cannot dive');
 assert.deepEqual(game.labels(w,0),['Left','Right'])
}
// Four clean pulls can protect a single late stroke. The room uses
// stamped tap times even when the last packet arrives a quarter second late.
for(const lag of [0,250]){
 const s=pool(1),w=s.world,p=w.b[0];
 for(let i=0;i<5;i++)press(s,0,i*360,i%2?R:L);
 assert.equal(p.rhythm,4);
 const start=p.cm;
 press(s,0,2000,R,lag);
 assert.equal(p.cm-start,203);assert.equal(p.rhythm,0);
 press(s,0,2560,L,lag);assert(p.cm-start<406)
}
// First wall, color and exact timing boundaries. The tap at a wall can
// use either thumb. Faster repeated presses should never outpace rhythm.
for(const gap of [199,200,400,650,651]){
 const s=pool(1),w=s.world,p=w.b[0];
 for(let i=0;i<13;i++)press(s,0,360*i,i%2?R:L);
 assert.equal(p.wallAt,4320);assert.equal(p.cm,2500);
 step(s,p.wallAt+gap);
 w.visualT=(p.wallAt+gap)/1000;
 const strong=gap>=200&&gap<=650;
 assert.equal(game.labels(w,0)[0]==='Kick!',strong);
 press(s,0,p.wallAt+gap,L);
 assert.equal(p.cm===3030,strong);
 assert.equal(p.wallAt,-1)
}
function race(gap,dive=false,spam=false){
 const s=pool(1),p=s.world.b[0];
 if(dive)press(s,0,0,both);
 for(let i=0;i*gap<34000;i++){
  const at=i*gap;
  if(!dive||at>=1000)press(s,0,at,spam||i%2?L:R);
  if(p.finishMs!=null)break
 }
 return p
}
const skilled=race(360),glide=race(360,true),casual=race(510),mash=race(100),same=race(390,false,true);
assert(glide.finishMs<skilled.finishMs&&skilled.finishMs<casual.finishMs);
assert(skilled.finishMs>15000&&casual.finishMs<30000);
assert(mash.finishMs>skilled.finishMs&&mash.finishMs<22000&&same.cm<300);
assert.equal(race(150).finishMs,20100);
assert.equal(race(340).finishMs,15300);
// The fast alternating player should still see the finish alongside
// an expert who dives and hits every gold wall, even on a slower uplink.
{
 const s=pool(2),w=s.world,events=[[0,0,0,both],[800,0,800,lift]];
 for(let i=0;i<45;i++)events.push([800+i*340,0,800+i*340,i%2?L:R]);
 for(let i=0;i<135;i++)events.push([250+i*150,1,i*150,i%2?L:R]);
 for(const [arrival,i,at,v] of events.sort((x,y)=>x[0]-y[0]))press(s,i,at,v,arrival-at);
 assert.deepEqual(w.b.map(p=>p.finishMs),[14400,20100]);
 assert(w.b[0].kick>0);assert(w.b[0].score>w.b[1].score)
}
// Introduce the wall kick only as a swimmer approaches the first turn.
// The lane hint follows individual progress even when rivals are ahead.
{
 const s=pool(2),w=s.world;
 for(let i=0;i<10;i++)press(s,0,i*360,i%2?R:L);
 assert.match(game.banner(w),/Alternate/);
 press(s,0,3600,L);
 assert.match(game.banner(w),/Gold wall/);
 assert.match(game.hint(w,0),/Wall ahead/);
 assert.doesNotMatch(game.hint(w,1),/Wall ahead/);
 press(s,0,3960,R);press(s,0,4320,L);
 assert.match(game.hint(w,0),/Get ready/);
 step(s,4600);assert.match(game.hint(w,0),/Kick off/)
}
// Every cue is driven by the visual clock, including frames between
// room snapshots. A late release must not add extra underwater distance.
{
 const s=pool(2),w=s.world,read=t=>{w.visualT=t/1000;return game.rhythm(w,0)};
 assert.equal(read(0).phase,'dive');
 assert.deepEqual(game.labels(w,0),['Hold L','Hold R']);
 assert.match(game.banner(w),/Hold both/);
 press(s,0,100,both);
 assert.equal(read(500).level,.5);assert.equal(read(899).phase,'hold');
 assert.equal(read(900).phase,'lift');assert.match(game.banner(w),/Lift/);assert.deepEqual(game.labels(w,0),['Lift!','Lift!']);
 press(s,0,955,lift,200);assert.equal(w.b[0].cm,1125);
 press(s,0,1200,L);
 assert.deepEqual(read(1370),{phase:'stroke',side:1,level:.5,ready:false});
 assert.equal(read(1540).ready,true);assert.deepEqual(game.labels(w,0),['Left','Right!']);
 press(s,0,1540,R);
 assert.equal(read(1880).side,-1);assert.deepEqual(game.labels(w,0),['Left!','Right'])
}
assert(PartyStandings.points(glide.score,g).endsWith('s'));
assert.equal(PartyStandings.points(4879,g),'48.79m');
assert.equal(PartyStandings.score(4879,g),'48m');
assert.equal(PartyStandings.score(glide.score,g),PartyStandings.points(glide.score,g));
for(let n=1;n<=12;n++){
 const s=pool(n),w=s.world;
 assert.equal(new Set(w.b.map(p=>p.x)).size,n);
 const x=w.b.map(p=>p.x);
 for(let k=0;k<52;k++){
  for(let i=0;i<n;i++)press(s,i,k*360,k%2?L:R,n===1?0:i*20);
  for(const [i,p] of w.b.entries()){
   assert.equal(p.x,x[i]);
   assert(Math.abs(p.z)<=2.92);
   assert.equal(p.score,w.b[0].score,'equal strokes, unequal links')
  }
 }
 assert(w.play.finished);
 assert(w.b.every(p=>p.finishMs===skilled.finishMs));
 assert.equal(new Set(w.b.map(p=>p.score)).size,1);
 const bots=pool(n,true);
 step(bots,4250);
 const replay=JSON.parse(JSON.stringify(bots));
 step(bots,34000);step(replay,34000);
 assert.deepEqual(replay.world.b,bots.world.b);
 assert(bots.world.b.every(p=>p.cm>5000),'practice swimmers must move');
 assert(bots.world.b.some(p=>p.finishMs!=null));
 if(n>=3)assert(new Set(bots.world.b.map(p=>p.score)).size>=2)
}
{
 const s=pool(3),w=s.world;
 press(s,1,0,R);press(s,2,0,L);s.people[2].left=true;
 for(let i=0;i<49;i++)press(s,0,360*i,i%2?R:L);
 step(s,18000);assert.equal(w.play.close,skilled.finishMs+6000);
 s.people[1].left=true;step(s,19000);
 assert(w.play.finished,'departed seats should not hold the finish open');
 assert.equal(w.b[2].cm,125)
}
// The winner still sets the clock. Add two seconds for active swimmers
// on the last length and never pass the room's 34-second cap.
for(const [age,cm,stamp,cut] of [[300,7520,16500,24500],[1300,7520,16500,22500],[350,7250,16500,22500],[400,8200,27000,34000]]){
 const s=pool(2),w=s.world;
 step(s,stamp);
 Object.assign(w.b[0],{finishMs:stamp,cm:10000,started:true});
 Object.assign(w.b[1],{started:true,cm,strokeAt:stamp-age});
 step(s,stamp+50);assert.equal(w.play.close,cut);
 const copy=structuredClone(s);
 step(s,cut-50);assert(!w.play.finished);
 step(s,cut);step(copy,cut);assert(w.play.finished);assert.deepEqual(copy.world.play,w.play)
}
// Exercise real controller edges on a paired phone. Two fingers and a
// keyboard both produce one hold, one release and alternating strokes.
for(const partyMode of ['couch','remote']){
 const s=pool(2),w=s.world,events=[],keys=[];
 s.partyMode=partyMode;
 let time=0;
 const fake={add(){},remove(){},toggle(){}};
 globalThis.document={createElement:()=>({classList:fake})};
 const controls=PartyControls.create({
  skills:{classList:fake,append:b=>keys.push(b)},read:()=>s,blocked:()=>false,
  clock:()=>w.born+time,chime(){},send:d=>{
   events.push(d.vector);
   press(s,0,d.pressedAt-w.born,d.vector)
  }
 });
 assert(controls.mount(s));
 const touch=pointerId=>({button:0,pointerId,preventDefault(){}});
 keys[0].onpointerdown(touch(11));time=50;keys[1].onpointerdown(touch(12));
 time=700;step(s,time);controls.frame(w,s);
 assert.deepEqual(keys.map(k=>k.textContent),['Hold','Hold']);
 time=1050;keys[0].onpointerup(touch(11));keys[1].onpointercancel(touch(12));
 time=1300;controls.key(touch(0),'a');controls.up('a');
 time=1650;controls.key(touch(0),'d');controls.up('d');
 assert.deepEqual(events,[L,both,lift,L,R]);
 assert.equal(w.b[0].cm,1453);
 delete globalThis.document
}
// Real geometry, low-power renderer, and HUD. Changing the room size
// reuses all instanced geometry and never writes to the room snapshots.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const fills=[],captions=[];
const ctx=new Proxy({fillText:(value,...args)=>fills.push([value,...args]),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
class Renderer{setSize(){}setPixelRatio(){}render(){}}
const sandbox={THREE:{...THREE,WebGLRenderer:Renderer},PartyCore:C,devicePixelRatio:1,matchMedia:()=>({matches:false}),
 document:{createElement:()=>({style:{},classList:{toggle:noop},getContext:()=>ctx}),querySelector:()=>({append:b=>captions.push(b)})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,')
 .replace('return {match,race,','return {pool,match,race,'),sandbox);
const project=(x,z)=>[180+33*x,190+28*z,33];
// Exercise the full avatar path. The legacy stroke timestamp collides
// with a plaza pose and used to make a swimmer's render matrix invalid.
{
 const canvas={clientWidth:1280,clientHeight:720},stage=sandbox.PartyArt.create(canvas);
 for(const n of [1,4,12]){
  const s=pool(n),w=s.world;
  for(let i=0;i<n;i++)press(s,i,120,i%2?L:R);
  step(s,480);
  assert(w.b.every(p=>p.strokeAt===120&&p.pull===undefined));
  w.b[0].pull=120;delete w.b[0].strokeAt;
  for(const me of [-1,0]){
   canvas.clientWidth=me<0?1280:390;canvas.clientHeight=me<0?720:844;
   stage.frame(.48,{game:g,people:s.people,world:w,me,now:w.at,labels:true,arenaState:w});
   fills.length=0;game.hud(w,me,{ctx,project:stage.project});
   const lights=fills.filter(([word])=>word==='L'||word==='R');
   assert.equal(lights.length,me<0?n:1);
   for(const [i,[side,x,y,size]] of lights.entries()){
    assert.equal(side,i%2?'R':'L');
    assert(x>0&&x<canvas.clientWidth&&y>0&&y<canvas.clientHeight&&size>0);
    if(i>0)assert(lights[i-1][1]+size<x,'neighboring cues overlap');
    assert(captions[i].hidden,'swimmers use one stationary label on their starting block');
    assert(fills.some(([word])=>me<0?word.startsWith('P'+(i+1)):word.includes('★')));
    const actor=stage.pool[i].avatar;
    actor.updateMatrixWorld();
    assert(actor.visible&&actor.matrixWorld.elements.every(Number.isFinite))
   }
  }
 }
}
for(const still of [false,true]){
 globalThis.matchMedia=()=>({matches:still});
 const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools),allocated=root.children.length;
 const avatar=new THREE.Group(),model={arms:[new THREE.Group(),new THREE.Group()],feet:[new THREE.Group(),new THREE.Group()]};
 for(const n of [1,12,4,9]){
  const s=pool(n,true),w=s.world;
  for(let t=0;t<=34000;t+=350){
   step(s,t);
   const saved=JSON.stringify(w);
   fills.length=0;
   frame(w,t/1000,-1);game.fallback(ctx,w,project,0);game.hud(w,0,{ctx,project});game.hud(w,-1,{ctx,project});
   for(const [i,p] of w.b.entries()){
    game.pose(w,p,i,avatar,model,still);
    avatar.updateMatrixWorld();
    assert(avatar.matrixWorld.elements.every(Number.isFinite));
    assert(game.hint(w,i));assert.equal(game.labels(w,i).length,2)
   }
   assert(game.hint(w,-1));assert(game.banner(w));
   assert.equal(root.children.length,allocated);
   assert.equal(JSON.stringify(w),saved);
   for(const name of ['Pool lanes','motion48','contact48']){
    const o=root.getObjectByName(name);
    assert(o.count>0&&o.count<=o.instanceMatrix.count);
    assert(o.instanceMatrix.array.every(Number.isFinite))
   }
  }
 }
 delete globalThis.matchMedia
}
// Two copied sets of touch times arrive 195 ms apart. Play the whole
// race through the actual persisted API, including a duplicate and a
// rejoin, and verify that both lanes still share the same finish time.
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
}}};
const native=Date.now;
let now=1800000000000;
Date.now=()=>now;
for(const partyMode of ['remote','couch','hybrid']){
 const tv=partyMode!=='remote',watch=tv?2:1,keys=Array.from({length:3},()=>crypto.randomUUID());
 let code;
 async function call(i,action='poll',args={}){
  const body=JSON.stringify({action,code,key:keys[i],...args});
  const res=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
  const s=await res.json();
  assert.equal(res.status,200,partyMode+' '+action+' '+s.error);
  return s
 }
 const profile=i=>({name:'Swimmer '+i,char:i});
 code=(await call(tv?2:0,'create',{tv,partyMode,...profile(0)})).code;
 if(tv)await call(0,'join',profile(0));
 await call(1,'join',profile(1));
 // Race an in-order lane against the same presses with jitter. Include
 // late releases, duplicate packets, rapid strokes and every wall.
 for(const dive of [false,true]){
  const intro=await call(0,'start',{game:g,intro:true});
  now=intro.until;
  const live=await call(0),born=now,turn=live.turn;
  const strokes=dive?[[0,L],[50,both],[805,lift],[850,L],[1000,R]]:
   Array.from({length:135},(_,j)=>[j*150,j%2?R:L]);
  const arrivals=[];
  strokes.forEach(([t,vector],j)=>{
   arrivals.push([t+25,0,t,vector,j+1]);
   arrivals.push([t+(j%3===1||dive&&j===2?200:25),1,t,vector,j+1]);
   if(j===1)arrivals.push([t+210,1,t,L,2])
  });
  for(const [at,i,t,vector,seq] of arrivals.sort((a,b)=>a[0]-b[0])){
   now=born+at;
   const view=await call(i,'drive',{phase:'action',turn,seq,vector,
    button:vector[0]>0?1:0,skill:'skill',pressedAt:born+t});
   if(!dive&&i===1&&seq===4)assert.deepEqual(view.world.b.map(p=>p.cm),[350,350])
  }
  now+=300;
  const view=await call(watch);
  assert.deepEqual(view.world.b.map(p=>p.cm),dive?[1269,1269]:[10000,10000]);
  if(!dive)assert.deepEqual(view.world.b.map(p=>p.finishMs),[20100,20100]);
  assert(!JSON.stringify(view).includes('tapHistory'));
  await call(0,'lobby')
 }
 const intro=await call(0,'start',{game:g,intro:true});
 now=intro.until;
 const live=await call(0),turn=live.turn,born=now;
 const tap=(i,seq,t,vector)=>call(i,'drive',{phase:'action',turn,seq,vector,
  button:vector[0]>0?1:0,skill:'skill',pressedAt:born+t});
 for(let i=0;i<=45;i++){
  const vector=i%2?L:R,t=i*350;
  now=born+t;
  await tap(0,i+1,t,vector);
  now+=195;
  await tap(1,i+1,t,vector);
  const view=await call(watch);
  assert.equal(view.me,tv?-1:1);
  assert.equal(view.world.b[0].score,view.world.b[1].score);
  if(i===14){
   const retry=await tap(1,i+1,t+195,L);
   assert.deepEqual(retry.world,view.world);
   assert.deepEqual((await call(1,'join')).world,view.world)
  }
 }
 now+=1000;
 const done=await call(0);
 assert.equal(done.phase,'done');
 assert.deepEqual(done.start.map(p=>game.result(p.score)),['15.75s','15.75s']);
 assert.deepEqual((await call(watch)).start,done.start)
}
Date.now=native;db.close();
console.log('Splash Dash passed 1–12 lanes, glide, turns, CPU, rejoin, controls, 3D and canvas. Delayed races tied on TV, Remote and Hybrid.');

// A camera follows a permanent lane instead of the actor's quick changes
// of direction. Exercise real projection matrices with every seat as host.
{
 runInNewContext(readFileSync('public/party-director.js','utf8'),sandbox);
 const canvas={clientWidth:390,clientHeight:844},stage=sandbox.PartyArt.create(canvas);
 let checks=0,before=0,after=0,lowest=1;
 for(const g of [41,48,50])for(let n=2;n<=12;n++){
  const s={people:Array.from({length:n},(_,char)=>({name:'Seat '+char,char})),input:{}};
  C.lobby(s,12000);C.intro(s,g,12100);C.update(s,s.until);
  const w=s.world;
  for(const [width,height] of [[320,568],[360,800],[390,844],[768,1024],[1280,720],[1920,1080]]){
   const tv=width>height;
   canvas.clientWidth=width;canvas.clientHeight=height;
   for(let me=tv?-1:0;me<(tv?0:n);me++){
    stage.frame(.48,{game:g,people:s.people,world:w,me,now:w.at,labels:true,arenaState:w});
    for(const i of tv?w.b.keys():[me]){
     const p=w.b[i],lanes=w.play.pairs,k=p.pair;
     const x=g===48?p.x:g===50?lanes[k].x:(k-(lanes.length-1)*.5)*Math.min(3.12,9.72/lanes.length);
     for(const z of [-3.66,3.66]){
      const [mx,my,u]=stage.project(x,z,.05);
      assert(mx>0&&mx<width&&my>.13*height&&my<(tv?.91:.686)*height);
      if(!tv){
       const view=sandbox.PartyDirector.frame(g,width,height,true,false,n>7,false,n,true);
       const limit=Math.max(0,5.35-view.height*width/height/2);
       const prev=.5+Math.max(0,Math.abs(x)-limit)*u/width;
       const frac=.5+Math.abs(mx/width-.5);
       before=Math.max(before,prev);after=Math.max(after,frac);
       assert(frac<.79,JSON.stringify({g,n,width,me,frac}));
       // The flanking partner indicators and current directions stay inside.
       if(g===41){
        const ext=.47*Math.min(3.12,9.72/lanes.length)*u;
        assert(mx-ext>0&&mx+ext<width)
       }
      }
      checks++
     }
    }
    if(g===50){
     const roles=[];
     const pen=new Proxy({canvas:{width,height},roundRect:(x,y,w,h)=>{if(w>12&&h>9)roles.push([x,y,w,h])}},{get:(o,k)=>o[k]??noop});
     C.festival.games[g].hud(w,me,{ctx:pen,project:stage.project});
     assert(roles.length>0);
     for(const [x,y,b,h] of roles){
      assert(x>=0&&x+b<=width);
      lowest=Math.min(y/height,lowest);
      assert(y>.145*height,JSON.stringify({width,n,me,y}))
     }
    }
   }
  }
 }
 console.log('Lanes:',checks,'projected positions, max normalized edge',before.toFixed(3),'→',after.toFixed(3),'highest dock role',lowest.toFixed(3))
}
// Small fields keep the full time. A packed TV resolves equal hundredths
// identically across lanes, without counting a departed swimmer.
{
 const w=pool(12).world;
 for(const [i,t] of [17600,17603,17615,17100].entries()){
  Object.assign(w.b[i],{cm:10000,finishMs:t,score:10000+Math.round((34000-t)/10)})
 }
 w.b[3].left=true;
 fills.length=0;game.hud(w,-1,{ctx,project});
 assert.deepEqual(fills.map(row=>row[0]).filter(t=>t.startsWith('#')),['#1','#1','#3'])
}
