// Real game transitions, simulated input and a room API round trip (including TV).
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';

import {restoreBriefing,oldWritingGames as writing} from './scripts/party-legacy-room.mjs';
const C=globalThis.PartyCore;
const seats=[2,3,4,5,6,7,8,9,10,11,12];
let now=Date.now();
function room(size){
 const people=Array.from({length:size},(_,i)=>({name:'Guest '+i,char:i}));
 const s={people,input:{}};
 C.lobby(s,now);
 return s
}
function advance(s){
 assert.ok(s.until>0,s.phase+' has no deadline');
 assert.ok(C.update(s,now=s.until+1),'stalled at '+s.phase+' in '+C.games[s.game])
}
const screen=(s,i=-1)=>C.snapshot(s,i,i===0,now);
const humans=s=>s.people.flatMap((p,i)=>p.bot||p.left?[]:[i]);
const answer=i=>'private entry #'+i+'!';
const vote=(s,i)=>screen(s,i).choices.findIndex(c=>!c.mine);

// One or more groups of answers. Each person can participate in every vote.
// Neither another person's ballot nor any future answer can be read from a snapshot.
for(const size of seats.slice(1))for(const game of writing){
 const s=room(size);
 assert.ok(restoreBriefing(s,game,now));
 advance(s);
 assert.equal(s.phase,'write');
 for(const i of humans(s)){
  assert.ok(C.accept(s,i,answer(i)));
  assert.equal(screen(s).choices.length,0)
 }
 advance(s);
 const seen=new Set(),scores=Array(size).fill(0);
 const heatCount=screen(s).heats;
 for(let h=1;h<=heatCount;h++){
  const tv=screen(s);
  assert.equal(tv.heat,h);
  assert.equal(tv.phase,'vote');
  assert.ok(tv.choices.length>=3&&tv.choices.length<=(size>5?4:5));
  assert.ok(tv.choices.every(c=>!c.mine&&!('author' in c)&&!('count' in c)&&!('motive' in c)));
  for(const i of humans(s)){
   const phone=screen(s,i),own=phone.choices.findIndex(c=>c.mine);
   if(own>=0){
    assert.equal(phone.choices[own].answer,answer(i));
    assert.ok(!C.accept(s,i,own))
   }else assert.ok(!JSON.stringify(tv).includes(answer(i)));
   const target=vote(s,i);
   assert.ok(C.accept(s,i,target));
   assert.ok(!C.accept(s,i,target));
   assert.equal(screen(s,i).myPick,target);
   assert.ok(!('myPick' in screen(s)))
  }
  advance(s);
  const result=screen(s);
  assert.equal(result.phase,'reveal');
  const unit=game===16?(result.choices.length===3&&[7,10,11].includes(size)?750:1000):1;
  if(game===16)assert.equal(result.investment,unit);
  assert.equal(result.choices.reduce((sum,c)=>sum+c.count,0),size*unit+Number(game===17&&size>=5));
  for(const c of result.choices){
   assert.equal(c.answer,answer(c.author));
   assert.ok(!seen.has(c.author));
   seen.add(c.author);
   scores[c.author]=c.count+Number(game!==16); // One audience point, never per heat.
   if(game===19)assert.equal(c.motive,screen(s,c.author).card.tip)
  }
  advance(s)
 }
 assert.equal(s.phase,'done');
 assert.equal(seen.size,size);
 assert.deepEqual(s.start.map(p=>p.score),scores)
}

// Don't let a silent phone strand the room, or require a lone writer to vote for themself.
for(const game of [...writing,22])for(const count of [0,1]){
 const s=room(12);
 restoreBriefing(s,game,now);advance(s);
 if(count)assert.ok(C.accept(s,0,game===22?[10500,12]:answer(0)));
 advance(s);
 assert.equal(s.phase,'reveal');
 assert.equal(screen(s).choices.length,count);
 advance(s);
 assert.equal(s.phase,'done')
}

// An abandoned TV can be used to start a new room. Picking a headline
// subject must never try to dereference the empty player list.
for(const game of C.menu){
 const s=room(3);
 C.intro(s,game,now);
 s.people.forEach(p=>p.left=true);
 advance(s);
 assert.equal(s.phase,'lobby');
 assert.equal(screen(s).people.length,0)
}

// A scoreless tie is not a ten-point win. Empty sketches cannot earn 3 points
// for a randomly generated default creature, even in a partly active room.
for(const game of [...writing,12,18,20,22,23,27]){
 const s=room(4);
 s.series={round:1,rounds:2,used:[]};
 restoreBriefing(s,game,now);
 for(let k=0;k<12&&s.phase!=='break';k++){
  assert.ok(!['bet','race'].includes(s.phase));
  advance(s)
 }
 assert.equal(s.phase,'break');
 assert.ok(s.people.every(p=>p.earned===0&&p.total===0))
}
{
 const s=room(12);
 C.intro(s,18,now);advance(s);
 for(const i of [0,1,2])assert.ok(C.accept(s,i,[10101,4050,8571]));
 advance(s);
 assert.equal(s.phase,'bet');
 assert.equal(screen(s).winner,undefined);
 assert.ok(screen(s).race.every(r=>r.speed===undefined));
 for(const i of humans(s))assert.ok(C.accept(s,i,i%3));
 advance(s);
 assert.equal(s.phase,'race');
 const {winner}=screen(s);
 for(const i of humans(s)){
  const earned=i%3===winner?(i<3?8:5):0;
  assert.equal(s.start[i].score,earned)
 }
}

// Pick names, tallies and per-seat rewards become public together at reveal.
// A timeout remains distinct from a vote for option zero.
for(const game of [20,23]){
 const s=room(5),prompts=new Set();
 const deals=[[0,0,0,1,null],[0,1,0,1,null],[1,1,0,1,1]];
 for(let match=0;match<(game===23?6:2);match++){
  restoreBriefing(s,game,now);advance(s);
  for(const picks of game===23?[deals[match%3]]:deals){
   assert.equal(s.phase,'team');
   assert.ok(!prompts.has(s.prompt));
   prompts.add(s.prompt);
   for(const i of humans(s))if(picks[i]!=null)assert.ok(C.accept(s,i,picks[i]));
   assert.equal(screen(s).sides,undefined);
   assert.equal(screen(s).roundPicks,undefined);
   advance(s);
   const {sides}=screen(s);
   assert.deepEqual(sides.picks,picks);
   const counts=[0,1].map(k=>picks.filter(a=>a===k).length);
   assert.deepEqual(sides.counts,counts);
   const guest=screen(s).spotlight;
   assert.deepEqual(sides.earned,picks.map((k,i)=>{
    if(k==null)return 0;
    if(game===20)return k===0?3:counts[1]===1?6:0;
    if(picks[guest]!=null)return i===guest?(counts[k]>=3?3:0):k===picks[guest]?3:0;
    return counts[0]===counts[1]?1:counts[k]>counts[1-k]?3:0
   }));
   advance(s)
  }
  assert.equal(s.phase,'done')
 }
}

function respond(s,i){
 const {phase,jet,quick}=screen(s,i);
 if(phase==='quick'){
  const target=C.taps.expected(quick,s.start[i]);
  assert.ok(C.taps.submit(s,i,s.turn,[[1,target,quick.open+100]],quick.open+150));
  return
 }
 const value=phase==='intro'?true:phase==='aim'?[.45,-.8]:
  phase==='write'?answer(i):phase==='draw'?[10101,2250,7730]:
  phase==='team'&&jet?{body:0,boost:i%3,at:jet.red-250}:
  phase==='team'||phase==='bet'?i%2:phase==='vote'?vote(s,i):undefined;
 if(value!==undefined)assert.ok(C.accept(s,i,value,value?.at??now),phase+' player '+i)
}
assert.equal(C.startSeries(room(1),{mode:'mix'},now),false);
for(const size of seats)for(const dropout of [false,true]){
 const s=room(size);
 assert.ok(C.startSeries(s,{mode:'mix'},now));
 const played=[];
 while(s.phase!=='done'){
  const tv=screen(s);
  assert.equal(tv.card,null);
  if(s.phase==='intro'){
   assert.ok(C.pool(humans(s).length).includes(s.game));
   assert.ok(!played.includes(s.game));
   played.push(s.game)
  }
  if(dropout&&s.phase==='break'&&played.length===1){
   for(const i of humans(s).slice(1))s.people[i].left=true
  }
  if(s.phase==='action'){
   while(s.phase==='action'){
    for(const i of humans(s))C.drive(s.world,i,[Math.cos(i+now),Math.sin(i+now)],'skill');
    C.update(s,now+=250)
   }
  }else{
   for(const i of humans(s))respond(s,i);
   if(['team','draw','write'].includes(s.phase)){
    const view=screen(s);
    assert.equal(view.sides,undefined);
    assert.equal(view.oddArtist,undefined);
    assert.equal(view.choices.length,0)
   }
   advance(s)
  }
 }
 assert.equal(played.length,8);
 assert.equal(humans(s).length,dropout?1:size);
 for(const i of humans(s))assert.ok(s.people[i].total>=0&&s.people[i].total<=80);
 assert.ok(played.every(g=>!writing.includes(g)))
}

// Exercise D1-style JSON serialization, late requests and rate limiting between votes.
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./drizzle/0010_party.sql',import.meta.url),'utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind:(...args)=>({first:async()=>q.get(...args),run:async()=>q.run(...args)})}
}}};
const keys=Array.from({length:13},()=>crypto.randomUUID());
const people=keys.slice(1).map((_,i)=>i+1);
let code;
async function call(i,action,params={}){
 const body=JSON.stringify({code,key:keys[i],action,...params});
 const r=await partyApi(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
 assert.equal(r.status,200);
 return r.json()
}
const realNow=Date.now;
Date.now=()=>now;
try{
 code=(await call(0,'create',{tv:true})).code;
 for(const j of people)await call(j,'join',{char:j-1});
 // Simulate reopening an existing room after a deployment during its countdown.
 const saved=JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
 restoreBriefing(saved,19,now);
 db.prepare('UPDATE party_rooms SET state=? WHERE code=?').run(JSON.stringify(saved),code);
 now=saved.until+1;
 const write=await call(0,'poll');
 await Promise.all(people.map(i=>call(i,'move',{phase:'write',turn:write.turn,value:answer(i)})));
 const first=await call(0,'poll');
 assert.equal(first.phase,'vote');
 assert.equal(first.heats,3);
 const active={phase:first.phase,turn:first.turn};
 const emote=await call(1,'emote',{...active,value:2});
 assert.equal(emote.people[0].emote,2);
 assert.equal((await call(1,'emote',{...active,value:1})).people[0].emote,2);
 for(const i of people){
  const phone=await call(i,'poll');
  await call(i,'move',{...active,value:phone.choices.findIndex(c=>!c.mine)})
 }
 const reveal=await call(0,'poll');
 assert.equal(reveal.phase,'reveal');
 now=reveal.until+1;
 const second=await call(0,'poll');
 assert.equal(second.phase,'vote');
 assert.equal(second.heat,2);
 assert.ok(!(await call(1,'move',{...active,value:0})).people[0].ready);
 const stale=await call(1,'emote',{...active,value:3});
 assert.equal(stale.people[0].stamp,emote.people[0].stamp);
 const current=await call(1,'emote',{phase:second.phase,turn:second.turn,value:3});
 assert.equal(current.people[0].emote,3);
 assert.equal((await call(0,'poll')).people[0].stamp,now)
}finally{
 db.close();Date.now=realNow
}
console.log('Party Mix passed for 2–12 players, dropouts, anonymous voting, scoring, TV reactions and stale requests.');

{
 const s=room(6);C.intro(s,22,now);advance(s);
 for(const i of humans(s))if(i!==s.extra.spy)assert.ok(C.accept(s,i,[14555,4420]));
 advance(s);
 assert.equal(s.phase,'vote');
 assert.equal(screen(s).gallery,true);
 assert.match(screen(s).prompt,/favorite drawing/);
 assert.equal(screen(s).choices.length,5);
 assert.ok(screen(s).choices.every(c=>c.author==null));
 assert(!screen(s).subjects);
 for(const i of humans(s))assert.ok(C.accept(s,i,s.choices.findIndex(c=>c.i!==i)));
 advance(s);
 assert.equal(s.phase,'reveal');
 assert.match(screen(s).outcome[0],/Gallery/);
 assert.equal(screen(s).oddArtist,undefined);
 assert.equal(s.start[s.extra.spy].score,0);
 assert.equal(s.start[s.choices[0].i].score,5);
 assert.equal(s.start[s.choices[1].i].score,1);
 assert.equal(s.start.reduce((a,p)=>a+p.score,0),6)
}

// All entry points must agree on what can be launched. Render the same
// category cards the host uses, including the Social tab and disabled cards.
const client=readFileSync('public/party.js','utf8');
const cards=Function('C','btn','esc','solo',client.slice(client.indexOf('const categories='),client.indexOf('function picker()'))+`
 return categories.map(([label],i)=>{category=i;return [label,freePlay(12)]})
`)(C,(action,title,style,attrs)=>'<button '+attrs+'>'+title+'</button>',String,false);
const listed=new Set(cards.flatMap(([,html])=>[...html.matchAll(/data-game="(\d+)"/g)].map(m=>Number(m[1]))));
assert.deepEqual(listed,new Set(C.menu));
const socialCards=cards.find(([label])=>label==='Social')[1];
for(const id of [18,22])assert(socialCards.includes('data-game="'+id+'"'));
assert(readFileSync('public/index.html','utf8').includes(C.menu.length+' minigames'));
for(const n of [1,...seats]){
 const s=room(n);
 for(const g of [...writing,12,20,23,37]){
  assert.equal(C.catalog[g],null);
  assert(!C.pool(n).includes(g));
  assert.equal(C.intro(s,g,now),false);
  assert.equal(C.setup(s,g,now),false);
  assert.equal(s.phase,'lobby');
 }
 if(n===1)continue;
 for(const mode of ['mix','everyone','spotlightTen','newSix','freshFive','tour','bosses','rivals','instant','quick']){
  C.lobby(s,now);
  assert(C.startSeries(s,{mode},now));
  const list=s.series.playlist;
  assert(list.every(g=>C.pool(n).includes(g)),mode+' at '+n);
  assert.equal(list.length,new Set(list).size);
  if(['mix','everyone'].includes(mode))assert.equal(list.length,8)
 }
}
// A party may have been saved with a previous playlist or with open doors.
// The room has to redraw invalid offers and keep the host's round count.
for(const old of [...writing,12,20,23,37]){
 for(const mode of ['vote','random']){
  const s=room(4);
  C.startSeries(s,{mode,rounds:8},now);
  s.offers[0]=old;
  const before=s.turn;
  C.update(s,now+1);
  assert(s.turn>before);
  assert(s.offers.every(g=>C.menu.includes(g)));
  assert.equal(s.series.round,1);
  assert.equal(s.series.rounds,8);
  C.pickPortal(s,now+2);
  assert(C.menu.includes(s.game))
 }
 const s=room(4);
 C.startSeries(s,{mode:'mix'},now);
 const first=s.game;
 s.series.playlist[1]=old;
 C.phase(s,'break',now,1);
 C.update(s,s.until);
 assert.equal(s.series.round,2);
 assert.equal(s.series.playlist[1],s.game);
 assert.notEqual(s.game,first);
 assert(C.menu.includes(s.game));
 assert.equal(new Set(s.series.playlist).size,8)
}
console.log('Confirmed 51 Free Play games, active playlists and saved-room transitions without new writing rounds.');
