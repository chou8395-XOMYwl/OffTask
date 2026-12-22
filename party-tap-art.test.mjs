// Exercise the shipped 3D scene with a render sink. Check the position and
// lifetime of the physical cues independently of the WebGL driver.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
const T=createRequire(import.meta.url)('./public/party-three.js');
const blank=()=>{},gradient=()=>({addColorStop:blank});
const context=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]??blank});
const element=()=>({classList:{toggle:blank},append:blank,getContext:()=>context,style:{}});
let frames=0,stage,lens;
class Renderer{
 constructor({canvas}){this.canvas=canvas}
 setPixelRatio(n){this.ratio=n}
 getPixelRatio(){return this.ratio}
 setSize(w,h){this.canvas.width=w;this.canvas.height=h}
 render(scene,camera){
  lens=camera;camera?.updateMatrixWorld();
  stage=scene;scene.updateMatrixWorld();frames++;
  scene.traverseVisible(o=>{
   if(!o.isMesh)return;
   assert.ok(o.matrixWorld.elements.every(Number.isFinite),'invalid transform');
   if(o.isInstancedMesh){
    assert.ok(o.count<=o.instanceMatrix.count,'batch overflow '+o.name);
    assert.ok(o.instanceMatrix.array.every(Number.isFinite),o.name);
    if(o.instanceColor)assert.ok(o.instanceColor.array.every(Number.isFinite))
   }
  })
 }
}
const row=(i,age)=>({seat:i,i,x:135+((i%6)%3)*157+(i>=6?650:0),y:i%6<3?160:340,
 width:500,size:122,good:true,age,pos:3,last:i%3,team:Number(i>=6)});
for(const reduced of [false,true]){
 const env={THREE:{...T,WebGLRenderer:Renderer},PartyCore:C,devicePixelRatio:1,
  matchMedia:()=>({matches:reduced}),document:{createElement:element,querySelector:element}};
 env.window=env;
 for(const f of ['tap-art','cone-art','art'])runInNewContext(readFileSync('public/party-'+f+'.js','utf8'),env);
 const canvas={clientWidth:1280,clientHeight:500},scene=env.PartyArt.create(canvas);
 const layer=name=>stage.getObjectByName('tap.'+name);
 const y=i=>layer('wood').instanceMatrix.array[i*16+13];
 const roster=Array.from({length:12},(_,i)=>row(i,110));
 const build={round:1000,target:C.taps.bridgeTarget,values:[0,0]};
 const bridge=t=>scene.race({game:15,roster,t,build});
 bridge(.53);
 const first=layer('wood').count;
 bridge(1.1);
 assert.equal(layer('wood').count,first,'players must tap to lay planks');
 build.values[0]=1;bridge(1.452);
 assert.equal(layer('wood').count,first+1);
 const before=y(17);
 bridge(1.762);
 assert.ok(reduced?before===y(17):before>y(17),'a confirmed plank lands on its trestle');
 build.values=[build.target,build.target];bridge(1.803);bridge(2.033);
 assert.equal(layer('wood').count,first+2*build.target);
 build.hammer=3000;bridge(2.7);
 assert.equal(layer('wood').count,first+2*build.target+2,'one centered strike replaces the idle hammer');
 bridge(3.06);
 assert.ok(layer('rim').count>=2);
 bridge(3.7);
 assert.equal(layer('wood').count,first+2*build.target);
 // Confirmed swings get one cascade at the exact rewarded interval.
 build.bursts=[[[32,42,4000]],[]];
 bridge(4.085);const firstDrop=y(17+32),lastDrop=y(17+41);
 assert(reduced?firstDrop===lastDrop:firstDrop<lastDrop);
 bridge(4.435);assert(layer('rim').count>=5);
 bridge(5.150);assert.equal(y(17+32),y(17+41));
 delete build.bursts;
 const booths=roster.map((p,i)=>({...p,key:i%9,unit:24,hit:true,active:i%9,age:.33}));
 scene.race({game:27,booths,t:7,wind:.8});
 assert.equal(layer('rim').count,24,'one target and one impact per player');
 for(const game of [11,28]){
  scene.race({game,roster,drums:game===28,t:7});
  assert.equal(layer('wood').count,0);
  assert.equal(layer('rim').count,game===28?12:0);
 }
 const causeway={steps:C.taps.maxRows,span:1220};
 scene.race({game:29,roster,causeway,t:7,glass:true});
 assert.equal(layer('shade').count,12*(causeway.steps+2),'all glass tiles and all landing shadows');
 const glassFrame=age=>{
  for(const p of roster){p.age=age;p.good=false}
  scene.race({game:29,roster,causeway,t:7+age/1000,glass:true})
 };
 glassFrame(35);
 const crack=stage.getObjectByName('glass.fracture'),small=crack.scale.x;
 assert.ok(crack.visible);
 glassFrame(125);
 assert.ok(reduced?crack.scale.x===small:crack.scale.x>small,'a fracture propagates unless motion is reduced');
 for(const p of roster){p.age=225;p.good=false}
 scene.race({game:29,roster,causeway,t:7.115,glass:true});
 assert.equal(layer('shade').count,12*causeway.steps,'a broken pane leaves a real gap');
 assert.equal(layer('wood').count,reduced?0:24);
 assert.equal(crack.visible,false);
 assert.equal(layer('spark').count,reduced?0:120,'one batch for twelve simultaneous bursts');
 assert.equal(layer('rim').count,12,'each gap is marked even without motion');
 for(const age of [265,364,418,479,547,C.taps.retryMs])glassFrame(age);
 assert.equal(layer('shade').count,12*(causeway.steps+1),'every lane is restored before the next jump');
 assert.equal(layer('spark').count+layer('wood').count+layer('rim').count,0);
 for(const p of roster){p.age=255;p.good=true;p.done=true;p.pos=causeway.steps}
 scene.race({game:29,roster,causeway,t:9,glass:true});
 assert.equal(layer('spark').count,reduced?0:120,'a simultaneous finish fits in the same batch');
 canvas.clientWidth=355;canvas.clientHeight=387;
 for(const age of [12,131,174,240,398,479,613,631]){
  scene.race({game:29,t:10,seat:0,pos:1,path:[1,2,0,2,1],miss:0,age,cracks:[0,1]});
  const fracture=stage.getObjectByName('glass.fracture');
  assert.equal(fracture.visible,age<174,'the personal fracture gives way to a lasting gap');
  assert.equal(layer('shade').count,age<174?17:15);
  assert.equal(layer('spark').count,!reduced&&age>=174&&age<479?10:0)
 }
 for(const game of [11,15,27,28,29]){
  canvas.parentElement={id:[29,15].includes(game)?'raceBoard':'raceSet'};
  canvas.previousElementSibling={offsetTop:193,offsetHeight:168};
  for(const age of [0,64,105,163,229,361,620]){
   scene.race({game,t:2,seat:0,last:1,miss:-1,pos:3,phase:.24,active:1,age,
    path:game===29?[1,0,2,0,2]:[1,1,0,2,0,2],lit:1,build:game===15?{...build,values:null}:null});
   if(game===15)assert.equal(layer('wood').count,Math.ceil(.24*build.target)+6,'six-piece hammer is visible one second before the strike');
   assert.equal(layer('shade').count,game===11?+(age<270):game===15?1:game===27?+(age<364):game===28?4+Number(age<=342):16+Number(age<480),game+' at '+age)
  }
 }
 const s={game:45,people:roster,turn:1};
 C.taps.start(s,4000);
 const q=s.extra;
 // Project every vertex of incoming launch cones and sideways rollers,
 // including outer lanes with a spread of scores. Keep at least 3% of
 // the frame on each edge for more than a second before the jump.
 const pos=new T.Vector3(),matrix=new T.Matrix4();
 for(const n of [1,2,3,4,6,8,10,12]){
  const lanes=s.start.slice(0,n).map((p,i)=>({...p,i,char:i,roller:4,score:i===n-1?8:0}));
  for(const [w,h] of [[1280,480],[1920,720],[810,390],[390,490],[590,180]]){
   canvas.clientWidth=w;canvas.clientHeight=h;
   for(const beat of [2,4]){
    scene.cones({q,ms:q.hurdles[beat]-1080,me:n>=4?-1:0,tv:n>=4,lanes});
    const markers=stage.getObjectByName('sprint.pink'),points=markers.geometry.getAttribute('position');
    assert.equal(markers.count,n);
    for(let i=0;i<n;i++){
     markers.getMatrixAt(i,matrix);
     for(let j=0;j<points.count;j++){
      pos.fromBufferAttribute(points,j).applyMatrix4(matrix).applyMatrix4(markers.matrixWorld).project(lens);
      assert.ok(Math.abs(pos.x)<.94&&Math.abs(pos.y)<.94,'approach margin '+[n,w,h,beat,i])
     }
    }
   }
   if(n>=4){
    scene.cones({q,ms:q.hurdles[2],me:-1,tv:true,lanes});
    const markers=stage.getObjectByName('sprint.pink'),span=C.taps.coneSpan(n);
    for(let i=0;i<n;i++){
     markers.getMatrixAt(i,matrix);
     pos.setFromMatrixPosition(matrix).applyMatrix4(markers.matrixWorld).project(lens);
     const badge=.5+span*((i+.5)/n-.5);
     assert.ok(Math.abs(.5+.5*pos.x-badge)<span/n*.25,'takeoff stays under its own badge')
    }
   }
  }
 }
 for(const n of [1,3,12]){
  const lanes=s.start.slice(0,n).map((p,i)=>({...p,i,char:i,cones:1,jump:0,at:q.hurdles[0]-250,score:1}));
  for(const dt of [-40,0,410])scene.cones({q,ms:q.hurdles[0]+dt,me:n===12?-1:0,tv:n===12,
   width:n===12?1280:355,height:387,lanes})
  const draw=(i,dt)=>{
   scene.cones({q,ms:q.hurdles[i]+dt,me:n===12?-1:0,tv:n===12,lanes});
   return stage.getObjectByName('sprint.pink')
  };
  assert.equal(draw(2,-430).count,n,'all lanes see the pink launch cone');
  for(const p of lanes){
   p.roller=4;p.to=(p.i+1)%12;p.cones|=1<<2
  }
  assert.equal(draw(2,420).count,reduced?0:n,'only show the cross-lane flight with motion enabled');
  const rolls=draw(4,-280);
  assert.equal(rolls.count,n,'each challenged lane has exactly one rolling cone');
  assert.ok(Math.abs(rolls.instanceMatrix.array[4])>.1,'the incoming cone is on its side');
  assert.equal(draw(4,390).count,0);
  // Check the physical takeoff window in the running camera. The widest
  // runners should see the approaching cone from entry until contact.
  for(const [w,h] of n===12?[[1280,480],[1920,720],[810,390]]:[[360,495],[590,180]]){
   canvas.clientWidth=w;canvas.clientHeight=h;
   for(const p of lanes)p.score=(p.i%2?0:8);
   for(const dt of [-540,-272,-1]){
    const markers=draw(2,dt);
    assert.ok(lens.isPerspectiveCamera);
    assert.equal(stage.getObjectByName('sprint.boardwalk').count,n);
    assert.ok(stage.getObjectByName('sprint.contact').count>=n*2);
    assert.equal(markers.count,n);
    for(let k=0;k<n;k++){
     const transform=new T.Matrix4();
     markers.getMatrixAt(k,transform);
     for(const [x,y,z] of [[0,1.3,0],[-.48,0,.47],[.48,0,.47]]){
      const anchor=new T.Vector3(x,y,z).applyMatrix4(transform).applyMatrix4(markers.matrixWorld).project(lens);
      assert.ok(Math.abs(anchor.x)<1&&Math.abs(anchor.y)<1,'takeoff cone visible at '+[n,k,w,h,dt,anchor.x,anchor.y])
     }
    }
   }
   draw(2,350);
   assert.equal(stage.getObjectByName('sprint.trail').count>0,!reduced,'launch ribbon respects motion settings');
   draw(17,810)
  }
 }
}
console.log('Checked',frames,'tap-stage frames, shared bridges, mallet impacts, lane shadows, cone landings and reduced motion.');
