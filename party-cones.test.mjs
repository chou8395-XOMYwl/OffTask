import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-standings.js';
const C=globalThis.PartyCore,{cone,tap,submit}=C.taps;
const {rank}=globalThis.PartyStandings;

function race(n,series=false){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Seat '+char})),input:{}};
 C.lobby(s,10000);
 if(series)s.series={round:1,rounds:1,used:[]};
 assert.ok(C.intro(s,45,10001));
 C.update(s,s.until);
 assert.equal(s.phase,'quick');
 assert.equal(s.extra.arcade,45);
 assert.equal(s.people.length,n===1?4:n);
 assert.equal(s.people.filter(p=>p.bot).length,n===1?3:0);
 return s
}
function play(s,i,at,delay=0){
 const batch=[[s.start[i].seq+1,0,at]];
 assert.ok(submit(s,i,s.turn,batch,at+delay));
 assert.ok(!submit(s,i,s.turn,batch,at+delay),'duplicate packet')
}
// Every screen sees the same race. A late connection must see the score and
// the previous jumps, even if it missed all their animations.
for(let n=1;n<=12;n++){
 const s=race(n,true),q=s.extra;
 assert.equal(q.hurdles.length,18);
 const phone=C.snapshot(s,0,true,q.open);
 let local=structuredClone(phone.start[0]);
 for(const [i,at] of q.hurdles.entries()){
  const h=cone(phone.quick,at);
  assert.equal(h.i,i);
  assert.equal(h.double,i>=15);
  assert.ok(tap(phone.quick,local,0,at-h.ideal));
  play(s,0,at-h.ideal,400);
  assert.equal(local.score,s.start[0].score);
  if(n>1)play(s,1,at);
  if(n>2)play(s,2,at-h.window-1);
  C.update(s,at+401);
  // Local jumps are predicted immediately. Rival bonuses are reconciled
  // from the room on the next snapshot, just like the phone.
  local=structuredClone(C.snapshot(s,0,true,at+401).start[0])
 }
 assert.equal(s.start[0].score,46+s.start[0].boost);
 if(n>1){
  const throws=[2,6,10,14],targets=(i,j)=>throws.filter(k=>C.taps.coneRival(q,i,k)===j).length;
  assert.equal(s.start[0].boost,4-targets(0,1)+targets(1,0),'spills and precision returns earn the second bonus');
  assert.equal(s.start[1].boost,4-targets(1,0));
  assert.equal(s.start[1].sent,s.start[0].sent,'even a last-frame pink clear launches a roller')
 }
 assert.equal(s.start[0].cones,(1<<18)-1);
 assert.equal(s.start[0].clean,18);
 if(n>1)assert.equal(s.start[1].score,25+s.start[1].boost);
 if(n>2)assert.equal(s.start[2].score,0);
 const tv=C.snapshot(s,-1,false,q.end);
 for(let i=0;i<n;i++){
  const watch=C.snapshot(s,i,i===0,q.end);
  assert.deepEqual(watch.quick.hurdles,tv.quick.hurdles);
  assert.deepEqual(watch.start,tv.start);
  assert.equal(rank(watch)[0].i,0);
  assert.ok(rank(watch).every(r=>!r.members),'runners have individual podium places')
 }
 C.update(s,s.until);
 assert.equal(s.phase,'done');
 assert.equal(s.people[0].earned,10);
 assert.ok(s.people.slice(3).every(p=>!p.earned));
 assert.equal(rank(s).length,s.people.length);
 assert.equal(rank(s,undefined,true).length,n)
}
// Both 350 ms and 450 ms cue followers can clear the finish. The
// bright target still demands a different takeoff on each final beat.
{
 const s=race(12),q=s.extra;
 const old={...q,notches:false};
 assert.equal(cone(old,old.hurdles[17]).window,355);
 const ideal=new Set();
 for(const [i,at] of q.hurdles.entries()){
  const h=cone(q,at);
  assert(h.window>=500);
  assert(h.ideal>h.margin&&h.ideal+h.margin<h.window);
  if(i>=15)ideal.add(h.window-h.ideal);
  for(let j=0;j<12;j++)play(s,j,at-h.window+(j<6?350:450),220)
 }
 C.update(s,s.until);
 assert(s.start.every(p=>p.pos===18&&p.clean<18));
 assert.equal(ideal.size,3);
 assert(Math.abs(s.start[0].score-s.start[11].score)<8)
}
// Center-stripe routes are part of the room. Old races preserve
// their original centers and the broad cue remains valid everywhere.
{
 const s=race(4),q=s.extra,view=C.snapshot(s,2,false,q.open).quick;
 assert.deepEqual(q.stripes,view.stripes);
 const old={...q,stripes:undefined};
 for(const route of [[0,0,0,0],[30,50,-40,-15],[-45,45,-55,55],[30,55,-40,-55]]){
  let normal=0,late=0;
  for(const at of q.hurdles){
   const h=cone({...q,stripes:route},at),other=cone(old,at);
   assert.equal(h.window,other.window);
   assert(h.ideal>h.margin&&h.ideal+h.margin<h.window);
   if(Math.abs(h.window-350-h.ideal)<=h.margin)normal+=h.double?2:1;
   if(Math.abs(h.window-450-h.ideal)<=h.margin)late+=h.double?2:1;
  }
  assert(Math.abs(late-normal)<8)
 }
}
// Every wave gives each runner one distinct rival and at most one incoming
// roller. No extra taps, even if all 12 seats make all 18 center jumps.
for(let n=2;n<=12;n++){
 const s=race(n),q=s.extra,shots=[];
 for(const [i,at] of q.hurdles.entries()){
  const h=cone(q,at);
  if(h.launch){
   shots.push(i);
   const targets=q.racers.map(seat=>C.taps.coneRival(q,seat,i));
   assert.equal(new Set(targets).size,n);
   assert.ok(targets.every((dest,j)=>dest!==j));
   assert.ok(q.hurdles[i+2]-(at-h.ideal+400)>1800,'even a delayed launch leaves warning time')
  }
  for(const j of q.racers)play(s,j,at-h.ideal,400)
 }
 assert.deepEqual(shots,[2,6,10,14]);
 assert.equal(new Set(shots.map(i=>C.taps.coneRival(q,0,i))).size,Math.min(4,n-1));
 C.update(s,q.end);
 assert.equal(q.waves,4);
 for(const p of s.start){
  assert.equal(p.sent,shots.reduce((m,i)=>m|(1<<i),0));
  assert.equal(p.boost,4);assert.equal(p.score,50);assert.equal(p.clean,18)
 }
 C.update(s,q.end+1);
 assert.ok(s.start.every(p=>p.score===50),'late polls do not pay twice')
}
// Every launch pays immediately on client and room. The narrower stripe
// is inclusive, while a normal perfect just outside it still blocks.
for(const shot of [2,6,10,14])for(const side of [-1,1])for(const distance of [0,1]){
 const s=race(2),q=s.extra,h=cone(q,q.open,shot),hit=cone(q,q.open,shot+2);
 const local=structuredClone(s.start[0]);
 assert.ok(tap(q,local,0,h.at-h.window));
 play(s,0,h.at-h.window,160);
 assert.equal(s.start[0].score,2);
 assert.equal(s.start[0].sent,1<<shot);
 assert.equal(local.score,s.start[0].score);
 assert.equal(local.sent,s.start[0].sent);
 assert.ok(hit.counter<hit.margin);
 play(s,1,hit.at-hit.ideal+side*(hit.counter+distance),160);
 assert.ok(s.start[1].perfect);
 C.update(s,hit.at+401);
 assert.equal(s.start[0].score,2);
 assert.equal(s.start[1].boost,1-distance)
}
// A last-frame block gets the full transport allowance. A departure
// cancels a live challenge and cannot retarget the next runner.
for(const outcome of ['miss','late','block','counter','leave','sender left']){
 const s=race(3),q=s.extra,send=cone(q,q.open,2),arrival=cone(q,q.open,4);
 play(s,0,send.at-send.ideal,400);
 assert.equal(s.start[0].sent,1<<2);
 assert.equal(s.start[0].score,3);
 if(outcome==='leave')s.people[1].left=true;
 if(outcome==='sender left')s.people[0].left=true;
 if(outcome==='counter')play(s,1,arrival.at-arrival.ideal,400);
 C.update(s,arrival.at+400);
 assert.equal(q.waves,0);
 if(outcome==='block')play(s,1,arrival.at,400);
 C.update(s,arrival.at+401);
 if(outcome==='late')play(s,1,arrival.at,401);
 assert.equal(q.waves,1);
 assert.deepEqual(s.start.map(p=>p.boost),[Number(outcome==='miss'||outcome==='late'),Number(outcome==='counter'),0]);
 assert.equal(s.start[1].score,outcome==='counter'?3:outcome==='block'?1:0);
 const tv=C.snapshot(s,-1,false,arrival.at+501),phone=C.snapshot(s,1,false,arrival.at+501);
 assert.deepEqual(tv.start,phone.start);assert.equal(tv.quick.waves,phone.quick.waves)
}
{
 const s=race(2),q=s.extra,h=cone(q,q.open),p=s.start[0];
 assert.ok(!tap(q,p,0,q.open-1));
 assert.ok(!tap(q,p,1,h.at));
 assert.ok(!submit(s,0,s.turn-1,[[1,0,h.at]],h.at));
 assert.ok(!submit(s,0,s.turn,[[1,1,h.at]],h.at));
 assert.equal(p.jump,-1);
 play(s,0,q.open);
 assert.equal(p.gain,0);
 play(s,0,h.at-h.ideal);
 assert.ok(p.perfect,'very early jumps can recover before the stripe');
 play(s,0,h.at);
 assert.equal(p.score,2,'one score per cone');
 play(s,1,h.at-1,450);
 assert.equal(s.start[1].jump,-1,'late packet cannot clear or consume the next hurdle');
 assert.equal(s.start[1].score,0);
 const next=cone(q,h.at+1);
 play(s,0,next.at-next.window-1);
 play(s,0,next.at-next.ideal);
 assert.equal(p.score,2,'jumping just before the stripe is a stumble, even when mashing');
 play(s,1,next.at-next.window);
 assert.equal(s.start[1].score,1);
 assert.equal(cone(q,q.hurdles.at(-1)+1),null)
}
{
 const s=race(3),q=s.extra;
 for(const [k,at] of q.hurdles.entries()){
  const h=cone(q,at);
  play(s,0,at);
  if(k>=4)for(const i of [1,2])play(s,i,at-(h.double?h.ideal:0));
  if(k===14)assert.deepEqual(s.start.map(p=>p.score),[19,14,14])
 }
 C.update(s,s.until);
 assert.deepEqual(s.start.map(p=>p.score),[25,27,27]);
 assert.deepEqual(rank(s).map(p=>p.rank),[1,1,3],'last three can reverse the lead and ties stand')
}

// Replay the same solo race with irregular polls or one final tick. Seed
// the course generator so the blind-tap trials remain reproducible.
const random=Math.random;
let seed=6329;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
try{
 // Replay four-person races with the same controls as the room, 160 ms
 // delivery, normal timing noise and no additional defensive input.
 for(const beginner of [false,true]){
  seed=beginner?211:287;
  const races=beginner?200:250;
  const stats={races,clears:0,launches:0,blocks:0,returns:0,spills:0,noThrows:0,empty:0};
  for(let run=0;run<races;run++){
   const s=race(4),q=s.extra;
   for(const [k,at] of q.hurdles.entries()){
    const h=cone(q,at);
    const taps=q.racers.map(i=>{
     const noise=Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());
     return [i,Math.round(at+(beginner?350-h.window+120*noise:-h.ideal+100*noise))]
    }).sort((a,b)=>a[1]-b[1]);
    for(const [i,t] of taps)play(s,i,t,160)
   }
   C.update(s,q.end);
   if(!s.start.some(p=>p.sent))stats.empty++;
   for(const [i,p] of s.start.entries()){
    stats.clears+=p.pos;
    if(!p.sent)stats.noThrows++;
    let base=0,launches=0;
    for(const [k,at] of q.hurdles.entries()){
     const h=cone(q,at),bit=1<<k;
     if(p.cones&bit)base+=(p.centers&bit?2:1)*(h.double?2:1);
     if(!(p.sent&bit))continue;
     launches++;stats.launches++;
     const rival=s.start[C.taps.coneRival(q,i,k)],hit=1<<(k+2);
     if(rival.returns&hit)stats.returns++;
     else if(rival.cones&hit)stats.blocks++;
     else stats.spills++
    }
    assert.equal(p.score,base+launches+p.boost,'one guaranteed point per launch')
   }
  }
  assert.equal(stats.returns+stats.blocks+stats.spills,stats.launches);
  assert.ok(stats.returns<stats.launches*.32,'returning a roller takes precision');
  assert.ok(stats.noThrows<races*4*.05);
  assert.equal(stats.empty,0);
  if(process.env.TAP_STATS)console.log(beginner?'Beginner':'Practiced',stats)
 }
 seed=6329;
 const courses=new Set(),spamTotals=new Map();
 for(let j=0;j<60;j++){
  const s=race(1),q=s.extra,copy=structuredClone(s);
  courses.add(q.hurdles.join());
  assert.ok(!submit(s,1,s.turn,[[1,0,q.hurdles[0]]],q.hurdles[0]));
  for(let t=q.open;t<s.until;t+=217)C.update(s,t);
  C.update(s,s.until);
  C.update(copy,copy.until);
  assert.deepEqual(s.start,copy.start);
  assert.equal(s.start[0].score,0);
  assert.ok(rank(s)[0].bot);
  for(const p of s.start.slice(1)){
   assert.equal(p.jump,17);
   assert.ok(p.score>0&&p.score-p.boost<46)
  }
  for(const interval of [50,100,250,500,850,1450]){
   const p={...s.start[0]};
   for(let t=q.open;t<q.end;t+=interval)tap(q,p,0,t);
   spamTotals.set(interval,(spamTotals.get(interval)||0)+p.score)
  }
  for(const [k,at] of q.hurdles.entries()){
   if(!k)continue;
   const p={...s.start[0]};
   assert.ok(tap(q,p,0,q.hurdles[k-1]));
   assert.ok(tap(q,p,0,at-cone(q,at).window),'a last-frame jump must never block the next stripe');
   assert.equal(p.pos,2)
  }
 }
 assert.equal(courses.size,60);
 for(const total of spamTotals.values())assert.ok(total/60<14,'blind tapping should trail a clean run');
 const solo=race(1,true);
 for(const at of solo.extra.hurdles.slice(0,10))play(solo,0,at);
 C.update(solo,solo.until);
 const ahead=solo.start.filter(p=>p.score>solo.start[0].score).length;
 assert.ok(ahead>0);
 assert.equal(solo.people[0].earned,10-3*ahead,'solo series points follow the podium against rivals')
}finally{Math.random=random}
console.log('Cone Hop passed 1–12 players, rotating rollers, blocks, counters, departures, jump timing, comeback, lag, bots and blind tapping');
