// A controller can still be dragging when the practice clock reaches zero.
// Exercise the room without a TV or a separate poll to advance its phase.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {api} from './worker/server.mjs';

const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const keys=Array.from({length:4},()=>crypto.randomUUID());
let code,clock=Date.now();
Date.now=()=>clock;
async function call(i,action='poll',data={},expected=200){
 const res=await api(new Request('https://example.com/api/party',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({key:keys[i],action,code,...data})
 }),env);
 const raw=await res.text(),result=JSON.parse(raw);
 assert.equal(res.status,expected,action+' '+result.error);
 assert(!keys.some(key=>raw.includes(key)));
 return result
}
const phase=s=>({phase:s.phase,turn:s.turn});
async function begin(mode,game=44,n=2){
 code=(await call(0,'create',{partyMode:mode,name:'Mel',char:16})).code;
 for(let j=1;j<n;j++)await call(j,'join',{name:'Guest'+j,char:j+1});
 const intro=await call(0,'start',{game,intro:true});
 const countdown=await call(0,'groupPractice',phase(intro));
 clock=countdown.until;
 const live=await call(0);
 assert.equal(live.phase,'action');
 assert.equal(live.screenOn,false);
 return live
}
function drive(s,seq){
 return {...phase(s),warmupId:s.warmup.id,vector:[0,.37],seq,skill:seq===1?'skill':'',
  ...(s.game===44?{brush:[[clock,.37]]}:{})}
}
function back(s,n=2){
 assert.equal(s.phase,'intro');assert(s.warmed);assert(!s.warmup);
 assert.equal(s.people.filter(p=>!p.bot).length,n);
 assert(s.people.every(p=>!p.total&&!p.ready));
 const fresh=JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
 assert.equal(fresh.turn,s.turn);assert(fresh.world.b.every(p=>!p.seq))
}
for(const mode of ['couch','hybrid','remote']){
 const s=await begin(mode);
 // Each phone sends real ink before releasing its finger across the boundary.
 clock=s.warmup.ends-500;
 for(let i=0;i<2;i++)await call(i,'drive',drive(s,1));
 clock=s.warmup.ends-1;
 for(let i=0;i<2;i++){
  const frame=await call(i,'drive',drive(s,2));
  assert.equal(frame.world.b[i].seq,2);
  assert(frame.world.b[i].paint.length)
 }
 clock++;
 const packet=drive(s,3);
 const arrivals=await Promise.all([call(0,'drive',packet),call(1,'drive',packet)]);
 for(const [i,r] of arrivals.entries()){
  back(r);assert.equal(r.me,i);
  assert.equal(r.until,clock+13000);
  assert.equal(r.turn,arrivals[0].turn)
 }
 // The first late packet must persist exactly one transition. Repeats cannot
 // extend the briefing, dirty a fresh board or apply ink to the scored game.
 clock+=700;
 const repeat=await call(0,'drive',packet);
 back(repeat);assert.equal(repeat.until,arrivals[0].until);
 clock=repeat.until;
 const scoring=await call(0,'drive',packet);
 assert.equal(scoring.phase,'action');assert(!scoring.warmup);
 assert(scoring.world.b.every(p=>!p.seq&&!p.paint&&!p.score));
 await call(0,'drive',{...packet,turn:scoring.turn},409);
 await call(0,'drive',{...packet,warmupId:'invalid'},409);
 const clean=await call(0,'drive',{...phase(scoring),seq:1,vector:[0,-.5],skill:'skill'});
 assert.equal(clean.world.b[0].seq,1);
 assert(!clean.world.b[1].seq)
}
// Repeat the same handoff for all real-time arenas. The host can also
// end practice early while a teammate's button is still in flight.
for(const game of C.menu.filter(g=>C.live.includes(g))){
 const s=await begin('couch',game,4);
 const packet=drive(s,1);
 clock=s.warmup.ends;
 const brief=await call(1,'drive',packet);
 back(brief,4);
 const replay=await call(0,'groupPractice',phase(brief));
 clock=replay.until;
 const again=await call(1,'drive',packet);
 assert.equal(again.warmup.id,replay.warmup.id);
 assert(!again.world.b[1].seq);
 const play=await call(0,'startScoring',{id:again.warmup.id});
 const last=await call(1,'drive',drive(again,2));
 back(last,4);assert.equal(last.until,play.until)
}
db.close();
console.log('Verified practice cutoff, simultaneous brush inputs, replay and early scoring without a polling spectator.');
