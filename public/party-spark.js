// Rules, bots and the no-WebGL drawing for games 54 and 55. The 3D stage,
// camera and hit feel live in spot-spark.js. Paths, pulses and rail switches
// use the room clock.
(()=>{
 const C=globalThis.PartyCore,F=C.festival;
 const {sin,cos,PI,abs,hypot,min,max}=Math,{clamp,len,rand}=F;
  const unit=u=>clamp(u,0,1),time=w=>w.visualT??w.t;
 const active=p=>p&&!p.left&&!p.out;
 const rnd=(a,n)=>rand(a.layout+n*89);
 const seed=w=>w.play.layout=Math.floor(rand((w.seed||0)+167*w.g)*65536);
 function startGrid(w){
  seed(w);
  const n=w.b.length;
  w.b.forEach((p,i)=>{
   const t=2*PI*(i/n+rnd(w.play,2));
   p.x=n===1?0:2.95*cos(t);p.z=n===1?0:2.24*sin(t);p.started=false;
   p.dx=0;p.dz=1
  })
 }
 // STAMPEDE STATION
 // The upper and lower crowds head for the same departure gate.
 // Their centre lines are also used to project the warning underfoot.
 const lane=j=>(j-2)*1.48;
 function departure(w,index){
  const a=w.play,flip=rnd(a,35+index)<.5?1:-1;
  a.round=index+1;a.start=index*3;
  const gap=index<2?Math.floor(rnd(a,145+index)*5):1+Math.floor(rnd(a,145+index)*3);
  const travel=2.06-.078*index;
  a.herd=[];
  for(let j=0;j<5;j++){
   if(j===gap||index<2&&(j+1)%5===gap)continue;
   const dir=index<2||j<gap?flip:-flip;
   const from=lane(j);
   // Only drift towards the platform centre after the first two waves.
   // The gap never closes and can always be crossed without a dive.
   const to=index<2?from:from+(j<gap?.65:-.65);
   a.herd.push({from,to,dir,travel,go:a.start+.73+.085*abs(j-2)})
  }
  if(index>=5){
   const head=a.herd[Math.floor(rnd(a,347+index)*a.herd.length)];
   a.herd.push({...head,go:head.go+.32})
  }
 }
 function path(h,t){
  const u=unit((t-h.go)/h.travel);
  return {x:h.dir*(11.1*u-5.55),z:h.from+(h.to-h.from)*u}
 }
 // Only one passenger can carry the case. A short period of protection
 // after each handoff makes a successful steal legible even in a crowd.
 function initStation(w){
  startGrid(w);
  const a=w.play;
  a.owner=-1;a.prize={x:0,z:0};a.available=0;a.sequence=0;
  departure(w,0)
 }
 const holder=w=>w.b[w.play.owner];
 const bag=w=>holder(w)||w.play.prize||w.play.cases?.[0]||{x:0,z:0};
 // A room can be mid-round during deployment. Preserve the first old
 // gold case and the current score, positions and departure schedule.
 function stationBefore(w){
  const a=w.play;
  if(!a.prize){
   const {x,z}=bag(w);a.prize={x,z};a.owner=-1;a.available=0;a.sequence=0;delete a.cases
  }
  // A quick flick plus Dive must still move when the release reaches
  // the room before its next tick. Preserve just the first three steps.
  // Steering overrides the glide immediately without latching a stick.
  for(const p of w.b)if(p.glideUntil>w.t){
   if(!p.boost||p.dizzy||p.hit){p.glideUntil=p.guideUntil=0;continue}
   const m=hypot(p.mx,p.mz);
   if(m>.1){p.glideX=p.mx/m;p.glideZ=p.mz/m}
   p.guideUntil=p.glideUntil
  }
 }
 function drop(w,p,dir=0){
  const a=w.play;
  a.owner=-1;a.sequence++;
  const x=clamp(p.x-1.28*dir,-3.92,3.92),z=clamp(p.z+(p.z<=0?1.18:-1.18),-2.9,2.9);
  a.prize={x,z,fromX:p.x,fromZ:p.z};a.available=w.t+.29;
  a.handoff={x:p.x,z:p.z,at:w.t}
 }
 function take(w,p){
  const a=w.play,prev=holder(w);
  if(prev){
   F.say(w,prev,'Swiped!',.44);F.fx(w,prev,'bump');
   F.push(p,prev,4)
  }
  a.owner=w.b.indexOf(p);a.available=w.t+(p.score? .88:1.06);
  a.handoff={x:p.x,z:p.z,at:w.t};a.sequence++;
  p.guideUntil=0;p.boost=0;
  F.say(w,p,prev?'Stolen!':'Mine!',.54);F.fx(w,p,'dance')
 }
 function risk(w,p){
  return w.play.herd.some(h=>{
   if(w.t>h.go+h.travel||w.t+.42<h.go)return false;
   const a=path(h,w.t),b=path(h,w.t+.42);
   return abs(b.z-p.z)<.85&&p.x>=min(a.x,b.x)-.55&&p.x<=max(a.x,b.x)+.55
  })
 }
 function stationStep(w){
  const a=w.play;
  if(w.t>=a.start+3&&a.round<10)departure(w,a.round);
  const owner=holder(w);
  if(owner&&!active(owner))drop(w,owner);
  F.separate(w,.67);
  for(const h of a.herd){
   if(w.t<h.go||w.t>h.go+h.travel)continue;
   const v=path(h,w.t);
   for(const p of w.b){
    if(!active(p)||p.safeWave===a.round||abs(p.x-v.x)>.72||abs(p.z-v.z)>.595)continue;
    p.safeWave=a.round;
    if(p.diveUntil>w.t){
     F.fx(w,p,'jump')
    }else{
     const had=p===holder(w);
     if(had)drop(w,p,h.dir);
     p.vx=7.25*h.dir;p.vz=0;p.dizzy=.42;p.squash=.34;p.hit=1;
     p.guideUntil=0;F.fx(w,p,'bump');F.say(w,p,had?'Dropped!':'Flattened!',.46)
    }
   }
  }
  if(w.t>=a.available){
   // Closest eligible contact wins. Use a seeded tiebreaker, never
   // the network arrival order or the lowest player ID.
   const mark=bag(w);
   let best,near=holder(w)?1.07:.70;
   for(const [i,p] of w.b.entries()){
    if(!active(p)||!p.started||p.dizzy||p===mark||holder(w)&&!(p.diveUntil>w.t))continue;
    const d=len(p,mark)-.00001*rnd(a,4300+17*a.sequence+i);
    if(d<near){near=d;best=p}
   }
   if(best)take(w,best)
  }
  const p=holder(w);
  if(p){
   // Preserve partial seconds after a steal, so a short burst of
   // possession matters even when a dozen friends chase the case.
   p.carried=(p.carried||0)+1;
   if(p.carried>=20){
    const pts=w.t>=24?2:1;
    p.score+=pts;p.carried=0;p.bankAt=w.t;
    F.say(w,p,'+'+pts,.47);F.fx(w,p,'dance')
   }
   if(w.t>=24&&w.t<24.05)F.fx(w,p,'jump')
  }
 }
 function dive(w,p){
  // The first 100 ms after a cooldown accepts an early tap, so the timer
  // carries that grace and the fastest rhythm stays the same.
  p.wait=1.23;p.diveUntil=w.t+.48;p.boost=.33;
  const m=hypot(p.mx,p.mz);
  if(m>=.12){
   p.glideX=p.mx/m;p.glideZ=p.mz/m;p.glideUntil=w.t+.16
  }else if(p!==holder(w))p.guideUntil=w.t+.33
  F.fx(w,p,'jump')
 }
 const flight=(w,p)=>p.diveUntil>time(w)?sin(PI*unit((p.diveUntil-time(w))/.48)):0;
 F.add(54,{
  title:'Stampede Station',kind:'solo',action:'Dive',seconds:30,
  short:'Keep the gold case! Dive into its owner to steal, or past rams to keep it.',
  lesson:()=>({goal:'Hold the gold case!',
   how:'Touch it to grab it. Dive into a rival to steal it. A ram knocks it loose!',
   points:'Score 1 per second with the case. Double in the last 6 seconds!'}),
  init:initStation,before:stationBefore,step:stationStep,skill:dive,
  // A dive leaps out fast, bleeds speed in the air and skids to a stop.
  speed:(w,p)=>p.boost?5.5+12*p.boost:p.diveUntil&&w.t<p.diveUntil+.12?3.1:p===holder(w)?3.68:4.45,
  ready:(w,p)=>p.wait<=.1,
  guide:(w,p)=>p.glideUntil>w.t?{x:p.x+p.glideX,z:p.z+p.glideZ}:
   p!==holder(w)?{x:bag(w).x,z:bag(w).z,stop:.14}:null,
  inRange:(w,i)=>!!(w.b[i]&&!w.b[i].wait&&(risk(w,w.b[i])||holder(w)&&w.b[i]!==holder(w)&&len(w.b[i],holder(w))<2.28&&w.t>=w.play.available-.2)),
  height:(w,p)=>.73*flight(w,p),
  hint(w,i){
   const p=w.b[i],a=w.play;
   if(!p)return 'Dive to steal the case · Dodge the rams!';
   if(p.safeWave!==a.round&&risk(w,p))return p.wait?'Dodge!':'Dive now!';
   if(p.flashUntil>w.t)return p.flash;
   if(!holder(w))return 'Grab the gold case!';
   if(p===holder(w))return 'Run! Dive through the herd!';
   return 'Dive into P'+(a.owner+1)+' to steal!'
  },
  banner(w){
   const a=w.play;
   return (holder(w)?'P'+(a.owner+1)+' has the case!':'Case up for grabs!')+
    (w.t>=24?' · DOUBLE!':time(w)<a.start+.73?' · Rams coming!':'')
  },
  bot(w,p,i){
   if(p.look>w.t)return [p.mx,p.mz,false];
   p.look=w.t+.22+.19*rnd(w.play,i*27+Math.round(w.t*20));
   const v=bag(w),react=rnd(w.play,54*i+7*w.play.round)>.34;
   if(p===v){
    let best,space=-1;
    for(let j=0;j<8;j++){
     const angle=j*PI/4,x=clamp(p.x+cos(angle)*1.85,-4.3,4.3),z=clamp(p.z+sin(angle)*1.85,-3.2,3.2);
     const d=min(3,...w.b.filter(q=>active(q)&&q!==p).map(q=>len(q,{x,z})))-.08*hypot(x,z);
     if(d>space){space=d;best=[x-p.x,z-p.z]}
    }
    return [...best,react&&risk(w,p)]
   }
   return [v.x-p.x,v.z-p.z,react&&risk(w,p)||holder(w)&&len(p,v)<1.9&&w.t>=w.play.available-.13]
  },
  hud:stationHud,fallback:stationFlat,foreground:stationFront
 });
 // MAGNET MAYHEM
 // A knocked-out rival sticks flat to the wall for a beat, then is
 // thrown back in. 0 while pinned, 1 on landing.
 const PIN=.14,BACK=.58,back=(w,p)=>unit((time(w)-p.rescue.at-PIN)/BACK);
 const rails=[{x:1,z:0,name:'RIGHT'},{x:0,z:1,name:'BOTTOM'},
  {x:-1,z:0,name:'LEFT'},{x:0,z:-1,name:'TOP'}];
 const railGap=(p,i)=>i%2?3.4-p.z*rails[i].z:4.65-p.x*rails[i].x;
 const reach=a=>2.18+.16*(a.round-1);
 const targets=w=>w.play.pod?[w.play.pod]:w.b;
 function field(w){
  const a=w.play;
  if(w.t>=a.end&&a.round<6){
   a.round++;a.end+=5;a.hot=(a.hot+(rnd(a,a.round+12)<.5?1:3))%4
  }
  if(a.pod&&!a.pod.coast&&!a.pod.rescue){
   const d=a.pod;
   d.x+=(2.9*cos(w.t*1.32)-d.x)*.065;d.z+=(2*sin(w.t*1.65)-d.z)*.065
  }
 }
 function magnetInit(w){
  startGrid(w);
  Object.assign(w.play,{hot:Math.floor(4*rnd(w.play,1)),round:1,end:5,zaps:[]});
  if(w.b.length===1)w.play.pod={x:0,z:0,started:true}
 }
 const targetable=(w,q)=>active(q)&&!q.rescue&&!q.coast&&!(q.guardUntil>w.t);
 function nearby(w,p){
  return targets(w).filter(q=>p!==q&&targetable(w,q)&&len(p,q)<=reach(w.play))
 }
 function pulse(w,p){
  p.pulseAt=w.t;p.burstAt=w.t+.10;p.wait=1.19;
  F.fx(w,p,'punch')
 }
 function magneticStep(w){
  const a=w.play;
  a.zaps=(a.zaps||[]).filter(f=>w.t-f.at<.54);
  F.separate(w,.72);
  // Resolve a burst from a snapshot of the circle. Simultaneous
  // attackers can trade hits. Closest attacker gets each physical push.
  const impacts=new Map();
  for(const [i,p] of w.b.entries()){
   if(!active(p)||p.rescue||p.burstAt==null||p.burstAt>w.t+.001)continue;
   p.burstAt=null;
   const list=nearby(w,p);
   if(!list.length){F.say(w,p,'Closer!',.3);p.wait=.67}
   for(const q of list){
    const dist=len(p,q)-.00001*rnd(a,3000+i+13*Math.round(w.t*20));
    if(impacts.has(q)&&impacts.get(q).dist<dist)continue;
    impacts.set(q,{p,i,dist})
   }
  }
  for(const [q,{p,i,dist}] of impacts){
   const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz)||1;
   const power=2.38+.255*(a.round-1)+.74*(1-unit(dist/reach(a)));
   if(q!==a.pod&&!C.shove(w,p,q,{distance:power,guard:.84}))continue;
   q.coast={by:i,at:w.t,rail:a.hot,x:q.x,z:q.z,dx:dx/d,dz:dz/d,range:power};
   p.flashAt=w.t
  }
  for(const q of targets(w)){
   if(!active(q))continue;
   if(q.rescue){
    const hit=q.rescue,t=unit((w.t-hit.at-PIN)/BACK);
    q.x=hit.x*(1-t)+hit.toX*t;q.z=hit.z*(1-t)+hit.toZ*t;
    q.vx=q.vz=0;q.hit=0;q.air=.01;
    if(t>=1){q.air=0;q.rescue=null;q.guardUntil=w.t+.83}
    continue
   }
   const c=q.coast;
   if(!c)continue;
   const f=unit((w.t-c.at)/.25);
   if(q===a.pod){
    const power=c.range*f*(2-f);
    q.x=clamp(c.x+c.dx*power,-4.65,4.65);
    q.z=clamp(c.z+c.dz*power,-3.4,3.4)
   }
   const rail=rails.findIndex((r,j)=>railGap(q,j)<.08&&c.dx*r.x+c.dz*r.z>.08);
   if(rail>=0&&f>0){
    const p=w.b[c.by],points=rail===c.rail?2:1;
    if(active(p)){
     p.score+=points;p.wait=min(p.wait,.48);F.say(w,p,(points===2?'GOLD':'KO')+' +'+points,.58);
     F.fx(w,p,'dance');a.zaps.push({x:q.x,z:q.z,at:w.t,by:c.by,points})
    }
    q.coast=null;
    const k=rnd(a,5011+w.b.indexOf(q)+53*Math.round(w.t*20))*2*PI;
    q.rescue={at:w.t,x:q.x,z:q.z,toX:cos(k)*1.57,toZ:sin(k)*1.24};
    q.burstAt=null;q.guideUntil=0;q.air=.01;q.wait=0;
    if(q!==a.pod){F.fx(w,q,'bump');F.say(w,q,'KO!',.58)}
   }else if(f>=.999)q.coast=null
  }
 }
 function magnetCue(w,i){
  const p=w.b[i];
  if(!p)return 'Blast rivals into walls! Gold scores double!';
  if(p.rescue)return 'Back in a flash!';
  if(p.flashUntil>w.t)return p.flash;
  return !p.wait&&nearby(w,p).length?'Pulse now!':'Move close and tap Pulse!'
 }
 const loft=(w,p)=>p.rescue?1.72*sin(PI*back(w,p)):0;
 F.add(55,{
  title:'Magnet Mayhem',kind:'solo',seconds:30,action:'Pulse',
  short:'Pulse nearby rivals into the walls. Gold scores double!',
  lesson:()=>({goal:'Knock rivals into the walls!',
   how:'Move close and tap Pulse to blast everyone nearby. Your pulse grows stronger every 5 seconds!',
   points:'Each knockout scores 1. Hit the gold wall for 2. Bounce right back into play!'}),
  init:magnetInit,before:field,step:magneticStep,skill:pulse,
  ready:(w,p)=>p.wait<=.1&&!p.rescue&&!p.coast,
  speed:(w,p)=>p.rescue?0:4.74,
  inRange:(w,i)=>!!(w.b[i]&&!w.b[i].wait&&nearby(w,w.b[i]).length),
  hint:magnetCue,
  banner(w){const a=w.play;return (a.round===6?'MAX POWER! · ':'')+'Gold wall · '+rails[a.hot].name+' ×2'},
  bot(w,p,i){
   if(p.look>w.t)return [p.mx,p.mz,false];
   p.look=w.t+.22+.15*rnd(w.play,i*27+Math.round(w.t*20));
   const q=targets(w).filter(v=>active(v)&&v!==p&&!v.rescue).sort((a,b)=>len(p,a)-len(p,b))[0];
   if(!q)return [-p.x,-p.z,false];
   const k=rails[w.play.hot],d=len(q,p);
   return [q.x-p.x-k.x*.76,q.z-p.z-k.z*.76,d<reach(w.play)*(.68+.17*rnd(w.play,41*i+w.play.round))&&targetable(w,q)]
  },
  height:loft,
  hud:magnetHud,fallback:magnetFlat
 });
 // Where the drawn case is, also while it bounces loose. The case
 // bounces out into another lane after a collision rather than vanishing.
 function showPrize(w){
  const p=holder(w),a=w.play,b=bag(w);
  if(p)return {x:p.x,z:p.z,y:1.32+.73*flight(w,p)};
  const f=unit(1-(a.available-time(w))/.29);
  if(b.fromX!=null&&f<1)return {x:b.fromX+(b.x-b.fromX)*f,z:b.fromZ+(b.z-b.fromZ)*f,y:.1+1.32*(1-f)+sin(PI*f)*.83};
  return {x:b.x,z:b.z,y:.11}
 }
 // A round badge on the screen edge for something that matters out of view.
 const calm=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const wide=ctx=>ctx.canvas?.clientWidth||ctx.canvas?.width||0;
 function badge(ctx,dir,y,size,fill,paint,inward=true){
  const W=wide(ctx),x=dir<0?size*1.12:W-size*1.12;
  ctx.save();ctx.translate(x,y);ctx.scale(dir<0?1:-1,1);
  ctx.lineJoin='round';ctx.lineWidth=size*.3;ctx.strokeStyle='#24113e';ctx.fillStyle=fill;
  const tip=inward?1:-1;
  ctx.beginPath();ctx.moveTo(size*.62*tip,-size*.72);ctx.lineTo(size*1.56*tip,0);ctx.lineTo(size*.62*tip,size*.72);ctx.closePath();ctx.stroke();ctx.fill();
  ctx.beginPath();ctx.arc(0,0,size,0,PI*2);ctx.stroke();ctx.fill();
  paint(size);ctx.restore()
 }
 // On a close phone camera the gates are out of view. Each ram that is
 // about to enter shows its face on the edge it will come from.
 function stationHud(w,i,{ctx,project}){
  const t=time(w),W=wide(ctx);
  if(i<0||!W)return;
  for(const h of w.play.herd){
   if(t<w.play.start+.06||t>h.go+h.travel*.5)continue;
   const v=path(h,t),[x,y,u]=project(v.x,h.from,.3);
   if(x>-.35*u&&x<W+.35*u)continue;
   const run=t>=h.go,wind=unit((t-w.play.start)/(h.go-w.play.start)),size=clamp(u*.31,13,24)*(run?1.16:.7+.3*wind);
   badge(ctx,-h.dir,y+(calm?0:sin(t*46+h.from)*size*.13*(run?1:wind)),size,run?'#ff4467':'#ff9d3c',k=>{
    const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x*k,y*k,r*k,0,PI*2);ctx.fill()};
    for(const s of [-1,1]){dot(s*.5,-.16,.33,'#fff3d1');dot(s*.5,-.12,.13,'#b98d62')}
    dot(0,.08,.47,'#3a1d4c');dot(0,.42,.25,'#9a6c8c');
    for(const s of [-1,1])dot(s*.19,.02,.11,run?'#ffe35c':'#fff')
   })
  }
 }
 function stationCues(ctx,w,i,project){
  const a=w.play,t=time(w),c=F.courtCue(ctx,project);
  ctx.save();
  for(const h of a.herd){
   if(t>h.go+h.travel)continue;
   const from=path(h,t),x=clamp(from.x,-4.83,4.83),end=4.83*h.dir;
   if(abs(end-x)<.04)continue;
   ctx.beginPath();c.line(x,from.z-.585,true);c.line(end,h.to-.585);
   c.line(end,h.to+.585);c.line(x,from.z+.585);ctx.closePath();
   ctx.fillStyle=t<h.go?'#ff27444d':'#ff4c4e12';ctx.fill();
   if(t<h.go){ctx.setLineDash([.18*c.unit,.1*c.unit]);c.stroke('#ff613a',.029);ctx.setLineDash([])}
   if(t<h.go){
    for(let j=0;j<3;j++){
     const dx=h.dir*(-4.48+j*.327);
     ctx.beginPath();c.line(dx,h.from-.22,true);c.line(dx+.18*h.dir,h.from);c.line(dx,h.from+.22);
     c.stroke('#ffdc8d',.093,'#bb1a3e',.096)
    }
   }
  }
  const p=holder(w),v=bag(w);
  c.ring(v,p?.65:.88);c.stroke('#ffcb29',.094,'#723046',.073);
  if(p){
   c.ring(v,.78,p.carried/20);c.stroke('#fff9d5',.077);
   if(t<a.available){c.ring(p,.87,unit((a.available-t)/(p.score?.88:1.06)));c.stroke('#4efffa',.057)}
  }
  if(a.handoff&&t-a.handoff.at<.44){
   const k=unit((t-a.handoff.at)/.44);
   ctx.globalAlpha=1-k;
   c.ring(a.handoff,.52+k*1.05);c.stroke('#fff9af',.123);ctx.globalAlpha=1
  }
  if(w.b[i]?.diveUntil>t){c.ring(w.b[i],.52);c.stroke('#fffec0',.055)}
  ctx.restore()
 }
 // The gold wall can be off a close phone picture. Point the way to it.
 function magnetHud(w,i,{ctx,project}){
  const r=rails[w.play.hot],W=wide(ctx);
  if(i<0||!W||!r.x)return;
  const [x,y,u]=project(4.7*r.x,-2.7,.3);
  if(x>-6&&x<W+6)return;
  const size=clamp(u*.33,14,24);
  badge(ctx,r.x,y,size,'#ffd23f',k=>{
   ctx.scale(r.x<0?1:-1,1);ctx.fillStyle='#3a1d10';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='1000 '+k*1.06+'px system-ui';ctx.fillText('+2',0,k*.06)
  },false)
 }
 function magnetCues(ctx,w,i,project){
  const a=w.play,c=F.courtCue(ctx,project),t=time(w),r=rails[a.hot];
  ctx.save();
  const rail=j=>c.line(4.73*r.x+j*4.58*r.z,3.5*r.z+j*3.37*r.x,j===-1,.355);
  ctx.beginPath();rail(-1);rail(1);c.stroke('#ffdc44',.129,'#be4923',.084);
  for(const p of w.b){
   if(!active(p))continue;
   if(!p.wait&&!p.rescue&&p===w.b[i]){
    ctx.save();ctx.setLineDash([.175*c.unit,.15*c.unit]);
    c.ring(p,reach(a));c.stroke('#76f5ff',.042);
    ctx.restore();
    for(const q of nearby(w,p)){c.ring(q,.53);c.stroke('#fff690',.075,'#512077')}
   }
   if(t-p.pulseAt<.36){
    const k=unit((t-p.pulseAt)/.36);
    ctx.globalAlpha=1-k;
    c.ring(p,.22+reach(a)*Math.sqrt(k));c.stroke('#abffff',.128,'#367af9',.064);ctx.globalAlpha=1
   }
   if(p.guardUntil>t&&!p.rescue){c.ring(p,.57);c.stroke('#7de7ff',.048)}
  }
  for(const hit of a.zaps||[]){
   const k=unit((t-hit.at)/.54);
   ctx.globalAlpha=1-k*k;
   c.ring(hit,.39+k*.87);c.stroke(hit.points===2?'#ffe361':'#ff758e',.114);
  }
  ctx.restore()
 }
 function floor(ctx,project,base,rim){
  const [x,y]=project(-5,-3.85),[x2,y2]=project(5,3.85);
  ctx.fillStyle=base;ctx.fillRect(x,y,x2-x,y2-y);
  ctx.lineWidth=5;ctx.strokeStyle=rim;ctx.strokeRect(x,y,x2-x,y2-y)
 }
 function stationFlat(ctx,w,project,i=-1){
  const t=time(w);floor(ctx,project,'#efc58b','#157982');
  for(let row=-2;row<=2;row++)for(let j=-4;j<=4;j++){
   const [x,y,u]=project(j,lane(row+2));
   ctx.fillStyle=(j+row)%2?'#f1b26c':'#ffda94';ctx.fillRect(x-.49*u,y-.48*u,.98*u,.96*u)
  }
  for(const side of [-1,1]){
   for(let j=-9;j<=9;j++){
    const [x,y,u]=project(j*.51,side*3.65);
    ctx.fillStyle=j%2?'#008b9a':'#fffad4';ctx.fillRect(x-.24*u,y-.1*u,.49*u,.19*u)
   }
  }
  stationCues(ctx,w,i,project);
  for(const h of w.play.herd){
   if(t<h.go||t>h.go+h.travel)continue;
   const v=path(h,t),[x,y,u]=project(v.x,v.z);
   ctx.save();ctx.translate(x,y);ctx.scale(u*h.dir,u);
   const dot=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill()};
   const hop=Math.abs(sin(t*15));
   ctx.translate(0,-.1*hop);
   for(const d of [-1,1])dot(.29*d-.12+.09*hop,.069,.113,'#382047');
   dot(-.21,-.24,.42,'#d45632');dot(.24,-.35,.395,'#663342');
   dot(.52,-.26,.166,'#ffb679');dot(.15,-.65,.19,'#ffeaba');
   dot(.39,-.47,.086,'#fff');dot(.425,-.47,.047,'#241235');ctx.restore()
  }
 }
 function stationFront(ctx,w,project){
  const b=showPrize(w),[x,y,u]=project(b.x,b.z);
  ctx.save();ctx.translate(x,y-(.1+b.y*.55)*u);ctx.scale(u,u);
  ctx.lineWidth=.055;ctx.strokeStyle='#421530';ctx.strokeRect(-.17,-.57,.34,.23);
  ctx.fillStyle='#ffc718';ctx.fillRect(-.46,-.45,.92,.54);ctx.strokeRect(-.46,-.45,.92,.54);
  ctx.fillStyle='#fff7a1';ctx.fillRect(-.415,-.397,.83,.094);
  ctx.fillStyle='#914124';
  for(const d of [-1,1])ctx.fillRect(.32*d-.034,-.45,.068,.54);
  ctx.fillStyle='#fff';ctx.fillRect(-.091,-.21,.18,.16);ctx.strokeRect(-.091,-.21,.18,.16);
  ctx.restore()
 }
 function magnetFlat(ctx,w,project,i=-1){
  floor(ctx,project,'#493981','#90cdff');
  const c=F.courtCue(ctx,project);c.ring({x:0,z:0},1.39);c.stroke('#8a78d9',.065);
  for(const [j,r] of rails.entries()){
   const x=r.x,z=r.z;
   const n=x?3:4;
   for(let h=-n;h<=n;h++){
    const [a,b,u]=project(x*4.79+z*h,z*3.61+x*h);
    ctx.fillStyle=j===w.play.hot?'#ffcb28':h%2?'#4ef6f4':'#8a72fe';
    ctx.fillRect(a-u*(x?.14:.44),b-u*(z?.13:.38),u*(x?.28:.88),u*(z?.26:.76))
   }
   ctx.beginPath();c.line(x*1.42,z*1.42,true);c.line(x*4.48,z*3.18);c.stroke('#a98eee',.061);
  }
  if(w.play.pod){
   const [x,y,u]=project(w.play.pod.x,w.play.pod.z,loft(w,w.play.pod));
   ctx.fillStyle='#efffff';ctx.beginPath();ctx.arc(x,y-u*.22,u*.44,0,PI*2);ctx.fill();
   ctx.fillStyle='#204059';ctx.fillRect(x-.34*u,y-u*.31,.68*u,.18*u)
  }
  magnetCues(ctx,w,i,project)
 }
})();
