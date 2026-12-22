// Exercise the shared five-game playlist and the controls at their boundaries.
// Per-arena tests exercise each obstacle, bot policy and timing curve.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-five.js';
import './public/party-fanfare.js';
import './public/party-standings.js';
import './public/party-guide.js';
const C=globalThis.PartyCore,P=globalThis.PartyStandings,F=C.festival;
function room(n){
 const s={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(s,10000);return s
}
const lineup=[40,41,43,44,42];
for(let n=1;n<=12;n++){
 const s=room(n);
 assert.ok(C.startSeries(s,{mode:'freshFive'},10050));
 assert.deepEqual(s.series.playlist,lineup);
 for(const g of lineup){
  assert.equal(s.game,g);
  const views=[-1,...Array.from({length:n},(_,i)=>i)];
  const intros=views.map(i=>C.snapshot(s,i,i===0,s.since));
  assert(intros.every(v=>C.lesson(v).goal&&C.lesson(v).how&&C.lesson(v).points));
  C.update(s,s.until);
  assert.equal(s.phase,'action');
  if(g===41){
   const labels=views.map(i=>P.rank(C.snapshot(s,i,i===0,s.since),C.points(s.world)).map(v=>v.name));
   for(const rows of labels)assert.deepEqual(rows,labels[0],'same tied pair order on every screen');
   assert.equal(labels[0].length,Math.max(2,Math.ceil(n/2)));
   const w=s.world,key=F.buttonKey(w,0),side=F.games[41].prompt(w,0);
   assert(!F.button(w,0,{beat:key-1,vector:[side,0]}));
   assert(!w.b[0].joined)
  }
  if(g===43){
   // The first amber WAIT must not be overlaid by a second GO.
   const elements={},$=id=>elements[id]??={};
   const fan=PartyFanfare.create({$,muted:()=>true,audio:()=>null});
   const open=C.snapshot(s,0,true,s.since);
   fan.transition(open,intros[1],s.since);
   assert.equal($('goCue').hidden,true);
   const w=s.world;
   C.update(s,w.born+Math.ceil(w.play.go*20)*50+50);
   assert(w.play.cue);
   const packet={vector:[w.play.cue,0],beat:w.play.round};
   assert(!F.button(w,0,{...packet,beat:0}));
   assert(F.button(w,0,{...packet,waiting:true}));
   assert.equal(w.b[0].pick,0);
   assert(w.b[0].early)
  }
  C.update(s,s.until);
  assert.equal(s.phase,g===42?'done':'break');
  assert(s.people.slice(0,n).every(p=>p.total===0),'idle hands cannot win a party');
  if(s.phase==='break')C.update(s,s.until)
 }
 assert.equal(s.series.used.length,5)
}
{
 const s=room(7);
 C.intro(s,41,10000);
 const [a,b]=s.world.play.pairs[0].seats;
 s.people[b].left=true;
 assert.equal(C.lesson(C.snapshot(s,a,false,10100)).label,'With Auto Pal')
}
{
 // A host playing alone in an online room should get the same placement
 // system as local play, capped against three computer rivals.
 const s=room(1);
 C.startSeries(s,{mode:'freshFive'},10000);
 C.update(s,s.until);
 while(s.phase==='action'){
  const w=s.world,p=w.b[0],hole=w.play.holes.reduce((a,b)=>F.len(a,p)<F.len(b,p)?a:b);
  C.drive(w,0,[hole.x-p.x,hole.z-p.z]);
  C.update(s,Math.min(s.until,w.at+150))
 }
 assert.ok(s.start[0].score>0);
 const ahead=s.start.filter(p=>p.score>s.start[0].score).length;
 assert.equal(s.people[0].earned,10-3*ahead)
}
{
 // Real button handlers. A pointerdown and its generated click send one tap.
 const s=room(4);C.intro(s,41,15000);C.update(s,s.until);
 const buttons=[{},{}],label={},paper={setPointerCapture(){}},moves=[],traces=[];
 paper.getContext=()=>null;paper.getBoundingClientRect=()=>({top:100,height:200});
 const skills={classList:{toggle(){},add(){}},querySelectorAll:()=>buttons,
  querySelector:k=>k==='#inkPad'?paper:label};
 for(const b of buttons)b.classList={toggle(){}};
 s.me=0;
 const control=PartyFive.create({skills,state:()=>s,blocked:()=>false,chime(){},
  tap:q=>moves.push(q),trace:(y,down)=>traces.push([y,down])});
 const e={button:0,pointerId:8,preventDefault(){}};
 control.mount(s);
 const left=buttons[0];
 assert(!left.disabled&&label.textContent.includes(s.people[1].name));
 left.onpointerdown(e);left.onclick({detail:0});
 assert.deepEqual(moves.map(a=>a.vector),[[-1,0]]);
 assert(F.button(s.world,0,moves[0]));
 assert(s.world.b[0].joined);
 C.intro(s,44,60000);C.update(s,s.until);
 control.mount(s);
 paper.onpointerdown({...e,clientY:125});paper.onpointermove({...e,clientY:300});
 paper.onpointermove({...e,pointerId:7,clientY:250});paper.onpointerup(e);
 assert.deepEqual(traces,[[-.75,true],[1,false]]);
 control.reset()
}
console.log('Fresh Five passed all room sizes, idle scoring, partner exits, tie displays, button input, stale cues and touch tracing.');
