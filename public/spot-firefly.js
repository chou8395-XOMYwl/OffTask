// Spotlight views: 60 Firefly Feast and 61 Boiler Buddies.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,lerp,damp,ease,rnd,TAU,ink,noise,hash,Spring}=S,{sin,cos,abs,min,max,PI,hypot,atan2,floor}=Math;
 const rules=id=>globalThis.PartyCore.festival.games[id];

 // ---- 60 Firefly Feast ----------------------------------------------
 // A mossy raft in a marsh, last light on the water. Every catch joins a
 // swarm that really flies: it lags, whips round corners and bursts when
 // somebody rams its owner. The camera leans towards whoever carries most.
 const LIME=0xe4ff4a,GLOW=0x7fb81e,AMBER=0xff9d2e,CREAM=0xfffbd2;
 // Lantern bodies stand just off the deck they light, so a runner on the
 // deck is never behind glass. [x,z,scale]
 const POSTS=[[-5.0,-2.72,1],[5.0,-2.72,1],[0,4.26,.86]];
 const scale60=[0,2,4,7,9,12];
 const LEAN=-.42;
 const heart=(k,out,h=.6)=>{const [x,z,s]=POSTS[k];out.x=x;out.y=.16+h*s*cos(LEAN);out.z=z+h*s*sin(LEAN);return out};
 {
  const A=S.audio,note=k=>2**(k/12);
  // Catch: a glassy blip that climbs with the size of the swarm.
  A.define('60catch',(t,p,v,n)=>{A.tone(t,{f:1180*p,to:1560*p,len:.05,vol:.07*v,type:'triangle',pan:n});A.tone(t,{f:2360*p,len:.16,vol:.045*v,at:.03,pan:n});A.hiss(t,{f:5200,to:7600,q:3,len:.05,vol:.05*v,pan:n})});
  A.define('60full',(t,p,v,n)=>{[0,4,7,12].forEach((k,i)=>A.tone(t,{f:1175*p*note(k),len:.12,vol:.05*v,type:'triangle',at:i*.035,pan:n}))});
  // Dash: cloth snap, then a flutter of wings behind it.
  A.define('60dash',(t,p,v,n)=>{A.hiss(t,{f:500*p,to:3400*p,q:1.1,len:.16,vol:.2*v,pan:n});A.tone(t,{f:150*p,to:480*p,len:.12,vol:.09*v,type:'triangle',pan:n});for(let i=0;i<4;i++)A.hiss(t,{f:2300*p,to:1500,q:4,len:.025,vol:.06*v,at:.08+i*.034,pan:n})});
  // Steal: a slap with weight, then glass beads scattering.
  A.define('60steal',(t,p,v,n)=>{A.hiss(t,{f:3600,to:700,q:.6,len:.08,vol:.3*v,pan:n});A.tone(t,{f:240*p,to:58,len:.2,vol:.34*v,pan:n});A.tone(t,{f:520*p,to:120,len:.1,vol:.16*v,type:'square',pan:n});for(let i=0;i<6;i++)A.tone(t,{f:rnd(1500,2900)*p,len:.09,vol:.045*v,type:'triangle',at:.05+i*.038,pan:n})});
  // One firefly landing in the lantern. The caller walks the pitch up.
  A.define('60pour',(t,p,v,n)=>{A.tone(t,{f:587*p,len:.3,vol:.11*v,type:'triangle',pan:n});A.tone(t,{f:1761*p,len:.12,vol:.04*v,pan:n});A.hiss(t,{f:4200*p,to:2600,q:5,len:.03,vol:.06*v,pan:n})});
  A.define('60flare',(t,p,v,n)=>{A.hiss(t,{f:260,to:1900,q:.7,len:.34,vol:.16*v,pan:n});A.tone(t,{f:98*p,to:147*p,len:.4,vol:.16*v,pan:n});[0,4,7,12].forEach((k,i)=>A.tone(t,{f:587*p*note(k),len:.5,vol:.055*v,type:'triangle',at:.02+i*.018,pan:n}))});
  A.define('60beat',(t,p,v)=>{A.tone(t,{f:196*p,to:98*p,len:.13,vol:.16*v});A.hiss(t,{f:1900,len:.02,vol:.05*v})})
 }
 S.add(60,{
  look:{sky:[0x2a1a5e,0xd0637f,0xffb067],horizon:.55,sun:[.72,.72,.5],glow:0xffb46a,light:0xffd2a0,fill:0xc3b4ff,ground:0x37585f,ambient:1.5,power:2.05,key:[-6,8.5,5],rim:0xff7f6a,rimPower:2.2,bounds:[7.5,7]},
  bounds:{x:5.1,z:4.05,top:1.3},span:6.9,tight:.25,dust:0xbfe8a6,hitColor:0xffe37a,vignette:.26,
  build(root,kit){
   const T=kit.T;
   // Water: the afterglow lies across it and cools towards the lens.
   const water=kit.painted(root,46,38,c=>{
    const g=c.createLinearGradient(0,-19,0,19);
    [[0,'#ffb469'],[.2,'#ef7f6d'],[.36,'#a9508b'],[.56,'#4d3a8d'],[.8,'#232a68'],[1,'#141b48']].forEach(([a,k])=>g.addColorStop(a,k));
    c.fillStyle=g;c.fillRect(-23,-19,46,38);
    for(let k=0;k<150;k++){
     const x=(hash(k*3)-.5)*44,z=(hash(k*7)-.5)*36,w=.5+hash(k*5)*2.4;
     c.fillStyle=z<-4?'rgba(255,214,150,.20)':'rgba(160,150,255,.13)';c.beginPath();c.ellipse(x,z,w,.05+hash(k)*.05,0,0,TAU);c.fill()
    }
   },{y:-.78,glow:true,px:1024});
   water.mesh.renderOrder=-2;
   const isle=kit.group(root);
   kit.mesh(isle,kit.slab(10.75,.34,8.65,1.05),0x4f9a5c,[0,-.19,0],1,{});
   kit.mesh(isle,kit.slab(10.4,.7,8.3,1),0x5a3f45,[0,-.6,0],1,{});
   for(let k=0;k<74;k++){
    const a=k/74*TAU,ex=cos(a),ez=sin(a),q=max(abs(ex)/5.28,abs(ez)/4.22),x=ex/q,z=ez/q,r=.24+hash(k)*.24;
    kit.mesh(isle,'bead',[0x5cab5f,0x438a5a,0x78bd62][k%3],[x,-.19-hash(k+4)*.05,z],[r*1.35,r*.62,r],{});
    if(k%3===0)kit.mesh(isle,'bead',0x3f3140,[x*1.01,-.72,z*1.01],[r*1.5,r*.8,r*1.2],{})
   }
   // Cattails and reeds. Tall behind and beside, short where runners pass.
   const stem=new T.CylinderGeometry(1,1,1,6);
   const reed=(x,z,h,k)=>{
    const tilt=(hash(k)-.5)*.34;
    kit.mesh(isle,stem,k%2?0x6f9a4c:0x4d7f4e,[x+tilt*h*.5,h/2-.35,z],[.028,h,.028],{rz:-tilt});
    if(k%3!==1)kit.mesh(isle,'bead',0x7a4327,[x+tilt*h*.98,h-.42,z],[.085,.2,.085],{rz:-tilt});
    else kit.mesh(isle,'cone',0x83b356,[x+tilt*h,h*.62,z],[.05,h*.9,.05],{rz:-tilt*1.6})
   };
   for(let k=0;k<30;k++)reed((hash(k*3)-.5)*8.2,-4.5-hash(k*7)*.8,1.1+hash(k*5)*.95,k);
   for(let k=0;k<30;k++)reed((k%2?1:-1)*(5.65+hash(k*3)*.8),-1.3+hash(k*7)*5.2,.75+hash(k*5)*.7,k+40);
   for(let k=0;k<12;k++)reed((k%2?1:-1)*(2.2+hash(k*3)*3),4.75+hash(k*7)*.5,.5+hash(k*5)*.25,k+90);
   // Mushrooms and pebbles in the corners nobody can reach.
   for(const [x,z,s] of [[-2.4,-4.18,1],[-1.95,-4.3,.7],[2.7,-4.2,.9],[5.2,1.2,.8],[-5.2,.7,1],[-5.15,1.15,.65],[4.9,4.05,.8],[-4.8,4.05,.9]]){
    kit.mesh(isle,'can',0xf3dcc0,[x,.09*s,z],[.07*s,.26*s,.07*s],{});kit.mesh(isle,'bead',0xf0605f,[x,.22*s,z],[.2*s,.13*s,.2*s],{});
    for(let j=0;j<3;j++)kit.mesh(isle,'bead',0xfff1dd,[x+cos(j*2.1)*.1*s,.32*s-.02*j,z+sin(j*2.1+.8)*.1*s+.03],.034*s,{})
   }
   for(const [x,z,s] of POSTS){
    // The jar leans back a little, so its light faces a camera overhead.
    const y=z>4?-.3:0,o=kit.group(isle,x,0,z);
    kit.mesh(o,'can',0x5b3a34,[0,-.12+y/2,0],[.6*s,.5-y,.6*s],{cast:true});
    kit.mesh(o,'can',0xa8754e,[0,.145,0],[.58*s,.04,.58*s],{});
    const l=kit.group(o,0,.16,0);l.rotation.x=LEAN;l.scale.setScalar(s);
    kit.mesh(l,'can',0xd98a3d,[0,.06,0],[.46,.14,.46],{kind:'gloss'});kit.mesh(l,'can',0xffc35a,[0,.15,0],[.5,.05,.5],{kind:'gloss'});
    for(let j=0;j<6;j++)kit.mesh(l,'can',0xb5672e,[cos(j*PI/3+.52)*.53,.6,sin(j*PI/3+.52)*.53],[.026,.86,.026],{});
    kit.mesh(l,'can',0xffc35a,[0,1.06,0],[.42,.07,.42],{kind:'gloss',cast:true});
    kit.mesh(l,'cone',0xd8493f,[0,1.2,0],[.44,.24,.44],{});kit.mesh(l,'ball',0xffc35a,[0,1.35,0],.075,{kind:'gloss'})
   }
   // Lily pads, lotus and drowned logs out on the water.
   const pad=new T.CylinderGeometry(1,1.04,.09,22,1,false,.3,TAU-.55);
   for(let k=0;k<46;k++){
    const a=hash(k*3)*TAU,d=1.18+hash(k*7)*1.05,x=cos(a)*6.1*d,z=sin(a)*4.9*d,r=.3+hash(k*5)*.42;
    if(abs(x)<5.9&&abs(z)<4.95)continue;
    kit.mesh(isle,pad,[0x3c8d6a,0x2f7566,0x5aa564][k%3],[x,-.73,z],[r,.8,r],{ry:k*1.7});
    if(k%4===0)for(let j=0;j<8;j++){const b=j*TAU/8,q=j%2?.17:.11;kit.mesh(isle,'bead',j%2?0xff8fb4:0xffd3e2,[x+cos(b)*q,-.6+(j%2?0:.07),z+sin(b)*q],[.09,.13,.09],{rz:-cos(b)*.7,rx:sin(b)*.7})}
   }
   for(const [x,z,l,a] of [[-7.4,3.4,2.2,.5],[7.6,2.6,1.8,-.4],[6.8,-4.7,2.4,.3]])kit.mesh(isle,'capsule',0x4a3348,[x,-.7,z],[.42,l*.62,.42],{rz:PI/2,ry:a});
   kit.merge(isle);
   // Floor: trodden moss, warm where a lantern lights it, three round decks.
   const {homes,shelter}=rules(60);
   kit.painted(root,10.35,8.3,c=>{
    let g=c.createLinearGradient(0,-4.2,0,4.2);g.addColorStop(0,'#5f9c6d');g.addColorStop(.5,'#417f68');g.addColorStop(1,'#33695f');c.fillStyle=g;c.fillRect(-5.2,-4.2,10.4,8.4);
    for(let k=0;k<130;k++){const x=(hash(k*5)-.5)*10,z=(hash(k*11)-.5)*8,r=.14+hash(k)*.5;c.fillStyle=k%2?'rgba(140,205,120,.13)':'rgba(24,62,74,.13)';c.beginPath();c.ellipse(x,z,r*1.5,r,0,0,TAU);c.fill()}
    c.lineCap='round';
    for(let k=0;k<110;k++){const x=(hash(k*9+2)-.5)*9.8,z=(hash(k*13+1)-.5)*7.8;c.strokeStyle=k%3?'rgba(150,214,128,.36)':'rgba(26,66,74,.38)';c.lineWidth=.035;for(const j of [-1,0,1]){c.beginPath();c.moveTo(x+j*.05,z);c.quadraticCurveTo(x+j*.06,z-.1,x+j*.13,z-.17);c.stroke()}}
    for(let k=0;k<26;k++){const x=(hash(k*17)-.5)*9.4,z=(hash(k*19)-.5)*7.4;c.fillStyle=k%2?'#ffd9e6':'#ffe9a6';for(let j=0;j<5;j++){c.beginPath();c.arc(x+cos(j*1.257)*.05,z+sin(j*1.257)*.05,.032,0,TAU);c.fill()}c.fillStyle='#e8874c';c.beginPath();c.arc(x,z,.026,0,TAU);c.fill()}
    // Trodden moss thins into the bank, so the edge is a colour and not a line.
    for(const [x,z,X,Z] of [[-5.2,0,-4.5,0],[5.2,0,4.5,0],[0,-4.2,0,-3.5],[0,4.2,0,3.5]]){g=c.createLinearGradient(x,z,X,Z);g.addColorStop(0,'rgba(96,176,96,1)');g.addColorStop(1,'rgba(96,176,96,0)');c.fillStyle=g;c.fillRect(-5.2,-4.2,10.4,8.4)}
    for(const p of homes){
     g=c.createRadialGradient(p.x,p.z,.6,p.x,p.z,2.5);g.addColorStop(0,'rgba(255,176,74,.62)');g.addColorStop(.45,'rgba(255,160,70,.26)');g.addColorStop(1,'rgba(255,150,70,0)');c.fillStyle=g;c.fillRect(p.x-2.6,p.z-2.6,5.2,5.2);
     c.save();c.beginPath();c.arc(p.x,p.z,shelter,0,TAU);c.fillStyle='#33253b';c.fill();c.beginPath();c.arc(p.x,p.z,shelter-.05,0,TAU);c.clip();
     for(let j=0;j<8;j++){c.fillStyle=j%2?'#c4814e':'#b3713f';c.fillRect(p.x-1.1,p.z-1.04+j*.262,2.2,.246);c.fillStyle='rgba(255,214,150,.35)';c.fillRect(p.x-1.1,p.z-1.04+j*.262,2.2,.035)}
     c.restore();c.strokeStyle='#ffd27a';c.lineWidth=.07;c.beginPath();c.arc(p.x,p.z,shelter-.13,0,TAU);c.stroke()
    }
   },{y:.004});
   // Parallax: willows far behind, dark blades close to the lens.
   const far=kit.group(root),near=kit.group(root);
   for(const [x,z,s] of [[-9.5,-9,1.5],[9.8,-10,1.7],[-3.6,-13,1.3],[4.6,-14.5,1.4],[-14,-4,1.5],[14,-3,1.4]]){
    kit.mesh(far,'can',0x3a2450,[x,.6*s,z],[.24*s,3*s,.24*s],{});
    for(let j=0;j<6;j++)kit.mesh(far,'bead',j%2?0x54407c:0x453368,[x+cos(j)*1.15*s,2.2*s+hash(j+x)*.6,z+sin(j)*.9*s],[1.15*s,.8*s,1*s],{receive:false});
    for(let j=0;j<11;j++)kit.mesh(far,'box',j%2?0x54407c:0x3f2e60,[x+(j-5)*.36*s,1.2*s-hash(j)*.3,z+.95*s],[.07*s,(1.3+hash(j*3)*.9)*s,.07*s],{receive:false})
   }
   // Close water: lotus rafts drift below the thumbs, under the lens.
   for(const [x,z,r,k] of [[-2.7,6.5,.75,0],[-1.7,7.3,.45,1],[2.9,6.7,.62,1],[3.8,7.6,.85,0],[-4.3,7.9,.9,1],[.3,8.6,.6,0],[-5.9,6.2,.7,1],[6,6.1,.72,0],[1.4,10,.8,1],[-2,10.2,.7,0]]){
    kit.mesh(near,pad,k?0x3c8d6a:0x2c6b6b,[x,-.72,z],[r,.8,r],{ry:x*2});
    if(k)for(let j=0;j<11;j++){const b=j*TAU/(j<7?7:4),q=j<7?.24:.12;kit.mesh(near,'bead',j<7?0xff86b2:0xffdbe8,[x+cos(b)*q,-.56+(j<7?0:.09),z+sin(b)*q],[.12,.17,.12],{rz:-cos(b)*.8,rx:sin(b)*.8})}
    if(k)kit.mesh(near,'bead',0xffd23f,[x,-.42,z],.08,{kind:'glow'})
   }
   kit.merge(far);kit.merge(near);
   // Lanterns: live glass, core and pools of light.
   const glass=new T.MeshPhongMaterial({color:0xffe2a6,transparent:true,opacity:.26,shininess:90,specular:0xffffff,depthWrite:false});
   const lamps=POSTS.map(([x,z,s])=>{const m=new T.Mesh(kit.geo.ball,glass);m.rotation.x=LEAN;m.renderOrder=4;root.add(m);return m});
   const add=new T.MeshBasicMaterial({map:kit.soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const pools=kit.batch(root,'plane',30,{kind:'glow'});pools.mesh.material=add;pools.mesh.renderOrder=1;
   const halos=kit.batch(root,'plane',240,{kind:'glow'});halos.mesh.material=add;halos.mesh.renderOrder=6;
   const mist=kit.batch(root,'plane',14,{kind:'glow'});mist.mesh.material=new T.MeshBasicMaterial({map:kit.soft,transparent:true,opacity:.2,depthWrite:false});mist.mesh.renderOrder=0;
   return {lamps,pools,halos,mist,bulbs:kit.batch(root,'bead',380,{kind:'glow'}),bugs:kit.batch(root,'bead',60),shine:kit.batch(root,'box',44,{kind:'glow'}),rings:kit.batch(root,new T.TorusGeometry(1,.035,6,40).rotateX(PI/2),16,{kind:'glow'})}
  },
  // Everything alive about a round lives here and dies with it.
  // carried[i] mirrors seat i's swarm; pour holds bugs on their way home.
  camera(w,ctx){
   let rich=null;for(const p of w.b)if(!p.left&&p.swarm>=2&&(!rich||p.swarm>rich.swarm))rich=p;
   const mine=w.b[ctx.me],load=mine?mine.swarm/5:rich?rich.swarm/5:0,late=ease.inOut(clamp((ctx.t-24)/5));
   const shot={tilt:(ctx.tall?61:ctx.H<480?42:48)-4*load-3*late,zoom:1+.05*load+.025*late,include:rules(60).homes};
   if(ctx.me<0&&rich){shot.x=rich.x*.2*load;shot.z=rich.z*.1*load;shot.roll=-rich.x*.16*load}
   return shot
  },
  press(w,ctx,e){
   const p=w.b[ctx.me],d=hypot(e.axis[0],e.axis[1]),dx=d>.1?e.axis[0]/d:p.dx||0,dz=d>.1?e.axis[1]/d:p.dz||0;
   ctx.cast.squash(ctx.me,.42);ctx.cam.kick(dx,dz,.07);ctx.cam.punch(-.02);
   ctx.sound('60dash',{i:ctx.me});ctx.memo('dash',()=>({})).local=ctx.time;
   const a=ctx.cast.seats[ctx.me];if(a)ctx.fx.dust(a.x,a.z,5,0xd8f5b0,dx,dz);
   return false
  },
  watch(w,ctx){
   const {fx,cam,cast}=ctx,g=rules(60),st=state60(w,ctx),t=ctx.t,seats=w.b.map((p,i)=>cast.seats[i]);
   const at=i=>seats[i]?.base?seats[i]:w.b[i];
   // Dashes. My own already answered on the press.
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const go=p.boost>.02;
    if(ctx.edge('dash'+i,go)){
     if(go){
      st.dash[i]={at:ctx.time,dx:p.burstX||0,dz:p.burstZ||1};
      if(!(i===ctx.me&&ctx.time-(ctx.memo('dash',()=>({})).local??-9)<.6)){ctx.sound('60dash',{x:p.x,i,vol:.55});cast.squash(i,.35)}
      fx.ring({x:p.x,z:p.z,r:.7,color:0xf4ffc0,life:.24,width:.5})
     }else{cast.squash(i,.3);if(!ctx.still)fx.dust(p.x,p.z,4,0xd8f5b0,-(p.burstX||0),-(p.burstZ||0))}
    }
   }
   // Banks come first: they empty a swarm the same way a theft does.
   for(const [i,p] of w.b.entries())if(ctx.edge('bank'+i,p.delivers)&&p.delivers>ctx.before){
    const list=st.carried[i],me=at(i),n=max(list.length,1);
    let k=0,best=99;g.homes.forEach((h,j)=>{const d=hypot(h.x-p.x,h.z-p.z);if(d<best){best=d;k=j}});
    if(!list.length)list.push(mote(me.x,.8,me.z));
    list.sort((a,b)=>a.y-b.y).forEach((m,j)=>st.pour.push(Object.assign(m,{t:-j*.075,sx:m.x,sy:m.y,sz:m.z,k,j,n,by:i})));
    st.carried[i]=[];ctx.buzz('win',i)
   }
   // Thefts. Pair each robbed seat with the nearest seat that just stole.
   const thieves=[];w.b.forEach((p,i)=>{if(ctx.edge('steals'+i,p.steals)&&p.steals>ctx.before)thieves.push([i,p.steals-ctx.before])});
   for(const [i,p] of w.b.entries())if(ctx.edge('ward'+i,p.ward)&&p.ward>ctx.before&&thieves.length){
    thieves.sort((a,b)=>hypot(w.b[a[0]].x-p.x,w.b[a[0]].z-p.z)-hypot(w.b[b[0]].x-p.x,w.b[b[0]].z-p.z));
    const [by,taken]=thieves.shift(),q=w.b[by],me=at(i),from=st.carried[i];
    let dx=q.burstX??p.x-q.x,dz=q.burstZ??p.z-q.z;const d=hypot(dx,dz)||1;dx/=d;dz/=d;
    // A full room robs somebody twice a second. Save the big shake for a rich
    // victim there, and for my own hits on a phone.
    const crowd=ctx.me<0?clamp(1.25-w.b.length*.07,.5,1):1,rich=from.length>3?.25:0;
    ctx.hit(me.x,me.z,dx,dz,{seats:[i,by],power:(1.05+.2*taken+rich)*crowd,color:0xffe37a,sound:'60steal',stop:.09,y:.7});
    fx.burst({x:me.x,z:me.z,y:.8,n:14,color:[LIME,CREAM,AMBER],speed:4.6,up:4.2,life:.6,shape:'bead',size:.07});
    if(ctx.mine(i,by)||ctx.me<0&&rich){fx.flash(0xfff0b0,.12,.1);cam.tip(dx>0?-.9:.9)}
    // The whole swarm blows open. The stolen ones curl round to the thief.
    for(const m of from){m.vx=dx*4+rnd(-4.5,4.5);m.vz=dz*4+rnd(-4.5,4.5);m.vy=rnd(2,5);m.loose=.3}
    for(let j=0;j<taken;j++){const m=from.pop()||mote(me.x,.8,me.z);m.loose=.34+j*.07;m.hot=.9;m.vx=dx*2+(j%2?-dz:dz)*6;m.vz=dz*2+(j%2?dx:-dx)*6;m.vy=5.5;st.carried[by].push(m)}
    if(ctx.mine(i,by)||ctx.me<0&&w.b.length<5)fx.pop({x:at(by).x,y:1.75,z:at(by).z,text:i===ctx.me?'STOLEN!':'SNATCH!',color:i===ctx.me?ink.coral:ink.gold,size:ctx.me<0?.42:.52,life:.75,rise:.5});
    cast.squash(i,.5);cast.squash(by,-.25)
   }
   // Catches. A bug that has just gone dark flew to whoever grew this tick.
   const grew=[];w.b.forEach((p,i)=>{if(ctx.edge('grab'+i,p.grab??-1)&&ctx.fresh(p.grab,.5))grew.push(i)});
   for(const b of w.play.flies)if(ctx.edge('up'+b.j,b.up)&&b.up>ctx.before){
    const from=st.bug[b.j]||{...g.wing(w,b,t),y:.6};
    let who=-1,best=1.9;for(const i of grew){const d=hypot(w.b[i].x-from.x,w.b[i].z-from.z);if(d<best){best=d;who=i}}
    fx.burst({x:from.x,z:from.z,y:from.y,n:6,color:[LIME,CREAM],speed:2.6,up:2,life:.32,size:.06,shape:'bead',gravity:2});
    if(who<0)continue;
    const m=mote(from.x,from.y,from.z),a=at(who),d=best||1;
    // Flick away for a beat, then snap home.
    m.vx=(from.x-a.x)/d*3;m.vz=(from.z-a.z)/d*3;m.vy=2;m.loose=.07;st.carried[who].push(m);
    const n=w.b[who].swarm,mine=who===ctx.me;
    ctx.sound('60catch',{x:a.x,i:who,pitch:2**(scale60[min(5,max(0,n-1))]/12),vol:mine?1:.5});
    if(mine){ctx.buzz('soft',who);cast.squash(who,-.16)}
    if(n>=g.limit){fx.ring({x:a.x,z:a.z,r:1.3,color:ink.gold,life:.4,width:.35});ctx.sound('60full',{x:a.x,i:who,vol:mine?1:.5});if(mine||ctx.me<0&&w.b.length<7)fx.pop({x:a.x,y:1.9,z:a.z,text:'FULL!',color:ink.gold,size:mine?.46:.34,life:.45})}
   }
   const left=Math.ceil(30-t);if(ctx.edge('beat',left)&&left<=5&&left>0)ctx.sound('60beat',{pitch:1+.06*(5-left),vol:.8})
  },
  // The score lands with the pour, so it stays silent and gold.
  scored:(w,p,i,gain)=>({text:'+'+gain,color:gain>2?ink.gold:0xf2ff9a,sound:'-'}),
  pose(w,p,i,a,ctx){
   if(ctx.still)return;
   const st=state60(w,ctx),d=st.dash[i],m=a.model,since=d?ctx.time-d.at:9,go=p.boost>.02;
   if(go&&d){
    // Coil for two frames, then a long flat lunge with the arms swept back.
    const u=clamp(since/.29),coil=ease.arch(clamp(since/.09))*.5,reach=ease.hit(clamp(.12+u*.88));
    a.yaw=atan2(d.dx,d.dz)*.85;a.body.rotation.y=a.yaw;
    a.body.scale.x*=1-.14*reach;a.body.scale.y*=1-.2*coil-.1*reach;a.body.scale.z*=1+.42*reach;
    a.lean.rotation.z+=-d.dx*.62*reach;a.lean.rotation.x+=d.dz*.5*reach;a.lean.position.y+=.2*sin(PI*u);
    m.arms.forEach((arm,k)=>{arm.rotation.z=(k?1:-1)*.5;arm.rotation.y=(k?1:-1)*1.9});
    m.feet.forEach((f,k)=>{f.rotation.x=1.1;f.position.z-=.24+.12*k;f.position.y+=.1})
   }else if(since<.62){
    // Skid: heels in, body rocks back past upright and settles.
    const u=(since-.29)/.33,k=(1-u)*cos(u*7);a.lean.rotation.z+=d.dx*.34*k;a.lean.rotation.x-=d.dz*.3*k
   }
   if(p.dizzy||p.hit>.05){a.lean.rotation.z+=.34*sin(ctx.time*38)*p.hit;return}
   if(p.swarm&&!go){
    // Arms rise with the load. A full carrier can barely hold it in.
    const load=p.swarm/5;m.arms.forEach((arm,k)=>{arm.rotation.z=lerp(arm.rotation.z,(k?1:-1)*(.55+.25*sin(ctx.time*8+k*2+i)),.35+.6*load)});
    m.head.rotation.x-=.16*load;if(load===1)a.lean.position.x+=.02*sin(ctx.time*47)
   }
  },
  draw(w,ctx,set){
   const {fx,cast,dt,time:T,still}=ctx,g=rules(60),st=state60(w,ctx),t=ctx.t,a=w.play,beat=still?0:T;
   const face=PI/2-ctx.cam.state.pitch,late=clamp((t-24)/6);
   const {pools,halos,bulbs,bugs,shine,rings,mist}=set;for(const b of [pools,halos,bulbs,bugs,shine,rings,mist])b.begin();
   const spark=(x,y,z,r,glow=GLOW,rim=0xb9e01e,h=1)=>{bulbs.put(rim,x,y,z,r);bulbs.put(CREAM,x,y+r*.34,z+r*.42,r*.72);halos.put(glow,x,y,z,r*5.6*h,1,r*5.6*h,0,0,face)};
   // Dusk closes in over the last seconds while the lanterns burn up.
   ctx.kit.key.intensity=2.05-.75*late;fx.vignette(.26+.22*late);
   // Loose fireflies wander about their true path and lean to a hungry hand.
   for(const b of a.flies){
    if(b.up>t){st.bug[b.j]=null;continue}
    const p=g.wing(w,b,t),q=g.wing(w,b,t+.06),born=clamp((t-b.up)/.32),r=.15*(still?1:ease.back(born));
    let x=p.x,z=p.z,y=.62;
    if(!still){
     x+=.07*noise(T*2.1,b.j);z+=.07*noise(T*1.9,b.j+30);y+=.15*noise(T*1.5,b.j+60);
     let near=null,best=1.25;for(const h of w.b)if(!h.left&&h.swarm<g.limit&&!h.dizzy&&hypot(h.vx,h.vz)+(h.boost||0)>.4){const d=hypot(h.x-p.x,h.z-p.z);if(d<best){best=d;near=h}}
     if(near){const k=(1.25-best)*.3;x+=(near.x-x)*k;z+=(near.z-z)*k;y+=.1*k}
    }
    st.bug[b.j]={x,y,z};
    const yaw=atan2(q.x-p.x,q.z-p.z),bx=sin(yaw),bz=cos(yaw);
    bugs.put(0x8a4f6e,x+bx*r*.95,y+r*.3,z+bz*r*.95,r*.55,r*.5,r*.6,yaw);
    const flap=still?.4:abs(sin(T*34+b.j*2));
    for(const s of [-1,1])bulbs.put(0xe4fbff,x+cos(yaw)*s*r*1.15,y+r*(.75+.5*flap),z-sin(yaw)*s*r*1.15,r*1.05,r*.16,r*.6,yaw,s*(.25+.8*flap));
    spark(x-bx*r*.3,y,z-bz*r*.3,r*(1+.12*sin(beat*6+b.j)),GLOW,0xb9e01e,1);
    pools.put(0x3f5e10,x,.03,z,1.1,1,.9)
   }
   // Swarms.
   for(const [i,p] of w.b.entries()){
    const list=st.carried[i],o=cast.seats[i];
    if(p.left||!o?.base.visible){list.length=0;continue}
    // The count always follows the room, whatever the animation missed.
    while(list.length>p.swarm)list.shift();
    while(list.length<p.swarm){const m=mote(o.x,.9,o.z);list.push(m)}
    const n=list.length,s=o.size/.5,full=n>=g.limit,wild=2.7+.55*n,held=fx.frozen(i),R=(.6+.055*n)*s;
    if(n){
     pools.put(full?0x9c5f0c:0x44660e,o.x,.035,o.z,1.7+.44*n,1,1.45+.38*n)
    }
    list.forEach((m,j)=>{
     const ang=beat*wild+TAU*j/n+i,tx=o.x+cos(ang)*R,tz=o.z+sin(ang)*R*.86,ty=o.y+.62*s+.24*s*sin(ang*2+j)+(j%2)*.16;
     if(still){m.x=tx;m.y=ty;m.z=tz}
     else if(!held||m.loose>0){
      m.loose=max(0,m.loose-dt);const k=m.loose>0?2.5:15-m.hot*4,f=2*.62*k;
      m.hot=max(0,m.hot-dt);
      m.vx+=((tx-m.x)*k*k-m.vx*f)*dt;m.vy+=((ty-m.y)*k*k-m.vy*f)*dt;m.vz+=((tz-m.z)*k*k-m.vz*f)*dt;
      m.x+=m.vx*dt;m.y=max(.12,m.y+m.vy*dt);m.z+=m.vz*dt
     }
     const q=clamp(hypot(m.vx,m.vz)/9),r=.15*(1+.12*sin(beat*9+j*2));
     spark(m.x,m.y,m.z,r,full?0x8a5a0e:0x4f7a12,full?0xffa91f:0xb9e01e,.85+.35*q);
     // Quick ones smear into a comet.
     if(q>.3)for(let e=1;e<4;e++)bulbs.put(full?ink.gold:LIME,m.x-m.vx*e*.014,m.y-m.vy*e*.014,m.z-m.vz*e*.014,r*(1-e*.22)*.9)
    });
    if(full&&!still)rings.put(ink.gold,o.x,.05,o.z,.86*s+.05*sin(T*9),1,.74*s+.05*sin(T*9));
    if(p.ward>t)rings.put(0xd9e8ff,o.x,.07,o.z,.8*s,1,.68*s);
    if(p.boost>.02){
     fx.trail(i,o.x,.4,o.z,i===ctx.me?0xd8ffe0:0xfff0a0,.42*s,.34);
     const L=st.trail,q=L.at(-1);if(!still&&(!q||q.i!==i||hypot(q.x-o.x,q.z-o.z)>.26))L.push({i,x:o.x,z:o.z,at:T,r:rnd(.6,1)})
    }
   }
   // A dash leaves its light behind: embers that hang, then sink.
   while(st.trail.length&&(T-st.trail[0].at>.5||st.trail.length>40))st.trail.shift();
   for(const q of st.trail){const u=(T-q.at)/.5,f=1-u;bulbs.put(0xfff6b8,q.x,.46-.3*u,q.z,.085*q.r*f);halos.put(0x8a7a24,q.x,.4-.25*u,q.z,1.05*q.r*f,1,1.05*q.r*f,0,0,face)}
   // Fireflies pouring home, one after another, each a step higher.
   const jar={};
   for(let q=st.pour.length-1;q>=0;q--){
    const m=st.pour[q],J=st.jars[m.k];m.t+=dt;
    if(m.t<0){const o=cast.seats[m.by];if(o&&!still){m.sy+=dt*1.5;m.sx+=(o.x-m.sx)*dt*3}spark(m.sx,m.sy,m.sz,.1);continue}
    const u=clamp(m.t/.3);heart(m.k,jar);
    if(u<1){
     const e=u*u*(3-2*u),lift=still?0:sin(PI*u)*(.62+.09*m.j),side=still?0:sin(PI*u)*(m.j%2?.4:-.4);
     const x=lerp(m.sx,jar.x,e)+side,y=lerp(m.sy,jar.y,e)+lift,z=lerp(m.sz,jar.z,e);spark(x,y,z,.11,0xa06a14,0xffc01f,1.1);
     if(m.px!==undefined)for(let k=1;k<4;k++)bulbs.put(LIME,lerp(x,m.px,k*.8),lerp(y,m.py,k*.8),lerp(z,m.pz,k*.8),.085*(1-k*.22));
     m.px=x;m.py=y;m.pz=z;continue
    }
    st.pour.splice(q,1);J.n++;J.core.kick(5);J.lit=1;
    const mine=m.by===ctx.me,wide=ctx.me<0||mine;
    ctx.sound('60pour',{x:jar.x,i:m.by,pitch:2**(scale60[min(5,m.j)]/12),gap:.02});
    fx.burst({x:jar.x,y:jar.y,z:jar.z,n:5,color:[LIME,ink.gold],speed:1.8,up:3,life:.4,size:.06,shape:'bead'});
    if(m.j===m.n-1){
     const big=m.n/5;J.core.kick(8+10*big);J.flare=1;
     fx.glow({x:jar.x,y:jar.y,z:jar.z,r:1.5+1.7*big,color:0xffb84a,life:.42});
     fx.ring({x:g.homes[m.k].x,z:g.homes[m.k].z,r:1.35+1.1*big,color:0xffd884,life:.5,width:.3});
     ctx.sound('60flare',{x:jar.x,i:m.by,vol:.5+.6*big});
     if(wide){ctx.cam.punch(.02+.035*big);ctx.cam.kick(0,-1,.03+.05*big)}
     if(m.n>=4&&wide){if(mine||m.n===5)fx.confetti(jar.x,jar.z,ctx.me<0?16:14+4*m.n,jar.y+.4);fx.flash(0xffcf7a,.1,.16)}
     cast.hop(m.by,.3)
    }
   }
   // Lanterns. More saved bugs, more light, for the whole round.
   const own=w.b[ctx.me],call=own?own.swarm>0:w.b.some(p=>p.swarm>=3&&!p.left);
   st.jars.forEach((J,k)=>{
    const [x,z,s]=POSTS[k],h=g.homes[k],fill=1-Math.exp(-J.n/14),pulse=.5+.5*sin(beat*(call?7:2.4)+k*2);
    J.core.step(dt,0);J.flare=damp(J.flare||0,0,3.2,dt);
    const c=still?0:clamp(J.core.x,-.4,.9),r=(.24+.14*fill)*s*(1+c);
    heart(k,jar);const y=jar.y,lz=jar.z;
    bulbs.put(0xffb93c,x,y,lz,r*1.15,r*1.25,r*1.15);bulbs.put(0xfff3c4,x,y+r*.35,lz+r*.4,r*.8,r*.95,r*.8);
    set.lamps[k].position.set(x,y,lz);set.lamps[k].scale.set(.52*s*(1+c*.2),.47*s*(1-c*.1),.52*s*(1+c*.2));
    const power=.72+.2*pulse*(call?1:.4)+.25*fill+.65*J.flare+.3*late;
    halos.put(0xa85a14,x,y,lz,(1.9+.9*fill+1.3*J.flare)*s,1,(1.9+.9*fill+1.3*J.flare)*s,0,0,face);
    pools.put(0x5e2c0a,h.x,.028,h.z,3.3*power,1,2.9*power);
    for(let j=0;j<min(9,J.n);j++){const e=j*2.4+beat*(1.1+j%3*.4),q=.4*s;bulbs.put(j%2?LIME:CREAM,x+cos(e)*q,y+.3*s*sin(e*1.3+j),lz+abs(sin(e))*q,.055*s)}
    // Fairy lights run round the deck to call a carrier in.
    for(let j=0;j<16;j++){
     const e=j/16*TAU,on=call&&!still?clamp(1-((T*1.5+j/16)%1)*2.2):.35;
     bulbs.put(on>.5?0xfff3b8:AMBER,h.x+cos(e)*g.shelter,.05,h.z+sin(e)*g.shelter,.04+.05*on);
     if(j%2===0)halos.put(0x7a4210,h.x+cos(e)*g.shelter,.08,h.z+sin(e)*g.shelter,.24+.42*on,1,.24+.42*on,0,0,face)
    }
   });
   // Last light sliding over the water, and mist beyond the bank.
   for(let k=0;k<40;k++){
    const x=((hash(k*3)*26+beat*(.1+hash(k)*.16))%26)-13,z=-15+hash(k*7)*24;if(abs(x)<5.7&&abs(z)<4.8)continue;
    const f=.5+.5*sin(beat*1.6+k*2);shine.put(z<-5?0xffcf8f:0x8f86dd,x,-.74,z,(.3+hash(k*5)*.9)*f,.01,.035)
   }
   // Koi cruise the open water in front, lit by the lantern.
   for(let k=0;k<5;k++){
    const e=beat*(.16+.03*k)*(k%2?1:-1)+k*1.7,rx=2.6+.5*k,x=cos(e)*rx+(k-2)*.6,z=7.3+sin(e)*1.5,dir=k%2?1:-1,yaw=atan2(-sin(e)*rx*dir,cos(e)*1.5*dir),wag=.35*sin(beat*5+k*2),c=k%2?0xe07a5a:0xe8b48c;
    bulbs.put(c,x,-.76,z,.13,.02,.36,yaw);bulbs.put(c,x-sin(yaw+wag)*.42,-.76,z-cos(yaw+wag)*.42,.1,.015,.17,yaw+wag);bulbs.put(k%2?0xffe2cf:0xd9573f,x+sin(yaw)*.12,-.745,z+cos(yaw)*.12,.075,.015,.11,yaw)
   }
   for(let k=0;k<12;k++){const x=((hash(k*5)*30+beat*(.22+hash(k)*.2))%30)-15,back=k%3;mist.put(back?0xffc9a8:0xb9a8ff,x,back?-.35:-.3,back?-6.2-hash(k*3)*4:5.9+hash(k*3)*1.6,5.4,1,1.9)}
   for(const b of [pools,halos,bulbs,bugs,shine,rings,mist])b.end()
  }
 });
 function mote(x,y,z){return {x,y,z,vx:0,vy:0,vz:0,loose:0,hot:0}}
 function state60(w,ctx){return ctx.memo('marsh',()=>({
  carried:w.b.map(()=>[]),pour:[],bug:[],dash:[],trail:[],
  jars:POSTS.map(()=>({n:0,flare:0,core:new Spring(0,5,.3)}))}))}

 // ---- 61 Boiler Buddies ---------------------------------------------
 // A brass launch shaft between two crews. Everyone stamps the plunger on
 // top of their own boiler; a blast runs down the pipe and kicks the rocket
 // up at a moon that sees it coming. The lens shivers with your pressure.
 const CREW=[0xff2e73,0x248fff],SOFT=[0xff8fb4,0x8fd2ff],BRASS=0xe8a04a,COPPER=0x9c6a44,DARK=0x2c2038;
 const lift61=[0,.5,1,1.6,2.4,3.5,6.25];
 const mix=(a,b,f)=>{f=clamp(f);const c=k=>Math.round(lerp(a>>k&255,b>>k&255,f));return c(16)<<16|c(8)<<8|c(0)};
 {
  const A=S.audio;
  // Pump: iron on iron, then the chuff. Tighter and higher as it fills.
  A.define('61pump',(t,p,v,n)=>{A.hiss(t,{f:2100*p,to:700,q:1.2,len:.045,vol:.24*v,pan:n});A.tone(t,{f:150*p,to:62*p,len:.1,vol:.3*v,pan:n});A.tone(t,{f:730*p,to:690*p,len:.07,vol:.05*v,type:'square',pan:n});A.hiss(t,{f:3200*p,to:5200*p,q:.9,len:.1,vol:.08*v,at:.07,pan:n})});
  A.define('61clank',(t,p,v,n)=>{A.tone(t,{f:310*p,to:250*p,len:.09,vol:.1*v,type:'square',pan:n});A.hiss(t,{f:4600,to:3000,q:4,len:.16,vol:.1*v,pan:n})});
  A.define('61ready',(t,p,v,n)=>{A.tone(t,{f:880*p,to:1320*p,len:.12,vol:.09*v,type:'triangle',pan:n});A.tone(t,{f:1320*p,to:1400*p,len:.34,vol:.08*v,at:.1,type:'triangle',pan:n});A.tone(t,{f:1660*p,to:1760*p,len:.34,vol:.05*v,at:.1,pan:n});A.hiss(t,{f:5200,q:2,len:.4,vol:.07*v,at:.06,pan:n})});
  // Blast: valve crack, steam roar, a pitch that climbs with the rocket.
  A.define('61blast',(t,p,v,n)=>{A.hiss(t,{f:4200,to:1400,q:.5,len:.05,vol:.26*v,pan:n});A.hiss(t,{f:500,to:2900,q:.5,len:.42,vol:.26*v,at:.02,pan:n});A.tone(t,{f:110*p,to:40,len:.36,vol:.4*v,pan:n});A.tone(t,{f:180*p,to:620*p,len:.38,vol:.09*v,type:'sawtooth',at:.05,pan:n})});
  A.define('61puff',(t,p,v,n)=>{A.hiss(t,{f:1800*p,to:700,q:.8,len:.12,vol:.14*v,pan:n});A.tone(t,{f:170*p,to:120*p,len:.1,vol:.08*v,pan:n})});
  A.define('61heart',(t,p,v)=>{A.tone(t,{f:88*p,to:46,len:.13,vol:.3*v});A.tone(t,{f:78*p,to:42,len:.15,vol:.22*v,at:.15})});
  A.define('61land',(t,p,v,n)=>{A.hiss(t,{f:1700,to:90,q:.4,len:.7,vol:.34*v,type:'lowpass',pan:n});A.tone(t,{f:130,to:30,len:.6,vol:.42*v,pan:n});[0,4,7,12,16,19].forEach((k,i)=>A.tone(t,{f:392*2**(k/12),len:.5,vol:.07*v,type:'triangle',at:.1+i*.06}))})
 }
 S.add(61,{
  look:{sky:[0x101c4c,0x2b6f93,0xffa866],horizon:.36,sun:[.5,.1,0],glow:0xffb46a,light:0xffe2b8,fill:0xcfe0ff,ground:0x9a5a44,ambient:1.45,power:2.1,key:[-4.5,6.5,9],rim:0xffa35c,rimPower:1.5,bounds:[7,6]},
  follow:false,names:false,shadows:false,marker:false,vignette:.22,dust:0xffffff,
  build(root,kit){
   const T=kit.T,up={rx:PI/2};
   // --- Behind everything: a works at dusk, three depths of silhouettes ---
   const far=kit.group(root,0,0,-13),mid=kit.group(root,0,0,-7);
   for(let k=0;k<44;k++){const x=(k-21.5)*1.25,h=1.2+hash(k*3)*3.2;kit.mesh(far,'box',k%2?0x3a6c8f:0x34628a,[x,-6+h/2,-.02*(k%2)],[1.4,h+2,.5],{kind:'glow'});if(k%3===0)kit.mesh(far,'can',0x34628a,[x,-5+h+.7,0],[.16,2,.16],{kind:'glow'});if(k%2&&abs(x)>3)kit.mesh(far,'box',0xffc27a,[x-.2,-5.4+h*.6,.3],[.16,.22,.02],{kind:'glow'})}
   for(let k=0;k<32;k++){const x=(k-15.5)*1.3,h=.8+hash(k*7)*2.6;if(abs(x)<3)continue;kit.mesh(mid,'box',0x24406e,[x,-5+h/2,0],[1.15,h+1.4,.6],{kind:'glow'});kit.mesh(mid,'cone',0x1f3763,[x,-4.1+h,0],[.75,.5,.5],{kind:'glow'});for(let j=0;j<3;j++)if(hash(k*5+j)>.45)kit.mesh(mid,'box',0xffb45e,[x-.3+j*.3,-4.7+h*.7,.4],[.14,.2,.02],{kind:'glow'})}
   for(const x of [-9.2,-6.6,7.1,9.6]){kit.mesh(mid,'can',0x2b4a78,[x,-2.2,.6],[.42,5,.42],{kind:'glow'});kit.mesh(mid,'can',0xd8745c,[x,.15,.6],[.47,.2,.47],{kind:'glow'})}
   for(let k=0;k<120;k++){const r=.02+hash(k)*.04;kit.mesh(far,'gem',k%5?0xbfe3ff:0xffe0a0,[(hash(k*3)-.5)*44,1.2+hash(k*7)*9,-2],[r,r*1.6,r],{kind:'glow'})}
   kit.mesh(far,'box',0x376890,[0,-6,-.4],[60,4.2,.2],{kind:'glow'});
   kit.merge(far);kit.merge(mid);
   // --- The moon. It has opinions about being landed on ---
   const moon=kit.group(root,0,2.85,-1.1),face=kit.group(moon);
   kit.mesh(face,'ball',0xffe9b4,[0,0,0],[1.12,1.12,.3],{kind:'glow'});kit.mesh(face,'ball',0xf3cf8c,[.1,-.08,-.06],[1.14,1.14,.3],{kind:'glow'});
   for(const [x,y,r] of [[-.72,.42,.2],[.62,.56,.24],[.86,-.02,.12],[-.9,-.14,.13],[-.1,.82,.13],[.12,-.86,.12]]){kit.mesh(face,'ball',0xe5bd77,[x*.9,y*.9,.2],[r,r*.92,.1],{kind:'glow'});kit.mesh(face,'ball',0xf6d899,[x*.9+.03,y*.9-.04,.24],[r*.8,r*.72,.09],{kind:'glow'})}
   for(const d of [-1,1])kit.mesh(face,'ball',0xffb39a,[d*.56,-.2,.27],[.15,.09,.03],{kind:'glow'});
   kit.merge(face);
   // --- Shaft: rails, altitude rungs, launch bells ---
   const shaft=kit.group(root);
   for(const x of [-1.2,1.2]){kit.mesh(shaft,'box',0x8a5a3c,[x,-.55,-.35],[.13,5.7,.16],{cast:true});for(let k=0;k<14;k++)kit.mesh(shaft,'bead',0xffcf7d,[x,-3.1+k*.4,-.25],.035,{})}
   kit.mesh(shaft,'box',0x6d4530,[0,-.45,-.42],[.12,5.5,.1],{});
   for(let m=0;m<=100;m+=5){const y=rules(61).climb(m)+.84,big=m%25===0;kit.mesh(shaft,'box',big?0xffd23f:0xe8d6bd,[0,y,-.34],[big?.44:m%10?.16:.26,big?.07:.04,.05],{kind:'glow'})}
   for(const x of [-.62,.62]){
    kit.mesh(shaft,'can',DARK,[x,-3.28,0],[.5,.2,.5],{});kit.mesh(shaft,'can',BRASS,[x,-3.13,0],[.46,.12,.46],{kind:'gloss'});kit.mesh(shaft,'can',0x8f3d2a,[x,-3.05,0],[.36,.06,.36],{kind:'glow'})
   }
   // Ground: a cobbled quay that runs off both sides of a television.
   kit.mesh(shaft,'box',0x4a3350,[0,-3.62,.2],[44,.4,2.6],{});kit.mesh(shaft,'box',0x7a5060,[0,-3.4,.2],[44,.06,2.6],{});
   for(let k=0;k<78;k++)kit.mesh(shaft,'box',k%2?0x5d4060:0x523858,[(k-38.5)*.55,-3.62,1.51],[.48,.24,.04],{});
   // Below the quay: the furnace vaults that a tall phone shows under the thumbs.
   kit.mesh(shaft,'box',0x33243f,[0,-9.3,.2],[44,11,2.2],{});
   for(let r=0;r<12;r++)for(let k=0;k<22;k++)if((k+r)%3)kit.mesh(shaft,'box',(k*7+r*3)%5?0x3b2a49:0x443052,[(k-10.5+(r%2)*.5)*.86,-4.15-r*.46,1.31],[.8,.4,.03],{});
   for(let n=-7;n<=7;n++){
    const x=n*2.3;
    kit.mesh(shaft,'can',0x5f4157,[x,-5.35,1.3],[.86,.12,.86],up);kit.mesh(shaft,'box',0x5f4157,[x,-6,1.3],[1.72,1.3,.12],{});
    kit.mesh(shaft,'can',0x8f3420,[x,-5.35,1.34],[.7,.12,.7],{kind:'glow',...up});kit.mesh(shaft,'box',0x8f3420,[x,-5.95,1.34],[1.4,1.2,.12],{kind:'glow'});
    kit.mesh(shaft,'can',0xe8622a,[x,-5.7,1.37],[.52,.12,.52],{kind:'glow',...up});kit.mesh(shaft,'box',0xe8622a,[x,-6.1,1.37],[1.04,.88,.12],{kind:'glow'});
    kit.mesh(shaft,'can',0xffbe55,[x,-6.02,1.4],[.32,.12,.32],{kind:'glow',...up});kit.mesh(shaft,'box',0xffbe55,[x,-6.3,1.4],[.64,.5,.12],{kind:'glow'});
    for(let j=-2;j<=2;j++)kit.mesh(shaft,'box',0x2a1c34,[x+j*.27,-5.75,1.5],[.05,1.75-abs(j)*.2,.04],{});kit.mesh(shaft,'box',0x2a1c34,[x,-5.6,1.5],[1.5,.05,.04],{});
    kit.mesh(shaft,'can',0xb5672e,[x+1.15,-6.4,1.42],[.1,5.2,.1],{kind:'gloss'});for(const y of [-4.3,-5.4,-6.8])kit.mesh(shaft,'can',BRASS,[x+1.15,y,1.42],[.135,.09,.135],{kind:'gloss'})
   }
   kit.mesh(shaft,'box',0x7a5060,[0,-6.75,1.45],[44,.18,.3],{});kit.mesh(shaft,'box',0x5d4060,[0,-3.95,1.4],[44,.1,.2],{});
   kit.merge(shaft);
   // --- Side machinery, seen on wide screens ---
   const wheels=[-1,1].map(d=>{
    const g=kit.group(root,0,-1.35,-1.5),n=16;
    kit.mesh(g,new T.TorusGeometry(1.45,.17,8,44),d<0?0x9c3a55:0x2f62a0,[0,0,0],1,{});kit.mesh(g,new T.TorusGeometry(1.24,.06,6,40),BRASS,[0,0,.08],1,{});
    for(let k=0;k<n;k++){const a=k/n*TAU;kit.mesh(g,'box',d<0?0x9c3a55:0x2f62a0,[cos(a)*1.66,sin(a)*1.66,0],[.26,.24,.24],{rz:a})}
    for(let k=0;k<6;k++){const a=k/6*TAU;kit.mesh(g,'box',0x8a5a3c,[cos(a)*.7,sin(a)*.7,0],[1.4,.13,.12],{rz:a})}
    kit.mesh(g,'can',BRASS,[0,0,.05],[.3,.3,.3],up);kit.mesh(g,'can',DARK,[0,0,.12],[.12,.34,.12],up);
    return kit.merge(g)
   });
   // --- Rockets: one round and stubby, one slim with a spike. Not just paint ---
   const prof=pts=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),26);
   const hulls=[prof([[0,-.56],[.27,-.56],[.35,-.42],[.44,-.14],[.45,.1],[.38,.34],[.24,.52],[0,.6]]),prof([[0,-.56],[.27,-.56],[.33,-.44],[.38,-.14],[.38,.16],[.31,.42],[.17,.64],[0,.76]])];
   const rockets=[0,1].map(k=>{
    const g=kit.group(root),hull=kit.group(g);
    kit.mesh(hull,hulls[k],0xfff0d8,[0,0,0],1,{cast:true});
    if(k){kit.mesh(hull,prof([[.315,.4],[.31,.42],[.17,.645],[.05,.75],[0,.78]]),CREW[1],[0,.005,0],[1.04,1,1.04],{});kit.mesh(hull,'can',BRASS,[0,.86,0],[.025,.3,.025],{kind:'gloss'});kit.mesh(hull,'ball',0xffd23f,[0,1.02,0],.06,{kind:'gloss'})}
    else{kit.mesh(hull,prof([[.385,.32],[.38,.34],[.24,.525],[0,.605]]),CREW[0],[0,.005,0],[1.05,1.02,1.05],{});kit.mesh(hull,'ball',0xffd23f,[0,.64,0],[.13,.1,.13],{kind:'gloss'})}
    for(const y of [-.34,.27])kit.mesh(hull,'can',BRASS,[0,y,0],[(k?.375:.425)*(y>0?.98:.94),.055,(k?.375:.425)*(y>0?.98:.94)],{kind:'gloss'});
    for(let j=0;j<9;j++){const a=(j/8-.5)*PI*.9;kit.mesh(hull,'bead',0xb5672e,[sin(a)*(k?.38:.43),-.34,cos(a)*(k?.38:.43)],.026,{})}
    kit.mesh(hull,'can',0x6d4530,[0,-.62,0],[.25,.16,.25],{});kit.mesh(hull,'can',BRASS,[0,-.7,0],[.3,.07,.3],{kind:'gloss'});
    for(const d of [-1,1]){kit.mesh(hull,'ball',CREW[k],[.41*d,-.44,0],k?[.1,.34,.1]:[.17,.27,.12],{rz:.42*d,cast:true});kit.mesh(hull,'bead',0xffd23f,[(k?.52:.5)*d,k?-.76:-.68,0],.05,{kind:'gloss'})}
    kit.mesh(hull,'can',BRASS,[0,.1,k?.3:.36],[.2,.16,.2],{kind:'gloss',...up});kit.mesh(hull,'can',0x1d2c58,[0,.1,k?.31:.37],[.155,.165,.155],up);kit.mesh(hull,'can',0x4fd0ff,[0,.1,k?.32:.38],[.135,.165,.135],{kind:'glow',...up});kit.mesh(hull,'bead',0xffffff,[-.05,.15,k?.41:.47],[.045,.03,.01],{kind:'glow'});
    kit.merge(hull);
    const plate=kit.painted(g,.6,.26,()=>{},{glow:true,px:192});plate.mesh.rotation.x=PI/2;plate.mesh.position.set(0,-.185,.475);
    return {g,plate}
   });
   const add=new T.MeshBasicMaterial({map:kit.soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const halos=kit.batch(root,'plane',70,{kind:'glow'});halos.mesh.material=add;halos.mesh.renderOrder=6;
   const drum=prof([[0,-.42],[.2,-.42],[.35,-.33],[.43,-.14],[.44,.08],[.39,.26],[.26,.38],[.13,.42],[0,.42]]);
   const seg=new T.RingGeometry(.66,.98,7,1,-.33,.66);
   return {moon,wheels,rockets,halos,bays:{},
    drums:kit.batch(root,drum,12,{cast:true}),brass:kit.batch(root,'can',150,{kind:'gloss',cast:true}),iron:kit.batch(root,'box',90,{cast:true}),
    beads:kit.batch(root,'bead',230),glow:kit.batch(root,'bead',240,{kind:'glow'}),dial:kit.batch(root,new T.CircleGeometry(1,26),40,{kind:'glow'}),segs:kit.batch(root,seg,80,{kind:'glow'}),
    puffs:kit.batch(root,'bead',260,{opacity:.82}),bars:kit.batch(root,'box',90,{kind:'glow'}),flame:kit.batch(root,'cone',10,{kind:'glow'})}
  },
  // The frame starts low on the boilers and climbs with the leader until
  // the whole moon is in it. Nobody's boiler ever leaves the picture.
  camera(w,ctx){
   const q=ctx.cam.safe;rules(61).frame.aspect=ctx.W*(1-2*q.side)/(ctx.H*(1-q.top-q.bottom));
   const st=state61(w,ctx),s=rules(61).scaffold(w),a=w.play,lead=clamp(max(st.rocket[0].x,st.rocket[1].x)/100),e=ease.inOut(lead),done=a.arrive!=null;
   let lo=-3.62,hi=lerp(max(s.top+.05,3.3),3.8,e);
   if(!ctx.still){lo+=.3*e*st.tense;// Nobody is pumping any more: drop the boilers and go to the moon.
    if(done&&ctx.t-a.arrive>.3){lo=s.ground+rules(61).plate*s.k-.3;hi=3.95}}
   const m=(lo+hi)/2-.4,x=s.outer+(ctx.phone?.16:.4);
   return {tilt:ctx.still?5:7-3.5*e,x:0,y:m,span:99,roll:ctx.still?0:(st.rocket[1].x-st.rocket[0].x)*.012,points:[{x:-x,z:0,y:lo-m},{x,z:0,y:lo-m},{x:-x,z:0,y:hi-m},{x,z:0,y:hi-m}],
    zoom:1+.02*st.press}
  },
  press(w,ctx,e){
   // Judge the press by the gauge the thumb was looking at. In solo play the
   // room has already counted this stroke by the time the frame is drawn.
   const st=state61(w,ctx),i=ctx.me,r=st.rig[i],now=ctx.time,have=r.seen;
   if(w.play.arrive!=null)return false;
   if(!e.button){
    if(have>=6){r.jolt.kick(3);ctx.sound('61clank',{i});ctx.cast.squash(i,.14);return false}
    r.local=now;r.pend.push(now);r.seen=have+1;stroke(ctx,r,i,have+1);return false
   }
   if(!have){ctx.sound('61puff',{i});ctx.cast.squash(i,.2);return false}
   r.fired=r.vent=now;r.pend.length=0;r.seen=0;release(w,ctx,st,i,lift61[have]/6.25);return false
  },
  watch(w,ctx){
   const st=state61(w,ctx),a=w.play,g=rules(61),{fx,cam}=ctx,phone=ctx.me>=0;
   w.b.forEach((p,i)=>{
    const r=st.rig[i];if(p.left)return;
    if(ctx.edge('shots'+i,p.shots)&&p.shots>ctx.before){
     r.vent=-9;
     const power=clamp((p.lift-(r.lift||0))*st.size[p.team]/6.25,.08,1);
     if(!(i===ctx.me&&ctx.time-r.fired<.6))release(w,ctx,st,i,power);
     // The charge needs a moment to run down the pipe to the rocket.
     st.pulse.push({k:p.team,i,power,t:0,hit:false})
    }
    r.lift=p.lift;
    if(ctx.edge('pumps'+i,p.pumps)&&p.pumps>ctx.before){r.pend.splice(0,p.pumps-ctx.before);if(!(i===ctx.me&&ctx.time-r.local<.5))stroke(ctx,r,i,p.steam)}
    if(ctx.edge('full'+i,p.steam===6)&&p.steam===6&&ctx.once('full'+i,.6)){
     const b=g.bay(w,i);r.jolt.kick(6);
     fx.glow({x:b.x,y:b.y+.5*b.k,z:.6,r:1.1*b.k,color:0xffb52e,life:.3});
     if(i===ctx.me||!phone)ctx.sound('61ready',{x:b.x,i,vol:phone?.8:.35,pitch:1+.05*(i%4)});
     if(i===ctx.me){ctx.buzz('hit',i)}
    }
   });
   // Who leads? Say so with the rail, the bell and nothing else.
   const gap=a.scores[0]-a.scores[1],ahead=abs(gap)<3?st.ahead:gap>0?0:1;
   if(ahead!==st.ahead){st.ahead=ahead;st.lead.kick(4);if(ctx.t>2)ctx.sound('bell',{vol:.35,pitch:ahead?1.12:1})}
   const near=max(...a.scores);
   st.tense=a.arrive!=null?0:clamp((near-72)/22)*clamp(1.25-abs(gap)/14);
   if(near>78&&a.arrive==null){const b=floor(ctx.t/lerp(.8,.46,clamp((near-78)/20)));if(ctx.edge('heart',b)&&st.tense>.25)ctx.sound('61heart',{vol:.5+.4*st.tense})}
   if(ctx.edge('arrive',a.arrive!=null)&&a.arrive!=null){
    const wins=[0,1].filter(k=>a.scores[k]>=100||a.scores[k]===near);st.won=wins;st.moon.kick(9);
    fx.flash(0xfff2c0,.28,.24);cam.shake(ctx.still?0:.8);cam.punch(.09);st.jolt.kick(3.2);ctx.sound('61land',{vol:1});
    for(const k of wins){
     const x=g.lane(k);fx.glow({x,y:2.2,z:.5,r:2,color:0xfff0b0,life:.4});
     fx.burst({x,y:2.2,z:.3,n:22,color:[0xffe9b4,0xfff6da],speed:3.4,up:2,life:.9,size:.17,shape:'puff',gravity:2});fx.confetti(x,.3,34,2.3)
    }
    fx.pop({x:0,y:-1.15,z:1,text:wins.length>1?'PHOTO FINISH!':['BERRY','BLUE'][wins[0]]+' LANDS!',color:ink.gold,size:.6,life:1.6,rise:.25});
    const mine=w.b[ctx.me];if(mine&&wins.includes(mine.team))ctx.buzz('win',ctx.me)
   }
   const left=Math.ceil(30-ctx.t);if(ctx.edge('left',left)&&left<=5&&left>0&&a.arrive==null)ctx.sound('tick',{pitch:.8,vol:1.4})
  },
  // Lift belongs to the crew. The rocket shows it, so no loose numbers.
  scored:()=>false,
  pose(w,p,i,a,ctx){
   const st=state61(w,ctx),r=st.rig[i],b=rules(61).bay(w,i),k=b.k,m=a.model,roof=b.row>=rules(61).scaffold(w).rows-1,u=clamp((ctx.time-r.shot)/.6);
   a.x+=r.dx||0;if(ctx.tall)a.lean.scale.multiplyScalar(.9);
   const push=r.push||0;a.lean.position.y-=push*.24*k;
   if(ctx.still)return;
   // Stamp with the whole body: knees in, arms thrown down on the stroke.
   a.lean.scale.y*=1-.2*push;a.lean.scale.x*=1+.12*push;a.lean.scale.z*=1+.12*push;
   const hold=r.fill.x,lead=w.play.arrive!=null&&st.won?.includes(p.team);
   m.arms.forEach((arm,j)=>{arm.rotation.z=(j?1:-1)*lerp(.95+.3*hold,-.75,clamp(push));arm.rotation.y=(j?1:-1)*.5});
   m.head.rotation.x+=.34*push-.1*hold;
   if(u<1){
    // Launched off the plate by their own steam, limbs everywhere.
    // With a deck overhead they bounce out over the rail instead of into it.
    const f=sin(PI*u),w0=r.power;a.lean.position.y+=f*(roof?.24+.62*w0:.14+.2*w0)*k;if(!roof)a.z+=f*w0*1.05;a.lean.rotation.z+=(i%2?1:-1)*.5*w0*sin(u*TAU);
    m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(.7+1.5*f));m.feet.forEach((q,j)=>{q.rotation.x=(j?1:-1)*.8*f;q.position.y+=.12*f})
   }else if(hold>.7)a.lean.rotation.z+=.05*hold*sin(ctx.time*43+i);
   if(lead){a.lean.position.y+=abs(sin(ctx.time*8+i))*.22*k;m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(1.5+.3*sin(ctx.time*16)))}
   if(w.play.arrive!=null&&!lead){a.lean.rotation.x+=.18;m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*-1.1)}
  },
  draw(w,ctx,set){
   const g=rules(61),st=state61(w,ctx),{fx,dt,time:T,t,still}=ctx,a=w.play,s=g.scaffold(w),beat=still?0:T,done=a.arrive!=null;
   for(const k of ['drums','brass','iron','beads','glow','dial','segs','puffs','bars','flame','halos'])set[k].begin();
   const {drums,brass,iron,beads,glow,dial,segs,puffs,bars,flame,halos}=set;
   const halo=(x,y,z,r,c)=>halos.put(c,x,y,z,r*2,1,r*2,0,0,PI/2);
   const key=[s.k,s.rows,...w.sides].join();let house=set.bays[key];
   if(!house){
    // Crews change between rounds. Keep one layout, not every one ever seen.
    for(const [k,q] of Object.entries(set.bays)){q.removeFromParent();q.traverse(o=>o.geometry?.dispose());delete set.bays[k]}
    house=set.bays[key]=scaffolding(ctx.kit,ctx.kit.group(set.moon.parent),s,w.sides)}
   for(const q of Object.values(set.bays))q.visible=q===house;
   // --- Boilers ---
   const heat=[0,0];
   w.b.forEach((p,i)=>{
    if(p.left)return;
    const r=st.rig[i],b=g.bay(w,i),{x,y,k}=b,c=p.team;
    // My strokes show at once and are settled when the room confirms them.
    while(r.pend.length&&ctx.time-r.pend[0]>.6)r.pend.shift();
    const steam=r.seen=ctx.time-r.vent<.6?0:min(6,p.steam+r.pend.length),f=r.fill.step(dt,steam/6),q=clamp(f,0,1.1),full=steam===6,hot=q*q;
    heat[c]+=q;
    // Stroke: 55 ms down, a beat on the stop, then the spring brings it up.
    const d=ctx.time-r.stroke;r.push=still?(d<.12?1:0):d<.055?ease.in(d/.055)*.6+.4*d/.055:d<.1?1:d<.42?(1-ease.elastic((d-.1)/.32)):0;
    const jolt=still?0:r.jolt.step(dt,0),shiver=still?0:hot*(full?.016:.009),dx=r.dx=noise(T*34,i)*shiver*k,dy=noise(T*31,i+40)*shiver*k;
    const pulse=full?.5+.5*sin(beat*13):0,swell=1+.13*hot+.03*pulse+.05*r.push,cx=x+dx,cy=y+.46*k+dy,sq=1+.1*jolt;
    drums.put(mix(mix(COPPER,0xff7a2a,q*1.1),0xff3d22,full?.55+.45*pulse:0),cx,cy,0,k*swell*sq,k*(2-sq)*(1+.05*hot),k*swell*sq);
    if(q>.3)halo(cx,cy,-.5,(.75+.35*q+.12*pulse)*k,mix(0,full?0xff8a2a:0xa8401a,q));
    // Bands, feet, valve and the plunger column.
    for(const e of [-.2,.2])brass.put(mix(BRASS,0xffd9a0,hot*.5),cx,cy+e*k,0,.425*k*swell*sq,.055*k,.425*k*swell*sq);
    for(const e of [-1,1])iron.put(DARK,x+e*.27*k,y+.05*k,.05,.12*k,.14*k,.3*k);
    const top=y+g.plate*k-r.push*.24*k+(still?0:max(0,jolt)*.05*k);
    brass.put(0x9a8f9c,cx,(cy+.4*k+top)/2,0,.075*k,max(.04,top-cy-.36*k),.075*k);brass.put(BRASS,cx,cy+.43*k,0,.17*k,.09*k,.17*k);
    brass.put(CREW[c],x,top-.045*k,0,.4*k,.05*k,.34*k);brass.put(0xffd99a,x,top-.012*k,0,.34*k,.03*k,.29*k);
    // Rivets work loose as it climbs.
    for(let j=0;j<7;j++){const e=(j-3)*.42,rr=.43*k*swell,n=still?0:hot*.022*k;beads.put(0x7a3d22,cx+sin(e)*rr+noise(T*40,i*9+j)*n,cy-.2*k+noise(T*37,i*9+j+5)*n,cos(e)*rr+.02,.032*k)}
    // Gauge: six bars you can count from the sofa, and a needle that kicks.
    const z=.47*k*swell+.03,gx=cx,gy=cy+.02*k,R=.335*k;
    dial.put(0x241733,gx,gy,z,R*1.16);dial.put(full?(pulse>.5?0xfff3b0:0xffd23f):0xfff2dc,gx,gy,z+.008,R*.62);
    for(let j=0;j<6;j++){const on=steam>j,e=(225-22.5-45*j)*PI/180,pop=on&&j===steam-1?1+.22*ease.hit(clamp(d/.22)):1;segs.put(on?full?0xffd23f:SOFT[c]:0x53435f,gx,gy,z+.012,R*1.08*pop,R*1.08*pop,1,0,e)}
    const ang=(225-270*clamp(f+(still?0:.03*noise(T*22,i)*q),-.06,1.1))*PI/180;
    bars.put(0xe2283e,gx+cos(ang)*R*.26,gy+sin(ang)*R*.26,z+.03,R*.62,R*.11,.01,0,ang);beads.put(DARK,gx,gy,z+.03,R*.13);
    // My porthole is the only mint light in the works.
    if(i===ctx.me){dial.put(0x1a7f78,x,y+1.52*k,-.80,.49*k);dial.put(ink.mint,x,y+1.52*k,-.79,.46*k);dial.put(0x2bb9ab,x,y+1.52*k,-.78,.36*k)}
    // Leaks: slow wisps when warm, a shrieking jet when full.
    if(q>.45&&!still)for(let j=0;j<(full?5:3);j++){const u=(T*(full?2.6:1.5)+j/(full?5:3)+i*.37)%1,e=j%2?1:-1;puffs.put(0xffffff,cx+e*(.4+u*(full?.42:.24))*k,cy+(.24+u*.34)*k,.1,(.05+.1*u)*k*(1-u*u)*(.5+q*.6))}
   });
   // --- Charges racing down the pipes, then the kick ---
   for(let n=st.pulse.length-1;n>=0;n--){
    const q=st.pulse[n],b=g.bay(w,q.i),R=st.rocket[q.k],lx=g.lane(q.k),run=still?0:.09;q.t+=dt;
    if(q.t<run){
     const u=q.t/run,sx=b.x,sy=b.y+.42*b.k,ex=(q.k?1:-1)*1.2,L1=abs(ex-sx),L2=sy+3.1,d=u*(L1+L2);
     for(let j=0;j<4;j++){const e=max(0,d-j*.22),px=e<L1?sx+(ex-sx)*e/L1:ex,py=e<L1?sy:sy-(e-L1);halo(px,py,.1,.36-.06*j,0xff9a2a);glow.put(0xfff0b8,px,py,.05,.1-.018*j)}
     continue
    }
    if(!q.hit){
     q.hit=true;const big=q.power>.95,mine=q.i===ctx.me,home=ctx.me>=0?w.b[ctx.me]?.team===q.k:true,crowd=2.2/(1+st.size[q.k]);
     R.kick(12+46*q.power*min(1,crowd));st.thrust[q.k]=max(st.thrust[q.k],.3+.7*q.power);
     st.jets.push({k:q.k,t:0,power:q.power});
     fx.burst({x:lx,y:-3,z:.25,n:3+7*q.power,color:[0xffffff,0xffe6c4],speed:2.4*q.power+.8,up:1.3,gravity:-.5,drag:2.6,size:.2,life:.55,shape:'puff'});
     fx.burst({x:lx,y:g.climb(R.x)-.75,z:.3,n:2+6*q.power,color:[0xffd23f,0xff8a2a,SOFT[q.k]],speed:1.6,up:-3,gravity:4,life:.42,size:.07});
     if(big&&(home||ctx.me<0)){ctx.cam.shake((mine?.3:.12)*(ctx.me<0?min(1,crowd):1));if(mine){st.jolt.kick(1.5);ctx.cam.tip(b.x<0?.5:-.5)}else st.jolt.kick(.5)}
    }
    st.pulse.splice(n,1)
   }
   // --- Rockets ---
   [0,1].forEach(k=>{
    const q=a.boilers[k],R=st.rocket[k],lx=g.lane(k),won=done&&st.won?.includes(k);
    // The overshoot is for show. It may not cross the line before the room does.
    const m=still?(R.x=q.distance):min(R.step(dt,q.distance),q.distance>=100?104:98.4),y=g.climb(min(100,m))+(m>100?.03*(m-100):0);
    const th=st.thrust[k]=damp(st.thrust[k],done&&!won?0:done?.3:.1,3.4,dt),{g:body,plate}=set.rockets[k],shake=still?0:th*.02;
    const land=won?still?1:ease.back(clamp((t-a.arrive)/.34)):0,sink=done&&!won?ease.in(clamp((t-a.arrive-.1)/.9)):0;
    const lx1=lx*(1-.36*land)+noise(T*30,k)*shake,stretch=still?0:clamp(R.v*.0022,-.12,.2);
    body.position.set(lx1,y+.74*land-.3*sink+(still||done?0:.02*sin(T*2.6+k*2)),.25);body.scale.set(1-stretch*.6,1+stretch,1-stretch*.6);
    body.rotation.z=still?0:won?(k?.2:-.2)*land+.05*sin(T*20)*clamp(1-(t-a.arrive)/.8):sink?(k?-.12:.12)*sink:.03*sin(T*2.1+k)+.05*th*noise(T*12,k+3);
    const score=a.scores[k];if(st.painted[k]!==score){st.painted[k]=score;plate.paint(c=>{c.fillStyle='#1d1240';c.fillRect(-.3,-.13,.6,.26);c.fillStyle=won?'#ffd23f':'#fff6e2';c.font='1000 .235px ui-rounded,"SF Pro Rounded",system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(score+'m',0,.012,.56)})}
    const nose=body.position.y-.72,h=(.2+1.15*th)*(1+(still?0:.16*sin(T*41+k)));
    flame.put(0xff5a24,lx1,nose-h*.5,.2,.22+.08*th,h,.2,0,PI);flame.put(0xffc93a,lx1,nose-h*.36,.27,.15+.06*th,h*.72,.13,0,PI);flame.put(0xfffbe0,lx1,nose-h*.22,.32,.085+.04*th,h*.45,.07,0,PI);
    halo(lx1,nose-.1,.1,.55+.9*th,0xc0601c);
    // Rail pennants: the race itself, readable without the numbers.
    const dir=k?1:-1,ry=y+.84,lead=st.ahead===k;bars.put(lead?0xffd23f:CREW[k],dir*.13,min(ry,g.climb(100)+.84),-.24,.2*(lead?1.15:1),.13,.05);glow.put(lead?0xfff3b0:0xffffff,dir*.05,min(ry,g.climb(100)+.84),-.2,.055);
    // Bell glow and a haze over the pad that thickens with the crew's heat.
    halo(lx,-3,.2,.5+.5*th,mix(0x3a1408,0xc0501a,th));
    if(!still)for(let j=0;j<4;j++){const u=(T*.55+j/4+k*.4)%1,e=j%2?1:-1;puffs.put(0xffe9d6,lx+e*(.16+.5*u),-3.05+.16*u,.35,(.08+.16*u)*(1-u))}
   });
   // Steam columns chase the rocket up the shaft.
   for(let n=st.jets.length-1;n>=0;n--){
    const q=st.jets[n],lx=g.lane(q.k),y1=g.climb(st.rocket[q.k].x)-.8;q.t+=dt;
    if(q.t>.62||still){st.jets.splice(n,1);continue}
    const u=q.t/.62,head=lerp(-3,y1,ease.out(clamp(q.t/.14))),foot=lerp(-3.1,y1,ease.in(u)),N=min(20,4+Math.ceil(max(0,head-foot)/.19));
    for(let j=0;j<N;j++){const e=j/(N-1),py=lerp(foot,head,e),r=(.15+.17*q.power)*(1-u)*(.65+.7*hash(j*3+n));puffs.put(j%3?0xffffff:0xffdcb8,lx+noise(T*7+j*.8,q.k)*.13,py,.05,r,r*1.2,r)}
   }
   // --- Moon: worried from halfway, wide-eyed on approach ---
   const top=max(st.rocket[0].x,st.rocket[1].x)/100,fear=ease.inOut(clamp((top-.45)/.45)),sq=still?0:clamp(st.moon.step(dt,0),-.3,.4),look=st.rocket[0].x>st.rocket[1].x?-1:1;
   set.moon.scale.set(1+sq*.35,1-sq*.5,1);set.moon.position.y=2.85+(still?0:.03*sin(T*1.1)+sq*.22);
   const my=set.moon.position.y,blink=!still&&(T%4.3)<.13&&!done?.12:1;
   for(const e of [-1,1]){
    glow.put(0xffffff,e*.27,my+.1,-.77,.15+.05*fear,(.17+.08*fear)*blink,.04);glow.put(0x2a1840,e*.27+(top>.03?look*.045:0),my+.1-.07*min(1,.4+top),-.72,.075-.015*fear,(.085-.015*fear)*blink,.03);
    bars.put(0xb98a4e,e*.28,my+.36+.09*fear,-.74,.24,.045,.03,0,-e*(.1+.42*fear))
   }
   glow.put(0x7a3450,0,my-.27,-.75,.1+.03*fear,done?.17:.035+.12*fear,.03);
   halo(0,my,-1.6,2.3,mix(0x4a3a20,0xa07a3a,top));
   // --- Flywheels turn on what each crew is really doing ---
   set.wheels.forEach((q,k)=>{st.spin[k]=damp(st.spin[k],.5+heat[k]/st.size[k]*2.6+5*st.thrust[k],3,dt);q.position.x=(k?1:-1)*(s.outer+2.15);if(!still)q.rotation.z+=(k?-1:1)*st.spin[k]*dt});
   if(!still)for(const [j,x] of [-9.2,-6.6,7.1,9.6].entries())for(let n=0;n<4;n++){const u=(T*.16+n/4+j*.3)%1;puffs.put(0x5b7ea6,x+u*1.3+.2*sin(T+n),.45+u*2.6,-6.2,(.2+.5*u)*(1-u*u))}
   // Lead changes flick the rail; a tight finish tightens the picture.
   st.lead.step(dt,0);fx.vignette(.22+.3*st.tense);
   const mine=w.b[ctx.me];st.press=damp(st.press,mine?mine.steam/6:clamp((heat[0]+heat[1])/w.b.length),6,dt);
   // The rig only moves the lens up and down: a side-on game has no floor to kick.
   if(!still){
    const c=ctx.cam.cam,v=clamp(st.jolt.step(dt,0),-.3,.3)*.5+noise(T*27,8)*.014*(mine?st.press**3:0)+noise(T*23,3)*.02*st.tense;
    c.position.y-=v;c.updateMatrixWorld()
   }
   for(const k of ['drums','brass','iron','beads','glow','dial','segs','puffs','bars','flame','halos'])set[k].end()
  }
 });
 function state61(w,ctx){return ctx.memo('works',()=>{
  const size=[0,1].map(k=>max(1,w.b.filter(p=>p.team===k&&!p.left).length));
  return {size,rig:w.b.map(p=>({stroke:-9,shot:-9,local:-9,fired:-9,vent:-9,seen:p.steam,pend:[],power:0,push:0,lift:p.lift,fill:new Spring(p.steam/6,5.5,.34),jolt:new Spring(0,6,.28)})),
   rocket:w.play.boilers.map(q=>new Spring(q.distance,2.3,.5)),thrust:[.1,.1],spin:[.5,.5],pulse:[],jets:[],painted:[],ahead:0,press:0,tense:0,moon:new Spring(0,3.4,.26),lead:new Spring(0,5,.4),jolt:new Spring(0,7.5,.3)}
 })}
 // One stamp on the plunger. `steam` is the level it brings the gauge to.
 function stroke(ctx,r,i,steam){
  const mine=i===ctx.me,a=ctx.cast.seats[i],x=a?.x??0;
  r.stroke=ctx.time;r.jolt.kick(1.6+.35*steam);r.fill.kick(1.2);ctx.cast.squash(i,.16);
  ctx.sound('61pump',{x,i,pitch:.82+.085*steam,vol:mine?1:ctx.me<0?.42:.6,gap:.03});
  if(mine){ctx.cam.punch(-.004-.002*steam);ctx.buzz(steam>4?'tap':'soft',i)}
  if(a&&!ctx.still)ctx.fx.burst({x:x+(x<0?-.3:.3)*a.size*2,y:a.y-.2,z:.35,n:2,color:0xffffff,speed:.8,up:.9,gravity:-.4,drag:3,size:.09+.012*steam,life:.34,shape:'puff'})
 }
 // Opening the valve: crew thrown up, steam out of both sides, drum slumps.
 function release(w,ctx,st,i,power){
  const r=st.rig[i],b=rules(61).bay(w,i),mine=i===ctx.me,{fx}=ctx,big=power>.95;
  r.shot=ctx.time;r.power=power;r.stroke=-9;r.jolt.kick(-5-9*power);
  for(const d of [-1,1])fx.burst({x:b.x+d*.4*b.k,y:b.y+.55*b.k,z:.3,n:ctx.me<0?2+4*power:3+6*power,color:[0xffffff,0xffe9d2],speed:4.5*power+1,dir:[d,0],spread:.3,up:.9,gravity:-.6,drag:4,size:.13*b.k,life:.5,shape:'puff'});
  fx.glow({x:b.x,y:b.y+.5*b.k,z:.7,r:(.6+.9*power)*b.k,color:0xffd08a,life:.18});
  if(mine&&big)fx.hitStop(i,.05);
  ctx.sound('61blast',{x:b.x,i,vol:(.4+.6*power)*(mine?1:ctx.me<0?.55:.6),pitch:.8+.4*power});
  ctx.buzz(big?'heavy':'hit',i)
 }
 // Decks, back walls, pipes and ladders for one crew size. Built once.
 function scaffolding(kit,root,s,sides){
  const k=s.k,crew=[0,1].map(c=>sides.filter(v=>v===c).length);
  for(const d of [-1,1]){
   const c=d>0?1:0,x0=s.shaft+.06,x1=s.outer+.12,mx=d*(x0+x1)/2,W=x1-x0,wall=c?0x274a7c:0x7a2a4c,dim=c?0x1f3c68:0x64213f;
   for(let r=0;r<s.rows;r++){
    const y=s.ground+r*s.deck*k,h=s.deck*k;
    kit.mesh(root,'box',wall,[mx,y+h/2-.05,-.95],[W,h-.16,.1],{});
    for(let j=0;j<4;j++)kit.mesh(root,'box',dim,[mx,y+h*(.16+.22*j),-.89],[W,.035,.03],{});
    // A round lamp window behind each head keeps faces off a flat wall.
    for(let j=0;j<s.cols;j++){
     const x=d*(s.shaft+(.65+1.3*j)*k),on=r*s.cols+j<crew[c];
     kit.mesh(root,'can',DARK,[x,y+1.52*k,-.9],[.52*k,.1,.52*k],{rx:PI/2});kit.mesh(root,'can',on?c?0x3f7ab8:0xb84a72:dim,[x,y+1.52*k,-.87],[.45*k,.08,.45*k],{rx:PI/2,kind:on?'glow':'toon'});
     if(on){kit.mesh(root,'can',0xd98a3d,[(x+d*s.shaft)/2,y+.42*k,-.4],[.075*k,abs(x-d*s.shaft),.075*k],{rz:PI/2,kind:'gloss'})}
     else{kit.mesh(root,'box',0x8a5a3c,[x,y+.3*k,-.1],[.62*k,.56*k,.5*k],{cast:true});kit.mesh(root,'box',0xc48a55,[x,y+.3*k,.16*k],[.62*k,.08*k,.05],{});kit.mesh(root,'box',0xc48a55,[x,y+.3*k,.17*k],[.08*k,.56*k,.05],{})}
    }
    // Deck: thick boards with a painted nose where the seat names sit.
    kit.mesh(root,'box',0x8a5a3c,[mx,y-.07*k,-.2],[W+.14,.14*k,1.55*1.0],{cast:true});kit.mesh(root,'box',c?0x1c4a94:0xa01d4c,[mx,y-.07*k,.6],[W+.16,.17*k,.08],{});
    kit.mesh(root,'box',0xffc35a,[mx,y+.022*k,.61],[W+.16,.022*k,.09],{});
   }
   kit.mesh(root,'box',c?0x1c4a94:0xa01d4c,[mx,s.top-.02,-.5],[W+.2,.13,1.05],{cast:true});kit.mesh(root,'box',0xffc35a,[mx,s.top+.06,-.5],[W+.24,.035,1.1],{});
   for(const x of [x0-.02,x1])for(const z of [-.75,.45])if(z<0||x>x0)kit.mesh(root,'box',0x8a5a3c,[d*x,(s.ground+s.top)/2,z],[.09,s.top-s.ground,.09],{});
   // Riser that carries every charge down to the bell.
   kit.mesh(root,'can',0xd98a3d,[d*s.shaft,(s.ground+s.top)/2-.3*k,-.4],[.085,s.top-s.ground-.6*k,.085],{kind:'gloss'});
   kit.mesh(root,'can',0xd98a3d,[d*.92,-3.12,-.3],[.085,.6,.085],{rz:PI/2,kind:'gloss'})
  }
  return kit.merge(root)
 }
})();
