// Exercise the real Three.js rigs without a GPU. Check that repeatedly
// animating the same pose doesn't shrink or grow any part of its mesh.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';

const THREE=createRequire(import.meta.url)('./public/party-three.js');
const C=globalThis.PartyCore,noop=()=>{};
const context=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>context})}};
sandbox.window=sandbox;
const code=readFileSync('public/party-art.js','utf8');
runInNewContext(code.replace('window.PartyArt={','window.PartyArt={puppet,mallet,animateMallet,cart,animateCart,'),sandbox);
const A=sandbox.PartyArt;
assert.equal(C.names.length,20);
assert.equal(new Set(C.names).size,20);
assert.equal(new Set(A.colors).size,20);
assert.equal(C.icons.length,20);
const parent=new THREE.Group();
function measure(root){
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(root);
 const size=bounds.getSize(new THREE.Vector3());
 assert.ok(size.toArray().every(v=>Number.isFinite(v)&&v>0&&v<6),size.toArray().join(','));
 return size.toArray()
}
for(let k=0;k<20;k++){
 const actor=A.puppet(parent,k,true);
 actor.animate(1.35);
 const rest=measure(actor.root);
 for(let i=0;i<300;i++)actor.animate(i/30,['pose','jump','dance','bonk','poke','spin','sleep'][i%7],(i%17)/17,true);
 actor.animate(1.35);
 assert.deepEqual(measure(actor.root),rest,C.names[k]);
 parent.remove(actor.root)
}
const fallback=sandbox.PartyFallback({insertBefore:noop,clientWidth:400,clientHeight:540});
const people=Array.from({length:12},(_,i)=>({name:C.names[i+6],char:i+6}));
for(const game of [0,6]){
 const s={people};
 C.world(s,game,10000);
 const w=s.world;
 const props=people.map((p,i)=>game===6?A.mallet(parent,i):A.cart(parent,i));
 for(const me of [-1,0]){
  fallback.frame(1,{people,me,game,now:w.at});
  C.drive(w,0,[.2,.5],'skill');
  for(let step=0;step<12;step++){
   C.tick(s,w.at+50);
   for(const [i,prop] of props.entries()){
    const b=w.b[i];
    if(game===6)A.animateMallet(prop,b,w.t,w.at,.2*i,false,12,me===i);
    else A.animateCart(prop,b,w.t,.2*i,false,12);
    measure(prop)
   }
   fallback.frame(2,{people,me,game,world:w,arenaState:{b:w.b,f:[]},now:w.at})
  }
  fallback.frame(3,{people,me,game,now:w.at})
 }
}
console.log('All 20 character rigs, animated props, and both fallback games passed.');
