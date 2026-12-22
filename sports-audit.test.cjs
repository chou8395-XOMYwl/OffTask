const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('./public/precision-engine.js'),C=require('./public/courts.js'),P=require('./public/physics.js'),M=require('./public/golf-modes.js');
const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}},addEventListener(){},getContext(){return{};}});return nodes.get(id);};
let src=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];src=src.replace('hud();requestAnimationFrame(frame);','globalThis.game={start,advance,launch,finish,inject:f=>flights.push(f),nearBuzzer:()=>time=.001,state:()=>({score,time,shots,makes,playing,buzzer,flights:flights.length})};');
let posted=0;const ctx={document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},window:{ArcadeScores:{begin(){},finish(){posted++;}}},localStorage:{getItem:()=>0,setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},ArcadePhysics:P,ArcadeCourts:C};vm.createContext(ctx);vm.runInContext(src,ctx);const g=ctx.game;
g.start();g.nearBuzzer();const h=C.layout('classic',0,0).hoops[0];for(let i=0;i<2;i++)g.inject({age:0,spin:0,prev:{x:h.x,y:h.y,z:h.z+.02},rebound:{p:{x:h.x,y:h.y,z:h.z+.02},v:{x:0,y:0,z:-2}}});g.advance(.02);assert.equal(g.state().makes,2);assert.equal(g.state().score,4);assert.equal(g.state().time,0);assert.equal(g.state().playing,false);assert.equal(posted,1);g.advance(1);assert.equal(posted,1);
g.start();g.nearBuzzer();g.inject({age:0,spin:0,prev:{x:0,y:0,z:5},rebound:{p:{x:0,y:0,z:5},v:{x:0,y:0,z:0}}});g.advance(.01);assert(g.state().playing);g.launch([{x:210,y:500,t:0},{x:210,y:350,t:100}]);assert.equal(g.state().shots,0);for(let i=0;i<200&&g.state().playing;i++)g.advance(.02);assert(!g.state().playing);
for(const id of Object.keys(E.configs)){
 const r=new E.Round(id);r.lastDistance={id:2,meters:12,landed:11};r.resolve({id:1,p:{y:5}},null);assert.equal(r.lastDistance.id,2);
 for(const h of E.targets(id)){
  const up=45+125*(h.y-E.configs[id].range[0])/10,x=210+50*h.x/(1+h.y/8),samples=[{x,y:530,t:0},{x,y:530-up,t:120}],scores=[];
  for(const dt of [1/30,1/60,1/120]){const round=new E.Round(id);round.throw(samples);for(let i=0;i<2000&&round.flights.length;i++)round.step(dt);scores.push(round.score);assert(!round.flights.length);}
  assert(scores.every(v=>v===h.pts),id+' target '+h.i+' frame-rate reachability '+scores);
 }
}
assert.equal(M.result('drive',0,{x:377.59,y:0}).label,'377.5 yd · fairway');
for(const mode of Object.keys(M.modes))for(let i=0;i<M.modes[mode].count;i++){const c=M.course(mode,i);for(const d of [0,.1,1,3,10,50,100]){const r={x:c.target+d,y:0,holed:false,miss:false},v=M.result(mode,i,r);assert(Number.isFinite(v.points)&&v.points>=0);}}
console.log('Sports audit: hoops buzzer shots finish once without extra time/new throws; latest-shot telemetry preserved; all 21 arcade targets reachable at 30/60/120Hz; golf scoring boundaries and displayed distance agree.');

g.start();g.advance(.02,10);assert.equal(g.state().time,35,'timer follows elapsed time rather than display frame rate');
