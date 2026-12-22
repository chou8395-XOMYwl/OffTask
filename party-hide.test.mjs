import assert from 'node:assert/strict';
import './public/party-core.js';
import './public/party-world.js';
import './public/party-taps.js';
import './public/party-teams.js';
import './public/party-hide.js';
import './public/party-prompts.js';
import './public/party-show.js';
const C=globalThis.PartyCore;
function room(size){
 const s={people:Array.from({length:size},(_,i)=>({name:'P'+i,char:i})),input:{}};
 C.lobby(s,0);assert(C.intro(s,21,1000));C.update(s,s.until);return s
}
const see=(s,i)=>C.snapshot(s,i,false,s.since+1).duel;
for(const size of [2,3,4,5,8,12]){
 const s=room(size),lead=s.lead,others=s.people.map((p,i)=>i).filter(i=>i!==lead);
 let total=0;
 for(let leg=1;leg<=5;leg++){
  const key=(leg*4+1)%9,t=s.since;
  assert.equal(s.leg,leg);
  assert.equal(s.phase,'duel');
  assert(!C.accept(s,others[0],key,t));
  for(const v of [-1,9,1.5,'1',null,true,{},[]])assert(!C.accept(s,lead,v,t));
  assert(!C.accept(s,lead,key,s.until));
  assert(C.accept(s,lead,key,t+100));
  assert(!C.accept(s,lead,key,t+150));
  for(const i of [-1,lead,...others])assert.deepEqual(see(s,i),{stage:'hide'});
  assert(C.update(s,t+101));
  assert(!C.accept(s,lead,key,t+200));
  assert.equal(see(s,lead).pick,key);
  const tv=see(s,-1);
  assert.equal(tv.stage,'seek');assert.equal(tv.pick,null);
  assert.equal(tv.beats.length,9);assert.equal(tv.beats[key],2);
  assert.equal(tv.beats.filter(v=>v===2).length,1);
  assert(tv.offsets.every(v=>v>=740&&v<1190));
  if(leg<=2)assert.equal(new Set(tv.offsets).size,1);
  const pace=C.hide.pace(leg);
  assert(!C.accept(s,others[0],key,s.since+740+pace-1));
  assert(Math.max(...tv.offsets)-Math.min(...tv.offsets)<pace);
  assert(s.until-s.since-tv.offsets[key]-2*pace>=1750);
  const caught=leg<=4?others.length:Math.floor(others.length/2);
  for(const [j,i] of others.entries()){
   const pick=j<caught?key:(key+1)%9;
   assert.equal(see(s,i).pick,null);
   if(leg===5&&j>=caught)continue;
   assert(C.accept(s,i,pick,t+2300));
   assert(!C.accept(s,i,pick,t+2400));
   assert.equal(see(s,i).pick,pick);
   assert.deepEqual(see(s,-1),tv)
  }
  if(leg===5)assert(!C.update(s,t+2600));
  assert(C.update(s,s.until));
  assert.equal(see(s,-1).stage,'show');
  assert.equal(see(s,-1).caught,caught);
  const split=2*caught===others.length;
  assert.equal(see(s,-1).split,split);
  assert.equal(see(s,-1).found,split?null:leg<=4);
  assert(!C.accept(s,lead,key,s.since));
  if(leg<=4)total++;
  assert.equal(s.start[lead].score,split?0:leg-total);
  for(const i of others)assert.equal(s.start[i].score,total);
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done');
 assert.equal(s.teamResult.winner,1)
}
const absent=room(12);
absent.people[absent.lead].left=true;
for(let i=0;absent.phase==='duel'&&i<25;i++)assert(C.update(absent,absent.until));
assert.equal(absent.phase,'done');assert(absent.outcome.abandoned);
const auto=room(3);
C.update(auto,auto.until);
assert.equal(see(auto,-1).beats.filter(v=>v===2).length,1);
for(let i=0;i<3;i++)if(i!==auto.lead)auto.people[i].left=true;
C.update(auto,auto.since+20);
assert.equal(auto.phase,'done');
console.log('Penguin Bluff passed for 2–12 players, shared timing, private picks, stale moves, scoring, timeouts and departures.');
// Throwing a decoy never alters the true two-beat cue or inflates a vote.
// It costs the trickster their input for that phase and nothing carries over.
for(let n=2;n<=12;n++){
 const s=room(n),boss=s.lead,group=s.people.flatMap((_,j)=>j===boss?[]:[j]);
 C.accept(s,boss,3,s.since+50);C.update(s,s.since+100);
 assert(!C.accept(s,boss,4,s.since+400));
 C.update(s,s.until);C.update(s,s.until);
 assert.equal(s.leg,2);
 for(let key=0;key<4;key++){
  assert(C.accept(s,boss,key,s.since+90));C.update(s,s.since+110);
  const at=s.since+1000;
  assert(!C.accept(s,boss,key,at));
  assert(!C.accept(s,boss,key+1,NaN));
  assert(C.accept(s,boss,key+1,at));
  assert(!C.accept(s,boss,key+2,at+10));
  const tv=see(s,-1);
  if(s.leg<4)assert.deepEqual(tv.bait,{key:key+1,at});
  else{
   assert.equal(tv.bait.key,key+1);
   assert(Number.isInteger(tv.bait.twin)&&tv.bait.twin>=0&&tv.bait.twin<9);
   assert(![key,key+1].includes(tv.bait.twin));
   assert.deepEqual(see(s,group[0]).bait,tv.bait)
  }
  assert.equal(tv.beats.indexOf(2),key);
  assert.equal(tv.pick,null);
  assert.equal(tv.votes,undefined);
  assert.equal(tv.picks,undefined);
  assert.equal(see(s,boss).pick,key);
  for(const i of group)assert(C.accept(s,i,key,s.since+2250));
  C.update(s,s.since+2300);
  const reveal=see(s,-1);
  assert.equal(reveal.votes[key],n-1);
  assert.equal(reveal.votes[key+1],0);
  assert.equal(reveal.picks[boss],undefined);
  assert.equal(reveal.caught,n-1);
  C.update(s,s.until);
 }
 assert.equal(s.phase,'done');
}
console.log('Decoy fish passed all 2–12 seats. The hiding spot, single and twin distractions, private picks and group reveal agree.');
// An automatic hiding place without guesses pays nobody. A real guess
// against an automatic hiding place can still win the next round.
{
 const s=room(2);
 C.update(s,s.until);C.update(s,s.until);
 assert.equal(see(s,-1).found,null);
 assert(s.start.every(p=>p.score===0));
 C.update(s,s.until);C.update(s,s.until);
 const seeker=1-s.lead;
 assert(C.accept(s,seeker,s.extra.key,s.since+1750));
 C.update(s,s.until);
 assert.equal(s.start[seeker].score,1)
}

// A real split earns no point. A non-playing trickster cannot earn
// consolation points by waiting for random hiding spots to score.
for(const n of [3,5,7,9,11]){
 const s=room(n),boss=s.lead;
 const team=s.people.flatMap((_,i)=>i===boss?[]:[i]);
 s.series={round:1,rounds:1};
 for(let round=0;round<5;round++){
  C.update(s,s.until);
  const key=s.extra.key;
  team.forEach((i,k)=>assert(C.accept(s,i,round%2&&k<team.length/2?key:(key+1)%9,s.since+1850)));
  C.update(s,s.until);
  assert.equal(see(s,-1).split,!!(round%2));
  assert.equal(see(s,-1).found,null);
  C.update(s,s.until)
 }
 assert.equal(s.people[boss].earned,0);
 assert.deepEqual(s.teamResult.values,[0,0])
}
// A trickster can still act by throwing a decoy after missing Hide.
{
 const s=room(3),boss=s.lead;
 for(let j=0;j<4;j++)C.update(s,s.until);
 assert.equal(s.leg,2);
 const wrong=(s.extra.key+1)%9;
 assert(C.accept(s,boss,wrong,s.since+850));
 for(let i=0;i<3;i++)if(i!==boss)assert(C.accept(s,i,wrong,s.since+2200));
 C.update(s,s.until);
 assert.equal(see(s,-1).found,false);
 assert.equal(s.start[boss].score,2)
}
console.log('Split votes, active decoys and idle tricksters verified.');

// One fish needs one fresh guess in a small room, two in a big one.
// Ignore stale picks, ties and departed seekers.
for(const [n,correct,late,leave,bonus] of [[6,3,1,false,true],[6,3,2,false,true],[7,4,2,false,true],[7,3,3,false,false],[8,5,1,false,false],[8,4,2,true,false],[12,5,2,false,true]]){
 const s=room(n),boss=s.lead,team=s.people.map((p,i)=>i).filter(i=>i!==boss);
 for(let j=0;j<3;j++)C.update(s,s.until);
 assert(C.accept(s,boss,2,s.since+100));
 C.update(s,s.since+120);
 const start=s.since;
 team.slice(correct,n-1-late).forEach(i=>assert(C.accept(s,i,3,start+1350)));
 assert(C.accept(s,boss,3,start+1500));
 team.slice(-late).forEach(i=>assert(C.accept(s,i,3,start+1800)));
 if(leave)s.people[team.at(-1)].left=true;
 assert.equal(see(s,-1).hooked,undefined);
 team.slice(0,correct).forEach(i=>assert(C.accept(s,i,2,start+2000)));
 C.update(s,s.until);
 const result=see(s,-1);
 assert.equal(result.bonus,bonus);
 assert.equal(s.start[boss].score,Number(result.found===false)+Number(bonus))
}
// A solo seeker can answer immediately as the second beat begins. The TV
// gets the complete performance even when nobody else has to lock in.
{
 const s=room(2),boss=s.lead;
 for(let leg=1;leg<=5;leg++){
  assert(C.accept(s,boss,4,s.since+50));C.update(s,s.since+100);
  const pace=C.hide.pace(leg),end=s.since+Math.max(...s.extra.offsets)+2*pace;
  assert(!C.accept(s,1-boss,4,s.since+740));
  assert(C.accept(s,1-boss,4,s.since+740+pace));
  assert(!C.update(s,end-1));
  assert.equal(see(s,-1).stage,'seek');
  assert(C.update(s,end));
  assert.equal(see(s,-1).found,true);C.update(s,s.until);
 }
}
console.log('The whole flock finishes the cue before the reveal, even at two seats.');

// Either fish works, including the room-selected one. The bonus remains capped at one.
{
 const s=room(3),boss=s.lead;
 for(let turn=0;turn<9;turn++)C.update(s,s.until);
 assert.equal(s.leg,4);
 assert(C.accept(s,boss,8,s.since+100));C.update(s,s.since+110);
 assert(C.accept(s,boss,3,s.since+500));
 const tv=see(s,-1);
 for(const i of [0,1,2])if(i!==boss)assert(C.accept(s,i,tv.bait.twin,s.since+1220));
 assert.equal(see(s,-1).hooked,undefined);
 C.update(s,s.until);
 assert(see(s,-1).bonus);
 assert.equal(s.start[boss].score,2)
}

// The teaching count follows the staggered arrival of a paired phone,
// the TV and a remote player, with the correct bird still unmarked.
for(const tv of [true,false])for(const delay of [0,810]){
 const s=room(4);
 assert(C.accept(s,s.lead,5,s.since+50));C.update(s,s.since+60);
 const noop=()=>{},node=()=>({classList:{toggle:noop},setAttribute:noop});
 const map={'.pbFloe':{...node(),children:Array.from({length:9},node)}};
 const root={contains:()=>true,querySelector:k=>map[k]??=node()};
 const ui=C.hide.create({root,face:()=>'',esc:x=>x,chime:noop,press:noop});
 const screen=see(s,-1),i=tv?-1:(s.lead+1)%4;
 const draw=t=>ui.frame(C.snapshot(s,i,false,t),t);
 draw(s.since+delay);
 const first=s.since+Math.max(screen.offsets[5],delay+80);
 draw(first);
 assert.match(map['.pbPrompt h2'].textContent,/^One/);
 assert(map['.pbFloe'].children.every(v=>v.disabled));
 draw(first+C.hide.pace(1));
 assert.match(map['.pbPrompt h2'].textContent,/^Two/);
 assert(map['.pbFloe'].children.every(v=>v.disabled===tv))
}
