// Two tabletop arenas. The room, practice bots and local prediction share
// one fixed clock. Time samples below never consume a renderer's RNG.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{PI,cos,sin,min,max,hypot,abs}=Math;
 const clip=x=>F.clamp(x,0,1),ease=x=>clip(x)**2*(3-2*clip(x));
 const gold=0xffd546,mint=0x41ffd5,ink=0x271840,white=0xfffcdf;
 // Same hue as each seat's name tag. Depth separates the near pairs.
 const dyes=[0xff288e,0x92dd1a,0xff8b14,0x228afa,0xb678ff,0x05cdaa,0xe8242f,0x0f3fc4,0xffe21a,0x6a18e0,0x0c8442,0xffb4ea];
 const css=n=>'#'+n.toString(16).padStart(6,'0');

 // Neon Tailors. The cloth itself is the scoreboard. Lift the needle
 // (stop moving) and a rival may sew right over your hem.
 const pitch=.61,cols=16,rows=12;
 const patches=Array.from({length:cols*rows},(_,j)=>({
  x:(j%cols-(cols-1)/2)*pitch,z:(Math.floor(j/cols)-(rows-1)/2)*pitch
 }));
 function tailoring(w){
  const a=w.play;
  a.seed=w.seed;a.cloth=patches.map(()=>-1);
  w.b.forEach(p=>Object.assign(p,{started:false,zip:-2,threadX:p.x,threadZ:p.z,streak:0,steals:0}))
 }
 // One tick of crouch, a burst, then a hard stop on the needle. It covers
 // the same ground in the same time as a constant-speed dash.
 const zipTime=.30,zipReach=3.3;
 function stitch(age){
  const u=clip(age/zipTime);
  return zipReach*(u<1/6?.36*u:.06+.94*(1-((1-u)*1.2)**2))
 }
 function zip(w,p){
  if(w.t>=30)return;
  // A first tap with no steering should take the player into the action,
  // including seats that start facing the edge of the board.
  const heading=hypot(p.mx,p.mz)>.12?[p.mx,p.mz]:
   p.zip<0&&!p.score&&hypot(p.x,p.z)>1?[-p.x,-p.z]:[p.dx,p.dz];
  const l=hypot(...heading)||1;
  p.needleX=heading[0]/l;p.needleZ=heading[1]/l;
  p.zip=w.t;p.streak=0;p.wait=w.t>=25?1.1:1.55;p.threadX=p.x;p.threadZ=p.z;
  F.fx(w,p,'dash')
 }
 function sew(w){
  const a=w.play;
  if(a.closed)return;
  F.separate(w,.51);
  const claims=[];
  for(const [i,p] of w.b.entries()){
   p.score=0;
   if(p.left||!p.started)continue;
   const age=w.t-p.zip,dash=age<=zipTime;
   if(dash){
    // Use the same impulse on a phone, the shared screen and the server.
    const run=stitch(age),carry=age>zipTime-.03?1.2:7;
    p.x=F.clamp(p.threadX+p.needleX*run,-4.65,4.65);
    p.z=F.clamp(p.threadZ+p.needleZ*run,-3.4,3.4);
    p.vx=p.needleX*carry;p.vz=p.needleZ*carry
   }else if(w.at-p.press>=760||hypot(p.mx,p.mz)<.10)continue;
   // Only the nearest few patches need testing. A simultaneous arrival
   // uses nearest feet, then rotating priority for an exact tie.
   const r=dash?.82:.47,x0=(cols-1)/2+p.x/pitch,z0=(rows-1)/2+p.z/pitch;
   for(let z=max(0,Math.ceil(z0-r/pitch));z<=min(rows-1,z0+r/pitch);z++){
    for(let x=max(0,Math.ceil(x0-r/pitch));x<=min(cols-1,x0+r/pitch);x++){
     const j=z*cols+x,d=((x0-x)**2+(z0-z)**2)*pitch*pitch;
     if(d>r*r)continue;
     const cost=d-(dash?.33:0)+1e-9*((i+j+Math.floor(w.t*10))%w.b.length);
     if(!claims[j]||cost<claims[j].cost)claims[j]={i,cost}
    }
   }
  }
  for(let j=0;j<a.cloth.length;j++){
   const former=a.cloth[j],next=claims[j]?.i??(w.b[former]?.left?-1:former);
   a.cloth[j]=next;
   if(next<0)continue;
   const p=w.b[next];p.score++;
   if(former>=0&&former!==next){
    p.steals++;
    if(w.t-p.zip<.31&&++p.streak===4)F.say(w,p,'Swiped!',.43)
   }
  }
  if(w.t>=30)a.closed=true
 }
 function stitchBot(w,p,i){
  const t=w.t,a=w.play;
  if(a.closed)return [0,0,false];
  // Commit to a pass before turning again. Bots plan with imperfect
  // timing instead of picking the single best cell every frame.
  if(p.turnAt==null||p.turnAt<=t){
   const k=a.seed+i*111+Math.floor(t*7),rand=j=>F.rand(k+j*43);
   let high=-Infinity;
   for(let j=0;j<10;j++){
    const index=Math.floor(rand(j)*patches.length),q=patches[index],d=F.len(p,q);
    const merit=(a.cloth[index]===i?-3:a.cloth[index]===-1?0:1.5)-abs(d-3.4);
    if(merit>high){high=merit;p.aim=index}
   }
   p.turnAt=t+.58+rand(11)*.46;p.useZip=rand(12)<.39
  }
  const q=patches[p.aim],go=p.useZip&&F.len(p,q)>2.3;
  if(go)p.useZip=false;
  return [(q.x-p.x)*.65,(q.z-p.z)*.65,go]
 }
 function tailorFlat(ctx,w,project,me){
  const c=F.courtCue(ctx,project);
  for(const [j,{x,z}] of patches.entries()){
   const i=w.play.cloth[j],dark=(j+Math.floor(j/cols))%2;
   c.box(x-.294,z-.294,x+.294,z+.294);
   ctx.fillStyle=i<0?dark?'#46337e':'#392867':css(dyes[i]);ctx.fill();
   if(i>=0){
    ctx.beginPath();
    if(i===me){
     for(const s of [-1,1]){c.line(x-.094,z+s*.094,true);c.line(x+.094,z-s*.094)}
    }else{c.line(x-.163,z-.22,true);c.line(x+.163,z-.22)}
    c.stroke('#fff5e6',.03,null,0)
   }
  }
  // Without WebGL the floor marks tie each player to a dye.
  for(const [j,p] of w.b.entries()){
   if(p.left)continue;
   c.ring(p,.395);c.stroke(css(dyes[j]),.083,'#241433');
   if(me===j){c.ring(p,.477);c.stroke('#fffabb',.041)}
  }
 }
 // The cloth, the bobbins and the crown carry the score in the 3D view.
 // Leave the picture clean instead of printing a second set of rings.
 function tailorHud(){}
 F.add(58,{
  title:'Neon Tailors',kind:'solo',seconds:30,action:'Zip',
  short:'Run to dye the floor. Zip across rival patches to steal them!',
  lesson:()=>({goal:'Own the most patches when the bell rings!',
   how:'Run to color the cloth. Aim and tap Zip for a wide streak through rival patches.',
   points:'Each patch you still own is worth 1. Rivals can sew right over yours!'}),
  banner:w=>w.t>=30?'Time!':w.t>=25?'Last sweep! Fast zips!':'Paint over their colors!',
  hint:(w,i)=>!w.b[i]?'Most patches wins!':w.b[i].wait>0?'Keep painting!':'Aim and Zip to steal patches!',
  // Feet plant for a moment where the needle lands, then spring away.
  speed(w,p){const rest=w.t-p.zip-zipTime;return rest>0&&rest<.16?2.6:5},
  init:tailoring,step:sew,bot:stitchBot,skill:zip,
  dyes,stitch,fallback:tailorFlat,hud:tailorHud
 });
 // Ghost Freight. A tap reserves a ticket, then all tickets are revealed
 // together. The colored doors match the three buttons on the phone.
 const doors=[0xff386a,0x8a5bff,0x169ef5],names=['Left','Middle','Right'];
 const lengths=[5.5,5.2,5,4.9,4.8,4.6];
 const track=[-3.14,0,3.14],zs=[-3.4,-2.89,-1.82,-1.42,-.34,.38];
 function rail(a,i,j){
  const k=j===1?a.swap[0]:j===3?a.swap[1]:-1;
  return k<0?i:i===k?i+1:i===k+1?i-1:i
 }
 function route(a){
  const path=[a.depot];
  for(let j=0;j<5;j++)path.push(rail(a,path[j],j));
  return path
 }
 function dispatch(w){
  const a=w.play;
  a.round=(a.round||0)+1;
  const rand=i=>F.rand(a.seed+a.round*233+i*47);
  a.depot=Math.floor(rand(1)*3);
  a.swap=[-1,-1];
  if(a.round===2)a.swap[0]=a.depot===1?Number(rand(2)>.5):a.depot===0?0:1;
  if(a.round>=3){
   a.swap[0]=Number(rand(3)>.5);
   a.swap[1]=Number(rand(4)>.5);
   if(a.round>=5&&rand(5)<.34)a.swap[0]=-1
  }
  a.start=w.t;a.next=+(w.t+lengths[a.round-1]).toFixed(2);
  a.end=+(a.next-1.25).toFixed(2);a.go=a.start;
  a.result=false;a.arrivals=0;
  for(const p of w.b){
   p.checkIn=0;p.signal=-1;p.berth=-1;p.prize=0;p.pose=0;p.wait=0;p.hit=0;p.tag='';
   p.flashUntil=0;p.mx=p.mz=p.vx=p.vz=0
  }
 }
 function yard(w){
  w.play.seed=w.seed;
  w.b.forEach((p,i)=>{
   p.started=false;p.express=0;p.x=track[i%3];p.z=1.12+Math.floor(i/3)*.68;
   p.dx=0;p.dz=1
  });
  dispatch(w)
 }
 const progress=(a,t)=>clip((t-a.start-.2)/(a.end-a.start-.2))*5;
 function engine(path,progress){
  const u=F.clamp(progress,0,5),j=min(4,Math.floor(u)),v=u-j;
  const x=track[path[j]],dx=track[path[j+1]]-x,dz=zs[j+1]-zs[j];
  return {x:x+dx*ease(v),z:zs[j]+dz*v,yaw:Math.atan2(dx*6*v*(1-v),dz)}
 }
 const dim=(a,u)=>!a.result&&a.round>=3&&u>=[0,0,0,3.10,2.24,1.40,.96][a.round];
 const green=(a,t)=>!a.result&&t>=a.go&&t<a.end;
 // Change platforms freely until the doors close. A second deliberate
 // tap on the same choice spends the single Express ticket for this
 // train. Replay only that seat's reservation on reordered delivery.
 // Neither the ticket's value nor a tie depends on who tapped first.
 const reservation={
  active:w=>!w.play.result,
  fields:['signal','checkIn','berth','express','pose','flash','flashUntil','tag']
 };
 const fare=(a,p)=>2+(p?.express===a.round?a.round:0);
 function pinSignal(w,p,i,pressed,delivery,button){
  const a=w.play;
  p.wait=0;
  const t=pressed==null?w.t:pressed*.001;
  if(!green(a,t))return;
  // Keyboard, thumb, and remote prediction use identical choices.
  const lane=button===1||button===2?button:p.mz<-.5?1:p.mx>.5?2:0;
  if(p.signal===lane){
   if(!p.express&&Math.round((t-p.checkIn)*1000)>=100){
    p.express=a.round;
    F.say(w,p,'Express!',.55)
   }
   return
  }
  p.signal=lane;
  p.checkIn=t;p.dx=0;p.dz=1;p.berth=0;
  while(w.b.some(q=>q!==p&&!q.left&&q.signal===p.signal&&q.berth===p.berth))p.berth++;
  p.pose=1;p.vx=p.vz=0;F.say(w,p,'Ready!',.4)
 }
 function deliver(w){
  const a=w.play;
  if(a.result){
   if(w.t>=a.next&&a.round<6)dispatch(w);
   return
  }
  // Allow an in-flight choice made before the doors closed to arrive.
  if(w.t<a.next-1)return;
  a.result=true;
  const correct=route(a)[5],berths=[0,0,0];
  for(const p of w.b){
   if(p.left||!p.started)continue;
   // A last-second switch can leave a gap. Repack the final riders
   // before the joint reveal to avoid empty slots and replay collisions.
   if(p.signal>=0)p.berth=berths[p.signal]++;
   const hit=p.signal===correct;
   p.prize=hit?fare(a,p):0;
   if(hit){
    a.arrivals++;p.score+=p.prize;p.pose=1;F.say(w,p,'+'+p.prize,.86)
   }else{
    p.pose=0;p.hit=.94;F.say(w,p,p.signal<0?'Too slow!':'Missed!',.56)
   }
  }
 }
 function freightBot(w,p,i){
  const a=w.play,delay=F.rand(a.seed+41*i+a.round*89);
  if(!green(a,w.t))return [0,0,false];
  if(p.signal>=0){
   // Some riders take a smaller early bonus. Others save it for the fog.
   const gamble=2+Math.floor(5*F.rand(a.seed+13*i+1337));
   if(p.express||a.round<gamble||w.t<p.checkIn+.24)return [0,0,false];
   return [p.signal-1,p.signal===1?-1:0,true,p.signal]
  }
  if(w.t<a.start+1.16+1.7*delay)return [0,0,false];
  const error=F.rand(a.seed+31*i+a.round*71);
  const lane=(route(a)[5]+(error<[0,0,.14,.25,.34,.43,.48][a.round]?1+(i%2):0))%3;
  return [lane-1,lane===1?-1:0,true,lane]
 }
 // Until the train arrives, the waiting crowd never reveals the leading
 // player's guess. The private button row is the receipt for each pick.
 function passenger(w,p,i){
  if(p.left)return null;
  const a=w.play,n=w.b.length;
  // The crowd queues on the concourse. The carriages stay empty, so
  // every leap at the reveal is news.
  // Two staggered rows keep every face in a full room uncovered.
  const nx=n>6?Math.ceil(n/2):n,line=Math.floor(i/nx),size=min(nx,n-line*nx),gap=min(1.69,8.9/nx);
  const x0=(i%nx-(size-1)/2+(n>6?(line-.5)*(size===nx?.5:0):0))*gap,z0=n>6?3.86+line*.82:4.05;
  const seat={x:x0,z:z0,y:.123,scale:n>6?.4:.5,grouped:true,yaw:0};
  if(!a.result||p.signal<0)return seat;
  const cols=n>9?4:n>4?3:2,slot=p.berth,rows=Math.ceil(n/cols);
  const col=cols===4?[1,2,0,3][slot%4]:cols===3?[1,0,2][slot%3]:slot%2;
  const row=Math.floor(slot/cols),x=track[p.signal]+(col-(cols-1)/2)*(cols===4?.695:cols===3?.905:1.22);
  const z=rows===3?1.38+row*.87:rows===2?1.75+row*1.19:2.32;
  const s=cols===4?.325:rows===3?.35:cols===3?.4:.47;
  return {x,y:.13,z,scale:s,grouped:true,yaw:0}
 }
 function trainHint(w,i){
  const a=w.play,p=w.b[i];
  const express=p?.express===a.round;
  if(a.result){
   if(express)return p.prize?'Express! +'+p.prize:'Express missed!';
   return p?.prize?'Aboard! +'+p.prize:names[route(a)[5]]+' · '+a.arrivals+' aboard!'
  }
  if((w.visualT??w.t)>=a.end)return 'Doors closed!';
  if(p?.signal>=0){
   if(express)return names[p.signal]+' Express · +'+fare(a,p)+' if right!';
   return p.express?names[p.signal]+' · Tap to switch':'Switch or tap '+names[p.signal]+' again for +'+a.round+'!'
  }
  if(a.round===6&&p&&!p.express)return 'Last chance to use Express!';
  return a.round===1?'Tap where the train will stop!':a.round===2?'Follow the gold X!':'Watch the rails through the fog!'
 }
 function stationBanner(w){
  const a=w.play,t=w.visualT??w.t;
  const call=a.result?names[route(a)[5]]+' arrives!':t>=a.end?'Doors closed!':t>a.end-1?'Last call!':a.round>=3?'Ghost train!':'Pick a platform!';
  return a.round+'/6 · '+call
 }
 // Draw three smooth, physically connected routes. A dashed white seam
 // distinguishes the elevated route in a crossing without relying on hue.
 function tracks(a,paint){
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
   const k=rail(a,i,j),bend=i!==k,n=bend?9:1;
   for(let h=0;h<n;h++){
    const pt=u=>({x:track[i]+(track[k]-track[i])*ease(u),z:zs[j]+(zs[j+1]-zs[j])*u});
    paint(pt(h/n),pt((h+1)/n),bend,i<k,h)
   }
  }
 }
 function freightFlat(ctx,w,project,me=-1){
  const a=w.play,t=w.visualT??w.t,path=route(a),u=progress(a,t),c=F.courtCue(ctx,project);
  c.box(-5,-3.84,5,3.84);ctx.fillStyle='#141632';ctx.fill();
  for(const [j,x] of track.entries()){
   c.ring({x,z:-3.21},.64);ctx.fillStyle='#170c39';ctx.fill();c.stroke('#8172b9',.092);
   for(let d=0;d<13;d++){
    c.box(x-.42,-3.06+d*.28,x+.42,-2.94+d*.28);
    ctx.fillStyle='#524576';ctx.fill()
   }
   c.box(x-1.49,.66,x+1.49,3.74);ctx.fillStyle='#433767';ctx.fill();
   c.box(x-1.48,.67,x+1.48,1.15);ctx.fillStyle=css(doors[j]);ctx.fill();
   for(const sign of [-1,1]){
    c.box(x+1.32*sign,1.24,x+1.45*sign,3.62);ctx.fillStyle=css(doors[j]);ctx.fill()
   }
  }
  tracks(a,(p,q,bend)=>{
   ctx.beginPath();c.line(p.x,p.z,true);c.line(q.x,q.z);
   c.stroke(bend?'#ffd65a':'#b2e8ff',.15)
  });
  for(const [j,x] of track.entries()){
   const win=a.result&&path[5]===j,lit=w.b[me]?.signal===j;
   c.box(x-1.5,.67,x+1.5,3.4);
   c.stroke(win?'#ffe760':a.result?'#625176':lit?'#fffcea':css(doors[j]),lit||win?.092:.058)
  }
  if(dim(a,u)){
   for(let i=0;i<12;i++){
    c.ring({x:-4.48+i*.8,z:-1.55+.15*sin(i)},.45);
    ctx.fillStyle='#baa1ff48';ctx.fill()
   }
   return
  }
  const h=engine(path,u);
  const [x,y,scale]=project(h.x,h.z);
  // Sidecar and front headlight use the same yaw as the spatial train.
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.rotate(-h.yaw);
  ctx.fillStyle='#20204f';ctx.fillRect(-.51,-.56,1.02,1.05);
  ctx.fillStyle='#179fbd';ctx.fillRect(-.38,-.44,.76,.88);
  ctx.fillStyle='#ffe56c';ctx.fillRect(-.42,-.35,.84,.16);
  ctx.fillStyle='#6cf0e2';ctx.fillRect(-.52,-.62,1.04,.18);
  for(const s of [-1,1]){
   ctx.fillStyle='#ffc856';ctx.fillRect(.4*s-.065,.42,.13,.13)
  }
  for(const [dx,dy,r,color] of [[0,.17,.402,'#ffdf65'],[0,.17,.328,'#e8fffd'],[-.118,.15,.07,'#211342'],[.118,.15,.07,'#211342'],[0,.307,.061,'#211342']]){
   ctx.beginPath();ctx.arc(dx,dy,r,0,2*PI);ctx.fillStyle=color;ctx.fill()
  }
  ctx.restore()
 }
 function yardHud(w,i,{ctx,project}){
  const a=w.play,t=w.visualT??w.t,path=route(a),u=progress(a,t),c=F.courtCue(ctx,project);
  const chosen=w.b[i]?.signal??-1,
   // Numbers wait while the crowd is in the air.
   forming=a.round>1&&!a.result&&t-a.start<.32,leaping=a.result&&t<a.next-.78;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [j,x] of track.entries()){
   const lit=chosen===j,win=a.result&&path[5]===j;
   // Painted on the empty deck, then on the concourse the crowd just left.
   const [tx,ty,k]=project(x,a.result?4.05:1.6,.14);
   const word=win?(lit?'+'+w.b[i].prize:'ABOARD!'):names[j].toUpperCase()+(lit&&!a.result?' ✓':'');
   ctx.globalAlpha=forming?0:a.result&&!win?.5:1;
   ctx.font='1000 '+max(10,k*(win?.56:.44))+'px system-ui';ctx.lineWidth=max(3,k*.1);ctx.lineJoin='round';ctx.strokeStyle='#1a0f3c';
   ctx.fillStyle=win?'#ffe760':lit?'#7dffe8':'#fff';ctx.strokeText(word,tx,ty,k*2.62);ctx.fillText(word,tx,ty,k*2.62);
   ctx.globalAlpha=1
  }
  // Seat numbers sit at the feet. Ready and Express are public knowledge;
  // the lane behind a ready ticket is not.
  if(!forming&&!leaping)for(const [j,p] of w.b.entries()){
   const b=passenger(w,p,j);
   if(!b)continue;
   const me=i===j,[x,y,unit]=project(b.x,b.z+.34*b.scale/.5,b.y),r=max(7,unit*(a.result?.15:.19));
   ctx.beginPath();ctx.arc(x,y,r,0,2*PI);
   ctx.fillStyle=me?'#ffec79':'#1b1438';ctx.fill();ctx.lineWidth=max(1.5,unit*.045);
   ctx.strokeStyle=p.express===a.round?'#ffd92b':a.result?p.prize?'#55ffb6':'#fe6093':p.signal<0&&!p.reserved?'#8d83b5':'#55ffb6';ctx.stroke();
   ctx.font='900 '+max(7,r*(me?.74:1.15))+'px system-ui';
   ctx.fillStyle=me?'#211038':'#fff';ctx.fillText(me?'YOU':String(j+1),x,y,r*1.74)
  }
  if(!dim(a,u))return;
  const [x,y,k]=project(track[a.depot],-3.13);
  ctx.font='1000 '+max(17,k*.72)+'px system-ui';ctx.lineWidth=max(4,k*.14);ctx.lineJoin='round';ctx.strokeStyle='#1a0f3c';
  ctx.fillStyle='#7dffe8';ctx.strokeText('?',x,y);ctx.fillText('?',x,y)
 }
 F.add(59,{
  title:'Ghost Freight',kind:'solo',seconds:30,action:'Choose',controls:names,
  short:'Watch the ghost train. Tap Left, Middle or Right to board it!',
  lesson:()=>({goal:'Follow the ghost train and pick its platform!',
   how:'Tap Left, Middle or Right. Switch until the doors close. Tap your choice twice for Express!',
   points:'Each catch pays 2. One Express ticket adds the train number (+1 to +6). Miss and it’s gone!'}),
  labels(w,i){
   const a=w.play,p=w.b[i];
   return names.map((v,j)=>{
    if(a.result&&j===route(a)[5])return p?.prize?'+'+p.prize+'!':v+'!';
    if(p?.signal!==j)return v;
    if(a.result)return 'Missed';
    return p.express===a.round?'★ +'+fare(a,p)+' ✓':v+' ✓'
   })
  },
  speed:()=>0,init:yard,step:deliver,skill:pinSignal,tapReplay:reservation,bot:freightBot,route,
  scenePose:passenger,hint:trainHint,banner:stationBanner,yard:{track,zs,progress,engine,dim,tracks},fallback:freightFlat,hud:yardHud
 });
})();
