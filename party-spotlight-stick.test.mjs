// Feed the real touch handlers and outbound queue without a browser.
// Leave writes pending so the direction at tap and release can be inspected.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';
import {DatabaseSync} from 'node:sqlite';
import './public/party-traffic.js';
const src=readFileSync('public/party.js','utf8');
function part(a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i);
 assert(i>=0&&j>i,a);
 return src.slice(i,j)
}
const client=Function('state','C','width','height','handset',`
 const listeners={},log=[],projections=[],swipes=[],timers=[],windups=[],attrs=new Set();
 const addEventListener=(type,fn)=>listeners[type]=fn;
 const main={getBoundingClientRect:()=>({left:0,top:0,right:390,bottom:844}),
  addEventListener:(type,fn)=>listeners['main'+type]=fn};
 const world={parentElement:main,setPointerCapture:id=>world.capture=id};
 const bpad={style:{}},pad={style:{},contains:el=>el===pad||el===bpad,
  getBoundingClientRect:()=>({left:20,top:500,x:20,y:500,width,height}),
  setAttribute:n=>attrs.add(n),hasAttribute:n=>attrs.has(n),removeAttribute:n=>attrs.delete(n),
  addEventListener:(type,fn)=>listeners['pad'+type]=fn};
 const skills={addEventListener:(type,fn)=>listeners['skills'+type]=fn};
 const feedback={push:(seq,v)=>swipes.push(v),windup:(seq,v)=>windups.push(v)};
 const motion={input:(at,v)=>projections.push(v)};
 const practiceOver=()=>false,chime=()=>{},clearTimeout=()=>{},setTimeout=(f,t)=>timers.push({f,t});
 const document={hidden:false},dialog={open:false},localMoves={},extra=null,five=null,solo=null,trial=null;
 const padOnly=()=>handset,now=()=>400,epoch=0,code='TEST',command=false;
 const traffic=C.traffic.create(),pending=[],remote=(name,args)=>new Promise(()=>log.push(args));
 let stick,drag,driveTimer,seq=0,axis=[0,0],sentAxis=axis,lastAxis='0,0',lastSent=0,keys={};
 ${part('function queueDrive(', 'async function send(')}
 ${part('function bumperWait(', 'function inReach(')}
 ${part('function effect(a){',"document.addEventListener('click',async")}
 ${part('function analogSpotlight(', 'function survivalHUD(')}
 return {listeners,world,pad,bpad,main,attrs,log,projections,swipes,windups,timers,traffic,queueDrive,axis:()=>axis}
`);
const thumb=(x,y,id=1,target=null)=>({pointerId:id,target,clientX:x,clientY:y,button:0,preventDefault(){}});
const press={target:{closest:()=>({dataset:{do:'skillspecial'}})},button:0,pointerId:2,preventDefault(){}};
const room=(g,handset=false,width=112)=>client({me:0,people:[{},{}],phase:'action',game:g,partyMode:handset?'couch':'remote',
 world:{g,at:400,b:[{wait:0},{wait:0}]}},PartyCore,width,g===56?70:width,handset);
for(const g of PartyCore.menu.filter(PartyCore.directional))for(const handset of [false,true]){
 const w=room(g,handset,handset?172:112);
 const {world,main,attrs,listeners:events,axis}=w;
 events.mainpointerdown(thumb(42,454,1,main));
 assert.equal(world.capture,1);
 assert(attrs.has('data-floating'));
 world.onpointermove(thumb(43,455));
 assert.deepEqual(axis(),[0,0]);assert.equal(w.log.length,0);
 world.onpointermove(thumb(59,454));
 assert(axis()[0]>.45&&axis()[0]<.85);
 assert.equal(w.projections.length>0,!handset);
 assert.equal(w.swipes[0][0],axis()[0]);
 world.onpointermove(thumb(80,492));
 assert(Math.abs(Math.hypot(...axis())-1)<1e-7);
 if(g===56)assert.deepEqual(axis(),[1,0]);else assert.equal(axis()[0],axis()[1]);
 world.onpointermove(thumb(240,492));
 world.onpointermove(thumb(194,492));
 assert(axis()[0]<-.42,'short reversal after a long swipe');
 const held=axis();
 events.skillspointerdown(press);
 assert.deepEqual(w.windups,[held]);
 world.onpointerup(press);
 assert.deepEqual(axis(),held);
 world.onlostpointercapture({pointerId:1});
 assert.deepEqual(axis(),[0,0]);
 assert(!attrs.has('data-floating'));assert.equal(w.pad.style.translate,'');
 const pad=room(g,handset,120);
 pad.listeners.padpointerdown(thumb(110,g===56?535:560,1,pad.pad));
 assert.deepEqual(pad.axis(),[1,0]);assert(!pad.attrs.size);
 pad.world.onpointermove(thumb(80,g===56?510:560));
 assert.deepEqual(pad.axis(),[0,0]);
 pad.world.onpointercancel({pointerId:1});
 assert.equal(pad.log.at(-1).vector[0],0)
}
// Reproduce a left/right dead zone on the large paired controller.
// Both poses are still inside the printed ring after the thumb turns.
const analog=PartyCore.live.filter(g=>PartyCore.menu.includes(g)&&![38,41,43,44,46,47,48,53,59,61].includes(g));
for(const g of [-1,...analog])for(const handset of [false,true])for(const sign of [-1,1]){
 const size=handset?172:112,cx=20+size/2,cy=g===56?535:500+size/2;
 const {listeners,main,pad,bpad,world,axis,swipes}=room(g,handset,size);
 const rim=cx+sign*(size/2-4);
 listeners.padpointerdown(thumb(rim,cy,1,pad));
 assert.deepEqual(axis(),[sign,0]);
 world.onpointermove(thumb(rim-sign*38,cy+2));
 assert(axis()[0]*sign<-.48&&axis()[1]===0,'reverse without crossing the ring, game '+g);
 assert.equal(swipes.at(-1)[0],axis()[0]);
 world.onpointerup(thumb(rim,cy));
 // Grabbing the knob off-center, then crossing the printed center by a
 // few pixels, must keep the chosen direction. The other thumb is free.
 listeners.padpointerdown(thumb(cx-sign*13,cy,1,bpad));
 assert.deepEqual(axis(),[0,0]);
 world.onpointermove(thumb(cx,cy+2));
 assert(axis()[0]*sign>.39&&axis()[1]===0,'off-center horizontal grip '+g);
 world.onpointermove(thumb(cx+sign*20,cy));
 assert.deepEqual(axis(),[sign,0]);
 world.onpointercancel(thumb(cx,cy));
 // Horizontal movement remains possible at the physical display edge,
 // including in the blank margin underneath a short low-power canvas.
 const edge=sign<0?0:390;
 listeners.mainpointerdown(thumb(edge-sign*5,430,3,main));
 assert(axis()[0]*sign>.65,'outward edge response '+g);
 world.onpointermove(thumb(edge,430,3));
 assert.deepEqual(axis(),[sign,0]);
 world.onpointermove(thumb(edge-sign*53,430,3));
 assert.deepEqual(axis(),[-sign,0]);
 world.onpointerup(thumb(edge,430,3));
 assert.deepEqual(axis(),[0,0])
}
// Lost or unavailable pointer capture must not leave the old finger in
// control. A skill tap over another target must never end the drag.
{
 const {listeners,pad,world,axis}=room(55);
 world.setPointerCapture=()=>{throw new Error('capture unavailable')};
 const touch=(x,id=1)=>({...thumb(x,556,id,pad),pointerType:'touch',isPrimary:true});
 listeners.padpointerdown(touch(26));
 assert.equal(axis()[0],-1);
 listeners.pointermove(thumb(150,556,1,{}));
 assert.equal(axis()[0],1);
 listeners.pointerup(press);assert.equal(axis()[0],1);
 listeners.pointercancel(thumb(120,556,1,{}));
 assert.deepEqual(axis(),[0,0]);
 listeners.padpointerdown(touch(114));
 listeners.padpointerdown({...touch(26,3),isPrimary:false});
 assert.equal(axis()[0],1);
 listeners.padpointerdown(touch(26,4));
 assert.equal(axis()[0],-1);
 listeners.pointerup(thumb(28,556,4,{}));
 assert.deepEqual(axis(),[0,0])
}
console.log('Both directions passed across '+analog.length+' stick games and the plaza, including edge, grip, recovery and reversal.');
// With all four network writes busy, a queued dash retains its actual
// direction and the client's later release goes out in the next slot.
{
 const w=room(54);
 for(let i=0;i<4;i++)w.traffic.begin(true,0);
 w.listeners.padpointerdown(thumb(114,556,1,w.pad));
 w.listeners.skillspointerdown(press);
 w.world.onpointerup({pointerId:1});
 assert(!w.log.length);
 w.traffic.end(true);w.queueDrive();
 assert.equal(w.log[0].skill,'skill');
 assert.deepEqual(w.log[0].vector,[1,0]);
 w.traffic.end(true);w.timers.find(e=>e.t===0).f();
 assert.deepEqual(w.log[1].vector,[0,0]);
 assert(w.log[1].seq>w.log[0].seq)
}
for(const g of [53,59,61]){
 const w=room(g);
 w.world.onpointerdown(thumb(40,80));
 assert(!w.attrs.size&&!w.world.capture)
}
{
 const w=room(56);
 const key=k=>({key:k,target:{matches:()=>false},preventDefault(){}});
 w.listeners.keydown(key('ArrowRight'));
 w.listeners.keydown(key('ArrowUp'));
 assert.deepEqual(w.axis(),[1,0]);
 w.listeners.blur();assert.deepEqual(w.axis(),[0,0])
}
console.log('All 26 directional games passed Remote and TV, including two thumbs, short swipes, diagonal limits, steering reversals, ordered dash and release.');
// Deliver the same two-thumb inputs to the actual room endpoint after
// a newer direction/stop has committed. An inverted second tap must not
// give the action the new heading or make a stopped thumb start running.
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
  for(const partyMode of ['remote','couch','hybrid'])for(const game of PartyCore.menu.filter(PartyCore.directional)){
   const tv=partyMode!=='remote',keys=Array.from({length:3},()=>crypto.randomUUID());
   let code;
   async function call(i,action='poll',args={},status=200){
    const body=JSON.stringify({action,code,key:keys[i],...args});
    const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
    const state=await res.json();
    assert.equal(res.status,status,partyMode+' '+game+' '+action+' '+state.error);
    return state
   }
   const profile=i=>({name:'Player '+i,char:i});
   code=(await call(tv?2:0,'create',{tv,partyMode,...profile(0)})).code;
   for(let i=tv?0:1;i<2;i++)await call(i,'join',profile(i));
   now=(await call(0,'start',{game,intro:true})).until+500;
   const {turn}=await call(0);
   const tap={phase:'action',turn,seq:2,skill:'skill',vector:[1,0],pressedAt:now-15};
   for(let i=0;i<2;i++){
    const swipe={phase:'action',turn,seq:3,vector:[i?-1:0,0]};
    await call(i,'drive',swipe);
    now+=85;
    const newest=(await call(i)).world.b[i];
    await call(i,'drive',{...tap,vector:['bad']},400);
    const p=(await call(i,'drive',tap)).world.b[i];
    assert.equal(p.seq,3);
    assert.equal(p.actionSeq.skill,2);
    for(const k of ['mx','mz','dx','dz','press'])assert.equal(p[k],newest[k],k+' changed on late tap');
    if(game!==8)assert(p.wait>0,game+' did not recharge');
    if(game===52)assert(p.boost>0);
    if(game===54)assert.deepEqual([p.glideX,p.glideZ],[1,0]);
    if(game===58)assert.deepEqual([p.needleX,p.needleZ],[1,0]);
    if(game===60)assert.deepEqual([p.burstX,p.burstZ],[1,0]);
    const dupe=(await call(i,'drive',{...tap,vector:[0,1]})).world.b[i];
    assert.deepEqual(dupe,p);
    const observed=(await call(tv?2:1-i)).world.b[i];
    assert.equal(observed.mx,swipe.vector[0]);assert.equal(observed.mz,0)
   }
  }
 }finally{Date.now=clock;db.close()}
}
console.log('Worker preserved the original skill heading and newest stick after reordered and duplicate actions across all directional games in TV, hybrid and remote rooms.');
// A fast Dive travels briefly in its intended direction even when
// released on the same tick. A new turn wins without waiting to land.
for(const turn of [false,true]){
 const s={game:54,people:[{name:'Player',char:0}],input:{}};
 PartyCore.world(s,54,10000);
 const w=s.world,p=w.b[0];w.play.herd=[];
 Object.assign(p,{x:0,z:-2,vx:0,vz:0});
 PartyCore.drive(w,0,[1,0],'skill');PartyCore.drive(w,0,[0,0]);
 PartyCore.tick(s,w.at+50);
 assert(p.x>.25&&p.z===-2);
 assert.deepEqual([p.mx,p.mz],[0,0]);
 const x=p.x;
 if(turn)PartyCore.drive(w,0,[-1,0]);
 PartyCore.tick(s,w.at+100);
 assert(turn?p.x<x:p.x>x+.5);
 PartyCore.drive(w,0,[0,0]);
 PartyCore.tick(s,w.at+200);
 const end=p.x;PartyCore.tick(s,w.at+500);
 assert(Math.abs(end-p.x)<.001);
 assert.equal(p.z,-2);
 assert(p.wait>0)
}
