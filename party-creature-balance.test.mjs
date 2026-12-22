import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;

function draw(n,pace){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+char})),input:{}};
 C.lobby(s,10_000);
 assert.ok(C.intro(s,18,10_100));
 C.update(s,s.until);
 // Alternate tiny sketches and full-canvas stamps, including optional hats.
 for(let i=0;i<n;i++)assert.ok(C.accept(s,i,i%2?[10000,9999]:[15050,5151]));
 const random=Math.random;
 try{
  Math.random=pace;
  C.update(s,s.since+1500)
 }finally{Math.random=random}
 assert.equal(s.phase,'bet');
 assert.ok(C.snapshot(s,-1,false,s.since).race.every(r=>r.speed===undefined));
 return s
}

// A missing body part, an extra hat or larger drawing must not bias the race.
for(let n=3;n<=12;n++){
 const s=draw(n,()=>.5),racers=s.extra.race;
 assert.ok(racers.every(r=>r.speed===racers[0].speed),'unequal pace at '+n+' seats');
 s.cards.forEach((_,i)=>assert.deepEqual(racers[i%racers.length].pieces[Math.floor(i/racers.length)],
  i%2?[10000,9999]:[15050,5151]))
}

// A single backer can turn the race around against both larger fan clubs.
{
 let i=0;
 const s=draw(10,()=>[0,.999,.9][i++]);
 for(let j=0;j<10;j++)assert.ok(C.accept(s,j,j===0?0:1+j%2));
 C.update(s,s.since+2000);
 assert.equal(s.extra.winner,-1);
 assert.deepEqual(s.extra.winners,[]);
 assert.ok(s.extra.race.every(r=>r.base===1));
 for(const dt of [500,1500]){
  Object.assign(s.people[0],{stamp:s.since+dt,emote:2});
  C.update(s,s.since+dt)
 }
 assert.equal(s.extra.winner,0);
 assert.equal(C.snapshot(s,-1,false,s.since+1500).winner,0);
 C.update(s,s.until);
 assert.deepEqual(s.start.map(p=>p.score),[8,0,0,3,0,0,3,0,0,3])
}
console.log('Drawn Together passed unbiased drawing sizes, uneven teams, equal pace and comeback scoring.');

// In the original race, a hidden random starting speed decided this round.
// Everyone backs their own racer and hits the same three gold windows.
for(let n=3;n<=12;n++){
 const s=draw(n,Math.random);
 const lanes=s.extra.race.length;
 assert.ok(s.extra.race.every(r=>r.speed===1));
 for(let i=0;i<n;i++)assert(C.accept(s,i,i%lanes));
 C.update(s,s.until);
 assert(s.start.every(p=>p.score===0));
 for(const dt of [900,2700,4500]){
  for(const p of s.people)Object.assign(p,{stamp:s.since+dt,emote:2});
  C.update(s,s.since+dt)
 }
 assert.deepEqual(C.snapshot(s,-1,false,s.since+4600).winners,Array.from({length:lanes},(_,i)=>i));
 assert.equal(s.extra.winner,-1);
 assert(s.extra.perfectBoosts.every(p=>p===3));
 C.update(s,s.until);
 assert.equal(s.phase,'done');
 assert(s.start.every(p=>p.score===8))
}

// Equal gold boosts remain a tie until a supporter clears a real obstacle.
// A retry or an old boost cannot decide the outcome.
for(const n of [3,6,9,12]){
 let s=draw(n,()=>.5);
 const lanes=s.extra.race.length;
 for(let i=0;i<n;i++)assert(C.accept(s,i,i%lanes));
 C.update(s,s.until);
 const gates=s.extra.race.map((_,j)=>C.sprintObstacle(j,0));
 assert.equal(new Set(gates.map(o=>o.name)).size,lanes);
 assert.equal(new Set(gates.map(o=>o.open)).size,lanes);
 const clap=(i,dt,emote)=>{
  Object.assign(s.people[i],{emote,stamp:s.since+dt});C.update(s,s.since+dt)
 };
 for(const dt of [900,2700,4500])for(let i=0;i<n;i++)clap(i,dt,2);
 clap(0,gates[0].open-1,3);assert.equal(s.extra.jumps[0],-1);
 clap(0,gates[0].open+300,3);assert.equal(s.extra.jumps[0],-1);
 clap(1,gates[1].open,2);assert.equal(s.extra.jumps[1],0);
 clap(1,gates[1].close+94,3);assert.equal(s.extra.jumps[1],1);
 if(lanes===3){clap(2,gates[2].close+95,3);assert.equal(s.extra.jumps[2],-1)}
 s=JSON.parse(JSON.stringify(s));C.update(s,s.since+8000);
 assert.equal(s.extra.winner,1);
 const tv=C.snapshot(s,-1,false,s.since+8000),phone=C.snapshot(s,1,false,s.since+8000);
 assert.deepEqual(tv.jumps,phone.jumps);
 assert(!tv.builders);
 assert.equal(tv.power[1],4.5+1/tv.backers[1].length);
 C.update(s,s.until);
 assert.equal(s.phase,'done')
}
console.log('Final obstacles, rejoin snapshots, tied gold boosts and one jump per supporter passed.');

// Mixed sets keep a quick drawing pace. Free play leaves time for
// detailed artwork and a longer reveal. Never expose an unfinished part.
for(const n of [3,8,12])for(const g of [18,22])for(const mixed of [true,false]){
 const s={people:Array.from({length:n},(_,char)=>({name:'P'+char,char})),input:{}};
 C.lobby(s,10000);
 if(mixed)s.series={round:1,rounds:8,used:[],vote:true};
 assert(C.intro(s,g,10001));C.update(s,s.until);
 const span=()=>Math.round((s.until-s.since)/1000);
 const screen=i=>C.snapshot(s,i,false,s.since);
 assert.equal(s.phase,'draw');assert.equal(span(),g===18?mixed?22:33:mixed?24:35);
 for(let i=0;i<n;i++){
  assert(C.accept(s,i,[11715+i,7777],s.since+1800));
  assert(!screen(-1).race&&!screen(-1).oddArtist&&screen(-1).choices.length===0)
 }
 C.update(s,s.until);
 if(g===18){
  assert.equal(s.phase,'bet');assert.equal(span(),mixed?8:16);
  const rows=screen(-1).race;
  for(let i=0;i<n;i++){
   const lane=i%rows.length,piece=Math.floor(i/rows.length);
   assert.deepEqual(rows[lane].pieces[piece],[11715+i,7777]);
   assert.equal(new Set([0,1,2,3].map(j=>C.racerInk(lane,j))).size,4);
   assert(C.accept(s,i,lane,s.since+1000))
  }
  C.update(s,s.until);
  assert.equal(s.phase,'race');assert.deepEqual(screen(-1).race,screen(n-1).race);
  assert.deepEqual(screen(-1).race.map(r=>r.pieces),rows.map(r=>r.pieces))
 }else{
  assert.equal(s.phase,'vote');assert.equal(span(),mixed?Math.max(10,n+3):Math.max(17,n*2));
  for(let i=0;i<n;i++){
   assert.equal(screen(i).oddArtist,undefined);assert.equal(screen(i).subjects,undefined);
   assert(C.accept(s,i,s.choices.findIndex(c=>c.i!==i),s.since+1300))
  }
  C.update(s,s.until);
  assert.equal(s.phase,'reveal');assert.equal(span(),mixed?6:9);
  assert.equal(screen(-1).oddArtist,s.extra.spy);
  assert.deepEqual(screen(-1).subjects,screen(0).subjects)
 }
}
console.log('Mixed and free-play sketch clocks, stroke identity and secret votes checked at 3, 8 and 12 seats.');
