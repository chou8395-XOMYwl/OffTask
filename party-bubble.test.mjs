import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-bubble.js';
const C=globalThis.PartyCore;
const seats=n=>Array.from({length:n},(_,char)=>({name:'Seat'+char,char}));
const range=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);

// Forecast the earliest stationary contact, without looking at private
// launches. The same assisted shot actually reaches this rival in replay.
{
 const {forecast}=globalThis.PartyBubble;
 const b=[0,4,2.5].map(x=>({x,z:0,score:0}));
 const v=C.bubbleAim(.9,.02,b[0],b);
 const replay=C.simulate(1,1,b,[v],true);
 const frame={...replay.frames[0],edge:replay.edge};
 const saved=structuredClone(frame),hit=forecast(frame,0,v);
 assert.equal(hit.kind,'rival');assert.equal(hit.seat,2);
 assert.ok(Math.abs(hit.x-(2.5-1.24))<1e-6&&hit.dx>0);
 assert.ok(replay.frames.find(f=>f.b[0].bonk).b[hit.seat].bonk);
 assert.deepEqual(frame,saved);
 assert.equal(forecast(frame,0,[0,0]),undefined);
 assert.equal(forecast(frame,0,[0,.6]).kind,'open');
 const bank=forecast(frame,2,[0,1]);
 assert.equal(bank.kind,'rail');assert.ok(bank.dz<0);
 const rim={b:[{x:4,z:0},{x:2,z:0}],edge:5};
 const rebound=forecast(rim,0,[1,0]);
 assert.equal(rebound.bank.target,1);
 assert(Math.abs(rebound.bank.x-3.24)<.0001);
 assert.equal(forecast(rim,0,[1.2/C.bubbleRange,0]).bank.target,-1);
 rim.b[1].out=true;
 assert.equal(forecast(rim,0,[1,0]).bank.target,-1);
 frame.b[2].out=true;
 frame.duck={x:3,z:0};
 const duck=forecast(frame,0,[1,0]);
 assert.equal(duck.kind,'duck');assert.ok(duck.dx<0);
 assert.equal(forecast(frame,0,[.25,0]).kind,'open')
}
// A bounce off the duck pays once, on the actual contact frame. It can
// ricochet into the rail, but only a real rival can knock a player out.
for(let turn=1;turn<=5;turn++){
 const board=[{x:2.3,z:1.3,score:0}],duck=C.bubbleDuck(turn,board);
 if(turn<3){assert.equal(duck,null);continue}
 const v=C.duckShot(board[0],duck);
 const replay=C.simulate(1,turn,board,[v],true);
 const t=replay.frames.at(-1).duck.hit;
 assert.ok(t>0&&t<135);
 assert.equal(replay.frames[t-1].duck.hit,undefined);
 assert.equal(replay.frames[t-1].b[0].score,0);
 assert.equal(replay.frames[t].b[0].quack,t);
 assert.ok(range(replay.frames[t+1].b[0],duck)>range(replay.frames[t].b[0],duck));
 assert.equal(replay.end[0].score,2);
 assert.equal(replay.end[0].out,false);
 assert.equal(board[0].score,0)
}
// Being shoved onto the duck is a real rebound, but a canceled swipe or
// timeout never earns the duck bonus. A launched player receives it.
for(const power of [0,.02,.1]){
 const duck=C.bubbleDuck(3,[{x:3,z:0}]);
 const board=[3.8,2].map(x=>({x,z:duck.z,score:0,started:false}));
 const r=C.simulate(1,3,board,[[-1,0],[power,0]],true);
 assert.ok(r.frames.some(f=>Math.abs(range(f.b[1],duck)-1.23)<1e-8));
 const q=r.frames.at(-1).b[1];
 if(power<.08)assert.ok(!q.score&&!q.quack&&!q.started);
 else assert.ok(q.score>=2&&q.quack&&q.started)
}
// A tight start beside the rail doesn't eliminate someone on the first frame.
// A clean hit with room to see it coming still pays the bonus for a pop.
for(const [a,b,pops] of [[3.3,4.6,false],[1.2,3.3,true]]){
 const r=C.simulate(1,1,[a,b].map(x=>({x,z:0,score:0})),[[1,0],[0,0]],true);
 assert.ok(r.frames[11].b.every(p=>!p.out));
 assert.equal(r.end[1].out,pops);
 assert.equal(r.end[0].score,pops?3:1);
 assert.ok(r.frames.some(f=>f.b[0].bonk));
 if(!pops)assert.ok(r.frames.some(f=>f.b[1].bank))
}
// Play all five launches through the real room, including automatic seats in
// small groups. JSON restore, CPU opponents and the TV must agree on the board.
for(let n=2;n<=12;n++){
 let s={people:seats(n)};
 C.setup(s,1,1000);
 for(let turn=1;turn<=5;turn++){
  assert.equal(s.phase,'aim');
  assert.ok(s.start.every(p=>!p.out));
  const duck=C.bubbleDuck(turn,s.start);
  if(turn>=3)assert.ok(duck&&s.start.every(p=>range(p,duck)>=1.26));
  for(let i=0;i<n;i++){
   const p=s.start[i],v=C.duckShot(p,duck||s.start[(i+1)%s.start.length]);
   assert.ok(C.input(s,i,v));assert.ok(!C.input(s,i,v));
   assert.deepEqual(s.input[i],C.bubbleAim(...v,p,s.start,turn));
   if(duck)assert.ok(Math.hypot(v[0]-s.input[i][0],v[1]-s.input[i][1])<1e-8)
  }
  assert.ok(C.advance(s,s.until-1));
  s=JSON.parse(JSON.stringify(s));
  const tv=C.view(s,-1,false,s.since);
  const replay=C.simulate(1,turn,tv.last.start,tv.last.moves,true);
  assert.deepEqual(replay.end,s.start);
  assert.deepEqual(replay.frames[0].duck,duck);
  assert.ok(replay.frames[11].b.every(p=>!p.out));
  assert.ok(s.start.every((p,i)=>p.score>=s.last.start[i].score));
  assert.ok(C.advance(s,s.until))
 }
 assert.equal(s.phase,'done');
 const leaders=C.survivors(s.people,s.start);
 C.awardSurvival(s);
 for(const i of leaders)assert.equal(s.start[i].bonus,leaders.length===1?5:2)
}
// Exercise the real 3D pool, the reduced-motion renderer, and the canvas
// fallback. The shrinking ring must not move or shrink the bumper.
for(const reduced of [false,true]){
 const labels=[],noop=()=>{},gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({fillText:value=>labels.push(value),createLinearGradient:gradient,createRadialGradient:gradient},
  {get:(o,k)=>o[k]??noop});
 class Renderer{setSize(){}setPixelRatio(){}render(){}}
 const sandbox={THREE:{...createRequire(import.meta.url)('./public/party-three.js'),WebGLRenderer:Renderer},
  PartyCore:C,matchMedia:()=>({matches:reduced}),devicePixelRatio:1,
  document:{createElement:()=>({style:{},classList:{toggle:noop},getContext:()=>ctx}),querySelector:()=>({append:noop})}};
 sandbox.window=sandbox;
 for(const file of ['party-bubble','party-sets','party-art'])runInNewContext(readFileSync('public/'+file+'.js','utf8'),sandbox);
 const api=sandbox.PartyBubble,art=api.art;
 let model;
 api.art=(root,...args)=>{art(root,...args);model=root.userData.bumperDuck};
 const canvas={clientWidth:reduced?360:1280,clientHeight:reduced?800:720,insertBefore:noop};
 const stage=sandbox.PartyArt.create(canvas),flat=sandbox.PartyFallback(canvas);
 const s={people:seats(4)};C.setup(s,1,1000);
 for(const turn of [3,5,1]){
  const duck=C.bubbleDuck(turn,s.start);
  const r=C.simulate(1,turn,s.start,duck?s.start.map(p=>C.duckShot(p,duck)):[],true);
  const tick=r.frames.findIndex(f=>f.duck?.hit);
  for(const t of duck?[0,tick,tick+5]:[0]){
   const d={...r.frames[t],edge:r.edge,tick:t};
   const state={...s,turn,phase:t?'run':'aim',me:-1,arenaState:d,last:{start:s.start}};
   if(duck){
    assert.match(api.hint(state,d),/Duck \+2/);
    const me=d.b.findIndex(p=>p.quack);
    if(t===0)assert.match(api.hint({...state,me:0},d),/duck/);
    if(t===tick)assert.match(api.hint({...state,me},d),/Duck/)
   }
   stage.frame(2,state);flat.frame(2,state);
   assert.equal(model.base.visible,!!duck);
   if(!duck)continue;
   const {position,scale}=model.base,k=d.edge/5;
   assert.ok(Math.abs(position.x*k-duck.x)+Math.abs(position.z*k-duck.z)<1e-8);
   assert.ok(Math.abs(scale.x*k-1)<1e-8&&Math.abs(scale.z*k-1)<1e-8);
   model.base.traverse(o=>assert.ok(o.matrix.elements.every(Number.isFinite)));
   for(const scene of [stage,flat]){
    labels.length=0;api.hud(ctx,state,d,scene,2000);
    assert.deepEqual(labels,[t?'QUACK!':'+2']);
    if(turn===3&&!t){
     labels.length=0;
     api.hud(ctx,{...state,since:1200},d,scene,2000);
     assert.deepEqual(labels,['DUCK +2!']);
     const v=C.duckShot(d.b[0],duck);
     const hit=api.forecast(d,0,v);
     assert.ok(api.preview(ctx,scene,d,hit))
    }
   }
  }
 }
}
console.log('Bubble Bump passed all five launches for 2–12 players, bumper physics, rim saves, replay timing and both renderers.');

// Show first-loss scoring before anyone commits a private launch.
// Announce the responsible seat only after the pop actually occurs.
{
 const state={me:0,turn:1,phase:'aim'},ui=globalThis.PartyBubble;
 const start=[1.2,3.3].map(x=>({x,z:0,score:0}));
 assert.match(ui.hint(state,{b:start}),/Last to pop \+5/);
 assert.match(ui.hint({...state,me:-1},{b:start}),/first pop \+5 · Ties \+2/);
 const r=C.simulate(1,1,start,[[1,0],[0,0]],true);
 const run={me:1,turn:1,phase:'run',last:{start}};
 const tick=r.frames.at(-1).b[1].fell;
 assert.doesNotMatch(ui.hint(run,r.frames[tick-1]),/popped you/);
 assert.match(ui.hint(run,r.frames[tick]),/P1 popped you/)
}
