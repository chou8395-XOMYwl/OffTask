// Exercise all three duel scenes with the same Three.js meshes as the WebGL
// display. Keep gameplay widgets intact while the canvas is drawn over them.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,T=createRequire(import.meta.url)('./public/party-three.js');
let reduced=false,frames=0,scene;
const noop=()=>{},gradient=()=>({addColorStop:noop});
const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]??noop});
const sandbox={THREE:T,PartyCore:C,devicePixelRatio:1,matchMedia:()=>({matches:reduced}),
 document:{createElement:()=>({style:{},getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,puppet,toyModel,'),sandbox);
runInNewContext(readFileSync('public/party-duels.js','utf8'),sandbox);
const {arenaTools,puppet,toyModel}=sandbox.PartyArt;
const renderer={setPixelRatio:noop,setSize:noop,render(g){
 scene=g;frames++;g.updateMatrixWorld(true);
 g.traverseVisible(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite))})
}};
function room(game,n){
 const r={people:Array.from({length:n},(_,char)=>({char,name:'Seat '+char})),input:{}};
 C.lobby(r,10);assert.ok(C.intro(r,game,20));C.update(r,r.until);
 assert.equal(r.phase,'duel');return r
}
function el(left,top,width,height){
 const flags=new Set();
 return {getBoundingClientRect:()=>({left,top,width,height}),isConnected:true,clientWidth:width,clientHeight:height,
  classList:{contains:v=>flags.has(v),add:v=>flags.add(v)},dataset:{}}
}
const active=name=>scene.children.filter(o=>o.visible&&o.name===name);
for(reduced of [false,true])for(const [W,H] of [[1280,720],[360,780]]){
 const canvas=el(0,0,W,H),stage=sandbox.PartyDuels.create(renderer,canvas,{...arenaTools,puppet,toyModel});
 const tile=Math.min(W/3,H*.20),cells=Array.from({length:9},(_,j)=>el(j%3*tile,H*.2+Math.floor(j/3)*tile,tile,tile));
 const board={...el(0,0,W,H),querySelectorAll:()=>cells,firstElementChild:{}};
 const observer=r=>W>H?-1:r.lead===0?1:0;
 function draw(r,ms,root=board){
  const s=C.snapshot(r,observer(r),false,ms);
  stage.frame(s,root,ms)
 }
 const turf=room(14,12),star=turf.extra.stars[0],at=star.at;
 draw(turf,at-900);assert.equal(active('incomingStar').length,0);
 draw(turf,at-300);assert.equal(active('incomingStar').length,reduced?0:1);
 draw(turf,at-20);
 const floor=active('contact')[0]?.position.y;
 const y=active('incomingStar')[0]?.position.y;
 cells[star.key].classList.add('turfStar');draw(turf,at);
 assert.equal(active('incomingStar').length,0);
 assert.equal(active('goldStar').length,1);
 if(!reduced){
  assert.ok(active('goldStar')[0].position.y<y);
  assert.equal(active('contact')[0].position.y,floor)
 }
 const seat=turf.people.findIndex((_,i)=>turf.extra.readyAt[i]<=at);
 assert.ok(C.accept(turf,seat,star.key,at));
 const burst=turf.extra.burst;assert.ok(burst.extra>=0);
 for(const i of [burst.key,burst.extra])cells[i]=el(i%3*tile,H*.2+Math.floor(i/3)*tile,tile,tile);
 for(const i of [burst.key,burst.extra])cells[i].classList.add('turfWet');
 const land={...board,firstElementChild:{}};
 draw(turf,at+141,land);assert.equal(active('paintOrb'+turf.sides[seat]).length,reduced?0:1);
 assert.equal(active('goldStar').length,0);
 draw(turf,at+400,land);assert.equal(active('paintOrb'+turf.sides[seat]).length,0);

 const penguin=room(21,12);
 draw(penguin,penguin.since);
 assert.equal(active('ice').length,9);
 assert.equal(active('beat').length,0);
 assert.ok(C.accept(penguin,penguin.lead,4,penguin.since+120));C.update(penguin,penguin.since+500);
 cells.forEach((o,j)=>o.dataset.start=penguin.since+penguin.extra.offsets[j]);
 draw(penguin,penguin.since+740+1.29*C.hide.pace(1));
 assert.equal(active('beat').length,1);
 assert.equal(active('beat')[0].position.x,1.5*tile);
 C.update(penguin,penguin.until);C.update(penguin,penguin.until);
 assert.ok(C.accept(penguin,penguin.lead,0,penguin.since+120));C.update(penguin,penguin.since+500);
 cells.forEach((o,j)=>o.dataset.start=penguin.since+penguin.extra.offsets[j]);
 const toss=penguin.since+100;
 assert.ok(C.accept(penguin,penguin.lead,1,toss));draw(penguin,toss);
 const air=active('baitFish')[0].position.y;
 draw(penguin,toss+228);
 assert.equal(active('baitFish').length,1);
 if(!reduced)assert.ok(active('baitFish')[0].position.y<air);
 draw(penguin,toss+810);assert.equal(active('baitFish').length,0);
 for(let k=0;k<5;k++)C.update(penguin,penguin.until);
 assert.equal(penguin.leg,4);
 assert.ok(C.accept(penguin,penguin.lead,4,penguin.since+40));
 C.update(penguin,penguin.since+65);
 assert.ok(C.accept(penguin,penguin.lead,3,penguin.since+130));
 draw(penguin,penguin.since+430);
 assert.equal(active('baitFish').length,2);
 for(const n of [2,5,12]){
  const boss=room(26,n);
  const seats=boss.people.map((_,i)=>i).filter(i=>i!==boss.lead&&(W>H||i===observer(boss)));
  const cols=Math.min(4,seats.length),w=.74*W/cols,h=.52*H/Math.ceil(seats.length/cols);
  const tracks=seats.map((i,j)=>{
   const o=el(j%cols*w,H*.2+Math.floor(j/cols)*h,w,h);o.dataset.runner=i;return o
  });
  const root={...board,querySelectorAll:()=>tracks,querySelector:()=>el(W*.78,H*.29,W*.2,W*.22)};
  draw(boss,boss.since,root);
  assert.equal(active('pier').length,seats.length);
  assert.equal(active('ice').length,0);
  let low;
  for(const kind of [0,1,0]){
   const shot=boss.extra.gold??boss.since+800;
   assert.ok(C.accept(boss,boss.lead,kind,shot));C.update(boss,shot);
   const k=kind?'flying':'rolling';
   draw(boss,boss.since,root);const x=active(k)[0].position.x;
   draw(boss,boss.since+520,root);const o=active(k)[0];
   assert.equal(active(k).length,seats.length);
   assert.ok(o.position.x<x);
   assert.equal(active('heightDots').length,kind?seats.length:0);
   if(kind)assert.ok(o.position.y>low);else low=o.position.y;
   if(boss.extra.charged&&!reduced)assert.equal(active('chargedTrail').length,seats.length);
   assert.ok(active('contact').some(sh=>sh.position.x===o.position.x&&sh.position.y<o.position.y));
   if(W<H&&!kind){
    tracks[0].classList.add('dbUp');
    const shadow=at=>{
     draw(boss,at,root);
     return active('contact').find(o=>Math.abs(o.position.x-.36*w)<.01).scale.x
    };
    const crouched=shadow(boss.until-650),rising=shadow(boss.until-190),apex=shadow(boss.until-5);
    assert(reduced?crouched===apex:crouched>rising&&rising>apex,'only lift at contact');
   }
   C.update(boss,boss.until);draw(boss,boss.since+180,root);
   draw(boss,boss.since+440,root);assert.equal(active(k).length,0);
   C.update(boss,boss.until)
  }
 }
}
console.log('Verified',frames,'duel render frames with normal and reduced motion, bonus timing, hit shadows, fish cues, 2–12 seats and TV lanes.');
