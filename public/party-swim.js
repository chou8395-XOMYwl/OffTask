// Splash Dash. Race in integer centimetres on the shared clock. The last
// pull across a wall always lands on it, leaving a clear turn opportunity.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp}=F;
 const {abs,cos,sin,PI,min,max,round,floor}=Math,unit=x=>clamp(x,0,1);
 const length=2500,finish=4*length,seconds=34,limit=seconds*1000;
 const beat=340,lead=95,hold=800,bump=530;
 const edge=2.91,spacing=n=>min(2.08,9.50/n);
 const ms=w=>w.at-w.born,clock=w=>round(1000*(w.visualT??w.t));
 const leg=d=>min(3,floor(d/length));
 const wall=d=>(leg(d)%2?1:-1)*edge;
 const location=d=>wall(d)*(2*(d/length-leg(d))-1);
 const result=n=>n>=finish?((limit-10*(n-finish))/1000).toFixed(2)+'s':(n/100)+'m';
 const ready=(w,p)=>p.finishMs==null&&!w.play.finished;
 // Old rooms stored this time under the name of the plaza portal pose.
 const lastStroke=p=>p.strokeAt??(typeof p.pull==='number'?p.pull:-1);
 function init(w){
  const n=w.b.length;
  w.b.forEach((p,i)=>Object.assign(p,{
   x:(i-(n-1)/2)*spacing(n),z:edge,dx:0,dz:1,giant:n>9?.82:n>6?.9:1,
   strokeAt:-1,pressed:-1,hand:0,wallAt:-1,dive:-1,release:-1,glide:0,cm:0,
   splash:-1000,kick:-1000,flail:-1000,fast:0,rhythm:0,savedAt:-1000
  }))
 }
 const canDive=(w,i,now)=>w.b[i]?.dive<0&&w.b[i].cm<=125&&now-w.born<=1150;
 const diving=(p,t)=>p.dive>=0&&p.release<0&&t-p.dive<1000;
 // Releasing at the lift cue and holding longer earn the same dive.
 // A new stroke also surfaces the swimmer if a pointer-up gets lost.
 function glide(p,t){
  if(p.dive<0||p.release>=0)return;
  const bonus=round(1000*unit((t-p.dive)/hold));
  p.cm+=bonus-p.glide;p.glide=bonus;p.score=p.cm
 }
 function stroke(w,p,at,hand){
  const last=lastStroke(p),gap=last<0?1000:at-last;
  if(p.pressed>=0&&at-p.pressed<42)return;
  p.pressed=at;
  const turn=p.wallAt>=0,age=at-p.wallAt;
  if(!turn&&p.hand===hand){
   p.flail=at;p.rhythm=0;
   F.say(w,p,'Switch!',.32);
   return
  }
  // At 150 ms a beginner still covers about 5 m/s. Following the
  // beat gives the long strokes and gold kicks needed to win a race.
  // Only accepted strokes change the cadence. Correcting a mistaken
  // double tap must not incur a second penalty.
  const push=turn&&age>=200&&age<=650;
  const pace=.5+.097*unit((gap-180)/(beat-180));
  // Four clean pulls earn one protected stroke. A slightly late
  // pull may use the stored glide, but it can never beat the ideal
  // distance per second. A flail, turn or long pause breaks the chain.
  const chain=p.rhythm||0;
  const rescue=!turn&&chain===4&&gap>470&&gap<=650;
  p.rhythm=!turn&&gap>=beat&&gap<=470?min(4,chain+1):0;
  if(rescue){p.savedAt=at;F.say(w,p,'Glide save!',.44)}
  const power=gap<beat?round(pace*gap):
   gap<=470||rescue?203:max(125,203-round((gap-470)*.31));
  const target=(leg(p.cm)+1)*length;
  p.cm=min(target,p.cm+(push?bump:power));
  p.strokeAt=p.splash=at;p.hand=hand;p.wallAt=-1;p.flail=-1000;
  p.fast=!push&&gap<240?min((p.fast||0)+1,2):0;
  if(push){p.kick=at;F.say(w,p,'Boost!',.42)}
  if(p.cm===finish){
   p.finishMs=at;
   p.score=finish+round((limit-at)/10);
   F.say(w,p,result(p.score),1.4)
  }else{
   if(p.cm===target){p.wallAt=at;F.say(w,p,'Turn!',.53)}
   p.score=p.cm
  }
 }
 // Recover only a swimmer's stroke state, including the turn and dive
 // transitions. Keep position smoothing independent of packet delivery.
 const tapReplay={
  active:(w,p)=>!w.play.finished&&(p.finishMs==null||ms(w)-p.finishMs<=250),
  fields:['strokeAt','pressed','hand','wallAt','dive','release','glide','cm','score',
   'splash','kick','flail','fast','rhythm','savedAt','finishMs','flash','flashUntil','tag'],
  after(w,p){
   glide(p,ms(w));
   // An overtaken stroke may change which stroke crossed the line.
   // Never leave an old winner's countdown on a corrected swim.
   const a=w.play;
   if(a.first!=null&&!w.b.some(q=>!q.left&&q.finishMs===a.first)){
    delete a.first;delete a.extra;delete a.close
   }
  }
 };
 function skill(w,p,i,pressed=ms(w)){
  const at=round(pressed);
  p.wait=0;p.dx=0;p.dz=1;
  if(!ready(w,p)||!Number.isFinite(at)||at<0||at>limit||at<p.pressed)return;
  if(p.mz===-1&&p.mx===0){
   if(canDive(w,i,w.born+at)){
    p.dive=at;p.splash=at;p.hand=0;p.pressed=-1;
    // Simultaneous and staggered touches get the same launch.
    p.score=p.cm=125;p.strokeAt=-1;p.fast=0;p.rhythm=0;p.savedAt=-1000;
    F.say(w,p,'Dive!',.52)
   }
   return
  }
  if(p.mz!==0||![0,1,-1].includes(p.mx))return;
  if(p.dive>=0&&p.release<0){
   if(at<p.dive)return;
   // Settle at the actual release timestamp even when a packet trails a tick.
   glide(p,at);p.release=at
  }
  if(p.mx)stroke(w,p,at,p.mx)
 }
 function step(w){
  const a=w.play,t=ms(w);
  if(a.finished)return;
  let first=Infinity,waiting=false;
  for(const p of w.b){
   if(p.left)continue;
   if(p.finishMs!=null)first=min(first,p.finishMs);
   else{
    if(p.started)waiting=true;
    glide(p,t)
   }
   // Animate the actual stroke distance over the next few ticks.
   // Don't extrapolate speed at rest or at the turn.
   const dz=location(p.cm)-p.z;
   const surge=t-p.kick<340?.35:diving(p,t)?.27:.20;
   p.z+=clamp(dz,-surge,surge);p.dx=0;p.dz=1;
   if(abs(dz)<.001)p.z=location(p.cm)
  }
  if(first!==Infinity){
   // Announce a single, predictable cutoff as soon as the winner
   // touches. Active swimmers on length four get two more seconds.
   if(a.first==null)a.extra=w.b.some(p=>!p.left&&p.finishMs==null&&
    p.cm>=3*length&&t-lastStroke(p)<1200)?2000:0;
   a.first=first;
   a.close=min(a.close??limit,first+6000+(a.extra||0),waiting?limit:t+900);
   if(t>=a.close)a.finished=true
  }
 }
 function bot(w,p,i){
  if(!ready(w,p))return;
  const t=ms(w),key=w.seed+i*911,style=i%3;
  const jitter=x=>F.rand(key+x*17);
  if(p.dive<0&&t<500&&jitter(10)>.35)return [0,-1,true];
  if(p.dive>=0&&p.release<0&&t-p.dive>=850)return [0,0,true];
  const delay=style===0?355:style===1?426:490;
  if(p.pressed>=0?t-p.pressed<delay+jitter(p.pressed)*97:t<245+jitter(2)*190)return;
  const hand=p.hand||1;
  return [jitter(p.cm)<.045&&t-lastStroke(p)<700?hand:-hand,0,true]
 }
 // TV, phone and Remote cues use the same clock. A short lead makes
 // the next side visible before the ideal stroke rather than after it.
 function rhythm(w,i){
  const t=clock(w),p=w.b[i];
  if(!p||p.finishMs!=null)return {phase:'done',side:0,level:1,ready:false};
  if(diving(p,t)){
   const level=unit((t-p.dive)/hold);
   return {phase:level===1?'lift':'hold',side:0,level,ready:level===1}
  }
  if(t<=1150&&p.dive<0&&!p.cm)return {phase:'dive',side:0,level:1,ready:true};
  if(p.wallAt>=0){
   const age=t-p.wallAt;
   return {phase:age<200?'wall':age<=650?'kick':'turn',side:0,
    level:age<200?unit(age/200):age<=650?unit((650-age)/450):1,ready:age>=200}
  }
  if(!p.hand)return {phase:'start',side:0,level:1,ready:true};
  const age=t-lastStroke(p);
  return {phase:'stroke',side:-p.hand,level:unit(age/beat),ready:age>=beat-lead}
 }
 function hint(w,i){
  const t=clock(w),p=w.b[i];
  if(!p)return w.play.first!=null?'Race to the wall!':'Match the L and R lights · Kick on gold!';
  const {phase,ready}=rhythm(w,i);
  if(p.finishMs!=null)return 'Finished in '+result(p.score)+'!';
  if(phase==='hold')return 'Hold both to glide!';
  if(phase==='lift')return 'Lift both thumbs!';
  if(phase==='dive')return 'Hold both thumbs to dive!';
  if(phase==='wall')return 'Wall! Get ready!';
  if(phase==='kick')return 'Kick off! Tap either side!';
  if(phase==='turn')return 'Tap either side to turn!';
  const next=p.hand>0?'left':'right';
  if(t-p.flail<380)return 'Switch to '+next+'!';
  if(p.fast>=2&&!ready)return 'Ease up · Follow the lights!';
  if(!p.hand)return 'Tap left, right, left, right!';
  if(t-p.savedAt<360)return 'Glide save! Next · '+next;
  if(p.rhythm===4&&!near(p))return 'Glide ready · Tap '+next+'!';
  if(near(p)&&leg(p.cm)<3)return 'Tap '+next+' · Wall ahead!';
  return 'Length '+(leg(p.cm)+1)+'/4 · '+(!ready?'Next up · '+next:'Tap '+next+'!')
 }
 function labels(w,i){
  const {phase,side,ready}=rhythm(w,i);
  if(phase==='done')return ['🏁','🏁'];
  if(phase==='dive')return ['Hold L','Hold R'];
  if(phase==='hold')return ['Hold','Hold'];
  if(phase==='lift')return ['Lift!','Lift!'];
  if(phase==='kick')return ['Kick!','Kick!'];
  if(phase==='turn')return ['Turn','Turn'];
  if(phase==='wall')return ['Wait','Wait'];
  if(!side||!ready)return ['Left','Right'];
  return side<0?['Left!','Right']:['Left','Right!']
 }
 function banner(w){
  const t=clock(w);
  if(w.play.first!=null){
   const time=result(finish+round((limit-w.play.first)/10));
   return (w.play.extra?'Final stretch · ':'First · ')+time+' · '+max(0,Math.ceil((w.play.close-t)/1000))+'s left'
  }
  if(t<850)return '100 m · Hold both to dive!';
  if(t<2300)return 'Lift on cue · Tap L then R!';
  let lead=0;
  for(const p of w.b)if(!p.left)lead=max(lead,p.cm);
  if(lead<2100&&t<5200)return 'Alternate hands · Follow your lights!';
  if(lead>=2100&&lead<3200)return 'Gold wall · Tap either to kick!';
  return 'Leader · '+(lead>=7500?'Final length!':'Length '+(leg(lead)+1)+' of 4')
 }
 F.add(48,{
  title:'Splash Dash',kind:'solo',action:'Swim',controls:['Left','Right'],both:true,seconds,
  short:'Swim four lengths. Match the L and R lights and kick off on gold!',
  lesson:()=>({goal:'Win the 100 m pool race!',
   how:'Hold both to dive. Lift on cue, then tap left and right as your lane lights up.',
   points:'Four on-beat pulls protect one late stroke. Tap either side on gold for a turbo turn. First to finish wins!'}),
  // A narrow leaderboard shows completed metres. The lane, player
  // card and podium retain exact distances, and ties use centimetres.
  live:n=>n>=finish?result(n):floor(n/100)+'m',
  init,step,bot,speed:()=>0,ready,skill,tapReplay,hint,canDive,rhythm,labels,banner,result,pose,art,hud,fallback
 });
 // The mascot's face stays above water through the alternating backstroke.
 // Reset every changed joint on entry. The same rig plays the next game.
 function pose(w,p,i,avatar,m,still){
  const t=clock(w),last=lastStroke(p),age=t-last,coasting=diving(p,t),stumble=t-p.flail<355;
  const u=unit(age/355),stroke=sin(PI*u),flip=p.wallAt>=0?unit((t-p.wallAt)/230):1;
  const active=(last>=0||p.dive>=0)&&p.finishMs==null;
  const direction=leg(p.cm)%2;
  const yaw=PI*(direction+(p.wallAt>=0&&!still?(direction?-1:1)*(1-flip):0));
  const kick=still||!active?0:sin(.027*t)*unit(1.45-age/600);
  avatar.rotation.set(active?coasting?-1.53:-1.18:-.59,active?yaw:0,still?0:
   stumble?.33*sin(t*.04):p.hand*.13*stroke,'YXZ');
  avatar.position.y=active?(coasting?-.16:.038)+(still?0:.04*kick+.25*sin(PI*flip)):.075;
  avatar.position.z=active?.26*cos(yaw):0;
  if(!active||still)return;
  for(let j=0;j<2;j++){
   const side=j?1:-1,hand=direction?-side:side;
   const arm=m.arms[j],sweep=stumble?1.35*sin(.035*t)*side:coasting?1.32:
    hand===p.hand?1.43-2.79*u:-1.36+2.79*u;
   arm.rotation.z=sweep*side;
   arm.rotation.y=-side*(.24+.66*stroke);
   m.feet[j].position.y=.025;
   m.feet[j].rotation.x=.37+side*.71*kick;
   m.feet[j].position.z=.12+side*.26*kick
  }
 }
 const cyan=0x42e8fb,cream=0xfff9e0,dark=0x142857,blue=0x0a468c;
 const water=[0x12b9e7,0x22cced],teal=0x0082b9,red=0xff435c,gold=0xffc734;
 const turn=(p,t)=>p.wallAt>=0&&t-p.wallAt>=200&&t-p.wallAt<=650;
 const near=p=>p.cm%length>length-400;
 const cue=(p,t)=>p.finishMs!=null?0x87ff83:turn(p,t)?gold:p.wallAt>=0||near(p)?cream:teal;
 function art(root,A){
  const {T,group,box,mat,oval,ring,deck,batchParts}=A;
  const color=c=>mat(c,-1),cues=F.stageCues(root,A,48,630),still=cues.reduced;
  deck(root,0x48cde6,blue,cream);
  const shore=group(root);
  // White coping, tiled deck, striped life rings and four beach parasols.
  box(shore,color(teal),0,.016,0,9.72,.03,6.72);
  for(const s of [-1,1]){
   box(shore,color(cream),s*4.90,.04,0,.16,.14,6.84);
   box(shore,color(cream),0,.04,s*3.36,9.87,.18,.15);
   for(let j=-9;j<=9;j++)box(shore,color(j%2?0x8aebed:0xb4fcf8),.47*j,.04,s*3.695,.45,.06,.44);
   for(const z of [-1.72,1.72]){
    const x=s*4.96;
    ring(root,cream,x,.26,z,.216,.076);
    for(const d of [-1,1]){
     box(shore,red,x,.26,z+.214*d,.16,.16,.16);
     box(shore,red,x+.214*d,.26,z,.16,.16,.16)
    }
   }
   for(const end of [-1,1]){
    const x=4.79*s,z=3.62*end;
    box(shore,cream,x,.28,z,.061,.65,.061);
    for(let j=0;j<8;j++){
     const a=PI*j/4;
     const panel=oval(shore,j%2?cream:s*end>0?0xff3498:gold,x+.184*cos(a),.604,z+.184*sin(a),.237,.082,.147);
     panel.rotation.order='YXZ';panel.rotation.y=-a;panel.rotation.z=-.39
    }
    oval(shore,cream,x,.74,z,.07)
   }
  }
  batchParts(shore);
  // A single instanced draw for the entire pool. Static marks stay in
  // pool space, with separate moving ripples and wall lights each frame.
  const strips=new T.InstancedMesh(new T.BoxGeometry(),color(0xffffff),205);
  strips.name='Pool lanes';strips.frustumCulled=false;root.add(strips);
  const paint=new T.Color(),dummy=new T.Object3D();
  function stripe(c,x,y,z,sx,sy,sz){
   dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
   strips.setMatrixAt(strips.count,dummy.matrix);strips.setColorAt(strips.count++,paint.setHex(c))
  }
  let prior;
  function lanes(w){
   const step=spacing(w.b.length);
   strips.count=0;
   w.b.forEach((p,i)=>{
    const x=p.x;
    stripe(water[i%2],x,.025,0,step,.04,6.61);
    stripe(0x0894cd,x,.049,0,.073,.005,4.83);
    for(const end of [-1,1]){
     stripe(0x0894cd,x,.051,end*2.41,min(.56,.54*step),.005,.076);
     stripe(dark,x,.121,end*3.62,min(.74,.86*step),.18,.46);
     stripe(0x008cbb,x,.066,end*3.19,.91*step,.056,.20)
    }
    for(let j=0;j<5;j++){
     const fx=x+(((j*7+i*3)%11)/11-.5)*step*.67;
     stripe(0x60e5f8,fx,.055,1.12*(j-2)+sin(j*4+i)*.31,min(.22,step*.18),.009,.029)
    }
   });
   for(let i=0;i<=w.b.length;i++){
    const x=step*(i-w.b.length/2);
    stripe(blue,x,.047,0,.061,.034,6.52)
   }
   strips.instanceMatrix.needsUpdate=strips.instanceColor.needsUpdate=true
  }
  return w=>{
   const now=clock(w),n=w.b.length,gap=spacing(n),wave=still?0:now/1000;
   if(prior!==n){prior=n;lanes(w)}
   cues.begin();
   // Red outer floats mark the final metres approaching either wall.
   for(let i=0;i<=n;i++)for(let j=-12;j<=12;j++){
    const x=gap*(i-n/2);
    cues.bead(abs(j)%2?cream:abs(j)>7?red:i%2?gold:blue,x,.103+.021*sin(wave*5+i+j),j*.258,.063,.053,.119)
   }
   for(const p of w.b){
    if(p.left)continue;
    const x=p.x,z=p.z,dir=p.wallAt>=0?-Math.sign(wall(p.cm)):Math.sign(wall(p.cm));
    const mark=cue(p,now),age=(now-p.splash)/1000,deep=diving(p,now),boost=now-p.kick<540;
    cues.bead(mark,x,.115,dir*3.20,min(.89,.42*gap),.049,.118);
    cues.shadow(x,.061,z,min(.46,.42*gap),.37);
    if(p.finishMs!=null){
     for(let k=0;k<6;k++){
      const rise=still?1:unit((now-p.finishMs)/680),a=k*PI/3+rise*2,fanfare=4*rise*(1-rise);
      cues.bead(k%2||!fanfare?gold:cream,x+cos(a)*(.30+.07*fanfare),.79+.083*sin(wave*6)+.1*sin(a)+fanfare*(.42+(k%3)*.085),z+.1*sin(a),.053+.028*fanfare)
     }
     continue
    }
    // Short wakes point back to the previous wall. Drag droplets through
    // ballistic arcs from the hand which actually initiated this pull.
    if(!deep&&age>=.64)continue;
    for(let j=0;j<5;j++){
     const k=still?j/5:(wave*1.65+j/5)%1;
     const rz=z-dir*(.21+.85*k);
     if(abs(rz)>3.22)continue;
     for(const side of [-1,1]){
      const glide=p.rhythm===4||now-p.savedAt<480;
      const r=(boost?.099:deep?.078:glide?.096:.065)*(1-k);
      cues.bead(boost&&k<.4?gold:glide&&k<.63?0x67ffd7:k<.52?cream:cyan,x+side*(.10+.27*k),.11,rz,r,.059,.084+.085*k)
     }
    }
    if(still||age<0||age>.46)continue;
    for(let j=0;j<8;j++){
     const f=unit(age/(.30+j*.021)),side=boost||deep?j%2?1:-1:p.hand;
     const y=.13+4*f*(1-f)*((boost?.68:.31)+.045*(j%4));
     const size=(1-f)*(.072+j*.005);
     cues.bead(j%3?0xf0ffff:cyan,x+side*min(gap*.48,.22+f*(.10+.079*(j%4))),y,
      z-dir*(.55*f+.1*cos(j)),size,size*1.21,size)
    }
   }
   cues.finish()
  }
 }
 const panels={dive:'DIVE',hold:'HOLD',lift:'LIFT',start:'L/R',turn:'L/R',kick:'KICK',wall:'WAIT',done:'✓'};
 const tiny={dive:'↓↓',hold:'↓',lift:'↑',start:'L/R',turn:'L/R',kick:'GO',wall:'••',done:'✓'};
 function panel(c,x,y,width,height,color){
  c.fillStyle=color;
  if(!c.roundRect){c.fillRect(x-width/2,y-height/2,width,height);return}
  c.beginPath();c.roundRect(x-width/2,y-height/2,width,height,height*.23);c.fill()
 }
 function hud(w,me,{ctx:c,project,people=[]}){
  // A stationary pace board above each lane lets players keep watching
  // the TV. Remote players need only one personal cue. The four lights
  // on the opposite block count lengths even when swimmers pass.
  const t=clock(w);
  const space=spacing(w.b.length);
  c.save();c.textAlign='center';c.textBaseline='middle';
  w.b.forEach((p,i)=>{
   if(p.left)return;
   const [x,y,u]=project(p.x,3.62,.223),[xx,yy]=project(p.x,-3.79,.51);
   const width=min(space*.9,1.58)*u,h=max(15,.57*u),focus=i===me;
   // Put identity on the starting block. A floating tag would cross
   // another lane's pace lights at each turn.
   const compact=w.b.length>5||space*u<66;
   const number='P'+(i+1),name=people[i]?.name?.slice(0,6);
   const label=focus?'★ '+number:compact||!name?number:number+' '+name;
   const block=space*.91*u;
   panel(c,x,y,block,max(13,.48*u),focus?'#562365':'#142857');
   c.fillStyle=i===me?'#ffef3c':'#fff9e0';
   c.font='900 '+max(11,u*.32)+'px system-ui';
   c.fillText(focus&&block<37?'★':label,x,y,block*.93);
   // Four progressive strips stay on the block, always filling left
   // to right. Opposing swimmers can look level while a lap apart.
   const span=block*.91/4;
   for(let j=0;j<4;j++){
    const lx=x+(j-2)*span,ly=y+max(6.5,.24*u),progress=unit(p.cm/length-j);
    c.fillStyle='#112958';c.fillRect(lx,ly,span*.91,max(3,u*.096));
    c.fillStyle=progress===1?'#ffdc39':'#f3ffff';
    c.fillRect(lx,ly,progress*span*.91,max(3,u*.096))
   }
   if(me>=0&&!focus)return;
   const {phase,side,ready,level}=rhythm(w,i);
   const bright=phase==='kick'?'#ffdb34':phase==='done'?'#75ffb4':side<0?'#58dbff':side>0?'#ff94d1':'#f2ffff';
   // Keep a full pool readable after the first touch. Rank finished
   // lanes on the same hundredths as scoring, including shared places.
   const rank=phase==='done'?1+w.b.filter(q=>!q.left&&q.finishMs!=null&&q.score>p.score).length:0;
   const word=rank?(width>=h*1.45?result(p.score):'#'+rank):side?(side<0?'L':'R'):(width<1.55*h?tiny:panels)[phase];
   // Drop a pair of shoulder lights beside the swimmer on each beat.
   // The active side tracks the same hand as the phone and pace board,
   // even after turning around. Gold lights on both sides mean kick.
   if(phase!=='done'){
    const marker=min(.39*space,.59);
    for(const edge of [-1,1]){
     const active=!side||side===edge;
     const [mx,my]=project(p.x+edge*marker,p.z,.34);
     const mw=max(3,min(space*u*.13,u*.12)),mh=max(10,u*.47);
     panel(c,mx,my,mw+3,mh+3,focus?'#ffef57':'#122558');
     panel(c,mx,my,mw,mh,active&&ready?bright:'#193464');
     if(active&&!ready&&level>0)panel(c,mx,my+.5*mh*(1-level),mw,mh*level,bright)
    }
   }
   const rim=max(1,h*.063);
   panel(c,xx,yy,width+2*rim,h+2*rim,focus?'#fff33f':'#132045');
   const medal=rank===1?'#ffde3e':rank===2?'#e3f5fc':rank===3?'#ffad69':'';
   panel(c,xx,yy,width,h,medal||(ready?bright:'#1b2750'));
   c.font='1000 '+max(10,h*(side?.72:.60))+'px system-ui';
   c.fillStyle=medal||ready?'#161444':bright;
   c.fillText(word,xx,yy-h*.04,width*.81);
   const rail=width*.82;
   c.fillStyle=ready?'#282264':'#475380';
   c.fillRect(xx-rail/2,yy+.33*h,rail,h*.104);
   c.fillStyle=ready?'#ffffff':bright;
   c.fillRect(xx-rail/2,yy+.33*h,rail*level,h*.104);
   // Four separate lights sit below the cue, never on the L/R text.
   if(phase==='stroke'){
    const gliding=p.rhythm===4;
    for(let j=0;j<4;j++){
     const r=max(2,min(rail*.104,h*.109)),x=xx+rail*(j-1.5)*.256;
     panel(c,x,yy+h*.68,2*r+1,2*r+1,'#142857');
     panel(c,x,yy+h*.68,2*r,2*r,gliding?'#56ffd4':j<p.rhythm?'#fffbd2':'#31518f')
    }
   }
   if(turn(p,t)){
    const [ax,ay]=project(p.x,-wall(p.cm)*.65,.16);
    c.fillStyle='#ffde30';c.strokeStyle='#30205f';c.lineWidth=max(1,u*.054);
    const d=-Math.sign(wall(p.cm));
    c.beginPath();c.moveTo(ax-.25*u,ay+.12*d*u);c.lineTo(ax,ay-.16*d*u);
    c.lineTo(ax+.25*u,ay+.12*d*u);c.lineTo(ax,ay);c.closePath();c.fill();c.stroke()
   }
  });
  c.restore()
 }
 function fallback(c,w,project,me){
  const t=clock(w),n=w.b.length,gap=spacing(n);
  const [x,y,u]=project(0,0),sy=project(0,1)[1]-y;
  const css=v=>'#'+v.toString(16).padStart(6,'0');
  c.save();c.translate(x,y);c.scale(u,sy);
  c.fillStyle='#7be4ef';c.fillRect(-5.13,-4,10.26,8);
  c.fillStyle='#1486bb';c.fillRect(-4.84,-3.4,9.68,6.8);
  for(const [i,p] of w.b.entries()){
   const {x,z}=p;
   c.fillStyle=css(water[i%2]);c.fillRect(x-gap*.5,-3.35,gap,6.7);
   c.fillStyle='#118ec8';c.fillRect(x-.04,-2.45,.08,4.9);
   for(const side of [-1,1]){
    c.fillStyle=css(dark);c.fillRect(x-.35,side*3.62-.24,.7,.48);
    c.fillStyle=css(cue(p,t));c.fillRect(x-.4*gap,side*3.18-.092,.8*gap,.184);
    if(p.left||t-p.splash>620&&!diving(p,t))continue;
    for(let j=0;j<5;j++){
     c.fillStyle=t-p.kick<540&&j%2?'#ffda31':j%2?'#fdffff':'#89eaff';
     c.beginPath();c.arc(x+side*.057*(j+2),z-.16*j*Math.sign(wall(p.cm)),.101-.014*j,0,2*PI);c.fill()
    }
   }
  }
  for(let i=0;i<=n;i++)for(let j=-12;j<=12;j++){
   c.fillStyle=j%2?'#fffbe1':abs(j)>7?'#f93665':'#16468c';
   c.fillRect((i-n/2)*gap-.047,.258*j-.111,.094,.222)
  }
  c.restore()
 }
})();
