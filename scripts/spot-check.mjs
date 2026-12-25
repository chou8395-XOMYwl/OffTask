// Headless gate for a Spotlight view. Plays whole bot rounds through the real
// engine with a stub renderer and fails on anything a player would feel:
// a lost player, a broken number, a leaked write to the room, or a slow frame.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import '../worker/party-api.mjs';
const C=globalThis.PartyCore,read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const FILES={52:'skyways',53:'skyways',54:'spark',55:'spark',56:'rush',57:'rush',58:'starlight',59:'starlight',60:'firefly',61:'firefly'};
function sandbox(){
 const paint=new Proxy({},{get:(o,k)=>o[k]??(k==='measureText'?()=>({width:60}):String(k).startsWith('create')?()=>({addColorStop(){}}):()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const document={createElement:()=>({width:1,height:1,style:{},getContext:()=>paint,addEventListener(){}}),createElementNS:()=>({style:{},addEventListener(){}}),querySelector:()=>({append(){}}),addEventListener(){}};
 const env={console,document,performance,PartyCore:C,matchMedia:()=>({matches:!!env.still}),devicePixelRatio:2,Uint8Array,Float32Array};
 env.window=env.self=env.globalThis=env;
 runInNewContext(read('party-three.js'),env);
 runInNewContext(read('party-art.js').replace('window.PartyArt={','window.PartyArt={puppet,arenaTools,toyModel,buildArena,crane,kart,cart,mallet,animateCart,animateMallet,actionEffects,'),env);
 for(const f of ['core','camera','stage','juice','cast','audio','director'])runInNewContext(read('spot-'+f+'.js'),env,{filename:'spot-'+f+'.js'});
 return env
}
export function rig(id,{W=390,H=844,still=false}={}){
 const env=sandbox();env.still=still;const file=FILES[id]?'spot-'+FILES[id]:id>=30?'party-fairground':'party-boardwalk';
 if(id<30)for(const ext of ['sets','scenery','karts'])runInNewContext(read('party-'+ext+'.js'),env,{filename:'party-'+ext+'.js'});
 runInNewContext(read(file+'.js'),env,{filename:file+'.js'});
 assert(env.Spot.views[id],'spot-'+FILES[id]+'.js must register view '+id);
 let calls=0;
 const renderer={shadowMap:{},setPixelRatio(){},setSize(){},render(scene){scene.updateMatrixWorld();calls=0;(function walk(o){if(!o.visible)return;if(o.isMesh||o.isSprite||o.isLine||o.isPoints)calls++;o.children.forEach(walk)})(scene)}};
 const tokens=Array.from({length:12},()=>({style:{},hidden:true}));
 const spot=env.Spot.create(renderer,{clientWidth:W,clientHeight:H},{T:env.THREE,...env.PartyArt,tokens});
 // The fairground art is registered by the Worker outside the VM.
 // Supply its canvas only during synchronous paint and restore the host.
 if(id<52&&id>=30){
  const draw=spot.frame;
  spot.frame=(...args)=>{
   const previous=globalThis.document;
   try{globalThis.document??=env.document;return draw(...args)}
   finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
  }
 }
 return {env,spot,tokens,get calls(){return calls}}
}
export function room(id,n,seed=19){
 let v=seed;const old=Math.random;Math.random=()=>((v=v*16807%2147483647)-1)/2147483646;
 const s={game:id,phase:'action',me:0,now:1e6,input:{},people:Array.from({length:n},(_,char)=>({name:C.names[char],char,bot:true}))};
 if(C.festival.games[id]&&C.festival.games[id].kind!=='solo')C.teams.prepare(s,id);
 C.world(s,id,1e6);
 return {s,tick:ms=>{Math.random=()=>((v=v*16807%2147483647)-1)/2147483646;C.tick(s,1e6+ms);Math.random=old},done:()=>{Math.random=old}}
}
// Camera limit in normalised units: inside the picture with a body's margin.
export function check(id,{budget=175}={}){
 const def=C.festival.games[id],seconds=def?.seconds??30,out={worst:0,calls:0,frames:0};
 for(const [W,H,phone,n,still] of [[390,844,true,4,false],[320,568,true,12,false],[844,390,true,6,false],[1280,720,false,12,false],[1280,720,false,2,false],[390,844,true,5,true]]){
  const kit=rig(id,{W,H,still}),{s,tick,done}=room(id,n,19+n),{spot}=kit,me=phone?0:-1;
  for(let ms=0;ms<=seconds*1000;ms+=40){
   tick(ms);const w=s.world,frozen=JSON.stringify(w);
   const view={...w,b:w.b.map(p=>({...p})),visualT:w.t+Math.min(.65,Math.max(0,(1e6+ms-w.at)/1000))};
   spot.frame(5+ms/1000,{people:s.people,world:view,me,now:1e6+ms,labels:true,phase:'action'});
   assert.equal(JSON.stringify(w),frozen,'view '+id+' wrote to the room');
   const c=spot.cam.state;assert(Object.values(c).every(Number.isFinite),'camera NaN in '+id);
   assert(Math.abs(spot.cam.cam.position.x-c.x)<1e-6,'view '+id+' yawed the camera');
   if(ms>1000)for(const [i,p] of view.b.entries()){
    if(p.left||p.out||phone&&i!==me)continue;
    const a=spot.cast.seats[i];if(!a?.base.visible)continue;
    const [x,y]=spot.project(a.x,a.z,(a.y||0)+.35),off=Math.max(-x,x-W,-y,y-H);
    out.worst=Math.max(out.worst,off);
    assert(off<0,`view ${id} lost seat ${i} at ${ms}ms on ${W}x${H}: ${x|0},${y|0}`)
   }
   spot.scene.traverse(o=>assert(Number.isFinite(o.position.x+o.position.y+o.position.z+o.scale.x+o.rotation.z),'NaN in scene '+id));
   out.calls=Math.max(out.calls,kit.calls);out.frames++
  }
  done()
 }
 assert(out.calls<=budget+110,`view ${id} peaks at ${out.calls} draw calls`);
 return out
}
if(import.meta.url==='file://'+process.argv[1])for(const id of process.argv.slice(2).map(Number))console.log(id,check(id));
