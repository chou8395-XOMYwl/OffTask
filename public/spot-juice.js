// Spotlight engine, part 4 of 6: particles, shockwaves, trails, decals,
// score pops and hit-stop. Fixed pools, no allocation in a running frame.
(()=>{
 const S=globalThis.Spot,{clamp,ease,rnd,TAU,hex}=S,{sin,cos,max,min,PI,hypot}=Math;
 function create(T,scene,kit){
  const root=kit.group(scene);
  // --- Particles: beads, shards and confetti strips ---
  const LIMIT=420,live=[],spare=[];
  const shapes={
   bead:kit.batch(root,'bead',200,{kind:'glow'}),
   shard:kit.batch(root,'gem',200,{kind:'glow'}),
   strip:kit.batch(root,'box',140,{kind:'glow'}),
   puff:kit.batch(root,'bead',90,{kind:'toon'})
  };
  // burst({x,y,z,n,color|[colors],speed,up,size,life,shape,gravity,drag,dir:[x,z],spread,spin,floor})
  function burst(o){
   const n=Math.ceil((o.n??10)*api.quality),colors=Array.isArray(o.color)?o.color:[o.color??0xffffff];
   const base=o.dir?Math.atan2(o.dir[1],o.dir[0]):0,spread=o.dir?(o.spread??.7):PI;
   for(let i=0;i<n&&live.length<LIMIT;i++){
    const p=spare.pop()||{},a=base+rnd(-spread,spread),v=(o.speed??3)*rnd(.45,1.1);
    p.x=o.x+cos(a)*(o.radius??0);p.y=(o.y??.4);p.z=o.z+sin(a)*(o.radius??0);
    p.vx=cos(a)*v;p.vz=sin(a)*v;p.vy=(o.up??3)*rnd(.4,1.1);
    p.g=o.gravity??9;p.drag=o.drag??1.6;p.size=(o.size??.09)*rnd(.65,1.25);p.life=p.max=(o.life??.6)*rnd(.7,1.15);
    p.c=colors[i%colors.length];p.shape=shapes[o.shape]?o.shape:'shard';p.r=rnd(TAU);p.w=rnd(-1,1)*(o.spin??12);p.floor=o.floor??.04;
    live.push(p)
   }
  }
  // --- Shockwave rings and flashes: small pools with their own shader ---
  const ringMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color()},a:{value:0},t:{value:.2}},
   vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 u;uniform vec3 c;uniform float a,t;void main(){float r=length(u);
    float e=smoothstep(1.,.965,r)*smoothstep(1.-t-.02,1.-t*.25,r);gl_FragColor=vec4(c,a*e);
    #include <colorspace_fragment>
    }`});
  const rings=Array.from({length:18},()=>{const m=new T.Mesh(kit.geo.plane,ringMat());m.visible=false;m.renderOrder=3;root.add(m);return {m,age:9,life:1}});
  let ringAt=0;
  // ring({x,z,y,r,from,life,color,width,alpha})
  function ring(o){
   const k=rings[ringAt=(ringAt+1)%rings.length];
   Object.assign(k,{age:0,life:o.life??.42,r:o.r??1.5,from:o.from??.15,width:o.width??.3,alpha:o.alpha??.95});
   k.m.position.set(o.x,o.y??.06,o.z);k.m.material.uniforms.c.value.setHex(o.color??0xffffff)
  }
  const glows=Array.from({length:14},()=>{
   const m=new T.Sprite(new T.SpriteMaterial({map:kit.soft,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
   m.visible=false;m.renderOrder=5;root.add(m);return {m,age:9,life:1}});
  let glowAt=0;
  function glow(o){
   const k=glows[glowAt=(glowAt+1)%glows.length];
   Object.assign(k,{age:0,life:o.life??.2,r:o.r??1.4,alpha:o.alpha??.9});
   k.m.position.set(o.x,o.y??.5,o.z);k.m.material.color.setHex(o.color??0xffffff)
  }
  // --- Floor marks that linger: scorches, puddles, skids ---
  const marks=Array.from({length:22},()=>{
   const m=new T.Mesh(kit.geo.plane,new T.MeshBasicMaterial({map:kit.soft,transparent:true,depthWrite:false}));
   m.visible=false;m.renderOrder=1;root.add(m);return {m,age:9,life:1}});
  let markAt=0;
  function mark(o){
   const k=marks[markAt=(markAt+1)%marks.length];
   Object.assign(k,{age:0,life:o.life??2,alpha:o.alpha??.55});
   k.m.position.set(o.x,o.y??.022,o.z);k.m.scale.set((o.r??.6)*2,1,(o.rz??o.r??.6)*2);k.m.rotation.y=o.yaw??0;k.m.material.color.setHex(o.color??0x1d1240)
  }
  // --- Ribbons behind fast movers. One draw call for the whole room ---
  const SEATS=16,LEN=16,ribbon=new T.BufferGeometry(),RP=new Float32Array(SEATS*LEN*6),RC=new Float32Array(SEATS*LEN*8),RI=[];
  for(let s=0;s<SEATS;s++)for(let i=0;i<LEN-1;i++){const a=(s*LEN+i)*2;RI.push(a,a+1,a+2,a+1,a+3,a+2)}
  ribbon.setAttribute('position',new T.BufferAttribute(RP,3).setUsage(T.DynamicDrawUsage));
  ribbon.setAttribute('color',new T.BufferAttribute(RC,4).setUsage(T.DynamicDrawUsage));ribbon.setIndex(RI);
  const ribbons=new T.Mesh(ribbon,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  ribbons.frustumCulled=false;ribbons.renderOrder=2;root.add(ribbons);
  const tails=Array.from({length:SEATS},()=>({pts:[],color:new T.Color(1,1,1),width:.2,on:0}));
  // Call every frame while the mover is fast; it fades by itself after.
  function trail(id,x,y,z,color=0xffffff,width=.24,life=.26){
   const t=tails[id%SEATS];t.color.setHex(color);t.width=width;t.life=life;
   const last=t.pts[0];
   if(last&&hypot(last.x-x,last.z-z)>2.4)t.pts.length=0;
   if(!last||hypot(last.x-x,last.y-y,last.z-z)>.05){t.pts.unshift({x,y,z,age:0});if(t.pts.length>LEN)t.pts.length=LEN}
   else{last.x=x;last.y=y;last.z=z;last.age=0}
  }
  function drawTails(dt){
   for(let s=0;s<SEATS;s++){
    const t=tails[s],pts=t.pts;
    for(const p of pts)p.age+=dt;
    while(pts.length&&pts.at(-1).age>(t.life||.26))pts.pop();
    for(let i=0;i<LEN;i++){
     const p=pts[min(i,pts.length-1)],k=(s*LEN+i)*6,c=(s*LEN+i)*8;
     if(!p||pts.length<2){RP.fill(0,k,k+6);RC[c+3]=RC[c+7]=0;continue}
     const a=pts[max(0,min(i,pts.length-1)-1)],b=pts[min(pts.length-1,i+1)];
     let dx=a.x-b.x,dz=a.z-b.z;const d=hypot(dx,dz)||1,f=clamp(1-p.age/(t.life||.26))*(1-i/LEN),w=t.width*f;
     dx/=d;dz/=d;
     // Lay the ribbon between the floor and the lens so it reads both ways.
     RP[k]=p.x-dz*w;RP[k+1]=p.y+Math.abs(dx)*w*.6;RP[k+2]=p.z+dx*w;RP[k+3]=p.x+dz*w;RP[k+4]=p.y-Math.abs(dx)*w*.6;RP[k+5]=p.z-dx*w;
     for(const q of [c,c+4]){RC[q]=t.color.r;RC[q+1]=t.color.g;RC[q+2]=t.color.b;RC[q+3]=f*.8}
    }
   }
   ribbon.attributes.position.needsUpdate=ribbon.attributes.color.needsUpdate=true
  }
  // --- Score pops and callouts ---
  const labels=new Map();
  function wordmark(text,color){
   const key=text+color;
   if(labels.has(key))return labels.get(key);
   const c=globalThis.document?.createElement('canvas');if(!c?.getContext)return null;
   const g=c.getContext('2d'),font='1000 84px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif';
   g.font=font;c.width=Math.ceil(g.measureText(text).width)+56;c.height=124;
   g.font=font;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=24;g.strokeStyle='#1d1240';
   g.strokeText(text,28,65);g.fillStyle=color;g.fillText(text,28,62);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const out={tex,ratio:c.width/c.height};
   if(labels.size>90){const [k,v]=labels.entries().next().value;v.tex.dispose();labels.delete(k)}
   labels.set(key,out);return out
  }
  const pops=Array.from({length:18},()=>{const m=new T.Sprite(new T.SpriteMaterial({depthTest:false,depthWrite:false,transparent:true}));m.visible=false;m.renderOrder=20;root.add(m);return {m,age:9,life:1}});
  let popAt=0;
  // pop({x,y,z,text,color,size,life,rise})
  function pop(o){
   const art=wordmark(String(o.text),hex(o.color??0xffffff));if(!art)return;
   // Points landing together climb a ladder instead of printing over each other.
   let y=o.y??1.4,step=0;
   for(const q of pops)if(q.age<min(q.life,.5)&&Math.abs(q.x-o.x)<.9&&Math.abs(q.z-o.z)<1)step++;
   y+=min(4,step)*.46;
   const k=pops[popAt=(popAt+1)%pops.length];
   Object.assign(k,{age:0,life:o.life??.85,x:o.x,y,z:o.z,rise:o.rise??.75,size:o.size??.5,ratio:art.ratio});
   k.m.material.map=art.tex;k.m.material.needsUpdate=true
  }
  // --- Full-screen flash and a constant soft vignette ---
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
   uniforms:{c:{value:new T.Color(1,1,1)},a:{value:0},v:{value:.2}},
   vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=vec4(position.xy,-1.,1.);}',
   fragmentShader:`varying vec2 u;uniform vec3 c;uniform float a,v;void main(){float e=v*smoothstep(.55,1.75,dot(u,u));
    float A=a+e*(1.-a);gl_FragColor=vec4(mix(vec3(.05,.02,.14),c,A>0.?a/A:0.),A);}`}));
  screen.frustumCulled=false;screen.renderOrder=30;root.add(screen);
  let flashA=0,flashT=1,flashAge=9,sinceFlash=9;
  // Capped and rate limited: never more than three full-screen flashes a second.
  function flash(color=0xffffff,a=.22,life=.16){
   if(api.still||sinceFlash<.34)return;
   sinceFlash=0;flashA=min(.32,a);flashT=life;flashAge=0;screen.material.uniforms.c.value.setHex(color)
  }
  // --- Hit-stop. Actors hold their contact frame, then catch the room up ---
  const stops=new Map();
  let world=0;
  // hitStop(seats, seconds) freezes only those actors; seats=null holds all.
  function hitStop(seats,secs=.07){
   if(api.still)return;
   secs=min(.13,secs);
   if(seats==null){world=max(world,secs);return}
   for(const i of [].concat(seats))stops.set(i,max(stops.get(i)||0,secs))
  }
  const frozen=i=>world>0||stops.get(i)>0;
  // `gap` is true elapsed time. On a stalled device holds still end on time.
  function update(dt,gap=dt,window=null){
   sinceFlash+=dt;world=max(0,world-gap);
   for(const [i,t] of stops)t<=gap?stops.delete(i):stops.set(i,t-gap);
   for(const b of Object.values(shapes))b.begin();
   for(let i=live.length-1;i>=0;i--){
    const p=live[i];p.life-=dt;
    if(p.life<=0){live[i]=live.at(-1);live.pop();spare.push(p);continue}
    const k=Math.exp(-p.drag*dt);p.vx*=k;p.vz*=k;p.vy=p.vy*k-p.g*dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;
    if(p.y<p.floor&&p.vy<0){p.y=p.floor;p.vy*=-.42;p.vx*=.6;p.vz*=.6;p.w*=.6}
    const u=p.life/p.max,s=p.size*(p.shape==='puff'?(.6+1.1*(1-u))*min(1,u*3):min(1,u*2.4));
    if(p.shape==='strip')shapes.strip.put(p.c,p.x,p.y,p.z,s*1.5,s*.22,s*.75,p.r,p.r*1.3,p.r*.7);
    else if(p.shape==='shard')shapes.shard.put(p.c,p.x,p.y,p.z,s*.62,s*1.25,s*.62,p.r,p.r*.8);
    else shapes[p.shape].put(p.c,p.x,p.y,p.z,s)
   }
   for(const b of Object.values(shapes))b.end();
   for(const k of rings){k.age+=dt;const u=k.age/k.life;if(k.m.visible=u<1){const r=k.from+(k.r-k.from)*ease.out(u);k.m.scale.set(r*2,1,r*2);k.m.material.uniforms.a.value=k.alpha*(1-u*u);k.m.material.uniforms.t.value=max(.04,k.width*(1-u*.8))}}
   for(const k of glows){k.age+=dt;const u=k.age/k.life;if(k.m.visible=u<1){k.m.scale.setScalar(k.r*2*(.7+.3*ease.out(u)));k.m.material.opacity=k.alpha*(1-u)**1.5}}
   for(const k of marks){k.age+=dt;const u=k.age/k.life;if(k.m.visible=u<1)k.m.material.opacity=k.alpha*(1-ease.in(u))}
   for(const k of pops){k.age+=dt;const u=k.age/k.life;if(k.m.visible=u<1){
    const grow=api.still?1:u<.3?ease.back(u/.3):1,s=max(k.size,window?.min??0)*max(.01,grow);
    const reach=window?max(0,window.half-s*k.ratio/2-.1):99;
    k.m.position.set(window?clamp(k.x,window.x-reach,window.x+reach):k.x,k.y+(api.still?.4:k.rise*ease.out(u)),k.z);k.m.scale.set(s*k.ratio,s,1);k.m.material.opacity=clamp((1-u)*4)}}
   drawTails(dt);
   flashAge+=dt;screen.material.uniforms.a.value=flashAge<flashT?flashA*(1-flashAge/flashT):0
  }
  function reset(){live.length=0;stops.clear();world=0;flashAge=9;for(const a of [rings,glows,marks,pops])for(const k of a){k.age=9;k.m.visible=false}for(const t of tails)t.pts.length=0}
  const api={burst,ring,glow,mark,trail,pop,flash,hitStop,frozen,update,reset,quality:1,still:false,
   get count(){return live.length},vignette(v){screen.material.uniforms.v.value=v},
   // Ready-made combinations. Prefer these so ten games share one language.
   impact(x,z,dx,dz,{color=0xfff3b0,power=1,y=.55}={}){
    glow({x,y,z,r:.75+.45*power,color,life:.13});
    ring({x,z,r:.9+.75*power,color,life:.3,width:.42});
    burst({x,y,z,n:9+7*power,color:[color,0xffffff],speed:4+3*power,up:2.4,dir:[dx,dz],spread:.85,size:.1,life:.42,shape:'shard'})
   },
   dust(x,z,n=4,color=0xffffff,dx=0,dz=0){burst({x,z,y:.08,n,color,speed:1.1,up:.75,gravity:.4,drag:3.4,size:.14,life:.44,shape:'puff',...(dx||dz)?{dir:[-dx,-dz],spread:.6}:{}})},
   confetti(x,z,n=26,y=1){burst({x,y,z,n,color:[0xffd23f,0xff4467,0x5bffe4,0xa67bff,0xffffff],speed:3.4,up:6.4,gravity:7.5,drag:1.9,size:.12,life:1.35,shape:'strip',spin:14})}};
  return api
 }
 S.juice={create}
})();
