// The display gets disposable controller hints. Only the HTTP room is allowed
// to change game state. No choices, answers, targets or score data travel here.
(()=>{
 const C=globalThis.PartyCore;
 const identity=s=>s.world?.born??s.quick?.open;
 const serial=n=>Number.isSafeInteger(n)&&n>0;
 const legal=v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1);
 const privateVector=g=>g===38||g===41||g===43||g===59;
 const actionFor=(g,a)=>typeof a==='string'&&(g<0?Object.hasOwn(C.plazaDelays,a):a==='skill')?a:'';
 // The seven directional Spotlight games have public actions. A button
 // press starts a short anticipation pose, even with no direct channel.
 // Leave hit tests, ownership, landing arcs and scores to the room.
 const poses={
  //             scale   lift   pitch  lean
  30:[.09,.11,.28,.14],31:[.08,.19,-.24,.16],32:[.16,.04,.31,.08],
  33:[.1,.1,-.3,.15],34:[.11,.14,.36,.19],36:[.13,.08,.32,.2],
  39:[.09,.09,.51,.22],40:[.12,.14,.43,.13],
  52:[ .16, .12,-.35,0],    // Puff up before a gust.
  54:[ .09, .26, .56,.12],  // Tuck into the dive.
  55:[ .21, .03,-.20,0],    // Wind up a magnetic pulse.
  56:[-.14,-.07, .53,.11],  // Crouch on the board before a wave.
  57:[-.16, .00, .55,0],    // Reach down for a bloom.
  58:[ .12, .11, .41,.32],  // Lean into the stitch.
  60:[ .10, .14, .39,.28]   // Spring forward into a dash.
 };
 function allowed(w,p,at){
  if(!p||p.left||p.out||p.fall||p.hit||p.dizzy||p.rescue||p.coast||p.finishMs!=null||
     p.shoveUntil>w.t||w.play?.finished||w.play?.result||w.play?.closed)return false;
  // The snapshot may still show a cooldown that expired on this phone.
  // Three dashes accept a press in the last tenth of their recharge.
  const grace=[30,31,32,33,34,36,39,40,54,55,60].includes(w.g)?.1:0;
  return !(p.wait>Math.max(0,Math.floor((at-w.at)/50))*.05+grace+1e-6)
 }
 function anticipate(w,p,event,age,reduced){
  if(!allowed(w,p,event.at))return;
  const [scale,lift,pitch,lean]=poses[w.g];
  const f=Math.sin(Math.PI*(age+24)/274);
  p.stamp=event.at;
  p.stageScale=(p.stageScale??1)*(1+scale*f*(reduced?.35:1));
  if(reduced)return;
  p.stagePitch=(p.stagePitch||0)+pitch*f;
  p.stageRoll=(p.stageRoll||0)-lean*event.dx*f;
  p.stageY=(p.stageY||0)+lift*f
 }
 function create({send,clock,getMotion,wantsPreview=()=>true,directExchange,directChange,allowDirect=()=>true}){
  let state,serialNo=0,lastPush=0,lastVector=[0,0],rows=[],pulses=[],trailing,flushTimer;
  const pending=new Map();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const link=globalThis.PartyLink?.create({send,receive,receiveRelay:(i,msg)=>receive(i,msg,true)});
  const direct=directExchange&&globalThis.PartyDirect?.create({exchange:directExchange,change:directChange,
   receive:(i,msg)=>receive(i,msg,false,true)});
  function useDirect(s){
   return direct&&s?.partyMode==='remote'&&s.direct&&s.me>=0&&allowDirect(s.direct.id)
  }
  function reset(){
   clearTimeout(trailing);clearTimeout(flushTimer);flushTimer=null;pending.clear();
   rows=[];pulses=[];lastPush=0;lastVector=[0,0]
  }
  function close(){
   link?.close();direct?.close();state=null;reset()
  }
  function update(s){
   const prev=state;
   if(!s?.code){if(prev)close();return}
   if(!prev||prev.code!==s.code||prev.phase!==s.phase||prev.turn!==s.turn||
      prev.me!==s.me||identity(prev)!==identity(s)||prev.link?.id!==s.link?.id||prev.direct?.id!==s.direct?.id||
      prev.link?.hub!==s.link?.hub||!s.link?.hub&&prev.link?.peers?.[0]?.id!==s.link?.peers?.[0]?.id)reset();
   state=s;
   const ms=clock();
   const paired=[];
   if(s.link?.hub)for(const p of s.link.peers||[])paired[p.seat]=p.id;
   const online=useDirect(s);
   if(online)for(const p of s.direct.peers)paired[p.seat]=p.id;
   for(let i=0;i<s.people.length;i++){
    const p=s.people[i],old=prev?.people[i];
    if(!rows[i]||rows[i].peer!==paired[i]||old?.char!==p.char||old?.name!==p.name||p.left){
     pending.delete(i);
     rows[i]={n:0,at:0,actions:{},peer:paired[i]};pulses[i]=0;continue
    }
    if(i===s.me)continue;
    // Re-time brief cues that would already be over by the next render.
    if(s.quick){
     const press=s.start[i],before=prev.start[i];
     if(press.seq>before.seq&&press.at>before.at&&ms-press.at<650&&
        press.seq>(rows[i].tap||0))pulses[i]=ms;
    }else if(s.world?.g<0){
     const p=s.world.b[i],last=prev.world.b[i];
     for(const kind of Object.keys(C.plazaDelays)){
      const at=p.moves?.[kind],age=ms-at;
      if(at&&at!==last.moves?.[kind]&&age>120&&age<650&&
        !rows[i].actions[kind])preview(i,kind,ms-55,[p.dx,p.dz],p.actionSeq?.[kind])
     }
    }
   }
   rows.length=pulses.length=s.people.length;
   direct?.update(online?s:null);
   if(online)s.directReady=direct.ready()&&s.direct.peers.length===s.people.filter((p,i)=>i!==s.me&&!p.bot&&!p.left).length;
   link?.update(s,!!(s.quick||s.world&&!privateVector(s.world.g))&&wantsPreview())
  }
  // The assigned TV or playing host already has one channel per phone.
  // Send starts, stops, reversals and taps immediately. Batch ordinary
  // turns across the entire room with only the latest vector per player.
  function flush(){
   flushTimer=null;
   if(pending.size){
    const moves=[...pending].filter(([i])=>state?.people[i]&&!state.people[i].left);
    pending.clear();
    if(moves.length&&(!state.warmup||clock()<state.warmup.ends))link.relay(moves)
   }
  }
  function relay(i,packet,edge){
   if(!link?.relay||!state?.link?.hub||privateVector(state.world?.g))return;
   const row=rows[i],time=Date.now();
   if(!row)return;
   // Reserve a small burst for rapid taps and reversals. A controller
   // alternating direction on every event cannot flood eleven receivers.
   const spare=Math.min(4,(row.spare??4)+Math.max(0,time-(row.refill??time))/75);
   row.refill=time;row.spare=spare;
   if(edge&&spare>=1){
    pending.delete(i);row.spare--;
    link.relay([[i,packet]])
   }else{
    pending.set(i,packet);
    flushTimer??=setTimeout(flush,24)
   }
  }
  function push(seq,v,action='',analog=false){
   const s=state;
   const online=useDirect(s);
   if((online?privateVector(s.world?.g):!link||!s?.link)||s.me<0||(!s.world&&!s.quick)||!serial(seq))return;
   const at=clock();
   if(s.warmup&&at>=s.warmup.ends)return;
   clearTimeout(trailing);
   const edge=!v||!!action||!v[0]&&!v[1]||!lastVector[0]&&!lastVector[1]||C.traffic?.turn(lastVector,v);
   if(analog&&!edge&&at-lastPush>=0&&at-lastPush<24){
    // A small final turn just before a player holds the stick still
    // would otherwise wait for a later HTTP write to reach the TV.
    trailing=setTimeout(()=>push(seq,v),Math.max(1,24-(at-lastPush)));
    return
   }
   if(v)lastVector=v;
   lastPush=at;
   const packet={n:++serialNo,at:Math.round(at),round:identity(s),phase:s.phase,turn:s.turn,seq};
   if(s.world){
    // A precision game can include private aim or timing data in its vector.
    if(privateVector(s.world.g))v=[0,0];
    if(!legal(v))return;
    packet.v=v;packet.action=actionFor(s.world.g,action)
   }
   if(online)direct.push(packet);
   else if(s.link.hub)relay(s.me,packet,edge);
   else link.push(packet)
  }
  function windup(seq,v){
   const s=state;
   if(!s?.world||!poses[s.world.g]||s.me<0||!serial(seq)||!legal(v))return;
   const at=clock();
   if(s.warmup&&at>=s.warmup.ends)return;
   preview(s.me,'skill',at,v,seq)
  }
  function preview(i,kind,at,v,seq){
   const row=rows[i],p=state.world.b[i];
   if(p.left||p.fall||p.out||p.shield>1.5)return;
   if(poses[state.world.g]&&!allowed(state.world,p,at))return;
   const prev=row.actions[kind];
   if(prev&&at-prev.at<(C.plazaDelays[kind]||110)-25)return;
   const [x,z]=Math.hypot(...v)>.05?v:[p.dx,p.dz],d=Math.hypot(x,z)||1;
   row.actions[kind]={at,kind,seq,by:i,dx:x/d,dz:z/d,x:p.x,z:p.z};
   if(state.world.g===46)row.actions[kind].glove=v.slice()
  }
  function receive(i,msg,relayed=false,online=false){
   const s=state,ms=clock(),row=rows[i];
   if((online?!useDirect(s)||!row?.peer||privateVector(s.world?.g)||!wantsPreview():
       !s?.link||s.link.hub===relayed||relayed&&!wantsPreview())||
      !Number.isInteger(i)||!row||i===s.me||!s.people[i]||s.people[i].left||s.people[i].bot||
      s.warmup&&ms>=s.warmup.ends||
      !msg||!serial(msg.n)||!serial(msg.seq)||!Number.isFinite(msg.at)||
      msg.round!==identity(s)||msg.phase!==s.phase||msg.turn!==s.turn||
      ms-msg.at>350||msg.at-ms>250||msg.n<=row.n&&ms-row.at<650)return;
   // Construct a fresh packet using only public fields. Never echo raw
   // messages or take a sender's seat, answer or score from their payload.
   const packet={n:msg.n,at:Math.round(msg.at),round:identity(s),phase:s.phase,turn:s.turn,seq:msg.seq};
   let edge=true;
   if(s.quick){
    if(ms<s.quick.open||ms>=s.quick.end||msg.seq<=s.start[i].seq||msg.seq<=(row.tap||0))return;
    row.tap=msg.seq;pulses[i]=ms;
   }else if(s.world){
    const p=s.world.b[i],a=actionFor(s.world.g,msg.action);
    if(!legal(msg.v)||!p||p.left||s.draw&&ms>=s.draw.at)return;
    const action=a&&msg.seq>(p.actionSeq?.[a]||0)&&msg.seq>(row.actions[a]?.seq||0)?a:'';
    edge=!!action||!row.vector||!msg.v[0]&&!msg.v[1]||!row.vector[0]&&!row.vector[1]||C.traffic?.turn(row.vector,msg.v);
    const same=row.seq===msg.seq&&row.vector?.[0]===msg.v[0]&&row.vector[1]===msg.v[1];
    const motion=!same&&msg.seq>(p.seq||0)&&!privateVector(s.world.g)&&
     (msg.seq>=(row.seq||0)||ms-row.motionAt>650)&&(ms-row.motionAt>=12||edge);
    if(motion){
     row.vector=msg.v;row.motionAt=ms;row.seq=msg.seq;
     getMotion()?.remote(Date.now(),i,msg.v,msg.seq)
    }
    if(!motion&&!action)return;
    packet.v=privateVector(s.world.g)?[0,0]:msg.v;packet.action=action;
    if(action)preview(i,action,s.world.g===46?Math.min(ms,packet.at):ms,packet.v,msg.seq);
   }else return;
   row.n=msg.n;row.at=ms;
   if(!online&&!relayed)relay(i,packet,edge)
  }
  function draw(w,ms){
   // w and its bodies are renderer copies. Never run a remote player's use()
   // against even a predicted world: a preview must not displace a rival.
   if(!state)return w;
   let fx=w.fx;
   for(let i=0;i<rows.length;i++){
    const p=w.b[i],row=rows[i];
    if(w.g===44&&p&&row.seq>(p.seq||0)&&ms-row.motionAt<330){
     C.festival.games[44].preview(w,i,row.vector[1],Math.min(ms,state.warmup?.ends??Infinity))
    }
    for(const kind of Object.keys(row.actions)){
     const event=row.actions[kind],age=ms-event.at;
     if(!p||p.left||p.fall||age>1100||age<0){delete row.actions[kind];continue}
     if(kind==='skill'){
      if(p.actionSeq?.skill>=event.seq||age>250){delete row.actions[kind];continue}
      if(poses[w.g]){
       anticipate(w,p,event,age,reduced?.matches);
       continue
      }
      p.stamp=event.at;
      // Animate only the actor. Never predict a tackle, photo score,
      // landing or shockwave, and don't interrupt an authoritative hit.
      if(p.wait||p.dizzy||p.hit||p.out||w.play?.result)continue;
      if(w.g===0||w.g===5||w.g===13||w.g===4&&w.sides&&i===w.lead||
         w.g===42&&!(p.shoveUntil>w.t))p.boost=Math.max(p.boost||0,.25-age/1000);
      if(w.g===3||w.g===6||w.g===10||w.g===35&&i!==w.lead)
       p.air=Math.max(p.air||0,(w.g===6?.55:w.g===35?.84:.8)-age/1000);
      if(w.g===46&&event.glove)C.festival.games[46].previewFist(w,p,event.glove,event.at-w.born);
      if(w.g===47&&!p.tripped&&p.leap+.6<w.t)p.leap=(event.at-w.born)*.001;
      if(w.g===7)p.pose=Math.max(p.pose||0,1.24-age/1000);
      continue
     }
     if((p.actionSeq?.[kind]||0)>event.seq){delete row.actions[kind];continue}
     p.moves={...p.moves,[kind]:event.at};
     if(kind==='jump')p.air=Math.max(0,.7-age/1000);
     fx=fx.filter(e=>e.by!==i||e.kind!==kind);
     if(age<900)fx.push(event)
    }
   }
   return fx===w.fx?w:{...w,fx}
  }
  return {update,push,windup,draw,close,get transport(){return link?.transport||''},get pulses(){return pulses}}
 }
 globalThis.PartyFeedback={create};
})();
