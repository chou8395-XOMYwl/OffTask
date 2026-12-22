// Panic Button. Everyone shares the balloon. One tap banks the value
// on the room clock, including taps still in transit at the burst.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,rand}=F;
 const {PI,sin,cos,max,min}=Math;
 const beats=[96,94,89,87,84,80,76,74],count=beats.length;
 const seconds=beats.reduce((a,b)=>a+b)/20;
 const unit=n=>clamp(n,0,1),ms=t=>Math.round(t*1000);
 function rows(n){return Math.ceil(n/4)}
 function lane(n,row){
  const r=rows(n);
  return 1.32+(row-(r-1)*.5)*(r===3?1.73:2.52)
 }
 function start(w){
  const a=w.play,r=(a.round||0)+1;
  // Vary the inflation, warning and reset lengths within each beat.
  // The show always runs 34 s, but the pops land at different times.
  const tick=Math.round(w.t*20),next=tick+beats[r-1];
  const go=tick+8,end=next-18-Math.floor(rand(w.seed+13*r)*6);
  // Two teaching balloons. Later, amber gives fair warning of a
  // short fuse. The pump cadence varies independently of the burst.
  const fast=r>2&&rand(w.seed+187*r)<.37;
  const fuse=fast?7+Math.floor(rand(w.seed+103*r)*7):
   r<=2?18-r+Math.floor(rand(w.seed+103*r)*8):15+Math.floor(rand(w.seed+103*r)*7);
  const warn=max(go+20,end-fuse);
  const fourth=r<=2?300:fast?200:250+50*Math.floor(rand(w.seed+71*r)*5);
  Object.assign(a,{round:r,start:w.t,go:go/20,warn:warn/20,end:end/20,next:next/20,
   fast,fourth,fifth:r<=2?700:fourth+(fast?300:400),settled:false,
   cue:0,result:false,safe:0,missed:0});
  for(const p of w.b){
   Object.assign(p,{pick:0,early:false,prize:0,nerve:0,saved:0,stageY:0,stageRoll:0,stagePitch:0,
    stageScale:1,wait:0,dx:0,dz:1,hit:0,x:p.home})
  }
 }
 function init(w){
  const n=w.b.length,cols=Math.ceil(n/rows(n));
  w.b.forEach((p,i)=>{
   const row=Math.floor(i/cols),width=min(cols,n-row*cols);
   p.home=(i%cols-(width-1)/2)*min(2.35,8.7/width);
   p.z=lane(n,row)
  });
  start(w)
 }
 function before(w){
  const a=w.play;
  if(a.result&&w.t>=a.next&&a.round<count)start(w);
  if(!a.cue&&w.t>=a.go)a.cue=1
 }
 // The last two prizes take nerve. The fifth pump sometimes never comes.
 // Integer boundaries keep the phone label and the server award identical.
 const warning=a=>a.warn??a.go+(a.end-a.go)*.65;
 function value(a,at){
  const age=at-ms(a.go),danger=at-ms(warning(a));
  return age<0||at>=ms(a.end)?0:danger>=(a.fifth??700)?5:danger>=(a.fourth??300)?4:age>=1000?3:age>=500?2:1
 }
 function read(w,t=w.visualT??w.t){
  const a=w.play,pop=a.result||t>=a.end;
  const rapid=!!a.fast&&!pop&&t>=warning(a)-.52&&t<warning(a);
  return {pop,rapid,danger:!pop&&t>=warning(a),points:!pop&&a.cue?value(a,ms(t)):0}
 }
 function prompt(w,i){
  const a=w.play,p=w.b[i];
  return a.result||w.t>=a.end||p?.pick?0:a.cue
 }
 function ready(w,p){
  return !!(p.mx&&!w.play.result&&!p.pick&&w.t<w.play.end)
 }
 // A Remote player must actually have been offered this balloon. Track
 // the first delivery on their private seat so retries cannot reset it.
 function offer(w,seat,now){
  const a=w.play;
  if(!a.cue||a.result)return false;
  const go=w.born+Math.round(a.go*1000);
  if(seat.panic?.go===go)return false;
  seat.panic={go,sent:now};
  return true
 }
 function bank(w,p,pressed){
  const a=w.play,points=value(a,pressed);
  if(!points||p.pick)return false;
  p.pick=1;p.saved=pressed/1000;p.prize=points;p.score+=points;p.hit=0;
  a.safe++;
  p.closestBank=min(p.closestBank??Infinity,ms(a.end)-pressed);
  F.say(w,p,'+'+points+' safe!',.66);
  return true
 }
 function skill(w,p,i,pressed=w.at-w.born){
  p.wait=0;p.dx=0;p.dz=1;
  if(!w.play.cue){
   p.early=true;
   F.say(w,p,'Wait!',min(.4,w.play.go-w.t));
   return
  }
  bank(w,p,pressed)
 }
 function latePress(w,p,i,side,pressed){
  if(!bank(w,p,pressed))return false;
  p.started=true;w.play.missed--;
  pose(w,p,i);
  return true
 }
 function bot(w,p,i){
  const a=w.play;
  if(!a.cue||a.result||p.pick)return;
  const key=w.seed+i*173+a.round*79;
  // Some bots cash out at three. Others try for a last pump and can bust.
  const target=rand(key)<.33?a.go+1+rand(key+9)*.27:warning(a)+.28+rand(key+19)*.66;
  if(w.t>=target)return [1,0,true]
 }
 function score(w){
  const a=w.play;
  a.result=true;a.safe=0;
  for(const p of w.b)if(!p.left){
   if(p.prize){
    a.safe++;F.say(w,p,'+'+p.prize,.65)
   }else{
    a.missed++;
    F.say(w,p,'POP!',.73);
    p.hit=1;F.fx(w,p,'bump')
   }
  }
 }
 function pose(w,p,i,now=w.t){
  const a=w.play,toss=a.result&&!p.prize,side=i%2?1:-1;
  const fly=unit((now-a.end)/.83),arc=4*fly*(1-fly);
  const hop=p.prize&&p.saved!=null?sin(PI*unit((now-p.saved)/.42)):0;
  p.dx=0;p.dz=1;
  p.stageY=toss?arc*1.33:.44*hop;
  p.stagePitch=hop?-.13*hop:0;
  p.stageRoll=toss&&fly>0&&fly<1?side*PI*2*fly:0;
  p.x=p.home+(toss?side*.44*arc:0)
 }
 // Animate the copied display bodies between snapshots. Never change
 // the room's result based on the client clock.
 function preview(w,still){
  w.b.forEach((p,i)=>{
   if(still){
    p.x=p.home;p.hit=p.stageY=p.stagePitch=p.stageRoll=0
   }else pose(w,p,i,w.visualT)
  })
 }
 function step(w){
  if(!w.play.result&&w.t>=w.play.end)score(w);
  const a=w.play;
  // Wait out the full 250 ms input window before picking the last
  // bank. A server sleep, packet retry or tie cannot pay it twice.
  if(a.result&&a.settled===false&&ms(w.t)-ms(a.end)>250){
   a.settled=true;
   const close=closest(w);
   if(close&&holding(w).active>1)for(const i of close.seats){
    const p=w.b[i];
    if(ms(p.saved)<ms(warning(a)))continue;
    p.nerve=1;p.score++;F.say(w,p,'Last safe! +1',.55);F.fx(w,p,'jump')
   }
  }
  w.b.forEach((p,i)=>{if(!p.left)pose(w,p,i)})
 }
 // Count only live contestants. During a round the crowd sees the
 // holdout, never a prediction of when the balloon will burst.
 function holding(w){
  let active=0,count=0,last=-1;
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];if(p.left)continue;
   active++;
   if(!p.pick){last=i;count++}
  }
  return {active,count,last:count===1&&active>1?last:-1}
 }
 function hint(w,i){
  const p=w.b[i],{pop,rapid,danger,points}=read(w);
  if(p?.prize){
   const last=holding(w).last;
   return p.nerve?'Last safe! +1 bonus':'Safe! +'+p.prize+' banked'+(!pop&&last>=0?' · P'+(last+1)+' still in!':'')
  }
  if(pop)return p?'Popped! No points this time':'POP!';
  if(!points)return 'Wait for the balloon';
  if(rapid)return 'Short fuse! Bank before red?';
  if(danger)return points===5?'Max! Bank now!':'It could pop! Bank now!';
  return points===3?'Bank +3 or risk red for more?':'Wait for more or tap Bank'
 }
 // Date the reveal on the *room* clock, after the last delayed bank
 // can settle. Exact ties share the same callout; no seat-order win.
 function closest(w){
  const a=w.play;if(!a.result||ms(w.t)-ms(a.end)<=250)return;
  let last=0,seats=[];
  w.b.forEach((p,j)=>{
   if(p.left||!p.prize||!(p.saved>0))return;
   const t=ms(p.saved);
   if(t>last){seats=[];last=t}
   if(t===last)seats.push(j)
  });
  if(last)return {seats,margin:ms(a.end)-last}
 }
 function banner(w){
  const a=w.play,{pop,rapid,danger,points}=read(w),prefix=a.round+'/'+count+' · ';
  const close=closest(w);
  if(close)return prefix+(close.seats.length>1?close.seats.length+' tied':'P'+(close.seats[0]+1))+' · '+close.margin+' ms to spare!'+(w.b[close.seats[0]].nerve?' +1':'');
  if(a.result)return prefix+a.safe+' safe · '+a.missed+' launched';
  if(pop)return prefix+'POP!';
  if(!points)return prefix+'WAIT';
  const {last}=holding(w);
  return prefix+(rapid?'Short fuse! ':danger?'DANGER! ':'Bank ')+'+'+points+(last>=0?' · P'+(last+1)+' still in!':'')
 }
 F.add(43,{
  title:'Panic Button',kind:'solo',action:'Bank',seconds,
  short:'The balloon grows more valuable with every pump. Tap Bank before it pops!',
  lesson:()=>({goal:'Bank the most across 8 balloons!',
   how:'Tap Bank once before it pops. Amber means a short red fuse!',
   points:'Bank +1 to +5. Last safe tap in red gets +1. Pop = zero!'}),
  init,before,step,bot,speed:()=>0,ready,skill,latePress,offer,prompt,read,preview,hint,banner,art,hud,fallback
 });
 const stage=0x2c126a,ink=0x180f43,lavender=0x794aff,gold=0xffbe23;
 const lemon=0xfff79a,amber=0xff9e24,mint=0x4eff85,red=0xff354f;
 const magenta=0xff4783,cyan=0x2fcff0;
 const signX=3.28,signZ=-2.97,signY=.88;
 function status(state,p){
  return p.prize?mint:state.pop?red:state.danger?amber:state.points?cyan:lavender
 }
 const lowMotion=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function inflation(a,now,still){
  // A short stall partway through the third pump, then one last wobble.
  // The red face and warning always arrive together.
  const age=max(0,now-a.go),pump=unit(age/(warning(a)-a.go));
  const swell=.44+.24*unit(age/.5)+.18*unit((age-.6)/.4)+.23*pump;
  return swell+.15*unit((now-warning(a))/.75)+(still?0:.034*sin(age*15))
 }
 function art(root,A){
  const {group,mat,mesh,oval,box,cyl,ring,arc,deck,batchParts}=A;
  const still=lowMotion();
  const flat=c=>mat(c,-1),cream=flat(0xfff9df),dark=flat(ink),rim=mat(gold,1);
  deck(root,stage,0x5e2bb9,gold);
  const set=group(root),wings=[];
  // Lit rails, over-sized contestants' buzzers and brass side tracks.
  for(const s of [-1,1]){
   const x=4.78*s;
   box(set,ink,x,.058,1,.37,.18,5.66);
   for(const k of [-1,1])box(set,rim,x+.14*k,.156,1,.04,.05,5.53);
   for(let j=0;j<16;j++)box(set,flat(j%2?lavender:magenta),x,.162,-1.6+j*.35,.16,.022,.175).rotation.y=.36*s;
   for(const j of [0,1,2]){
    const point=group(root,s*(2.08+j*.66),.025,3.69);
    for(const d of [-1,1])box(point,flat(j%2?0xe63a9b:lavender),-.09*d,0,0,.28,.02,.078).rotation.y=s*d*.65;
    batchParts(point)
   }
  }
  // Keep all 12 indicator lights addressable without cloning whole pods.
  const pods=Array.from({length:12},()=>{
   const base=group(root),shell=group(base);
   mesh(shell,cyl,ink,0,.014,0,.74,.07,.74);
   mesh(shell,cyl,0x572bb1,0,.045,0,.56,.03,.56);
   const led=ring(base,cream,0,.065,0,.636,.069);
   batchParts(shell);
   return {base,led}
  });
  // Twin physical scoreboards face the elevated camera. The wide, high-
  // contrast lettering is drawn by hud() at the phone's native resolution.
  for(const s of [-1,1]){
   const panel=group(root,s*signX,signY,signZ);
   panel.rotation.x=-.93;
   const bezel=group(panel);
   box(bezel,ink,0,-.04,-.05,3.39,1.64,.37);
   box(bezel,lavender,0,0,.127,3.30,1.55,.09);
   for(const d of [-1,1]){
    for(let j=-5;j<=5;j++)oval(bezel,cream,.29*j,d*.682,.19,.043,.043,.043);
    for(let j=-1;j<=1;j++)oval(bezel,cream,1.533*d,.37*j,.19,.048,.048,.048)
   }
   batchParts(bezel);
   const frame=box(panel,cream,0,0,.18,2.97,1.24,.08);
   box(panel,dark,0,0,.23,2.81,1.08,.05);
   wings.push(frame);
   mesh(set,cyl,0x531590,s*signX,.36,signZ,.29,.69,.29);
   mesh(set,cyl,rim,s*signX,.15,signZ,.72,.24,.5);
  }
  box(set,0x56239d,0,.012,1,8.94,.012,5.61);
  // Alternating spots on the riser read as a studio floor from above.
  for(let j=-5;j<=5;j++)for(let k=0;k<6;k++){
   if((k+j)%2)continue;
   box(set,0x482097,j*.805,.021,-1.34+k*.925,.80,.005,.916)
  }
  mesh(set,cyl,ink,0,.095,-2.9,1.46,.19,1);
  mesh(set,cyl,rim,0,.197,-2.9,1.39,.055,.95);
  mesh(set,cyl,0xc12077,0,.272,-2.9,1.36,.10,.9);
  batchParts(set);
  // A latex balloon with a tied neck, shiny cheek and a startled face.
  // Reuse the same parts for the whole show, including the pop.
  const balloon=group(root,0,1.02,-2.95),face=group(balloon),happy=group(balloon),gasp=group(balloon);
  balloon.name='Balloon';balloon.rotation.x=-.80;
  const skin=oval(balloon,cyan,0,0,0,.96,1.02,.805,1);
  mesh(face,cyl,magenta,0,-1.02,0,.134,.224,.13);
  ring(face,rim,0,-.94,0,.15,.052);
  oval(face,cream,-.5,.57,.495,.174,.087,.05).rotation.z=.68;
  oval(face,cream,-.285,.702,.52,.06,.066,.039);
  for(const s of [-1,1]){
   oval(face,0xff91b5,s*.51,-.177,.67,.124,.067,.05);
   oval(face,cream,s*.274,.02,.756,.2,.242,.092);
   oval(face,dark,s*.239,.022,.837,.102,.15,.043);
   oval(face,cream,s*.211,.083,.877,.044,.043,.013);
   oval(gasp,flat(lemon),s*.827,.34,.45,.074,.19,.089).rotation.z=-.39*s;
   oval(gasp,dark,s*.26,.345,.734,.157,.044,.053).rotation.z=-.42*s
  }
  arc(happy,dark,[[-.205,-.234,.777],[0,-.314,.79],[.205,-.234,.777]],.039);
  oval(gasp,dark,0,-.293,.754,.142,.186,.067);
  oval(gasp,flat(magenta),0,-.376,.814,.088,.052,.027);
  batchParts(face);batchParts(gasp);
  const burst=group(root,0,1.02,-2.95);burst.rotation.x=-.8;burst.name='Burst';
  for(let j=0;j<18;j++){
   const angle=PI*j/9,r=.71+(j%3)*.133;
   box(burst,flat([gold,red,lemon,cyan,magenta][j%5]),r*sin(angle),r*cos(angle),0,.094,.39,.092).rotation.z=-angle;
   oval(burst,cream,r*1.3*sin(angle),r*1.3*cos(angle),0,.047,.047,.047)
  }
  batchParts(burst);
  return w=>{
   const a=w.play,now=w.visualT??w.t,state=read(w,now);
   const {pop,danger,points}=state;
   balloon.visible=!pop;burst.visible=pop;
   const size=inflation(a,now,still);
   const tremble=still||!danger?0:sin(61*(now-warning(a)));
   balloon.scale.set(size*(1+.042*tremble),size*(1-.033*tremble),size);
   balloon.rotation.z=.06*tremble;
   balloon.position.y=.68+.378*size;
   skin.material=mat(danger?red:state.rapid?amber:cyan,1);
   happy.visible=!danger;gasp.visible=danger;
   burst.scale.setScalar(still?1:.55+.72*unit((now-a.end)/.34));
   for(const frame of wings)frame.material=flat(pop?gold:danger?red:points?mint:amber);
   pods.forEach(({base,led},i)=>{
    const p=w.b[i];
    base.visible=!!p&&!p.left;
    if(!base.visible)return;
    base.position.set(p.home,0,p.z);led.material=flat(status(state,p));
    base.scale.setScalar(1+(p.prize?.095:0))
   })
  }
 }
 const css=n=>'#'+n.toString(16).padStart(6,'0');
 function hud(w,i,{ctx:c,project}){
  const a=w.play,{pop,rapid,danger,points}=read(w);
  const left=pop?'POP!':points?'+'+points:'WAIT';
  const {active,count,last}=holding(w);
  const crowd=points&&active>1&&count<active;
  const right=pop?a.safe+' SAFE':rapid?'SHORT!':crowd?last>=0?'P'+(last+1)+' LAST':count?count+' LEFT':'ALL SAFE':
   i>=0&&w.b[i]?.prize?'SAFE +'+w.b[i].prize:danger?'DANGER!':points?'BANK':'READY?';
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const s of [-1,1]){
   const [x,y,u]=project(s*signX,signZ+.154,signY+.21);
   c.font='1000 '+max(11,u*(s>0?.56:points?.89:.69))+'px system-ui';
   c.fillStyle=css(pop?lemon:danger?0xff8195:points?mint:lemon);
   c.fillText(s>0?right:left,x,y-.074*u,2.63*u);
   // Five lamps show the prize at risk, never the hidden fuse time.
   for(let j=0;j<5;j++){
    c.fillStyle=css(j>=points?0x4a3472:j<3?mint:lemon);
    c.fillRect(x+(j-2.42)*.46*u,y+.36*u,.39*u,.092*u)
   }
  }
  const close=closest(w);
  // The cached value stays by each player's buzzer as the balloon
  // inflates. A banked +1 is never mistaken for the live prize.
  w.b.forEach((p,j)=>{
   if(p.left||i>=0&&j!==i&&j!==last)return;
   const [x,y,u]=project(p.home,p.z+.50,.09);
   const winner=close?.seats.includes(j);
   const label=(winner?'★ ':'')+'P'+(j+1)+(p.prize?'  +'+(p.prize+(p.nerve||0)):pop?'  ×':'');
   const h=max(11,u*.31),width=min(1.84*u,h*(label.length*.62+.56));
   const holdingOut=!pop&&j===last;
   c.fillStyle=css(holdingOut?lemon:ink);
   if(c.roundRect){c.beginPath();c.roundRect(x-width/2,y-h*.6,width,1.2*h,.33*h);c.fill()}
   else c.fillRect(x-width/2,y-h*.6,width,1.2*h);
   c.font='1000 '+h*.89+'px system-ui';
   c.fillStyle=css(holdingOut?ink:winner?lemon:p.prize?mint:pop?0xff8294:j===i?lemon:0xffffff);
   c.fillText(label,x,y,width*.91)
  });
  c.restore()
 }
 function fallback(c,w,project){
  const a=w.play,now=w.visualT??w.t,state=read(w),{pop,danger,points}=state;
  const [ox,oy,u]=project(0,0);
  c.save();c.translate(ox,oy);c.scale(u,u);
  const dot=(x,y,r,color)=>{
   c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=css(color);c.fill()
  };
  c.fillStyle=css(stage);c.fillRect(-5.18,-3.48,10.36,6.96);
  for(const s of [-1,1]){
   c.fillStyle=css(pop?gold:danger?red:points?mint:amber);
   c.fillRect(s*signX-1.55,-3.03,3.10,1.24);
   c.fillStyle=css(ink);c.fillRect(s*signX-1.45,-2.96,2.90,1.10);
   c.fillStyle=css(gold);c.fillRect(s*4.76-.061,-1.43,.12,4.73)
  }
  for(const p of w.b)if(!p.left)dot(p.home,p.z*.86,.646,status(state,p));
  c.translate(0,-2.48);
  if(pop){
   for(let j=0;j<16;j++)dot(.9*sin(PI*j/8),.9*cos(PI*j/8),.135,j%2?gold:magenta)
  }else{
   const size=.8*inflation(a,now,lowMotion());c.scale(size,size);
   dot(0,1,.14,magenta);dot(0,0,1,danger?red:state.rapid?amber:cyan);dot(-.44,-.64,.121,lemon);
   for(const s of [-1,1]){
    dot(.296*s,-.06,.22,0xffffe8);
    dot(.25*s,-.06,.124,ink);dot(.207*s,-.095,.032,0xffffff);
    dot(.52*s,.21,.09,magenta)
   }
   if(danger)dot(0,.35,.164,ink);
   else{c.beginPath();c.arc(0,.15,.22,.16*PI,.84*PI);c.strokeStyle=css(ink);c.lineWidth=.071;c.stroke()}
  }
  c.restore()
 }
})();
