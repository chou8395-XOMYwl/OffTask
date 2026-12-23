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
 const track=[-3.14,0,3.14],zs=[-3.12,-2.69,-1.68,-1.32,-.38,-.14];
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
  const previous=a.swap?route(a)[5]:-1;
  a.depot=Math.floor(rand(1)*3);
  a.swap=[-1,-1];
  if(a.round===2)a.swap[0]=a.depot===1?Number(rand(2)>.5):a.depot===0?0:1;
  if(a.round>=3){
   a.swap[0]=Number(rand(3)>.5);
   a.swap[1]=Number(rand(4)>.5);
   if(a.round>=5&&rand(5)<.34)a.swap[0]=-1
  }
  // After the introductory straight and first crossing, avoid three
  // identical answers in a row. The switch sequence is a permutation.
  if(previous>=0&&previous===a.previous&&route(a)[5]===previous)
   a.depot=(a.depot+(rand(6)<.5?1:2))%3;
  a.previous=previous;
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
 // Reveal the last turn at least 850 ms before the doors close, even
 // on the fastest train. The engine rests at the platform for .30s.
 const progress=(a,t)=>clip((t-a.start-.15)/(a.end-a.start-.45))*5;
 function engine(path,progress){
  const u=F.clamp(progress,0,5),j=min(4,Math.floor(u)),v=u-j;
  const x=track[path[j]],dx=track[path[j+1]]-x,dz=zs[j+1]-zs[j];
  return {x:x+dx*ease(v),z:zs[j]+dz*v,yaw:Math.atan2(dx*6*v*(1-v),dz)}
 }
 const green=(a,t)=>!a.result&&t>=a.go&&t<a.end;
 // The bonus is automatic. Score the last *change* before the closing
 // bell, using synchronized input times, never the order of arrival.
 // Keep the old seat field order for v189 replay windows still in flight.
 const reservation={
  active:w=>!w.play.result,
  fields:['signal','checkIn','berth','express','pose','flash','flashUntil','tag']
 };
 const halfway=a=>(a.start+a.end)/2;
 const early=(a,p)=>p.signal>=0&&p.checkIn<halfway(a);
 const fare=(a,p)=>early(a,p)?3:2;
 // The phone uses the exact same projection for targets as the board
 // labels. Split the tiny seams at the halfway point between platforms.
 function platformAt(w,project,x,y){
  if(!green(w.play,w.visualT??w.t)||!Number.isFinite(x+y))return -1;
  const [cx,top,k]=project(0,.54,.14),bottom=project(0,3.81,.14)[1];
  if(!(k>0)||y<top||y>bottom||abs(x-cx)>4.78*k)return -1;
  return x<cx-1.57*k?0:x>cx+1.57*k?2:1
 }
 function pinSignal(w,p,i,pressed,delivery,button){
  const a=w.play;
  p.wait=0;
  const t=pressed==null?w.t:pressed*.001;
  if(!green(a,t))return;
  // Keyboard, thumb, and remote prediction use identical choices.
  const lane=button===1||button===2?button:p.mz<-.5?1:p.mx>.5?2:0;
  // Repeated taps on the same platform keep the first timestamp.
  if(p.signal===lane)return;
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
  if(p.signal>=0||w.t<a.start+1.16+1.7*delay)return [0,0,false];
  const error=F.rand(a.seed+31*i+a.round*71);
  const lane=(route(a)[5]+(error<[0,0,.09,.15,.19,.23,.27][a.round]?1+(i%2):0))%3;
  return [lane-1,lane===1?-1:0,true,lane]
 }
 // Until the train arrives, the waiting crowd never reveals the leading
 // player's guess. The private button row is the receipt for each pick.
 function passenger(w,p,i){
  if(p.left)return null;
  const a=w.play,n=w.b.length;
  const nx=min(6,n),line=Math.floor(i/nx),size=min(nx,n-line*nx);
  const x0=(i%nx-(size-1)/2)*min(1.69,9.12/nx),z0=n>6?2.31+line*1.01:2.81;
  const seat={x:x0,z:z0,y:.123,scale:n>6?.397:.535,grouped:true,yaw:0};
  if(!a.result)return seat;
  // Keep late riders together in the front row. Leaving them in their
  // waiting spots can obscure the people who picked that platform.
  let missed=0,slotIdle=0;
  for(let j=0;j<n;j++)if(!w.b[j].left&&w.b[j].signal<0){
   missed++;if(j<i)slotIdle++
  }
  if(p.signal<0){
   const x=(slotIdle-(missed-1)/2)*min(1.28,9.18/max(1,missed));
   return {...seat,x,z:3.43,scale:.25}
  }
  const cols=n>9?4:n>4?3:2,slot=p.berth,rows=Math.ceil(n/cols);
  const col=cols===4?[1,2,0,3][slot%4]:cols===3?[1,0,2][slot%3]:slot%2;
  const row=Math.floor(slot/cols),x=track[p.signal]+(col-(cols-1)/2)*(cols===4?.695:cols===3?.905:1.22);
  if(missed)return {x,y:.13,z:1.69+row*.57,scale:.207,grouped:true,yaw:0};
  const z=rows===3?1.81+row*.715:rows===2?2.02+row*1.08:2.65;
  const s=cols===4?.238:rows===3?.264:cols===3?.327:.392;
  return {x,y:.13,z,scale:s,grouped:true,yaw:0}
 }
 function trainHint(w,i){
  const a=w.play,p=w.b[i],t=w.visualT??w.t;
  if(a.result){
   const name=names[route(a)[5]];
   if(!p)return name+' · '+a.arrivals+' aboard!';
   if(p.prize)return name+(p.prize===3?' · Early! +3':' · Aboard! +'+p.prize);
   return p.signal<0?'Too slow! Train went '+name:'Picked '+names[p.signal]+' · Train went '+name
  }
  if(t>=a.end)return 'Doors closed!';
  if(p?.signal>=0)return names[p.signal]+' ✓ · '+(early(a,p)?'Early +1 if right':'Tap to switch');
  return a.round===1?'Tap where the train will stop!':'Follow the train · Tap its platform!'
 }
 function stationBanner(w){
  const a=w.play,t=w.visualT??w.t,label=a.round+'/6 · ';
  if(a.result)return label+names[route(a)[5]]+' arrives!';
  if(t>=a.end)return label+'Doors closed!';
  const bonus=t<halfway(a),left=(bonus?halfway(a):a.end)-t;
  return label+(bonus?'Early +1 · ':'Doors close in ')+(Math.ceil(left*10)/10).toFixed(1)+'s'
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
 // Light only the actual route, tracking the train through each turn.
 // A small headlight leads the nose. Gray side tracks never turn gold.
 function lightRail(path,u,paint){
  const end=min(5,u+.38);
  let p=engine(path,0);
  for(let j=0;j<5&&j<end;j++){
   const n=path[j]===path[j+1]?1:9;
   for(let h=0;h<n&&j+h/n<end;h++){
    const q=engine(path,min(end,j+(h+1)/n));
    paint(p,q);p=q
   }
  }
 }
 function freightArt(root,A){
  const {T,group,box,oval,mat,mesh,cyl,deck,batchParts}=A;
  deck(root,0x222854,0x16428a,0x40e6de);
  // Keep the whole queue on one unmarked concourse until the reveal.
  // A split floor under a waiting rider looks like a different selection.
  const base=group(root),concourse=group(root),platforms=group(root);
  concourse.name='Waiting area';platforms.name='Boarding platforms';
  box(concourse,mat(0x37325d,-1),0,.021,2.66,9.36,.04,2.28);
  box(concourse,mat(0x77709b,-1),0,.05,1.58,9.3,.035,.052);
  for(const [i,x] of track.entries())box(concourse,mat(doors[i],-1),x,.043,1.27,2.96,.054,.37);
  batchParts(concourse);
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
    for(let k=0;k<5;k++)box(platforms,0x7894bd,x+sign*1.24,.039,1+k*.56,.073,.018,.23)
   }
   box(platforms,mat(i%2?0x60508f:0x54427f,-1),x,.015,2.16,3.03,.029,3.27);
   box(base,mat(doors[i],-1),x,.047,.89,2.96,.048,.67);
   for(const sign of [-1,1]){
    box(platforms,mat(doors[i],-1),x+sign*1.41,.045,2.32,.146,.041,2.56);
    for(let k=0;k<4;k++)box(platforms,mat(white,-1),x+sign*1.41,.079,1.39+k*.68,.095,.034,.136)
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

   for(const sign of [-1,1])box(platforms,white,x+.27*sign,.055,3.56,.62,.015,.14).rotation.y=.45*sign;
   for(let n=0;n<=i;n++)box(platforms,gold,x+(n-i/2)*.33,.053,3.15,.18,.02,.13)
  }
  batchParts(platforms);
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
  batchParts(loco);loco.scale.setScalar(1.14);
  const tender=group(root);
  box(tender,0x1d2042,0,.18,0,.77,.22,.48);
  box(tender,0x03b5ce,0,.33,0,.73,.19,.46);
  for(const x of [-.22,0,.22])oval(tender,0xf4fdff,x,.45,0,.125,.13,.146);
  batchParts(tender);
  const railInk=brush(root,A,'Switch yard',new T.BoxGeometry(),230);
  const lit=brush(root,A,'Headlight',new T.BoxGeometry(),48);
  const cues=F.stageCues(root,A,59,174);
  let last;
  return w=>{
   const a=w.play,t=w.visualT??w.t,path=route(a),u=progress(a,t);
   concourse.visible=!a.result;platforms.visible=!!a.result;
   const key=a.swap.join();
   if(last!==key){
    last=key;railInk.begin();
    tracks(a,(p,q,bend,over,h)=>{
     const h0=over?.136:.084;
     railInk.line(ink,p,q,h0,.307);
     railInk.line(0x91b2d3,p,q,h0+.02,.166);
     if(over&&h%2===0)railInk.line(white,p,q,h0+.038,.09)
    });
    railInk.end()
   }
   lit.begin();
   lightRail(path,u,(p,q)=>{
    lit.line(ink,p,q,.175,.336);
    lit.line(gold,p,q,.2,.222)
   });
   lit.end();cues.begin();
   const head=engine(path,u),car=engine(path,u-.94),arrive=a.result;
   tender.visible=u>1.13;
   loco.position.set(head.x,.207,head.z);
   loco.rotation.y=head.yaw;
   tender.position.set(car.x,.20,car.z);tender.rotation.y=car.yaw;
   cues.shadow(head.x,.21,head.z,.65,.58);
   if(!cues.reduced&&!arrive)for(let j=0;j<4;j++){
    const age=(j*.25+t*1.32)%1,r=.074+.118*age;
    cues.bead(j%2?0xcdeeff:0xfaffff,head.x+.15*sin(8*t+j),1.3+.44*age,head.z-.36*age,r,r,r)
   }
   for(let j=0;j<3;j++){
    const side=track[j],won=arrive&&path[5]===j;
    const c=arrive?won?gold:0x817390:doors[j];
    for(const sign of [-1,1]){
     cues.bead(c,side+sign*1.24,.146,.64,.135,.125,.12);
     if(arrive)cues.bead(c,side+sign*.46,.13,3.49,.123,.07,.123)
    }
    if(won&&!cues.reduced)for(let n=0;n<19;n++){
     const f=clip((t-a.end-.25)/.97);
     cues.bead(n%3?gold:white,side+1.34*sin(n*3.68),.24+1.62*sin(PI*f)*(.65+.35*sin(n*8)),1.95+1.17*cos(n*4.7),.071,.107,.063)
    }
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
  if(!a.result){
   c.box(-4.68,1.52,4.68,3.8);ctx.fillStyle='#37325d';ctx.fill();
   c.box(-4.65,1.55,4.65,1.61);ctx.fillStyle='#77709b';ctx.fill()
  }
  for(const [j,x] of track.entries()){
   c.ring({x,z:-3.21},.64);ctx.fillStyle='#170c39';ctx.fill();c.stroke('#8172b9',.092);
   for(let d=0;d<13;d++){
    c.box(x-.42,-3.06+d*.28,x+.42,-2.94+d*.28);
    ctx.fillStyle='#524576';ctx.fill()
   }
   if(a.result){c.box(x-1.49,.66,x+1.49,3.74);ctx.fillStyle='#433767';ctx.fill()}
   c.box(x-1.48,.57,x+1.48,a.result?1.22:1.46);ctx.fillStyle=css(doors[j]);ctx.fill();
   if(a.result)for(const sign of [-1,1]){
    c.box(x+1.32*sign,1.24,x+1.45*sign,3.62);ctx.fillStyle=css(doors[j]);ctx.fill()
   }
  }
  tracks(a,(p,q)=>{
   ctx.beginPath();c.line(p.x,p.z,true);c.line(q.x,q.z);
   c.stroke('#91b2d3',.166)
  });
  lightRail(path,u,(p,q)=>{
   ctx.beginPath();c.line(p.x,p.z,true);c.line(q.x,q.z);c.stroke('#ffd546',.222)
  });
  const h=engine(path,u);
  const [x,y,scale]=project(h.x,h.z);
  // Sidecar and front headlight use the same yaw as the spatial train.
  ctx.save();ctx.translate(x,y);ctx.scale(1.14*scale,1.14*scale);ctx.rotate(-h.yaw);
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
  const a=w.play,t=w.visualT??w.t,path=route(a),c=F.courtCue(ctx,project);
  const chosen=w.b[i]?.signal??-1;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [j,x] of track.entries()){
   const lit=chosen===j,win=a.result&&path[5]===j;
   c.box(x-1.5,.56,x+1.5,a.result?3.74:1.46);
   c.stroke(win?'#ffe760':a.result?'#625176':lit?'#fffcea':css(doors[j]),lit||win?.092:.058);
   const [tx,ty,k]=project(x,a.result?.89:1.01,.14);
   const word=names[j].toUpperCase()+(win?' ★':lit?(a.result?' ×':' ✓'):'');
   ctx.font='1000 '+max(10,k*.407)+'px system-ui';ctx.lineWidth=max(2,k*.062);ctx.strokeStyle='#210e40';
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
   ctx.strokeStyle=me?'#1b1438':p.signal<0&&!p.reserved?'#9e92bf':a.result&&!p.prize?'#fe6093':'#55ffb6';ctx.stroke();
   ctx.font='900 '+max(7,r*(me?.74:1.15))+'px system-ui';
   ctx.fillStyle=me?'#211038':'#fff';ctx.fillText(me?'YOU':String(j+1),x,y,r*1.74)
  }
  if(a.result)return;
  // The line directly below the riders tracks the current window.
  // The text banner names both states so they never rely on color.
  const bonus=t<halfway(a),from=bonus?a.start:halfway(a),to=bonus?halfway(a):a.end;
  const left=clip((to-t)/(to-from));
  ctx.beginPath();c.line(-4.25,3.68,true);c.line(4.25,3.68);c.stroke('#352351',.127);
  if(left>0){
   ctx.beginPath();c.line(-4.25,3.68,true);c.line(8.5*left-4.25,3.68);
   c.stroke(bonus?'#ffd546':'#7febff',.112,'',0)
  }
 }
 F.add(59,{
  title:'Ghost Freight',kind:'solo',seconds:30,action:'Choose',controls:names,platformAt,
  short:'Follow the train. Tap Left, Middle or Right where it will stop!',
  lesson:()=>({goal:'Predict the train’s stop and score the most!',
   how:'Follow the train. Tap Left, Middle or Right. You can switch until the doors close.',
   points:'Catch a train for 2 points. Pick during the gold timer and stay there for 1 extra!'}),
  labels(w,i){
   const a=w.play,p=w.b[i];
   return names.map((v,j)=>{
    if(a.result&&j===route(a)[5])return p?.prize?'+'+p.prize+'!':v+'!';
    if(p?.signal!==j)return v;
    if(a.result)return 'Missed';
    return v+' ✓'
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
