// Real controller callbacks, a simulated browser clock and the room's own games.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// The two-thumb layout shares .choices with the boxing, rope and swimming
// controls. A pass-through gap must never make its action keys inert.
const fiveCSS=readFileSync('public/party-five.css','utf8');
const inputCSS=readFileSync('public/party-controls.css','utf8');
assert.doesNotMatch(fiveCSS,/#skills\.choices\s*\{[^}]*pointer-events:\s*none/);
assert.match(inputCSS,/#skills\.extraPad \.arcKey\s*\{[^}]*pointer-events:\s*auto/);
import './worker/server.mjs';
import './public/party-controls.js';
const C=PartyCore;
const list=()=>{const values=new Set();return {
 add:(...ns)=>ns.forEach(n=>values.add(n)),remove:(...ns)=>ns.forEach(n=>values.delete(n)),
 toggle:(n,b)=>b?values.add(n):values.delete(n),contains:n=>values.has(n)
}};
let current,t,keys,events,tones;
const timers=new Set();
const real={setTimeout,clearTimeout};
globalThis.setTimeout=(fn,ms)=>{const timer={fn,when:t+ms};timers.add(timer);return timer};
globalThis.clearTimeout=id=>timers.delete(id);
globalThis.document={createElement:()=>({classList:list(),style:{setProperty(k,v){this[k]=v}}})};
const controls=PartyControls.create({
 skills:{classList:list(),append:b=>keys.push(b)},read:()=>current,blocked:()=>false,stick:()=>[1,0],
 clock:()=>t,chime:freq=>tones.push(freq),send:event=>{
  events.push(event);
  C.drive(current.world,0,event.vector,event.skill,event.pressedAt-current.world.born,event.button)
 }
});
function open(game,partyMode){
 controls.clear();assert.equal(timers.size,0);
 current={people:[{char:0,name:'Sam'},{char:1,name:'Jo'}],input:{},game,phase:'action',me:0,now:10000,partyMode};
 C.world(current,game,t=10000);keys=[];events=[];tones=[];
 assert(controls.mount(current));return current.world
}
function advance(ms,slow=false){
 t+=ms;C.tick(current,t);
 if(!slow)for(const h of timers)if(h.when<=t){timers.delete(h);h.fn()}
 controls.frame(current.world,current)
}
const touch=(k,id=k)=>keys[k].onpointerdown({pointerId:id,button:0,preventDefault(){}});
const lift=(k,id=k)=>keys[k].onpointerup({pointerId:id});
const key={preventDefault(){},repeat:false};
for(const mode of ['couch','remote','hybrid']){
 // A remote or mirrored playfield goes through the button path. Only
 // the platforms take a train pick. A bounce uses the whole field.
 {
  const w=open(53,mode);
  advance(w.play.beat);
  const presses=[];
  globalThis.Spot={handles:id=>id===53,press:packet=>presses.push(packet)};
  try{assert(controls.field(80,150))}finally{delete globalThis.Spot}
  assert.equal(presses.length,1);
  assert.equal(presses[0].ready,true,'immediate delivery must not turn a good press into a miss');
  advance(30);
  assert.equal(w.b[0].amount,5);
  assert.equal(w.b[0].launchMs,w.play.beat);
  assert.equal(events.length,1);
  assert.equal(events[0].button,0);
  assert(!keys[0].classList.contains('held'));
 }
 {
  const w=open(59,mode);
  const project=(x,z)=>[195+38*x,320+31*z,38];
  advance(250);
  assert(!controls.field(80,250,project));
  for(const k of [0,2,1]){
   assert(controls.field(195+(k-1)*117,382,project));
   advance(90);
   assert.equal(w.b[0].signal,k);
   assert.equal(keys.filter(b=>b.classList.contains('lockedIn')).length,1);
   assert.equal(w.b[0].score,0)
  }
  assert.deepEqual(events.map(e=>e.button),[0,2,1]);
  current.me=-1;
  assert(!controls.field(195,382,project));
  current.me=0;
  advance(Math.ceil(w.play.end*1000));
  assert(!controls.field(195,382,project))
 }
 // Controller-only screens and on-device play use the same touch callbacks.
 {
  const w=open(53,mode);
  assert.equal(keys.length,1);
  advance(w.play.beat);
  assert.equal(keys[0].textContent,'Bounce!');
  touch(0);lift(0);advance(20);
  assert.equal(w.b[0].amount,5);
  assert(keys[0].classList.contains('landed'));
  assert(!keys[0].classList.contains('lit'));
  assert.equal(keys[0].textContent,'Perfect!');
  assert.deepEqual(events.map(e=>e.button),[0])
 }
 {
  const w=open(53,mode);
  advance(600);touch(0);lift(0);advance(25);
  assert.equal(keys[0].textContent,'On gold');
  const gauge=parseInt(keys[0].style['--meter']);
  assert(gauge>0&&gauge<100);
  advance(w.play.beat-625);
  assert.equal(keys[0].style['--meter'],'100%');
  assert(keys[0].classList.contains('perfect'));
  touch(0);lift(0);advance(20);
  assert.equal(keys[0].textContent,'Perfect!');
  assert.equal(keys[0].style['--meter'],'0%')
 }
 for(let k=0;k<3;k++){
  const w=open(59,mode);
  assert.deepEqual(keys.map(b=>b.textContent),['Left','Middle','Right']);
  advance(440);touch(k);lift(k);advance(220);
  assert.equal(w.b[0].signal,k);
  assert(keys[k].classList.contains('lockedIn'));
  const selectedAt=w.b[0].checkIn;
  touch(k);lift(k);advance(180);
  assert.equal(w.b[0].checkIn,selectedAt);
  assert.equal(w.b[0].express,0);
  assert.deepEqual(events.map(e=>e.button),[k,k]);
  const other=(k+1)%3;
  touch(other);lift(other);advance(60);
  assert(!keys[k].classList.contains('lockedIn'));
  assert(keys[other].classList.contains('lockedIn'));
  assert.equal(w.b[0].signal,other)
 }
 {
  const w=open(61,mode);
  assert.equal(keys.length,2);
  for(let i=0;i<6;i++){advance(150);touch(0);lift(0)}
  advance(180);
  assert.equal(keys[0].style['--meter'],'100%');
  assert.equal(keys[1].textContent,'Blast!');
  touch(1);lift(1);advance(200);
  assert.equal(w.b[0].shots,1);
  assert.equal(keys[0].style['--meter'],'0%');
  assert.equal(w.play.boilers[w.b[0].team].distance,6.25)
 }
 // Holding Pump fills once, then stops, even when Blast comes from
 // another finger. Cancelled holds never spill into the next practice.
 for(const end of ['full','blast','cancel','round','lost','blur']){
  const w=open(61,mode);
  assert(keys[1].classList.contains('empty'));
  touch(0);advance(260);
  assert.equal(w.b[0].steam,2);
  assert(!keys[1].classList.contains('empty'));
  if(end==='full'){
   for(let j=0;j<4;j++)advance(190);
   assert.equal(w.b[0].steam,6);
   assert.equal(keys[1].textContent,'Blast!');
   assert.equal(timers.size,0)
  }
  if(end==='full'||end==='blast'){
   touch(1);lift(1);advance(60);
   assert.equal(w.b[0].shots,1);assert.equal(w.b[0].steam,0)
  }else if(end==='cancel')keys[0].onpointercancel({pointerId:0});
  else if(end==='lost')keys[0].onlostpointercapture({pointerId:0});
  else if(end==='blur')controls.release();
  else if(end==='round')C.world(current,61,t);
  const n=events.length;
  advance(600);lift(0);assert.equal(timers.size,0);
  assert.equal(events.length,n)
 }
 // Simulate a delayed reply. The handset changes on the next frame,
 // then discards an acknowledged input without double-counting it.
 for(const game of [53,59,61]){
  const w=open(game,mode);advance(game===53?w.play.beat:240);
  const packet={seq:1,skill:'skill',vector:game===59?[0,-1]:[1,0],button:game===59?1:0,pressedAt:t};
  controls.sent(packet);
  const saved=JSON.stringify(w),draw={...w,b:w.b.map(p=>({...p}))};
  controls.preview(draw,0,t+10);controls.frame(draw,current);
  if(game===53){
   assert.equal(keys[0].textContent,'Perfect!');
   assert.equal(draw.b[0].launchMs,t-w.born);
   assert(!keys[0].classList.contains('lit'));
   assert.equal(draw.b[0].score,w.b[0].score)
  }
  if(game===59)assert.equal(keys[1].textContent,'Middle ✓');
  if(game===61)assert.equal(keys[0].textContent,'Pump 1/6');
  assert.equal(JSON.stringify(w),saved);
  const ack=structuredClone(w);ack.b[0].actionSeq={skill:1};
  const before=structuredClone(ack);
  controls.preview(ack,0,t+90);
  assert.deepEqual(ack,before)
 }
 for(const useKey of [false,true]){
  const w=open(46,mode);
  advance(850);
  if(useKey){controls.key(key,'l');controls.key({...key,repeat:true},'l')}else touch(2);
  advance(279);
  assert.equal(events.length,1);
  assert(keys[2].classList.contains('charging'));
  advance(1);assert(w.b[0].power);
  assert(keys[2].classList.contains('charged'));
  advance(100);
  if(useKey)controls.up('l');else lift(2);
  assert(!keys[2].classList.contains('charging'));
  assert.deepEqual(events.map(e=>e.vector),[[1,0],[1,1]]);
  assert.equal(events[1].pressedAt-events[0].pressedAt,280)
 }
 // Overlapping thumbs, alternating at 6.7 Hz, always punch on touchdown.
 // The older finger's timer cannot charge the next hand's punch.
 {
  const w=open(46,mode);advance(550);
  for(let j=0;j<12;j++){
   const k=j%2?0:2;
   touch(k,j);advance(150);
   if(j>0)lift(k?0:2,j-1)
  }
  lift(0,11);advance(250);
  assert.equal(events.length,12);assert.equal(w.b[0].score,20);
  assert(w.b[1].ko);assert.equal(timers.size,0)
 }
 for(const reason of ['release','cancel','lost','practice','bout','clear','tap','guard','expired','lateTimer']){
  const w=open(46,mode);advance(900);touch(reason==='guard'?1:0);
  if(reason==='cancel')keys[0].onpointercancel({pointerId:0});
  if(reason==='lost')keys[0].onlostpointercapture({pointerId:0});
  if(reason==='release')controls.release();
  if(reason==='practice')C.world(current,46,t);
  if(reason==='bout')w.play.round++;
  if(reason==='clear')controls.clear();
  if(reason==='tap'){advance(240);lift(0)}
  if(reason==='lateTimer'){advance(310,true);lift(0)}
  advance(reason==='expired'?650:350);
  assert.equal(events.length,reason==='lateTimer'?2:1,reason);
  controls.release()
 }
 const rope=open(47,mode),first=keys[0];
 rope.visualT=(rope.play.go+rope.play.end)/2;
 for(let i=0;i<4;i++)controls.frame(rope,current);
 assert(first.classList.contains('perfect'));assert.match(first.textContent,/★/);
 assert.equal(tones.length,1,'one chime per swing');assert.equal(first.style['--meter'],'50%');
 rope.visualT=rope.play.end+.02;controls.frame(rope,current);
 assert(!first.classList.contains('lit'));assert.equal(first.style['--meter'],'0%');
 const pool=open(48,mode);
 touch(0);touch(1);advance(400);
 assert.deepEqual(keys.map(b=>b.style['--meter']),['50%','50%']);
 advance(400);assert(keys.every(b=>b.classList.contains('onBeat')));
 lift(1);lift(0);advance(400);touch(0);lift(0);advance(350);
 assert.equal(pool.b[0].hand,-1);
 assert.deepEqual(keys.map(b=>b.classList.contains('onBeat')),[false,true]);
 const hill=open(49,mode);
 touch(1);lift(1);
 assert.equal(events[0].mode,'build');assert.equal(events[0].stage,hill.play.round);
 advance(6900);touch(0);lift(0);
 assert.equal(events[1].mode,'race');
 open(51,mode);touch(0);lift(0);touch(1);lift(1);
 assert.deepEqual(events.map(e=>[e.button,...e.vector]),[[0,1,0],[1,1,0]])
 for(const keyboard of [false,true]){
  const race=open(51,mode),kart=race.b[0];
  race.play.mirror=1;Object.assign(kart,{distance:68,speed:28,started:true});
  if(keyboard)controls.key(key,' ');else touch(0);
  advance(250);advance(700);
  assert.deepEqual(events.map(e=>e.button),[0,2]);
  assert.equal(keys[0].textContent,'Super!');
  if(keyboard)controls.up(' ');else lift(0);
  advance(50);assert.equal(kart.turbo,2);
  assert.deepEqual(events.map(e=>e.button),[0,2,3]);
  assert.equal(timers.size,0)
 }
 {
  const race=open(51,mode);
  touch(0);C.world(current,51,t+200);advance(300);lift(0);
  assert.deepEqual(events.map(e=>e.button),[0],'no held button can cross the practice boundary')
 }
}
Object.assign(globalThis,real);delete globalThis.document;
console.log('Party controls passed on touch and keyboard, including held punches, canceled and stale input, beat meters and synchronized course changes.');
