import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';

// Check the shipped models without a GPU. Compare ground contacts to
// actual room events, including after a replay with a different room size.
const C=globalThis.PartyCore,F=C.festival;
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const A=sandbox.PartyArt.arenaTools;
function room(g,n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,10000);assert.ok(C.intro(s,g,10001));C.update(s,s.until);
 assert.equal(s.phase,'action');
 const w=s.world;w.seed=347+g;
 F.start(s,w);
 return s
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function read(batch){
 assert.equal(batch.visible,!!batch.count);
 assert.ok(batch.count<=batch.instanceMatrix.count);
 const points=[],m=new THREE.Matrix4();
 for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,m);
  const e=m.elements;
  assert.ok(e.every(Number.isFinite),batch.name+' geometry');
  assert.ok(e[13]>=0&&e[13]<4,batch.name+' height');
  points.push({x:e[12],y:e[13],z:e[14],width:Math.hypot(e[0],e[2])})
 }
 return points
}
let frames=0;
for(const g of [30,31,32,33,34,35,36,39,41,44]){
 const root=new THREE.Group(),game=F.games[g],frame=game.art(root,A);
 const shade=root.getObjectByName('contact'+g),light=root.getObjectByName('motion'+g);
 assert.ok(shade?.isInstancedMesh&&light?.isInstancedMesh);
 assert.equal(shade.geometry.attributes.color.itemSize,4);
 const allocated=root.children.length;
 let seen=0,lit=0;
 for(const n of [12,2,5]){
  const s=room(g,n),w=s.world,play=w.play;
  s.people.forEach(p=>p.bot=true);
  for(let j=0;j<game.seconds*20;j++){
   C.tick(s,w.at+50);
   if(j%3)continue;
   const ms=w.at;
   const before=JSON.stringify(w);
   for(const seat of [-1,n-1]){
    frame(w,ms/1000,seat);frames++;
    const cast=read(shade),path=read(light);
    seen+=cast.length;lit+=path.length;
    if(g===30){
     const wave=play.flood,visible=wave&&w.t<=wave.end;
     const band=path.filter(p=>p.width>.45);
     const flat=[];
     game.fallback({save:noop,restore:noop,beginPath:noop,fill:noop,stroke:noop,fillText:noop,
      ellipse(x,z,r){if(r>.45&&r<1)flat.push(x)}
     },w,(x,z)=>[x,z,1]);
     if(visible){
      const travel=Math.max(0,(w.t-wave.start)/(wave.end-wave.start));
      const x=wave.dir*4.65*(2*travel-1);
      assert.ok(band.length&&band.every(p=>Math.abs(p.x-x)<.001));
      assert.ok(flat.length&&flat.every(px=>Math.abs(px-x)<.001))
     }else assert.equal(flat.length+band.length,0);
     for(const drop of cast.slice(play.flowers.length)){
      assert.ok(play.end-w.t<.92);
      assert.ok(play.flowers.every(f=>dist(drop,f)>=play.radius+.115))
     }
    }
    if(g===35&&play.stage==='windup'){
     assert.ok(dist(cast[0],play.origin)<.001);
     assert.ok(path.length)
    }
    if(g===39)for(const b of play.balls){
     if(b.start>w.t)continue;
     const f=F.clamp((w.t-b.start)/(b.end-b.start),0,1);
     const x=b.fromX+(b.x-b.fromX)*f,z=b.fromZ+(b.z-b.fromZ)*f;
     assert.ok(cast.some(p=>dist(p,{x,z})<.001),'shadow directly under balloon')
    }
    if(g===41)assert.equal(cast.length,2*play.pairs.length);
    if(g===44&&play.result)assert.equal(cast.length+path.length,0,'gallery clear');
    assert.equal(allocated,root.children.length);
   }
   assert.equal(before,JSON.stringify(w),'renderer changed room '+g)
  }
 }
 assert.ok(seen,'missing shadow '+g);
 if(g===33&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)assert.equal(lit,0,'suppress decorative splash');
 else if(![30,32].includes(g))assert.ok(lit,'missing raised marker '+g)
}
console.log('Shared arena shadows and motion cues verified in',frames,'frames across 11 games.');
