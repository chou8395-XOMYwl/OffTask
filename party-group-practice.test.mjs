// Exercise a shared rehearsal through the same persistent room API as phones and TVs.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';

const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const query=db.prepare(sql);
 return {bind(...args){return {first:async()=>query.get(...args),run:async()=>query.run(...args)}}}
}}};
const keys=Array.from({length:14},()=>crypto.randomUUID());
let code,clock=Date.now();
Date.now=()=>clock;
async function call(j,action='poll',data={},expected=200){
 const response=await api(new Request('https://example.com/api/party',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({action,key:keys[j],code,...data})
 }),env);
 const raw=await response.text(),s=JSON.parse(raw);
 assert.equal(response.status,expected,action+' / '+j+' / '+s.error);
 assert(!keys.some(key=>raw.includes(key)));
 if(s.warmup)assert.deepEqual(Object.keys(s.warmup).sort(),['ends','id']);
 if(s.me<0){assert.equal(s.card,null);assert.equal(s.host,false)}
 return s
}
async function room(count,partyMode='couch'){
 const tv=partyMode!=='remote';
 code=(await call(tv?0:1,'create',{tv,partyMode,name:'P1',char:0})).code;
 for(let j=tv?1:2;j<=count;j++){
  const joined=await call(j,'join',{name:'P'+j,char:j-1,screenId:1});
  assert.equal(joined.host,j===1);
  assert.equal(joined.me,j-1);
  assert.equal(joined.screenOn,tv)
 }
}
const turn=s=>({phase:s.phase,turn:s.turn});
const pick=game=>call(1,'start',{game,intro:true});
const practice=s=>call(1,'groupPractice',turn(s));
function standings(s){
 return s.people.filter(p=>!p.bot).map(p=>[p.name,p.char,p.total,p.earned])
}
function unchanged(before,after){
 assert.equal(after.game,before.game);
 assert.deepEqual(after.series,before.series);
 assert.deepEqual(after.sidesBySeat,before.sidesBySeat);
 assert.deepEqual(standings(after),standings(before))
}
async function launch(intro,watcher=0){
 const start=await practice(intro);
 assert.equal(start.phase,'intro');
 assert.equal(start.until-clock,4000);
 assert(start.warmup?.id&&start.warmup.ends>start.until);
 assert.deepEqual(start.practicing,[]);
 assert(!start.people.some(p=>p.ready));
 unchanged(intro,start);
 clock=start.until-1;
 const last=await call(watcher);
 assert.equal(last.phase,'intro');
 assert.deepEqual(last.warmup,start.warmup);
 clock++;
 const game=await call(watcher);
 assert.notEqual(game.phase,'intro');
 assert.deepEqual(game.warmup,start.warmup);
 unchanged(intro,game);
 return game
}
// Make at least one real controller input on each type of board. Confirm
// that the other screen receives it, without ever revealing a private card.
async function exercise(s){
 const g=s.game,j=[21,26].includes(g)?s.lead+1:1;
 const q=await call(j);
 assert.equal(q.me,j-1);
 assert.equal(q.phase,s.phase);
 assert.deepEqual(q.warmup,s.warmup);
 assert(q.screenOn);
 const event={...turn(s),warmupId:s.warmup.id};
 if(s.world){
  clock+=250;
  await call(j,'drive',{...event,seq:1,vector:[1,0],skill:'skill'});
  const tv=await call(0);
  assert.equal(tv.world.b[j-1].seq,1,'Practice drive on '+g)
 }else if(s.quick){
  clock=g===45?s.quick.hurdles[0]-200:s.quick.open+200;
  const key=C.taps.expected(s.quick,s.start[0]);
  await call(1,'taps',{...event,batch:[[1,key,clock]]});
  assert.equal((await call(0)).start[0].seq,1)
 }else{
  clock=q.jet?q.jet.red-300:clock+800;
  const value={team:q.jet?{body:2,boost:1,at:clock}:0,aim:[.8,0],draw:[10050,105,5400,5001],write:'Rehearsal text only',duel:0}[s.phase];
  assert.notEqual(value,undefined);
  await call(j,'move',{...event,value});
  const tv=await call(0);
  assert(!JSON.stringify(tv).includes('Rehearsal text only'));
  if(q.card?.tip)assert(!JSON.stringify(tv).includes(q.card.tip));
  if(q.jet)assert.equal(tv.people[j-1].flight.at,clock);
  if(g===14)assert.equal(tv.duel.tiles[0],0);
  else if(g===21||g===26)assert.equal(tv.duel.stage,g===21?'seek':'dodge');
  else assert(tv.people[j-1].ready)
 }
}
assert.equal(C.menu.length,51);
for(const game of C.menu){
 await room(4);
 const intro=await pick(game);
 const first=await launch(intro);
 await exercise(first);
 clock=first.warmup.ends;
 const second=await call(0);
 assert.equal(second.phase,'intro');
 assert(!second.warmup);
 assert(!second.people.some(p=>p.ready));
 assert.equal(second.lead,intro.lead);
 assert.deepEqual(second.pairs,intro.pairs);
 unchanged(intro,second);
 const replay=await launch(second);
 assert.notEqual(replay.warmup.id,first.warmup.id);
 await call(1,'startScoring',{id:first.warmup.id},409);
 const start=await call(1,'startScoring',{id:replay.warmup.id});
 assert(!start.warmup);
 assert.equal(start.phase,'intro');
 assert.equal(start.until-clock,5000);
 unchanged(intro,start);
 clock=start.until;
 const scored=await call(0);
 assert(!scored.warmup);
 assert.equal(scored.phase,first.phase);
 assert(!scored.people.some(p=>p.ready));
 assert(!JSON.stringify(scored).includes('Rehearsal text only'));
 assert(scored.start?.every(p=>!p.score&&!p.seq)??scored.world.b.every(p=>!p.seq));
 unchanged(intro,scored)
}
console.log('All 51 couch games passed shared countdown, phone input, TV feedback, replay, privacy and reset checks.');

// Starting together clears private holds and ready votes. Only the current
// host can switch to live scoring. Superseded phone requests do nothing.
{
 await room(4);
 const intro=await pick(40);
 await call(0,'groupPractice',turn(intro),403);
 await call(2,'groupPractice',turn(intro),403);
 await call(1,'groupPractice',{phase:'intro',turn:intro.turn-1},409);
 await call(3,'move',{...turn(intro),value:true});
 await call(2,'practice',turn(intro));
 clock=intro.until+1;
 const shared=await launch(intro);
 await call(1,'groupPractice',turn(intro),409);
 await call(2,'practice',turn(intro),409);
 await call(2,'drive',{...turn(shared),seq:1,vector:[1,0]},409);
 const id=shared.warmup.id;
 await call(0,'startScoring',{id},403);
 await call(2,'startScoring',{id},403);
 const back=await call(3,'join');
 assert.equal(back.me,2);
 assert.deepEqual(back.warmup,shared.warmup);
 await call(1,'leave');
 assert.equal((await call(2)).host,true);
 const live=await call(2,'startScoring',{id});
 assert(live.people[0].left);
 assert.equal(live.me,1);
 assert.equal(live.until-clock,5000);
 await call(2,'startScoring',{id},409);
 await call(2,'groupPractice',turn(live),409);
 clock=live.until;
 const tv=await call(0);
 assert.equal(tv.phase,'action');
 assert(tv.world.b[0].left);
 assert.equal((await call(2)).host,true);
 await call(2,'drive',{...turn(tv),seq:1,vector:[1,0],warmupId:id},409);
 assert(!(await call(0)).world.b[1].seq)
}
// Bubble Bump reuses launch number one. Even with an identical turn and
// phase, a delayed practice swipe must never lock a real shot.
{
 await room(2);
 const warm=await launch(await pick(1));
 const id=warm.warmup.id;
 const shot={...turn(warm),warmupId:id,value:[.61,.23]};
 await call(1,'move',shot);
 await call(2,'move',shot);
 assert.equal((await call(0)).phase,'run');
 const ready=await call(1,'startScoring',{id});
 clock=ready.until;
 const live=await call(0);
 assert.deepEqual(turn(warm),turn(live));
 await call(1,'move',shot,409);
 assert(!(await call(0)).people[0].ready);
 assert((await call(1,'move',{...turn(live),value:[.1,.8]})).people[0].ready)
}
// Score a real round first. Practice cannot move the playlist, score, or
// crew selection. Compare a second TV, a returning controller and a remote room.
for(const [mode,n] of [['remote',3],['couch',5],['hybrid',12]]){
 await room(n,mode);
 const watcher=mode==='remote'?2:0;
 if(mode==='hybrid'){
  const {pin}=await call(1,'screenPin');
  await call(13,'connectScreen',{pin});
  await call(n,'viewScreen',{screenId:2})
 }
 const first=await call(1,'series',{mode:'instant'});
 clock=first.until;
 const mole=await call(watcher);
 clock=mole.quick.open+100;
 await call(2,'taps',{turn:mole.turn,batch:[[1,mole.quick.deck[0],clock]]});
 clock=mole.until;
 const result=await call(1);
 assert.equal(result.phase,'break');
 assert.equal(result.people[1].total,10);
 for(let j=2;j<=n;j++)await call(j);
 clock=result.until;
 const next=await call(1);
 assert.equal(next.game,15);
 const warm=await launch(next,watcher);
 const id=warm.warmup.id;
 if(mode==='hybrid'){
  assert.deepEqual((await call(13)).warmup,warm.warmup);
  const remote=await call(n);
  assert(remote.screenOn&&remote.screenId===2);
  await call(13,'leave');
  assert.equal((await call(n)).screenOn,false)
 }
 clock=warm.quick.open+300;
 const tapped=await call(1,'taps',{warmupId:id,turn:warm.turn,batch:[[1,C.taps.expected(warm.quick,warm.start[0]),clock]]});
 assert(tapped.start[0].score>0);
 assert.deepEqual((await call(watcher)).start,tapped.start);
 clock=warm.warmup.ends;
 const back=await call(1);
 assert.equal(back.phase,'intro');
 assert(back.warmed);
 unchanged(next,back);
 clock=back.until;
 const actual=await call(1);
 unchanged(next,actual);
 await call(1,'taps',{warmupId:id,turn:actual.turn,batch:[[1,C.taps.expected(actual.quick,actual.start[0]),clock]]},409);
 assert((await call(1)).start.every(p=>!p.score&&!p.seq));
 clock=actual.until;
 const end=await call(1);
 assert.equal(end.phase,'break');
 assert.equal(end.series.round,2);
 assert.equal(end.people[1].total,10);
 assert(end.people.every(p=>p.earned===0))
}
// A leisurely drawing still reaches the shared race and three boosts.
{
 await room(3);
 const draw=await launch(await pick(18));
 const warmupId=draw.warmup.id;
 clock+=500;
 await call(2,'move',{...turn(draw),warmupId,value:[10050,105,5400,5001]});
 clock=draw.until;
 const bet=await call(1);
 assert.equal(bet.phase,'bet');
 await call(1,'move',{...turn(bet),warmupId,value:0});
 clock=bet.until;
 const race=await call(0);
 assert.equal(race.phase,'race');
 assert(race.until<draw.warmup.ends);
 for(const dt of [1000,2800,4600]){
  clock=race.since+dt;
  await call(1,'emote',{...turn(race),warmupId,value:2})
 }
 assert.equal((await call(0)).cheers[0],3);
 clock=race.since+C.sprintObstacle(0,0).open;
 const jumped=await call(1,'emote',{...turn(race),warmupId,value:3});
 assert.equal(jumped.jumps[0],1);
 assert.deepEqual((await call(0)).power,jumped.power);
 assert.equal(jumped.power[0],5.5);
 clock=race.until;
 const again=await call(0);
 assert.equal(again.phase,'intro');
 assert(!again.warmup);
 assert(!again.race);
 assert(again.people.every(p=>p.total===0));
 clock=again.until;
 const scored=await call(0);
 assert.equal(scored.phase,'draw');
 assert.equal(scored.until-clock,33000);
}
// Ends reached by play rather than a timeout take the same unscored path.
// An old private answer or reaction cannot cross to a new briefing.
{
 await room(3);
 const warm=await launch(await pick(22));
 const warmupId=warm.warmup.id;
 for(const j of [1,2,3])await call(j,'move',{...turn(warm),warmupId,value:[12345,4240+j]});
 const vote=await call(1);
 assert.equal(vote.phase,'vote');
 for(const j of [1,2,3]){
  const phone=await call(j);
  const choice=phone.choices.findIndex(c=>!c.mine);
  await call(j,'move',{...turn(vote),warmupId,value:choice})
 }
 const reveal=await call(0);
 assert.equal(reveal.phase,'reveal');
 assert(reveal.until<warm.warmup.ends);
 clock=reveal.until;
 const again=await call(0);
 assert.equal(again.phase,'intro');
 assert(!again.warmup);
 assert(!JSON.stringify(again).includes('[12345,424'));
 await call(1,'emote',{...turn(reveal),warmupId,value:2},409);
 const second=await practice(again);
 await call(1,'freePlay',{game:second.game});
 const lobby=await call(0);
 assert.equal(lobby.phase,'lobby');
 assert(!lobby.warmup);
 await call(1,'startScoring',{id:second.warmup.id},409)
}
console.log('Group practice passed host transfer, stale inputs, two TVs, real standings, social completion and free play.');
db.close();
