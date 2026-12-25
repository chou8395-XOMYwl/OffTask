import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {partyApi} from './worker/party-api.mjs';
import './public/party-director.js';

let seed=177;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const C=globalThis.PartyCore,g=46,game=C.festival.games[g];
assert.equal(C.games[g],'Pocket Boxers');
assert.deepEqual(game.controls,['Left','Block','Right']);
const room=(n,bot=false)=>{
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+char,bot})),input:{}};
 C.world(s,g,1000);
 return s
};
function advance(s,ms){C.tick(s,s.world.born+ms)}
function press(s,i,hand,at){
 assert(C.drive(s.world,i,[hand,hand?0:-1],'skill',at,hand+1))
}
// A guard is judged on its original press even if it arrives after impact.
for(const lag of [0,50,150,200,250]){
 const s=room(2),w=s.world;
 advance(s,700);press(s,0,1);assert.equal(w.b[0].land,825);
 advance(s,750);assert.equal(game.labels(w,1)[1],'Block!');
 advance(s,800+lag);press(s,1,0,800);
 advance(s,1150);assert.equal(w.b[0].score,0);
 assert.equal(w.b[1].counter,1545);assert.match(game.hint(w,1),/\+4/);
 press(s,1,-1);assert.equal(w.b[1].land,1275);
 advance(s,1550);assert.equal(w.b[1].score,4)
}
{
 const s=room(4),w=s.world;
 advance(s,700);press(s,1,-1);
 advance(s,850);press(s,2,0,826);
 advance(s,1100);assert.equal(w.b[1].score,1);
 for(let j=0;j<15;j++){
  advance(s,1200+j*150);press(s,1,-1);
  assert(w.b[1].burst.length<=4,'bounded, individual punches');
  press(s,1,1);assert.equal(w.b[1].arm,-1,'simultaneous double press is one punch')
 }
 advance(s,3700);assert.equal(w.b[1].score,20);assert(w.b[2].ko);
 assert.equal(w.play.rings[1].winner,1);
 advance(s,4000);assert(!game.scenePose(w,w.b[1],1,1).hidden,'stay for the knockout');press(s,2,-1);assert.equal(w.b[2].land,0,'no late revenge after the KO');
 assert.deepEqual(game.labels(w,1),['Left','Block','Right']);
 advance(s,4500);assert.deepEqual(game.labels(w,1),['Cheer','Clap','Dance']);
 assert(game.scenePose(w,w.b[1],1,1).hidden);
 assert(!game.scenePose(w,w.b[0],0,1).hidden,'follow the active fight');
 assert(!game.scenePose(w,w.b[1],1,-1).hidden,'all rings stay on the TV');
 assert.match(game.hint(w,1),/Live ring A/);
 press(s,1,-1);advance(s,4800);assert(w.b[1].stageY>.3);
 for(const me of [1,-1]){
  const labels=[];
  const ctx=new Proxy({fillText:text=>labels.push(text)},{get:(o,k)=>o[k]??(()=>{})});
  game.hud(w,me,{ctx,project:()=>[200,200,30]});
  assert(labels.includes('P2 WOO!'));
  if(me===1)assert(labels.includes('LIVE A'))
 }
 assert.equal(w.b[1].score,20,'cheering is just for fun');
 advance(s,8500);assert.equal(w.play.round,2);
 press(s,1,1,8460);assert.equal(w.b[1].land,0,'a stale punch cannot touch the new opponent');
 for(let i=0;i<3;i++){advance(s,8500+i*300);assert(game.banner(w).endsWith(String(3-i)))}
}
// A response in the final recovery frames must not be eaten after
// a confirmed parry. Mashing during an untested guard gains nothing.
for(const parry of [false,true]){
 const s=room(2),w=s.world;
 advance(s,700);if(parry)press(s,0,1);
 advance(s,800);press(s,1,0);
 advance(s,1100);press(s,1,1);
 assert.equal(w.b[1].land,parry?1265:0);
 advance(s,1550);assert.equal(w.b[1].score,parry?4:0)
}
// After a KO, two idle corners and a score swing in another bout must
// never pull spectators away from the featured fight. TV retains all six.
{
 const s=room(12),w=s.world,[a,b,c]=w.play.rings;
 w.b[a.red].hits=15;w.b[b.red].hits=10;
 w.b[c.red].hits=13;w.b[c.blue].hits=12;
 advance(s,300);press(s,a.red,-1);
 advance(s,700);assert(w.b[a.blue].ko);
 advance(s,1100);assert.equal(w.play.spotlight,-1);
 advance(s,1400);assert.equal(w.play.spotlight,2);
 for(const seat of [a.red,a.blue]){
  assert.match(game.hint(w,seat),/Live ring C · 13–12/);
  assert(!game.scenePose(w,w.b[c.red],c.red,seat).hidden);
  assert(game.scenePose(w,w.b[b.red],b.red,seat).hidden)
 }
 assert.match(game.banner(w),/Live ring C/);
 w.b[b.red].hits=w.b[b.blue].hits=15;
 advance(s,1500);assert.equal(w.play.spotlight,2);
 const tags=[],ctx=new Proxy({fillText:v=>tags.push(v)},{get:(o,k)=>o[k]??(()=>{})});
 game.hud(w,-1,{ctx,project:()=>[250,200,50]});
 assert.deepEqual(tags.filter(v=>v.startsWith('LIVE')),['LIVE C']);
 assert(w.b.every((p,i)=>!game.scenePose(w,p,i,-1).hidden));
 const copy=JSON.parse(JSON.stringify(s));
 advance(copy,1600);assert.equal(copy.world.play.spotlight,2);
 advance(s,8500);assert.equal(w.play.spotlight,-1)
}
{
 const s=room(2),w=s.world;
 advance(s,300);press(s,0,-1);
 advance(s,500);press(s,0,1);
 assert.equal(game.labels(w,0)[0],'Left +2');
 advance(s,700);press(s,0,-1);advance(s,1100);
 assert.equal(w.b[1].forceTaken,2);
 assert.equal(w.b[0].score,4)
}
// Slightly faster than the physical limit still produces a flurry,
// never a backlog. Holding both thumbs down together earns one jab.
for(const beat of [50,100,120,125,140]){
 const s=room(2),w=s.world;
 for(let t=400;t<1400;t+=beat){
  advance(s,t);press(s,0,1,t);press(s,0,1,t);assert(w.b[0].burst.length<=5)
 }
 advance(s,1800);assert(w.b[0].hits>=7&&w.b[0].hits<=9,'cadence '+beat+'ms');
 assert.equal(w.b[0].burst.length,0)
}
// A held jab adds one uppercut. It cannot be triggered by a stale
// timer or by the other fist. Tap once on the wrong guard and it misses.
for(const lag of [0,150,250]){
 const s=room(2),w=s.world,[one,two]=w.b;
 advance(s,700+lag);press(s,0,1,700);assert.equal(one.land,825);
 advance(s,980+lag);
 C.drive(w,0,[-1,1],'skill',980,0);assert.equal(one.power,false);
 C.drive(w,0,[1,1],'skill',980,2);assert.equal(one.land,1280);assert(one.power);
 assert.equal(game.labels(w,1)[1],'Block!');
 C.drive(w,0,[1,1],'skill',980,2);
 advance(s,1600);assert.deepEqual([one.score,one.hits,two.score],[4,4,0]);
 for(let i=0;i<3;i++){
  advance(s,1700+i*800);press(s,0,-1);
  advance(s,1980+i*800);C.drive(w,0,[-1,1],'skill',1980+i*800,0)
 }
 advance(s,4200);assert.equal(one.hits,16);assert.equal(one.score,20);
 assert(two.ko&&one.victory);assert(two.stageY>.1);
 const next=w.play.next;
 advance(s,next);assert.equal(w.play.round,2);
 C.drive(w,0,[-1,1],'skill',next-1,0);
 assert.equal(one.land,0);assert.equal(one.power,false)
}
// A glove preview belongs only to the actor. It cannot award a hit or
// even touch an opponent's pose, including on a forecast frame.
{
 const s=room(12),w=s.world;
 advance(s,750);const saved=structuredClone(w),p={...w.b[2]};
 game.previewFist(w,p,[-1,0],775);
 assert.equal(p.arm,-1);assert.equal(p.land,900);
 assert.deepEqual(saved,w);assert.equal(p.score,w.b[2].score);
 assert.equal(game.corner(w,2),'Ring C · P3 vs P10')
}
// Same-tick knockouts always trade, even with rapid punching and a
// delayed final jab. A blocked attack never subtracts previously earned points.
for(const order of [[0,1],[1,0]]){
 const s=room(2),w=s.world;
 for(let j=0;j<12;j++){
  const t=700+j*150;advance(s,t);
  for(const i of order){
   if(j===11&&i===order[1])advance(s,t+250);
   press(s,i,j%2?-1:1,t)
  }
 }
 advance(s,2800);
 assert(w.b.every(p=>p.hits===16&&p.score===16&&p.ko));
 assert.equal(w.play.rings[0].winner,0)
}
{
 const s=room(12),w=s.world;
 for(let k=0;k<4;k++){
  const start=w.play.start;
  assert.equal(w.play.round,k+1);
  for(let j=0;j<12;j++){
   advance(s,start+1000+j*150);
   w.b.forEach((_,i)=>press(s,i,j%2?1:-1))
  }
  advance(s,start+3100);
  assert(w.play.result);
  assert(w.play.rings.every(r=>w.play.next===r.done+1000));
  advance(s,w.play.next-50);assert(!w.play.finished);
  advance(s,w.play.next)
 }
 assert(w.play.finished);assert.equal(w.t,16.2);
 assert(w.b.every(p=>p.score===64))
}
// Each human fights all four cards. Three unique opponents where
// possible, one title fight at the front and no ghost player seats.
for(let n=1;n<=12;n++){
 const s=room(n),w=s.world,met=w.b.map(()=>new Set());
 for(let k=0;k<4;k++){
  if(k)advance(s,w.play.next);
  const a=w.play;
  assert.equal(a.round,k+1);assert.equal(a.rings.length,Math.ceil(n/2));
  assert.deepEqual(a.rings.flatMap(r=>[r.red,r.blue]).filter(i=>i>=0).sort((a,b)=>a-b),w.b.map((_,i)=>i));
  assert.equal(a.rings.filter(r=>r.bag).length,n%2);
  for(const [i,p] of w.b.entries()){
   assert(Math.abs(p.x)<=4.65&&Math.abs(p.z)<=3.4);
   if(k<3)met[i].add(p.foe);
   if(p.foe>=0)assert.equal(w.b[p.foe].foe,i)
  }
  assert.equal(a.rings.filter(r=>r.title).length,Number(n>=2&&k===3));
  if(k===3&&n>=2){
   assert.equal(a.rings[0].red,n-1);assert.equal(a.rings[0].blue,n-2)
  }
  const saved=JSON.parse(JSON.stringify(s)),begin=w.play.start;
  for(let t=0;t<3;t++)for(const state of [s,saved]){
   advance(state,begin+700+t*1100);
   press(state,state.world.play.rings[0].red<0?0:state.world.play.rings[0].red,t%2?1:-1)
  }
  for(const state of [s,saved]){
   for(let t=2950;t<=7550&&!state.world.play.result;t+=50)advance(state,begin+t);
   assert.equal(state.world.play.round,k+1);
   assert.equal(state.world.play.next,Math.max(...state.world.play.rings.map(r=>r.done))+1000)
  }
  assert.deepEqual(w.b,saved.world.b);
  assert.deepEqual(w.play,saved.world.play);
  if(k===3&&n>=2)assert.equal(w.b[n-1].score,3*(n-1)+11,'3 clean hits and an 8-point belt');
  if(k===2)w.b.forEach((p,i)=>p.score=i*3)
 }
 for(const seen of met)assert.equal(seen.size,n<3?1:3)
}
// The bag replaces a missing partner in place. The other rings keep
// playing without losing their exchange or switching opponents.
{
 const s=room(6),w=s.world;
 advance(s,700);press(s,0,1);press(s,1,-1);
 const leaving=w.b[0].foe,old=w.b[1].foe;
 s.people[leaving].left=true;advance(s,800);
 assert.equal(w.b[0].foe,-1);assert(w.play.rings[0].bag);
 assert.equal(w.b[1].foe,old);assert.equal(w.b[1].land,825);
 advance(s,1500);assert.equal(w.b[1].score,1);
 advance(s,8500);
 assert(!w.play.rings.some(r=>[r.red,r.blue].includes(leaving)));
 assert.equal(w.play.rings.filter(r=>r.bag).length,1)
}
// Persistent room advancement and deterministic bots. A long poll or
// reconnect produces precisely the same wins and losses as foreground play.
for(const n of [2,3,5,8,11,12]){
 const s=room(n,true),copy=structuredClone(s);
 advance(s,34000);
 for(let t=50;t<=34000;t+=50)advance(copy,t);
 assert.deepEqual(s.world,copy.world);
 assert(s.world.b.every(p=>p.score>=0&&p.score<=84));
 assert(s.world.b.some(p=>p.score>0))
}
for(const n of [2,3,12]){
 const s=room(n);
 C.lobby(s,1000);assert(C.intro(s,g,1000));C.update(s,s.until);
 const w=s.world;
 assert.equal(s.phase,'action');assert.equal(s.until-s.since,34000);
 advance(s,800);press(s,1,1);
 advance(s,1600);
 for(const i of [-1,0,n-1]){
  const snap=C.snapshot(s,i,i===0,w.at);
  assert.deepEqual(snap.world.play,w.play);
  assert.deepEqual(JSON.parse(JSON.stringify(snap.world.b)),w.b);
  assert.equal(game.banner(snap.world),game.banner(w))
 }
 C.update(s,s.until);
 assert.equal(s.phase,'done');assert(s.start[1].score>=1);
 assert.equal(s.start[0].score,0,'idle players never score')
}
// Exercise the shipped scene helpers, including the full six-ring
// display, a sleeping/reloaded room and the low-motion fallback.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const env={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),env);
const project=(x,z)=>[180+33*x,190+28*z,33];
for(const reduce of [true,false]){
 globalThis.matchMedia=()=>({matches:reduce});
 const root=new THREE.Group(),frame=game.art(root,env.PartyArt.arenaTools);
 // The neutral contact appears at impact, before score settlement.
 {
  const s=room(2),w=s.world;
  advance(s,500);press(s,0,-1);advance(s,650);
  w.visualT=.625;
  const lights=()=>{
   frame(w,.625,0);
   return root.getObjectByName('boxing.lights').count
  };
  const saved=w.b[0].burst,visible=lights();
  w.b[0].burst=[];w.b[0].land=0;
  assert.equal(visible-lights(),reduce?0:2);
  w.b[0].burst=saved;
  assert.equal(w.b[0].score,0);
  advance(s,650);press(s,0,1);
  w.visualT=.800;
  assert.match(game.hint(w,1),/Combo/);
  assert.equal(game.labels(w,1)[1],'Block!')
 }
 // On taller multi-ring cards the crowd should be in the open space
 // above the fighters and below the corners. It stays still in low motion.
 for(const n of [4,6,12]){
  const w=room(n).world,pose=game.scenePose(w,w.b[0],0,-1),s=pose.scale/.497;
  const crowd=t=>{
   frame({...w,visualT:t},t,-1);
   const mesh=root.getObjectByName('boxing.gloves'),heights=[],m=new THREE.Matrix4();
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,m);
    if(m.elements[14]<-1.12*s)heights.push(m.elements[13])
   }
   assert.equal(heights.length,10*w.play.rings.length);
   assert(heights.slice(0,10).every(y=>y>pose.y+1.21*s));
   assert.equal(root.children.length,4,'audience shares existing draw calls');
   return heights
  };
  const a=crowd(.3),b=crowd(.6);
  if(reduce)assert.deepEqual(a,b);
  else assert.notDeepEqual(a,b)
 }
 for(const n of [1,2,5,11,12]){
  const s=room(n,true),w=s.world;
  for(const t of [0,770,1200,1580,2525,3591,7490,8510,17200,25100,27700,34000]){
   advance(s,t);const display=structuredClone(w);display.visualT=t/1000;
   game.preview(display,reduce);
   for(const me of [-1,0,n-1]){
    frame(display,display.t,me);game.fallback(ctx,display,project,me);
    game.foreground(ctx,display,project,me);
    game.hud(display,me,{ctx,project});
    assert(!/undefined|NaN/.test(game.hint(display,me)));
    assert.equal(game.labels(display,me).length,3);
    root.updateMatrixWorld(true);
    for(const name of ['ring','gloves','lights','poles']){
     const mesh=root.getObjectByName('boxing.'+name);
     assert(mesh.count>0&&mesh.count<mesh.instanceMatrix.count);
     assert(mesh.instanceMatrix.array.every(Number.isFinite))
    }
   }
  }
 }
}
// Every renderer uses the same ring transform. A TV wall has all fights
// while each phone has exactly one, with readable corners and no change to
// gameplay coordinates. The bag still takes up one full corner.
{
 const root=new THREE.Group(),draw=game.art(root,env.PartyArt.arenaTools);
 for(let n=1;n<=12;n++){
  const s=room(n),w=s.world;
  s.people[0].name='Clockwork';
  for(let round=1;round<=4;round++){
   while(w.play.round<round&&!w.play.finished)C.tick(s,w.at+50);
   assert.equal(w.play.round,round);
   advance(s,w.play.start+800);
   const copy=structuredClone(w);
   for(const me of [-1,...w.b.keys()]){
    const active=me>=0?w.b[me].ring:null;
    const focus=me>=0;
    const [W,H]=focus?[360,740]:[1280,720];
    globalThis.innerWidth=W;globalThis.innerHeight=H;
    const poses=w.b.map((p,i)=>game.scenePose(w,p,i,me));
    const f=PartyDirector.frame(g,W,H,focus,false,n>7,false,n);
    const u=H/f.height,view=(x,z,y)=>[W*.5+x*u,H*f.center+u*(z*Math.sin(f.pitch)-(y-f.lift)*Math.cos(f.pitch)),u];
    assert(f.pitch<.2&&!f.perspective);
    assert.equal(poses.filter(p=>!p.hidden).length,focus?w.b[me].foe<0?1:2:n);
    const cards=[];
    for(const [k,r] of w.play.rings.entries()){
     const seats=[r.red,r.blue].filter(i=>i>=0);
     if(focus&&active!==k){
      for(const j of seats)assert(poses[j].hidden);
      continue
     }
     const [a,b]=seats.map(i=>poses[i]);
     if(b){
      assert(a.x<b.x&&a.y===b.y&&a.z===b.z&&a.scale===b.scale);
      assert(a.yaw>0&&b.yaw<0,'rivals must face inwards');
      if(focus)assert(Math.abs(a.x+b.x)<1e-8)
     }
     const headspace=2.7*a.scale;
     for(const i of seats){
      const p=poses[i],left=view(p.x-p.scale,p.z,p.y),right=view(p.x+p.scale,p.z,p.y+headspace);
      assert(left[0]>0&&right[0]<W&&left[1]<H*.9&&right[1]>H*.12);
      if(focus)assert(p.scale>.88)
     }
     const center=b?(a.x+b.x)/2:a.x+Math.sign(a.yaw)*.97*.927*a.scale/.497;
     assert(cards.every(v=>Math.abs(center-v.x)>a.scale*7.5||Math.abs(a.y-v.y)>3.4*a.scale));
     cards.push({x:center,y:a.y})
    }
    assert.equal(cards.length,focus?1:w.play.rings.length);
    draw(w,w.t,me);
    const shadows=root.getObjectByName('boxing.poles');
    const gloveMesh=root.getObjectByName('boxing.gloves');
    assert(gloveMesh.count>=cards.length*16);
    const m=new THREE.Matrix4(),marks=[];
    for(let i=0;i<shadows.count;i++){
     shadows.getMatrixAt(i,m);
     if(Math.abs(m.elements[0]-.51*poses[focus?me:0].scale/.497)<1e-5)
      marks.push(new THREE.Vector3().setFromMatrixPosition(m))
    }
    assert.equal(marks.length,2*cards.length);
    for(const p of poses)if(!p.hidden)
     assert(marks.some(m=>Math.abs(m.x-p.x)<.001&&Math.abs(m.y-p.y)<.03),JSON.stringify({n,round,me,p,marks}));
    const tags=[];
    ctx.fillText=(text,x,y,width)=>{
     assert(x-width/2>=0&&x+width/2<=W&&y>H*.11&&y<H*.9);
     tags.push(text)
    };
    game.hud(w,me,{ctx,project:view,people:s.people});
    assert.equal(tags.filter(t=>/^(CPU|YOU|P[0-9]+)( |$)/.test(t)).length,cards.length*2);
    assert.equal(tags.filter(t=>/^★?[A-F]$/.test(t)).length,cards.length);
    if(focus)assert(tags.includes('YOU'));
    else assert(tags.some(t=>t.includes('Clockwo')))
   }
   assert.deepEqual(w,copy)
  }
 }
}
// Exercise the real room database in both modes. A block pressed just
// before impact counts through the entire correction limit. A guard a
// millisecond late must fail even if it arrives in the same physics tick.
{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
 const env={DB:{prepare(sql){
  const q=db.prepare(sql);
  return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
 }}};
 const clock=Date.now;
 let time=clock();
 Date.now=()=>time;
 for(const partyMode of ['couch','remote']){
  const tv=partyMode==='couch',keys=[0,1,2].map(()=>crypto.randomUUID());
  let code;
  async function call(i,action='poll',data={}){
   const body=JSON.stringify({key:keys[i],code,action,...data});
   const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
   const snap=await res.json();
   assert.equal(res.status,200,partyMode+' '+action+' '+snap.error);return snap
  }
  code=(await call(tv?2:0,'create',{tv,partyMode,name:'One',char:0})).code;
  if(tv)await call(0,'join',{name:'One',char:0});
  await call(1,'join',{name:'Two',char:1});
  // Same hands and times. P2's first punch arrives after the second,
  // and is retried with a different vector. Repeat after settlement.
  {
   const intro=await call(0,'start',{game:46,intro:true});
   time=intro.until;
   const live=await call(0),born=live.world.born;
   const jab=(i,t,hand,lag,seq=t)=>{
    time=born+t+lag;
    return call(i,'drive',{phase:'action',turn:live.turn,seq,pressedAt:born+t,skill:'skill',button:hand+1,vector:[hand,hand?0:-1]})
   };
   for(const base of [500,1300]){
    await jab(0,base,-1,25);
    for(const i of [0,1])await jab(i,base+125,1,25);
    await jab(1,base,-1,200);
    await jab(1,base+200,0,10,base);
    for(const i of [0,1])await jab(i,base+250,-1,25);
    time=born+base+700;
    const view=await call(tv?2:1);
    const score=base===500?4:8;
    assert.deepEqual(view.world.b.map(p=>p.score),[score,score]);
    assert.equal(view.world.b[1].actionSeq.skill,base+250);
    assert(!JSON.stringify(view).includes('tapHistory'))
   }
   // Guard overtaken by our own jab. It must cancel the jab and
   // block the other corner's punch, exactly once.
   await jab(0,2300,1,25);
   await jab(1,2450,1,25);
   await jab(1,2400,0,250);
   time=born+3000;
   const end=await call(tv?2:1);
   assert.deepEqual(end.world.b.map(p=>p.score),[8,8]);
   assert.equal(end.world.b[1].counter,3145);
   await call(0,'lobby')
  }
  // Two punches land on one guard. At 920 only the first block is
  // confirmed. At 1080 the second is available, even if the first
  // counter was overtaken and arrives after both confirmations.
  for(const lag of [0,240]){
   const intro=await call(0,'start',{game:46,intro:true});
   time=intro.until;
   const live=await call(0),born=live.world.born;
   const taps=[[0,500,0,0],[1,500,-1,25],[1,650,1,25],[0,920,-1,lag],[0,1080,1,25]];
   for(const [i,t,hand,delay] of taps.sort((a,b)=>(a[1]+a[3])-(b[1]+b[3]))){
    time=born+t+delay;
    await call(i,'drive',{phase:'action',turn:live.turn,seq:t,pressedAt:born+t,skill:'skill',
     button:hand+1,vector:[hand,hand?0:-1]})
   }
   time=born+1600;
   assert.deepEqual((await call(tv?2:1)).world.b.map(p=>p.score),[8,0]);
   await call(0,'lobby')
  }
  for(const lag of [0,50,100,150,200,250])for(const at of [800,824,826]){
   const intro=await call(0,'start',{game:46,intro:true});
   time=intro.until;
   const live=await call(0),born=live.world.born;
   async function send(i,t,delay,vector,button){
    time=born+t+delay;
    return call(i,'drive',{phase:'action',turn:live.turn,seq:t,pressedAt:born+t,skill:'skill',button,vector})
   }
   await send(1,700,0,[-1,0],0);
   await send(0,at,lag,[0,-1],1);
   time=born+1550;
   const read=await call(tv?2:1);
   assert.equal(read.world.b[0].counter,at<825?1545:0);
   assert.equal(read.world.b[1].hits,at<825?0:1);
   assert.deepEqual(read.world.b,(await call(0)).world.b);
   await send(1,2400,lag,[1,0],2);
   const held=await send(1,2680,lag,[1,1],2);
   assert(held.world.b[1].power);
   assert.equal(held.world.b[1].land,2980);
   time=born+3700;
   const resolved=await call(tv?2:0);
   assert.equal(resolved.world.b[1].hits,at<825?4:5);
   await call(0,'lobby')
  }
 }
 Date.now=clock;db.close()
}
console.log('Pocket Boxers passed 1–12 seats, simultaneous fights, rotation, CPU bags, charged punches, 0–250 ms TV and Remote guards, counters, double KO, title bout, persistence, TV and Remote renders.');
