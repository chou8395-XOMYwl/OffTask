// Check the signals projected on the actual 3D board. No WebGL context
// required. The worker remains the only source of timing and collisions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const C=globalThis.PartyCore,noop=()=>{},gradient=()=>({addColorStop:noop});
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
 {get:(o,k)=>o[k]??noop});
class Renderer{setSize(){}setPixelRatio(){}render(scene){scene.updateMatrixWorld()}}
const read=name=>readFileSync('public/party-'+name+'.js','utf8');
let count=0;
for(const reduced of [false,true]){
 const env={
  THREE:{...THREE,WebGLRenderer:Renderer},PartyCore:C,devicePixelRatio:1,
  matchMedia:q=>({matches:reduced&&q.includes('reduced-motion')}),
  document:{createElement:()=>({style:{},classList:{toggle:noop},getContext:()=>ctx}),querySelector:()=>({append:noop})}
 };
 env.window=env;
 for(const name of ['sets','scenery','bubble','director','art']){
  runInNewContext(read(name).replace('window.PartyArt={','window.PartyArt={actionEffects,').replace('return {match,race,','return {pool,match,race,'),env)
 }
 const p=new THREE.Group(),effects=env.PartyArt.actionEffects(p,reduced);
 const canvas={clientWidth:1280,clientHeight:720,insertBefore:noop};
 const stage=env.PartyArt.create(canvas),flat=env.PartyFallback(canvas);
 const [puffs,shadows,,waves,arrows]=p.children;
 const people=Array.from({length:12},(_,i)=>({name:'Guest '+i,char:i,bot:i>0}));
 function check(def){
  const {world:w}=def;
  const before=JSON.stringify(w??def.arenaState);
  effects(def.now/1000,def);
  for(const b of p.children)if(b.isInstancedMesh){
   assert.ok(b.count<=b.instanceMatrix.count);
   assert.ok(b.instanceMatrix.array.subarray(0,b.count*16).every(Number.isFinite))
  }
  for(const [me,width,height] of [[-1,1280,720],[0,390,844]]){
   canvas.clientWidth=width;canvas.clientHeight=height;
   const v={...def,me,labels:true};
   stage.frame(def.now/1000,v);flat.frame(def.now/1000,v);
   for(const [i,b] of def.arenaState.b.entries()){
    if(b.out||b.left)continue;
    assert.ok(stage.pool[i].base.visible);
    const [x,y]=stage.project(b.x,b.z,0);
    assert.ok(x>0&&x<width&&y>0&&y<height,'off screen '+def.game+' seat '+i);
   }
   count++;
  }
  assert.equal(JSON.stringify(w??def.arenaState),before,'rendering cannot mutate the contest')
 }
 for(const game of [0,3,4,5,6,7,8,9,10,13]){
  const s={people};C.teams.prepare(s,game);C.world(s,game,1000);
  const w=s.world,b=w.b;
  const show=(delta=0)=>check({game,people,world:w,me:-1,now:w.at+delta,phase:'action',arenaState:{b,f:[],edge:5}});
  if(game===0)b.forEach(p=>p.bag=3);
  if(game===6)C.drive(w,0,[0,0],'skill');
  show();
  if([0,4,5,13].includes(game))assert.ok(arrows.count>0,'missing direction markers in '+game);
  if(game===7){
   const beam=p.children.find(c=>c.geometry?.type==='CylinderGeometry');
   assert.ok(beam.visible);
   const base=new THREE.Vector3().applyMatrix4(beam.matrix);
   const top=new THREE.Vector3(0,1,0).applyMatrix4(beam.matrix);
   assert.ok(base.x===w.items[0].x&&base.z===w.items[0].z);
   assert.ok(Math.abs(top.z+3.61)<.001&&top.y>base.y)
  }
  if(game===8){
   const k=shadows.instanceMatrix.array[0];
   C.drive(w,w.lead,[0,0],'skill');show(720);
   assert.ok(shadows.instanceMatrix.array[0]>k,'claw shadow grows during drop')
  }
  if(game===9){
   const k=shadows.instanceMatrix.array[0];
   w.visualT=w.meteorAt-.01;show();
   assert.ok(shadows.instanceMatrix.array[0]>k,'falling star shadow grows');
   w.visualT=w.meteorAt+.14;show();if(!reduced)assert.ok(waves.count>0,'star contact ring');
   delete w.visualT
  }
  for(const dt of [200,950,3050,4400,5900,7950,13500,23000,27250]){
   C.tick(s,1000+dt);show();
   if(game===3&&dt>2000){
    const arc=p.children.find(c=>c.geometry?.type==='RingGeometry');
    assert.ok(arc.visible&&arc.geometry.drawRange.count>0);
    assert.equal(arc.rotation.y,-w.sweep);
    assert.ok(Math.abs(arc.geometry.drawRange.count/312*.84-(C.pizzaAngle(w.t+.53)-w.sweep))<.017)
   }
  }
 }
 const s={people:people.map(({char,name})=>({char,name}))};C.setup(s,1,1000);
 const sim=C.simulate(1,3,s.start,s.start.map((p,i)=>[Math.cos(i),Math.sin(i)]),true);
 for(const tick of [0,2,15,69,110]){
  const data={...sim.frames[tick],tick,edge:sim.edge};
  check({game:1,people,me:-1,phase:tick?'run':'aim',now:4000+tick*18,arenaState:data});
  if(!tick)assert.equal(puffs.count,people.length*3,'TV aiming never reveals motion trails')
 }
 assert.equal(p.children.length,7,'effects pool cannot grow for a new room');
 assert.ok(p.children.every(o=>!o.visible||o.isInstancedMesh),'previous hazard hidden')
}
console.log('Verified',count,'classic TV and phone views, shadows, trajectories and bounded signal geometry.');
