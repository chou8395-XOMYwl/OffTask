import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
import './public/party-fanfare.js';

// Record what would be scheduled by a browser without opening a real audio device.
const C=globalThis.PartyCore;
globalThis.document={hidden:false};
const nodes={},$=id=>nodes[id]??={hidden:true,dataset:{}};
const param={
 setValueAtTime(value,t){assert(value>0&&Number.isFinite(value)&&Number.isFinite(t))},
 exponentialRampToValueAtTime(value,t){this.setValueAtTime(value,t)}
};
function rig(){
 let count=0,buffers=0,disconnected=0,muted=false;
 const stops=[];
 const source=()=>({
  frequency:param,connect(){},
  start(t){
   assert(t>=ctx.currentTime&&t<ctx.currentTime+1,'late or unbounded start');
   count++;this.at=t
  },
  stop(t){
   assert(t>this.at&&t<this.at+1,'finite source duration');stops.push(t)
  }
 });
 const ctx={
  currentTime:0,state:'running',sampleRate:48000,
  createBuffer(ch,n){buffers++;return {getChannelData:()=>new Float32Array(n)}},
  createGain:()=>({connect(){},gain:param,disconnect(){disconnected++}}),
  createOscillator:source,createBufferSource:source,
  createBiquadFilter:()=>({connect(){},frequency:param})
 };
 const fan=PartyFanfare.create({$,muted:()=>muted,audio:()=>ctx});
 return {
  ctx,fan,stops,get count(){return count},set muted(m){muted=m},
  get buffers(){return buffers},get disconnected(){return disconnected}
 }
}
const room={partyMode:'remote',me:1,screenOn:false,host:false,since:10000,until:24000,turn:1,phase:'action'};
function state(game){return {...room,game,world:{g:game,born:10000,b:[{score:0},{score:0}]}}}
for(const game of C.menu){
 const s=state(game);
 if([12,20,23].includes(game))s.phase='team';
 if([18,22].includes(game))s.phase='draw';
 const r=rig();
 for(let ms=10000;ms<24000;ms+=20){
  r.ctx.currentTime=(ms-10000)/1000;
  r.fan.frame(s,ms);
  const n=r.count;
  r.fan.frame(s,ms);
  r.fan.frame(s,ms-5);
  assert.equal(r.count,n,'a repeated frame never retriggers the same cue');
 }
 assert(r.count===r.stops.length&&r.count<255,'bounded scheduling');
 assert(r.buffers<=1,'reuse a single noise sample');
 if([28,43,44].includes(game))assert.equal(r.count,0,'no false countdown or borrowed rhythm');
 else assert(r.count>0,'expected music for '+game);
 const n=r.count;
 r.fan.action(s,'special');
 const pressed=r.count;
 r.fan.action(s,'special');
 assert.equal(r.count,pressed,'press throttling');
 r.fan.gain(s,3);
 const awarded=r.count;
 r.fan.gain(s,3);
 assert.equal(r.count,awarded,'points throttling');
 if(game===44)assert.equal(awarded,n);
 else assert(n<pressed&&pressed<awarded);
}
for(const mode of ['couch','remote','hybrid']){
 for(const [me,host,screenOn] of [[-1,false,true],[0,true,false],[1,false,false],[1,false,true]]){
  const s={...state(42),partyMode:mode,me,host,screenOn};
  const r=rig();
  const audible=me<0||!screenOn&&(host||mode!=='couch');
  r.fan.frame(s,s.since);
  assert.equal(r.count>0,audible);
  const n=r.count;
  r.fan.frame({...s,phase:'done'},s.since+10);
  assert.equal(r.count>n,audible);
  const m=r.count;
  r.fan.frame({...s,phase:'done'},s.since+15);
  assert.equal(r.count,m,'one podium cue');
  r.fan.frame({...s,phase:'break'},s.since+5400);
  assert.equal(r.count,m,'no stale celebration after reconnect');
  r.fan.frame({...s,phase:'lobby',game:-1,until:0},s.since);
  assert.equal(r.count>m,audible);
 }
}
for(const reason of ['muted','hidden','suspended']){
 const r=rig(),s=state(42);
 r.fan.frame(s,s.since);
 const n=r.count;
 r.muted=reason==='muted';
 document.hidden=reason==='hidden';
 if(reason==='suspended')r.ctx.state='suspended';
 r.fan.frame(s,s.since+500);
 r.fan.action(s,'special');
 r.fan.gain(s,1);
 assert.equal(r.count,n);
 assert.equal(r.disconnected,1);
 document.hidden=false
}
const r=rig(),tv={...state(40),me:-1};
r.fan.accent({...tv,world:{...tv.world,b:[{score:1},{score:2}]}},tv);
assert(r.count>0&&r.count<=3,'only one snap for a simultaneous group score');
console.log('Party audio passed '+C.menu.length+' games, TV and remote routing, source budgets, mute, background and reconnect checks.');
