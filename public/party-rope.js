// Rope Riot. The handles, takeoff lights and referee follow one public
// timeline. A phone can recreate the full turn without receiving any frames.
(()=>{
 const C=globalThis.PartyCore,F=C.festival;
 const {abs,max,min,sin,cos,PI,ceil}=Math,TAU=2*PI;
 const unit=x=>F.clamp(x,0,1),ms=t=>Math.round(1000*t);
 // Intervals in 50 ms ticks. The short pairs are announced one turn early.
 const turns=[
  [40,35,30,25,22],
  [38,33,28,24,18,23],
  [36,30,26,19,24,20,18,17,16]
 ];
 const settle=300,pause=1300,rounds=turns.length;
 // A tie adds one bonus swing, never another whole round. The 300 ms
 // settlement admits delayed taps even at the very end of the window.
 const bonus=1800,starRadius=100;
 const seconds=ceil(turns.reduce((sum,marks)=>sum+marks.reduce((ms,n)=>ms+50*n,0)+settle+pause,0)/1000+bonus/1000);
 const center=a=>Math.round((ms(a.go)+ms(a.end))/2);
 const inStar=(a,t)=>abs(t-center(a))<=starRadius;
 // Stay on the same numbered spot all round. A spectator never closes
 // another jumper's gap or changes where the next turn will pass.
 const spacing=n=>min(2.56,7.94/(n-.20));
 const mark=(n,i)=>(i-(n-1)*.5)*spacing(n);
 const size=n=>min(.69,.379*spacing(n));
 const benchY=-.83,benchZ=1.92;
 const outX=(n,i)=>(i-(n-1)*.5)*min(2.56,7.97/max(1,n-1));
 function scenePose(w,p,i){
  const n=w.b.length,scale=size(n),x=mark(n,i);
  // Derive the visual pose even for a room saved with the old row layout.
  if(!p.tripped)return {x,y:.027+p.stageY,z:0,scale};
  const slide=unit((1-p.stageScale)/.48);
  return {x:x+(outX(n,i)-x)*slide,y:benchY*slide+p.stageY*.66,
   z:benchZ*slide,scale:scale+(.196-scale)*slide}
 }
 const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function prepare(a){
  const i=a.turn;
  a.end=a.marks[i];
  // Start forgiving, then ask for a sharper takeoff. Leave time after
  // the previous settlement even on the fastest turn.
  a.go=(ms(a.end)-(a.sudden?500:i===0?680:i===1?610:max(370,570-i*20-(a.round-1)*20)))/1000;
 }
 function start(w){
  const a=w.play,r=(a.round||0)+1,dist=turns[r-1].slice();
  // Stretch one interval at the expense of another. Playback remains
  // deterministic and the maximum duration of a round cannot drift.
  const random=F.rand((w.seed??0)+r*101),delta=Math.floor(random*3)-1;
  dist[1]+=delta;dist[2]-=delta;
  // A delayed return and a quick return share the exact same duration.
  // Vary them together so that a memorized beat won't clear every heat.
  if(r>1){
   const swing=Math.floor(F.rand((w.seed??0)+r*303)*4)-1;
   dist[3]+=swing;dist[5]-=swing
  }
  let t=ms(w.t);
  const marks=dist.map(ticks=>(t+=ticks*50)/1000);
  Object.assign(a,{round:r,turn:0,start:w.t,marks,flip:r===1?-1:r===2?2:4,
   pair:r===1?-1:r===2?4:3,dir:r===2?-1:1,count:0,result:false,finished:false,
   winners:[],shared:0,sudden:false,next:0});
  for(const p of w.b){
   Object.assign(p,{x:p.home,z:p.row,leap:-1,clearAt:null,tripped:0,clear:false,spent:false,perfect:false,win:false,
    cheer:-1,beatCheers:0,cheerTurn:-1,attempted:false,rescue:-1,wait:0,dx:0,dz:1,tag:'',flash:'',flashUntil:0,stageY:0,stageScale:1,stageRoll:0,
    stagePitch:0,hit:0});
   if(!p.left)a.count++
  }
  a.left=a.count;prepare(a)
 }
 function init(w){
  w.b.forEach((p,i)=>{p.home=mark(w.b.length,i);p.row=0});
  start(w)
 }
 function before(w){
  const a=w.play;
  if(a.result&&w.t>=a.next&&!a.finished){
   if(a.round===rounds)a.finished=true;
   else start(w)
  }
 }
 function skill(w,p,i,pressed=w.at-w.born){
  const a=w.play;
  p.wait=0;p.dx=0;p.dz=1;
  if(a.result)return;
  // Spectators keep their button. They can cheer without changing the
  // rope's speed or spoiling a survivor's run.
  if(p.tripped){
   if(pressed>=ms(p.tripped)+850&&pressed-ms(p.cheer)>=650){
    p.cheer=pressed/1000;
    // Play the same rhythm from the sidelines. Reward a timed cheer
    // with a row of lights, never extra score or a changed swing.
    if(pressed>=ms(a.go)&&pressed<=ms(a.end)&&p.cheerTurn!==a.turn){
     p.cheerTurn=a.turn;p.beatCheers++;F.say(w,p,'Beat ×'+p.beatCheers,.58)
    }
    F.fx(w,p,'dance')
   }
   return
  }
  // There is a single takeoff near the rope. A very early practice hop
  // can recover, while holding or mashing never retries the same pass.
  const lead=ms(a.end)-pressed;
  const prev=a.turn?ms(a.marks[a.turn-1]):ms(a.start)-1;
  // The second light in a quick pair can open less than one whole
  // jump after the first. A valid late clear must never lock it out.
  if(pressed>prev)p.attempted=true;
  if(lead<0||p.spent||pressed<=prev||ms(p.leap)>prev&&pressed-ms(p.leap)<600)return;
  p.leap=pressed/1000;
  p.spent=lead<=820;
  p.clear=pressed>=ms(a.go);p.clearAt=p.clear?a.end:null;
  p.perfect=p.clear&&inStar(a,pressed);
  if(p.perfect)F.say(w,p,'★ Perfect!',.47);
  else if(p.clear&&a.sudden)F.say(w,p,pressed<center(a)?'Too soon!':'Too late!',.46);
  else if(!p.clear)F.say(w,p,p.spent?'Early!':'Wait!',.40)
 }
 function bot(w,p,i){
  const a=w.play;
  if(p.tripped||a.result||p.spent||w.t>a.end)return;
  const seed=(w.seed??0)+127*i+43*a.turn+911*a.round;
  // Bots react to the same light. The quicker return swings can catch
  // even a good jumper. Avoid a room full of perfect metronomes.
  const reaction=a.sudden ? .08+.34*F.rand(seed) : .12+.34*F.rand(seed)+.045*(i%3)+.025*a.turn;
  if(w.t>=a.go+reaction)return [1,0,true]
 }
 function judge(w){
  const a=w.play;
  let live=0;
  for(const p of w.b){
   if(p.left||p.tripped)continue;
   if(a.sudden?p.perfect:p.clear){
    live++;
    if(!a.sudden){
     p.score++;
     F.say(w,p,p.perfect?'★ +1':'+1',.34)
    }
   }else{
    // A player trying to jump gets one comeback in each opening
    // heat, never on its final swing. Inactive seats stay out.
    if(a.round<rounds&&p.attempted&&p.rescue<0&&a.turn+1<a.marks.length){
     p.rescue=w.t;live++;F.say(w,p,'Saved!',.65);F.fx(w,p,'jump');continue
    }
    p.tripped=w.t;p.hit=1;
    F.say(w,p,a.sudden?'Miss!':'Out!',.64);F.fx(w,p,'bump')
   }
  }
  const end=a.turn+1===a.marks.length;
  a.left=live;
  if((end&&a.round<rounds)||a.sudden||!live||live===1&&(a.count>1||end)){
   a.result=true;a.next=(ms(w.t)+pause)/1000;
   // Split early heats without a hidden tie-breaker. Only one
   // survivor gets the +5 here. Reserve the star for the final.
   if(live>1&&!a.sudden){a.shared=live;return}
   // No hidden timing rank. Survive alone or land on the visible star
   // in the bonus round. Every successful finalist receives the same +5.
   w.b.forEach((p,i)=>{
    if(p.left||p.tripped)return;
    a.winners.push(i);p.win=true;p.score+=5;
    F.say(w,p,a.sudden?'★ +5!':'+5!',1);F.fx(w,p,'dance')
   });
   return
  }
  if(end){
   a.sudden=true;
   a.marks.push((ms(a.end)+bonus)/1000)
  }
  for(const p of w.b)p.clear=p.spent=p.perfect=false;
  a.turn++;prepare(a)
 }
 function pose(w,p,i,t,low){
  // A clear on either edge of gold must actually be above the cable
  // on contact. Sample each side of the arc against the room clock.
  const age=t-p.leap,f=unit(age/.60);
  const crossing=p.clearAt??(p.clear?w.play.end:null),until=crossing-p.leap;
  let hop=4*f*(1-f);
  if(crossing!=null&&age>=0){
   const up=max(.075,until*.74);
   const phase=age<up?.5*age/up:.5+.5*unit((age-up)/(until+.295-up));
   hop=max(4*phase*(1-phase),.47*unit(1-abs(t-crossing)/.078))
  }
  p.dx=0;p.dz=1;
  if(p.tripped){
   const k=low?1:unit((t-p.tripped)/.78),slide=k*k*(3-2*k);
   p.x=p.home+(outX(w.b.length,i)-p.home)*slide;
   p.z=p.row+(benchZ-p.row)*slide;
   const cheer=unit((t-p.cheer)/.53);
   p.stageScale=1-.48*slide;
   p.stageY=1.73*4*k*(1-k)+(low?0:.44*4*cheer*(1-cheer));
   p.stageRoll=k<1?(i%2?-1:1)*TAU*k:0;
   p.stagePitch=0
  }else{
   p.stageY=hop*(low?.49:.91);
   p.stagePitch=low?0:-.16*hop;
   p.stageRoll=low?0:.09*hop*(i%2?1:-1);
   if(p.win&&!low)p.stageY+=.4*abs(sin((w.play.next-t)*8))
  }
 }
 // Both shoes tuck up under the body and arms lift through the arc.
 // The player rig restores its normal stance before each animation.
 function tuck(w,p,i,avatar,model,low){
  if(low)return;
  const t=w.visualT??w.t,near=unit(1-(w.play.go-t)/.18);
  const brace=!p.tripped&&!p.spent&&!w.play.result&&t<w.play.go?near*near:0;
  const land=p.clearAt!=null?sin(PI*unit((t-p.clearAt-.266)/.123)):0;
  const squeeze=.096*brace+.15*land;
  avatar.scale.y*=1-squeeze;avatar.scale.x*=1+.55*squeeze;
  const u=hopLevel(p);
  if(!u)return;
  for(let j=0;j<2;j++){
   const side=j?1:-1;
   const arm=model.arms[j],foot=model.feet[j];
   arm.rotation.z+=u*(side*1.19-arm.rotation.z);
   arm.rotation.y*=1-.57*u;
   arm.scale.x+=(1-arm.scale.x)*u;
   foot.position.y+=.27*u;
   foot.position.z+=.34*u;
   foot.rotation.x-=u*.96
  }
 }
 function preview(w,low){
  const t=w.visualT??w.t;
  w.b.forEach((p,i)=>{if(!p.left)pose(w,p,i,t,low)})
 }
 function step(w){
  const a=w.play;
  if(!a.result){
   a.left=0;
   for(const p of w.b)if(!p.left&&!p.tripped)a.left++;
   if(ms(w.t)>=ms(a.end)+settle)judge(w)
  }
  w.b.forEach((p,i)=>{if(!p.left)pose(w,p,i,w.t,false)})
 }
 // The clock can run past contact while a late packet is being judged.
 // Keep the arc continuous across that interval. Reverse only at the apex.
 const rise=x=>TAU*(x<.5 ? .5*sin(x*PI) : .5+2*(x-.5)**2);
 function read(w){
  const a=w.play,t=w.visualT??w.t;
  const now=ms(t),end=ms(a.end),go=ms(a.go);
  const j=a.turn+(now>end&&a.turn+1<a.marks.length&&!a.result?1:0);
  const from=j?a.marks[j-1]:a.start,to=a.marks[j];
  const u=unit((t-from)/(to-from));
  const direction=a.dir*(a.flip>=0&&j>a.flip?-1:1);
  // A last slow rise and a fast return make the extra pass stand out.
  // Before the referee has settled, hold the same point on this arc.
  const last=a.turn+1===a.marks.length,anticipate=a.round===rounds&&now>end&&last&&!a.result&&!a.sudden;
  const angle=a.result?direction*PI*unit((t-to)/.50):
   anticipate?direction*rise(unit((now-end)/bonus)):
   t>to?direction*PI*unit((t-to)/.50):
   direction*(a.sudden?rise(u):j===0?PI*(1+u*u):j===a.flip?PI*4*u*(1-u):TAU*u);
  const lit=!a.result&&now>=go&&now<=end;
  return {angle,lit,perfect:lit&&inStar(a,now),sudden:!!a.sudden,
   progress:unit((now-go)/(end-go)),star:starRadius/(end-go),
   flip:a.turn===a.flip,double:a.turn===a.pair-1||a.turn===a.pair,
   again:a.turn===a.pair,after:now>end}
 }
 // A shared cheer uses the same gold window as the jump. Retain the
 // response through settlement, but never distract from the next window.
 function chorus(w){
  const a=w.play,t=w.visualT??w.t;
  const swing=t<a.go&&a.turn>0?a.turn-1:a.turn;
  if(t>a.marks[swing]+.65)return;
  let count=0;
  for(const p of w.b)if(p.tripped&&!p.left&&p.cheerTurn===swing)count++;
  if(count>=2)return {count,swing}
 }
 function hint(w,i){
  const a=w.play,p=w.b[i],state=read(w);
  if(a.result){
   if(p?.win)return a.sudden?'Perfect jump! +5':'Last standing! +5';
   return a.round<rounds?'Everyone jumps again!':'Final swing!'
  }
  if(!p||p.tripped){
   const crowd=chorus(w);
   if(crowd&&(!p||p.cheerTurn===crowd.swing))return '★ '+crowd.count+' cheering in sync!'
  }
  if(p?.tripped)return state.lit?'Cheer now!':'Cheer on gold'+(p.beatCheers?' · ×'+p.beatCheers:'!');
  if(p?.rescue>=0&&w.t-p.rescue<.65&&!state.lit)return 'Saved! Jump on the next gold';
  if(p?.perfect)return state.double&&!state.again?'★ Perfect! One more!':'★ Perfect!';
  if(p?.clear&&a.sudden)return ms(p.leap)<center(a)?'Before the star!':'Past the star!';
  if(p?.clear)return state.double&&!state.again?'One more coming!':'Over!';
  if(p?.spent)return 'Jumped too early!';
  if(state.perfect)return '★ JUMP NOW!';
  if(a.sudden)return state.after?'Who hit the star?':'Aim for the center ★';
  if(state.lit)return state.again?'JUMP AGAIN!':'JUMP!';
  if(state.flip)return 'Reverse! Jump on gold';
  if(state.double)return 'Quick pair! Jump on gold';
  return 'Wait for gold, then jump!'
 }
 function banner(w){
  const a=w.play,state=read(w),round=a.round+'/3 · ';
  if(a.result)return round+(a.shared?a.shared+' made it!':a.winners.length===0?(a.sudden?'No star!':'Wipeout!'):a.winners.length===1?'P'+(a.winners[0]+1)+' wins +5!':'Tie! +5 each');
  if(a.sudden)return state.perfect?'★ JUMP NOW! ★':state.after?'Sudden death · Results…':'Sudden death · ★ wins +5';
  const cue=state.perfect?'★ JUMP! ★':state.lit?(state.again?'AGAIN!':'JUMP!'):state.after?'':state.flip?'Reverse!':state.double?'Quick pair!':'Wait for gold';
  return round+a.left+' left'+(cue?' · '+cue:'')
 }
 F.add(47,{
  title:'Rope Riot',kind:'solo',action:'Jump',controls:['Jump'],seconds,
  short:'Jump on gold! Outlast your friends or hit the star in sudden death.',
  lesson:()=>({goal:'Be the last one standing!',
   how:'Tap Jump on gold. Aim for the center star! Quick pair means two fast jumps.',
   points:'Clear +1. Last standing +5. One save per opening heat. Final tie? Hit ★ for +5!'}),
  init,before,step,ready:(w,p)=>!w.play.result,skill,speed:()=>0,bot,hint,banner,preview,pose:tuck,read,scenePose,art,hud,fallback,foreground
 });
 // Showtime. The players face the lens from one raised stage. The cable
 // spans its full width, then curves up at either end into a brass crank.
 const ink=0x171845,plum=0x3d286e,berry=0xfb336d,coral=0xff6864;
 const pearl=0xfff9df,gold=0xffb829,sun=0xffed45,purple=0xa86bff,mint=0x72ffc2,teal=0x38e9e8;
 const height=1.36,radius=height-.115,axis=4.67,span=4.025;
 const css=n=>'#'+n.toString(16).padStart(6,'0');
 const hopLevel=p=>unit(p.stageY||0);
 function sweep(state){
  return {y:height-radius*cos(state.angle),z:-radius*sin(state.angle)}
 }
 function signal(state){
  return state.perfect?mint:state.lit?sun:state.sudden||state.flip?purple:berry
 }
 // Surround the bright characters with darker, cooler tones. A lower
 // row of seats in front of the stage belongs to the eliminated cast.
 // A stadium wave rolls in from the cranks after each crossing. Fans
 // are behind the entire playfield, in a quieter palette than the jumpers.
 function crowd(w,low,bulb){
  const now=w.visualT??w.t,a=w.play;
  const last=a.result?a.end:a.turn?a.marks[a.turn-1]:-2;
  for(let j=-12;j<=12;j++){
   const phase=unit((now-last-.028*(12-abs(j)))/.51);
   const cheer=low?0:sin(phase*PI);
   const sway=low?0:sin(3*now+j*1.73);
   const x=j*.44+.022*sway,z=-2.31+.022*abs(j);
   const y=.13+.031*j*j/4+.035*sway+.21*cheer;
   const tint=[0x6352ad,0x4c80c3,0x6562c7,0xb054a8][(j+12)%4];
   bulb(tint,x,y,z,.206,.197,.194);
   for(const d of [-1,1]){
    bulb(tint,x+.13*d,y+.154,z-.036,.074,.081,.07);
    bulb(ink,x+.061*d,y+.033,z+.17,.021,.044,.03);
    if(abs(j)>8||j%3===0)bulb(d<0?tint:j%2?0x46bfc5:0xd85c89,
     x+.178*d,y-.046+.19*cheer+.044*d*sway,z+.13,.051,.081,.058)
   }
  }
 }
 function venue({plate,bulb,bar,disk}){
  for(const d of [-1,1]){
   const x=4.49*d;
   // Angled truss and a pair of stadium light banks, outside the rope.
   for(const s of [-1,1]){
    const post=x+s*.33;
    plate(0x1c1747,post,1.35,-2.68,.091,3.05,.11);
    plate(0x6850b9,post+.016,1.35,-2.61,.032,3.05,.04)
   }
   for(let j=0;j<5;j++){
    const alt=j%2?1:-1;
    bar(0x563c90,x-alt*.32,.47+j*.51,x+alt*.32,.98+j*.51,-2.68,.084)
   }
   plate(ink,x,2.88,-2.60,1.23,.74,.20,d*-.16);
   plate(0x504280,x,2.88,-2.48,1.14,.65,.09,d*-.16);
   for(const a of [-1,0,1])for(const r of [-1,1]){
    const xx=x+.345*a+.026*d*r,yy=2.88+.151*r-d*a*.055;
    bulb(ink,xx,yy,-2.401,.152,.14,.07);
    bulb(0xffbc49,xx,yy,-2.35,.125,.119,.065);
    bulb(pearl,xx,yy+.013,-2.30,.102,.101,.054)
   }
   // A tier of people in the stands and an illuminated entrance.
   for(let j=0;j<4;j++){
    const h=.39+j*.36,w=.71;
    plate(0x25205d,d*(3.85+j*w),h*.5,-3.15,w,h,.4);
    plate(0x7652c7,d*(3.85+j*w),h,-2.936,w,.044,.05)
   }
  }
  plate(ink,0,.03,-1.98,10.39,.26,.13);
  plate(0x8860eb,0,.12,-1.89,10.39,.024,.042);
  // An inset turquoise runway. The front edge has room for name tags.
  plate(0x111036,0,-.4,0,10.35,.75,3.51);
  plate(0x38307f,0,-.39,1.76,10.26,.65,.09);
  plate(0x191946,0,-.28,1.81,10.07,.42,.054);
  plate(0x06828b,0,-.037,0,10.32,.07,3.57);
  plate(0x43c6bd,0,-.027,0,9.56,.056,3.29);
  for(const d of [-1,1]){
   plate(0x1c2b68,0,-.001,1.60*d,10.28,.06,.15);
   plate(teal,0,.027,1.60*d,10.28,.018,.074);
   plate(ink,4.35*d,.01,0,.13,.05,3.18);
   for(let j=-3;j<=3;j++)plate(0x369da7,d*(2.6+j*.53),.006,0,.054,.012,2.99)
  }
  plate(teal,0,-.06,1.82,10.15,.036,.04);
  plate(0x7460bd,0,-.50,1.82,10.27,.039,.061);
  plate(ink,0,benchY-.09,benchZ,9.16,.18,.53);
  plate(0x9f66e8,0,benchY-.028,benchZ+.16,9.01,.052,.35);
  plate(0xfc85d9,0,benchY-.005,benchZ+.327,9.02,.025,.032);
  for(const d of [-1,1]){
   const x=axis*d;
   // Bolted cheeks, an illuminated flywheel, rubber feet and a handle.
   disk(ink,x,.078,0,.53,.16,.59);
   disk(0x6950be,x,.18,0,.46,.079,.485);
   plate(ink,x,.715,0,.54,1.11,.43);
   plate(0xb73175,x,.72,.151,.42,1.014,.253);
   for(let j=0;j<3;j++)plate(gold,x,.35+j*.17,.29,.39,.07,.04,.14*d);
   bulb(ink,x,height,0,.489,.492,.372);
   bulb(0xac285e,x,height,.16,.424,.43,.307);
   bulb(coral,x,height+.025,.322,.371,.352,.231);
   bulb(gold,x,height,.49,.28,.27,.12);
   for(let j=0;j<8;j++){
    const t=j*PI/4;
    bulb(pearl,x+.329*sin(t),height+.329*cos(t),.438,.034,.034,.043)
   }
   for(let k=0;k<3;k++){
    const xx=x+d*(.04-.17*k);
    plate(0xb05b9f,xx,-.29,1.868,.081,.29,.06,d*-.21)
   }
  }
 }
 // Cords are light where the knot is exposed and shadowed at the lower
 // rim. Spiral stripes are sewn into the mesh so nothing floats apart.
 function braid(T){
  const pos=[],colors=[],parts=[[],[]],norm=[];
  const wraps=23,columns=wraps*8,bands=12;
  for(let i=0;i<=columns;i++){
   const x=span*(2*i/columns-1),offset=i*(TAU/8);
   for(let s=0;s<bands;s++){
    const own=s<4?1:0;
    for(const j of [s,s+1]){
     const theta=j*TAU/bands+offset;
     pos.push(x,.072*cos(theta),.072*sin(theta));
     const y=cos(theta),z=sin(theta),tint=1-.51*(1-z*z);
     norm.push(0,y,z);
     colors.push(tint,tint,tint)
    }
    const a=(i*bands+s)*2,b=a+2*bands;
    if(i<columns)parts[own].push(a,a+1,b,b,a+1,b+1)
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(parts.flat());
  g.addGroup(0,parts[0].length,0);g.addGroup(parts[0].length,parts[1].length,1);return g
 }
 function art(root,A){
  const {T,group,mesh,mat,box,oval,cyl,batchParts}=A;
  const fixed=group(root),flat=c=>mat(c,-1),low=still(),signals=F.stageCues(root,A,47,320);
  // Fixed décor takes just a few draws, even with the whole audience.
  const plate=(color,x,y,z,w,h,d,spin=0)=>{
   box(fixed,flat(color),x,y,z,w,h,d).rotation.z=spin
  };
  const bulb=(color,x,y,z,w,h,d)=>oval(fixed,flat(color),x,y,z,w,h,d);
  const bar=(c,x,y,u,v,z,t)=>plate(c,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),t,t,Math.atan2(v-y,u-x));
  const disk=(c,x,y,z,w,h,d)=>mesh(fixed,cyl,c,x,y,z,w,h,d);
  venue({plate,bulb,bar,disk});
  batchParts(fixed);
  // A feathered pair of beams behind the wheel housings. They move
  // against the backdrop and never pass in front of the players.
  const beam=new T.PlaneGeometry(1,1,2,1);
  const p=beam.attributes.position,light=[];
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j);
   p.setXYZ(j,x*(y>0?.79:2.46),y*4.35-2.175,0);
   light.push(.66,.78,1,x===0&&y>0?.39:0)
  }
  beam.setAttribute('color',new T.Float32BufferAttribute(light,4));
  const lens=new T.MeshBasicMaterial({color:0xa9edff,transparent:true,vertexColors:true,depthWrite:false});
  const lamps=[-1,1].map(d=>mesh(root,beam,lens,d*4.49,2.87,-3.87));
  const rotor=group(root,0,height,0);
  rotor.name='rope.axle';
  const blades=group(rotor),hubs=[];
  for(const d of [-1,1]){
   const x=d*axis;
   // Ribbon curves up into the axle, outside even the twelfth lane.
   const pts=[[d*span,-radius,0],[d*4.21,-radius+.042,0],[d*4.32,-radius+.24,0],
    [d*4.35,-radius+.60,0],[d*4.35,-.28,0],[x,0,0]];
   A.arc(blades,mat(gold,1),pts,.079);
   oval(blades,ink,d*span,-radius,0,.142,.132,.132);
   oval(blades,mat(coral,1),d*span,-radius,0,.116,.128,.14);
   mesh(blades,cyl,ink,d*4.33,-radius+.506,0,.109,.39,.112).rotation.z=-d*.084;
   for(let j=0;j<3;j++)mesh(blades,cyl,mat(gold,1),d*(4.325+j*.009),-radius+.40+.107*j,0,.118,.049,.118);
   const hub=group(root,x,height,.61);
   oval(hub,ink,0,0,0,.204,.201,.077);
   oval(hub,flat(pearl),0,0,.068,.161,.161,.04);
   oval(hub,ink,0,0,.097,.089,.089,.023);
   oval(hub,flat(pearl),.05,.042,.121,.031,.031,.028);
   hubs.push(hub);
   batchParts(hub)
  }
  batchParts(blades);
  const strand=[berry,pearl].map(color=>new T.MeshBasicMaterial({color,vertexColors:true,transparent:true}));
  const cable=new T.Mesh(braid(T),strand);
  cable.name='rope.cable';cable.position.y=-radius;rotor.add(cable);
  // Reuse one geometry for every takeoff disc and LED strip.
  const part=new T.Object3D(),paint=new T.Color();
  function bank(geo,count,name){
   const obj=new T.InstancedMesh(geo,flat(0xffffff),count);
   obj.name=name;obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(obj);
   const place=(c,x,y,z,w,h,d)=>{
    part.position.set(x,y,z);part.scale.set(w,h,d);part.updateMatrix();
    obj.setMatrixAt(obj.count,part.matrix);obj.setColorAt(obj.count++,paint.setHex(c))
   };
   return {obj,place}
  }
  const dots=bank(cyl,36,'rope.cues'),lines=bank(new T.BoxGeometry(),18,'rope.lights');
  const layers=[dots.obj,lines.obj];
  return (w,t,me)=>{
   const now=w.visualT??w.t,state=read(w),{angle,lit,progress}=state,{y,z}=sweep(state);
   const color=signal(state),ready=w.play.result?gold:lit?color:teal;
   for(const layer of layers)layer.count=0;
   rotor.rotation.x=angle;
   for(let i=0;i<2;i++){
    const s=i?1:-1;
    lamps[i].rotation.z=-s*(.63+(low?0:.15*sin(now*1.35)));
    hubs[i].rotation.z=s*angle;
    strand[i].color.setHex(i?pearl:color);
    // Faces remain readable through the nearer half of a swing.
    strand[i].opacity=z>.1?.98-.48*unit((y-.40)/.45):1
   }
   signals.begin();
   crowd(w,low,signals.bead);
   lines.place(ready,0,-.065,1.86,10.15,.052,.045);
   signals.shadow(0,.036,z,span,.31-.075*y);
   for(const d of [-1,1]){
    signals.shadow(axis*d,.029,0,.59,.78);
    for(let j=0;j<5;j++){
     const lamp=lit&&progress*5>=j||w.play.sudden;
     const light=lamp?color:0x4757a2;
     lines.place(light,axis*d,1.974+.112*j,-2.43,.517,.071,.053)
    }
    if(lit&&!low)for(let j=0;j<5;j++){
     const k=(progress+j/5)%1;
     signals.bead(j%2?pearl:sun,d*(4.33-.57*k),1.63+.64*k,.45,.079*(1-k))
    }
   }
   const n=w.b.length;
   for(let i=0;i<n;i++){
    const p=w.b[i];
    if(p.left)continue;
    const x=mark(n,i);
    if(p.tripped){
     signals.shadow(outX(n,i),benchY+.013,benchZ,.27,.27);
     if(p.beatCheers>0){
      const lights=min(4,p.beatCheers);
      for(let j=0;j<lights;j++)signals.bead(j%2?mint:gold,outX(n,i)+.115*(j-(lights-1)*.5),benchY+.022,benchZ+.23,.053)
     }
     continue
    }
    const c=p.win?gold:p.perfect?mint:p.clear?teal:lit?color:i===me?sun:pearl;
    const r=min(.88,.45*spacing(n));
    dots.place(ink,x,.010,0,r,.019,.76);
    dots.place(c,x,.025,0,r*.93,.014,.65);
    dots.place(p.rescue>=0&&now-p.rescue<.6?purple:0x155781,x,.035,0,r*.76,.012,.47);
    if(p.rescue>=0&&now-p.rescue<.52){
     const f=unit((now-p.rescue)/.52);
     for(let j=0;j<4;j++)signals.bead(mint,x+r*.76*cos(j*PI/2+f*2),.17+f,.36*sin(j*PI/2+f*2),.084*(1-f))
    }
    signals.shadow(x,.045,0,size(n)*(1.13-.28*hopLevel(p)),.64);
    // A short pair of shoe puffs confirms a successful takeoff even
    // before the shared referee settles the pass.
    const lift=unit((now-p.leap)/.24);
    if(!low&&p.clear&&lift>0&&lift<1)for(const side of [-1,1]){
     const scale=.21*r*(1-lift);
     signals.bead(p.perfect?mint:pearl,x+side*r*(.38+.54*lift),
      .075+.13*sin(PI*lift),.19,scale,.71*scale,scale)
    }
   if(p.perfect&&!low&&now>=p.leap&&now-p.leap<.41){
    const f=unit((now-p.leap)/.41);
    for(let j=0;j<5;j++){
     const a=TAU*j/5+.63*f;
     signals.bead(j%2?mint:sun,x+.85*r*cos(a),.12+.56*sin(f*PI),.33*sin(a),.09*(1-f))
    }
   }
   if(p.win&&!low)for(let j=0;j<7;j++){
     const u=(w.play.next-now+j/7)%1;
     signals.bead(j%2?gold:pearl,x+.56*sin(TAU*j/7),.12+u*2.37,.12+.51*cos(TAU*j/7),.06)
    }
   }
   signals.finish();
   for(const o of layers){
    o.visible=!!o.count;
    if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
   }
  }
 }
 // The cursor in the marquee stops on the player's actual takeoff.
 // At the TV it tracks the shared countdown all the way to contact.
 function hud(w,me,{ctx:c,project}){
  const a=w.play,state=read(w),self=w.b[me];
  const [x,y,u]=project(0,0,3.35),length=u*6.27,h=max(6,.185*u),left=x-length/2,right=x+length/2;
  const marker=state.star*length,active=state.lit,hero=state.perfect;
  const line=(from,to,thick,tint,dy=0)=>{
   c.beginPath();c.moveTo(from,y+dy);c.lineTo(to,y+dy);
   c.strokeStyle=css(tint);c.lineWidth=thick;c.stroke()
  };
  const star=(cx,cy,r,color)=>{
   c.fillStyle=css(color);c.beginPath();
   for(let i=0;i<10;i++){
    const t=i*PI/5-PI/2,d=i%2?r*.49:r;
    if(i)c.lineTo(cx+cos(t)*d,cy+sin(t)*d);
    else c.moveTo(cx+cos(t)*d,cy+sin(t)*d)
   }
   c.closePath();c.fill()
  };
  c.save();c.lineCap='round';
  // Highlight only the spectators who hit this pass. Use the front
  // of the bench so the cable, feet and shared timing rail stay clear.
  const fans=chorus(w);
  if(fans)for(const [i,p] of w.b.entries()){
   if(p.left||!p.tripped||p.cheerTurn!==fans.swing)continue;
   const [px,py]=project(outX(w.b.length,i),benchZ+.08,benchY-.06);
   const r=Math.max(4.5,.159*u);
   star(px,py,1.32*r,ink);star(px,py,r,me===i?mint:gold)
  }
  // Pin the local lane to the apron. This stays clear of the cable
  // and works even when a face is tucked behind a jumping neighbour.
  if(self&&!self.tripped&&!self.left){
   const [px,py]=project(mark(w.b.length,me),1.85,-.245);
   const r=max(5,u*.16);
   c.beginPath();c.moveTo(px-r,py+r*.48);c.lineTo(px,py-r*.48);c.lineTo(px+r,py+r*.48);
   c.lineJoin='round';c.strokeStyle=css(ink);c.lineWidth=.88*r;c.stroke();
   c.strokeStyle=css(self.perfect?mint:sun);c.lineWidth=.47*r;c.stroke()
  }
  if(self&&a.round<rounds&&!self.tripped&&!a.result&&a.turn+1<a.marks.length){
   const px=left-2*h;
   star(px,y,h*1.22,ink);
   star(px,y,h*.92,self.rescue<0?mint:0x555580)
  }
  line(left,right,2.62*h,ink,.25*h);
  line(left,right,2.45*h,a.sudden?purple:active?sun:0x5dc9fc);
  line(left,right,2.07*h,ink);
  if(a.result){
   const won=a.shared||a.winners.length;
   line(left,right,1.36*h,won?plum:0x3f2a62);
   for(let i=-3;i<=3;i++)star(x+i*h*2.54,y,(i===0?.89:.5)*h,won?sun:berry)
  }else{
   line(left,right,1.08*h,active?gold:0x33569c);
   // Before gold the handles converge on the star. The real takeoff
   // indicator still follows the entire official scoring interval.
   if(!active&&!state.after&&a.go-(w.visualT??w.t)<.5){
    const f=unit(1-(a.go-(w.visualT??w.t))/.5);
    for(const sign of [-1,1]){
     const start=sign<0?left:right;
     line(start,start-sign*f*length*.5,.76*h,pearl)
    }
   }
   c.fillStyle=css(hero?mint:active?teal:0x317b9d);
   c.fillRect(x-marker,y-.54*h,2*marker,1.08*h);
   for(const d of [-1,1]){
    c.fillStyle=css(pearl);c.fillRect(x+d*marker-.084*h,y-.68*h,.168*h,1.36*h);
    if(a.sudden)star(x+d*(length/2+2*h),y,1.1*h,active?mint:sun)
   }
   star(x,y,hero?1.64*h:1.32*h,ink);
   star(x,y,hero?1.32*h:1.06*h,hero?mint:sun);
   if(!state.after||self?.clear){
    const pos=self?.clear?unit((ms(self.leap)-ms(a.go))/(ms(a.end)-ms(a.go))):state.progress;
    const px=left+length*pos;
    c.fillStyle=css(ink);c.beginPath();
    c.moveTo(px,y+.06*h);c.lineTo(px+.91*h,y+1.72*h);c.lineTo(px-.91*h,y+1.72*h);c.fill();
    c.fillStyle=css(self?.perfect||!self?.clear&&hero?mint:pearl);c.beginPath();
    c.moveTo(px,y+.4*h);c.lineTo(px+.55*h,y+1.46*h);c.lineTo(px-.55*h,y+1.46*h);c.fill()
   }
  }
  c.restore()
 }
 // The same venue and projection in 2D. Draw the far span behind the
 // actors and the approaching span in front, softening as it passes faces.
 function canvasRope(c,w,project){
  const state=read(w),{y,z}=sweep(state),color=signal(state);
  const [x,py,u]=project(0,z,y);
  c.save();c.lineCap='round';
  const line=(w,c0)=>{
   c.lineWidth=u*w;c.strokeStyle=css(c0);
   c.beginPath();c.moveTo(x-u*span,py);c.lineTo(x+u*span,py);c.stroke()
  };
  if(z>.1)c.globalAlpha=.98-.48*unit((y-.40)/.45);
  line(.191,ink);line(.148,color);
  c.lineCap='butt';c.setLineDash([u*.107,u*.242]);line(.146,pearl);
  c.restore()
 }
 function foreground(c,w,project){
  if(sweep(read(w)).z>.01)canvasRope(c,w,project)
 }
 function fallback(c,w,project,me){
  const state=read(w),{y,z}=sweep(state),color=signal(state);
  const [,,u]=project(0,0,0);
  c.save();
  const plate=(color,x,y,z,width,h,d,turn=0)=>{
   const [px,py]=project(x,z,y);
   c.save();c.translate(px,py);
   if(turn)c.rotate(-turn);
   c.fillStyle=css(color);
   // Only the horizontal platform planes need their top face.
   const dy=d>1.4&&h<.13?abs(project(x,z+d/2,y)[1]-project(x,z-d/2,y)[1]):0;
   c.fillRect(-width*u/2,-(h*u+dy)/2,width*u,h*u+dy);
   c.restore()
  };
  const bulb=(color,x,y,z,w,h)=>{
   const [px,py]=project(x,z,y);
   c.fillStyle=css(color);c.beginPath();
   c.ellipse(px,py,w*u,h*u,0,0,TAU);c.fill()
  };
  const disk=(color,x,y,z,r,h)=>bulb(color,x,y,z,r,h*.53);
  const bar=(color,x,y,x2,y2,z,t)=>{
   c.strokeStyle=css(color);c.lineWidth=t*u;
   c.beginPath();c.moveTo(...project(x,z,y).slice(0,2));c.lineTo(...project(x2,z,y2).slice(0,2));c.stroke()
  };
  venue({plate,bulb,bar,disk});
  crowd(w,still(),bulb);
  plate(state.lit?color:teal,0,-.065,1.86,10.15,.052,.045);
  for(const d of [-1,1]){
   const x=axis*d;
   const [px,py]=project(x,0,height),[end,top]=project(d*span,z,y);
   c.strokeStyle=css(gold);c.lineWidth=u*.15;c.lineCap='round';
   c.beginPath();c.moveTo(px,py);c.bezierCurveTo(end+d*.20*u,py,end+d*.40*u,top,end,top);c.stroke();
   bulb(ink,x,height,.42,.212,.215);
   bulb(pearl,x,height,.48,.131,.134);
   bulb(ink,x,height,.51,.087,.089);
   for(let j=0;j<5;j++)plate(state.lit&&state.progress*5>=j||state.sudden?color:0x4757a2,x,1.974+.112*j,-2.43,.517,.071,.053)
  }
  const n=w.b.length;
  for(let i=0;i<n;i++){
   const p=w.b[i],x=mark(n,i);
   if(p.left||p.tripped)continue;
   const r=min(.88,.45*spacing(n));
   const lamp=p.win?gold:p.perfect?mint:p.clear?teal:state.lit?color:i===me?sun:pearl;
   bulb(ink,x,0,0,r,.13);
   bulb(lamp,x,0,0,r*.91,.105);
   bulb(0x165877,x,0,0,r*.69,.077)
  }
  c.globalAlpha=.32;
  bar(ink,-span,.024,span,.024,z,.082);
  c.restore();
  if(z<=.01)canvasRope(c,w,project)
 }
})();
