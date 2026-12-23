// One room/turn at a time. The room still decides order and scoring.
// Bound concurrent requests even when a browser stalls or loses packets.
(()=>{
 const C=globalThis.PartyCore;
 function create(){
  let reads=0,writes=0,readAt=-Infinity,writeAt=-Infinity,confirmedAt=-Infinity,latency=0;
  const active=s=>!!(s?.world||s?.quick||s?.duel);
  // Shared briefings and turn-based games also need a prompt handoff.
  // Only public readiness/phase changes travel in these room snapshots.
  const interactive=new Set(['intro','aim','team','write','draw','guess','vote','bet','reveal','race']);
  function waiting(s){
   return !active(s)&&!!s&&!s.waitingSeat&&(s.warmup||interactive.has(s.phase))&&
    (s.me<0&&s.people.length>1||s.screenOn||(s.availablePlayers??s.people.length)>1)
  }
  function turnGap(s){
   const large=s.people.length>8||s.screens?.length>4;
   const ms=s.me<0?(large?185:135):s.warmup||s.phase==='intro'||s.phase==='team'?(large?225:165):(large?270:205);
   return Math.max(ms,Math.ceil(latency*.72))
  }
  function shared(s){
   return active(s)&&s.people.length>0&&(s.me<0||s.link?.hub&&s.link.peers.length>0)
  }
  // Space Remote reads from their start times so a single delayed
  // response cannot hold the next update back.
  // Avoid spending this budget on private practice, CPUs or menu screens.
  function remote(s){
   if(s?.partyMode!=='remote'||s.me<0||!active(s))return false;
   if(s.availablePlayers!=null)return s.availablePlayers>1;
   return s.people.some((p,i)=>i!==s.me&&!p.bot&&!p.left)
  }
  function sample(ms,driveStart){
   // An acknowledged drive already delivered a room snapshot. Count its
   // start toward the next poll, but never count a failed or pending write.
   if(Number.isFinite(driveStart))confirmedAt=Math.max(confirmedAt,driveStart);
   if(ms<=0||!Number.isFinite(ms))return;
   const value=Math.min(ms,800);
   latency=latency?latency*.8+value*.2:value
  }
  function timeout(s,action){
   // Restoring a seat or TV can overlap the first WebGL draw. Give
   // just this initial read time to finish on a cold browser.
   if(!s&&action==='poll')return 4200;
   // During group practice a missing command reply blocks polling on
   // this device. Recheck the room before its connection warning fires.
   if(action==='groupPractice'||action==='startScoring'||s?.warmup&&action==='move')
    return Math.round(Math.min(1900,Math.max(1050,latency*4+300)));
   // A single hung read must time out before the disconnect indicator.
   // Scored submissions retain their full delivery window.
   if(!active(s)&&action==='poll')return Math.round(Math.min(2400,Math.max(1100,latency*4+300)));
   if(!active(s)||!['drive','poll','taps'].includes(action))return 8500;
   const floor=action==='poll'?750:1100;
   return Math.round(Math.min(3200,Math.max(floor,4*latency+300)))
  }
  function stalled(){
   // Still give a genuinely slow connection a chance to recover.
   latency=Math.min(800,Math.max(250,latency*2))
  }
  function motionFallback(s){
   // Only spend extra reads on missing public movement. A recent drive
   // brings its own snapshot, including while the stick is held steady.
   return !s.directReady&&s.people.length<=8&&latency<180&&readAt>=writeAt+200&&
    Number.isInteger(s.world?.g)&&![38,41,43,59].includes(s.world.g)
  }
  // Time is measured between starts, not after each response. If a TV
  // read is late, one more can run while waiting for the previous reply.
  function gap(s){
   if(remote(s)){
    // Spread larger rooms out. At high RTT two overlapping reads suffice,
    // and timeouts automatically slow the cadence until the link recovers.
    const n=s.people.length;
    if(motionFallback(s))return Math.max(n>4?76:60,Math.ceil(latency*.5));
    const floor=n>8?100:n>4?86:76;
    return Math.max(floor,Math.ceil(latency*.54))
   }
   const screens=s.screens?.length||1;
   return Math.max(screens>4?105:screens>1?78:56,Math.min(360,latency*.6))
  }
  function delay(s,now,normal){
   if(waiting(s)){
    const interval=turnGap(s);
    return Math.min(normal,readAt===-Infinity?interval:Math.max(25,interval-(now-readAt)))
   }
   const online=remote(s);
   if(!shared(s)&&!online)return normal;
   // A continuously dragged stick sends every 65 ms. Give that next
   // update a chance to replace a redundant poll on low-latency links.
   // When both slots were busy, resume an overdue fallback read as
   // soon as one clears. The start interval still applies.
   const minimum=online&&motionFallback(s)?1:8;
   return Math.max(minimum,gap(s)-(now-readAt),70-(now-confirmedAt))
  }
  function blocked(s,now,refresh=false){
   const pipeline=shared(s)||remote(s);
   // Precision controllers and phones mirroring a TV also get one
   // reserve slot. A stalled snapshot must not freeze the controls.
   if(reads>=(pipeline||waiting(s)||active(s)&&s.screenOn?2:1))return 35;
   const since=now-readAt;
   if(pipeline&&since<gap(s)-1)return Math.ceil(gap(s)-since);
   // Drive replies carry the whole room too. Don't wait forever if those
   // requests stall, even while a player continues dragging the stick.
   if(!refresh&&writes&&now-writeAt<95)return Math.max(12,95-(now-writeAt));
   return 0
  }
  function begin(write,now){
   if(write){writes++;writeAt=now}
   else{reads++;readAt=now}
  }
  function end(write){if(write)writes--;else reads--}
  function nextRead(s){
   // One reserve read for a delayed turn or an early host start. A timely
   // response replaces this timer with the normal schedule.
   if(waiting(s))return Math.max(2*turnGap(s),Math.ceil(1.4*latency));
   if(!active(s))return 0;
   if(remote(s))return gap(s);
   return shared(s)?Math.max(90,gap(s)):Math.max(150,latency*1.4)
  }
  function drive(prev,v,held,skill,elapsed,solo){
   const stop=!v[0]&&!v[1],sharp=turn(prev,v);
   if(stop&&held&&!skill)return null;
   const edge=skill||stop||!prev[0]&&!prev[1]||sharp;
   const delay=edge||solo&&!held?0:(held?240:65)-elapsed;
   if(delay>0)return delay;
   // Reserve the last slot for releases and buttons. They can overtake
   // older directions safely because the worker compares sequence numbers.
   if(!solo&&writes>=(stop||skill?4:edge?3:2))return null;
   return 0
  }
  return {sample,stalled,timeout,delay,blocked,begin,end,nextRead,drive,awaitingRoom:false}
 }
 function turn(a,b){
  const old=Math.hypot(...a),next=Math.hypot(...b);
  if(next<=.2)return false;
  // A short initial sample can otherwise occupy the next 65ms while
  // the thumb is already at running speed. Prioritize one such ramp.
  if(old<.32&&next>=.72)return true;
  if(old>.2&&a[0]*b[0]+a[1]*b[1]<=0)return true;
  // Turning left while still pushing forward can have a positive dot
  // product. Recognize deliberate axis changes, but ignore center jitter.
  return a.some((v,i)=>v*b[i]<0&&Math.abs(v-b[i])>=.65&&Math.abs(b[i])>=.32)
 }
 // Every batch includes the unacknowledged prefix. A new press can go
 // around one slow request without scoring a previous press a second time.
 function taps({time,send,active,reply}){
  const inFlight=new Set();
  let next=0,timer;
  function dispatch(){
   clearTimeout(timer);
   const events=active();
   if(!events?.length||inFlight.size>=2)return;
   const batch=events.slice(0,24),last=batch.at(-1)[0];
   if([...inFlight].some(b=>b.last>=last))return;
   const start=time();
   if(next>start){timer=setTimeout(dispatch,next-start);return}
   const ticket={last};inFlight.add(ticket);next=start+75;
   send(batch).then(s=>{
    if(!active())return;
    if(inFlight.size===1)next=time();
    reply(s,time()-start)
   },()=>{
    next=Math.max(next,time()+75)
   }).finally(()=>{
    inFlight.delete(ticket);
    if(active()?.length)dispatch()
   })
  }
  return dispatch
 }
 C.traffic={create,turn,taps}
})();
