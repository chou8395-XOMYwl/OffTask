import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
import './public/party-taps.js';
import './public/party-prompts.js';
import './public/party-teams.js';
import './public/party-turf.js';
import './public/party-show.js';
import './public/party-practice.js';
import './public/party-guide.js';
const C=globalThis.PartyCore;
function room(n){
 const s={people:Array.from({length:n},(_,i)=>({name:C.names[i],char:i}))};
 C.lobby(s,0);
 assert(C.intro(s,14,1));
 C.update(s,s.until);
 return s
}
// Solo, a lone online host and their private trial use the same board,
// timings and scoring as a two-player match. Only real seats may send taps.
for(const practice of [true,false]){
 let s={practice,people:[{char:13,name:'Ace'}],input:{}};
 C.lobby(s,0);assert(C.intro(s,14,1000));
 assert.equal(C.teams.title(14,1),'Turf Tumble');
 assert.equal(s.people.length,2);assert(s.people[1].bot);
 assert.notEqual(s.people[1].char,s.people[0].char);
 const intro=C.snapshot(s,0,true,1001);
 assert.match(C.lesson(intro).label,/CPU/);
 const rehearsal=PartyPractice.start(intro,1100);
 assert.deepEqual(rehearsal.sides,s.sides);
 assert(rehearsal.people[1].bot);
 PartyPractice.advance(rehearsal,2400);
 assert.equal(rehearsal.extra.strokes[rehearsal.sides[1]],1);
 assert.equal(s.extra,null);
 s.series={round:1,rounds:1,soloRace:true};
 C.update(s,s.until);
 assert.equal(s.phase,'duel');assert.equal(s.duelMode,'turf');
 for(let leg=1;leg<=5;leg++){
  const now=s.since,at=s.extra.cpu.at;
  assert.equal(s.leg,leg);
  assert.equal(s.extra.period[0],s.extra.period[1]);
  assert(!C.accept(s,1,0,now));assert(!C.turf.accept(s,1,0,now));
  assert(!C.update(s,at-1));
  s=JSON.parse(JSON.stringify(s));
  assert(C.update(s,at));assert(!C.update(s,at));
  const screen=C.snapshot(s,-1,false,at),phone=C.snapshot(s,0,true,at);
  assert(!screen.duel.cpu);assert(!screen.quick);
  assert.deepEqual(phone.duel.tiles,screen.duel.tiles);
  assert.equal(screen.duel.counts[s.sides[1]],1);
  const tile=screen.duel.tiles.indexOf(1),dry=s.extra.dryAt[tile];
  if(!s.extra.stars.some(a=>a.key===tile&&a.at<dry))assert(!C.accept(s,0,tile,dry-1));
  if(practice)assert(C.accept(s,0,tile,dry));
  for(let t=dry+50;t<s.until;t+=50){
   C.update(s,t);
   if(practice&&t>=s.extra.readyAt[0]){
    const q=s.extra,key=q.stars.find(a=>!a.used&&a.at<=t)?.key??
     q.tiles.findIndex((owner,k)=>owner!==0&&q.dryAt[k]<=t);
    if(key>=0)assert(C.accept(s,0,key,t));
   }
  }
  assert(s.extra.strokes[s.sides[1]]>=6);
  C.update(s,s.until);assert.equal(s.extra.mode,'result');
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done');
 assert.deepEqual(s.teamResult.size,[1,1]);
 assert.equal(s.teamResult.winner,s.sides[practice?0:1]);
 assert.equal(s.people[0].earned,practice?10:0);
 assert.equal(s.people[1].earned,undefined);
 C.lobby(s,s.since+100);if(!practice)assert.equal(s.people.length,1);
 s.people.push({name:'Pal',char:11});
 C.intro(s,14,s.since+200);C.update(s,s.until);
 assert.equal(s.people.length,2);assert(!s.extra.cpu);
 assert(!s.people.some(p=>p.bot));assert(!C.update(s,s.since+1800))
}
// A lone player with three tiles can steal a fourth. They need a real
// deficit to also claim the fifth square and flip the majority.
for(const [own,deficit,lag,bonus] of [[3,2,0,false],[2,2,0,true],[3,4,0,true],[3,2,1.5,false],[3,2,1.7,true]]){
 const s=room(3),q=s.extra,k=q.small,i=s.sides.indexOf(k),other=s.sides.indexOf(1-k);
 q.strokes[k]=3;q.strokes[1-k]=3+deficit;
 q.tiles.fill(other);q.tiles.fill(i,0,own);
 assert(C.accept(s,i,4,q.readyAt[i]+Math.round(q.period[i]*lag)));
 assert.equal(!!q.burst?.assist,bonus)
}
for(let n=2;n<=12;n++){
 const s=room(n),idx=[s.sides.indexOf(0),s.sides.indexOf(1)];
 assert.equal(s.phase,'duel');
 const budget=idx.map(i=>s.sides.filter(x=>x===s.sides[i]).length/C.turf.view(s,i).refill);
 assert(Math.abs(1-budget[0]/budget[1])<.001);
 for(let round=1;round<=5;round++){
  const {since,until}=s;
  assert.equal(s.leg,round);
  const a=idx[round%2],b=idx[1-round%2];
  assert.equal(s.extra.mode,'paint');
  assert.equal(until-since,7000);
  assert(s.extra.tiles.every(k=>k===-1));
  // Even 1 vs 2 has matching timestamps for every possible splash,
  // including the last one. No extra action for a larger starting lineup.
  const slots=[[],[]];
  for(let i=0;i<n;i++){
   for(let t=s.extra.readyAt[i];t<=since+6550;t+=s.extra.period[i])slots[s.sides[i]].push(t)
  }
  assert.deepEqual(slots[0].sort((x,y)=>x-y),slots[1].sort((x,y)=>x-y));
  assert(!C.accept(s,-1,4,since));
  for(const bad of [-1,9,'1',true,[],3.4,NaN])assert(!C.accept(s,a,bad,since));
  assert(!C.accept(s,a,4,since-1));assert(!C.accept(s,a,4,until));
  assert.equal(slots[0][0],since);
  assert.equal(slots[1][0],since);
  assert(Math.max(...Object.values(s.extra.period))<=850);
  assert(!C.accept(s,a,4,s.extra.readyAt[a]-1));
  assert(C.accept(s,a,4,s.extra.readyAt[a]));
  const next=C.snapshot(s,a,false,since).duel.readyAt;
  assert(!C.accept(s,a,7,next-1));
  assert(C.accept(s,a,7,next));
  assert(!C.accept(s,a,4,next+2000));
  assert(C.accept(s,b,4,next+2000));
  if(round<5)assert(C.accept(s,a,4,until-1));
  const tv=C.snapshot(s,-1,false,until-1).duel;
  assert.equal(tv.tiles[4],round<5?a:b);
  assert.equal(tv.readyAt,0);assert.equal(tv.refill,0);
  assert.deepEqual(tv.counts,round===5?[1,1]:round%2?[0,2]:[2,0]);
  assert(!C.update(s,until-1));
  const prior=s.start.map(p=>p.score);
  assert(C.update(s,until));assert.equal(s.extra.mode,'result');
  assert.equal(s.extra.winner,round===5?-1:round%2);
  assert(!C.accept(s,a,2,until+1));
  assert(!C.update(s,until+1));
  s.start.forEach((p,j)=>assert.equal(p.score-prior[j],round===5?1:s.sides[j]===round%2?3:0));
  C.update(s,s.until);
 }
 assert.equal(s.phase,'done');assert(s.start.every(p=>p.score===7));
 assert.equal(s.teamResult.winner,-1)
}
const s=room(3),small=s.sides.indexOf(1);s.people[small].left=true;
assert(C.update(s,s.since+100));
assert.equal(s.phase,'done');assert.equal(s.teamResult.winner,-1);
console.log('Turf Tumble passed all 1–12 player lineups, all rounds, cooldowns, steals, ties, exits, TV, solo CPU and practice.');
// A friendly, painted tile can receive a star later in the round.
// Its collateral should steal the adjacent enemy before painting white.
for(let n=2;n<=12;n++){
 const roomState=room(n),q=roomState.extra;
 const first=side=>roomState.sides.findIndex((k,i)=>k===side&&q.readyAt[i]===roomState.since);
 const a=first(0),b=first(1),star=q.stars[0];
 const adjacent=star.key%3?star.key-1:star.key+1;
 assert(C.accept(roomState,a,star.key,q.readyAt[a]));
 assert(C.accept(roomState,b,adjacent,q.readyAt[b]));
 assert(!C.accept(roomState,a,star.key,star.at-1));
 const at=Math.max(star.at,q.readyAt[a]);
 assert(C.accept(roomState,a,star.key,at));
 assert.equal(q.tiles[adjacent],a);
 const tv=C.turf.view(roomState,-1);
 assert.equal(tv.stars.length,0);
 assert.deepEqual(tv.burst,{seat:a,at,key:star.key,extra:adjacent});
 assert.deepEqual(tv.counts,[2,0]);
 assert(!C.accept(roomState,a,star.key,q.readyAt[a]));
 assert(!C.accept(roomState,b,0,NaN));
 const revived=JSON.parse(JSON.stringify(roomState));
 assert.deepEqual(C.turf.view(revived,-1),tv);
 for(const count of [1,2,2,3]){
  C.update(roomState,roomState.until);
  C.update(roomState,roomState.until);
  const stars=roomState.extra.stars;
  assert.equal(stars.length,count);
  assert.equal(new Set(stars.map(x=>x.key)).size,count);
  assert(stars.every(a=>a.at>roomState.since&&a.at<roomState.until-1000))
 }
}
console.log('Bonus splashes passed, including active friendly stars, one-time spends, progression, persistence and stealing priority.');

// A newcomer taps again before the room confirms the first square. Keep
// one target, let them change their mind, and never replay it next round.
{
 const r=room(2),i=0,sent=[],pulses=[];
 const saved=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate:ms=>pulses.push(ms)}});
 try{
  const noop=()=>{},node=()=>({classList:{remove:noop,toggle:noop,add:noop},setAttribute:noop});
  const board={...node(),children:Array.from({length:9},(_,k)=>({...node(),dataset:{tile:String(k)}}))};
  const call={querySelector:node};
  const root={querySelector:k=>k==='.turfBoard'?board:k==='.turfCall'?call:node(),querySelectorAll:()=>[]};
  const ui=C.turf.create({root,face:()=>'',esc:x=>x,chime:noop,press:k=>sent.push(k)});
  const tap=k=>board.onpointerdown({target:{closest:()=>board.children[k]},button:0,preventDefault:noop});
  const frame=ms=>ui.frame(C.snapshot(r,i,false,ms),ms);
  frame(r.since);
  tap(0);tap(3);tap(4);
  assert.deepEqual(sent,[0]);
  assert.deepEqual(pulses,[],'no pulse for pressing or queueing');
  assert(C.accept(r,i,0,r.since+20));
  frame(r.extra.readyAt[i]-1);assert.deepEqual(sent,[0]);
  frame(r.extra.readyAt[i]);assert.deepEqual(sent,[0,4]);
  assert.deepEqual(pulses,[22],'one confirmation even when two callbacks render the same capture');
  tap(5);
  C.update(r,r.until);frame(r.since);
  C.update(r,r.until);frame(r.since+1000);assert.deepEqual(sent,[0,4]);
  // The queued target changed color before it could be sent.
  tap(1);tap(5);
  assert(C.accept(r,i,1,r.since+1010));
  r.extra.tiles[5]=i;
  frame(r.extra.readyAt[i]);assert.deepEqual(sent,[0,4,1]);
  assert.deepEqual(pulses,[22,22]);
  // A rival got the pad in the same tick. Hold that tap until the splat
  // lands, unless the player taps another open pad first.
  const race=room(2);
  const watch=ms=>ui.frame(C.snapshot(race,i,false,ms),ms);
  watch(race.since);tap(4);
  assert(C.accept(race,1,4,race.since+20));
  const dry=race.extra.dryAt[4];
  watch(race.since+50);watch(dry-1);
  assert.deepEqual(sent.slice(3),[4]);
  watch(dry);
  assert.deepEqual(sent.slice(3),[4,4]);
  assert.equal(pulses.length,2,'a rival capture and automatic retry do not buzz');
  assert(C.accept(race,0,4,dry));
  const later=race.since+950;
  assert(C.accept(race,1,3,later));
  watch(later);tap(3);tap(5);
  assert.deepEqual(sent.slice(5),[5]);
  assert(C.accept(race,0,5,later+10));
  watch(later+800);assert.deepEqual(sent.slice(5),[5]);
  assert.equal(pulses.length,4);
  const star=race.extra.stars[0];
  assert(C.accept(race,i,star.key,later+850));
  watch(later+900);
  assert.equal(pulses.length,5,'a multi-tile splash only buzzes once');
  ui.frame(C.snapshot(race,-1,false,later+920),later+920);
  assert.equal(pulses.length,5);
  globalThis.navigator.vibrate=()=>{throw Error('restricted')};
  watch(later+1300);
  assert(C.accept(race,i,race.extra.tiles.indexOf(-1),later+1530));
  assert.doesNotThrow(()=>watch(later+1530))
 }finally{
  if(saved)Object.defineProperty(globalThis,'navigator',saved);
  else delete globalThis.navigator
 }
}
console.log('Turf taps keep one pending choice, clear it on a turn change, and skip newly friendly targets.');
{
 const s=room(4);
 C.update(s,s.until);
 assert.deepEqual(C.turf.view(s,-1).counts,[0,0]);
 assert(s.start.every(p=>p.score===0))
}
for(let n=2;n<=12;n++){
 const s=room(n),q=s.extra;
 const [a,b]=[0,1].map(j=>s.people.findIndex((_,i)=>s.sides[i]===j&&q.readyAt[i]===s.since));
 assert(C.accept(s,a,4,s.since));
 const dry=q.dryAt[4];
 assert(dry-s.since>=300&&dry-s.since<=500);
 assert(!C.accept(s,b,4,s.since));
 assert(!C.accept(s,b,4,dry-1));
 assert.equal(q.readyAt[b],s.since);
 assert.deepEqual(C.turf.view(s,-1).dryAt,C.turf.view(s,b).dryAt);
 assert(C.accept(s,b,4,dry));
 assert.equal(q.tiles[4],b);
 // A gold star appearing on wet paint stays actionable.
 const star=q.stars[0];
 assert(C.accept(s,a,star.key,star.at-5));
 assert(C.accept(s,b,star.key,star.at+1));
 assert.equal(q.dryAt[q.burst.extra],q.dryAt[star.key])
}
console.log('Fresh splats, simultaneous taps, queued steals and gold splashes agree across 2–12 players.');
