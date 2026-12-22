// Two tabletop arenas. The room, practice bots and local prediction share
// one fixed clock. Time samples below never consume a renderer's RNG.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{PI,cos,sin,min,max,hypot,abs}=Math;
 const clip=x=>F.clamp(x,0,1),ease=x=>clip(x)**2*(3-2*clip(x));
 const gold=0xffd546,mint=0x41ffd5,ink=0x271840,white=0xfffcdf;
 const dyes=[0xff288e,0x92dd1a,0xff8b14,0x228afa,0xb678ff,0x05cdaa,0xff4e4e,0x1275db,0xe6d10a,0x9834ff,0x35bb63,0xff63d4];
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
 function zip(w,p){
  if(w.t>=30)return;
  // A first tap with no steering should take the player into the action,
  // including seats that start facing the edge of the board.
  const heading=hypot(p.mx,p.mz)>.12?[p.mx,p.mz]:
   p.zip<0&&!p.score&&hypot(p.x,p.z)>1?[-p.x,-p.z]:[p.dx,p.dz];
  const l=hypot(...heading)||1;
  p.needleX=heading[0]/l;p.needleZ=heading[1]/l;
  p.zip=w.t;p.streak=0;p.wait=1.55;p.threadX=p.x;p.threadZ=p.z;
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
   const age=w.t-p.zip,dash=age<=.30;
   if(dash){
    // Use the same impulse on a phone, the shared screen and the server.
    p.x=F.clamp(p.threadX+p.needleX*age*11,-4.65,4.65);
    p.z=F.clamp(p.threadZ+p.needleZ*age*11,-3.4,3.4);
    p.vx=p.needleX*7;p.vz=p.needleZ*7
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
 // A small instanced brush for trim, stitches and switch rails. All
 // instances use world units. Animation just writes matrices and colors.
 function brush(root,A,name,shape,limit){
  const {T,mat}=A,node=new T.Object3D(),color=new T.Color();
  const mesh=new T.InstancedMesh(shape,mat(0xffffff,-1),limit);
  mesh.name=name;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count=0;root.add(mesh);
  function put(hex,x,y,z,sx,sy,sz,yaw=0){
   node.position.set(x,y,z);node.scale.set(sx,sy,sz);
   node.rotation.y=yaw;node.updateMatrix();
   mesh.setMatrixAt(mesh.count,node.matrix);
   mesh.setColorAt(mesh.count++,color.setHex(hex))
  }
  function line(c,p,q,y,width){
   const x=q.x-p.x,z=q.z-p.z;
   put(c,(p.x+q.x)/2,y,(p.z+q.z)/2,hypot(x,z)+.018,.032,width,-Math.atan2(z,x))
  }
  return {put,line,begin(){mesh.count=0},end(){
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }}
 }
 function tailorArt(root,A){
  const {deck,T,mat,group,mesh,oval,cyl,box,batchParts}=A;
  deck(root,0x24194a,0x7e1563,0x5dfae8);
  const trim=group(root);
  for(const side of [-1,1]){
   for(let k=-14;k<=14;k++)box(trim,0xffd6fa,k*.315,.031,3.78*side,.19,.015,.06);
   for(let k=-10;k<=10;k++)box(trim,0xffd6fa,4.96*side,.032,k*.32,.05,.015,.18);
   for(const end of [-1,1]){
    const x=side*4.85,z=end*3.71,color=dyes[(side+1)+(end+1)/2];
    mesh(trim,cyl,0x60327f,x,.12,z,.27,.16,.27);
    mesh(trim,cyl,color,x,.33,z,.218,.34,.218);
    for(let j=0;j<4;j++)mesh(trim,cyl,white,x,.21+j*.082,z,.219,.017,.219);
    mesh(trim,cyl,gold,x,.52,z,.27,.07,.27);
    mesh(trim,cyl,ink,x,.56,z,.102,.035,.102);
    oval(trim,white,x-.14,.57,z+.07,.055,.025,.075)
   }
  }
  batchParts(trim);
  const cloth=brush(root,A,'Patchwork',new T.BoxGeometry(),patches.length*3);
  const sparks=F.stageCues(root,A,58,168);
  const seams=brush(root,A,'Speed stitches',new T.BoxGeometry(),84);
  let last=[];
  return (w,_,me)=>{
   const a=w.play,t=w.visualT??w.t;
   if(last.some((owner,j)=>a.cloth[j]!==owner)||!last.length||last.viewer!==me){
    last=a.cloth.slice();last.viewer=me;cloth.begin();
    for(const [j,m] of patches.entries()){
     const i=a.cloth[j],dark=(j+Math.floor(j/cols))%2;
     const color=i<0?dark?0x46337e:0x392867:dyes[i];
     cloth.put(color,m.x,.023,m.z,.596,.036,.596);
     // The raised hem lights up along the top of every patch. A
     // double stitch marks the viewer's own color on a shared border.
     if(i>=0){
      if(i===me){
       for(const o of [-1,1])cloth.put(white,m.x,.051,m.z,.243,.012,.042,o*.785)
      }else{
       cloth.put(0xfff4d0,m.x,.048,m.z-.228,.31,.012,.033);
       cloth.put(ink,m.x,.049,m.z+.256,.38,.011,.023)
      }
     }
    }
    cloth.end()
   }
   seams.begin();sparks.begin();
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const tint=dyes[i],age=t-p.zip;
    sparks.shadow(p.x,.055,p.z,.4,.35);
    if(age<0||age>.52||sparks.reduced)continue;
    const start={x:p.threadX,z:p.threadZ};
    seams.line(white,start,p,.098,(1-age/.53)*.125);
    for(let j=0;j<8;j++){
     const u=(j+.5)/8,v=sin(u*PI),k=j%2?1:-1;
     const x=start.x+(p.x-start.x)*u+.34*k*p.needleZ;
     const z=start.z+(p.z-start.z)*u-.34*k*p.needleX;
     const r=.086*v*(1-age/.56);
     sparks.bead(j%3?tint:white,x,.18+.8*v*sin(age*PI/.52),z,r,r*1.53,r)
    }
   }
   seams.end();sparks.finish()
  }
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
 }
 function tailorHud(w,i,{ctx,project}){
  const c=F.courtCue(ctx,project);
  for(const [j,p] of w.b.entries()){
   if(p.left)continue;
   c.ring(p,.395);c.stroke(css(dyes[j]),.083,'#241433');
   if(i===j){c.ring(p,.477);c.stroke('#fffabb',.041)}
  }
 }
 F.add(58,{
  title:'Neon Tailors',kind:'solo',seconds:30,action:'Zip',
  short:'Run to dye the floor. Zip across rival patches to steal them!',
  lesson:()=>({goal:'Own the most patches when the bell rings!',
   how:'Run to color the cloth. Aim and tap Zip for a wide streak through rival patches.',
   points:'Each patch you still own is worth 1. Rivals can sew right over yours!'}),
  banner:w=>w.t>=30?'Time!':w.t>=25?'Last sweep!':'Paint over their colors!',
  hint:(w,i)=>!w.b[i]?'Most patches wins!':w.b[i].wait>0?'Keep painting!':'Aim and Zip to steal patches!',
  init:tailoring,step:sew,bot:stitchBot,skill:zip,
  pose(w,p,i,avatar,m,still){
   const age=(w.visualT??w.t)-p.zip;
   if(!still&&age>=0&&age<.37){
    const rush=sin(age/.37*PI);
    avatar.rotation.x+=rush*.42;avatar.rotation.z-=rush*p.needleX*.35;
    avatar.position.y+=rush*.24
   }
  },
  art:tailorArt,fallback:tailorFlat,hud:tailorHud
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
  const nx=min(6,n),line=Math.floor(i/nx),size=min(nx,n-line*nx);
  const x0=(i%nx-(size-1)/2)*min(1.69,9.12/nx),z0=n>6?1.84+line*1.28:2.46;
  const seat={x:x0,z:z0,y:.123,scale:n>6?.438:.535,grouped:true,yaw:0};
  if(!a.result||p.signal<0)return seat;
  const cols=n>9?4:n>4?3:2,slot=p.berth,rows=Math.ceil(n/cols);
  const col=cols===4?[1,2,0,3][slot%4]:cols===3?[1,0,2][slot%3]:slot%2;
  const row=Math.floor(slot/cols),x=track[p.signal]+(col-(cols-1)/2)*(cols===4?.695:cols===3?.905:1.22);
  const z=rows===3?1.42+row*.881:rows===2?1.75+row*1.19:2.32;
  const s=cols===4?.238:rows===3?.264:cols===3?.327:.392;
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
 function freightArt(root,A){
  const {T,group,box,oval,mat,mesh,cyl,deck,batchParts}=A;
  deck(root,0x222854,0x16428a,0x40e6de);
  const base=group(root);
  // Sleeper planks, scalloped depot doors, platform chevrons and lamps.
  for(const [i,x] of track.entries()){
   box(base,0x121739,x,.014,-1.58,1.29,.023,4.05);
   for(let k=0;k<14;k++)box(base,0x65476c,x,.043,-3.45+k*.28,1.05,.029,.116);
   box(base,0x131536,x,.22,-3.72,1.66,.5,.3);
   oval(base,0x286699,x,.48,-3.72,.83,.57,.17);
   oval(base,ink,x,.44,-3.53,.61,.48,.111);
   for(const sign of [-1,1]){
    box(base,0x2c547b,x+sign*.74,.28,-3.51,.138,.66,.41);
    oval(base,gold,x+sign*.74,.64,-3.51,.12,.12,.12);
    for(let k=0;k<5;k++)box(base,0x7894bd,x+sign*1.24,.039,1+k*.56,.073,.018,.23)
   }
   box(base,mat(i%2?0x60508f:0x54427f,-1),x,.015,2.16,3.03,.029,3.27);
   box(base,mat(doors[i],-1),x,.047,.86,2.96,.048,.51);
   for(const sign of [-1,1]){
    box(base,mat(doors[i],-1),x+sign*1.41,.045,2.32,.146,.041,2.56);
    for(let k=0;k<4;k++)box(base,mat(white,-1),x+sign*1.41,.079,1.39+k*.68,.095,.034,.136)
   }
   // Colored station trim, round clock and small night windows.
   for(const sign of [-1,1]){
    box(base,0x26264c,x+sign*1.06,.376,-3.64,.49,.81,.41);
    for(let n=0;n<3;n++)box(base,mat(n===2?gold:0xff9957,-1),x+sign*1.06,.202+n*.225,-3.428,.303,.107,.017);
    box(base,mat(doors[i],-1),x+sign*1.06,.856,-3.64,.62,.136,.5)
   }
   oval(base,mat(white,-1),x,1.03,-3.52,.193,.197,.098);
   box(base,ink,x,1.062,-3.425,.029,.127,.025);
   box(base,ink,x+.045,1.031,-3.423,.094,.028,.026)

   for(const sign of [-1,1])box(base,white,x+.27*sign,.055,3.56,.62,.015,.14).rotation.y=.45*sign;
   for(let n=0;n<=i;n++)box(base,gold,x+(n-i/2)*.33,.053,3.15,.18,.02,.13)
  }
  batchParts(base);
  const loco=group(root);loco.name='Night whistle';
  // A glazed mint boiler with a ghost face, brass band, glowing stack
  // and a low cowcatcher. The tender curves along the same route.
  box(loco,0x11294d,0,.22,0,.91,.21,1.15);
  box(loco,0x197899,0,.48,-.26,.77,.57,.55);
  box(loco,mat(mint,-1),0,.786,-.27,.94,.11,.69);
  for(const side of [-1,1]){
   box(loco,mat(gold,-1),side*.393,.53,-.25,.023,.29,.28);
   for(const z of [-.36,.23])mesh(loco,cyl,ink,.416*side,.17,z,.165,.12,.165).rotation.z=PI/2
  }
  mesh(loco,cyl,0x54edda,0,.43,.24,.34,.71,.34).rotation.x=PI/2;
  mesh(loco,cyl,gold,0,.43,.54,.366,.079,.366).rotation.x=PI/2;
  oval(loco,white,0,.43,.61,.294,.298,.12);
  for(const d of [-1,1])oval(loco,ink,d*.113,.48,.72,.046,.083,.031);
  oval(loco,ink,0,.332,.72,.052,.057,.024);
  mesh(loco,cyl,ink,0,.8,.26,.105,.19,.105);
  mesh(loco,cyl,gold,0,.94,.26,.17,.11,.17);
  oval(loco,mat(white,-1),0,1.013,.26,.115,.044,.115);
  for(let i=-2;i<=2;i++)box(loco,0xe56557,i*.161,.17,.63,.091,.147,.11);
  batchParts(loco);
  const tender=group(root);
  box(tender,0x1d2042,0,.18,0,.77,.22,.48);
  box(tender,0x03b5ce,0,.33,0,.73,.19,.46);
  for(const x of [-.22,0,.22])oval(tender,0xf4fdff,x,.45,0,.125,.13,.146);
  batchParts(tender);
  const railInk=brush(root,A,'Switch yard',new T.BoxGeometry(),230);
  const cues=F.stageCues(root,A,59,174);
  let last;
  return w=>{
   const a=w.play,t=w.visualT??w.t,path=route(a),u=progress(a,t),hide=dim(a,u);
   const key=a.swap.join();
   if(last!==key){
    last=key;railInk.begin();
    tracks(a,(p,q,bend,over,h)=>{
     const h0=over?.136:.084;
     railInk.line(ink,p,q,h0,.307);
     railInk.line(bend?gold:0xa3daff,p,q,h0+.02,.183);
     if(over&&h%2===0)railInk.line(white,p,q,h0+.038,.09)
    });
    railInk.end()
   }
   cues.begin();
   const head=engine(path,u),car=engine(path,u-.94),arrive=a.result;
   loco.visible=!hide;tender.visible=!hide&&u>1.13;
   loco.position.set(head.x,.132,head.z);
   loco.rotation.y=head.yaw;
   tender.position.set(car.x,.126,car.z);tender.rotation.y=car.yaw;
   if(!hide){
    cues.shadow(head.x,.15,head.z,.62,.54);
    if(!cues.reduced&&!arrive)for(let j=0;j<4;j++){
     const age=(j*.25+t*1.32)%1,r=.074+.118*age;
     cues.bead(j%2?0xcdeeff:0xfaffff,head.x+.15*sin(8*t+j),1.2+.57*age,head.z-.36*age,r,r,r)
    }
   }
   for(let j=0;j<3;j++){
    const side=track[j],won=arrive&&path[5]===j;
    const c=arrive?won?gold:0x817390:doors[j];
    for(const sign of [-1,1]){
     cues.bead(c,side+sign*1.24,.146,.64,.135,.125,.12);
     cues.bead(c,side+sign*.46,.13,3.49,.123,.07,.123)
    }
    if(won&&!cues.reduced)for(let n=0;n<19;n++){
     const f=clip((t-a.end-.25)/.97);
     cues.bead(n%3?gold:white,side+1.34*sin(n*3.68),.24+1.62*sin(PI*f)*(.65+.35*sin(n*8)),1.95+1.17*cos(n*4.7),.071,.107,.063)
    }
    if(hide){
     for(let n=0;n<6;n++){
      const flow=cues.reduced?0:.037*sin(t*4+n);
      const x=side+(n-2.5)*.44+flow;
      cues.bead(n%2?0x987ccf:0xb896ff,x,.29,-1.52+flow,.31,.18,.155)
     }
    }
   }
   for(let k=0;k<2;k++)if(a.swap[k]>=0){
    const x=track[a.swap[k]]+1.57,z=(zs[k*2+1]+zs[k*2+2])*.5;
    cues.bead(ink,x,.18,z,.184,.066,.184);
    cues.bead(gold,x,.236,z,.119,.061,.119)
   }
   for(const [i,p] of w.b.entries())if(!p.left){
    const seat=passenger(w,p,i);
    if(seat){
     const r=seat.scale*1.23;
     cues.bead(arrive?p.prize?gold:0xc4315c:p.signal>=0||p.reserved?mint:0x2b1a4c,seat.x,.085,seat.z,r,.065,r)
    }else cues.shadow(p.x,.067,p.z,.346,.27)
   }
   cues.finish()
  }
 }
 function freightFlat(ctx,w,project){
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
  const chosen=w.b[i]?.signal??-1;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [j,x] of track.entries()){
   const lit=chosen===j,win=a.result&&path[5]===j;
   c.box(x-1.5,.67,x+1.5,3.74);
   c.stroke(win?'#ffe760':a.result?'#625176':lit?'#fffcea':css(doors[j]),lit||win?.092:.058);
   const [tx,ty,k]=project(x,.86,.14);
   const word=win?(lit?'+'+w.b[i].prize:'ABOARD!'):names[j].toUpperCase()+(lit?' ✓':'');
   ctx.font='1000 '+max(9,k*.357)+'px system-ui';ctx.lineWidth=max(2,k*.062);ctx.strokeStyle='#210e40';
   ctx.fillStyle=win?'#fff776':'#fff';ctx.strokeText(word,tx,ty,k*2.62);ctx.fillText(word,tx,ty,k*2.62)
  }
  for(const [j,p] of w.b.entries()){
   const b=passenger(w,p,j);
   if(!b)continue;
   const [x,y,unit]=project(b.x,b.z+.061,0),me=i===j;
   const r=unit*(a.result?.18:me?.27:.224);
   ctx.beginPath();ctx.arc(x,y,r,0,2*PI);
   ctx.fillStyle=me?'#ffec79':'#1b1438';ctx.fill();
   ctx.lineWidth=max(1,unit*.041);
   ctx.strokeStyle=p.express===a.round?'#ffd92b':me?'#1b1438':p.signal<0&&!p.reserved?'#9e92bf':a.result&&!p.prize?'#fe6093':'#55ffb6';ctx.stroke();
   ctx.font='900 '+max(7,r*(me?.74:1.15))+'px system-ui';
   ctx.fillStyle=me?'#211038':'#fff';ctx.fillText(me?'YOU':String(j+1),x,y,r*1.74)
  }
  if(!dim(a,u))return;
  const [x,y,k]=project(track[a.depot],-3.13);
  ctx.font='900 '+max(14,k*.63)+'px system-ui';ctx.fillStyle='#e7ebff';ctx.fillText('?',x,y)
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
  pose(w,p,i,avatar,m,still){
   if(still)return;
   const a=w.play,t=w.visualT??w.t;
   if(a.result){
    const u=clip((t-a.end-.25)/.91);
    avatar.position.y+=p.prize?(p.prize>2?.69:.42)*abs(sin(2*PI*u)):0;
    avatar.rotation.z+=(p.prize?.31*sin(4*PI*u):.49*ease(u*4)*(i%2?1:-1))
   }else if(p.signal>=0)avatar.position.y+=.42*sin(PI*clip((t-p.checkIn)/.37))
  },
  scenePose:passenger,hint:trainHint,banner:stationBanner,art:freightArt,fallback:freightFlat,hud:yardHud
 });
})();
