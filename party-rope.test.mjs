import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {api} from './worker/server.mjs';
import './public/party-rope.js';
import './public/party-motion.js';
import './public/party-director.js';
const C=globalThis.PartyCore,F=C.festival,g=47,game=F.games[g];
const ms=t=>Math.round(1000*t);
const tick=(s,t)=>C.tick(s,s.world.born+ms(t));
function room(n,seed=84,bots=false){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+(char+1),bot:bots})),input:{}};
 const w=C.world(s,g,10000);
 w.seed=seed;F.start(s,w);
 return s
}
const jump=(w,i,t=w.t)=>C.drive(w,i,[1,0],'skill',ms(t),0);

// Halfway through the lead-in, both countdown bars have advanced
// from their own edge to halfway between the edge and the star.
{
 const {world:w}=room(4),segments=[];
 let start;
 const ctx=new Proxy({moveTo(x){start=x},lineTo(x){segments.push([start,x])}},
  {get:(o,k)=>o[k]??(()=>{})});
 w.visualT=w.play.go-.25;
 game.hud(w,-1,{ctx,project:()=>[200,80,40]});
 const half=6.27*20;
 for(const side of [-1,1])assert(segments.some(([a,b])=>
   Math.abs(a-200-side*half)<1e-5&&Math.abs(b-200-side*half/2)<1e-5));
}

// A tap exactly on a marked boundary counts. Late arrivals are judged on
// the original timestamp, duplicate presses cannot change the same jump.
{
 const s=room(6),w=s.world,a=w.play;
 tick(s,a.go-.05);jump(w,0,a.go-.001);
 tick(s,a.go+.05);jump(w,0);jump(w,1,a.go);
 tick(s,a.end-.20);jump(w,2);
 tick(s,a.end+.05);jump(w,3,a.end+.001);
 tick(s,a.end+.20);jump(w,4,a.end);jump(w,5,a.end-.05);
 assert.deepEqual(w.b.map(p=>p.clear),[false,true,true,false,true,true]);
 tick(s,a.end+.25);assert.equal(a.turn,0);
 const restore=JSON.parse(JSON.stringify(s)),close=a.end+.30;
 tick(s,close);tick(restore,close);assert.deepEqual(w,restore.world);
 assert.equal(a.turn,1);assert.equal(a.left,6);
 assert.deepEqual(w.b.map(p=>p.score),[0,1,1,0,1,1]);
 assert.deepEqual(w.b.map(p=>p.rescue===close),[true,false,false,true,false,false]);
 // One miss is recoverable in opening heats. A second sends you to
 // the cheer line, and missing players without an input get no save.
 tick(s,a.end-.20);jump(w,2);tick(s,a.end+.30);
 assert.deepEqual(w.b.map(p=>!!p.tripped),[true,false,false,true,false,false]);
 tick(s,a.end-.20);jump(w,2);jump(w,0);
 assert.equal(w.b[0].cheer,w.t);assert.equal(w.b[0].beatCheers,1);
 const before=game.hint(w,2);
 assert.doesNotMatch(game.hint(w,-1),/in sync/);
 jump(w,3);jump(w,3);
 for(const me of [-1,0,3])assert.match(game.hint(w,me),/2 cheering in sync/);
 assert.equal(game.hint(w,2),before,'a group cheer cannot replace a live jumper’s cue');
 assert.equal(w.b[3].beatCheers,1);
 assert.doesNotMatch(game.hint({...w,visualT:a.end+.66},-1),/in sync/);
 tick(s,a.end+.30);
 assert(a.result);assert.deepEqual(a.winners,[2]);
 assert.deepEqual(w.b.map(p=>p.score),[0,1,8,0,1,1]);
 assert(w.b[0].stageScale<.7);tick(s,a.next);
 assert.equal(a.round,2);
 assert(w.b.every(p=>!p.tripped&&p.stageScale===1&&p.z===p.row));
}

// A legal first-frame or contact-frame jump is visibly clear at
// crossing, and cannot bounce into a second jump on settlement.
{
 const s=room(2),w=s.world,a=w.play;
 tick(s,a.go+.05);jump(w,0,a.go);
 tick(s,a.end);jump(w,1,a.end);
 w.visualT=a.end;game.preview(w,false);
 assert(w.b.every(p=>p.stageY>.225));
 tick(s,a.end+.30);w.visualT=w.t;game.preview(w,false);
 assert(w.b.every(p=>p.stageY<.02))
}
// All players clear the course. Quick pairs and reversals still have a
// legal window, even at maximum speed and with a delayed preceding hop.
for(let n=1;n<=12;n++){
 const s=room(n,15*n),w=s.world,a=w.play;
 let clears=0,wins=0,flips=0,pairs=0,showdowns=0;
 for(let r=1;r<=3;r++){
  assert.equal(a.round,r);
  assert.equal(a.left,n);
  const marks=w.b.map((p,i)=>game.scenePose(w,p,i,-1));
  for(const [i,spot] of marks.entries()){
   assert.equal(spot.z,0,'all takeoffs share one x-axis');
   assert.equal(spot.x,w.b[i].x,'impact effects originate at the actual feet');
   assert(Math.abs(spot.x)+spot.scale<4.10,'uprights must stay outside the jumping line');
   assert(spot.scale>.25&&spot.scale<=.70);
   for(let j=0;j<i;j++)assert(spot.x-marks[j].x>2.6*spot.scale,'room for mascots and mittens')
  }
  for(let j=0;j<a.marks.length;j++){
   assert.equal(a.turn,j);
   const after=a.end+.30;
   assert(ms(a.go-w.t)>=100);
   assert(ms(a.end-a.go)>=370);
   if(j<2)assert.equal(ms(a.end-a.go),j===0?680:610);
   const late=a.end-.05,ideal=(a.go+a.end)/2;
   const cue=game.read({...w,visualT:a.go});
   assert(cue.lit);assert(!game.read({...w,visualT:a.go-.001}).lit);
   if(cue.flip)flips++;
   if(cue.again)pairs++;
   assert(!cue.perfect);
   const center=game.read({...w,visualT:ideal});
   assert(center.perfect);
   assert.equal(cue.sudden,a.sudden);
   if(a.sudden){
    assert.match(game.banner({...w,visualT:a.go-.10}),/Sudden death/);
    showdowns++
   }else clears++;
   tick(s,ideal+.20);
   jump(w,0,ideal);
   tick(s,late+.20);
   for(let i=1;i<n;i++)jump(w,i,late);
   tick(s,after);
   assert.equal(a.result,j===a.marks.length-1);
  }
  if(n===1||r===3){
   assert.deepEqual(a.winners,[0]);wins++
  }else{
   assert.equal(a.shared,n);assert.deepEqual(a.winners,[]);assert.match(game.banner(w),/made it/)
  }
  assert.equal(w.b[0].score,clears+5*wins);
  assert(w.b.slice(1).every(p=>p.score===clears));
  tick(s,a.next)
 }
 assert.equal(clears,20);assert.equal(wins,n===1?3:1);assert.equal(showdowns,n===1?0:1);
 assert.equal(flips,2);assert.equal(pairs,2);
 assert(a.finished&&w.t<=game.seconds)
}
{
 const s=room(2),w=s.world,a=w.play;
 while(!a.result){
  tick(s,a.end-.2);jump(w,0);jump(w,1);tick(s,a.end+.30)
 }
 assert.equal(a.shared,2);assert.deepEqual(a.winners,[]);
 // If everybody is clipped, nobody gets a free win next time.
 tick(s,a.next);tick(s,a.end+.30);
 assert(a.result);assert(!a.winners.length);assert(w.b.every(p=>p.score===5))
}
{
 const s=room(3),w=s.world,a=w.play;
 tick(s,a.end-.15);jump(w,0);jump(w,1);
 s.people[1].left=true;
 tick(s,a.end+.30);
 assert.deepEqual(a.winners,[0]);
 assert.equal(w.b[1].score,0);
 tick(s,a.next);assert.equal(a.left,2)
}
{
 const s=room(12),w=s.world;
 tick(s,game.seconds);assert(w.play.finished&&w.b.every(p=>p.score===0))
}

// A last-instant first jump cannot suppress an early second takeoff when
// the second gold window opens less than a full animation later.
{
 const s=room(2),w=s.world,a=w.play;
 let short=0;
 while(!a.finished){
  if(a.result){tick(s,a.next);continue}
  const at=a.turn%2?ms(a.go):ms(a.end);
  tick(s,at/1000+.2);
  if(at-ms(w.b[0].leap)<600)short++;
  jump(w,0,at/1000);jump(w,1,at/1000);
  assert(w.b.every(p=>p.clear));
  tick(s,a.end+.30)
 }
 assert(short>0&&w.b.every(p=>p.score===20))
}

// The very last jump, rather than a hidden sum of timing errors, decides
// tied rounds. Both edges of the painted band count. A peer that heard
// the bell first may not turn a slower valid press into a loss.
for(const lag of [0,50,150,200,250]){
 const s=room(6),w=s.world,a=w.play;
 for(let round=1;round<=3;round++){
  while(!a.sudden&&!a.result){
   const delay=[.10,.13,.25,.29,.34,.35];
   for(let i=0;i<w.b.length;i++){
    const at=a.go+delay[i];tick(s,at+lag/1000);jump(w,i,at)
   }
   tick(s,a.end+.30)
  }
  if(round<3){assert.equal(a.shared,6);tick(s,a.next);continue}
  const copy=structuredClone(s);
  const star=(a.go+a.end)/2,offset=[-101,-100,-20,52,100,101];
  assert.equal(a.left,6);
  for(let i=0;i<w.b.length;i++){
   const press=star+offset[i]/1000;
   const light=game.read({...w,visualT:press});
   assert.equal(light.perfect,i>=1&&i<=4);
   for(const state of [s,copy]){
    tick(state,press+lag/1000);
    jump(state.world,i,press);
    jump(state.world,i,star);
    assert.equal(state.world.b[i].perfect,light.perfect)
   }
  }
  tick(s,a.end+.30);tick(copy,a.end+.30);assert.deepEqual(w,copy.world);
  assert.deepEqual(a.winners,[1,2,3,4]);
  assert.match(game.banner(w),/Tie/);
  assert.match(game.hint(w,2),/Perfect/);
  tick(s,a.next)
 }
 assert(a.finished);assert.equal(w.t,32.7);
 assert.deepEqual(w.b.map(p=>p.score),[20,25,25,25,25,20])
}

// On the real shared timeline, the phone can draw its takeoff immediately.
// A paired TV and a returning phone see the exact same light. No preview
// can award points before the room has judged a crossing.
{
 const s=room(4);
 C.lobby(s,10000);
 assert(C.intro(s,g,10000));C.update(s,s.until);
 const w=s.world,a=w.play;
 tick(s,a.go-.08);
 const phone=C.snapshot(s,1,false,w.at),tv=C.snapshot(s,-1,false,w.at);
 assert.equal(phone.world.seed,undefined);
 const baseline=JSON.stringify(phone);
 const m=C.motion();
 m.accept(phone,1010,180,false);
 const press=w.born+ms(a.go+.05);
 m.input(1025,[1,0],1,'skill',0,press);
 const when=a.go+.16,predicted=m.frame(1125);
 const copy=structuredClone(phone.world);
 copy.visualT=when;
 Object.assign(copy.b[1],predicted[1]);
 game.preview(copy,false);
 assert(copy.b[1].stageY>.15&&copy.b[1].score===0);
 const display={...tv.world,visualT:when};
 assert(game.read(display).lit);
 assert.equal(game.banner(display),game.banner(copy));
 assert.equal(JSON.stringify(phone),baseline);
 assert.equal(w.b[1].leap,-1);
 tick(s,a.go+.25);jump(w,1,(press-w.born)/1000);
 tick(s,a.end+.3);
 assert.equal(w.b[1].score,6);
 const back=C.snapshot(JSON.parse(JSON.stringify(s)),1,false,w.at);
 assert.equal(back.world.b[1].score,C.snapshot(s,-1,false,w.at).world.b[1].score);
 assert.equal(back.world.b[1].score,w.b[1].score);
 C.update(s,s.until);assert.equal(s.phase,'done');assert.equal(s.start[1].score,6)
}

// Compare using the actual cue with blind repeated taps in the same room.
// Include one complete long poll and a render every 50 ms on identical bots.
let careful=0,casual=0,mashing=0;
for(let seed=1;seed<=40;seed++){
 const bots=room(8,seed,true),copy=structuredClone(bots);
 tick(bots,game.seconds);
 for(let j=1;j<=game.seconds*20;j++)tick(copy,j/20);
 assert.deepEqual(copy.world,bots.world);
 const s=room(3,seed),w=s.world,a=w.play;
 for(let j=0;j<game.seconds*20&&!a.finished;j++){
  const t=w.t;
  if(!a.result&&!w.b[0].clear&&t>=a.go+.22)jump(w,0);
  if(!a.result&&!w.b[1].clear&&t>=a.go+.18+F.rand(seed+21*a.round+71*a.turn)*.38)jump(w,1);
  if((j+seed)%3===0)jump(w,2);
  tick(s,t+.05)
 }
 careful+=w.b[0].score;casual+=w.b[1].score;mashing+=w.b[2].score
}
assert(careful>casual&&casual>mashing);

// Run the same stage for a phone and a TV. Compare the physical cable
// to the feet at crossing and make sure a resumed game cannot mutate
// the shared room. The whole line must still fit after a replay.
const T=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const env={THREE:T,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),env);
const root=new T.Group(),draw=game.art(root,env.PartyArt.arenaTools);
const angle=7*Math.PI/180;
const count=root.children.length,project=(x,z,y=0)=>[180+32*x,200+32*(z*Math.sin(angle)-y*Math.cos(angle)),32];
for(const n of [12,4,6,11]){
 const s=room(n,56),w=s.world,a=w.play;
 function check(t){
  tick(s,t);
  const before=JSON.stringify(w);
  for(const i of [-1,n-1]){
   draw(w,t,i);game.fallback(ctx,w,project,i);game.foreground(ctx,w,project,i);game.hud(w,i,{ctx,project});
   root.updateMatrixWorld(true);
   root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
   assert.equal(root.children.length,count)
  }
  assert.equal(before,JSON.stringify(w));
  const copy=structuredClone(w);
  copy.visualT=w.t+.05;game.preview(copy,false);game.preview(copy,true);
  assert(copy.b.every(p=>Number.isFinite(p.x+p.z+p.stageY+p.stageScale+p.stageRoll)))
 }
 check(0);
 const showdown=room(n,56);
 const q=showdown.world.play;
 while(!q.sudden){
  if(q.result){tick(showdown,q.next);continue}
  tick(showdown,q.end-.2);
  for(let i=0;i<n;i++)jump(showdown.world,i);
  tick(showdown,q.end+.30)
 }
 for(const t of [q.go-.3,q.go,q.go+.25,q.end,q.end+.30]){
  tick(showdown,t);
  const bonus=showdown.world;
  if(t===q.go+.25)for(let i=0;i<n;i++)jump(bonus,i);
  const before=structuredClone(bonus);
  for(const i of [-1,n-1]){
   draw(bonus,t,i);game.fallback(ctx,bonus,project,i);game.foreground(ctx,bonus,project,i);game.hud(bonus,i,{ctx,project});
   root.updateMatrixWorld(true);
   root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
   assert.equal(root.children.length,count)
  }
  assert.deepEqual(bonus,before)
 }
 for(let j=0;j<3;j++){
  check(a.go);check(a.end-.2);jump(w,0);check(a.end);
  const pos=new T.Vector3();
  const cables=root.getObjectsByProperty('name','rope.cable');
  assert.equal(cables.length,1);
  pos.setFromMatrixPosition(cables[0].matrixWorld);
  assert(pos.y>=.10&&pos.y<=.13);
  assert(w.b.every(p=>Math.abs(p.row-pos.z)<1e-6));
  assert(w.b[0].stageY>pos.y);
  assert(game.scenePose(w,w.b[0],0).y>pos.y+.072);
  check(a.end+.3);check(a.end+1.10);
  for(let k=1;k<n;k++){
   const p=game.scenePose(w,w.b[k],k,-1);
   assert(p.z>1.5&&p.y<-.70&&p.scale<.21,'players out of play sit in front of the stage')
  }
  check(a.next)
 }
}
// A crossing is at exactly the same depth for every player. The near
// half of the arc goes in front of the puppets and the far half behind.
{
 const s=room(12),w=s.world,a=w.play;
 let pass='';
 const braid=[];
 const pencil=new Proxy({setLineDash:v=>{if(v.length)braid.push(pass)}},{get:(obj,key)=>obj[key]??noop});
 let near=0,far=0;
 for(let frame=0;frame<=80;frame++){
  const view={...w,visualT:a.marks[1]*frame/80};
  draw(view,view.visualT,-1);
  root.updateMatrixWorld(true);
  const cable=root.getObjectByName('rope.cable');
  const {y,z}=new T.Vector3().setFromMatrixPosition(cable.matrixWorld);
  assert(Math.abs(Math.hypot(y-1.36,z)-1.245)<.00001,'drum and cable must rotate together');
  if(z>.01)near++;else far++;
  braid.length=0;
  pass='rear';game.fallback(pencil,view,project,-1);
  pass='front';game.foreground(pencil,view,project,-1);
  assert.deepEqual(braid,[z>.01?'front':'rear']);
  for(const name of ['rope.cues','rope.lights','motion47','contact47']){
   const item=root.getObjectByName(name);
   assert(item.count<=item.instanceMatrix.count&&(name==='motion47'&&!game.read(view).lit||item.count>0),name);
   assert(item.instanceMatrix.array.every(Number.isFinite))
  }
 }
 assert(near>20&&far>20)
}
// In both orientations the timing rail clears the TV score and controls.
// Horizontal reservation includes both cranks, even for a single jumper.
for(const [W,H,phone] of [[320,568,true],[390,844,true],[844,390,true],[1280,720,false],[1920,1080,false]]){
 const s=room(12),w=s.world;
 const view=PartyDirector.frame(g,W,H,phone,false,true,false,12);
 const u=H/view.height,c=Math.cos(view.pitch),d=Math.sin(view.pitch);
 const lens=(x,z,y=0)=>[W/2+x*u,view.center*H+u*((view.lift-y)*c+z*d),u];
 assert(view.pitch<=10*Math.PI/180&&!view.perspective,'rope view must be head-on');
 const top=lens(0,0,3.35)[1]-Math.max(6,u*.185)*1.65;
 const bottom=lens(0,2.23,-1.02)[1];
 assert(top>H*.14&&bottom<H*(phone?.70:.92));
 assert(lens(-5.19,0)[0]>0&&lens(5.19,0)[0]<W);
 const xs=w.b.map((p,i)=>game.scenePose(w,p,i));
 assert(xs.every((p,i)=>!i||lens(p.x,0)[0]-lens(xs[i-1].x,0)[0]>(p.scale+xs[i-1].scale)*u));
 game.hud(w,phone?0:-1,{ctx,project:lens})
}
// Repeat a complete three-round tie via the room API. Host and guest trade
// the slower connection, with a rejoin on the first bonus. A skipped-frame
// display must still agree on the bonus, its timing and the final podium.
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const runtime={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...params){return {first:async()=>q.get(...params),run:async()=>q.run(...params)}}}
}}};
const native=Date.now;
let now=1800000000000;
Date.now=()=>now;
for(const partyMode of ['couch','remote','hybrid']){
 const keys=[0,1,2].map(()=>crypto.randomUUID());
 const tv=partyMode!=='remote',watch=tv?2:1;
 let code;
 async function call(i,action='poll',params={}){
  const body=JSON.stringify({code,action,key:keys[i],...params});
  const response=await api(new Request('https://example.org/api/party',{method:'POST',body,headers:{'content-type':'application/json'}}),runtime);
  const s=await response.json();
  assert.equal(response.status,200,partyMode+' '+action+' '+s.error);
  return s
 }
 const seat=i=>({name:'Jumper '+i,char:i});
 code=(await call(tv?2:0,'create',{tv,partyMode,...seat(0)})).code;
 if(tv)await call(0,'join',seat(0));
 await call(1,'join',seat(1));
 const intro=await call(0,'start',{game:g,intro:true});
 now=intro.until;
 let view=await call(watch),swings=0,bonuses=0;
 assert.equal(view.me,tv?-1:1);
 const {born}=view.world;
 while(view.phase==='action'&&!view.world.play.finished){
  const a=view.world.play;
  if(a.result){
   if(a.round<3){assert.equal(a.shared,2);assert.deepEqual(a.winners,[])}else assert.deepEqual(a.winners,[0,1]);
   now=born+ms(a.next);view=await call(watch);continue
  }
  if(a.sudden){
   bonuses++;
   if(bonuses===1)assert.deepEqual((await call(1,'join')).world,view.world)
  }
  const pressedAt=born+(a.sudden?ms(a.go)+350:ms(a.end));
  const tap={turn:view.turn,phase:'action',skill:'skill',button:0,vector:[1,0],seq:++swings,pressedAt};
  now=pressedAt;await call(swings%2,'drive',tap);
  now+=250;
  const delayed=await call(1-swings%2,'drive',tap);
  assert(delayed.world.b.every(p=>p.clear&&p.perfect===a.sudden));
  assert.deepEqual((await call(watch)).world,delayed.world);
  now=born+ms(a.end)+300;view=await call(watch)
 }
 assert.equal(swings,21);assert.equal(bonuses,1);
 assert.equal(view.phase,'done');
 assert.deepEqual(view.start.map(p=>p.score),[25,25]);
 for(const seat of [0,1])assert.deepEqual((await call(seat)).start,view.start)
}
Date.now=native;db.close();
console.log('Rope Riot passed 1–12 seats, perfect jumps, sudden death, TV/Remote/Hybrid ties and 250 ms delays. Timed, casual and repeated scores',careful/40,casual/40,mashing/40);
