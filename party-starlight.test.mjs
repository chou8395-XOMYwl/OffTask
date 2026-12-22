import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {partyApi} from './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
function room(g,n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,10000);assert(C.intro(s,g,10001));C.update(s,s.until);
 assert.equal(s.phase,'action');assert.equal(s.until-s.since,30000);
 return s
}
const view=(s,i)=>JSON.parse(JSON.stringify(C.snapshot(s,i,i===0,s.world.at)));
const put=(p,m,dx=0,dz=0)=>Object.assign(p,{x:m.x+dx,z:m.z+dz,vx:0,vz:0});
{
 const s=room(58,2),w=s.world,p=w.b[0];
 C.drive(w,0,[0,0],'skill');C.tick(s,w.at+300);
 assert(p.score>8&&Math.hypot(p.x,p.z)<1,'first neutral Zip leads into the action')
}
// Dye is conserved through every steal. Releasing the stick on a patch
// cannot continually collect it. A short press gives a wide zip.
{
 const s=room(58,2),w=s.world,[p,q]=w.b;
 put(p,{x:-2.4,z:0});put(q,{x:3,z:2});
 C.drive(w,0,[1,0]);
 C.tick(s,w.at+600);
 const painted=p.score;assert(painted>5);
 C.drive(w,0,[0,0]);C.tick(s,w.at+100);
 put(q,{x:-2.4,z:0});
 C.drive(w,1,[1,0],'skill');C.tick(s,w.at+350);
 assert(q.score>painted&&q.steals>0&&p.score<painted);
 assert.equal(p.score+q.score,w.play.cloth.filter(x=>x!==-1).length);
 assert(w.play.cloth.every(x=>x>=-1&&x<2));
 s.people[1].left=true;C.tick(s,w.at+50);
 assert(!w.play.cloth.includes(1));assert.equal(q.score,0);
 C.tick(s,s.until);const end=w.play.cloth.slice();
 C.tick(s,s.until+50);assert.deepEqual(w.play.cloth,end)
}
const choose=(w,i,j,t)=>C.drive(w,i,[[ -1,0],[0,-1],[1,0]][j],'skill',t,j);
// Resolve rails and points separately from every renderer. The same
// station chosen by tapping a phone or keyboard can change until close.
for(const n of [4,12]){
 const s=room(59,n),w=s.world,a=w.play,d=F.games[59];
 assert.deepEqual(d.controls,['Left','Middle','Right']);
 let total=0;
 for(let j=1;j<=6;j++){
  assert.equal(a.round,j);
  let lane=a.depot;
  for(const k of a.swap)if(k>=0&&(lane===k||lane===k+1))lane=2*k+1-lane;
  assert.equal(d.route(a)[5],lane);
  const step=t=>C.tick(s,w.born+Math.round(t*1000));
  step(a.go+.23);
  const hidden=d.scenePose(w,w.b[0],0,-1);
  choose(w,0,lane);assert.equal(w.b[0].signal,lane);
  assert.deepEqual(d.scenePose(w,w.b[0],0,-1),hidden);
  assert(d.labels(w,0)[lane].endsWith('✓'));
  choose(w,1,(lane+1)%3);
  choose(w,0,(lane+2)%3);
  assert.equal(w.b[0].signal,(lane+2)%3);
  step(a.end-.14);choose(w,0,lane);
  assert.equal(w.b[0].signal,lane);
  step(a.end+.10);choose(w,0,(lane+2)%3);
  assert.equal(w.b[0].signal,lane);
  choose(w,2,lane,Math.round((a.end-.02)*1000));
  choose(w,3,lane);
  step(a.end+.25);
  const value=2;total+=value;
  assert.deepEqual(w.b.slice(0,4).map(p=>p.prize),[value,0,value,0]);
  assert.deepEqual(w.b.slice(0,4).map(p=>p.score),[total,0,total,0]);
  assert.equal(a.arrivals,2);
  assert.equal(view(s,-1).world.play.round,view(s,n-1).world.play.round);
  step(a.next)
 }
 assert.equal(w.t,30);assert.equal(total,12)
}
// Each seat elects independently. Delaying the repeat press changes no
// payout. Missed and successful Express tickets both stay spent.
{
 const s=room(59,12),w=s.world,a=w.play,d=F.games[59];
 const step=t=>C.tick(s,w.born+Math.round(t*1000));
 for(let round=1;round<=6;round++){
  const lane=d.route(a)[5];
  step(a.start+.3);
  for(const [i,p] of w.b.entries()){
   const when=i%6+1,choice=i>=6&&when===round?(lane+1)%3:lane;
   choose(w,i,(choice+1)%3);
   choose(w,i,choice);
   // Two fingers hitting a button together must not waste Express.
   choose(w,i,choice,Math.round((a.start+.39)*1000));
   assert.equal(p.signal,choice);
   if(round<=when){
    assert(!p.express);
    assert(d.hint(w,i).includes('+'+round));
   }
   if(round>=when&&i<6)choose(w,i,choice,Math.round((a.start+.51)*1000));
  }
  step(a.end+.2);
  for(const [i,p] of w.b.entries()){
   const when=i%6+1;
   if(i>=6&&when===round)choose(w,i,p.signal,Math.round(a.end*1000)-1);
   choose(w,i,p.signal);
   assert.equal(p.express,round>=when?when:0);
   assert.equal(d.labels(w,i)[p.signal].includes('★'),when===round)
  }
  step(a.next-.76);
  for(const [i,p] of w.b.entries()){
   const when=i%6+1;
   assert.equal(p.prize,round===when?i>=6?0:2+round:2);
   assert.equal(d.labels(w,i)[p.signal],p.prize?'+'+p.prize+'!':'Missed');
   assert.equal(p.score,2*round+(round>=when?i>=6?-2:when:0))
  }
  step(a.next)
 }
}
// Switching a charged ticket moves its one bonus without repurchasing it.
{
 const s=room(59,4),w=s.world,a=w.play,correct=F.games[59].route(a)[5],other=(correct+2)%3;
 C.tick(s,w.born+600);choose(w,0,other,370);choose(w,0,other,470);
 assert.equal(w.b[0].express,1);
 choose(w,0,correct,590);assert.equal(w.b[0].signal,correct);
 C.tick(s,w.born+4700);assert.equal(w.b[0].prize,3)
}
// Exercise sequenced controls against the same persisted worker used
// for couch TV, hybrid play and two remote phones. A duplicate is free,
// an inverted pair counts once, and a late press must not burn a ticket.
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
   const tv=partyMode!=='remote',keys=Array.from({length:4},()=>crypto.randomUUID());
   let code;
   async function call(i,action='poll',args={}){
    const body=JSON.stringify({action,code,key:keys[i],...args});
    const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
    const state=await res.json();
    assert.equal(res.status,200,partyMode+' '+action+' '+state.error);
    return state
   }
   const profile=i=>({name:'Rider '+i,char:i});
   code=(await call(tv?3:0,'create',{tv,partyMode,...profile(0)})).code;
   for(let i=tv?0:1;i<3;i++)await call(i,'join',profile(i));
   now=(await call(0,'start',{game:59,intro:true})).until;
   const {world:w,turn}=await call(0),lane=F.games[59].route(w.play)[5];
   const close=w.born+Math.round(w.play.end*1000);
   const tap=(i,seq,pressedAt)=>call(i,'drive',{phase:'action',turn,seq,
    vector:[[ -1,0],[0,-1],[1,0]][lane],button:lane,skill:'skill',pressedAt});
   now=close-200;
   assert.equal((await tap(0,1,now)).world.b[0].signal,lane);
   for(const viewer of tv?[1,3]:[1]){
    const other=(await call(viewer)).world.b[0];
    assert(other.reserved);
    assert.deepEqual([other.signal,other.berth,other.mx,other.mz],[-1,-1,0,0])
   }
   await tap(2,1,now);
   await tap(2,1,now);
   now=close+5;
   await tap(1,2,close-10);
   await tap(2,2,now);
   now=close+50;
   await tap(1,1,close-160);
   now=close+210;
   await tap(0,2,close-10);
   now=close+300;
   const result=await call(tv?3:0);
   assert.deepEqual(result.world.b.map(p=>p.score),[3,3,2]);
   assert.deepEqual(result.world.b.map(p=>p.express),[1,1,0]);
   assert(!JSON.stringify(result).includes('tapHistory'));
   assert.deepEqual((await call(1,'join')).world.b,result.world.b)
  }
 }finally{Date.now=clock;db.close()}
}
// On reveal, even 12 simultaneous winners receive distinct seats and tags.
for(let lane=0;lane<3;lane++){
 const s=room(59,12),w=s.world,game=F.games[59];
 C.tick(s,w.born+950);
 for(let i=11;i>=0;i--)choose(w,i,lane);
 C.tick(s,w.born+4800);
 const poses=[];
 for(let i=11;i>=0;i--){
  const p=w.b[i],v=game.scenePose(w,p,i,-1);
  assert(v.grouped&&Math.abs(v.x-(lane-1)*3.14)+v.scale<1.5&&v.z>1&&v.z+v.scale<3.51);
  assert(poses.every(q=>Math.hypot(q.x-v.x,q.z-v.z)>.67));poses[i]=v
 }
 const saved=JSON.stringify(w);
 for(const me of [-1,11])assert.deepEqual(w.b.map((p,i)=>game.scenePose(w,p,i,me)),poses);
 assert.equal(JSON.stringify(w),saved);
 const labels=[];
 const canvas=new Proxy({fillText:v=>labels.push(v)},{get:(o,k)=>o[k]??(()=>{})});
 game.hud(w,-1,{ctx:canvas,project:(x,z,y=0)=>[x*70,z*60-y*35,70]});
 assert.deepEqual(labels.slice(3),w.b.map((_,i)=>String(i+1)));
 labels.length=0;
 game.hud(w,11,{ctx:canvas,project:(x,z,y=0)=>[x*36,z*33-y*16,36]});
 assert(labels.includes('YOU'));
 assert(w.b.every(p=>p.prize===(p.signal===game.route(w.play)[5]?2:0)));
 C.tick(s,w.born+5500);
 assert(w.b.every(p=>p.signal<0&&!p.prize))
}
// Every seat count gets the real controls, repeated banner/lesson calls,
// the same TV and handset state, and a fresh JSON replay at halftime.
for(const g of [58,59])for(let n=1;n<=12;n++){
 const game=F.games[g],s=room(g,n),w=s.world;
 assert.equal(C.menu.filter(id=>id===g).length,1);
 assert(game.lesson().points);
 assert(game.action);
 const seats=w.b.length;
 s.people.forEach((p,i)=>p.bot=i!==0);
 let restored;
 for(let j=0;j<600;j++){
  if(j===300)restored=JSON.parse(JSON.stringify(s));
  for(const board of restored?[restored,s]:[s])C.tick(board,board.world.at+50);
  if(j%137===0){
   const tv=view(s,-1),phone=view(s,seats-1);
   assert.deepEqual(tv.world.play,phone.world.play);
   assert(game.banner(tv.world)&&game.hint(tv.world,-1)&&game.hint(phone.world,phone.me));
   if(g===59)assert.equal(game.labels(phone.world,phone.me).length,3);
   if(g===58)assert.equal(w.b.reduce((n,p)=>n+p.score,0),w.play.cloth.filter(x=>x>=0).length)
  }
 }
 assert.equal(w.b[0].score,0,'no points for no input');
 assert(w.b.slice(1).some(p=>p.score>0));
 assert.deepEqual(w.b.map(p=>p.score),restored.world.b.map(p=>p.score));
 assert.deepEqual(w.play,restored.world.play);
 C.update(s,s.until);assert.equal(s.phase,'done');assert.equal(s.start[0].score,0)
}
console.log('Dye conservation, theft, zip, late delivery, all six routes, Express ticket replay, secret choices, restores and idle seats passed.');

// Reuse production models and real transforms without the GPU. Check
// rendering both tracks and stitched paths leaves the simulation untouched.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
let count=0;
for(const g of [58,59])for(const reduced of [false,true]){
 const original=globalThis.matchMedia,game=F.games[g];
 const root=new THREE.Group();
 globalThis.matchMedia=()=>({matches:reduced});
 const render=game.art(root,sandbox.PartyArt.arenaTools);
 if(original)globalThis.matchMedia=original;else delete globalThis.matchMedia;
 const s=room(g,12),w=s.world;
 for(const p of s.people)p.bot=true;
 let dark=false;
 for(let j=0;j<600;j+=4){
  C.tick(s,w.at+200);
  const seat=j%8?11:-1,a=w.play,saved=JSON.stringify(w);
  const project=(x,z,y=0)=>[250+38*x,200+33*z-y*21,38];
  render(w,w.t,seat);game.fallback(ctx,w,project,seat);
  game.hud(w,seat,{ctx,project,text:noop});
  assert.equal(JSON.stringify(w),saved);
  root.updateMatrixWorld(true);
  let draws=0;
  root.traverseVisible(o=>{
   if(!o.isMesh)return;
   draws++;
   assert(o.matrixWorld.elements.every(Number.isFinite));
   if(o.isInstancedMesh){
    assert(o.count<=o.instanceMatrix.count,o.name+' at capacity');
    assert(o.instanceMatrix.array.every(Number.isFinite))
   }
  });
  assert(draws<50,'excessive prop batches '+draws);
  if(g===59){
   const actor=root.getObjectByName('Night whistle');
   if(!actor.visible)dark=true;
   if(a.result){
    assert(actor.visible);
    assert.equal(actor.position.x,3.14*(game.route(a)[5]-1))
   }
  }
  count++
 }
 if(g===59)assert(dark)
}
console.log(count+' TV and remote model frames passed including overlays, flat fallback, smoke and reduced motion.');
