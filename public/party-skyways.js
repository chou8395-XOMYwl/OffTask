// Skyways. Cloudburst uses the glider footprints on the storm plane.
// Rocket Orchard's front camera shows height, never a steering target.
(()=>{
 const F=globalThis.PartyCore.festival,{rand,len,clamp,say}=F;
 const {PI,min,max,abs,round,hypot,sin,cos}=Math,TAU=2*PI;
 const unit=n=>clamp(n,0,1),clock=w=>w.visualT??w.t,fixed=t=>round(t*100)/100;
 const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const gold=0xffce35,mint=0x5bffe4,cream=0xfff9dd,night=0x251345,coral=0xff3864;
 const css=c=>'#'+c.toString(16).padStart(6,'0');
 function pilots(w,s){
  w.play.seed=w.seed;
  w.b.forEach((p,i)=>Object.assign(p,{started:!!s.people[i].bot,giant:w.b.length>8?.86:1,
   pulse:-5,power:0,guardUntil:0,dizzy:0,precision:0,samples:0}))
 }
 // Keep points, height and time intact for the whole game. Only tied
 // results need an accuracy mark. Use one binary fraction below half
 // a point, so a tiebreak cannot reverse a higher score or alter a time.
 function settle(w){
  if(w.play.finished)return;
  const active=w.b.filter(p=>!p.left&&p.score>0);
  const tied=active.filter(p=>active.some(q=>q!==p&&p.score===q.score));
  for(const p of tied){
   if(p.samples)p.score+=(1+round(100*unit(p.precision/p.samples)))/256
  }
  w.play.finished=true
 }
 function mark(n){
  const part=n-Math.floor(n);
  return part?' · '+(round(256*part)-1)+'%':''
 }
 const cloudResult=n=>Math.floor(n)+(Math.floor(n)===1?' pt':' pts')+mark(n);
 // Release radial pushes together on the next physics step. Two players
 // pressing together both keep their ground. Each target is displaced at
 // most once and the nearest active gust determines its direction.
 function release(w,p,power){
  p.pulse=w.t;p.originX=p.x;p.originZ=p.z;p.power=power;
  p.guardUntil=max(p.guardUntil,w.t+.36);p.fire=true
 }
 function pushes(w){
  const sources=w.b.filter(p=>p.fire&&!p.left);
  if(!sources.length)return;
  for(const victim of w.b){
   if(victim.left||victim.guardUntil>w.t||victim.dizzy)continue;
   let near=Infinity,p;
   for(const from of sources){
    const dist=hypot(from.originX-victim.x,from.originZ-victim.z);
    if(from!==victim&&dist<near&&dist<from.power){p=from;near=dist}
   }
   if(!p)continue;
   const distance=2.21;
   if(!F.shove(w,p,victim,{distance,guard:1.04,dir:[victim.x-p.originX,victim.z-p.originZ]}))continue;
   if(victim.started&&safe(w.play,victim)){
    victim.blownBy=w.b.indexOf(p);victim.blownAt=w.t
   }
  }
  for(const p of sources)p.fire=false
 }
 // Cloudburst. Two storm fronts slide across the sky, turning from
 // purple to electric pink as they lock. The bright gap between them
 // is the only safe place when lightning lands. Everyone flies again.
 const spans=[3.6,3.3,3.1,2.95,2.8,2.65,2.5,2.35,2.2,2.1];
 function roll(w){
  const a=w.play,k=a.round++;
  a.axis=(k+Math.floor(rand(a.seed)*2))%2?'x':'z';
  const span=a.axis==='x'?4.62:3.37;
  a.radius=(a.axis==='x'?1.88:1.58)-.084*k+.021*max(0,w.b.length-4);
  // Turn from side to side, without repeating a safe corner.
  const key=a.seed+k*293;
  const sign=((k>>1)+Math.floor(rand(a.seed+921)*2))%2?1:-1;
  a.finish=sign*(span-a.radius-.18)*(.52+.47*rand(key+18));
  a.from=a.finish-sign*(.88+rand(key+62)*(.72+.07*k));
  a.start=w.t;a.end=fixed(w.t+spans[k]);a.next=fixed(a.end+.60);
  a.center=a.from;a.result=false;a.saved=0;a.credit='';
  for(const p of w.b){p.blownBy=-1;p.singed=false}
 }
 function gap(a,t){
  const u=unit((t-a.start)/(a.end-a.start-.62));
  return a.from+(a.finish-a.from)*u*(2-u)
 }
 const fringe=.075;
 const safe=(a,p)=>abs(p[a.axis]-a.center)<=a.radius;
 function forecast(w){
  const a=w.play;
  if(a.result&&w.t>=a.next){
   if(a.round===spans.length){settle(w);return}
   roll(w)
  }
  a.center=gap(a,w.t)
 }
 function thunder(w){
  const a=w.play;
  if(a.result)return;
  F.separate(w,.63);
  pushes(w);
  if(w.t<a.end)return;
  a.result=true;
  const pilots=w.b.filter(p=>!p.left&&p.started);
  const clears=pilots.filter(p=>safe(a,p));
  a.saved=clears.length;
  const last=a.saved===1&&pilots.length>1;
  if(last)a.credit='P'+(w.b.indexOf(clears[0])+1)+' alone in the sky! +2';
  for(const p of pilots){
   if(safe(a,p)){
    p.samples++;p.precision+=1-abs(p[a.axis]-a.center)/a.radius;
    p.score+=last?2:1;say(w,p,last?'Only one! +2':'+1',.56)
   }else{
    p.singed=true;p.hit=1;p.dizzy=.53;
    say(w,p,'Zapped!',.54);
    if(!a.credit&&p.blownBy>=0&&w.t-p.blownAt<.87&&!w.b[p.blownBy].left)
     a.credit='P'+(p.blownBy+1)+' blew P'+(w.b.indexOf(p)+1)+' into lightning!'
   }
  }
 }
 function gust(w,p){
  p.wait=1.28;
  // Steer while gusting to surf the front. A neutral gust is a brace,
  // useful for holding a narrow strip when another glider closes in.
  p.boost=hypot(p.mx,p.mz)>.16?.29:0;
  release(w,p,2.18)
 }
 const close=(w,p)=>w.b.some(q=>q!==p&&!q.left&&len(p,q)<2.18);
 function pilot(w,p,i){
  const a=w.play,key=a.seed+141*i+53*a.round;
  if(a.result||w.t<a.start+.32+rand(key)*.55)return;
  // Cautious gliders seek the center. Others overshoot as the sky shifts,
  // committing early enough to be blown past the edge before the bolt.
  const bold=rand(key+11)<.41;
  const aim=a.center+.66*(a.finish-a.center)+(bold?
   (a.radius+.48-rand(key+1)*.85)*(rand(key+3)<.5?-1:1):a.radius*(rand(key+1)-.5)*1.55);
  const delta=aim-p[a.axis],lane=min(2.7,.45+w.b.length*.205)*sin(i*2.4+a.round)-p[a.axis==='x'?'z':'x'];
  const go=a.end-w.t<=.28+.64*rand(key+2)&&close(w,p)&&rand(key+9)>.28;
  if(a.end-w.t<.54&&rand(key+5)<.19)return [0,0,go];
  return a.axis==='x'?[2*delta,lane,go]:[lane,2*delta,go]
 }
 function cloudHint(w,i){
  const a=w.play,p=w.b[i];
  if(a.result)return a.credit||a.saved+' clear! Get ready!';
  if(!p)return 'Fly between the storm fronts!';
  if(!p.started)return 'Steer into the blue gap!';
  if(!safe(a,p))return 'Fly '+(a.axis==='x'?(p.x<a.center?'right!':'left!'):(p.z<a.center?'down!':'up!'));
  return !p.wait&&close(w,p)?'Gust to blow rivals out!':'Hold the blue gap!'
 }
 function cloudBanner(w){
  const a=w.play,left=max(0,a.end-clock(w));
  return a.round+'/10 · '+(a.result?a.credit||a.saved+' stayed up!':left<.62?'Strike in '+left.toFixed(1)+'s!':'Follow blue · '+left.toFixed(1)+'s')
 }
 function flying(w,p){
  const a=w.play,t=clock(w);
  if(p.singed)return .32-.75*sin(PI*unit((t-a.end)/.60));
  return .36+(still()?0:.043*sin(6*t+p.x)+.17*sin(PI*unit((t-p.pulse)/.46)))
 }
 // Rocket Orchard is a vertical race. Each player rides a spring-mounted
 // fruit rocket. Launch on the press and judge everyone on the same bell.
 const garden=30,goal=60,finish=10000,fruit=[0xff355a,0xff961d,0xa859eb,0xff588e];
 const fruitResult=n=>(n>=finish?((garden*1000+finish-Math.floor(n))/1000).toFixed(2)+'s':Math.floor(n)+'m')+mark(n);
 const ms=t=>round(1000*t);
 const gapX=n=>min(2.36,9.12/n),lane=(n,i)=>(i-(n-1)*.5)*gapX(n);
 const size=n=>min(.61,.372*gapX(n));
 function cycle(a,start){
  // Leave enough time between the last legal touch of this beat and the
  // first legal touch of the next for the player to land on the new pad.
  const turn=++a.turn;
  a.round=turn; // Bound the worker's out-of-order button history to one beat.
  a.start=start;
  // Even on the slowest sequence, twenty normal gold launches can win.
  a.beat=start+(turn===1?1750:max(1375,1580-turn*24)+50*(Math.floor(rand(a.seed+turn*5)*4)-2));
  a.open=a.beat-(turn<5?470:turn<11?420:380);
  a.close=a.beat+190;
  // Keep the on-screen beat crisp, but honor a thumb landing just
  // outside the light. Reserve the same travel allowance for everyone.
  a.settle=a.close+60+250;
  a.active=a.settle<=garden*1000
 }
 function plant(w,s){
  pilots(w,s);
  const a=w.play;
  a.turn=0;a.first=null;
  cycle(a,0);
  for(const [i,p] of w.b.entries())Object.assign(p,{x:lane(w.b.length,i),z:0,dx:0,dz:1,
   vx:0,vz:0,height:0,from:0,lift:-10,pressTurn:0,amount:0,gain:0,finishMs:null})
 }
 function valid(a,t){return a.active&&t>=a.open&&t<=a.close}
 const bullseye=(a,t)=>abs(t-a.beat)<=120;
 function timing(w){
  const a=w.play,t=ms(clock(w)),start=a.start+(a.turn===1?0:440);
  return {progress:t>a.close?0:unit((t-start)/max(1,a.open-start)),perfect:valid(a,t)&&bullseye(a,t)}
 }
 function bounce(w,p,i,pressed=ms(w.t)){
  const a=w.play;
  p.wait=0;p.dx=0;p.dz=1;
  if(p.finishMs!=null||!a.active||p.pressTurn===a.turn||pressed<a.start)return;
  // An early reach doesn't consume the jump. Once a tap scores, a
  // second tap cannot upgrade it to a perfect landing.
  if(pressed<a.open-85||pressed>a.close+60){
   p.earlyAt=pressed;
   say(w,p,pressed>a.close?'Next gold':'Wait for gold',.22);
   return
  }
  p.pressTurn=a.turn;p.launchMs=pressed;
  const error=abs(pressed-a.beat);
  p.amount=bullseye(a,pressed)?5:3;
  p.samples++;p.precision+=max(0,1-error/415)
 }
 function orchard(w){
  const a=w.play,t=ms(w.t);
  if(!a.active||a.doneAt){
   if(t>=min(a.doneAt||Infinity,garden*1000))settle(w);
   return
  }
  if(t<a.settle)return;
  for(const p of w.b){
   if(p.left||p.finishMs!=null)continue;
   p.gain=p.pressTurn===a.turn?p.amount:0;
   if(!p.gain)continue;
   // A v189 room can have a tap queued before launchMs was recorded.
   // Keep that tap and sample the very same arc across a delayed snapshot.
   p.lift=(p.launchMs??a.beat)/1000;
   p.from=p.height;p.height=min(goal,p.height+p.gain);p.score=p.height;
   if(p.height>=goal){
    p.finishMs=a.beat;p.score=finish+garden*1000-a.beat;
    a.first??=p.finishMs;
    say(w,p,'Finish!',1.3)
   }else say(w,p,p.gain===5?'Perfect! +5m':'+3m',.52)
  }
  cycle(a,a.beat);
  if(w.b.every(p=>p.left||p.finishMs!=null)||a.first!=null&&t-a.first>3350){
   a.doneAt=t+1050;a.active=false
  }
 }
 function picker(w,p,i){
  const a=w.play;
  if(p.finishMs!=null||p.pressTurn===a.turn||!a.active)return;
  const key=a.seed+397*i+a.turn*37;
  if(rand(key)<.087)return;
  if(ms(w.t)>=a.beat-145+round((rand(key+3)-.5)*(560-i%3*50)))return [0,0,true]
 }
 // The renderer can replay an unacknowledged local tap. Read the same
 // start time before and after the room commits the result. Never mutate
 // a score, actor or shared progress counter when drawing a frame.
 const launched=(w,p)=>p.pressTurn===w.play.turn&&p.amount>0;
 const meters=(w,p)=>launched(w,p)?min(goal,p.height+p.amount):p.height;
 const ageOf=(w,p)=>clock(w)-(launched(w,p)?(p.launchMs??w.play.beat)/1000:p.lift);
 const gainOf=(w,p)=>launched(w,p)?p.amount:p.gain;
 const awardText=p=>p.amount===5?'Perfect! +5m':'+3m';
 function fruitHint(w,i){
  const a=w.play,p=w.b[i],t=ms(clock(w));
  if(p?.finishMs!=null)return 'Finish · '+fruitResult(p.score);
  if(!a.active)return 'Finish!';
  if(p&&launched(w,p))return meters(w,p)+'m / 60m · '+awardText(p);
  if(valid(a,t))return 'Tap Bounce!';
  if(t>a.close)return 'Missed · Watch for gold';
  if(p&&t-p.earlyAt<300)return 'Early · Try again on gold!';
  return p?p.height+'m / 60m · Tap on gold!':'Tap when the rings turn gold!'
 }
 function fruitBanner(w,i=-1){
  const a=w.play,p=w.b[i];
  if(!a.active)return 'Finish!';
  if(p?.finishMs!=null)return 'Finished · '+fruitResult(p.score);
  if(p&&launched(w,p))return meters(w,p)>=goal?'60m · Finish!':awardText(p);
  if(valid(a,ms(clock(w))))return 'BOUNCE!';
  if(a.first!=null)return 'Last jumps!';
  return 'First to 60m · Tap on gold!'
 }
 function fruitLabel(w,i){
  const a=w.play,p=w.b[i];
  if(p?.finishMs!=null)return ['Finished'];
  if(!a.active)return ['Finish'];
  if(p&&launched(w,p))return [p.amount===5?'Perfect!':'+3m'];
  const t=ms(clock(w));
  if(valid(a,t))return ['Bounce!'];
  if(t>a.close)return ['Next gold'];
  return [t-p?.earlyAt<300?'On gold':'Wait for gold']
 }
 function platform(w,p){
  const f=unit(ageOf(w,p)/.32),from=launched(w,p)?p.height:p.from;
  const h=from+(meters(w,p)-from)*(1-(1-f)**3);
  return -2.06+3.88*h/goal
 }
 function jump(w,p){
  // The rocket only jumps when its owner presses. Keep even a perfect
  // bounce below the HUD when the 60m flag is already within reach.
  const f=unit(ageOf(w,p)/.52);
  if(f===0||f===1)return 0;
  const room=max(.28,3.52-2.1*size(w.b.length)-platform(w,p));
  return 4*f*(1-f)*min(room,gainOf(w,p)===5?1.19:.79)
 }
 function scenePose(w,p,i){
  const n=w.b.length;
  return {x:lane(n,i),y:platform(w,p)+jump(w,p),z:.04,scale:size(n),grouped:true}
 }

 // Painted hill silhouettes, puffy clouds, checker ribbon and rockets.
 // World geometry is reused for the low-power canvas and instanced meshes.
 function skyline(w,me,rect,oval,spark){
  const t=clock(w),a=w.play,n=w.b.length,hit=valid(a,ms(t)),quiet=still();
  // The orchard extends all the way to the edges behind the race.
  for(let i=0;i<8;i++){
   const x=(i%4-1.5)*3.15+(i<4?-.71:.81),y=i<4?-1.4:.61;
   const u=quiet?0:.24*sin(.75*t+i);
   for(let j=-1;j<=1;j++)oval(0xcaf7ff,x+j*.37+u,y+(j?.0:.085),-2,.42,j?.12:.23,.18)
  }
  for(let j=0;j<10;j++){
   const x=(j-4.5)*1.13,y=-3.14,z=-1.72+.18*(j%3),r=.84+rand(14+j)*.66;
   oval(j%2?0x46bd88:0x20a57b,x,y,z,.98,r,.22);
   oval(j%2?0x91e159:0x54cf6f,x+.08,y-.44,z+.46,.79,r,.14);
   for(const sign of [-1,1])oval(cream,x+.3*sign,y+.74*r,z+.69,.076,.074,.083)
  }
  for(const sign of [-1,1]){
   const x=sign*4.93;
   rect(night,x,-.16,-.34,.09,5.35,.08);
   for(let j=0;j<=12;j++)rect(j%3?cream:gold,x-sign*.063,-2.06+3.88*j/12,-.26,j%3?.18:.29,.043,.064);
   oval(gold,x,2.53,-.41,.158,.158,.158);
   rect(coral,x-sign*.20,2.33,-.48,.39,.26,.057)
  }
  for(let j=0;j<33;j++)for(let k=0;k<2;k++)rect((j+k)%2?night:cream,(j-16)*.3,1.82+.134*k,-.85,.302,.135,.055);
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const x=lane(n,i),y=platform(w,p),r=min(.736,gapX(n)*.447),age=ageOf(w,p);
   const armed=launched(w,p);
   const burst=age>=0&&age<.58,lit=hit&&!p.finishMs&&!armed;
   const color=fruit[i%4];
   // The rockets leave pale trails below the rising fruit baskets.
   rect(0x348ac2,x,-2.07+(y+2.06)*.5,-.88,.075,2.07+y,.08);
   const fire=burst&&!quiet?sin(PI*age/.58):0;
   if(fire>0)for(let j=0;j<5;j++){
    const dx=(j-2)*r*.26;
    spark(j%2?coral:gold,x+dx,y-.49-.31*fire,.1,.103,.55*fire*(1-.125*abs(j-2)),.11)
   }
   if(burst&&!quiet)for(let j=0;j<9;j++){
    const h=age/.58;
    spark(j%2?cream:gold,x+r*(1+h)*sin(j*4),y-.28+1.14*h*cos(j*4),.28,.08*(1-h),.13*(1-h),.075)
   }
   for(const sign of [-1,1]){
    oval(0x05755d,x+sign*.67*r,y-.285,.02,.32*r,.139,.16);
    oval(0x95ec54,x+sign*.69*r,y-.209,.055,.31*r,.080,.17);
    oval(color,x+sign*.25*r,y-.201,.032,.54*r,.208,.358);
    oval(cream,x+sign*.45*r,y-.165,.33,.078*r,.054,.059)
   }
   oval(night,x,y-.056,.065,r,.111,.31);
   oval(armed?p.amount?mint:coral:lit?gold:i===me?mint:cream,x,y-.036,.057,r*.97,.086,.33);
   // Keep the pad green until the score is committed.
   if(armed&&p.amount){
    const perfect=p.amount===5;
    for(const sign of [-1,1])spark(perfect?gold:mint,x+sign*.77*r,y+.22,.19,.11,.17,.14)
   }
   if(lit){
    for(const sign of [-1,1])spark(gold,x+sign*r*.87,y+.155,.11,.092,.16,.097)
   }
   if(p.finishMs!=null){
    const age=t-p.finishMs/1000;
    for(let j=0;j<14;j++){
     const d=quiet?.4:((age+j*.254)%1);
     spark(j%2?gold:cream,x+r*(1+d)*sin(j*4),y+.51+1.04*d*cos(j*4),.15,.079,.109,.082)
    }
   }
  }
 }
 function orchardArt(root,{T,mat}){
  const node=new T.Object3D(),color=new T.Color(),meshes=[];
  function batch(geometry,cap,flat){
   const m=new T.InstancedMesh(geometry,mat(0xffffff,flat?-1:1),cap);
   m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(m);meshes.push(m);
   return (c,x,y,z,b,h,d)=>{
    if(m.count>=cap||min(b,h,d)<=0)return;
    node.position.set(x,y,z);node.scale.set(b,h,d);node.updateMatrix();
    m.setMatrixAt(m.count,node.matrix);m.setColorAt(m.count++,color.setHex(c))
   }
  }
  const rect=batch(new T.BoxGeometry(),135,true),oval=batch(new T.SphereGeometry(1,12,8),205,false);
  const spark=batch(new T.OctahedronGeometry(1),410,true);
  return (w,t,me)=>{
   for(const m of meshes)m.count=0;
   skyline(w,me,rect,oval,spark);
   for(const m of meshes){
    m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 function orchardFlat(c,w,project,me){
  c.save();
  const draw=(oval,diamond=false)=>(color,x,y,z,b,h)=>{
   const [X,Y,u]=project(x,z,y);
   c.fillStyle=css(color);
   if(diamond){
    c.beginPath();c.moveTo(X-u*b,Y);c.lineTo(X,Y-u*h);c.lineTo(X+u*b,Y);c.lineTo(X,Y+u*h);c.fill()
   }else if(oval){c.beginPath();c.ellipse(X,Y,u*b,u*h,0,0,TAU);c.fill()}
   else c.fillRect(X-u*b*.5,Y-u*h*.5,u*b,u*h+1)
  };
  skyline(w,me,draw(false),draw(true),draw(false,true));c.restore()
 }
 // A contracting outline gives spectators the same countdown as the
 // controller. Gold always means one tap is available. The two outlines
 // meet for the precise interval that awards the extra two metres.
 function springRings(c,x,y,r,a,t,quiet){
  const goldNow=valid(a,t),perfect=goldNow&&bullseye(a,t);
  const ring=(radius,w,ink)=>{
   c.beginPath();c.ellipse(x,y,radius,radius*.28,0,0,TAU);
   c.lineWidth=w+max(1,w*.55);c.strokeStyle=css(night);c.stroke();
   c.lineWidth=w;c.strokeStyle=css(ink);c.stroke()
  };
  const stroke=clamp(r*.085,1.5,5);
  ring(r*.64,perfect?stroke*1.9:stroke,goldNow?gold:cream);
  if(perfect||t>a.close)return;
  const fraction=quiet?1:unit((abs(a.beat-t)-120)/650);
  ring(r*(.64+.51*fraction),stroke,goldNow?gold:0x37e9ff)
 }
 function orchardHud(w,me,{ctx:c,project}){
  c.save();c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
  const n=w.b.length,a=w.play,t=ms(clock(w)),quiet=still();
  const width=c.canvas?.width||Infinity;
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const at=lane(n,i),base=platform(w,p);
   const [x,y,u]=project(at,.22,base-.48);
   if(x<0||x>width)continue;
   const self=i===me,shared=me<0;
   if((self||shared)&&a.active&&p.finishMs==null&&!launched(w,p)){
    const [rx,ry]=project(at,.10,base-.035);
    springRings(c,rx,ry,u*min(.77,gapX(n)*.423),a,t,quiet)
   }
   const font=clamp(u*min(.288,.32*gapX(n)),9,23);
   c.font='900 '+font+'px system-ui';c.lineWidth=max(2.65,font*.25);
   const age=ageOf(w,p),bloom=age>=0&&age<.62;
   c.strokeStyle=css(night);c.fillStyle=css(self?mint:bloom?gold:cream);
   const name=self?'YOU':!shared&&n>7?'':'P'+(i+1);
   const tag=name+(n<=5?' '+meters(w,p)+'m':'');
   if(self||x>font*1.6&&x<width-font*1.6){c.strokeText(tag,x,y);c.fillText(tag,x,y)}
   if((self||shared)&&bloom&&gainOf(w,p)>0){
    const label='+'+gainOf(w,p)+'m',Y=y+1.05*font;
    c.fillStyle=css(gainOf(w,p)===5?gold:mint);
    c.strokeText(label,x,Y);c.fillText(label,x,Y)
   }
  }
  for(const sign of [-1,1]){
   const [x,y,u]=project(4.93*sign,0,2.81);
   const size=clamp(.304*u,10,25);
   if(x<0||x>width)continue;
   const px=clamp(x,size*1.3,width-size*1.3);
   c.font='1000 '+size+'px system-ui';
   c.strokeStyle=css(night);c.lineWidth=max(3,.07*u);c.fillStyle=css(cream);
   c.strokeText('60m',px,y);c.fillText('60m',px,y)
  }
  c.restore()
 }
 function orchardPose(w,p,i,avatar,m,reduced){
  if(reduced)return;
  const t=clock(w),age=ageOf(w,p),lift=unit(age/.52);
  const air=jump(w,p),spring=sin(PI*lift);
  if(gainOf(w,p)===5&&age<.52)avatar.rotation.y+=TAU*lift;
  avatar.rotation.z+=.11*air*sin(i*3+t*5);
  const squash=.19*sin(PI*unit((age-.43)/.18));
  avatar.scale.y*=1-squash+spring*.15;
  avatar.scale.x*=1+squash*.41;
  m.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*(.83*air+spring))
 }
 // Keep storm shadows and their exact safe edges on one surface. Clipping
 // to the board avoids dark triangles or invisible safe corners.
 function fronts(w,t,draw){
  const a=w.play,side=a.axis==='x',edge=side?5:3.81;
  const center=gap(a,t);
  for(const sign of [-1,1]){
   const line=center+sign*a.radius,mid=(line+sign*edge)*.5,size=edge-sign*line;
   if(side)draw(mid,0,size,7.62,line,sign,side);
   else draw(0,mid,10,size,line,sign,side)
  }
 }
 // The storm uses four instanced draws for every moving solid, whether
 // there are two pilots or twelve. Decorations stay below the play surface.
 function art(root,A,g){
  const {T,group,box,oval,cyl,mesh,batchParts,mat}=A;
  const reduced=still(),coast=group(root);
  // A bank of clouds replaces a hard rectangular edge. Layer distant
  // vapor below the flying surface and put beacons at the four corners.
  box(coast,0x29c7ff,0,-.076,0,10,.148,7.62);
  for(let k=0;k<76;k++){
   const side=k%2?1:-1,row=k<44;
   const x=row?(k%44/43-.5)*10:5*side,z=row?3.91*side:(k%32/31-.5)*7.86;
   const r=.38+rand(314+k)*.26;
   oval(coast,k%3?0xa4d4ff:0x79b7f7,x,-.36,z,r,r*.82,r);
   oval(coast,cream,x,-.15,z,.67*r,.54*r,.67*r);
   if(row)oval(coast,0x73b8f7,x*1.34,-1.37,z*1.29,r*1.61,r,r*1.91)
  }
  for(const i of [-1,1])for(const j of [-1,1]){
   const x=i*4.99,z=j*3.85;
   mesh(coast,cyl,night,x,.13,z,.143,.31,.143);
   mesh(coast,cyl,gold,x,.32,z,.158,.078,.158);
   oval(coast,coral,x,.45,z,.14,.14,.14);
   oval(coast,cream,x-.052,.514,z+.072,.048)
  }
  {
   for(let k=0;k<34;k++){
    const x=9.25*(rand(272*k)-.5),z=7.07*(rand(555*k)-.5);
    oval(coast,0x77dcff,x,.009,z,.42,.018,.105);
    oval(coast,0x77dcff,x-.19,.009,z-.09,.17,.019,.124)
   }
  }
  batchParts(coast);
  const batches=[],node=new T.Object3D(),color=new T.Color();
  function layer(geo,cap,name,flat=false){
   const m=new T.InstancedMesh(geo,mat(0xffffff,flat?-1:1),cap);
   m.name='sky'+g+'.'+name;m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);batches.push(m);root.add(m);
   return (c,x,y,z,dx,dy=dx,dz=dx,yaw=0,roll=0)=>{
    if(m.count>=cap||min(dx,dy,dz)<.0001)return;
    node.position.set(x,y,z);node.scale.set(dx,dy,dz);node.rotation.set(0,yaw,roll);
    node.updateMatrix();m.setMatrixAt(m.count,node.matrix);m.setColorAt(m.count++,color.setHex(c))
   }
  }
  const slab=layer(new T.BoxGeometry(),150,'signals',true);
  const ball=layer(new T.SphereGeometry(1,12,8),195,'pilots');
  const ring=layer(new T.TorusGeometry(1,.076,5,24).rotateX(-PI/2),99,'rings',true);
  const spark=layer(new T.OctahedronGeometry(1),192,'stars',true);
  const cues=F.stageCues(root,A,g,200);
  function clouds(w,t){
   const a=w.play,warning=a.end-t<.62;
   const xAxis=a.axis==='x',line=gap(a,t);
   for(let i=-7;i<=7;i++){
    const v=i*(xAxis?.49:.65);
    slab(cream,xAxis?line:v,.066,xAxis?v:line,xAxis?.04:.28,.024,xAxis?.24:.04)
   }
   fronts(w,t,(x,z,b,d,line,sign,across)=>{
    const flash=a.result&&t-a.end<.21&&!reduced;
    const accent=flash?cream:warning?coral:0xcb8aff;
    slab(flash?0x9f55cd:warning?0x51318c:0x3b397c,x,.046,z,b,.03,d);
    const rim=line-sign*fringe*.5;
    slab(mint,across?rim:0,.048,across?0:rim,across?fringe:10,.033,across?7.6:fringe);
    slab(accent,across?line:0,.085,across?0:line,across?.068:10,.037,across?7.6:.068);
    const n=across?8:10;
    for(let k=0;k<n;k++){
     const m=k-(n-1)*.5,drift=sign*(.24+.22*(reduced?0:sin(t*5)));
     const X=across?line+drift:m,Z=across?m:line+drift;
     for(const j of [-1,1]){
      const yaw=(across?0:PI/2)+sign*j*(across?-.61:.61);
      slab(warning?gold:cream,X+(across?0:j*.078),.097,Z+(across?j*.078:0),.214,.036,.061,yaw)
     }
    }
    // Storm eyes glare across the bright lane. The forks light once at
    // impact. These low clouds never cross the actual collision line.
    const cover=across?b:d;
    if(cover<.72)return;
    for(let k=-1;k<=1;k++){
     const X=across?x:k*3.26,Z=across?k*2.26:z;
     const r=min(.65,cover*.38),blink=warning?coral:gold;
     for(let j=-1;j<=1;j++)ball(0x7162a4,X+j*.54*r,.146,Z,.55*r,r*(j?.18:.30),.49*r);
     for(const j of [-1,1])ball(blink,X+j*.24*r,.156+r*.31,Z+.14*r,.089*r,.037,.18*r);
     if(a.result&&t-a.end<.49){
      for(let j=0;j<4;j++)slab(j%2?cream:gold,X,.257+j*.29,Z,.09,.419,.12,0,j%2?.66:-.66)
     }
    }
   })
  }
  return w=>{
   const t=clock(w);
   for(const b of batches)b.count=0;
   cues.begin();
   clouds(w,t);
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const {x,z}=p,h=flying(w,p);
    cues.shadow(x,.12,z,.44,.33);
    if(h>.02){
     // A curved white glider with two bright tips, banking into turns.
     const tilt=reduced?0:clamp(-p.vx*.029,-.28,.28);
     ball(0x1462a9,x,h-.068,z,.56,.104,.36,0,tilt);
     ball(cream,x,h-.021,z,.57,.090,.36,0,tilt);
     for(const sign of [-1,1]){
      ball(gold,x+sign*.50,h+sign*tilt*.49,z,.127,.10,.19);
      for(let k=1;k<4;k++)cues.bead(cream,x+sign*.32-p.vx*.041*k,h-.061,z-p.vz*.041*k,.058/k)
     }
    }
    if(p.singed){
     const u=unit((t-w.play.end)/.60);
     if(u<.46){
      for(let j=0;j<5;j++)slab(j%2?cream:gold,x+(j%2?.10:-.1),.29+j*.29,z,.127,.447,.12,0,j%2?.63:-.63)
     }
     ring(gold,x,.14,z,.21+u,.21+u,.21+u)
    }
    const age=t-p.pulse;
    if(age>=0&&age<.45){
     const v=unit(age/.45),r=p.power*(reduced?.8:1-(1-v)**3);
     ring(mint,p.originX,.201,p.originZ,r,.89,r);
     if(!reduced)for(let k=0;k<10;k++){
      const a=TAU*k/10+v*.25;
      spark(k%2?mint:cream,p.originX+r*cos(a),.42+v*(.29+.11*(k%3)),p.originZ+r*sin(a),.085*(1-v),.151*(1-v),.085*(1-v))
     }
    }
    if(reduced)continue;
    const age2=w.play.result&&p.singed?t-w.play.end:1;
    if(age2>=0&&age2<.63){
     const f=unit(age2/.63);
     for(let j=0;j<8;j++){
      const a=TAU*j/8+.21*i,r=.79*f;
      spark(j%2?cream:gold,x+r*cos(a),.19+4*f*(1-f)*(.85+.13*(j%3)),z+r*sin(a),.10*(1-f),.18*(1-f),.10*(1-f))
     }
    }
   }
   cues.finish();
   for(const b of batches){
    b.visible=b.count>0;b.instanceMatrix.needsUpdate=true;
    if(b.instanceColor)b.instanceColor.needsUpdate=true
   }
  }
 }
 // Canvas fallback uses the same playfield, clock and recovery times.
 function flat(c,w,project){
  const [x,y,u]=project(0,0),sy=project(0,1)[1]-y,t=clock(w);

  c.save();c.translate(x,y);c.scale(u,sy);
  const dot=(color,x,z,r,d=r)=>{
   c.beginPath();c.ellipse(x,z,r,d,0,0,TAU);c.fillStyle=css(color);c.fill()
  };
  const rect=(color,x,z,b,d)=>{c.fillStyle=css(color);c.fillRect(x-b/2,z-d/2,b,d)};
  rect(night,0,.05,10.38,8.02);rect(cream,0,0,10.26,7.87);
  rect(0x28bcf3,0,0,10,7.62);
  for(let j=0;j<38;j++)for(const d of [-1,1]){
   const x=j<22?(j/21-.5)*10:d*5,z=j<22?d*3.89:((j-22)/15-.5)*7.76;
   dot(0xa4d4ff,x,z,.34);dot(cream,x,z-.073,.23)
  }
  const xAxis=w.play.axis==='x',line=gap(w.play,t);
  for(let i=-7;i<=7;i++){
   const v=i*(xAxis?.49:.65);
   rect(cream,xAxis?line:v,xAxis?v:line,xAxis?.04:.28,xAxis?.24:.04)
  }
  fronts(w,t,(x,z,b,d,line,sign,across)=>{
   rect(w.play.result?0x9437cd:0x393a81,x,z,b,d);
   const rim=line-sign*fringe*.5;
   rect(mint,across?rim:0,across?0:rim,across?fringe:10,across?7.6:fringe);
   rect(w.play.end-t<=.62?coral:mint,across?line:0,across?0:line,across?.068:10,across?7.6:.068);
   for(let j=-1;j<=1;j++){
    const X=across?x:j*3,Z=across?j*2:z;
    const r=min(.5,b*.31,d*.31);
    for(let i=-1;i<=1;i++)dot(0x7861a4,X+i*.55*r,Z,r*.64,r*(i?.53:.79));
    for(const sign of [-1,1])dot(gold,X+sign*r*.28,Z,.094*r,r*.24)
   }
  });
  for(const p of w.b)if(!p.left){
   dot(0x144374,p.x,p.z,.42,.22);
   if(!p.singed)dot(cream,p.x,p.z-.13,.57,.18);
   else{
    c.strokeStyle=css(gold);c.lineWidth=.125;c.beginPath();
    for(let j=0;j<5;j++)c.lineTo(p.x+(j%2?.17:-.17),p.z-j*.32);
    c.stroke()
   }
   if(t>=p.pulse&&t-p.pulse<.4){
    c.strokeStyle=css(mint);c.lineWidth=.075;c.beginPath();
    c.arc(p.originX,p.originZ,p.power*(still()?.8:unit((t-p.pulse)/.4)),0,TAU);c.stroke()
   }
  }
  c.restore()
 }
 function hud(w,i,{ctx:c,project}){
  const t=clock(w),a=w.play;
  c.save();c.lineJoin='round';c.lineCap='round';
  for(const [j,p] of w.b.entries()){
   if(p.left||i>=0&&i!==j)continue;
   const [x,y,u]=project(p.x,p.z,.1);
   {
    if(a.result||!p.started)continue;
    const danger=abs(p[a.axis]-gap(a,t))>a.radius;
    if(!danger&&i<0)continue;
    const r=.48*u;
    c.beginPath();c.ellipse(x,y,r,r*.7,0,0,TAU);
    c.strokeStyle=css(night);c.lineWidth=max(4,u*.094);c.stroke();
    c.strokeStyle=css(danger?coral:mint);c.lineWidth=max(2,u*.056);c.stroke();
    if(danger){
     const sign=p[a.axis]>gap(a,t)?-1:1,across=a.axis==='x';
     c.save();c.translate(x,y);c.rotate(across?sign<0?PI:0:sign*PI/2);
     c.beginPath();c.moveTo(.41*u,-.14*u);c.lineTo(.59*u,0);c.lineTo(.41*u,.14*u);
     c.strokeStyle=css(night);c.lineWidth=max(5,u*.139);c.stroke();
     c.strokeStyle=css(gold);c.lineWidth=max(2,u*.084);c.stroke();c.restore()
    }
   }
  }
  c.restore()
 }
 function pose(w,p,i,avatar,m,reduced){
  if(reduced)return;
  const t=clock(w),u=unit((t-w.play.end)/.6);
  if(p.singed){
   avatar.rotation.z+=TAU*u;
   avatar.scale.multiplyScalar(1-.57*sin(PI*u))
  }else{
   avatar.rotation.z+=clamp(-p.vx*.045,-.31,.31);
   avatar.rotation.x+=clamp(-p.vz*.031,-.21,.21)
  }
  const spread=.9+.38*sin(PI*unit((t-p.pulse)/.45));
  m.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*spread)
 }
 F.add(52,{
  title:'Cloudburst',kind:'solo',seconds:34,action:'Gust',stick:true,
  short:'Fly in the blue gap. Gust rivals into the storm before lightning strikes!',
  lesson:()=>({goal:'Dodge ten lightning strikes!',
   how:'Steer between the purple shadows. Tap Gust to blow nearby rivals away.',
   points:'Survive for +1 or +2 alone. Closest to the center line on average wins ties.'}),
  init(w,s){pilots(w,s);w.play.round=0;roll(w)},
  result:cloudResult,live:n=>String(Math.floor(n)),speed:(w,p)=>p.boost?9.6:5.3,before:forecast,skill:gust,step:thunder,bot:pilot,hint:cloudHint,banner:cloudBanner,
  ready:(w,p)=>!w.play.result&&!p.wait&&!(p.shoveUntil>w.t),
  inRange:(w,i)=>!!w.b[i]&&!w.play.result&&close(w,w.b[i]),
  height:flying,pose,hud,art:(root,A)=>art(root,A,52),fallback:flat
 });
 F.add(53,{
  title:'Rocket Orchard',kind:'solo',seconds:garden,action:'Bounce',controls:['Bounce'],labels:fruitLabel,
  short:'Bounce on gold to race your fruit rocket to 60m!',
  lesson:()=>({goal:'First to 60m wins!',
   how:'Tap Bounce once when it turns gold. Match the rings for a perfect jump!',
   points:'Gold gives 3m. Perfect gives 5m. Highest at the bell wins. Timing breaks ties.'}),
  init:plant,speed:()=>0,result:fruitResult,live:fruitResult,
  // Show the height of a jump as it begins. Official scores are still
  // settled together, with the same finish clock for everyone.
  displayPoints:w=>w.b.map(p=>!p.left&&launched(w,p)?meters(w,p):p.score),
  skill:bounce,timing,step:orchard,bot:picker,hint:fruitHint,banner:fruitBanner,
  // A second tap can arrive ahead of the first. Honor the first legal
  // press on the shared clock, even if the second would score higher.
  tapReplay:{
   active:(w,p)=>w.play.active&&p.finishMs==null,
   fields:['pressTurn','launchMs','amount','earlyAt','samples','precision']
  },
  ready:(w,p)=>w.play.active&&p.finishMs==null&&p.pressTurn!==w.play.turn,
  inRange:(w,i)=>!!w.b[i]&&valid(w.play,ms(clock(w))),
  scenePose,pose:orchardPose,hud:orchardHud,art:orchardArt,fallback:orchardFlat
 });
})();
