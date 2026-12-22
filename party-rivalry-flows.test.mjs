// Four simulated controllers use the Worker and one persistent room. Compare
// each display and phone, including a guest who reconnects after the action.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
}}};
let now=Date.now();
Date.now=()=>now;
const turn=s=>({phase:s.phase,turn:s.turn,warmupId:s.warmup?.id});
const board=s=>[s.phase,s.game,s.turn,s.until,s.warmup,s.sidesBySeat,s.teamResult,s.quick,s.start,s.world];
async function play(partyMode){
 const tv=partyMode!=='remote',hybrid=partyMode==='hybrid';
 const phones=[0,1,2,3],screens=hybrid?[4,5]:tv?[4]:[],devices=[...phones,...screens];
 const keys=devices.map(()=>crypto.randomUUID()),ids=phones.map(()=>crypto.randomUUID());
 let code,away,where=partyMode;
 async function call(i,action='poll',params={},status=200){
  const body=JSON.stringify({action,code,key:keys[i],...params});
  const r=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
  const s=await r.json();
  assert.equal(r.status,status,where+' '+action+' '+s.error);
  if(status===200){
   assert.equal(s.me,i<4?i:-1,where+' seat');
   assert.equal(s.host,i===0,where+' host');
   assert.equal(s.waitingSeat,undefined)
  }
  return s
 }
 const profile=i=>({name:'P'+i,char:i,screenId:hybrid&&i>=2?2:1,directId:ids[i]});
 code=(await call(tv?4:0,'create',{tv,partyMode,...profile(0)})).code;
 if(tv)await call(0,'join',profile(0));
 if(hybrid)await call(5,'connectScreen',{pin:(await call(0,'screenPin')).pin});
 for(const i of phones.slice(1))await call(i,'join',profile(i));
 // Keep foreground leases alive even while jumping over long idle spans.
 async function advance(time){
  assert(time>=now,where+' clock');
  while(now+3500<time){
   now+=3500;
   for(const i of devices)if(i!==away)await call(i)
  }
  now=time
 }
 async function sync(time=now){
  await advance(time);
  const host=await call(0);
  for(const i of devices){
   if(i===away)continue;
   const s=i===0?host:await call(i);
   assert.deepEqual(board(s),board(host),where+' device '+i);
   assert.equal(s.screenOn,tv);
   if(!tv){
    assert.equal(s.direct.id,ids[i]);
    assert.deepEqual(s.direct.peers.map(p=>p.id),ids.filter((_,j)=>j!==i&&j!==away))
   }else if(i>=4)assert.deepEqual(s.link.peers.map(p=>p.seat),phones.filter(j=>!hybrid||profile(j).screenId===s.screenId))
  }
  return host
 }
 async function exercise(s){
  let stale;
  const at=t=>s.world.born+Math.round(1000*t);
  async function input(i,data){
   const action=s.quick?'taps':'drive',packet={...turn(s),...data};
   const first=await call(i,action,packet);
   if((first.start||first.world.b)[i].seq)stale??={i,action,packet};
   assert.deepEqual(board(await call(i,action,packet)),board(first),where+' duplicate');
   return first
  }
  const q=s.quick,a=s.world?.play;
  if(s.game===15){
   assert.equal(q.target,64);
   assert.equal(q.end-q.open,20000);
   const side=q.crews[0],mate=q.crews.findIndex((k,i)=>i&&k===side);
   // The first packet skips an event. Resend the missing prefix and
   // race to 63 planks per builder, then let the host contribute both.
   await advance(q.open+360);
   const gap=await input(0,{batch:[[2,0,now-180]]});
   assert.equal(gap.start[0].seq,0);
   for(let seq=1;seq<=63;seq+=3){
    if(seq>1)await advance(now+540);
    const batch=[[seq,0,now-360],[seq+1,0,now-180],[seq+2,0,now]];
    // Write concurrently so the second phone retries against the
    // first phone's revision. Both builders must keep their progress.
    await Promise.all([mate,0].map(i=>call(i,'taps',{...turn(s),batch})));
    if((seq+2)%15===0)await sync()
   }
   const near=await sync();
   assert.equal(near.start[mate].pos,63);
   assert.equal(near.start[0].pos,63);
   assert.equal(near.quick.crossings[side],null);
   await advance(now+300);
   await input(0,{batch:[[64,0,now-200],[65,0,now-100]]});
   assert.equal((await sync()).quick.crossings[side],now-100)
  }else if(s.game===45){
   const jump=async(i,k,seq)=>{
    const h=C.taps.cone(q,q.hurdles[k]),time=h.at-h.ideal;
    await advance(time+300);
    return input(i,{batch:[[seq,0,time]]})
   };
   await jump(0,2,1);
   const launch=await sync();
   assert(launch.start[0].sent&(1<<2));
   assert.equal(launch.start[0].score,3,'a centered launch awards +2 and the instant +1');
   assert.equal(C.taps.coneRival(launch.quick,0,2),1);
   // A perfect return gets a bonus. Let the next challenge pass
   // unanswered so the sender earns it instead.
   await jump(1,4,1);
   assert.equal((await sync(q.hurdles[4]+350)).quick.waves,0);
   const counter=await sync(q.hurdles[4]+500);
   assert.equal(counter.quick.waves,1);
   assert.equal(counter.start[1].boost,1);
   assert.equal(counter.start[0].boost,0);
   await jump(0,6,2);
   assert.equal((await sync()).start[0].score,6,'both launch points precede the second impact');
   const steal=await sync(q.hurdles[8]+500);
   assert.equal(steal.quick.waves,2);
   assert.equal(steal.start[0].boost,1);
   assert.equal(steal.start[1].boost,1);
   assert.deepEqual(steal.start.map(p=>p.score),[7,3,0,0])
  }else if(s.game===43){
   const bank=(i,pressedAt)=>input(i,{seq:1,vector:[1,0],skill:'skill',beat:a.round,pressedAt});
   const go=await sync(at(a.go));
   assert.equal(go.world.play.cue,1);
   await advance(at(a.go+.25));
   await bank(0,now-100);
   await advance(at(a.warn+.45));
   await bank(1,now-100);
   const banked=await sync();
   assert(banked.world.b[0].pick&&banked.world.b[1].pick);
   // A 200 ms trip across the burst still banks the original press.
   // A tap made after the pop cannot salvage a missed turn.
   await advance(at(a.end+.10));
   await bank(2,now-200);
   await advance(at(a.end+.30));
   if(s.warmup)await bank(3,now);
   const popped=await sync();
   assert.deepEqual(popped.world.b.map(p=>p.prize),[1,4,5,0]);
   assert.equal(popped.world.play.safe,3);
   assert.equal(popped.world.play.missed,1)
  }else if(s.game===30){
   assert(!a.flood);
   // The center stays clear of both gold rings during shower two.
   await input(0,{seq:1,vector:[0,-1]});
   await advance(now+600);
   await input(0,{seq:2,vector:[0,0]});
   const second=await sync(at(a.next)),wave=second.world.play.flood;
   assert.equal(Math.abs(wave.dir),1);
   const after=await sync(at(wave.end));
   assert.equal(after.world.b[0].floodHit,2);
   assert(wave.dir*after.world.b[0].x>0);
   await input(0,{seq:3,vector:[0,0],skill:'skill'});
   const splash=await sync(at(second.world.play.end));
   assert(splash.world.b[0].prize>=2,where+' recovery dash')
  }else{
   assert.equal(s.game,31);
   // Approach the lit tile on the bottom row from two different sides.
   const dx=a.types.indexOf(a.cue,6)-7,rival=dx>0?3:1;
   await input(0,{seq:1,vector:[dx,-.12]});
   await input(rival,{seq:1,vector:dx?[0,.56]:[.65,.76]});
   await advance(now+650);
   for(const i of [0,rival])await input(i,{seq:2,vector:[0,0]});
   const reordered=await input(0,{seq:1,vector:[-1,0]});
   assert.equal(reordered.world.b[0].mx,0,where+' delayed stick');
   await advance(at(a.drop+.10));
   await input(0,{seq:3,vector:[0,0],skill:'skill'});
   const dance=await sync(),p=dance.world.b[0];
   assert(p.locked&&p.pulse===dance.world.t);
   assert.equal(p.pulseX,p.x);
   assert.equal(p.pulseZ,p.z);
   // In practice the rival takes the hit. On the live beat they dance
   // inside the counter window, so the same wave misses.
   if(!s.warmup){
    await advance(now+100);
    await input(rival,{seq:3,vector:[0,0],skill:'skill'})
   }
   const other=(await sync(at(p.pulse+.15))).world.b[rival];
   if(s.warmup)assert(other.shoveUntil>p.pulse);
   else assert(other.locked&&!other.shoveUntil);
   const end=await sync(at(a.end));
   assert.equal(end.world.b[0].score,3)
  }
  return stale
 }
 for(const game of [15,30,31,43,45]){
  where=partyMode+' '+C.teams.title(game,4);
  const intro=await call(0,'start',{game,intro:true});
  const warm=await call(0,'groupPractice',turn(intro));
  const {i,action,packet}=await exercise(await sync(warm.until));
  const reset=await call(0,'startScoring',{id:warm.warmup.id});
  const live=await sync(reset.until);
  assert(!live.warmup);
  assert((live.start||live.world.b).every(p=>!p.seq&&!p.score));
  // The driver endpoint answers an expired practice movement with
  // the new board. A tap queue receives a signal to discard the batch.
  const late=await call(i,action,packet,action==='drive'?200:409);
  if(action==='taps')assert(late.roundChanged);
  else assert.deepEqual(board(late),board(live));
  assert.deepEqual(board(await call(0)),board(live),where+' expired practice');
  // One phone misses all the live effects. Its old session should
  // rejoin with the same seat, current score and Remote peer list.
  away=game===15?live.quick.crews.findIndex(k=>k!==live.quick.crews[0]):game===43?3:2;
  await call(away,'poll',{hidden:true,visibilityStamp:now});
  await exercise(live);
  const resumed=await call(away,'join',{visibilityStamp:now});
  away=undefined;
  const back=await sync();
  assert.deepEqual(board(resumed),board(back),where+' resume');
  const done=await sync(back.until);
  assert.equal(done.phase,'done',where);
  assert(done.start[0].score>0,where+' host score');
  if(game===15)assert.equal(done.teamResult.winner,live.sidesBySeat[0]);
  await call(0,'freePlay',{game})
 }
}
for(const mode of ['couch','remote','hybrid'])await play(mode);
db.close();
console.log('Five games passed shared practice, replay, rejoin and scoring on TV, Remote and paired Hybrid displays.');
