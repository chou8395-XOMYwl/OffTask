import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-director.js';

const C=globalThis.PartyCore,{frame,follow,closeFrame,sideline}=globalThis.PartyDirector;
const steering=[52,54,55,56,57,58,60];
function world(game,n){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Seat '+char})),input:{},game,phase:'action',me:0,now:10000,partyMode:'remote'};
 C.world(s,game,s.now);
 return s.world
}
let checks=0;
for(let game=52;game<=61;game++){
 for(const n of [2,3,4,5,6,7,8,12]){
  const w=world(game,n),before=JSON.stringify(w);
  const flatStage=!!C.festival.games[game].scenePose;
  for(const [W,H,phone] of [[1280,720,false],[1920,1080,false],[1024,768,false],[320,568,true],[390,844,true],[844,390,true],[768,1024,true]]){
   for(const flat of [true,false]){
    const f=flat?closeFrame(game,W,H,phone,false,n>7,n,true,!flatStage):
     frame(game,W,H,phone,false,n>7,false,n,true);
    const span=W*f.height/H,details=JSON.stringify({game,n,W,H,flat,span});
    assert(Number.isFinite(f.pitch+f.height+f.center+f.lift),details);
    if(!phone||game===59)assert(span>=10,details);
    if(steering.includes(game)){
     if(W===390)assert(span<=8.18,details);
     if(W===390)assert(frame(game,W,H,true,false,n>7,false,n,true,true).height*W/H>10.5);
     // Check both edges, the dead zone and the full travel of a thumb.
     let previous=-Infinity;
     for(let j=-93;j<=93;j++){
      const x=j*.05;
      const offset=follow({g:game,b:[{x}]},0,span);
      assert(offset>=previous&&Math.abs(x-offset)+.5<=span/2,details);
      if(!phone||Math.abs(x)<.5)assert.equal(Math.abs(offset),0,details);
      previous=offset
     }
     if(!phone){
      const floor=z=>f.center+(flat?z*.86:z*Math.sin(f.pitch)+f.lift*Math.cos(f.pitch))/f.height;
      assert(floor(-3.45)>.135&&floor(3.45)<.90,details)
     }
    }
    if(flatStage)w.b.forEach((p,i)=>{
     const {x}=C.festival.games[game].scenePose(w,p,i);
     const offset=phone&&W/H<.82?follow(w,i,span):0;
     assert(Math.abs(x-offset)+.34<span/2,details+' seat '+i)
    });
    checks++
   }
  }
  assert.equal(JSON.stringify(w),before,'camera changed simulation');
 }
}
// The objective takes precedence over a cluster of off-screen rivals.
for(const [game,expected] of [[54,'CASE'],[52,'SAFE'],[60,'BANK'],[55,'2 FOES'],[56,'×2']]){
 const w=world(game,3),labels=[];
 Object.assign(w.play,{owner:1,axis:'x',center:4.2,result:false});
 w.b[0].x=-3.8;w.b[0].swarm=1;w.b[1].x=4.5;w.b[2].x=4;
 const ctx=new Proxy({fillText:text=>labels.push(text)},{get:(target,key)=>target[key]??(()=>{})});
 sideline(ctx,w,0,(x,z)=>[275+x*55,280+z*46,55],390);
 assert.deepEqual(labels,[expected]);
 sideline(ctx,w,-1,(x,z)=>[275+x*55,280+z*46,55],390);
 assert.equal(labels.length,1);
}
// The same lateral position can be visible at the back and outside
// the screen at the front. Count only the rival who actually needs a tag.
for(const g of [54,55]){
 const w=world(g,3),labels=[];
 const ctx=new Proxy({fillText:t=>labels.push(t)},{get:(o,k)=>o[k]??(()=>{})});
 Object.assign(w.b[1],{x:3.8,z:3.3});Object.assign(w.b[2],{x:3.8,z:-3.3});
 w.play.owner=1;
 const project=(x,z)=>[195+x*(50+z),280+z*42,50+z];
 sideline(ctx,w,0,project,390);
 assert.deepEqual(labels,[g===54?'CASE':'P2']);
}
console.log('Verified',checks,'Spotlight phone and TV views, offscreen cues and bounded tracking.');

// A hard turn at the near edge used to put the local rider or gardener
// underneath the left thumb on a compact landscape phone.
{
 const {rig,room}=await import('./scripts/spot-check.mjs');
 for(const g of [56,57]){
  const W=568,H=320,me=1,{spot}=rig(g,{W,H}),{s,tick,done}=room(g,4,622);
  for(let ms=0;ms<=30000;ms+=205){
   tick(ms);const w=s.world;
   spot.frame(1+ms/1000,{people:s.people,world:w,me,now:w.at,labels:true,phase:'action'});
   const a=spot.cast.seats[me];if(w.b[me].out||!a?.base.visible)continue;
   const [x,y]=spot.project(a.x,a.z,a.y+.35),padW=g===56?W*.22:81,padH=g===56?70:81;
   assert(Math.hypot((x-(.04*W+padW/2))/(padW/2),(y-(H-58-padH/2))/(padH/2))>=1,'behind steering pad '+g);
   assert(Math.hypot((x-(.96*W-41.5))/41.5,(y-(H-58-36.5))/36.5)>=1,'behind skill '+g)
  }
  done()
 }
}
