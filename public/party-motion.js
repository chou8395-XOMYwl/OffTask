// Run the room's fixed steps ahead of the last reply, interpolating between
// them at display rate. Only motion and local cues go to the renderer. The real
// room remains the sole source of scores, pickups, hits and portal votes.
(()=>{
 const C=globalThis.PartyCore, STEP=50, RUN=6.75;
 const steering=g=>g>=0&&![38,41,43,44].includes(g);
 function fork(w){
  const copy={...w,seed:w.g>=46?w.seed:0,items:w.items.map(a=>({...a})),
   b:w.b.map(p=>({...p})),gone:[...w.gone],fx:[...w.fx]};
  // Never let predicted hits, serves, or arena timers change an authoritative snapshot.
  if(w.play)copy.play=JSON.parse(JSON.stringify(w.play));
  return copy
 }
 const movesOnPress=g=>g!==55&&g!==56&&g!==57;
 function forecast(s,received,lead,inputs,branch){
  const w=s.world,me=s.me;
  // Only real steering gets a between-tick preview. Precision games have
  // their own controls and the plaza handles falls and releases separately.
  const steer=steering(w.g);
  const contacts=!branch&&me>=0&&w.b.length>1&&movesOnPress(w.g)&&C.directional(w.g);
  let copy=fork(branch?.copy||w),base=branch?.base&&fork(branch.base),peers;
  const sim={people:s.people,world:copy};
  const age=Math.min(STEP-1,Math.max(0,s.now-w.at));
  let cursor=branch?.cursor??received-lead-age,until=branch?.until??cursor;
  let from=branch?branch.from.map(p=>({...p})):w.b,nextInput=branch?.nextInput??0;
  function apply(world,a){
   const i=a.seat??me,g=world.g;
   // The phone can preview a dash, but a predicted blast must never
   // move a rival. Keep non-movement actions in the pose layer only.
   const press=!branch&&a.skill==='skill'&&movesOnPress(g);
   const p=world.b[i],stamp=p?.stamp;
   C.drive(world,i,a.vector,press?'skill':null,a.pressedAt==null?undefined:a.pressedAt-world.born,a.button);
   if(!press||!p||p.stamp===stamp)return;
   if(g===52)p.fire=false;
   if(g===54&&world.play.owner>=0)world.play.available=Math.max(world.play.available,p.diveUntil);
   if(g===60)p.swiped=true
  }
  function advance(){
   sim.world=copy;
   C.tick(sim,copy.at+STEP)
  }
  // The end of a 50 ms tick is usually predicted before the stick moves.
  // Re-run that one tick with all new phone and TV directions together,
  // using the same inertia, clipping, assists and knockback as the room.
  function steerNow(target){
   if(!base||nextInput>=inputs.length||inputs[nextInput].at>=until||inputs[nextInput].at>target)return;
   const change=[];
   while(nextInput<inputs.length&&inputs[nextInput].at<until&&inputs[nextInput].at<=target){
    const a=inputs[nextInput++];
    change[a.seat??me]??=a.at;
    apply(base,a)
   }
   const old=copy;
   copy=fork(base);
   advance();
   // Keep travel already shown. Only the remainder of this tick uses
   // the new direction, even for a curved swipe on every display frame.
   for(let i=0;i<from.length;i++){
    const origin=base.b[i],p=copy.b[i],start=from[i];
    if(p.left||p.out||p.hit||p.dizzy||p.shoveUntil>copy.t)continue;
    const f=change[i]===undefined?0:Math.max(0,(change[i]-cursor)/STEP);
    for(const k of ['x','z']){
     const delta=p[k]-origin[k];
     if(Math.abs(delta)>1)continue; // Keep respawns as cuts.
     start[k]+=(old.b[i][k]-start[k]-delta)*f;
     p[k]=start[k]+delta
    }
   }
  }
  return function sample(time){
   const target=Math.min(received+850,time);
   // One local strike can move several bodies, even a few ticks later.
   // At the first pending skill, keep a steering-only path for all peers.
   // Fork the current tick so turns already shown never have to replay.
   if(contacts&&!peers)for(let j=nextInput;j<inputs.length&&inputs[j].at<=target;j++){
    if(inputs[j].skill!=='skill')continue;
    peers=forecast(s,received,lead,inputs,{copy,base,cursor,until,from,nextInput});
    break
   }
   // A parked room may not have ticked for a while. Never spend a new
   // input on time that elapsed before the player touched the screen.
   if(steer)steerNow(target);
   while(until<=target){
    cursor=until;until+=STEP;
    from=copy.b.map(p=>({x:p.x,z:p.z,fall:p.fall,shield:p.shield,stageY:p.stageY}));
    if(copy.g===51)for(const [i,p] of copy.b.entries()){
     from[i].yaw=p.yaw??0;from[i].slide=p.slide??0
    }
    // Keep the phone's gold target on the same frame as its kart, even
    // when a reply crosses a gate. The room still awards every point.
    if(copy.g===13&&copy.b[me]){
     const {next,skipGate,wait,started}=copy.b[me];
     from[me].cue={next,skipGate,wait,started}
    }
    // Only the currently visible tick can receive another live input.
    // Replay complete ticks from a delayed reply in place.
    const open=steer&&until>target;
    const cutoff=open?cursor:cursor+STEP/2;
    while(nextInput<inputs.length&&inputs[nextInput].at<=cutoff)apply(copy,inputs[nextInput++]);
    if(open){base=copy;copy=fork(base)}
    advance();
    if(open)steerNow(target)
   }
   const mix=Math.max(0,Math.min(1,(target-cursor)/STEP));
   const others=peers?.(time);
   return copy.b.map((p,i)=>{
    if(others&&i!==me)return others[i];
    const a=from[i];
    if(copy.g===49&&(copy.play.round!==w.play.round||copy.play.mode!==w.play.mode)){
     // Wait for the room to switch scenes together, especially when a
     // late build input would be interpreted as a jump on the new course.
     const {x,z,vx,vz}=w.b[i];return {x,z,vx,vz}
    }
    if(copy.g<0){
     // Respawning is a cut to a landing, never a flight across the board.
     if(a.fall&&!p.fall)return {x:p.x,z:p.z,vx:0,vz:0,fall:0,shield:p.shield,air:0};
     const timer=k=>p[k]&&a[k]?a[k]+(p[k]-a[k])*mix:p[k]||0;
     return {x:a.x+(p.x-a.x)*mix,z:a.z+(p.z-a.z)*mix,vx:p.vx,vz:p.vz,air:p.air,fall:timer('fall'),shield:timer('shield')}
    }
    if(Math.abs(p.x-a.x)>3||Math.abs(p.z-a.z)>3)return {x:p.x,z:p.z,vx:p.vx,vz:p.vz};
    const pose={x:a.x+(p.x-a.x)*mix,z:a.z+(p.z-a.z)*mix,vx:p.vx,vz:p.vz,theta:p.theta,air:p.air,boost:p.boost};
    // Steering, tire sparks and the direction of a slide can respond
    // instantly. Distance, item ownership and finish order stay official.
    if(copy.g===51&&w.b[i].finishMs==null){
     pose.yaw=a.yaw+(p.yaw-a.yaw)*mix;
     pose.slide=a.slide+(p.slide-a.slide)*mix;
     for(const k of ['driftAt','drift','tier','charge','held','nextDrift','turnDir','drafting','flipFor','flipAt'])pose[k]=p[k]
    }
    // Bank the board with the stick on the first frame. The room
    // still decides whether this rider caught the wave.
    if(copy.g===56&&w.b[i].finishMs==null){
     pose.carve=p.carve;pose.stageRoll=p.stageRoll
    }
    // A predicted dash needs its own heading to keep the trail finite
    // before the room has reported the first dash of this round.
    if(copy.g===60&&pose.boost){
     pose.burstX=p.burstX;pose.burstZ=p.burstZ
    }
    if(copy.g===47){pose.leap=p.leap;pose.clearAt=p.clearAt}
    if(copy.g===50)pose.stageY=p.stageY;
    // Show Drop on the same press as takeoff, while the server settles
    // tile ownership, traps, finish order and the next course.
    if(copy.g===49)
     Object.assign(pose,{stageY:(a.stageY??0)+((p.stageY??0)-(a.stageY??0))*mix,stageScale:p.stageScale,
      jump:p.jump,duration:p.duration,stomp:p.stomp,drop:p.drop,brake:p.brake,lastPad:p.lastPad,dashAt:p.dashAt});
    return a.cue?Object.assign(pose,a.cue):pose
   })
  }
 }
 function motion(){
  let sample,previous,history=[],error=[],last=0,rtt=0,display=[],edges=[],directions=[],online=false;
  // Show a turn on the first rendered frame, even if the simulation has
  // already sampled the next tick. The local stick and TV use one bridge.
  function plazaEdge(at,seat,vector){
   const w=previous?.world,p=w?.b[seat];
   let current=display[seat];
   if(!online||!p||w.g>=0||!current||p.left||p.dizzy||p.hit||p.launched||p.fall||current.fall)return;
   // A pointer update can be followed by the exact same network write.
   // Neither that write nor a heartbeat should restart the blend.
   const prior=directions[seat];
   directions[seat]=vector;
   if(prior&&prior[0]===vector[0]&&prior[1]===vector[1])return;
   const scale=RUN/Math.max(1,Math.hypot(...vector));
   const vx=vector[0]*scale,vz=vector[1]*scale;
   const target=edges[seat]||current,delta=Math.hypot(target.vx-vx,target.vz-vz);
   if(delta===0||delta<.25&&(vx||vz)&&(target.vx||target.vz))return;
   // A curved swipe can send several analog changes before each paint.
   // Carry the previous direction all the way to this input's timestamp.
   // Restarting from the last painted position loses that travel every
   // frame and can freeze the runner until the thumb lifts.
   if(prior&&vx*prior[0]+vz*prior[1]>0&&at>last)current=frame(at)[seat];
   // On a reversal the previous tick still travels the other way. Ease
   // that larger discrepancy out over three ticks to avoid a backwards hop.
   const blend=current.vx*vx+current.vz*vz<0?3*STEP:2*STEP;
   edges[seat]={at,x:current.x,z:current.z,vx,vz,blend}
  }
  function input(at,vector,seq,skill,button,pressedAt){
   plazaEdge(at,previous?.me,vector);
   const tail=history.at(-1);
   // Give a direction to the local simulation immediately, including while
   // a network write is still in flight. Coalesce unsent analog samples.
   if(!seq&&tail&&!tail.seq&&tail.at===at)history.pop();
   history.push({at,vector,seq,skill,button,pressedAt});
  }
  // A paired controller can preview its stick on the shared display.
  // Keep it separate from the local player's input acknowledgements.
  function remote(at,seat,vector,seq){
   if(!previous||seat===previous.me||!previous.world.b[seat])return;
   plazaEdge(at,seat,vector);
   history.push({at,seat,vector,seq,char:previous.people[seat].char})
  }
  function frame(time){
   const b=sample(time),elapsed=Math.max(0,time-last);
   last=time;
   for(let i=0;i<b.length;i++){
    const e=error[i],rawX=b[i].x,rawZ=b[i].z;
    if(e){
     let decay=Math.exp(-elapsed/e.ms);
     // An old reply can disagree by several running steps after a gap.
     // Never spend that whole correction on a single frame.
     if(e.runner)decay=Math.max(decay,1-RUN*elapsed/1000/(Math.hypot(e.x,e.z)||1));
     b[i].x+=e.x*=decay;b[i].z+=e.z*=decay
    }
    const edge=edges[i];
    if(edge){
     const age=Math.max(0,time-edge.at),p=previous.world.b[i];
     if(p.dizzy||p.hit||p.launched||p.fall||p.left||b[i].fall)edges[i]=null;
     else if(!edge.vx&&!edge.vz){
      // Hold a release until its acknowledgement. Blending to the old
      // velocity between steps would cause an extra hop after stopping.
      b[i].x=edge.x;b[i].z=edge.z;b[i].vx=b[i].vz=0
     }
     else if(age>=STEP+edge.blend)edges[i]=null;
     else{
      const mix=1-Math.max(0,age-STEP)/edge.blend;
      // Keep following the simulation during long analog sweeps. Apply
      // a bounded fraction of any drift across frames instead of saving
      // it all for the moment the player lets go.
      const dx=rawX-edge.x-edge.vx*age/1000,dz=rawZ-edge.z-edge.vz*age/1000;
      const dt=Math.min(elapsed,age),len=Math.hypot(dx,dz);
      if(len){
       const nudge=Math.min(1-Math.exp(-dt/130),dt*RUN/2000/len);
       edge.x+=dx*nudge;edge.z+=dz*nudge
      }
      for(const k of ['x','z']){
       const v=edge['v'+k];
       const limit=k==='x'?4.75:3.5;
       const next=Math.max(-limit,Math.min(limit,edge[k]+v*age/1000));
       b[i][k]+=(next-b[i][k])*mix;
       b[i]['v'+k]+=(v-b[i]['v'+k])*mix
      }
     }
    }
    if(e?.runner&&!b[i].fall){
     b[i].x=Math.max(-4.75,Math.min(4.75,b[i].x));
     b[i].z=Math.max(-3.5,Math.min(3.5,b[i].z))
    }
   }
   display=b;
   return b
  }
  function accept(s,received,roundTrip,solo,teleport=false){
   const me=s.me,p=s.world.b[me],ack=p?.seq||0;
   const shownAt=last,old=sample&&frame(received);
   if(!solo&&roundTrip>0){
    const ms=Math.min(400,roundTrip);
    rtt=rtt?rtt*.8+ms*.2:ms;
   }
   // A local player is steering about one round trip ahead of a reply.
   // A TV only has to cover the downstream half of the trip.
   let lead=solo?0:me<0?rtt*.5:rtt;
   const index=history.findLastIndex(a=>a.seat==null&&a.seq&&a.seq<=ack);
   if(solo||teleport||s.world.born!==previous?.world.born){history=[];edges=[];directions=[]}
   // A Remote seat can be reused for a new player with the same avatar.
   const direct=[],swapped=[];
   if(previous?.direct||s.direct){
    const before=[],after=[];
    for(const p of previous?.direct?.peers||[])before[p.seat]=p.id;
    for(const p of s.direct?.peers||[])after[p.seat]=p.id;
    for(let i=0;i<s.people.length;i++)swapped[i]=before[i]!==after[i]
   }
   history=history.filter((a,i)=>{
    if(a.seat==null)return i>index&&received-a.at<900;
    const body=s.world.b[a.seat];
    // A delayed acknowledgement must not restart an already released
    // stick. Keep only neutral input longer on slow display connections.
    const expiry=steering(s.world.g)&&!a.vector[0]&&!a.vector[1]?Math.max(330,rtt*1.5+90):330;
    if(!body||body.left||swapped[a.seat]||s.people[a.seat].char!==a.char||received-a.at>=expiry)return false;
    // An acknowledgment can arrive before the preview's first frame.
    if(a.at<shownAt||a.seq>(body.seq||0))direct[a.seat]=true;
    return a.seq>(body.seq||0)
   });
   sample=forecast(s,received,lead,history);
   const current=sample(received);
   last=received;
   error=current.map((q,i)=>{
    if(!old||swapped[i]||s.world.born!==previous?.world?.born||previous?.people[i]?.char!==s.people[i].char||teleport&&i===me)return null;
    if(s.world.g<0&&!!old[i].fall!==!!q.fall)return null;
    const x=old[i].x-q.x,z=old[i].z-q.z;
    const p=s.world.b[i],prev=previous.world.b[i];
    // A paired TV already showed this change when the phone sent it.
    // Replaying an older room direction as a fresh turn makes a held
    // curve jerk backwards. Keep collisions and unlinked input immediate.
    const preview=direct[i]&&steering(s.world.g)&&!p.hit&&!p.dizzy&&!p.out&&p.shoveAt===prev.shoveAt;
    const changed=i!==me&&!preview&&(prev.mx!==p.mx||prev.mz!==p.mz||p.hit>prev.hit||p.shoveAt!==prev.shoveAt);
    const keep=changed?.65:1;
    const runner=!solo&&s.world.g<0&&i===me&&!p.hit&&!p.launched&&!p.fall&&!p.dizzy&&!p.left;
    const ms=changed?32:preview?Math.max(85,Math.min(175,rtt*.7)):85;
    return runner||Math.hypot(x,z)<2.75?{x:x*keep,z:z*keep,ms,runner}:null
   });
   for(let i=0;i<directions.length;i++){
    const edge=edges[i],p=s.world.b[i];
    if(!p||swapped[i]||p.left||p.dizzy||p.hit||p.fall||s.people[i]?.char!==previous?.people[i]?.char){
     edges[i]=directions[i]=null
    }else if(edge&&!edge.vx&&!edge.vz){
     const pending=history.some(a=>(a.seat??me)===i&&!a.vector[0]&&!a.vector[1]);
     if(!pending)edges[i]=null
    }
   }
   display=old&&!teleport&&previous.world.born===s.world.born?old:current;
   if(display!==current)for(let i=0;i<swapped.length;i++)if(swapped[i])display[i]=current[i];
   previous=s;online=!solo
  }
  return {accept,input,remote,frame}
 }
 // Target time between reads, including the request itself. Keep a single
 // outstanding poll and let active controller writes double as reads.
 C.playDelay=(s,rtt,normal)=>{
  const shared=s.me<0||s.link?.hub&&s.link.peers.length;
  if(!s.people.length)return normal;
  const active=s.world||s.quick||s.phase==='duel';
  if(!active)return normal;
  if(shared)return Math.max(24,(s.phase==='lobby'?85:75)-rtt);
  if(!s.screenOn&&s.people.length>1)return Math.min(normal,Math.max(35,120-rtt));
  return normal
 };
 C.motion=motion;
})();
