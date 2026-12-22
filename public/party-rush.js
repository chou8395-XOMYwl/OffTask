// Tide Riders and Fuse Garden. Shared 20 Hz rules for the room, preview,
// practice and motion prediction. Rendering never awards points.
(()=>{
 const C=globalThis.PartyCore,F=C.festival;
 const {clamp,rand,len}=F,{PI,sin,cos,min,max,abs,round,floor,hypot}=Math,tau=PI*2;
 const unit=v=>clamp(v,0,1),time=w=>w.visualT??w.t,seconds=30;
 const ink=0x262152,white=0xfff7dd,teal=0x4effcd,gold=0xffcf36,red=0xff4160;
 const paint=[0xff288e,0x92dd1a,0xff8b14,0x228afa,0xb678ff,0x05cdaa,0xff4e4e,0x1275db,0xe6d10a,0x9834ff,0x35bb63,0xff63d4];
 const css=c=>'#'+c.toString(16).padStart(6,'0');
 const active=p=>!p.left&&p.started;
 // Five instanced layers shared by all riders or flowerbeds. Reuse the
 // same primitive list for the lightweight, no-WebGL court.
 function makeArt(root,A,g,draw,colors){
  const {T,deck}=A;
  deck(root,...colors);
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const pools=[],pose=new T.Object3D(),color=new T.Color();
  function pool(name,geo,n,bright=false){
   const o=new T.InstancedMesh(geo,bright?new T.MeshBasicMaterial():new T.MeshPhongMaterial({shininess:21}),n);
   o.name='rush'+g+name;o.frustumCulled=false;
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(o);pools.push(o);
   return (c,x,y,z,a,b,d,turn=0,tilt=0,lean=0)=>{
    if(!(a>0&&b>0&&d>0)||o.count>=n)return;
    pose.position.set(x,y,z);pose.rotation.set(tilt,turn,lean,'YXZ');
    pose.scale.set(a,b,d);pose.updateMatrix();
    o.setMatrixAt(o.count,pose.matrix);o.setColorAt(o.count++,color.setHex(c))
   }
  }
  const tools={still,oval:pool('ovoids',new T.SphereGeometry(1,10,7),540),
   block:pool('planks',new T.BoxGeometry(1,1,1),264),
   disk:pool('discs',new T.CylinderGeometry(1,1,1,22),160),
   ring:pool('rims',new T.TorusGeometry(1,.071,6,32).rotateX(PI/2),68,true),
   glow:pool('spark',new T.SphereGeometry(1,7,4),448,true)};
  return (w,t,i)=>{
   for(const o of pools)o.count=0;
   draw(w,i,tools);
   for(const o of pools){
    o.visible=o.count>0;if(!o.visible)continue;
    o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true
   }
  }
 }
 function flat(ctx,w,project,me,draw){
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  function blob(c,x,y,z,a,b,d,turn=0){
   if(!(a>0&&b>0&&d>0))return;
   const [u,v,k]=project(x,z);
   ctx.beginPath();ctx.ellipse(u,v-y*.56*k,k*a,k*max(b*.48,d*.76),turn,0,tau);
   ctx.fillStyle=css(c);ctx.fill()
  }
  function block(c,x,y,z,a,b,d,turn=0){
   const [u,v,k]=project(x,z);
   ctx.save();ctx.translate(u,v-y*.56*k);ctx.rotate(-turn);
   ctx.fillStyle=css(c);ctx.fillRect(-k*a/2,-k*max(b,d*.77)/2,k*a,k*max(b,d*.77));ctx.restore()
  }
  function ring(c,x,y,z,a,b,d){
   const [u,v,k]=project(x,z);
   ctx.beginPath();ctx.ellipse(u,v-y*.56*k,a*k,d*k*.76,0,0,tau);
   ctx.save();
   if(w.g===56&&a>1)ctx.globalAlpha=.61;
   ctx.lineWidth=max(1.5,(w.g===56?.05:.095)*k*a);ctx.strokeStyle=css(c);ctx.stroke();ctx.restore()
  }
  draw(w,me,{oval:blob,disk:blob,glow:blob,ring,block,still,flat:true})
 }
 function label(c,word,x,y,u,color=white,size=.3){
  const font=clamp(size*u,10,32);
  c.font='1000 '+font+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=max(3,font*.26);c.strokeStyle=css(ink);c.lineJoin='round';
  c.strokeText(word,x,y);c.fillStyle=css(color);c.fillText(word,x,y)
 }
 // The finish order is measured in centiseconds. Before finishing,
 // compare decimeters. A 320.00 m finisher beats any unfinished board.
 const course=320,finish=course*10;
 const raceResult=n=>n>=finish?(seconds-(n-finish)/100).toFixed(2)+'s':(n/10).toFixed(1)+'m';
 function surfInit(w){
  const a=w.play,n=w.b.length;
  a.seed=w.seed;a.sails=n<4?1:n<8?2:3;
  a.tides=Array.from({length:10},(_,j)=>{
   const start=2.7+2.73*j;
   const spread=a.sails===1?2.82:a.sails===2?1.26:.65;
   const half=(a.sails===1?1.61:a.sails===2?1.26:1.1)-.27*j/9;
   // Give the entire field a reachable opener. Later gates alternate
   // direction and the current changes during the approach.
   const x=(j%2?1:-1)*(rand(w.seed+4)>.5?1:-1)*spread*(j?.56+.44*rand(w.seed+j*3):.23);
   return {start,x,half}
  });
  w.b.forEach((p,i)=>{
   const cols=n<=6?n:Math.ceil(n/2),row=floor(i/cols);
   Object.assign(p,{x:((i%cols+.5)/cols-.5)*8.6,z:n<=6?1.64:1.18+.93*row,
    dx:0,dz:-1,vx:0,vz:0,carve:0,meters:0,stageY:.16,stageScale:n>7?.84:.96,
    nextGate:0,fastUntil:-1,rideUntil:-1,surgeUntil:-1,caught:-1,catchAt:-2,finishMs:null,started:false,liftAt:-5,landed:-5,drift:0,foamAt:-5})
  })
 }
 const flow=(a,t)=>sin(t*1.9+a.seed)*(.48+.031*t)+.34*sin(3.1*t+2*a.seed);
 const gap=(a,j,g)=>g.x+(j-(a.sails-1)/2)*(9.1/a.sails);
 const crest=(g,t)=>1.6+(t-g.start)*2.49;
 function nearestGate(a,p,g){
  let dest=gap(a,0,g);
  for(let j=1;j<a.sails;j++){
   const x=gap(a,j,g);
   if(abs(x-p.x)<abs(dest-p.x))dest=x
  }
  return dest
 }
 function approach(w,p){
  const g=w.play.tides[p.nextGate];
  if(!g)return null;
  const x=nearestGate(w.play,p,g);
  return {g,x,inside:abs(p.x-x)<=g.half,left:(p.z-crest(g,w.t))/2.49}
 }
 // Take-off and touchdown are authoritative. Both renderers sample
 // the same flight arc, including a delayed but valid Surge.
 const jumpLength=.79;
 const airPhase=(w,p)=>unit((time(w)-(p.liftAt??-5))/jumpLength);
 const flight=(w,p)=>4.52*airPhase(w,p)*(1-airPhase(w,p));
 const late=(w,p)=>w.t-p.catchAt<=.251&&p.caught!==p.nextGate-1;
 // A paddle reserves the next crest for .86s. Only charge the remaining
 // cooldown when it connects so an early press can be tried again.
 function surfBoost(w,p){
  p.wait=p.surgeUntil>=w.t?1.02+p.surgeUntil-w.t:1.88;
  p.caught=p.nextGate-1;p.fastUntil=w.t+1.39;p.surgeUntil=-1;
  p.liftAt=w.t;p.landing=w.t+jumpLength;
  w.play.lastSurf=w.t;w.play.surfer=w.b.indexOf(p);
  F.say(w,p,'Surge!',.56);F.fx(w,p,'jump')
 }
 function surfSkill(w,p){
  if(late(w,p)){surfBoost(w,p);return}
  p.wait=.86;p.surgeUntil=w.t+.86;
  p.paddle=w.t+.38;
  F.say(w,p,'Paddle!',.32)
 }
 // Resolve the wake after moving the whole pack. Simultaneous jumps
 // cannot stun-lock each other. The wake changes a line, never a timer.
 function touchdown(w,p,i){
  p.landed=w.t;p.landing=null;
  let splashed=0;
  for(const [j,q] of w.b.entries()){
   if(i===j||!active(q)||q.finishMs!=null||q.landing||w.t-q.landed<.34||w.t-q.foamAt<.82)continue;
   if(len(q,p)>1.58)continue;
   q.foamAt=w.t;q.hit=1;q.drift=(q.x>p.x||q.x===p.x&&j>i?1:-1)*4.6;
   F.say(w,q,'Splash!',.45);F.fx(w,q,'bump');splashed++
  }
  if(splashed){
   w.play.wake=w.t;w.play.leaper=i;F.say(w,p,'Splashed '+splashed+'!',.57)
  }
 }
 function surfStep(w){
  const a=w.play,t=w.t;
  let leader=0;
  // A departed finisher no longer owns the live photo finish.
  a.first=null;
  for(const p of w.b)if(active(p)){
   leader=max(leader,p.meters);
   if(p.finishMs!=null)a.first=min(a.first??seconds*1000,p.finishMs)
  }
  // Track the front of the pack. Riders behind the leader stay on deck,
  // and gain a modest draft only when following another board's wake.
  const draft=w.b.map(p=>active(p)&&w.b.some(b=>active(b)&&b.finishMs==null&&
   b.meters-p.meters>1&&b.meters-p.meters<18&&abs(p.x-b.x)<.46));
  for(const [i,p] of w.b.entries()){
   p.drift??=0;p.liftAt??=-5;p.landed??=-5;p.foamAt??=-5;
   if(p.left||p.finishMs!=null)continue;
   p.vx=p.vz=0;
   if(!p.started)continue;
   const stick=w.at-p.press<760?p.mx:0;
   p.carve+=(stick-p.carve)*.49;
   const water=flow(a,t);
   p.x=clamp(p.x+.05*(p.carve*5.58+(p.landing?0:water)+p.drift),-4.56,4.56);
   p.drift*=.76;
   p.dx=.61*p.carve;p.dz=-1;p.stageRoll=-.32*p.carve;
   const cruise=.89+min(1.94,(leader-p.meters)*.088)+(i%2?.12:-.12);
   p.z+=(cruise-p.z)*.11;

   const g=a.tides[p.nextGate];
   if(g&&crest(g,t)>=p.z){
    const off=abs(p.x-nearestGate(a,p,g));
    p.nextGate++;
    if(off<=g.half){
     p.gates=(p.gates||0)+1;p.catchAt=t;p.rideUntil=t+1.55;
     if(p.surgeUntil>=t)surfBoost(w,p);
     else F.say(w,p,'Wave!',.44)
    }else{
     p.splashAt=t;p.hit=1;F.say(w,p,'Wipeout!',.54)
    }
   }
   const turbo=p.fastUntil>t;
   p.draft=draft[i];
   const rate=8.35+(p.rideUntil>t?4.65:0)+(turbo?5.7:0)+(p.draft?1.08:0)+(p.paddle>t?1.6:0)
    -(t-p.splashAt<.62?4.5:0)-(t-p.foamAt<.56?2.7:0);
   const old=p.meters;
   p.meters=min(course,old+rate*.05);
   if(p.meters>=course){
    p.finishMs=10*round(100*(t-.05+(course-old)/rate));
    p.score=finish+max(0,seconds*100-p.finishMs/10);p.stageRoll=p.carve=0;
    a.first=min(a.first??seconds*1000,p.finishMs);
    F.say(w,p,raceResult(p.score),1.25);F.fx(w,p,'dance')
   }else p.score=floor(p.meters*10)
  }
  for(const [i,p] of w.b.entries())if(active(p)&&p.finishMs==null&&p.landing&&t>=p.landing)touchdown(w,p,i);
  // Separate boards gently, not by teleporting a trailing player onto
  // an earlier wave. Disabled and finished seats never obstruct a gate.
  for(const [i,p] of w.b.entries()){
   if(!active(p)||p.finishMs!=null)continue;
   for(let j=0;j<i;j++){
    const q=w.b[j];
    if(!active(q)||q.finishMs!=null)continue;
    const d=len(p,q);
    if(d>=.64||abs(flight(w,p)-flight(w,q))>.48)continue;
    const f=(.64-d)*.36,dx=d?(p.x-q.x)/d:1,dz=d?(p.z-q.z)/d:0;
    for(const [r,dir] of [[p,1],[q,-1]]){
     r.x=clamp(r.x+dir*dx*f,-4.56,4.56);
     r.z=clamp(r.z+dir*dz*f,.47,3.1)
    }
   }
  }
  if(a.first!=null&&w.b.every(p=>p.left||p.finishMs!=null)&&t*1000-a.first>=990)a.finished=true
 }
 function surfBot(w,p,i){
  if(p.finishMs!=null)return [0,0,false];
  if(!p.started)return [p.x>0?-.26:.26,0,false];
  const q=approach(w,p);
  if(!q)return [0,0,w.t>28];
  const skill=rand(w.play.seed+13*p.nextGate+8*i+1);
  const offset=(rand(w.play.seed+i*72+p.nextGate)-.5)*q.g.half*(skill<.22?3.08:1.4);
  const x=clamp((q.x+offset-p.x)*1.5,-1,1);
  return [x,0,q.left<.36+.45*skill&&skill>.31&&p.wait<=0]
 }
 function surfHint(w,i){
  const p=w.b[i];
  if(!p)return 'Steer between the flags · Surge on teal!';
  if(p.finishMs!=null)return 'Finish · '+raceResult(p.score);
  if(w.t-p.foamAt<.50)return 'Splashed! Steer back!';
  if(late(w,p)&&p.wait<=0)return 'Tap Surge now!';
  const q=approach(w,p);
  if(p.landing)return 'Aim for a rival!';
  if(p.fastUntil>w.t)return 'Surge! · '+floor(p.meters)+'m';
  if(!q)return 'Paddle to the finish!';
  if(!q.inside)return (q.x>p.x?'Right':'Left')+' · Steer between the flags';
  if(p.surgeUntil>w.t)return 'Keep between the flags!';
  return q.left<=.86&&p.wait<=0?'Tap Surge now!':p.draft?'In the slipstream!':'Hold your line · Watch the wave'
 }
 function surfBanner(w){
  const a=w.play;
  if(a.first!=null){
   const leaders=w.b.flatMap((p,i)=>!p.left&&p.finishMs===a.first?[i]:[]);
   return (leaders.length===1?'P'+(leaders[0]+1)+' first':'Photo tie!')+' · '+(a.first/1000).toFixed(2)+'s'
  }
  if(w.t-a.wake<.49)return 'P'+(a.leaper+1)+' splashes the pack!';
  if(w.t-a.lastSurf<.52)return 'P'+(a.surfer+1)+' rides the surge!';
  const j=a.tides.findIndex(g=>crest(g,w.t)<3.1);
  if(j<0)return 'Sprint to 320m!';
  if(w.t<2)return 'Steer between the flags · Surge on teal!';
  const current=flow(a,w.t);
  return 'Wave '+(j+1)+'/10 · Current '+(abs(current)<.29?'calm':current>0?'→':'←')
 }
 // Three layers of flowing water move at different speeds. The white
 // breaker is the exact scoring line, including the rotating sail flags.
 function surfDraw(w,me,{oval,disk,ring,block,glow,still}){
  const a=w.play,clock=time(w),t=still?0:clock;
  for(let j=0;j<10;j++){
   const x=(j-4.5)*.994;
   block([0x009ed3,0x0aafda,0x0bb5db,0x15bddb,0x0fcae2][min(j,9-j)],x,.012,0,1,.015,7.89)
  }
  // Receding foam and paired white streaks point towards the horizon.
  for(let j=0;j<11;j++){
   const x=sin(j*2.52)*4.3,z=(j*3.43+t*3.29)%7.5-3.75;
   glow(0x7df6ff,x,.036,z,.018,.012,.23+.07*sin(t+j))
  }
  for(let j=0;j<44;j++){
   const z=(j*4.27+t*(.94+.21*(j%4)))%7.5-3.75;
   const x=8.89*(rand(j+33)-.5)+.28*sin(t*1.91+j);
   const r=.12+.06*cos(j+2.3*t);
   glow(j%3?0x44d8ef:0xb6faff,x,.034,z,r,.012,.029);
   if(j%2)glow(0x59e2fc,x+.23,.032,z+.061,.097,.01,.022)
  }
  for(const d of [-1,1]){
   for(let j=0;j<13;j++){
    const z=(j*.58+t*1.4)%7.54-3.75;
    oval(j%2?0xff7248:white,4.92*d,.103,z,.148,.14,.24)
   }
   // Scroll miniature palm islands down the breakwater. The racing
   // surface stays clear all the way out to the ropes.
   for(let j=0;j<2;j++){
    const z=(j*4.5+1+d*.92+t*1.47)%9-4.5;
    if(abs(z)>3.9)continue;
    const k=unit((3.9-abs(z))/.7),x=d*5.45;
    oval(0x83fbff,x,-.047,z,.62*k,.13,.84*k);
    oval(0xffcf74,x,.004,z,.565*k,.225*k,.76*k);
    oval(0x96e85d,x,.12*k,z,.4*k,.162*k,.5*k);
    for(let n=0;n<5;n++)disk(n%2?0xbb6853:0xe28c48,x+d*n*.035*k,(.27+n*.126)*k,z,.086*k,.14*k,.086*k);
    for(let n=0;n<6;n++){
     const phi=tau*n/6+.18*sin(t*2.1);
     oval(n%2?0x00ba83:0x5bd455,x+k*(d*.14+.22*sin(phi)),k*(.81+.052*sin(t*2+n)),z+.22*k*cos(phi),.116*k,.078*k,.368*k,phi,.29)
    }
    oval(gold,x+.08*d*k,.68*k,z+.105*k,.09*k,.11*k,.094*k)
   }
   // Tiki pylons and little bright parasols mark the distant breakwater.
   const x=4.42*d;
   disk(0x7b3850,x,.27,-3.57,.14,.55,.14);
   disk(white,x,.56,-3.57,.256,.092,.256);
   for(let j=0;j<8;j++){
    const h=tau*j/8;
    oval(j%2?0xff4771:white,x+.226*sin(h),.73,-3.57+.226*cos(h),.149,.11,.27,h,.39)
   }
   oval(gold,x,.97,-3.57,.094,.094,.094)
  }
  for(const g of a.tides){
   const z=crest(g,clock);
   if(z<-3.83||z>3.83)continue;
   const foam=still?0:sin(clock*7)*.03;
   for(let j=0;j<41;j++){
    const x=(j-20)*.239;
    if(abs(x-nearestGate(a,{x},g))<g.half)continue;
    const roll=.5+.5*sin(j*.55+t*4);
    const y=.14+.075*cos(j*2+t*6)+.095*roll;
    oval(0x0982d9,x,y*.29,z-.34,.284,.173+y*.43,.49);
    if(j%2)glow(0x63efff,x,y+.11,z-.26,.17,.136,.15);
    oval(0x016dbd,x,y,z-.09,.272,.18+y,.29);
    glow(j%3?white:0xccf8ff,x,.174+y+foam,z+.022,.23,.125,.165);
    if(j%3===0)glow(white,x,y+.412,z-.08,.05,.079,.05)
   }
   for(let k=0;k<a.sails;k++){
    const x=gap(a,k,g);
    // The wave curves up into the takeoff ramp.
    for(let n=0;n<4;n++)block(n===3?0x60ffe9:0x00ccaf,x,.055+.027*n,z+.57-.18*n,2*g.half,.048,.19,0,.14);
    // A teal runway behind each gate is exactly one arm window long.
    block(0x13e5c3,x,.036,z+min(3.78-z,2.14)/2,2*g.half,.024,min(3.78-z,2.14));
    for(let j=0;j<3;j++)for(const d of [-1,1]){
     const row=z+.23+j*.39;
     if(row>3.74)continue;
     block(white,x+d*.19,.076,row,.087,.049,.47,d*.87)
    }
    block(teal,x,.09,z,2*g.half,.067,.091);
    for(const d of [-1,1]){
     const side=x+d*g.half;
     oval(red,side,.11,z,.19,.14,.211);
     disk(ink,side,.54,z,.046,.96,.046);
     oval(gold,side,1.02,z,.086,.076,.086);
     for(let j=0;j<5;j++){
      const size=.43-.07*j;
      block(j===1?white:red,side-d*size*.5,.907-.075*j,z+.04*sin(j+6*t),size,.08,.041)
     }
    }
   }
  }
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const {x,z}=p,lift=flight(w,p),y=.114+.018*sin(7*t+1.82*i)+lift;
   const touchdown=unit((clock-p.landed)/.52),foam=unit((clock-max(p.splashAt??-9,p.foamAt))/.63);
   if(lift>0){
    oval(0x087cb3,x,.048,z,.39,.021,.64);
    ring(gold,x,.065,z,1.56,.78,1.56)
   }
   if(touchdown>0&&touchdown<1){
    const size=.45+1.13*(1-(1-touchdown)**3);
    ring(white,x,.092,z,size,.7,size);
    if(!still)for(let n=0;n<12;n++){
     const ph=tau*n/12;
     glow(n%3?white:teal,x+size*cos(ph),.14+sin(PI*touchdown)*(.48+.25*(n%2)),z+size*sin(ph),.063,.158*(1-touchdown),.066)
    }
   }
   if(foam<1&&!still)for(let n=0;n<7;n++){
    const ph=tau*n/7;
    glow(n%2?0xb3faff:white,x+.67*foam*cos(ph),.17+.7*sin(PI*foam),z+.57*foam*sin(ph),.125*(1-foam),.18*(1-foam),.109)
   }
   const yaw=-p.carve*.54,c=cos(yaw),s=sin(yaw),boost=p.fastUntil>clock;
   const accent=boost?gold:p.finishMs!=null?teal:paint[i];
   const scale=p.stageScale;
   for(const d of [-1,1])for(let j=0;j<(p.started?6:1);j++){
    const dist=(.43+.106*j)*scale,side=d*(.196+.053*j);
    const wx=x+dist*s+side*c,wz=z+dist*c-side*s;
    if(abs(wx)>4.98||wz>3.87)continue;
    const ripple=t?sin(j*1.85+t*11):0;
    glow(boost?gold:p.draft?teal:0xe6fbff,wx,.073+.066*ripple,wz,.1-.01*j,.041,.132,yaw+d*.36)
   }
   const pitch=lift?sin(tau*airPhase(w,p))*.32:0;
   oval(ink,x,y-.02,z,.368*scale,.077,.83*scale,yaw,pitch);
   oval(white,x,y,z,.341*scale,.078,.81*scale,yaw,pitch);
   oval(accent,x,y+.031,z,.257*scale,.067,.774*scale,yaw,pitch);
   for(const d of [-1,1]){
    const h=d*.449*scale;
    block(white,x+h*s,y+.09-h*sin(pitch),z+h*c,.42*scale,.046,.057,yaw,pitch)
   }
   if(p.finishMs!=null&&p.finishMs===a.first){
    // Tiny checkered wake behind every tied board, not just the first seat.
    for(let row=0;row<2;row++)for(let col=0;col<6;col++)
     block((row+col)%2?white:ink,x+(col-2.5)*.14,.117,z+.73+.14*row,.14,.04,.14)
   }
   if(i===me||boost||p.finishMs!=null)ring(boost?gold:i===me?white:teal,x,.052,z,.64,.9,.64);
   if(boost&&clock-p.catchAt<.77&&!still){
    const u=unit((clock-p.catchAt)/.77);
    for(let j=0;j<10;j++){
     const angle=tau*j/10,r=.3+.51*u;
     glow(j%3?white:gold,x+r*cos(angle),.2+2.69*u*(1-u),z+r*sin(angle),.062,.139*(1-u),.062)
    }
   }
  }
 }
 function surfHud(w,me,{ctx,project}){
  ctx.save();
  // Personal arrows are only on a player's own screen. TV identifies
  // the whole live field by board paint and the standard seat badges.
  for(const g of w.play.tides){
   const z=crest(g,time(w));
   if(z<-3.83||z>3.24)continue;
   for(let j=0;j<w.play.sails;j++){
    const x=gap(w.play,j,g);
    const [u,v,k]=project(x,z,.12);
    const ready=w.b.some((p,i)=>(i===me||me<0)&&!p.left&&p.finishMs==null&&
     p.wait<=0&&w.play.tides[p.nextGate]===g&&abs(p.x-x)<=g.half&&p.z-z<2.14&&p.z-z>=0);
    const [a,b]=project(x-g.half,z,.11),[c,d]=project(x+g.half,z,.11);
    // Draw only the tips above the water. The rest of the gate is
    // already under the riders, so a crossing cannot cover a face.
    const dx=(c-a)*.12,dy=(d-b)*.12;
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dy);
    ctx.moveTo(c-dx,d-dy);ctx.lineTo(c,d);
    ctx.strokeStyle=css(ink);ctx.lineWidth=max(4,.108*k);ctx.stroke();
    ctx.strokeStyle=css(ready?gold:teal);ctx.lineWidth=max(2,.069*k);ctx.stroke();
    if(ready){
     // Leave a band of clear water between the signal and even the
     // leading board's head. Keep the text inside the back rail.
     const top=project(x,-3.46,.12)[1],bottom=project(x,-1.62,.12)[1];
     label(ctx,'SURGE',u,clamp(v-1.55*k,top,bottom),k,gold,.345)
    }
   }
  }
  const p=w.b[me];
  if(p&&p.finishMs==null){
   const q=approach(w,p);
   if(q&&!q.inside){
    const [a,b,u]=project(p.x,p.z,.15),dir=q.x>p.x?1:-1;
    label(ctx,dir>0?'▶':'◀',a+dir*.65*u,b,u,teal,.43)
   }
  }
  ctx.restore()
 }
 F.add(56,{
  title:'Tide Riders',kind:'solo',seconds,action:'Surge',
  short:'Steer through the flags. Tap Surge on teal to ride the wave!',
  lesson:()=>({goal:'Surf 320m before your rivals!',
   how:'Steer between flags. Tap Surge on teal to jump and splash rivals on landing.',
   points:'First across wins. Dodge white foam. Ride another board’s wake to catch up!'}),
  result:raceResult,live:n=>n>=finish?raceResult(n):floor(n/10)+'m',
  height:flight,speed:()=>0,ready:(w,p)=>p.finishMs==null&&p.wait<=0,
  init:surfInit,skill:surfSkill,step:surfStep,bot:surfBot,hint:surfHint,banner:surfBanner,
  art:(root,A)=>makeArt(root,A,56,surfDraw,[0x168cd2,0x0b568f,0x99fff3]),
  fallback:(c,w,proj,i)=>flat(c,w,proj,i,surfDraw),hud:surfHud,
  pose(w,p,i,avatar,m,still){
   if(still||p.finishMs!=null)return;
   const h=unit((time(w)-p.catchAt)/.66);
   avatar.position.y+=.023*sin(time(w)*7+i)+.18*sin(PI*h);
   avatar.rotation.x+=.16*sin(PI*h)+.24*sin(tau*airPhase(w,p));
   avatar.rotation.z+=.48*sin(PI*unit((time(w)-(p.splashAt??-8))/.63));
   m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(.12+.25*p.carve+.2*sin(PI*h)))
  }
 });

 // Fuse Garden. Flowers grow on their own. Pop a sunflower to send a
 // wave down its two vines. A pale safe center and a dark flashing rim
 // make the blast readable without relying on team or seat colors.
 const cols=5,rows=3,soilCount=cols*rows;
 const bedX=j=>(j%cols-2)*1.94,bedZ=j=>(floor(j/cols)-1)*2.27;
 const neighbors=Array.from({length:soilCount},(_,j)=>[j-cols,j+cols,j%cols?j-1:-1,j%cols===cols-1?-1:j+1].filter(k=>k>=0&&k<soilCount));
 const reach=1.59;
 function gardenInit(w){
  const a=w.play;
  a.seed=w.seed;a.serial=0;
  a.radius=w.b.length<=4?1.73:1.48;
  a.beds=Array.from({length:soilCount},(_,j)=>({x:bedX(j),z:bedZ(j),by:-1,source:-1,ready:0,blast:-4,due:0,lit:-4}));
  const offset=floor(rand(a.seed)*soilCount);
  w.b.forEach((p,i)=>{
   const j=(offset+i*7)%soilCount;
   Object.assign(p,{x:bedX(j),z:bedZ(j),dx:0,dz:1,stageY:.07,stageScale:w.b.length>8?.84:1,
    started:false,fired:-2,chain:0,immune:0,blown:-3})
  })
 }
 const ready=(b,t)=>b.by<0&&t>=b.ready;
 function closestBloom(w,p){
  let dist=reach,best=-1;
  for(const [j,b] of w.play.beds.entries()){
   if(!ready(b,w.t))continue;
   const d=len(b,p);
   if(d<dist){best=j;dist=d}
  }
  return best
 }
 // Fork towards nearby rivals. Enemies are sampled at ignition, never
 // chased afterwards. In a duel a second hop can cross a longer gap.
 function targets(w,i,k){
  const a=w.play,origin=a.beds[k],list=[{j:k,from:-1,hop:0}];
  const cost=j=>{
   let best=50;
   for(const [seat,p] of w.b.entries()){
    if(i===seat||p.left)continue;
    best=min(best,len(p,a.beds[j]))
   }
   return best+.12*rand(a.seed+j*5+a.serial)
  };
  const available=j=>ready(a.beds[j],w.t)&&!list.some(l=>l.j===j);
  const options=j=>neighbors[j].filter(available).sort((l,r)=>cost(l)-cost(r));
  const cap=w.b.length<=4||w.t>=22?2:1;
  for(const j of options(k).slice(0,cap))list.push({j,from:k,hop:1});
  if(w.b.length<5&&list.length>1){
   const branch=list[1].j,l=options(branch).find(j=>len(a.beds[j],origin)>2.85);
   if(l!=null)list.push({j:l,from:branch,hop:2})
  }
  return list
 }
 function pop(w,p,i){
  prepareGarden(w);
  const a=w.play,k=closestBloom(w,p);
  if(k<0){
   p.wait=.13;
   F.say(w,p,'Find a flower!',.28);return
  }
  const row=targets(w,i,k),id=++a.serial;
  p.fired=w.t;p.wait=w.t>=22?.86:1.03;p.chain=max(p.chain,row.length);
  for(const {j,from,hop} of row){
   const b=a.beds[j];
   b.by=i;b.source=from;b.id=id;b.lit=w.t;
   b.due=w.t+(w.t>=22?.31:.42)+hop*.25
  }
  F.fx(w,p,'punch')
 }
 function burst(w,b){
  const t=w.t,a=w.play,i=b.by,p=w.b[i];
  b.blast=t;b.paint=i;b.by=-1;b.due=0;b.ready=t+(w.b.length>=8?.92:1.38);
  let hits=0;
  // Soft hit protection avoids pinball stun loops. One burst can
  // knock a crowd back but never repeatedly farm the same player.
  for(const [j,q] of w.b.entries()){
   if(i===j||!active(q)||q.immune>t||q.lastBlast===b.id||len(q,b)>a.radius)continue;
   const dx=q.x-b.x,dz=q.z-b.z;
   if(!F.shove(w,p,q,{distance:1.79,guard:.67,dir:abs(dx)+abs(dz)<.07?[q.x-p.x,q.z-p.z]:[dx,dz]}))continue;
   q.blown=t;q.lastBlast=b.id;q.immune=t+.71;hits++;
   F.say(w,q,'Pop!',.33)
  }
  if(!hits)return;
  p.score+=hits;
  if(t-p.wonAt<.46)p.combo+=hits;else p.combo=hits;
  p.wonAt=t;
  F.say(w,p,'+'+p.combo+'!',.57);
  if(p.combo>1){a.streak=p.combo;a.popped=t;a.star=i;F.fx(w,p,'dance')}
 }
 function prepareGarden(w){
  const a=w.play;
  // Pre-renovation saved rounds have gardeners and old pest data.
  // Restart only their flower layout, retaining scores and the clock.
  if(a.serial==null){
   const old=w.b.map(p=>p.started);
   gardenInit(w);
   w.b.forEach((p,i)=>p.started=old[i])
  }
 }
 function gardenStep(w){
  const t=w.t,a=w.play;
  F.separate(w,.61);
  for(const b of a.beds){
   if(b.by<0)continue;
   if(!active(w.b[b.by])){b.by=-1;b.source=-1;b.due=0;continue}
   if(t>=b.due)burst(w,b)
  }
  if(t>=seconds)a.finished=true
 }
 function gardenBot(w,p,i){
  const a=w.play,lag=.18+.26*rand(a.seed+29*i);
  if(w.t<lag)return [0,0,false];
  const skill=rand(5*i+a.seed);
  const threat=a.beds.find(b=>b.by>=0&&b.by!==i&&w.t-b.lit>lag&&b.due-w.t<.43&&len(p,b)<a.radius+.2);
  if(threat&&skill>.29){
   const x=p.x-threat.x,z=p.z-threat.z,d=max(.12,hypot(x,z));
   return [x/d,z/d,false]
  }
  let best=Infinity,dest;
  for(const [seat,q] of w.b.entries())if(i!==seat&&!q.left){
   const v=len(p,q)+.5*rand(i*119+seat*83+a.seed+floor(w.t/3));
   if(v<best){best=v;dest=q}
  }
  if(!dest)return [0,0,false];
  const k=closestBloom(w,p);
  const willing=p.wait<=0&&w.t-p.fired>1.14+lag;
  if(k>=0&&willing&&len(dest,a.beds[k])<2.3+skill*1.23)return [0,0,true];
  let goal=dest;
  if(k<0&&willing&&best<3.8){
   let value=Infinity;
   for(const b of a.beds){
    if(!ready(b,w.t))continue;
    const d=len(b,p)+.65*len(b,dest);
    if(d<value){value=d;goal=b}
   }
  }
  const dx=goal.x-p.x,dz=goal.z-p.z,v=(.66+skill*.24)/max(hypot(dx,dz),.24);
  const twist=skill-.45;
  return [(dx-dz*twist)*v,(dz+dx*twist)*v,false]
 }
 function gardenHint(w,i){
  const a=w.play,p=w.b[i];
  if(!p)return 'Pop a flower to blast rivals!';
  if(a.beds.some(b=>b.by>=0&&b.by!==i&&len(b,p)<a.radius+.1))return 'Run out of red!';
  if(p.flashUntil>w.t)return p.flash;
  if(closestBloom(w,p)<0)return 'Run to a flower!';
  if(p.wait>0)return 'Your blast is safe for you!';
  return 'Pop when a rival gets close!'
 }
 function gardenBanner(w){
  const a=w.play;
  if(w.t-a.popped<.75)return 'P'+(a.star+1)+' · '+a.streak+' hits!';
  if(w.t>=22)return 'Final burst · Faster fuses!';
  if(w.t<4)return 'Pop flowers to blast rivals!';
  return 'Dodge the flashing rings!'
 }
 function gardenDraw(w,me,{block,oval,disk,ring,glow,still}){
  const a=w.play,t=time(w),s=still?0:t;
  // A garden at twilight. Paths sit below the players, with a low
  // knitted hedge and paper lanterns framing the action.
  for(let j=0;j<cols;j++)block(j%2?0x168868:0x1c9570,bedX(j),.014,0,1.946,.02,7.45);
  for(const d of [-1,1]){
   block(0x12465b,0,.13,3.83*d,9.76,.235,.244);
   for(let j=-9;j<=9;j++){
    const x=j*.525;
    oval(0x085648,x,.13,3.71*d,.38,.224,.27);
    oval(0x6ace68,x,.215,3.71*d,.31,.184,.228);
    if(j%3){
     oval(j%2?0xff709a:gold,x+.054,.377,3.66*d,.082,.082,.075);
     continue
    }
    disk(ink,x,.254,3.78*d,.047,.56,.047);
    oval(j%2?red:gold,x,.535,3.78*d,.163,.19,.163);
    disk(ink,x,.737,3.78*d,.094,.045,.094);
    glow(white,x-.053,.603,3.889*d,.033,.047,.034)
   }
   for(let j=0;j<9;j++){
    const z=(j-4)*.81;
    oval(0x095c54,4.87*d,.122,z,.24,.26,.52);
    oval(0x52bc67,4.9*d,.236,z+.12,.2,.19,.3)
   }
  }
  for(let j=0;j<27;j++){
   const x=8.89*(rand(j+3)-.5)+.19*sin(1.1*s+j),z=6.69*(rand(j*13)-.5)+.22*cos(1.4*s+j);
   const r=.028+.016*cos(3*s+j);
   glow(0xeaff84,x,.13+.1*sin(2*s+j),z,r,r,r)
  }
  const chosen=me>=0&&w.b[me]?closestBloom(w,w.b[me]):-1;
  for(const [k,b] of a.beds.entries()){
   const {x,z}=b,hot=b.by>=0,mine=hot&&b.by===me,show=chosen===k;
   const growth=hot?1:unit((t-b.ready+.38)/.38),rise=hot?.5+.5*sin(s*24+k):0;
   const tint=hot?mine?teal:red:show?white:0x7bdd5e;
   const burstAge=unit((t-b.blast)/.49);
   // A traveling spark identifies the path and direction of each fork.
   if(hot&&b.source>=0){
    const q=a.beds[b.source],f=unit((t-b.due+.25)/.25);
    for(let j=1;j<=8;j++){
     const u=j/9;
     glow(u<=f?white:gold,x*u+q.x*(1-u),.159+.05*sin(PI*u),z*u+q.z*(1-u),.054,.049,.056)
    }
    glow(white,x*f+q.x*(1-f),.25,z*f+q.z*(1-f),.12,.14,.12)
   }
   if(hot){
    const fraction=unit((b.due-t)/(b.due-b.lit));
    disk(mine?0x03c7bd:0xd73e58,x,.049,z,a.radius,.023,a.radius);
    ring(mine?teal:0xff879b,x,.102,z,a.radius,1,a.radius);
    ring(white,x,.123,z,.14+fraction*(a.radius-.14),1,.14+fraction*(a.radius-.14))
   }
   disk(0x063e49,x,.065,z,.56,.039,.56);
   disk(tint,x,.094,z,.49,.046,.49);
   disk(0x413055,x,.117,z,.395,.04,.395);
   for(let m=0;m<3;m++){
    const h=m*tau/3+k;
    oval(0x89df39,x+.282*sin(h),.146,z+.282*cos(h),.133,.064,.216,h,.13)
   }
   if(show)ring(white,x,.154,z,.65,.71,.65);
   if(growth>0){
    const y=.19+growth*(.183+.12*rise+.031*sin(3*s+k));
    disk(0x48ce4e,x,y*.61,z,.084,y*.72,.084);
    const r=growth*(.32+.091*rise);
    for(let j=0;j<6;j++){
     const q=j*tau/6+s*.46+k;
     oval(hot?j%2?tint:white:j%2?gold:0xff9824,x+r*sin(q),y,z+r*cos(q),.135*growth,.119*growth,.192*growth,q,-.18)
    }
    oval(hot?ink:0x6a3643,x,y+.047,z,r*.83,.202*growth,r*.8);
    for(const d of [-1,1])glow(hot?gold:white,x+.092*d*growth,y+.187*growth,z+.059*growth,.041*growth,.066*growth,.04*growth)
   }
   if(burstAge>0&&burstAge<1){
    const u=burstAge,c=paint[b.paint]??gold,r=a.radius*(1-(1-u)**3);
    ring(c,x,.158,z,r,.42,r);
    if(!still)for(let j=0;j<10;j++){
     const h=j*tau/10+.64*u,d=r*(.8+.2*(j%2)),height=.18+4*u*(1-u)*(.64+.44*(j%2));
     oval(j%3?j%2?c:gold:white,x+d*sin(h),height,z+d*cos(h),.12*(1-u),.117*(1-u),.21*(1-u),h,.4+6*u)
    }
   }
  }
 }
 function gardenHud(w,i,{ctx,project,labels}){
  const t=time(w),a=w.play;
  ctx.save();
  for(const b of a.beds){
   if(b.by<0)continue;
   const [x,y,u]=project(b.x,b.z,.59);
   if(labels?.some(q=>abs(q.x-x)<q.half+.36*u&&abs(q.y-y)<max(11,.22*u)))continue;
   if(w.b.some(p=>!p.left&&len(p,b)<.57))continue;
   const mine=i>=0&&i===b.by;
   // A player can always distinguish their own chain; the TV names
   // just the source, keeping the secondary bursts free of text.
   if(i<0&&b.source>=0)continue;
   label(ctx,mine?'★':i<0?'P'+(1+b.by):'!',x,y,u,mine?teal:white,i<0?.31:.44)
  }
  ctx.restore()
 }
 F.add(57,{
  title:'Fuse Garden',kind:'solo',seconds,action:'Pop',
  short:'Pop a flower to blast rivals. Watch the sparks jump to the next flower!',
  lesson:()=>({goal:'Blast the most rivals!',
   how:'Run to a flower and tap Pop. Get out of red rings. Your own chain is safe.',
   points:'One point per rival you hit. Flowers grow back on their own.'}),
  init:gardenInit,before:prepareGarden,speed:()=>4.82,skill:pop,step:gardenStep,bot:gardenBot,
  hint:gardenHint,banner:gardenBanner,
  art:(root,A)=>makeArt(root,A,57,gardenDraw,[0x169565,0x174952,0xaeec68]),
  fallback:(c,w,proj,i)=>flat(c,w,proj,i,gardenDraw),hud:gardenHud,
  pose(w,p,i,avatar,m,still){
   if(still)return;
   const age=time(w)-p.fired;
   if(age>=0&&age<.3)avatar.rotation.x+=.69*sin(PI*age/.3);
   if(time(w)-p.wonAt<.26)avatar.position.y+=.17*sin(PI*unit((time(w)-p.wonAt)/.26))
  }
 });
})();
