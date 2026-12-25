// Road Rage • Sunset Speedway. One strip of asphalt is used by the simulation,
// the chase camera, the broadcast camera and the little starting-grid model.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp}=F;
 const {abs,cos,sin,min,max,floor,PI,sqrt}=Math,TAU=2*PI;
 const lap=720,finish=lap*2,limit=60,grace=12,dt=.05;
 const road=d=>(d%lap+lap)%lap,unit=x=>clamp(x,0,1);
 // Smoothly bank in and out of each corner. The second bend opens into
 // the island cut. It is possible to drive the whole lap without jumping.
 const bends=[[56,136,1],[168,247,-1],[287,372,.84],[393,463,-.88],[508,588,-1],[593,677,.92]];
 function bend(d){
  const s=road(d);
  for(const [a,b,k] of bends)if(s>a&&s<b)return k*sin((s-a)*PI/(b-a));
  return 0
 }
 // Project and score the SAME lane crossing. No pickup disappears when a
 // rival gets there first, so starting in the last row isn't a penalty.
 const gates=[
  [30,'pad',0],[61,'gift',-2.5,0,2.5],[115,'pad',2.7],
  [159,'ramp',-1.85],[201,'gift',-2.5,2.5],[251,'pad',-2.9],
  [291,'gift',-2.5,0,2.5],[346,'cut',3.35],[404,'pad',0],
  [458,'gift',-2.5,0,2.5],[505,'ramp',2.35],[561,'pad',-2.65],
  [597,'gift',-2.5,2.5],[649,'pad',2.5],[688,'pad',-.55]
 ];
 const width={pad:1.25,ramp:1.52,gift:1.02,cut:1.14};
 const items=['','Nitro','Paint','Bubble','Magnet'];
 // A suggested line links real boost pads and jumps. Where the track has
 // a row of boxes choose the box leading into the next pad or launch.
 const route=gates.map(([at,type,...lanes],i)=>{
  const next=gates[(i+1)%gates.length][2];
  return [at,lanes.reduce((a,b)=>abs(next-a)<=abs(next-b)?a:b)]
 });
 function laneAt(d){
  const pos=road(d);
  let j=0;
  while(j<route.length&&route[j][0]<pos)j++;
  const [a,l]=j?route[j-1]:[0,0], [b,r]=route[j]||[lap,0];
  const t=(pos-a)/(b-a);
  return l+(r-l)*t*t*(3-2*t)
 }
 const nearCut=d=>road(d)>280&&road(d)<346;
 const cutCall=w=>w.play.mirror>0?'Green shortcut  ↗':'↖  Green shortcut';
 const place=(w,p)=>1+w.b.reduce((n,b)=>n+Number(!b.left&&b.score>p.score),0);
 // Keep the existing integer score format for saved rooms. A hundredth
 // is the finish-line resolution everywhere, including a dead heat.
 const watch=ms=>(ms/1000).toFixed(2)+'s';
 const result=n=>n>=2000?watch(10*(limit*100-(n-2000))):n>0?floor(n/20)+'% done':'DNS';
 const live=n=>n>=2000?result(n):'L'+(n>=1000?2:1)+'/2';
 const closing=w=>w.play.first==null?limit:min(limit,Math.round(w.play.first*1000+grace*1000)/1000);
 const deadline=w=>w.born+Math.round(closing(w)*1000);
 function clock(w,i,now){
  const ms=w.b[i]?.finishMs??clamp(now-w.born,0,deadline(w)-w.born);
  const cs=floor(ms/10);
  return floor(cs/6000)+':'+String(floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')
 }
 const raceTime=(w,p)=>p.finishMs==null?(w.visualT??w.t):p.finishMs*.001;
 function init(w){
  Object.assign(w.play,{mirror:w.seed%2?1:-1,lot:w.seed%997,first:null,finished:false});
  w.b.forEach((p,i)=>{
   const count=min(4,w.b.length-4*floor(i/4));
   Object.assign(p,{x:(i%4-(count-1)*.5)*1.95,z:2.62-2.5*floor(i/4),started:false,speed:0,distance:0,
    item:0,paint:0,bubble:0,magnet:0,drift:0,nextDrift:0,driftAt:0,turnDir:0,slide:0,yaw:0,tier:0,lift:0,bounce:0,cut:0,finishMs:null,lapMs:null,steered:-3,carve:-3})
  })
 }
 const steer=(w,p)=>w.at-p.press<760?p.mx:0;
 const corner=(w,p)=>bend(p.distance+8)*w.play.mirror;
 const drifting=(w,p)=>w.t<p.drift;
 const chargeStage=t=>t>=1.32?3:t>=.87?2:t>=.32?1:0;
 const driftTime=(w,p)=>max(0,min(w.visualT??w.t,p.drift)-p.driftAt);
 const driftTier=(w,p)=>p.charge?chargeStage(driftTime(w,p)):0;
 const inside=(p,x)=>unit((p.x*Math.sign(x)-2.05)/1.95);
 const inputTime=(w,pressed)=>Number.isFinite(pressed)?clamp(pressed/1000,w.t-.25,w.t):w.t;
 const ground=(w,p)=>p.finishMs==null&&!p.left&&p.lift<=w.t;
 const trickOpen=(p,t)=>p.lift>t&&t>=p.lift-(p.cut===p.lift?1.17:.81)+.08&&t<=p.lift-.14+1e-6;
 function speed(w,p){
  if(p.finishMs!=null)return 0;
  if(!drifting(w,p))return 6.4;
  // The rear steps out. Let the driver trim the radius without a half
  // stick sending the kart into the inside rail.
  const axis=steer(w,p);
  return axis*p.turnDir<0?4.65:3.25*(1-.85*inside(p,axis))
 }
 function ahead(w,p){
  let other;
  for(const q of w.b){
   if(q.left||q.finishMs!=null||!q.started||q.distance<=p.distance)continue;
   if(!other||q.distance<other.distance)other=q
  }
  return other
 }
 function boost(w,p,t,text){
  p.boost=max(p.boost||0,t);
  F.say(w,p,text,.72)
 }
 function skill(w,p,i,pressed,delivery,button=0){
  p.wait=0;
  if(p.finishMs!=null||w.play.finished)return;
  // A quick tap is self-contained. A hold extends the same slide, then
  // releasing either thumb or key cashes it in. A lost release times out.
  if(button===2||button===3){
   if(!p.charge||!drifting(w,p)||p.released||p.driftAt==null)return;
   if(button===2){
    p.held=true;
    p.drift=p.driftAt+1.75
   }else{
    p.released=true;
    p.drift=clamp(inputTime(w,pressed),p.driftAt+.44,p.driftAt+1.75)
   }
   return
  }
  if(button===1){
   const kind=p.item;
   if(!kind){F.say(w,p,'Grab a pink box');return}
   const q=ahead(w,p);
   p.item=0;
   if(kind===2&&q){
    if(q.bubble>w.t||q.paint>w.t){
     F.say(w,p,'Blocked!');F.say(w,q,'Blocked paint!');
    }else{
     q.paint=w.t+1.38;q.painter=i;
     F.say(w,p,'Painted #'+(w.b.indexOf(q)+1)+'!');
     F.say(w,q,'Painted by #'+(i+1)+'!',1.1)
    }
   }else if(kind===3||kind===2){
    p.bubble=w.t+4.5;
    boost(w,p,.44,'Bubble shield!')
   }else if(kind===4&&q){
    p.magnet=w.t+1.85;
    boost(w,p,1.44,'Magnet pull!')
   }else boost(w,p,1.55,'Nitro!');
   return
  }
  // Drift becomes a one-tap stunt in the air. Resolve using the same
  // stamped input as drift releases, even on a late landing packet.
  const stamp=inputTime(w,pressed);
  if(p.lift>0&&stamp<p.lift){
   if(trickOpen(p,stamp)&&p.flipFor!==p.lift){
    p.flipFor=p.lift;p.flipAt=stamp;
    F.say(w,p,'Trick!',.33)
   }
   return
  }
  if(p.nextDrift>w.t||p.lift>w.t)return;
  let turn=corner(w,p);
  // Accept a tap on the last lit section of the bend when the phone's
  // packet arrives just after it. Never rewind a place, speed or pickup.
  if(abs(turn)<.3&&Number.isFinite(pressed)){
   const age=clamp(w.at-w.born-pressed,0,250)*.001;
   turn=bend(p.distance+8-p.speed*age)*w.play.mirror
  }
  if(abs(turn)<.3){F.say(w,p,'Drift on bends');return}
  if(steer(w,p)*Math.sign(turn)<-.3){F.say(w,p,'Steer into it!');return}
  p.driftAt=inputTime(w,pressed);
  p.drift=p.driftAt+.68;p.nextDrift=p.driftAt+1.95;
  p.turnDir=Math.sign(turn);p.charge=true;p.held=p.released=false;
  p.carve=steer(w,p)*p.turnDir>.15?w.t:-3;
  p.flashUntil=w.t
 }
 function collect(w,p,g,lapNo,front){
  const [at,kind,...lanes]=g;
  if(!lanes.some(x=>abs(p.x-x*w.play.mirror)<=width[kind]))return;
  if(kind==='gift'){
   if(p.item)return;
   const roll=F.rand(w.play.lot+at+lapNo*181+w.b.indexOf(p)*67);
   p.item=1+floor(4*roll);
   if(!front)p.item=p.item===2?3:p.item===4?1:p.item;
   F.say(w,p,items[p.item]+' ready')
  }else if(kind==='pad')boost(w,p,1.02,'Speed strip!');
  else{
   const cut=kind==='cut';
   p.lift=w.t+(cut?1.17:.81);
   if(cut)p.cut=w.t+1.17;
   boost(w,p,cut?1.62:1.12,cut?'Island shortcut!':'Big air!')
  }
 }
 const projected=(w,p)=>min(p.finishMs==null?finish-.01:finish,p.distance+(p.started&&p.finishMs==null?clamp(raceTime(w,p)-w.t,0,.65)*p.speed:0));
 function advance(w,p,front){
  const turn=corner(w,p),slide=drifting(w,p),air=p.lift>w.t;
  // A room in progress at release can still contain a tap-only kart.
  if(p.driftAt==null){
   p.yaw=p.slide=0;p.turnDir=Math.sign(turn);p.driftAt=p.drift-.8
  }
  p.vz=0;
  if(p.lift&&p.flipFor===p.lift&&p.landedTrick!==p.lift&&!air){
   p.landedTrick=p.lift;
   // Retain other boost time. A trick never spends a stored item.
   boost(w,p,max(p.boost||0,.46)+.58,'Trick boost!')
  }
  if(!air){
   const axis=steer(w,p);
   if(abs(axis)>.07)p.steered=w.t;
   if(axis*turn>.12)p.carve=w.t;
   const pull=slide?.42:3.04+.45*Number(p.boost>0);
   const tug=front&&p.magnet>w.t?clamp(front.x-p.x,-1,1)*2.9:0;
   p.x=clamp(p.x+dt*(tug-turn*pull),-4.51,4.51)
  }
  const wall=abs(p.x)>4.02&&!air;
  // The body faces into the bend while momentum keeps carrying the
  // chassis down the road. Counter-steering narrows the slip angle.
  const angle=slide?p.turnDir*(.54+.14*p.turnDir*steer(w,p)):clamp(p.vx*.034+turn*.088,-.26,.26);
  p.yaw+=(angle-p.yaw)*(slide?.36:.31);
  p.slide+=(Number(slide)-p.slide)*(slide?.42:.28);
  p.tier=driftTier(w,p);
  if(wall&&slide){p.drift=w.t;p.held=false}
  if(p.charge&&(!slide||wall)){
   if(!wall){
    const clean=w.t-(p.carve??-3)<=1;
    const tier=max(1,p.tier);
    const duration=[0,.68,1.09,1.52][tier]+(clean?.29:0);
    p.turbo=tier;p.turboAt=w.t;
    boost(w,p,duration,tier===3?'Max turbo!':tier===2?'Super turbo!':clean?'Perfect drift!':'Drift boost!')
   }
   else F.say(w,p,'Off the rail!');
   p.charge=p.held=false;p.tier=0
  }
  const safe=p.bubble>w.t;
  // Keep free rolling on straights. The kart brakes into turns if the
  // wheel is unattended. A short correction carries through the apex, so
  // a thumb can lift for a boost or a delayed packet without losing pace.
  const coasting=!air&&w.t-(p.steered??-3)>1.25;
  const brake=coasting?unit((abs(turn)-.12)*1.32):0;
  // The first pulse stacks with a strip. A longer drift is still
  // worthwhile if the driver threads every pickup on the racing line.
  const kick=w.t-p.turboAt<.85?(p.turbo-1)*2:0;
  const pace=p.cut>w.t?50:wall&&!safe?13.6:p.paint>w.t?22.2:p.boost>0?38.2+kick:28;
  const tow=front&&front.distance-p.distance>1.7&&front.distance-p.distance<9&&abs(front.x-p.x)<1.02&&!wall?2:0;
  p.drafting=!!tow;
  const target=brake>0?min(pace+tow,29-17*brake):pace+tow;
  p.speed+=(target-p.speed)*(p.boost>0&&target>p.speed?.21:.112);
  // A winner's grace period can end partway through a fixed step.
  const old=p.distance,j=floor(old/lap),next=old+p.speed*clamp(closing(w)-(w.t-dt),0,dt);
  p.distance=min(finish,next);
  p.z=2.95-5.9*road(p.distance)/lap;
  for(const g of gates){
   const d=g[0]+lap*j;
   if(old<d&&next>=d)collect(w,p,g,j,front)
  }
  if(old<lap&&next>=lap){
   p.lapMs=10*Math.round((w.t-dt+(lap-old)/p.speed)*100);
   F.say(w,p,'Lap 1 · '+watch(p.lapMs),1.6)
  }
  if(next>=finish){
   // Fraction of the fixed tick matters when two cars cross together.
   const seconds=w.t-dt+(finish-old)/p.speed;
   p.finishMs=10*Math.round(seconds*100);
   p.score=2000+max(0,limit*100-p.finishMs/10);
   p.speed=p.vx=p.vz=p.yaw=p.slide=p.tier=p.drift=p.boost=0;
   p.charge=p.held=p.drafting=false;
   w.play.first=min(w.play.first??limit,p.finishMs/1000)
  }else p.score=floor(1000*next/lap)
 }
 function step(w){
  if(w.play.finished)return;
  // Measure slipstreams before moving any car. A dead heat must remain
  // a dead heat even for the driver at the end of the seat array.
  const traffic=w.b.map(p=>{
   const front=ahead(w,p);
   return front&&{x:front.x,distance:front.distance,i:w.b.indexOf(front)}
  });
  w.b.forEach((p,i)=>{if(!p.left&&p.started&&p.finishMs==null)advance(w,p,traffic[i])});
  // Track a physical pass, never a place inherited from a disconnected
  // driver. Wait for the pack to leave the grid and merge rapid passes.
  if(w.t>2)for(let i=0;i<traffic.length;i++){
   const front=traffic[i],p=w.b[i];
   if(!front||p.left||!p.started||p.distance<28||p.pass?.until>w.t)continue;
   const q=w.b[front.i];
   if(p.distance<=q.distance)continue;
   const pos=place(w,p);
   p.pass={i,other:front.i,pos,until:w.t+1.2};
   const last=w.play.pass;
   if(!last||last.until<=w.t||pos===1&&last.pos>1)w.play.pass=p.pass
  }
  // A brush at the same distance pushes the cars apart, never spins a
  // player around. The cooldown prevents a pack trapping a single driver.
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];
   if(!p.started||!ground(w,p)||p.bounce>w.t||w.t<1.4)continue;
   for(let j=i+1;j<w.b.length;j++){
    const q=w.b[j];
    if(!q.started||!ground(w,q)||q.bounce>w.t||abs(q.distance-p.distance)>1.66||abs(q.x-p.x)>1.03)continue;
    const side=q.x<p.x?1:-1;
    if(p.bubble<=w.t)p.x=clamp(p.x+.28*side,-4.51,4.51);
    if(q.bubble<=w.t)q.x=clamp(q.x-.28*side,-4.51,4.51);
    q.bounce=p.bounce=w.t+.78;
    break
   }
  }
  if(w.t>=limit)w.play.finished=true;
  if(w.play.first!=null){
   const active=w.b.some(p=>!p.left&&p.started&&p.finishMs==null);
   if(w.t>=closing(w)||!active&&w.t>=w.play.first+1.6)w.play.finished=true
  }
 }
 function bot(w,p,i){
  if(p.finishMs!=null||w.play.finished)return [0,0];
  const d=road(p.distance),gate=gates.find(g=>g[0]>d),turn=corner(w,p);
  // One consistent driving style per rival. Each one follows a different
  // racing line and reacts to a subset of the signs, using human controls.
  const rank=i%3,key=w.play.lot+i*173;
  const reacts=(floor(w.t*(6-rank))+i)%4===0;
  let goal=.9*sin(.8*w.t+i*7);
  if(gate&&gate[0]-d<25-4*rank&&F.rand(key+gate[0])>.38+.18*rank){
   const options=gate.slice(2);
   goal=options[floor(options.length*F.rand(key+gate[0]*5))]*w.play.mirror
  }
  const axis=clamp((goal-p.x)*.56+turn*.19+.17*sin(key+w.t*4),-1,1);
  const use=!!p.item&&reacts&&F.rand(key+floor(w.t*5))>.37;
  const drift=abs(turn)>.55&&w.t>p.nextDrift&&F.rand(key+floor(d/30))>.6+.13*rank;
  return [axis,0,use||drift&&reacts,use?1:0]
 }
 function hint(w,i){
  const p=w.b[i];
  if(!p)return 'First across wins!';
  if(p.finishMs!=null)return 'Finish · '+result(p.score);
  if(!p.started)return 'Steer left or right!';
  if(trickOpen(p,w.visualT??w.t)&&p.flipFor!==p.lift)return 'Tap Trick in midair!';
  if(nearCut(p.distance))return cutCall(w);
  if(w.t-(p.steered??-3)>1.25&&abs(corner(w,p))>.2&&p.lift<=w.t)
   return corner(w,p)>0?'Steer right  »':'«  Steer left';
  if(p.flashUntil>w.t)return p.flash;
  if(abs(p.x)>4.02&&p.lift<=w.t)return 'Steer away from the rail!';
  if(drifting(w,p))return driftTier(w,p)?'Release for turbo!':'Hold to charge';
  if(p.item)return 'Tap '+items[p.item]+'!';
  if(abs(corner(w,p))>.3&&p.nextDrift<=w.t)return 'Hold Drift on bends!';
  return 'Ride blue strips for speed'
 }
 function labels(w,i){
  const p=w.b[i],t=w.visualT??w.t,turn=bend(projected(w,p)+8);
  if(p.finishMs!=null)return ['Done','Item'];
  if(p.lift>t)return [p.flipFor===p.lift?'Nice!':trickOpen(p,t)?'Trick!':'Air',p.item?items[p.item]+'!':'Item'];
  const key=p.charge&&p.drift>t?
   ['Hold','Boost!','Super!','Max!'][driftTier(w,p)]:p.nextDrift>t?'Drift '+Math.ceil(p.nextDrift-t):
   abs(turn)>.3&&p.lift<=t?'Drift!':'Drift';
  return [key,p.item?items[p.item]+'!':'Item']
 }
 function banner(w){
  const seconds=Math.ceil((Math.round(1000*closing(w))-Math.round(1000*(w.visualT??w.t)))/1000);
  if(w.play.first!=null||seconds<=10){
   return seconds>0&&w.b.some(p=>!p.left&&p.started&&p.finishMs==null)?'Finish in '+seconds+'s!':'Checkered flag!'
  }
  return w.t<3?'Steer to race!':w.b.some(p=>p.distance>=lap&&p.started&&!p.left)?'Leader on lap 2':'Sunset Speedway'
 }
 // The shared intro uses the party's 3D stage. Preview a pair of flanking
 // pit walls, a start gantry, boost strips and a checkered timing line.
 function art(root,A){
  const {deck,box,mat,group,batchParts,oval}=A,sign=group(root);
  deck(root,0x393462,0x1c1844,0x2ffff7);
  const flat=c=>mat(c,-1),white=flat(0xfff9cb),aqua=flat(0x24ffef);
  for(let i=0;i<24;i++)for(let j=0;j<2;j++)
   box(sign,(i+j)%2?white:0x18152e,(i-11.5)*.374,.015,-2.91-j*.37,.375,.025,.372);
  for(const k of [-1,1]){
   for(let j=-7;j<=7;j++){
    box(sign,j%2?white:0xf53275,k*4.84,.16,j*.5,.31,.32,.5);
    if(j%2)box(sign,white,k*1.42,.01,j*.49,.064,.025,.58)
   }
   for(let j=-1;j<=1;j++)box(sign,aqua,k*.28,.014,j*.36-1.55,.66,.025,.14).rotation.y=-k*.58;
   box(sign,0x45236d,k*4.57,.75,-3.13,.32,1.5,.43);
   box(sign,aqua,k*4.57,1,-2.9,.18,1,.03);
   for(let j=0;j<4;j++)oval(sign,j===0?aqua:0xff8b1e,k*(.5+j*.8),1.55,-2.845,.195,.195,.12)
  }
  box(sign,0x2b1553,0,1.54,-3.14,9.47,.68,.43);
  box(sign,white,0,1.9,-3.14,9.55,.054,.46);
  batchParts(sign);
  const cues=F.stageCues(root,A,51);
  return w=>{
   cues.begin();
   for(const p of w.b)if(!p.left){
    cues.shadow(p.x,.046,p.z,.49,.32);
    if(p.boost)for(const k of [-1,1])
     cues.bead(0xffb31f,p.x+k*.24,.15,p.z+.36,.083,.1,.34)
   }
   cues.finish()
  }
 }
 function fallback(c,w,project){
  const [x,y,u]=project(0,0);
  c.save();c.translate(x,y);c.scale(u,u);
  c.fillStyle='#322855';c.fillRect(-5,-3.32,10,6.64);
  for(let j=0;j<2;j++)for(let i=0;i<22;i++){
   c.fillStyle=(i+j)%2?'#201439':'#fff5d4';
   c.fillRect((i-11)*.43,-2.78+j*.37,.44,.38)
  }
  c.fillStyle='#33f4ff';
  for(const k of [-1,1])c.fillRect(k*4.77-.08,-3.18,.16,6.36);
  c.restore()
 }
 let atlas,sheetURL;
 function drawRace(canvas,w,me,people,reduced,portraits){
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  if(!c||!W||!H)return;
  // Decode the existing 5 × 4 lobby atlas once. Never stall rendering
  // waiting for it, and retain the driver's paint and number throughout.
  if(portraits&&portraits!==sheetURL&&typeof Image!=='undefined'){
   sheetURL=portraits;atlas=new Image();atlas.src=portraits
  }
  film(c,W,H,w,me,people,reduced)
 }
 const ink='#171434',cream='#fffae8',aqua='#48ffef',pink='#ff387f',gold='#ffce32',lime='#b0ff39';
 const paintColors=['#ffb216','#e85df6','#ff6141','#16d8b5','#f77caa','#35bcff','#8f69ff','#fd9632','#14d8ec','#ef4d67','#82cd37','#699dff'];
 function poly(c,color,...xy){
  c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fill()
 }
 function bar(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(c,color,weight,x,y,a,b){
  c.lineWidth=weight;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
 }
 function oval(c,color,x,y,w,h=w){
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill()
 }
 function badge(c,color,x,y,w,h,r=h*.5){
  if(!c.roundRect)return bar(c,color,x-w/2,y-h/2,w,h);
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=color;c.fill()
 }
 function letters(c,color,x,y,size,str,width=9999){
  c.fillStyle=color;c.font='italic 900 '+size+'px system-ui, sans-serif';c.fillText(str,x,y,width)
 }
 function grad(c,h,...shades){
  const g=c.createLinearGradient(0,0,0,h);
  shades.forEach((color,i)=>g.addColorStop(i/(shades.length-1),color));
  return g
 }
 // Layered bays move at different speeds on bends. Only the sky, the
 // mountains and the city are scenic. All road objects are in race space.
 function bay(c,W,H,d,m){
  const pan=(cos(d*TAU/lap*3)*.09+sin(d*TAU/lap*5)*.035)*m;
  bar(c,grad(c,H,'#5444ca','#ff77ad','#ffbc76'),0,0,W,H);
  const sx=W*(.66+pan*.42),sy=H*.57,r=min(W*.14,H*.34);
  for(let i=3;i>=1;i--)oval(c,'#ffa87331',sx,sy,r*(1+i*.25));
  oval(c,'#fff4be',sx,sy,r);
  for(let i=0;i<4;i++){
   const y=r*(.08+.22*i),half=sqrt(r*r-y*y);
   bar(c,'#ff9c89',sx-half,sy+y,half*2,r*(.028+.024*i))
  }
  for(let i=0;i<9;i++){
   const k=((i*.36+pan+1.18)%1.28)-.14,y=H*(.19+.13*(i%4));
   const x=k*W,u=min(W,H*3)*.026;
   oval(c,'#ffccce71',x,y,u*2.2,.22*u);
   oval(c,'#ffe2d48f',x+u*.33,y-.21*u,u,.38*u);
   oval(c,'#ffe2d48f',x-.43*u,y-.32*u,.72*u,.59*u)
  }
  const foot=H*.95;
  for(let i=-3;i<=15;i++){
   const x=W*(i/12+pan*.93),r=(.2+.06*cos(i*4))*H;
   poly(c,'#b1619f',x-W*.18,foot+4,x-.25*r,foot-r*.81,x,foot-r,x+W*.22,foot+4);
   poly(c,'#da719d',x,foot-r,x+W*.22,foot+4,x+.28*r,foot-r*.44)
  }
  for(let i=-8;i<42;i++){
   const x=W*(i/32+pan*1.22),a=sin(i*9.87),h=H*(.24+.2*a),b=W/31;
   bar(c,'#57398b',x,H-h,b,h);
   bar(c,'#7044a3',x,H-h,b*.34,h);
   if(i%5===0){
    bar(c,'#493a8d',x+b*.38,H-h*.98-H*.065,b*.44,H*.075);
    line(c,'#694089',1,x+b*.61,H-h-H*.125,x+b*.61,H-h)
   }
   if(a>-.5)for(let j=1;j<=4;j++)bar(c,j===2?aqua:'#ffc282',x+b*.55,H-h+j*h*.15,b*.2,.012*H)
  }
 }
 function lagoon(c,W,H,horizon,d,m){
  const fill=c.createLinearGradient(0,horizon,0,H);
  fill.addColorStop(0,'#8388da');fill.addColorStop(.08,'#5ecee1');
  fill.addColorStop(.32,'#0faec8');fill.addColorStop(1,'#3e54ab');
  bar(c,fill,0,horizon,W,H-horizon);
  const pan=(cos(d*TAU/lap*3)*.09+sin(d*TAU/lap*5)*.035)*m;
  const sun=(.66+pan*.42)*W;
  // Keep the reflections far away, with whitecaps rushing by under
  // the causeway. Their optical flow makes boost speed easy to judge.
  for(let i=0;i<21;i++){
   const z=i/21,y=horizon+H*.155*z*z;
   const span=W*(.024+.061*(1-z))*(.8+.34*cos(i*4.9));
   bar(c,'#ffdbac85',sun-span+sin(i*16)*W*.02,y,2*span,.004*H)
  }
  for(let i=0;i<74;i++){
   const t=(d/90+i*.618)%1,depth=t*t;
   const x=((i*.3751+pan*.74+2)%1)*W,y=horizon+depth*H*.8;
   const span=(.022+.09*depth)*W;
   bar(c,i%3?'#bfffff63':'#3b7ec56e',x,y,span,H*(.002+.007*depth))
  }
  for(let i=0;i<5;i++){
   const x=W*((i*.219+.043+pan+1)%1),u=H*(.028+.006*(i%3)),y=horizon+.7*u;
   oval(c,'#8cfff6',x,y+.13*u,.96*u,.076*u);
   poly(c,ink,x-.64*u,y-.19*u,x+.58*u,y-.19*u,x+.36*u,y+.08*u,x-.44*u,y+.08*u);
   poly(c,cream,x-.02*u,y-.22*u,x-.02*u,y-1.24*u,x-.58*u,y-.22*u);
   poly(c,i%2?pink:gold,x+.05*u,y-.22*u,x+.05*u,y-1.06*u,x+.52*u,y-.22*u)
  }
 }
 function palm(c,x,y,k,side){
  c.save();c.translate(x,y);c.scale(k*side,k);
  // A low island anchors the tree outside the raised road.
  oval(c,'#135d9d69',0,.25,1.63,.3);
  oval(c,'#94fff7',0,.12,1.46,.27);
  oval(c,'#df7990',0,0,1.21,.26);
  oval(c,'#ffd186',0,-.09,1.2,.195);
  oval(c,'#0f848e',-.2,-.19,.63,.16);
  poly(c,'#26d2ac',.03,-.13,.23,-.53,.33,-.22,.74,-.51,.53,-.1);
  poly(c,'#362051',-.14,0,-.58,-2.5,-.31,-3.62,-.12,-3.62,-.28,-2.5,.22,0);
  poly(c,'#f4856c',-.38,-2.68,-.26,-3.58,-.14,-3.58,-.28,-2.5,.22,0,.08,0);
  c.translate(-.23,-3.55);
  for(let i=0;i<7;i++){
   c.rotate(TAU/7);const a=1.62+.29*(i%3);
   poly(c,i%2?'#126b89':'#105672',0,0,.34,-a*.57,.18,-a*.66,.4,-a*.72,.54,-a,-.12,-a*.59,-.22,-a*.22);
   poly(c,i%2?'#23e2b4':'#27b99b',0,0,.06,-a*.51,.54,-a,-.12,-a*.59,-.22,-a*.22)
  }
  oval(c,'#ff965d',0,0,.21);c.restore()
 }
 function sign(c,x,y,u,dir){
  c.save();c.translate(x,y);c.scale(u*dir,u);
  bar(c,ink,-.08,-2,.16,2);bar(c,cream,-.05,-2,.05,2);
  badge(c,ink,0,-1.63,1.4,1.12,.13);
  badge(c,gold,0,-1.65,1.25,.94,.09);
  poly(c,ink,-.38,-2,-.01,-2,.41,-1.65,-.01,-1.3,-.38,-1.3,.04,-1.65);
  c.restore()
 }
 // Large bevels keep the pickup readable as it turns into view.
 function gift(c,x,y,k,t){
  c.save();c.translate(x,y-k*(.75+.08*sin(t*4)));c.scale(k,k);c.rotate(.1*sin(t*3));
  const side=.18*cos(3*t);
  oval(c,'#fa57ab55',0,0,1.04);
  poly(c,'#762c84',-.54,-.5,.54,-.5,.54+side,-.36,.54+side,.6,-.54+side,.6,-.54,.5);
  badge(c,cream,0,0,1.16,1.12,.19);
  badge(c,pink,0,0,1.02,1,.15);
  poly(c,'#ffffff35',-.45,-.43,.42,-.43,-.42,.19);
  poly(c,cream,.09,-.39,-.32,.1,-.06,.08,-.14,.41,.34,-.12,.06,-.08);
  c.restore()
 }
 // Project the axles, body and wing together. The rear axle swings out
 // while the helmet leans into the bend. Keep the shadow on the track.
 function kart(c,x,y,scale,b,index,focus,time,reduced){
  const col=paintColors[index%paintColors.length],fire=b.boost>0,detail=focus||scale>=31;
  const yaw=clamp(b.yaw||0,-.78,.78),cs=cos(yaw),sn=sin(yaw),near=sn<0?-1:1;
  const lift=b.lift>time?sin(PI*unit((b.lift-time)/(b.cut>time?1.17:.81))):0;
  const slide=lift?0:unit(b.slide||0),phase=reduced?0:time;
  const spark=b.tier>=3?'#ff4ca2':b.tier===2?'#ffad23':b.tier===1?'#26eaff':'#eff6ff';
  const sx=(a,d)=>a*cs+d*sn,sy=(a,h,d)=>.38*(a*sn-d*cs)-.93*h;
  const sides=[-near,near];
  c.save();c.translate(x,y);c.scale(scale,scale);
  oval(c,'#19153554',0,0,1.1,.32);
  oval(c,'#160d36aa',0,.008,.93-.19*lift,.22-.05*lift);
  for(const s of sides){
   const rx=sx(s*.76,-.55),ry=sy(s*.76,0,-.55);
   if(slide>.08){
    const dx=-sn*slide*.76,trail=slide*.53;
    poly(c,'#16092568',rx-.16,ry-.05,rx+.16,ry-.05,rx+dx+.2,ry+trail,rx+dx-.2,ry+trail);
    if(!reduced&&detail)for(let i=0;i<3;i++){
     const t=(phase*2.2+i/3)%1;
     oval(c,'#ffeafd59',rx+s*(.19+.31*t)+dx*t,ry-.15+.47*t,slide*(.085+.16*t))
    }
   }
   if(b.drafting&&!fire&&!reduced&&detail)for(let j=0;j<3;j++){
    const ax=s*(1.08+.083*j),ay=(phase*2.3+.37*j)%1-.68;
    line(c,'#acffffbb',.025,ax,ay,ax+s*.075,ay+.32)
   }
  }
  if(!reduced&&b.landedTrick&&time>=b.landedTrick&&time-b.landedTrick<.31){
   const k=unit((time-b.landedTrick)/.31);
   for(let j=0;j<12;j++){
    const a=j*TAU/12,r=1.06+1.12*k;
    oval(c,j%2?gold:cream,r*cos(a),r*.31*sin(a)-.35*sin(PI*k),.107*(1-k))
   }
   c.scale(1+.08*sin(k*PI),1-.16*sin(k*PI))
  }
  c.translate(0,-1.25*lift);
  if(lift&&b.flipFor===b.lift&&b.flipAt<=time){
   const k=unit((time-b.flipAt)/(b.lift-b.flipAt)),amount=sin(PI*k);
   // A quick two-wheel kick. Keep both the road and driver upright.
   if(!reduced)c.rotate((index%2?1:-1)*amount*.53);
   for(let j=0;j<8;j++){
    const a=j*TAU/8+(reduced?0:k*1.35),x=1.31*cos(a),y=-.69+sin(a)*1.1;
    const r=.11*(reduced?1:amount);
    line(c,j%2?cream:gold,.057,x-r,y,x+r,y);line(c,gold,.057,x,y-r,x,y+r)
   }
  }
  if(b.bubble>time){
   oval(c,'#98ffff53',0,-.67,1.31);
   c.strokeStyle=aqua;c.lineWidth=.045;c.stroke();
   oval(c,'#ffffffc4',-.72,-1.56,.13,.058)
  }
  // Every vertex is lateral offset, height and distance ahead of centre.
  function face(color,...v){
   c.fillStyle=color;c.beginPath();c.moveTo(sx(v[0],v[2]),sy(v[0],v[1],v[2]));
   for(let j=3;j<v.length;j+=3)c.lineTo(sx(v[j],v[j+2]),sy(v[j],v[j+1],v[j+2]));
   c.closePath();c.fill()
  }
  function wheel(s,front){
   const a=s*(front?.69:.76),d=front?.63:-.55,r=front?.285:.347;
   const w=(front?.37:.46)*cs+1.6*r*abs(sn);
   c.save();c.translate(sx(a,d),sy(a,r,d));c.rotate(sn*.23);
   badge(c,'#100f24',0,0,w,2*r,.095+abs(sn)*.2);
   badge(c,'#312d49',0,-.036,w-.061,2*r-.113,.064+abs(sn)*.2);
   if(detail){
    for(const k of [-1,1])badge(c,'#13142b',k*w*.235,-.021,.033,1.56*r,.014);
    badge(c,'#635d76',0,-r+.105,w*.65,.04);
    if(!reduced&&b.speed>1){
     const p=((b.distance||0)*1.6)%1;
     for(let j=0;j<3;j++)bar(c,'#14152a91',-w*.39,((p+j)/3-.5)*1.42*r,w*.78,.023)
    }
   }
   if(sn*s>.08){
    const ix=s*(w*.5-r*abs(sn)*.94-.024);
    oval(c,ink,ix,0,r*abs(sn),r*.92);
    oval(c,col,ix,0,r*abs(sn)*.74,r*.74);
    oval(c,'#423666',ix,0,r*abs(sn)*.55,r*.54);
    oval(c,cream,ix,0,r*abs(sn)*.24,r*.25)
   }
   c.restore()
  }
  // Front axle and fairing, then the visible side pods.
  for(const s of sides)wheel(s,true);
  face(ink,-.64,.18,-.62,.64,.18,-.62,.64,.43,.91,-.64,.43,.91);
  for(const s of sides){
   const a=.61*s;
   face(ink,a,.2,-.65,a,.7,-.42,a,.72,.37,a,.54,.89,a,.16,.66);
   face(col,a,.32,-.53,a,.65,-.4,a,.66,.34,a,.5,.84,a,.28,.6);
   face(cream,a,.43,-.42,a,.51,-.42,a,.58,.32,a,.49,.44);
   const hand=sx(s*.45,.44),h=sy(s*.45,.88,.44);
   oval(c,ink,hand,h,.17,.14);oval(c,cream,hand,h-.025,.136,.109);
   line(c,ink,.24,sx(s*.31,.05),sy(s*.31,.72,.05),hand,h+.08);
   line(c,col,.15,sx(s*.31,.05),sy(s*.31,.77,.05),hand,h+.07)
  }
  const lean=sn*.145;
  badge(c,ink,lean,-.667,.85,.59,.21);
  badge(c,col,lean,-.71,.77,.46,.17);
  // A twin-striped crash helmet. Its back crest and ear cups give a
  // second visual reference for the direction of the slide.
  c.save();
  c.translate(lean+sn*.1,-1.14-(reduced?0:.011*sin(phase*23)*unit(b.speed/18)));
  c.rotate(sn*.22);
  oval(c,ink,0,0,.529,.509);
  oval(c,col,0,-.018,.484,.457);
  oval(c,'#34154961',0,.12,.457,.331);
  oval(c,col,0,-.068,.464,.361);
  if(detail){
   for(const s of sides){
    const a=s*.056;
    poly(c,cream,a,-.47,a*2.1,-.46,a*2.13-.26*sn,-.23,a*1.48-.34*sn,.13,a*.37-.34*sn,.13,a-.26*sn,-.23)
   }
   oval(c,'#ffffff8a',-.213,-.314,.112,.052);
   oval(c,'#ffffffcc',-.332,-.239,.035,.028);
   const ear=near*(.453-.121*abs(sn));
   oval(c,ink,ear,.041,.064+.093*abs(sn),.162);
   oval(c,'#5e507d',ear,.039,.042+.069*abs(sn),.118);
   oval(c,aqua,ear,.04,.02+.05*abs(sn),.056);
   const crest=-.34*sn;
   badge(c,ink,crest,.049,.45*cs,.177,.079);
   for(const n of [-1,0,1])badge(c,cream,crest+n*.102*cs,.047,.055*cs,.079,.02)
  }
  c.restore();
  for(const s of sides)wheel(s,false);
  // Rear wing with inset lights. The number plate always faces the
  // camera enough to read two digits on a small phone.
  for(const s of sides){
   line(c,ink,.094,sx(s*.43,-.56),sy(s*.43,.48,-.56),sx(s*.43,-.7),sy(s*.43,.99,-.7))
  }
  face(ink,-.65,.23,-.75,.65,.23,-.75,.71,.76,-.75,-.71,.76,-.75);
  face(col,-.58,.34,-.76,.58,.34,-.76,.65,.716,-.76,-.65,.716,-.76);
  face('#3b1b575e',-.58,.34,-.76,.58,.34,-.76,.61,.44,-.76,-.61,.44,-.76);
  face(ink,-.88,.895,-.8,.88,.895,-.8,.88,1.048,-.8,.8,1.048,-.53,-.8,1.048,-.53,-.88,1.048,-.8);
  face(col,-.84,.937,-.8,.84,.937,-.8,.84,1.011,-.8,.76,1.011,-.59,-.76,1.011,-.59,-.84,1.011,-.8);
  face(cream,-.815,.99,-.8,.815,.99,-.8,.815,1.013,-.8,-.815,1.013,-.8);
  for(const s of sides){
   const a=s*.46,lx=sx(a,-.76),ly=sy(a,.586,-.76);
   c.save();c.translate(lx,ly);c.rotate(.38*sn);
   badge(c,ink,0,0,.316*cs,.163,.047);
   badge(c,'#ff235a',0,0,.242*cs,.095,.032);
   badge(c,'#ffe7bc',0,-.022,.19*cs,.028,.012);
   c.restore();
   const ex=sx(s*.37,-.83),ey=sy(s*.37,.31,-.83);
   oval(c,ink,ex,ey,.127,.122);oval(c,'#9994ae',ex,ey,.094,.091);
   oval(c,fire?aqua:ink,ex,ey,.072,.07);
   if(fire){
    const len=.44+.1*sin(phase*34+index+s),dx=-sn*.36;
    poly(c,'#0f9aff',ex-.107,ey,ex+.107,ey,ex+dx,ey+len);
    poly(c,aqua,ex-.084,ey,ex+.084,ey,ex+dx*.83,ey+len*.83);
    oval(c,cream,ex,ey+.038,.065,.122)
   }
   if(slide>.04){
    const tx=sx(s*.8,-.55),ty=sy(s*.8,0,-.55);
    oval(c,spark+'65',tx,ty,.31*slide,.092*slide);
    if(!reduced){
     for(let j=0;j<(detail?7:3);j++){
      const t=(phase*3.9+.27*j)%1,dx=(s*(.2+.091*j)-sn*.66)*slide,dy=(.13+.23*cos(j*1.8))*slide;
      line(c,spark,.032*(1-t)+.013,tx+t*dx,ty+t*dy,tx+(t+.21)*dx,ty+(t+.21)*dy)
     }
    }
   }
  }
  if(detail||scale>20){
   c.translate(sx(0,-.79),sy(0,.56,-.79));c.rotate(.31*sn);
   badge(c,ink,0,0,.53,.394,.079);badge(c,cream,0,0,.455,.33,.053);
   letters(c,ink,0,-.008,.29,String(index+1),.374)
  }
  c.restore()
 }
 function field(c,W,H,w,view,tv,reduced,people,watching){
  const b=w.b[view],time=w.visualT??w.t,mirror=w.play.mirror;
  const frame=reduced?0:time;
  // The camera follows travel, not body yaw. As speed rises it eases
  // back, revealing the approach to a bend with the rear axle in view.
  const focus=projected(w,b),pace=reduced?0:unit((b.speed-26)/14);
  const grid=unit(1-focus/26);
  // Ease the lens back on launch and bring it in on a clean landing.
  // The horizon never rotates with the stunt.
  const land=reduced||!b.landedTrick?0:unit(1-(time-b.landedTrick)/.39);
  const chase=(tv?9.1:7.72)+pace*.72+grid*(tv?1.45:3.28)-.37*sin(PI*land),cam=focus-chase;
  // On the second headland the main viaduct winds around the lagoon.
  // Drivers taking the green launch fly straight over the gap, clear
  // of contact, then merge at the foot of the next corner.
  function detour(s){
   const a=road(s);
   return a>346&&a<390?-mirror*7.15*sin(PI*(a-346)/44)**2:0
  }
  const flying=b.lift>time?sin(PI*unit((b.lift-time)/(b.cut>time?1.17:.81))):0;
  const f=min(W*1.14,H*(tv?1.27:1.17));
  const horizon=H*(tv?.275:.29);
  const slope=s=>.73*sin(TAU*s/180)+.44*sin(TAU*s/120);
  const turn=bend(focus+8)*mirror;
  const y0=slope(focus),tilt=(slope(focus+12)-slope(focus-4))/16;
  const axis=[0];let x=0,v=-turn*.039;
  for(let i=1;i<=112;i++){
   v+=.012*mirror*bend(cam+i);axis.push(x+=v)
  }
  const q=floor(chase),center=axis[q]+(axis[q+1]-axis[q])*(chase-q);
  const lookX=center+(b.cut>time?0:detour(focus))+b.x*(tv?.78:.84)
    +(reduced?0:turn*.34-(b.yaw||0)*.32);
  const eye=((tv?.785:.803)*H-horizon)*chase/f+(reduced?0:flying*.32);
  function project(d,side=0,direct=false){
   const s=clamp(d,.23,111.99),i=floor(s),u=f/s;
   const center=axis[i]+(axis[i+1]-axis[i])*(s-i)+(direct?0:detour(cam+s));
   return {x:W*.5+(center+side-lookX)*u,y:horizon+(eye+y0-slope(cam+s)+(s-chase)*tilt)*u,u}
  }
  bay(c,W,horizon,focus,mirror);
  // A bright lagoon below the causeway. The near surface is painted in
  // distance order so no gaps open up in a hard turn or on a narrow screen.
  lagoon(c,W,H,horizon,focus,mirror);
  function strip(a,b,left,right,color,up=0){
   const z=a.y-a.u*up-.44,y=b.y-b.u*up+.51;
   poly(c,color,a.x+left*a.u,z,a.x+right*a.u,z,b.x+right*b.u,y,b.x+left*b.u,y)
  }
  const band=2;
  let far=project(112);
  for(let j=floor((cam+112)/band)*band;j>cam-band;j-=band){
   const d=j-cam,near=project(d),phase=road(j),alt=(j/band)&1;
   const edge=alt?'#f7357a':'#ffeeca';
   strip(far,near,-6,6,alt?'#57416a':'#473a6c');
   strip(far,near,-5.55,5.55,alt?'#ff7b8d':'#ff697b');
   strip(far,near,-4.8,4.8,alt?'#353351':'#393855');
   strip(far,near,-4.58,4.58,alt?'#504767':'#554a6b');
   for(const side of [-1,1]){
    strip(far,near,side*4.8,side*5.35,edge);
    strip(far,near,side*4.4,side*4.49,aqua);
    if(alt)strip(far,near,side*1.58,side*1.69,'#f4ddde');
    strip(far,near,side*5.6,side*5.95,aqua,.34)
   }
   if(phase<4)for(let i=0;i<12;i++)strip(far,near,(i-6)*.78,(i-5)*.78,(i+alt)%2?cream:ink);
   if(phase>=346&&phase<390){
    const l=mirror*3.35,front=project(d,l,true),back=project(d+band,l,true);
    strip(back,front,-1.16,1.16,alt?'#70ec83':'#4ece99');
    for(const k of [-1,1])strip(back,front,1.05*k,1.16*k,lime)
   }
   // The matching arrows stay glued to the asphalt even on a bank.
   // Keep them ahead of the kart, and leave the shortcut landing clear.
   if(d>chase+1&&d<55&&j%6===0&&(phase<346||phase>390)&&j<finish){
    const ax=laneAt(j)*mirror,bx=laneAt(j+band)*mirror;
    const y=near.y-.025*near.u,tip=far.y-.025*far.u;
    const ex=far.x+bx*far.u,cx=near.x+ax*near.u;
    poly(c,nearCut(j)?lime:'#6af9fdc9',cx-.49*near.u,y,ex,tip,cx+.49*near.u,y,
      cx+.21*near.u,y,(cx+ex)/2,(tip+y)*.5,cx-.21*near.u,y)
   }
   far=near
  }
  const scene=[];
  for(let j=(floor(cam/8)+1)*8;j<cam+104;j+=8){
   const direction=bend(j)*mirror;
   for(const side of [-1,1]){
    if(side===mirror&&detour(j))continue;
    const palmSide=abs(direction)<.38||side*direction>0;
    if(j%16===0&&palmSide)continue;
    const o=project(j-cam,(palmSide?7.35:5.84)*side);
    if(o.x< -2*o.u||o.x>W+2*o.u)continue;
    scene.push({d:j-cam,type:palmSide?'palm':'sign',o,side:palmSide?side:Math.sign(direction)})
   }
  }
  for(const [at,type,...lanes] of gates){
   const d=road(at-cam);
   if(d>104||d<.32||cam+d>finish)continue;
   for(const lane of lanes)scene.push({d,type,o:project(d,lane*mirror),lane:lane*mirror})
  }
  const finishGap=road(-cam);
  if(finishGap<102&&finishGap>1)scene.push({d:finishGap,type:'line',o:project(finishGap)});
  for(let i=0;i<w.b.length;i++){
   const r=w.b[i];
   if(r.left||i===view)continue;
   // Stagger the pre-race grid, then converge smoothly onto the shared
   // start time. Drivers can see a lapped car only on its actual lap path.
   const spacing=(floor(view/4)-floor(i/4))*4*unit(1-time/1.45);
   const delta=projected(w,r)-cam+spacing,d=road(delta);
   if(d>90||d<chase-2.1||r.finishMs!=null&&time-r.finishMs/1000>1.2&&i!==view)continue;
   scene.push({d,type:'car',i,o:project(d,r.x,r.cut>time)})
  }
  scene.sort((a,b)=>b.d-a.d);
  const target=b.magnet>time?ahead(w,b):null,tags=[];
  for(const {d,type,i,o,side,lane} of scene){
   const {x,y,u}=o;
   if(type==='palm')palm(c,x,y,u,side);
   else if(type==='sign')sign(c,x,y,u,side);
   else if(type==='line'){
    bar(c,ink,x-5.1*u,y-4*u,.22*u,4*u);
    bar(c,ink,x+4.88*u,y-4*u,.22*u,4*u);
    badge(c,ink,x,y-3.84*u,10.66*u,1.1*u,.13*u);
    for(const k of [-1,1])for(let j=0;j<6;j++)for(let l=0;l<2;l++)if((j+l)%2)
     bar(c,cream,x+(k*3.99+(j-3)*.37)*u,y+(-4.23+l*.37)*u,.37*u,.37*u);
    const title=cam+d<1?'START':cam+d>lap+1?'FINISH':'LAP 2';
    letters(c,gold,clamp(x,W*.19,W*.81),y-3.84*u,.76*u,title,min(4.9*u,W*.36))
   }else if(type==='gift')gift(c,x,y,u,frame);
   else if(type==='car'){
    if(x< -1.65*u||x>W+1.65*u)continue;
    const r=w.b[i];
    // Leave a little visibility through a car just as you overtake it.
    c.save();c.globalAlpha=unit((d-chase+2.1)/2.1);
    if(d<chase+3&&abs(b.x-r.x)<1.25)c.globalAlpha*=.54;
    if(target===r&&!tv){
     for(const side of [-1,1]){
      const base=W*.5+side*.18*W;
      line(c,'#28b4f55e',max(2,W*.015),base,H*.82,x,y-u*.9);
      line(c,aqua,max(1,W*.004),base,H*.82,x,y-u*.9)
     }
    }
    kart(c,x,y,u,{...r,distance:projected(w,r)},i,false,time,reduced);
    if(d>chase-.75&&d<(tv?50:36)&&!(d<chase+4.4&&abs(r.x-b.x)<1.25)){
     const h=clamp(u*.57,min(W,H)*(tv?.047:.056),min(W,H)*.071);
     tags.push({i,d,x,y:y-u*(r.lift>time?3.34:1.88)-h*.5,h})
    }
    c.restore()
   }else{
    const ramp=type!=='pad',color=type==='pad'?aqua:type==='cut'?lime:gold;
    const front=project(max(.35,d-2),lane),back=project(d+2,lane),wide=width[type];
    const y1=back.y-(ramp?.58:0)*back.u,y2=front.y;
    const a=back.x-wide*back.u,b=back.x+wide*back.u,l=front.x-wide*front.u,r=front.x+wide*front.u;
    poly(c,color,a,y1,b,y1,r,y2,l,y2);
    const tint=type==='pad'?'#0886de':type==='cut'?'#0c7855':'#f86e19';
    for(let k=0;k<3;k++){
     const f=.08+.29*k,h=y2-y1;
     const x1=a+(l-a)*f,x2=b+(r-b)*f,y=y1+h*f;
     poly(c,tint,x1,y+.1*h,(x1+x2)/2,y,x2,y+.1*h,x2,y+.25*h,(x1+x2)/2,y+.15*h,x1,y+.25*h)
    }
    if(type==='cut'){
     badge(c,ink,x,y-1.37*u,2.32*u,.77*u,.12*u);
     letters(c,lime,x,y-1.36*u,.54*u,mirror>0?'CUT ↗':'↖ CUT',1.98*u)
    }
   }
  }
  // Spend the available space on nearby drivers. A short number tag is preferable to two unreadable names.
  const boxes=[],list=tv&&W/H>1.38;
  tags.sort((a,b)=>Number(b.i===view)-Number(a.i===view)||a.d-b.d);
  let marked=false;
  for(const {i,d,x,y,h} of tags){
   if(y-h*.55<min(H/11.8,W/(tv?24:21))*(tv?2.06:3.6)||y>H*(tv?.8:.76))continue;
   for(const compact of [false,true]){
    const focus=i===view,code='#'+(i+1),name=(people?.[i]?.name||'').slice(0,8);
    if(!compact&&(!name||d>34&&!focus))continue;
    const txt=compact?code:code+' '+name;
    const k=people?.[i]?.char;
    const head=!marked&&!focus&&!compact&&Number.isInteger(k)&&k>=0&&k<20&&
     atlas?.complete&&atlas.naturalWidth>0&&!!c.drawImage;
    const wide=h*((compact?1.81:min(5.4,1+txt.length*.41))+(head?.59:0)),left=x-wide*.5;
    if(left<(list?W*.198:2)||left+wide>W-2)continue;
    if(tv&&left+wide>W-5.6*min(H/11.8,W/24)&&y-h*.55<3.2*min(H/11.8,W/24))continue;
    if(boxes.some(o=>abs(x-o.x)<(wide+o.wide)*.54&&abs(y-o.y)<(h+o.h)*.56))continue;
    boxes.push({x,y,wide,h});
    badge(c,ink,x,y,wide+h*.1,h*1.12);
    badge(c,focus?gold:ink,x,y,wide,h);
    if(head){
     const size=atlas.naturalWidth/5;
     oval(c,paintColors[i],left+.57*h,y,.54*h);
     c.drawImage(atlas,k%5*size,floor(k/5)*size,size,size,left+.055*h,y-.52*h,1.04*h,1.04*h);
     marked=true
    }else oval(c,paintColors[i],left+.34*h,y,.16*h);
    letters(c,focus?ink:cream,x+(head?.52:.17)*h,y-.015*h,.65*h,txt,wide-(head?1.26:.59)*h);
    poly(c,focus?gold:paintColors[i],x-.22*h,y+.46*h,x+.22*h,y+.46*h,x,y+.74*h);
    break
   }
  }
  if(!tv&&!watching&&b.finishMs==null){
   if(b.paint>time){
    const alpha=unit((b.paint-time)*3);
    c.save();c.globalAlpha=.87*alpha;
    for(let j=0;j<8;j++){
     const x=W*(j%2?.12:.88),y=H*(.34+.13*floor(j/2)),r=min(H,W)*(.09+.04*sin(j));
     oval(c,'#ca2ede',x,y,r);
     for(let k=0;k<7;k++)oval(c,'#df38ca',x+cos(k)*r*1.21,y+sin(k)*r*1.21,r*(.12+.13*(k%3)))
    }
    c.restore()
   }
   if(b.bubble>time){
    c.strokeStyle=aqua;c.lineWidth=min(W,H)*.021;c.strokeRect(0,0,W,H)
   }
   if(!reduced&&b.boost>0){
    for(let j=0;j<23;j++){
     const a=j*TAU/23,k=.51+.24*((j*.16+time*2)%1),x=W*cos(a),y=H*sin(a);
     line(c,j%3?'#fffed485':'#22ffeb82',H*.005,W*.5+x*k,H*.46+y*k,W*.5+x*(k-.15),H*.46+y*(k-.15))
    }
   }
  }
  // Draw the local car last so the driving line stays visible through
  // the start gantry, side-by-side passes and the landing after a jump.
  const here=project(chase,b.x,b.cut>time);
  kart(c,here.x,here.y,here.u,{...b,distance:focus,tier:driftTier(w,b)},view,true,time,reduced);
  if(!watching&&b.finishMs==null&&b.charge){
   const stage=driftTier(w,b),h=min(W*.038,H*.045);
   const x=here.x,y=H*.938;
   const col=[cream,aqua,gold,pink][stage];
   badge(c,ink,x,y,h*6.62,h*1.21);
   for(let k=0;k<3;k++){
    const left=x+(k-1.48)*h*2.06,fill=unit((driftTime(w,b)-[0,.32,.87][k])/[.32,.55,.45][k]);
    badge(c,'#514e75',left+.95*h,y,1.9*h,.6*h,.1*h);
    if(fill>0)badge(c,col,left+.95*h*fill,y,1.9*h*fill,.6*h,.1*h)
   }
  }
 }
 // TV holds a shot long enough to follow a pass. A rank change alone
 // cannot jerk the camera between two nearly tied cars every single tick.
 const cuts=new WeakMap();
 function director(c,w,order,reduced){
  const t=w.visualT??w.t,lead=order[0],previous=cuts.get(c);
  if(!lead)return 0;
  if(previous&&previous.start===w.born&&t>=previous.at&&
     t-previous.at<(reduced?10:4.15)&&!w.b[previous.seat]?.left&&
     w.b[previous.seat]?.finishMs==null&&lead.p.distance<finish-78)return previous.seat;
  let target=lead;
  if(w.play.first!=null)target=order.find(v=>v.p.finishMs==null&&v.p.started)||lead;
  else if(lead.p.distance<finish-78&&!reduced){
   let best=1e9;
   for(let j=1;j<order.length;j++){
    const row=order[j],front=order[j-1];
    if(!row.p.started||row.p.finishMs!=null)continue;
    const value=front.p.distance-row.p.distance+1.9*j+(previous?.seat===row.i?12:0);
    if(value<best){best=value;target=row}
   }
  }
  cuts.set(c,{start:w.born,at:t,seat:target.i});
  return target.i
 }
 function film(c,W,H,w,me,people,reduced){
  const order=w.b.flatMap((p,i)=>p.left?[]:[{p,i}]).sort((a,b)=>b.p.score-a.p.score);
  if(!order.length)return;
  // Leave a moment to read both splits before following a racer who
  // is still driving. The phone's header retains its own finish time.
  const my=w.b[me],tv=me<0;
  const watching=!tv&&my?.finishMs!=null&&(w.visualT??w.t)>my.finishMs/1000+2.3&&
   order.some(v=>v.p.finishMs==null&&v.p.started);
  const view=tv||watching?director(c,w,order,reduced):me,p=w.b[view];
  if(!p)return;
  const u=min(W/(tv?24:21),H/11.8),x=W*.5;
  c.save();c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
  field(c,W,H,w,view,tv,reduced,people,watching);
  const n=place(w,p),label='POS '+n+'/'+order.length;
  const lapNo=Math.min(2,1+floor(p.distance/lap));
  const item=items[p.item],turn=bend(projected(w,p)+8)*w.play.mirror;
  const dial=(tx,color,size,str)=>{
   badge(c,ink,tx,1.17*u,size*u,1.48*u);
   letters(c,color,tx,1.13*u,.9*u,str,(size-.65)*u)
  };
  dial(2.93*u,cream,5.1,label);
  dial(W-2.93*u,gold,5.1,'LAP '+lapNo+'/2');
  // A stable two-lap strip, even across broadcast camera cuts. The
  // white marker follows the featured kart. Lapped cars stay a lap
  // apart instead of looking like challengers in the same corner.
  const railX=W-2.93*u,railY=2.57*u,span=u*4.19;
  const marker=b=>railX+span*(projected(w,b)/finish-.5);
  badge(c,ink,railX,railY,u*5.1,u*.93);
  line(c,'#7765a9',u*.147,railX-span/2,railY,railX+span/2,railY);
  line(c,aqua,u*.147,railX-span/2,railY,marker(p),railY);
  line(c,gold,u*.094,railX,railY-.29*u,railX,railY+.29*u);
  for(const {p:b,i} of order)if(i!==view)oval(c,paintColors[i],marker(b),railY,.166*u);
  oval(c,cream,marker(p),railY,.313*u);
  oval(c,ink,marker(p),railY,.237*u);
  oval(c,paintColors[view],marker(p),railY,.152*u);
  if(watching){
   const name=(people?.[view]?.name||'Racer').slice(0,10);
   dial(x,gold,8.62,'Watching #'+(view+1));
   badge(c,ink,x,2.83*u,8.62*u,1.38*u);
   letters(c,paintColors[view],x,2.8*u,.87*u,name,7.72*u);
   const own='You · '+result(my.score);
   badge(c,ink,x,H-.8*u,8.62*u,1.27*u);
   letters(c,cream,x,H-.83*u,.8*u,own,7.94*u);
   c.restore();return
  }
  if(tv){
   // Keep every racer identifiable even when the field splits into packs.
   const y=H-u*1.05;
   const name=(people?.[view]?.name||'Racer').slice(0,12);
   const left=min(10.3*u,W*.39);
   badge(c,ink,left*.5+.4*u,y,left,1.65*u);
   oval(c,paintColors[view],1.26*u,y,.41*u);
   letters(c,gold,left*.5+.96*u,y-.03*u,.96*u,'#'+(view+1)+' '+name,left-1.95*u);
   const width=min(8.54*u,W*.29);
   badge(c,ink,W-width*.5-.4*u,y,width,1.65*u);
   letters(c,p.finishMs==null?aqua:gold,W-width*.5-.4*u,y-.03*u,.93*u,
    p.finishMs==null?Math.round(p.speed*3.6)+' KM/H':result(p.score),width-.88*u);
   if(W/H>1.38){
    // Reserve the lap counter above the list and the driver plate below it.
    const r=min(.57*u,(H-4.6*u)/(2.28*order.length)),panel=min(.18*W,6.04*u);
    for(let j=0;j<order.length;j++){
     const {i}=order[j],bh=2.44*u+2.28*r*(j+.5),left=.36*u;
     const name=(people?.[i]?.name||'Driver').slice(0,10);
     badge(c,i===view?gold:'#171434eb',left+panel*.5,bh,panel,r*2.08,.34*r);
     badge(c,paintColors[i],left+1.19*r,bh,2.13*r,1.86*r,.26*r);
     letters(c,ink,left+1.18*r,bh,1.23*r,'#'+(i+1),1.92*r);
     c.textAlign='left';
     letters(c,i===view?ink:cream,left+2.59*r,bh,1.34*r,name,panel-3*r);
     c.textAlign='center'
    }
   }
  }else{
   // Use the same permanent race number and paint as the TV. Place
   // on the timing board can change many times without changing identity.
   badge(c,ink,2.93*u,2.81*u,5.1*u,1.29*u);
   oval(c,paintColors[view],1.12*u,2.81*u,.36*u);
   letters(c,cream,3.22*u,2.8*u,.78*u,'YOU #'+(view+1),3.45*u);
   const pace=Math.round(3.6*p.speed);
   const speedPos=W/H>2?W*.5:W-2.93*u;
   if(!p.charge&&p.finishMs==null){
    badge(c,ink,speedPos,H-.83*u,5.15*u,1.18*u);
    letters(c,p.boost>0?aqua:cream,speedPos,H-.85*u,.73*u,pace+' KM/H',4.4*u)
   }
  }
  // Coach the driver near the top edge. Never put instructions over
  // the racing line or the kart. The station clock stops on the stripe.
  if(!tv||p.finishMs!=null){
   const t=w.visualT??w.t,shortcut=nearCut(projected(w,p))&&p.finishMs==null;
   const slide=p.charge&&p.drift>t,stage=driftTier(w,p);
   const message=p.finishMs!=null?hint(w,view):!p.started?'Steer to move':
    abs(p.x)>4.02&&p.lift<=t?'Steer off the rail!':
    trickOpen(p,t)&&p.flipFor!==p.lift?'Tap Trick for turbo!':
    slide?(p.held&&stage?(stage===3?'Release · Max turbo!':'Release to boost'):stage?'Drifting!':'Hold to charge'):
    shortcut?cutCall(w):p.flashUntil>t?p.flash:p.drafting?'Drafting':
    p.nextDrift<=t&&abs(turn)>.3?(turn>0?'Drift right  »':'«  Drift left'):
    w.t<2?'Blue strips boost you':'';
   if(message){
    const sw=min(W*.9,u*(1.58+message.length*.51));
    const y=p.finishMs!=null?H*.404:W/H>1.7?H*.252:min(.245*H,4.47*u);
    const col=p.finishMs!=null?gold:slide&&stage?[ink,aqua,gold,pink][stage]:shortcut?lime:'#20113ce8';
    badge(c,col,x,y,sw,u*1.41);
    letters(c,p.finishMs!=null||shortcut||slide&&stage>0&&stage!==3?ink:cream,x,y-.015*u,u*.85,message,sw-u*.84);
    if(p.finishMs!=null&&p.lapMs){
     const splits='L1  '+watch(p.lapMs)+'    L2  '+watch(p.finishMs-p.lapMs);
     badge(c,ink,x,y+1.42*u,12.66*u,1.21*u);
     letters(c,cream,x,y+1.405*u,.71*u,splits,11.95*u)
    }
   }
  }
  // Use the existing overtake slot for the attacker. Keep the next
  // bend, drift cue and shortcut sign visible under a paint splash.
  const painted=p.paint>(w.visualT??w.t)&&p.painter!=null&&p.finishMs==null;
  const pass=painted?null:tv?w.play.pass:p.pass;
  // In landscape the item slot yields to announcements. The action
  // button still names the item, and drift instructions remain visible.
  const singleRow=tv||H<15*u;
  const passing=pass?.until>(w.visualT??w.t)&&!w.b[pass.i].left&&!w.b[pass.other].left&&p.finishMs==null;
  if(painted){
   const by=(people?.[p.painter]?.name||'#'+(p.painter+1)).slice(0,8);
   const caption=tv?by+' painted #'+(view+1):'Paint · '+by;
   const wide=(tv?11.66:8)*u,cy=(singleRow?1.17:2.82)*u;
   badge(c,pink,x,cy,wide,1.38*u);
   letters(c,cream,x,cy-.02*u,.81*u,caption,wide-.56*u)
  }
  if(passing){
   const driver=(people?.[pass.i]?.name||'#'+(pass.i+1)).slice(0,8);
   const other=(people?.[pass.other]?.name||'#'+(pass.other+1)).slice(0,8);
   const text=tv?driver+(pass.pos===1?' takes the lead!':' passes '+other):
     (pass.pos===1?'In the lead!':'Passed #'+(pass.other+1));
   const sw=(tv?11.68:7.3)*u,cy=(singleRow?1.17:2.85)*u;
   badge(c,pass.pos===1?gold:aqua,x,cy,sw,1.42*u);
   letters(c,ink,x,cy,.81*u,text,sw-.72*u)
  }
  const island=tv&&!painted&&(nearCut(projected(w,p))||p.cut>w.t);
  if(island&&!passing){
   badge(c,lime,x,1.17*u,10.3*u,1.48*u);
   letters(c,ink,x,1.13*u,.84*u,p.cut>w.t?'Island shortcut!':cutCall(w),9.44*u)
  }else if(p.finishMs==null&&(!singleRow||!painted&&!passing&&(!tv||item))){
   const text=item||'Find a box';
   badge(c,item?pink:ink,x,1.17*u,6.63*u,1.48*u);
   letters(c,cream,x,1.13*u,.83*u,text,5.96*u)
  }
  c.restore()
 }
 F.add(51,{
  title:'Road Rage',kind:'solo',seconds:limit,action:'Drift',
  stick:true,controls:['Drift','Item'],labels,
  short:'Steer through two laps. Hold Drift on corners and release at the sparks!',
  lesson:()=>({goal:'Win the two-lap race!',
   how:'Steer to start. Hold Drift on bends and release at the sparks. Tap Trick in the air for turbo!',
   points:'First across wins! Blue strips boost you. Pink boxes give items. Unfinished karts rank by distance.'}),
  init,speed,skill,step,bot,hint,banner,art,fallback,result,live,drawRace,clock,deadline,driftTier,driftTime
 })
})();
