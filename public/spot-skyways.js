// Spotlight views: 52 Cloudburst and 53 Rocket Orchard.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,ease,TAU,ink,noise,hash}=S,{sin,cos,abs,min,max,PI}=Math;

 // ---- 52 Cloudburst -------------------------------------------------
 // A floating cloud-top. Two storm walls slide in and lock around a gap.
 // The camera breathes with the danger: it settles lower as the strike
 // nears, slams on the bolt, then lifts to show who is left.
 const sky52=[0x2743c9,0x6fb4ff,0xffe0c2];
 // Same curve the room uses for its safe line.
 const line=(a,t)=>{const u=clamp((t-a.start)/(a.end-a.start-.62));return a.from+(a.finish-a.from)*u*(2-u)};
 S.add(52,{
  look:{sky:sky52,horizon:.5,sun:[.8,.86,.7],glow:0xffe9b0,light:0xfff0d0,fill:0xe6f1ff,ground:0x86a7f0,ambient:1.45,power:2.1,rim:0x9fd4ff},
  bounds:{x:5,z:3.81,top:1.5},span:6.9,tight:.35,dust:0xffffff,hitColor:0xaef7ff,
  build(root,kit){
   const isle=kit.group(root);
   // Cloud island: a flat bright top with a scalloped, shaded underside.
   kit.mesh(isle,kit.slab(10.5,.5,8.1,1),0xf4f8ff,[0,-.27,0],1,{});
   for(let k=0;k<64;k++){
    const a=k/64*TAU,ex=cos(a),ez=sin(a),q=max(abs(ex)/5.15,abs(ez)/3.95),x=ex/q,z=ez/q,r=.42+hash(k)*.38;
    kit.mesh(isle,'ball',k%3?0xffffff:0xdcebff,[x,-.38-hash(k+9)*.12,z],[r*1.15,r*.72,r],{});
    if(k%2)kit.mesh(isle,'ball',0xa9c3f7,[x*.93,-.95-hash(k)*.4,z*.9],[r*1.4,r,r*1.2],{})
   }
   for(let k=0;k<15;k++)kit.mesh(isle,'ball',0xb9d0fb,[(hash(k*3)-.5)*8,-1.05-hash(k)*.9,(hash(k*7)-.5)*5.6],[1.5,.95,1.3],{});
   kit.merge(isle);
   const floor=kit.painted(root,10,7.62,c=>{
    const g=c.createLinearGradient(0,-3.8,0,3.8);g.addColorStop(0,'#b9e1ff');g.addColorStop(1,'#8cc8ff');c.fillStyle=g;c.fillRect(-5,-3.81,10,7.62);
    c.lineCap='round';
    for(let k=0;k<26;k++){const x=(hash(k*5)-.5)*9,z=(hash(k*11)-.5)*6.8,r=.25+hash(k)*.35;c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.07;c.beginPath();c.arc(x,z,r,PI*1.1,PI*1.85);c.stroke()}
   },{y:.005});
   // Far clouds at three depths. The moving lens gives them parallax.
   const far=kit.group(root),bank=[];
   for(let k=0;k<13;k++){
    const g=kit.group(far,(k-6)*4.6+hash(k)*2,-3-hash(k*2)*3.4,-9-hash(k*5)*13);
    for(let j=0;j<4;j++)kit.mesh(g,'ball',j%2?0xffffff:0xd6e6ff,[(j-1.5)*.95,.3*sin(j*2),j*.12],[1.1,.68+.3*(j%3===1),.8],{receive:false});
    kit.merge(g);g.scale.setScalar(1.1+hash(k*9));bank.push({g,x:g.position.x,v:.12+hash(k)*.18})
   }
   // Storm walls: dark billows with a hot leading edge.
   const storm=kit.batch(root,'ball',150,{cast:false}),edge=kit.batch(root,'box',60,{kind:'glow'}),eyes=kit.batch(root,'bead',24,{kind:'glow'});
   const shade=[0,1].map(()=>{const m=new kit.T.Mesh(kit.geo.plane,new kit.T.MeshBasicMaterial({color:0x2a1c6b,transparent:true,opacity:.62,depthWrite:false}));m.renderOrder=1;root.add(m);return m});
   const bolts=kit.batch(root,'box',60,{kind:'glow'}),kite=kit.batch(root,'ball',40,{cast:true});
   return {floor,bank,storm,edge,eyes,shade,bolts,kite}
  },
  camera(w,ctx){
   const a=w.play,left=a.end-ctx.t,tension=a.result?0:clamp(1-left/1.1);
   return {tilt:50-(ctx.still?0:5*ease.inOut(tension))+(ctx.tall?12:0),zoom:1+.045*ease.inOut(tension),include:[a.axis==='x'?{x:a.center,z:0}:{x:0,z:a.center}]}
  },
  press(w,ctx,e){
   const p=w.b[ctx.me],r=2.18;
   ctx.cast.squash(ctx.me,.4);ctx.fx.ring({x:p.x,z:p.z,r,color:0xc9fff6,life:.36,width:.5});
   ctx.sound('whoosh',{i:ctx.me,pitch:1.1});ctx.cam.punch(-.02)
  },
  watch(w,ctx){
   const a=w.play,{fx,cam}=ctx;
   for(const [i,p] of w.b.entries())if(ctx.edge('gust'+i,p.pulse)&&ctx.fresh(p.pulse)){
    if(i!==ctx.me){fx.ring({x:p.originX,z:p.originZ,r:p.power,color:0xc9fff6,life:.36,width:.5});ctx.sound('whoosh',{x:p.x,i,vol:.6})}
    fx.burst({x:p.originX,z:p.originZ,y:.35,n:12,color:[0xffffff,0xaef7ff],speed:6,up:1,gravity:1,drag:3.6,size:.13,life:.34,shape:'puff',radius:.4})
   }
   if(ctx.edge('round',a.round))ctx.sound('pop',{pitch:.8,vol:.4});
   // One tick per beat in the last stretch, then the strike.
   const beat=a.result?-1:Math.ceil((a.end-ctx.t)/.31);
   if(ctx.edge('beat',beat)&&beat>0&&beat<=2)ctx.sound('warn',{pitch:beat===1?1.25:1,vol:.5});
   if(ctx.edge('strike'+a.round,a.result)&&a.result){
    fx.flash(0xfff6c8,.24,.15);cam.shake(.5);cam.punch(.05);ctx.sound('boom',{vol:.8});ctx.sound('zap',{vol:.7});
    const x=a.axis==='x';
    for(const sign of [-1,1])for(let k=0;k<4;k++){
     const u=a.center+sign*(a.radius+.35+hash(k+a.round)*1.3),v=(k-1.5)*(x?1.9:2.5);
     if(abs(u)>(x?4.9:3.7))continue;
     fx.mark({x:x?u:v,z:x?v:u,r:.55,color:0x20104d,life:1.4});fx.burst({x:x?u:v,z:x?v:u,y:.1,n:5,color:[0xffe35c,0xffffff],speed:3,up:4,life:.4,size:.08})
    }
   }
   for(const [i,p] of w.b.entries())if(ctx.edge('singed'+i,!!p.singed)&&p.singed){
    fx.hitStop(i,.11);ctx.cast.hop(i,.7);ctx.buzz('heavy',i);
    fx.burst({x:p.x,z:p.z,y:.6,n:16,color:[0xffe35c,0xffffff,0x7a5cff],speed:4.5,up:4.5,life:.6});
    if(i===ctx.me)ctx.sound('fail',{i})
   }
  },
  scored:(w,p,i,gain)=>({text:gain>1?'ONLY ONE! +2':'+1',color:gain>1?ink.gold:ink.mint,all:gain>1}),
  pose(w,p,i,a,ctx){
   if(ctx.still)return;
   const t=ctx.t,m=a.model;
   m.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*(1+.12*sin(t*9+i)));
   if(p.singed){const u=clamp((t-w.play.end)/.6);a.lean.rotation.z+=TAU*ease.out(u);a.lean.scale.multiplyScalar(1-.35*sin(PI*u))}
  },
  draw(w,ctx,set){
   const a=w.play,t=ctx.t,T=ctx.time,x=a.axis==='x',c=line(a,t),far=x?5:3.81,wide=x?7.62:10,left=a.end-t;
   const hot=!a.result&&left<.62,gone=a.result?clamp((t-a.end)/.42):0,arrive=ease.out(clamp((t-a.start)/.4));
   for(const b of set.bank)b.g.position.x=((b.x+T*b.v+34)%68)-34;
   for(const k of ['storm','edge','eyes','bolts','kite'])set[k].begin();
   [-1,1].forEach((sign,s)=>{
    const front=c+sign*(a.radius+(1-arrive)*2.2+gone*2.6),mid=(front+sign*far)/2,size=max(0,far-sign*front),m=set.shade[s];
    m.visible=size>.02;m.material.opacity=(hot?.72:.55)*(1-gone);m.material.color.setHex(hot?0x5b1450:0x2a1c6b);
    m.position.set(x?mid:0,.03,x?0:mid);m.scale.set(x?size:wide,1,x?wide:size);
    if(size<=.05)return;
    const n=x?9:12;
    for(let k=0;k<n;k++){
     const v=(k-(n-1)/2)*wide/n,puff=.42+.1*sin(T*2.4+k*1.9+s),r=puff*(1-gone);
     // Billows sit behind the lethal line, never over the safe floor.
     for(let j=0;j<3&&j*.95<size;j++){
      const u=front+sign*(.46+j*.95),bob=.12*noise(T*1.1+k,j+s*9);
      set.storm.put(hot&&(k+Math.floor(T*14))%5===0?0xb48cff:[0x6d58c9,0x4c3aa2,0x3a2b86][j],x?u:v,.16+bob,x?v:u,r*1.15,r*(.62+.14*j),r*1.1)
     }
    }
    set.edge.put(hot?ink.coral:0x9d7bff,x?front:0,.06,x?0:front,x?.09:wide,.05,x?wide:.09);
    // Chevrons push the way the wall is moving.
    for(let k=0;k<(x?5:7);k++){const v=(k-(x?2:3))*1.45,u=front+sign*(.3+.22*((T*1.8)%1));for(const j of [-1,1])set.edge.put(hot?ink.gold:0xd9c9ff,x?u:v+j*.09,.075,x?v+j*.09:u,.26,.03,.07,(x?0:PI/2)+sign*j*(x?-.7:.7))}
    if(size>1)for(const k of [-1,1])for(const j of [-1,1]){const v=k*(x?2.2:2.9),u=front+sign*.75;set.eyes.put(hot?0xfff05a:0xffffff,(x?u:v)+j*.17,.52,(x?v:u)+.28,.075,hot?.13:.09,.05)}
    if(a.result&&t-a.end<.3)for(let k=0;k<4;k++){
     const v=(k-1.5)*(x?1.9:2.5),u=a.center+sign*(a.radius+.35+hash(k+a.round)*1.3);if(abs(u)>far)continue;
     for(let j=0;j<6;j++)set.bolts.put(j%2?0xffffff:0xffe35c,(x?u:v)+(j%2?.13:-.13),.35+j*.62,x?v:u,.11,.74,.11,0,j%2?.5:-.5)
    }
   });
   // A soft centre line rewards the tiebreak without a tutorial.
   if(!a.result)for(let k=-3;k<=3;k++)set.edge.put(0xffffff,x?c:k*1.35,.05,x?k*1.05:c,x?.05:.42,.02,x?.42:.05);
   for(const [i,p] of w.b.entries()){
    const o=ctx.cast.seats[i];if(p.left||!o?.base.visible)continue;
    const s=o.size,y=o.y+o.lean.position.y,r=o.lean.rotation.z;
    set.kite.put(0xffffff,o.x,y-.03,o.z,s*1.35,s*.2,s*.8,0,r);
    for(const j of [-1,1])set.kite.put(ctx.fx&&p.singed?0x5a4a7a:S.ink.gold,o.x+j*s*1.22*cos(r),y+j*s*1.22*sin(r),o.z,s*.27,s*.17,s*.42,0,r);
    if(Math.hypot(p.vx,p.vz)>3.4)ctx.fx.trail(i,o.x,y,o.z,i===ctx.me?ink.mint:0xffffff,s*.75,.24)
   }
   for(const k of ['storm','edge','eyes','bolts','kite'])set[k].end()
  }
 });
})();
