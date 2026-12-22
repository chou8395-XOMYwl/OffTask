// Drive the TV renderer with actual room snapshots and collect the state of
// its per-seat nameplate rims. No WebGL context or browser timers required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-standings.js';
const C=globalThis.PartyCore,noop=()=>{};
const script=readFileSync('public/party-tap-view.js','utf8');
function tv(web,trace={}){
 const nodes=new Map(),lights=[];
 class Element{
  constructor(){
   const names=new Set();
   this.resetClasses=()=>names.clear();
   this.classList={toggle:(name,enabled)=>{
    if(name==='tapPulse')lights.push(!!enabled);
    if(enabled)names.add(name);else names.delete(name)
   },add:key=>names.add(key),remove:key=>names.delete(key),contains:key=>names.has(key)};
   this.style={setProperty:noop};
   this.clientWidth=1200;this.clientHeight=500;
   this.append=this.before=this.addEventListener=this.insertAdjacentHTML=this.setAttribute=noop;
   this.closest=this.querySelector=()=>new Element();
   this.querySelectorAll=()=>[new Element(),new Element()];
  }
  set className(v){this.resetClasses();v.split(' ').forEach(k=>this.classList.add(k))}
  get children(){return this.rows??=Array.from({length:12},()=>new Element())}
  get firstChild(){return this.children[0]}
  get lastChild(){return this.children.at(-1)}
 }
 const document={createElement:()=>new Element(),getElementById(id){
  if(!nodes.has(id))nodes.set(id,new Element());
  return nodes.get(id)
 }};
 if(trace.controller)document.body={classList:{contains:name=>name==='tvController'}};
 const env={document,window:{},PartyCore:C,PartyStandings};
 runInNewContext(script,env);
 trace.node=document.getElementById;
 trace.notes=[];
 const view=env.window.PartyTapView({scene:web?{race:v=>trace.stage=v,cones:v=>trace.track=v}:{},chime:notes=>trace.notes.push(notes[0]),esc:s=>s});
 return (s,ms)=>{
  lights.length=0;
  view.frame(s,ms,s.start[s.me]);
  return lights.flatMap((lit,i)=>lit?[i]:[])
 }
}
for(const web of [true,false])for(const [n,g] of [[12,11],[12,15],[12,27],[12,28],[12,29],[12,45],[1,14]]){
 const room={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,5000);
 if(g===14){room.game=g;room.world=null;C.taps.start(room,5000)} // Legacy in-progress race
 else{assert.ok(C.intro(room,g,5000));C.update(room,room.until)}
 const time=room.extra.open+300,render=tv(web),i=n-1;
 const s=structuredClone(C.snapshot(room,-1,false,time));
 const before=structuredClone(s);
 assert.deepEqual(render(s,time),[]);
 s.pulses={[i]:time};
 assert.deepEqual(render(s,time+8),[i]);
 assert.deepEqual(render(s,time+160),[]);
 assert.deepEqual({...s,pulses:null},{...before,pulses:null},'a preview must leave game state untouched');
 // The server can clamp the actual tap time while acknowledging a slow request.
 s.start[i].at=time+100;
 assert.deepEqual(render(s,time+250),[]);
 delete s.pulses;
 // A matched acknowledgement cannot flash the same press twice.
 s.start[i].at=time;
 assert.deepEqual(render(s,time+350),[]);
 // A press first seen through a delayed poll gets a full pulse on receipt.
 s.start[i].at=time+400;
 assert.deepEqual(render(s,time+940),[i]);
 assert.deepEqual(render(s,time+1010),[i]);
 assert.deepEqual(render(s,time+1100),[]);
 s.pulses=Array(n).fill(time+1110);
 assert.deepEqual(render(s,time+1120),Array.from({length:n},(_,k)=>k));
 s.pulses[i]=time+500;
 assert.deepEqual(render(s,time+1300),[]);
 s.pulses[i]=time+1400;
 assert.deepEqual(render(s,time+2600),[],'ignore stale reconnect data');
 if(n>1){
  s.people[i].left=true;s.pulses[i]=time+2700;
  assert.deepEqual(render(s,time+2700),[])
 }
}
console.log('Checked per-seat TV tap pulses, delayed polls, duplicate acknowledgements and departures in both renderers.');

// A distant rival on a 12-seat TV should still be visible to a one-lane
// controller and a three-lane remote phone, including after a reconnect.
for(const web of [true,false]){
 const room={people:Array.from({length:12},(_,char)=>({name:'R'+char,char})),input:{}};
 C.lobby(room,5000);assert.ok(C.intro(room,45,5000));C.update(room,room.until);
 const q=room.extra,send=C.taps.cone(q,q.open,6),block=C.taps.cone(q,q.open,8);
 const jump=(seat,h)=>assert.ok(C.taps.submit(room,seat,room.turn,[[1,0,h.at-h.ideal]],h.at-h.ideal+180));
 jump(0,send);
 const screens=[[-1,false,12],[0,false,3],[2,true,1],[2,false,3]].map(([seat,controller,count])=>{
  const trace={controller},render=tv(web,trace);
  return ms=>{
   const snap=structuredClone(C.snapshot(room,seat,seat===0,ms)),before=structuredClone(snap);
   render(snap,ms);
   assert.deepEqual(snap,before);
   if(web)assert.equal(trace.track.lanes.length,count);
   if(ms===block.at-700&&seat<0)assert.equal(trace.node('raceScore').textContent,'P1 → P3');
   if(ms===block.at-block.window&&seat===2)assert.equal(trace.node('raceLine').textContent,'From P1');
   return trace.node('raceCall').textContent
  }
 });
 const [display,source,controller,remote]=screens;
 assert.equal(source(send.at+100),'Sent to R2! +1 launch');
 assert.equal(display(send.at+300),'R0 → R2! +1');
 C.update(room,block.at-700);
 for(const render of [controller,remote])assert.equal(render(block.at-700),'Roller from R0!');
 assert.equal(display(block.at-700),'Dodge the roller!');
 for(const render of [controller,remote])assert.equal(render(block.at-block.window),'Center to counter!');
 jump(2,block);
 assert.equal(controller(block.at+35),'Perfect counter!');
 C.update(room,block.at+421);
 assert.equal(display(block.at+441),'R2 wins +1!');
 for(const render of [controller,remote])assert.equal(render(block.at+441),'Roller bonus +1!')
}
console.log('Checked Cone Hop launch, incoming roller, block and bonus cues on TV, controller and remote.');

// A late shatter on the TV should still show the fracture, then catch
// up by the exact same retry time. Never show which lane they chose.
for(const web of [true,false]){
 const room={people:[{name:'Bee',char:0},{name:'Lynx',char:1}],input:{}};
 C.lobby(room,6000);assert.ok(C.intro(room,29,6000));C.update(room,room.until);
 const q=room.extra,at=q.open+240,bad=(q.path[0]+1)%3;
 assert.ok(C.taps.submit(room,0,room.turn,[[1,bad,at]],at));
 const trace={},render=tv(web,trace),shared=C.snapshot(room,-1,false,at);
 render(shared,at+245);
 assert.equal(trace.node('raceCall').textContent,'Bee fell through!');
 if(web){
  assert.ok(trace.stage.roster[0].age<174);
  assert.equal(trace.stage.roster[0].miss,undefined);
  assert.equal(trace.stage.path,undefined)
 }
 render(shared,at+414);
 if(web)assert.ok(trace.stage.roster[0].age>=174&&trace.stage.roster[0].age<479);
 render(shared,at+C.taps.retryMs);
 if(web)assert.equal(trace.stage.roster[0].age,C.taps.retryMs);
 assert.equal(trace.notes.filter(v=>v===1661).length,1);
 render(shared,q.end-2950);render(shared,q.end-2620);render(shared,q.end-1930);
 assert.equal(trace.notes.filter(v=>v===98).length,2,'one tick per second');
 const phone={},mine=tv(web,phone),personal=C.snapshot(room,0,false,at);
 // A five-step bridge plus its runner.
 phone.node('raceBoard').rows=Array.from({length:16},()=>phone.node('raceBoard').querySelector('div'));
 phone.node('raceFoot').rows=Array.from({length:3},()=>phone.node('raceFoot').querySelector('button'));
 mine(personal,at+11);
 const pane=phone.node('raceBoard').children[bad],buttons=phone.node('raceFoot').children;
 assert.ok(pane.classList.contains('fracture'));
 assert.ok(buttons.every(b=>b.disabled));
 assert.equal(phone.node('raceCall').textContent,'Crack! Retry this row');
 mine(personal,at+194);assert.ok(pane.classList.contains('broken'));
 mine(personal,at+C.taps.retryMs);
 assert.equal(buttons[bad].disabled,true);
 assert.equal(buttons[q.path[0]].disabled,false);
 assert.ok(buttons[q.path[0]].classList.contains('trail'))
}
// A successful first try must show the extra point immediately. A hint
// pays the basic step only, with the same score on the TV and both phones.
for(const web of [true,false]){
 const s={people:[{name:'Boo',char:0},{name:'Pip',char:1}],input:{}};
 C.lobby(s,6000);assert.ok(C.intro(s,29,6000));C.update(s,s.until);
 const q=s.extra,at=q.open+240;
 assert.ok(C.taps.submit(s,0,s.turn,[[1,q.path[0],at]],at+160));
 const screen={},display=tv(web,screen);
 display(C.snapshot(s,-1,false,at+160),at+160);
 assert.equal(screen.node('raceScore').textContent,'Bridge 1 / 3');
 assert.equal(screen.node('raceLine').textContent,'First try before a hint scores +2!');
 for(const controller of [false,true]){
  const trace={controller},render=tv(web,trace);
  trace.node('raceBoard').rows=Array.from({length:16},()=>trace.node('raceBoard').querySelector('div'));
  trace.node('raceFoot').rows=Array.from({length:3},()=>trace.node('raceFoot').querySelector('button'));
  render(C.snapshot(s,0,true,at+160),at+160);
  assert.equal(trace.node('raceCall').textContent,'★ First try! +2');
  assert.match(trace.node('raceLine').textContent,/Recall \+1/)
 }
 const later=q.open+1500;
 assert.ok(C.taps.submit(s,1,s.turn,[[1,q.path[0],later]],later));
 assert.deepEqual(s.start.map(v=>v.score),[2,1])
}
console.log('Checked Glass Dash recall points, personal hints and late TV shatters.');
// The final moving mole follows the same dotted path in the 3D and
// fallback displays, paired controller and Remote game.
for(const web of [true,false]){
 const s={people:[{name:'Boo',char:0},{name:'Pip',char:1}],input:{}};
 C.lobby(s,6000);assert.ok(C.intro(s,27,6000));C.update(s,s.until);
 const q=s.extra;
 for(const [seat,controller] of [[-1,false],[0,true],[0,false]]){
  const trace={controller},render=tv(web,trace);
  trace.node('raceBoard').rows=Array.from({length:9},()=>trace.node('raceBoard').querySelector('button'));
  for(const dt of [-1,0,499,500,999,1000]){
   const at=q.chase+dt,offset=1+Math.floor(dt/500);
   render(C.snapshot(s,seat,false,at),at);
   assert.match(trace.node('raceCall').textContent,dt<0?/Chase in/:/\+3/);
   if(seat>=0){
    const cells=trace.node('raceBoard').children;
    assert.equal(cells.findIndex(e=>e.classList.contains('lit')),q.deck[offset]);
    assert.equal(cells.findIndex(e=>e.classList.contains('tunnelExit')),q.deck[offset+1])
   }
   if(web){
    const v=seat<0?trace.stage.booths[0]:trace.stage;
    assert.equal(v.active,q.deck[offset]);
    assert.equal(v.ahead,q.deck[offset+1])
   }
  }
 }
}
console.log('Checked the moving gold mole on TV, paired phones and Remote.');

// Falling notes, their active pad, sound and audience react to the
// same strike, even when a phone joins the verse halfway through.
for(const web of [true,false])for(const count of [1,2,5,12]){
 const room={people:Array.from({length:count},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,5000);assert(C.intro(room,28,5000));C.update(room,room.until);
 for(let verse=1;verse<=5;verse++){
  const q=room.extra,trace={},render=tv(web,trace),watch={},spectate=tv(web,watch);
  const k=q.path.length-1,t=q.first+k*q.beat,key=q.path[k];
  const phone=at=>render(C.snapshot(room,0,false,at),at);
  phone(t-q.beat);
  assert.ok(!trace.node('fallBeat'+k).hidden);
  phone(t);
  assert.ok(trace.node('fallBeat'+k).classList.contains('land'));
  assert.ok(trace.node('raceBoard').children[key].classList.contains('lit'));
  assert.match(trace.node('raceCall').textContent,/Double points/);
  if(web)assert.equal(trace.stage.lit,key);
  assert.ok(C.taps.submit(room,0,room.turn,[[1,key,t]],t));
  phone(t+20);phone(t+25);
  assert.equal(trace.notes.length,1,'one sound per strike');
  assert.ok(trace.node('fallBeat'+k).hidden);
  assert.ok(trace.node('raceBoard').classList.contains('starHit'));
  assert.match(trace.node('raceCall').textContent,/Perfect! \+4/);
  const side=q.bands?.[0]??0;
  assert.ok(trace.node('fans'+side).classList.contains('jump'));
  spectate(C.snapshot(room,-1,false,t+80),t+80);
  assert.ok(watch.node('fans'+side).classList.contains('jump'));
  if(count>1)assert.ok(watch.node('note'+k).classList.contains('held'+side));
  if(count>1){
   // Reuse the same renderer for a TV-to-player handoff within one verse.
   spectate(C.snapshot(room,0,false,t+90),t+90);
   assert(!watch.node('tapRace').classList.contains('tapTV'));
   assert.match(watch.node('raceFoot').innerHTML,/beatSteps/);
   spectate(C.snapshot(room,-1,false,t+105),t+105);
   assert(watch.node('tapRace').classList.contains('tapTV'))
  }
  phone(t+350);assert.ok(!trace.node('fans'+side).classList.contains('jump'));
  C.update(room,room.until)
 }
 assert.equal(room.phase,'done');
 assert.equal(room.start[0].score,20)
}
console.log('Checked all five rhythm verses on phones and TV, timing, double notes, sounds and crowd reactions.');

// Cover the live phone tray, TV heist callout and the entire explosion
// lock in both rendering modes. The phone uses the full icon as its button.
for(const web of [true,false])for(const n of [1,2,5,12]){
 const room={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,5000);assert(C.intro(room,11,5000));C.update(room,room.until);
 const q=room.extra,trace={},render=tv(web,trace),watch={},spectate=tv(web,watch);
 const board=trace.node('raceBoard');
 board.rows=board.children.slice(0,4);
 const show=t=>render(C.snapshot(room,0,false,t),t);
 const grab=(i,k,t)=>assert(C.taps.submit(room,i,room.turn,[[room.start[i].seq+1,k,t]],t));
 show(q.open);
 assert.match(board.children[q.deck[0]].innerHTML,/\+2/);
 const rival=room.sides?.findIndex(k=>k!==room.sides[0]);
 if(n>1)grab(rival,q.deck[0],q.open+100);
 grab(0,q.deck[0],q.open+100);grab(0,q.deck[1],q.open+350);
 const raid=q.cargo[2].indexOf('r');
 show(q.open+590);assert.match(board.children[raid].innerHTML,n>1?/Steal/:/\+3/);
 if(n>1){
  const preview=structuredClone(C.snapshot(room,0,false,q.open+640));
  assert(C.taps.tap(preview.quick,preview.start[0],raid,q.open+640));
  render(preview,q.open+640);
  assert.match(board.children[raid].innerHTML,/<em>\+1<\/em>/,'predicted bag');
 }
 grab(0,raid,q.open+640);show(q.open+650);
 if(n>1)assert.match(board.children[raid].innerHTML,/<em>\+2<\/em>/,'acknowledged steal updates existing bag');
 if(n>1){
  spectate(C.snapshot(room,-1,false,q.open+700),q.open+700);
  assert.match(watch.node('raceCall').textContent,/Guest 0 stole from Guest/);
  assert.match(trace.node('raceCall').textContent,/Stole from Guest/);
  assert.match(trace.node('raceLine').textContent,/Bag \+1 · Stolen parcel \+1/);
  if(web){assert(watch.stage.cargo);assert.equal(watch.stage.roster[0].loot,'raid')}
 }
 const bomb=q.cargo[3].indexOf('b');
 show(q.open+940);assert.match(board.children[bomb].innerHTML,/Bomb/);
 grab(0,bomb,q.open+960);show(q.open+1000);
 assert.match(board.children[bomb].innerHTML,/BOOM/);
 assert(board.children.every(b=>b.disabled));
 show(q.open+1740);assert(board.children.every(b=>!b.disabled));
 assert.match(board.children[q.deck[4]].innerHTML,/\+2/)
}
console.log('Checked live parcel controls, steal reports and explosions at 1, 2, 5 and 12 seats.');

// The shared clock is audible on the TV, and the active symbol matches
// the phones only within the tap window. Avoid stale clicks on reconnect.
for(const web of [true,false]){
 const room={people:Array.from({length:6},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,5000);C.intro(room,28,5000);C.update(room,room.until);
 const q=room.extra,trace={},render=tv(web,trace),frame=t=>render(C.snapshot(room,-1,false,t),t);
 for(const dt of [-2,-1,0]){
  const t=q.first+dt*q.beat;
  frame(t);frame(t+8);
  assert.equal(trace.notes.length,dt+3)
 }
 assert.equal(trace.node('note0').textContent,['●','♥','◆','▲'][q.path[0]]);
 const strike=(i,at)=>assert(C.taps.submit(room,i,room.turn,[[1,q.path[0],at]],at));
 for(let side=0;side<2;side++){
  q.bands.forEach((k,i)=>{if(k===side)strike(i,q.first+20+side*30)});
  frame(q.first+40+side*30);
  assert.equal(trace.node('raceCall').textContent,side?'Both bands in sync!':'Berry in sync!')
 }
 frame(q.first+q.window+1);
 assert(!trace.node('note0').classList.contains('nowBeat'));
 const early=q.first+q.beat-200;
 q.bands.forEach((side,i)=>{if(side===0)assert(C.taps.submit(room,i,room.turn,[[2,q.path[1],early]],early))});
 frame(early+5);
 assert.equal(trace.node('raceCall').textContent,'Berry in sync!','the previous note cannot complete this one');
 frame(q.first+q.beat*3+130);
 assert.equal(trace.notes.length,3);
 frame(C.beats.time(q,q.path.length-1));
 assert.equal(trace.notes.length,4);
 assert.equal(trace.node('raceCall').textContent,'Double points!')
}
for(const web of [true,false]){
 const room={people:Array.from({length:4},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,5000);C.intro(room,15,5000);C.update(room,room.until);
 const q=room.extra,trace={},render=tv(web,trace),frame=t=>render(C.snapshot(room,-1,false,t),t);
 const tap=(i,t)=>assert(C.taps.submit(room,i,room.turn,[[room.start[i].seq+1,0,t]],t));
 for(let j=1;j<=32;j++)for(let i=0;i<4;i++)tap(i,q.open+200*j);
 frame(q.hammer-1550);assert.equal(trace.node('raceCall').textContent,'Get ready to pause!');
 frame(q.hammer-1250);assert.equal(trace.node('raceCall').textContent,'Pause · Tap on gold!');
 frame(q.hammer);assert.equal(trace.node('raceCall').textContent,'Strike now!');
 const crew=side=>q.crews.flatMap((k,i)=>k===side?[i]:[]);
 crew(0).forEach(i=>tap(i,q.hammer+55));tap(crew(1)[0],q.hammer+103);
 frame(q.hammer+C.taps.hammerMs+10);
 assert.match(trace.node('raceLine').textContent,/Berry \+18 · Blue \+6/);
 frame(q.hammer+C.taps.hammerMs+1300);
 assert.doesNotMatch(trace.node('raceLine').textContent,/Hammer bonus/)
}
console.log('TV drum timing, crew unison, gold bonuses and predicted steal corrections passed.');
