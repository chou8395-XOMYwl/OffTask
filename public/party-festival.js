// Shared arena simulation. The room is authoritative. Clients run the same steps on
// a private copy to keep the stick responsive between network updates.
(()=>{
 const C=globalThis.PartyCore, games={},dt=.05;
 const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function add(g,game){
  if(games[g])throw Error('Duplicate arena '+g);
  games[g]=game;
  if(!C.live.includes(g))C.live.push(g);
  C.buttons[g]=typeof game.action==='string'?game.action:'Action';
  if(game.kind!=='solo'){
   C.teams.formats[g]=[game.title,...game.sides,game.short];
   if(game.kind==='boss')C.teams.bosses.push(g)
  }
 }
 function start(s,w){
  w.sides=s.sides||null;
  w.lead=s.lead??0;
  w.play={scores:[0,0]};
  w.b.forEach((p,i)=>{p.team=w.sides?.[i]??null;p.left=!!s.people[i].left});
  games[w.g].init(w,s)
 }
 function award(w,side,points=1){
  w.play.scores[side]+=points;
  for(const p of w.b)if(!p.left&&p.team===side)p.score+=points
 }
 function say(w,p,msg,sec=.65){
  p.flash=msg;p.flashUntil=w.t+sec;p.tag=msg
 }
 function push(a,b,force=6){
  const r=len(a,b)||1;
  b.vx+=(b.x-a.x)/r*force;b.vz+=(b.z-a.z)/r*force;b.hit=1
 }
 function clip(p){
  p.x=clamp(p.x,-4.65,4.65);p.z=clamp(p.z,-3.4,3.4)
 }
 function separate(w,r=.7){
  for(let i=0;i<w.b.length;i++){
   const a=w.b[i];if(a.left||a.out||a.air)continue;
   for(let j=0;j<i;j++){
    const b=w.b[j];if(b.left||b.out||b.air)continue;
    const d=len(a,b);if(d>=r)continue;
    const k=(r-d)*.45,x=d?(a.x-b.x)/d*k:k,z=d?(a.z-b.z)/d*k:0;
    a.x+=x;a.z+=z;b.x-=x;b.z-=z;
    clip(a);clip(b)
   }
  }
 }
 // A tap in the final two room ticks of a recharge can wait for release.
 // Only queue open-court skills. A moving target, a new beat, a fresh
 // threat or a swapped action must never spend the old tap automatically.
 function cueKey(w,p,i){
  const a=w.play;
  if(!a||a.result||a.finished||p.left||p.out||p.dizzy>0)return;
  switch(w.g){
   case 30:return a.round+':'+games[30].action(w,i);
   case 31:return a.round+':'+Number(w.t>=a.drop);
   case 32:return 'bite';
   case 33:return a.duck&&a.duck.turn+':'+Number(games[33].call(w));
   case 34:return a.balls.map(b=>b.serve).join(',');
   case 35:if(i!==w.lead&&!p.pass&&a.stage!=='result')return a.num;break;
   case 36:if(i!==w.lead&&a.stage==='go')return a.num+':'+games[36].action(w,i);break;
   case 39:return a.balls.map(b=>b.end).join(',');
   case 40:return a.round+':'+games[40].action(w,i);
   case 42:return a.round+':'+Number(p.rescueBy>=w.t&&p.rescueBy>0)
  }
 }
 function canQueue(w,p,i){
  return !!p&&p.wait>0&&p.wait<=.100001&&!p.courtTap&&cueKey(w,p,i)!=null
 }
 // The phone receives a remaining wait, not a fixed recharge for a game.
 // A Bite, a missed Pop and a late Zip all have different durations. Use
 // the skill's room timestamp so joining mid-recharge also fills correctly.
 // Classic bonuses shorten a running timer, so keep their original span.
 const span={0:1.45,3:.98,5:1.6,7:1.4,8:2,10:1.02,13:2.5};
 function charge(w,i,ms){
  const p=w.b[i],g=w.g,a=w.play;
  const age=Math.max(0,Math.floor((ms-w.at)/50))*dt;
  // Local bumper and kart previews already advance these timers.
  const elapsed=g===0||g===6||g===13?0:age;
  const wait=Math.max(0,Math.round(((p.wait||0)-elapsed)*1e6)/1e6);
  const dizzy=Math.max(0,(p.dizzy||0)-age-1e-6);
  let duration=span[g]??((p.wait||0)+Math.max(0,w.at-(p.stamp??w.at))*.001);
  if(g===4&&(!w.sides||i!==w.lead))duration=w.sides?1.85:1.6;
  if(g===6)duration=p.struck?.95:.52;
  // Walking onto cake, the automatic buzzer stomp and a dunk can start
  // a fresh wait without a button stamp. The buzzer is at tick 42 of 80.
  if(g===32&&w.t-p.munch<.4)duration=.4;
  if(g===35&&i===w.lead&&!(p.stamp>=w.born+a.begin*1000))duration=38*dt;
  if(g===42&&p.dizzy)duration=.9;
  const level=Math.round(clamp(1-wait/Math.max(dt,duration),0,1)*100);
  let ready=false;
  if(!p.left&&!p.out&&!dizzy&&p.finishMs==null&&!p.courtTap&&!p.queuedTap&&
     !a?.result&&!a?.finished&&!a?.closed&&!(g===35&&a.stage==='result')&&!(g===36&&a.stage!=='go')){
   const next={...p,wait,dizzy};
   ready=games[g]?.ready?.({...w,t:w.t+age},next,i)??
    (!wait||(a?canQueue(w,next,i):C.canBuffer(w,next)))
  }
  return {wait,level,ready}
 }
 function releaseTap(w,p,i){
  const tap=p.courtTap;
  if(!tap||p.wait>1e-6&&tap.until>w.at)return;
  if(p.wait<1e-6)p.wait=0;
  delete p.courtTap;
  if(p.wait>0||w.at>tap.until||tap.key!==cueKey(w,p,i))return;
  // Releasing the stick does not lose a directed dash. A real reversal
  // cancels it. Never overwrite a newer steering packet after the tap.
  const mx=p.mx,mz=p.mz;
  if(mx*tap.x+mz*tap.z<-.05)return;
  p.mx=tap.x;p.mz=tap.z;
  try{skill(w,i)}finally{p.mx=mx;p.mz=mz}
 }
 function skill(w,i,pressed,delivery,button=0){
  const p=w.b[i],game=games[w.g];
  if(!p||p.left||p.out||p.dizzy>0)return;
  if(game.ready?!game.ready(w,p,i):p.wait>0){
   if(canQueue(w,p,i))p.courtTap={key:cueKey(w,p,i),until:w.at+100,x:p.mx,z:p.mz};
   return
  }
  if(p.courtTap)delete p.courtTap;
  p.stamp=w.at;p.wait=.85;
  games[w.g].skill(w,p,i,pressed,delivery,button)
 }
 // Pack a phone button and the cue it belongs to in one drive. A later
 // direction packet must never change the meaning of an earlier reaction.
 function buttonKey(w,i){
  return w.g===41?games[41].inputKey(w,i):w.play.round
 }
 // A press is dated on the phone's synced room clock, before the network
 // queue. Limit the correction to one short trip. A stale client, a future
 // clock or a missing beat cannot claim earlier input on another cue.
 function button(w,i,d,received=w.at,remoteSeat){
  const p=w.b[i],side=d.vector?.[0],key=buttonKey(w,i);
  if(!p||p.left||p.out||!Array.isArray(d.vector)||d.vector.length!==2||
     !Number.isFinite(side)||Math.abs(side)!==1||d.vector[1]!==0||
     d.beat!=null&&d.beat!==key)return false;
  const at=d.pressedAt,valid=d.beat===key&&Number.isSafeInteger(at)&&
   at>=received-250&&at<=received+50;
  const pressed=valid?Math.min(at,received)-w.born:w.at-w.born;
  // A Remote phone has no separate TV. A pre-press that triggered
  // delivery of GO cannot also answer that same cue, even on a retry.
  const remote=w.g===43&&remoteSeat&&w.play.cue;
  const delivery=remote&&remoteSeat.panic;
  if(remote&&(delivery?.go!==w.born+Math.round(w.play.go*1000)||
     d.waiting||pressed+w.born<=delivery.sent)){
   if(p.pick||w.play.result)return false;
   p.started=p.early=true;
   return true
  }
  // A real tap just before the deadline can be in flight as the first
  // result frame arrives. Only its original, still-current beat may settle.
  if(w.play.result)return valid&&!!games[w.g].latePress?.(w,p,i,side,pressed);
  // A viewer watching GO on the TV can answer even if their phone still
  // displays WAIT. A real pre-GO press crossing the wire stays early.
  if(w.g===43&&w.play.cue&&(valid?pressed<Math.round(w.play.go*1000):d.waiting)){
   if(p.pick)return false;
   p.started=p.early=true;
   return true
  }
  if(!C.drive(w,i,d.vector))return false;
  skill(w,i,pressed,valid?delivery:null);
  return true
 }
 const timers=['hit','air','wait','dizzy','boost','squash'];
 function step(w,people){
  const game=games[w.g];
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];p.left=!!people[i].left;p.tag='';
   for(const k of timers)if(p[k]>0)p[k]=Math.max(0,p[k]-dt*(k==='hit'?3:1))
  }
  game.before?.(w);
  for(let i=0;i<w.b.length;i++)if(w.b[i].courtTap)releaseTap(w,w.b[i],i);
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];
   if(p.out||p.left)continue;
   if(people[i].bot&&game.bot){
    const [x,z,fire,key=0]=game.bot(w,p,i)||[0,0,false];
    C.drive(w,i,[x,z],fire?'skill':null,undefined,key)
   }
   if(C.shoveMotion(w,p)){clip(p);continue}
   const active=w.at-p.press<760&&!p.dizzy;
   let x=active?p.mx:0,z=active?p.mz:0;
   // A neutral action tap can start a short assisted move. Never rewrite
   // the stored stick vector, so zero-vector heartbeats cannot interrupt it.
   if(p.guideUntil>w.t){
    if(p.dizzy||Math.hypot(x,z)>.10)p.guideUntil=0;
    else{
     const goal=game.guide?.(w,p,i);
     if(goal){
      const d=len(goal,p);
      if(d>(goal.stop??.20)){
       x=p.dx=(goal.x-p.x)/d;
       z=p.dz=(goal.z-p.z)/d
      }else x=z=0
     }else p.guideUntil=0
    }
   }
   const speed=game.speed?.(w,p,i)??(p.boost?7.9:4.8);
   const friction=p.hit ? .77 : (x||z) ? .26 : .1;
   p.vx=p.vx*friction+x*(1-friction)*speed;
   p.vz=p.vz*friction+z*(1-friction)*speed;
   p.x+=p.vx*dt;p.z+=p.vz*dt;clip(p)
  }
  game.step(w);
  for(const p of w.b)if(p.flashUntil>w.t)p.tag=p.flash
 }
 function lesson(s){
  const g=games[s.game],tv=s.me<0,boss=g.kind==='boss';
  const label=g.kind==='solo'?(tv?'Everyone plays':'Free-for-all'):
   tv?(boss?s.people[s.lead].name+' vs the room':g.sides.join(' vs ')):
    (boss?'You · ':'Team ')+g.sides[s.sidesBySeat[s.me]];
  return {label,...g.lesson(s)}
 }
 // World-space marks for the shared arena and phone preview. One soft
 // shadow batch and one small bead batch per board, independent of seat
 // count. All animation comes from simulation time, never a private timer.
 function stageCues(root,{T,mat},game,capacity=64){
  const plane=new T.RingGeometry(0,1,20,4),pos=plane.attributes.position;
  const tint=[];
  for(let i=0;i<pos.count;i++){
   const r=Math.hypot(pos.getX(i),pos.getY(i));
   tint.push(1,1,1,.64*(1-r*r))
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(tint,4));
  plane.rotateX(-Math.PI/2);
  const ink=new T.MeshBasicMaterial({color:0x1c103e,vertexColors:true,transparent:true,depthWrite:false});
  const shadows=new T.InstancedMesh(plane,ink,capacity);
  const gleams=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat(0xffffff,-1),capacity);
  shadows.name='contact'+game;gleams.name='motion'+game;
  const batches=[shadows,gleams],node=new T.Object3D(),color=new T.Color();
  for(const o of batches){
   o.frustumCulled=false;o.visible=false;
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(o)
  }
  const begin=()=>{shadows.count=gleams.count=0};
  function put(o,x,y,z,rx,ry,rz,yaw){
   node.position.set(x,y,z);node.scale.set(rx,ry,rz);
   node.rotation.y=yaw;node.updateMatrix();o.setMatrixAt(o.count++,node.matrix)
  }
  function shadow(x,y,z,rx,rz=rx,yaw=0){
   if(shadows.count<capacity&&rx>.001&&rz>.001)put(shadows,x,y,z,rx,1,rz,yaw)
  }
  function bead(hex,x,y,z,rx,ry=rx,rz=rx,yaw=0){
   if(gleams.count>=capacity||!(rx>.001&&ry>.001&&rz>.001))return;
   gleams.setColorAt(gleams.count,color.setHex(hex));
   put(gleams,x,y,z,rx,ry,rz,yaw)
  }
  function finish(){
   for(const o of batches){
    o.visible=!!o.count;
    if(!o.visible)continue;
    o.instanceMatrix.needsUpdate=true;
    if(o.instanceColor)o.instanceColor.needsUpdate=true
   }
  }
  const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  return {begin,shadow,bead,finish,reduced}
 }
 C.festival={stageCues,canQueue,charge,buttonKey,button,add,games,shove:C.shove,start,step,skill,award,say,push,fx:(w,p,kind)=>C.arenaFx(w,p,kind),len,clamp,separate,lesson,
  rand:n=>(Math.sin(n*93.27)*73625%1+1)%1}
})();
