// Both TVs and all four phones must reach the same scored game. Use real
// browser input queues and Worker snapshots, with a simulated 60 ms each way.
// No browser rendering, private peer channel or wall-clock sleeps are needed.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
import './public/party-traffic.js';
import './public/party-motion.js';
const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const sqls=new Map(),env={DB:{prepare(sql){
 if(!sqls.has(sql))sqls.set(sql,db.prepare(sql));
 const q=sqls.get(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const source=readFileSync('public/party.js','utf8');
function part(a,b){
 const start=source.indexOf(a),end=source.indexOf(b,start);
 assert(start>=0&&end>start,a);return source.slice(start,end)
}
const client=Function('C','first','key','setTimeout','clearTimeout','fetch','observe','toast',`
 const code=first.code,document={hidden:false},trial=null,solo=null,now=Date.now,dialog={open:false},$=()=>null;
 const screenLink={offline:()=>toast('offline')},padOnly=()=>true,feedback=null;
 let state,epoch=0,command=false,seq=0,attempt=0,timer,driveTimer,traffic=C.traffic.create();
 let axis=[0,0],sentAxis=axis,lastAxis='0,0',lastSent=0,pending=[],localMoves={},raceQueue,locked;
 ${part('let visibilityStamp=', '// Keep the local queue')}
 ${part('function analogSpotlight(', 'function resetStick(')}
 ${part('function projectTaps(', 'function clearInput(')}
 function sync(r,roundTrip=0){
  if(!r.warmup){
   if(state)observe(r);
   state=null;epoch++;clearTimeout(timer);clearTimeout(driveTimer);raceQueue=null;return
  }
  if(state&&(r.revision<state.revision||r.revision===state.revision&&r.now<state.now)){schedule(35);return}
  if(state&&r.turn!==state.turn){epoch++;traffic=C.traffic.create();clearTimeout(driveTimer);pending=[];axis=[0,0]}
  ${part(' state=r;\n if(!trial)feedback', ' const groupReveal=')}
  ${part(' const left=Math.min(r.until,','function actionMove(')}
 sync(first);
 return {
  advance(){if(state?.warmup)send('startScoring',{id:state.warmup.id})},
  apply(beats,once){
   if(!state?.warmup||state.me<0)return;
   const s=state;
   if(s.world){
    if(s.game===38){
     if(!once)return;
     localMoves.putt={at:s.world.t,seen:s.world.t,aimX:.1};pending.push('skill')
    }else if(s.game===41||s.game===43){
     if(!once)return;
     pending.push({skill:'skill',vector:[1,0],beat:C.festival.buttonKey(s.world,s.me),pressedAt:now()})
    }else{
     axis=[0,Math.round(80*Math.sin(.5+beats*.09))/100];
     if(s.game===44)localMoves.brush=[[now(),axis[1]]];
     if(once)pending.push('skill')
    }
    queueDrive()
   }else if(s.quick){
    const key=C.taps.expected(s.quick,projectTaps(s));
    if(Number.isInteger(key))pressTile(key)
   }else if(once){
    const value={duel:0,team:s.jet?(now()>=s.jet.open&&now()<s.jet.red?{body:2,boost:1,at:now()}:undefined):0,aim:[.8,0],draw:[10050,105,5400,5001],write:'Private practice text'}[s.phase];
    if(value!==undefined)send('move',{phase:s.phase,turn:s.turn,value})
   }
  }
 }
`);
const phones=[0,1,2,3],viewers=[4,5],ids=[...phones,...viewers];
const keys=ids.map(()=>crypto.randomUUID());
const server=body=>api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
let code,clock=1790000000000;
Date.now=()=>clock;
async function call(i,action='poll',payload={}){
 const res=await server(JSON.stringify({code,action,key:keys[i],...payload})),s=await res.json();
 assert.equal(res.status,200,action+' '+s.error);return s
}
const real=()=>JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
async function examine(game,early,loss){
 clock+=60000;
 code=(await call(4,'create',{tv:true,partyMode:'hybrid'})).code;
 for(const i of phones)await call(i,'join',{screenId:1,char:i});
 await call(5,'connectScreen',{pin:(await call(0,'screenPin')).pin});
 for(const i of [1,3])await call(i,'viewScreen',{screenId:2});
 const intro=await call(0,'start',{game,intro:true});
 const warm=await call(0,'groupPractice',{phase:intro.phase,turn:intro.turn});
 clock=warm.until;
 const live=await call(0);
 let cutoff=early?Math.max(clock+1800,(live.quick?.open??live.jet?.open??0)+900):warm.warmup.ends;
 // Sync to an early survival finish too. With idle players each rope
 // round ends on its first sweep, before the general practice timeout.
 if(!early&&game===47){
  const probe=structuredClone(real());
  for(let at=clock+50;at<=cutoff;at+=50){
   C.update(probe,at);
   if(!probe.warmup){cutoff=at;break}
  }
  assert(cutoff<warm.warmup.ends)
 }
 // Keep the lease alive with sparse reads until the handoff window. A game
 // can finish via an earlier reveal or a new phase in the middle of practice.
 while(clock<cutoff-620){
  let at=Math.min(cutoff-620,clock+3100);
  const room=real();
  if(!early&&room.until>clock&&room.until<cutoff&&room.until<=at+620){
   const after=structuredClone(room);C.update(after,room.until);
   if(!after.warmup){
    cutoff=Math.min(cutoff,room.until);at=Math.max(clock,cutoff-620)
   }
  }
  if(at===clock)break;
  clock=at;for(const i of ids)await call(i)
 }
 const start=clock,events=new Set(),transitions=new Map(),errors=[],calls=[],retired=new Set();
 const later=(fn,ms=0)=>{const job={fn,time:clock+Math.max(0,Math.round(ms))};events.add(job);return job};
 const delay=()=>new Promise(done=>later(done,60));
 const clients=[];
 for(const i of ids){
  const first=await call(i);
  assert(first.warmup,game+': already finished');
  if(viewers.includes(i))assert(first.me<0&&first.card===null);
  let stalled=false;
  const mockFetch=async(url,{body})=>{
   const req=JSON.parse(body);
   calls.push([i,req.action,clock-cutoff]);
   if(req.action==='taps'&&retired.has(i))errors.push('Retried expired taps on '+game);
   // Losing a reply after commit and losing the original request must
   // never automatically submit Play now twice.
   if(i===0&&loss&&!stalled&&req.action==='startScoring'){
    stalled=true;
    const timeout=C.traffic.create().timeout(first,req.action);
    if(loss==='response'){await delay();await server(body)}
    await new Promise(done=>later(done,timeout-(loss==='response'?60:0)));
    throw new DOMException('Play now timed out','TimeoutError')
   }
   // One screen misses its first read. The other screen is unaffected.
   if(i===5&&!early&&req.action==='poll'&&!stalled){
    stalled=true;
    await new Promise(done=>later(done,C.traffic.create().timeout(first,'poll')));
    throw new DOMException('TV read timed out','TimeoutError')
   }
   await delay();
   const res=await server(body);
   await delay();
   if(res.status===409&&req.action==='taps')retired.add(i);
   return res
  };
  const observe=r=>{transitions.set(i,{at:clock-cutoff,r})};
  clients[i]=client(C,first,keys[i],later,k=>events.delete(k),mockFetch,observe,m=>errors.push([i,m,clock-cutoff]))
 }
 // In one run Play now cuts practice short. In the other it crosses
 // the deadline and the expired command must quietly fetch the briefing.
 later(()=>clients[0].advance(),cutoff-clock-(early?75:5));
 if(loss==='request'){
  // Only the host can issue a new command after seeing the retry notice.
  later(()=>{
   assert.equal(errors.length,1);assert.equal(errors[0][0],0);
   assert.match(errors[0][1],/retry/i);errors.length=0;
   clients[0].advance()
  },cutoff-clock+1430)
 }
 for(const i of phones){
  if(loss==='request'||early&&i===0&&!(loss==='response'&&live.quick))continue;
  const held=live.quick||live.world&&![38,41,43,59].includes(game);
  const first=held?0:cutoff-clock-5;
  for(let t=first;t<cutoff-start+550;t+=16)later(()=>clients[i].apply(t/16,t===first),t)
 }
 while(events.size){
  const job=[...events].sort((a,b)=>a.time-b.time)[0];
  if(job.time>cutoff+3800)break;
  clock=job.time;events.delete(job);job.fn();
  await new Promise(done=>setImmediate(done))
 }
 const rows=[...transitions.values()],where=C.teams.title(game,4)+(early?' Play now':' expired');
 assert.equal(rows.length,ids.length,where);
 assert.deepEqual(errors,[],where);
 assert(rows.every(v=>v.at<=(loss?2200:500)),where+' was slow to recover');
 assert.equal(calls.filter(([,action])=>action==='startScoring').length,loss==='request'?2:1,where);
 if(early&&!loss)assert(calls.some(([,action])=>['move','taps','drive'].includes(action)),where+' had no inputs');
 assert(rows.every(({r})=>r.turn===rows[0].r.turn&&r.phase==='intro'&&r.warmed&&!r.warmup&&r.people.every(p=>!p.total)));
 assert(rows.every(({r})=>r.screenOn&&r.screens.length===2));
 for(const i of viewers){const r=transitions.get(i).r;assert.equal(r.me,-1);assert.equal(r.card,null)}
 clock=rows[0].r.until;
 for(const i of ids){
  const scored=await call(i);
  assert(!scored.warmup&&!scored.people.some(p=>p.ready));
  assert.equal(scored.phase,live.phase);assert(!scored.world?.b.some(b=>b.seq));
  assert(!JSON.stringify(scored).includes('Private practice text'))
 }
}
assert.equal(C.menu.length,51);
for(const game of C.menu)for(const early of [false,true])await examine(game,early);
await examine(44,true,'response');
// The host may be getting a tap acknowledgment as Play now is pressed.
await examine(27,true,'response');
// Bumper Blitz changes from pick to dodge while the first request is lost.
// A new stage within the same practice must not count as a host confirmation.
await examine(26,true,'request');
db.close();
console.log('All 51 games reached the scored round with delayed controls, two TVs, manual Play now and natural practice expiry.');
