import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-midway.js';
const M=globalThis.PartyMidway,C=globalThis.PartyCore;
function room(n,g){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Guest '+char})),input:{}};
 C.lobby(s,10000);
 assert(C.intro(s,g,10001));C.update(s,s.until);
 return s
}
// Prediction, the server, a restarted server with the raid ledger, and a
// spectator must agree even when the final delivery packet is replayed.
for(const n of [1,2,5,12])for(const legacy of [true,false]){
 let s=room(n,11);
 if(legacy)delete s.extra.express;
 const local={...s.start[0]},q=s.extra;
 const press=(item,time)=>{
  const key=q.cargo[local.tray].indexOf(item),at=q.open+time;
  const event=[[local.seq+1,key,at]];
  assert.ok(C.taps.tap(q,local,key,at));local.seq++;
  assert.ok(C.taps.submit(s,0,s.turn,event,at+162));
  assert(!C.taps.submit(s,0,s.turn,event,at+192));
  assert.equal(s.start[0].score,local.score);
  assert.equal(s.start[0].gain,local.gain);
  assert.equal(s.start[0].goldChain,local.goldChain);
  s=JSON.parse(JSON.stringify(s))
 };
 for(let i=0;i<4;i++)press('g',i*280);
 assert.equal(local.goldChain,legacy?undefined:3);
 press('p',1190);
 assert.equal(local.score,legacy?9:12);
 for(const seat of [0,n-1,-1]){
  const view=C.snapshot(s,seat,false,q.open+1400);
  assert.equal(view.start[0].score,local.score);
  assert.equal(view.parcelClock,undefined)
 }
 for(let i=0;i<3;i++)press('g',1500+i*280);
 press('b',2400);press('p',3300);
 assert.equal(local.gain,1);assert.equal(local.goldChain,legacy?undefined:0)
}
for(const point of [0,20,50,94,100])for(const scale of [.51,.82]){
 const shape=[11010,9090,18020,2080],copy=shape.slice();
 const stamp=M.place(shape,point,100-point,scale);
 assert.deepEqual(shape,copy);
 assert.deepEqual(stamp.map(x=>x>=10000),[true,false,true,false]);
 for(const a of stamp){
  assert(Number.isInteger(a));assert(a%100>=1&&a%100<=98);
  assert(Math.floor(a%10000/100)>=1&&Math.floor(a%10000/100)<=98)
 }
}
const made=[],noop=()=>{},canvas=new Proxy({},{get:(o,k)=>o[k]??noop});
const stampButton={dataset:{do:'stamp1'}};
const pad={previousElementSibling:{classList:{contains:()=>true},querySelectorAll:()=>[stampButton]},
 isConnected:true,getBoundingClientRect:()=>({left:20,top:100,width:300,height:300}),
 classList:{toggle:noop,remove:noop},getContext:()=>canvas};
M.stamps(pad,()=>[10010,9090],noop,(k,v)=>made.push([k,v]));
for(const cancel of [true,false]){
 const e={clientX:41,clientY:25,pointerId:1,button:0};
 stampButton.onpointerdown(e);
 stampButton.onpointermove({...e,clientX:250,clientY:120});
 if(cancel)stampButton.onpointercancel(e);
 stampButton.onpointerup(e)
}
assert.equal(made.length,1);assert.equal(made[0][0],1);
for(const g of [11,15,27,28,29])for(const n of [2,12]){
 const s=room(n,g);
 for(const seat of [-1,0,n-1]){
  const view=C.snapshot(s,seat,false,s.extra.open+30),copy=structuredClone(view);
  const root={classList:{toggle:noop,remove:noop,add:noop},querySelector:noop};
  for(let t=s.extra.open-500;t<s.extra.end+50;t+=53)M.quick(root,view,view.start[seat<0?0:seat],t);
  assert.deepEqual(view,copy)
 }
}
console.log('Midway checked rush deliveries, reconnects, replay, stamp bounds, cancellation, TV and Remote timing cues.');
