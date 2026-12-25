// Spotlight views: 52 Cloudburst and 53 Rocket Orchard.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,lerp,ease,TAU,ink,noise,hash,Spring}=S,{sin,cos,abs,min,max,PI,floor,hypot,atan2,sign:sgn}=Math;
 const step=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
 // The 2D guide asks here first. A view registers itself when it is built,
 // so the no-WebGL fallback keeps the guide it already had.
 const overlay=S.overlay||={};

 // ---- Shared by both games ------------------------------------------
 // Camera-facing strips with a taper: lightning, wind, vines and smoke.
 // One draw call however many lines there are.
 function ribbon(kit,parent,cap,{order=4,depth=true}={}){
  const T=kit.T,g=new T.BufferGeometry(),P=new Float32Array(cap*3),C=new Float32Array(cap*4),I=new Uint16Array(cap*4),tint=new T.Color();
  for(const [name,data,n] of [['position',P,3],['color',C,4]])g.setAttribute(name,new T.BufferAttribute(data,n).setUsage(T.DynamicDrawUsage));
  g.setIndex(new T.BufferAttribute(I,1).setUsage(T.DynamicDrawUsage));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,depthTest:depth,side:T.DoubleSide}));
  m.frustumCulled=false;m.renderOrder=order;parent.add(m);
  let v=0,k=0,vy=.7,vz=.7;
  return {mesh:m,begin(pitch){v=k=0;vy=sin(pitch);vz=cos(pitch)},
   // pts is flat x,y,z. width and alpha take 0..1 along the line.
   line(pts,width,color,alpha=1,soft=0){
    const n=pts.length/3;if(n<2||v+n*3>cap)return;
    tint.setHex(color);
    for(let i=0;i<n;i++){
     const a=max(0,i-1)*3,b=min(n-1,i+1)*3,tx=pts[b]-pts[a],ty=pts[b+1]-pts[a+1],tz=pts[b+2]-pts[a+2],u=i/(n-1);
     // Across the line and square to the lens.
     let x=ty*vz-tz*vy,y=-tx*vz,z=tx*vy;const d=hypot(x,y,z)||1,w=(typeof width==='function'?width(u):width)/d,o=typeof alpha==='function'?alpha(u):alpha;
     x*=w;y*=w;z*=w;
     for(let j=-1;j<2;j++){
      const q=v*3,c=v*4;P[q]=pts[i*3]+x*j;P[q+1]=pts[i*3+1]+y*j;P[q+2]=pts[i*3+2]+z*j;
      C[c]=tint.r;C[c+1]=tint.g;C[c+2]=tint.b;C[c+3]=j?o*(1-soft):o;v++
     }
     if(i)for(const j of [0,1]){const q=v-6+j;I[k++]=q;I[k++]=q+1;I[k++]=q+3;I[k++]=q+1;I[k++]=q+4;I[k++]=q+3}
    }
   },
   end(){g.setDrawRange(0,k);m.visible=k>0;g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=g.index.needsUpdate=true}}
 }
 // Cumulus paint. Light follows the height of the whole bank as well as
 // each lump, so overlapping balls melt into one body of cloud.
 const cloudVertex=`varying vec3 n,q;varying float h;varying vec3 tint;uniform float time,lump,world,low,high;
  void main(){
   vec4 c=vec4(0.,0.,0.,1.);vec3 p=position;mat4 M=modelMatrix;
   #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;
   #endif
   vec3 o=(M*c).xyz;float s=dot(o,vec3(2.1,3.7,1.3));
   p*=1.+lump*(sin(p.x*4.3+s)*sin(p.y*3.7+s*1.7+time*.6)+.6*sin(p.z*5.1+s*.6));
   vec4 w=M*vec4(p,1.);q=w.xyz;
   vec3 k=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz));
   n=normalize(mat3(M)*(normal/(k*k)));
   h=mix(position.y*.5+.5,clamp((w.y-low)/(high-low),0.,1.),world);
   tint=vec3(1.);
   #ifdef USE_INSTANCING_COLOR
    tint=instanceColor;
   #endif
   gl_Position=projectionMatrix*viewMatrix*w;
  }`,cloudFragment=`varying vec3 n,q;varying float h;varying vec3 tint;uniform vec3 deep,mid,crest,rim,spark,haze;uniform vec4 fa,fb;uniform vec3 sun;uniform float fog,line,melt,time,lining;
  void main(){
   vec3 N=normalize(n);float l=dot(N,sun)*.5+.5;
   // Low vapour noise breaks each lump up, and the grazing edge fades into
   // the bank behind it, so no single ball keeps its outline.
   float g=sin(q.x*2.3+q.z*1.9+time*.35)*sin(q.z*2.9-q.x*1.1)*.05+sin(q.x*7.1+q.y*5.)*sin(q.z*6.3+q.y*4.)*.022;
   vec3 V=normalize(cameraPosition-q);float e=pow(1.-max(0.,dot(N,V)),2.2);
   float a=mix(l*.46+h*.6,h*.6+.2,e*melt)+g+(tint.r-1.)*.55;
   vec3 c=mix(deep,mid,smoothstep(.2,.64,a));
   c=mix(c,crest,smoothstep(line-.05,line+.16,a)*.7+smoothstep(line+.17,line+.2,a)*.3);
   // Silver lining: light caught along the upper edge of every billow.
   c=mix(c,rim,lining*smoothstep(.12,.62,e)*smoothstep(.05,.7,N.y*.6-N.z*.45));
   float f=fa.w*exp(-dot(q-fa.xyz,q-fa.xyz)*1.5)+fb.w*exp(-dot(q-fb.xyz,q-fb.xyz)*1.5);
   c=mix(c,spark,clamp(f*(1.15-.55*l),0.,.94));
   gl_FragColor=vec4(mix(c,haze,fog),1.);
   #include <colorspace_fragment>
  }`;
 function cumulus(T,o={}){
  const C=c=>({value:new T.Color(c)}),f=x=>({value:x});
  return new T.ShaderMaterial({vertexShader:cloudVertex,fragmentShader:cloudFragment,uniforms:{
   deep:C(o.deep??0x86a8ee),mid:C(o.mid??0xcfe2ff),crest:C(o.crest??0xffffff),rim:C(o.rim??0x223a66),spark:C(o.spark??0xfff6d8),haze:C(o.haze??0x8cc4ff),
   sun:f(new T.Vector3(...o.sun||[-.42,.76,.5]).normalize()),fa:f(new T.Vector4(0,-99,0,0)),fb:f(new T.Vector4(0,-99,0,0)),
   time:f(0),lump:f(o.lump??.07),world:f(o.world??0),low:f(o.low??0),high:f(o.high??1),fog:f(o.fog??0),line:f(o.line??.6),melt:f(o.melt??.5),lining:f(o.lining??0)}})
 }
 // Fixed clouds: list of [x,y,z,rx,ry,rz].
 function puffs(kit,parent,list,material,round){
  const b=kit.batch(parent,round,list.length,{});b.mesh.material=material;b.mesh.receiveShadow=false;
  b.begin();for(const [x,y,z,a,c,d] of list)b.put(0xffffff,x,y,z,a,c??a*.75,d??a);b.end();return b.mesh
 }

 // ---- 52 Cloudburst -------------------------------------------------
 // Gliders on a cloud top. A thunderhead closes in from both sides, rolls
 // to a stop around one bright lane, takes a breath, and strikes.
 const HALF={x:5,z:3.81};
 // Same curve the room uses for its safe line.
 const lane=(a,t)=>{const u=clamp((t-a.start)/(a.end-a.start-.62));return a.from+(a.finish-a.from)*u*(2-u)};
 // Where the show bolts of a round come down. Struck players add their own.
 function targets(a){
  const x=a.axis==='x',out=[];
  for(const s of [-1,1])for(let k=0;k<4;k++){
   const far=x?4.8:3.6,near=a.finish+s*(a.radius+.45),room=far-s*near;
   if(room<.1)continue;
   const u=near+s*room*hash(k*7+a.round*3+s),v=(k-1.5+.5*(hash(k+a.round*5+s*2)-.5))*(x?1.85:2.45);
   // Strokes on the near bank stay short. Only a real hit may cross the lane.
   out.push({x:x?u:v,z:x?v:u,k:k*13+a.round*31+s*5,top:!x&&s>0?.7+.95*(u-near):6.4})
  }
  return out
 }
 // A forked stroke from the cloud base to the floor.
 function stroke(rib,x,z,seed,{reach=1,alpha=1,fat=1,top=6.4}={}){
  const n=13,sx=x+(hash(seed)-.5)*.42*top,pts=[],at=u=>{
   const w=sin(PI*min(1,u*1.05))*.46;
   return [lerp(sx,x,u)+(u<1?(hash(seed+u*97)-.5)*w*(.6+.17*top):0),top*(1-u)+.03,z-(1-u)*.08*top]};
  for(let i=0;i<n;i++){const u=i/(n-1);if(u>reach)break;pts.push(...at(u))}
  const taper=u=>fat*(.5+.5*u);
  const arms=[];
  if(reach===1)for(let b=0;b<3;b++){
   const from=4+b*2+floor(hash(seed+b)*2),way=(b%2?1:-1)*(hash(seed+7)<.5?1:-1),q=[pts[from*3],pts[from*3+1],pts[from*3+2]],line=[...q];
   for(let i=1;i<6;i++)line.push(q[0]+way*(.2*i+.16*(hash(seed+b*9+i)-.5)*2),max(.05,q[1]-(.07+.031*top)*i-.12*hash(seed+b+i*3)),q[2]);
   arms.push(line)
  }
  // Fade in from the cloud base, so a short stroke has no cut end.
  const body=alpha,veil=u=>body*min(1,u*3.2);
  rib.line(pts,u=>.62*taper(u),0x3a12c8,u=>.62*veil(u),1);
  for(const l of arms)rib.line(l,u=>.24*fat*(1-u),0x4a1ee0,.6*alpha,1);
  rib.line(pts,u=>.17*taper(u),0xffb800,veil,.35);
  for(const l of arms)rib.line(l,u=>.085*fat*(1-u*.8),0xffc928,alpha,.2);
  rib.line(pts,u=>.085*taper(u),0xffffff,veil);
  for(const l of arms)rib.line(l,u=>.034*fat*(1-u*.8),0xffffff,alpha)
 }
 function wing(T){
  const s=new T.Shape(),half=[[0,.62],[.5,.32],[1.28,-.3],[1.34,-.62],[.98,-.5],[.62,-.36],[.3,-.46],[0,-.3]];
  half.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));for(let i=half.length-2;i>0;i--)s.lineTo(-half[i][0],half[i][1]);
  const make=(k,h)=>{
   const g=new T.ExtrudeGeometry(s,{depth:h,bevelThickness:.045,bevelSize:.05,bevelSegments:2,curveSegments:2});
   // Shape y runs forward, towards +z once laid flat.
   g.rotateX(PI/2);g.scale(k,1,k);
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){const a=abs(p.getX(i));p.setY(i,p.getY(i)+.2*a*a*.62-.1*abs(p.getZ(i))*(p.getZ(i)>0?1:0))}
   g.computeVertexNormals();return g
  };
  return [make(1,.1),make(.66,.06)]
 }
 S.audio.define('52front',(t,p,v,n)=>{S.audio.hiss(t,{f:130*p,to:420*p,q:.5,len:.75,vol:.2*v,type:'lowpass',pan:n});S.audio.hiss(t,{f:600*p,to:240*p,q:1.2,len:.6,vol:.05*v,at:.15,pan:n})});
 S.audio.define('52tick',(t,p,v,n)=>{for(let i=0;i<3;i++)S.audio.hiss(t,{f:2600*p+i*700,to:1500*p,q:4,len:.03,vol:.09*v,at:i*.035,pan:n});S.audio.tone(t,{f:392*p,to:440*p,len:.12,vol:.07*v,type:'square',pan:n})});
 S.audio.define('52gust',(t,p,v,n)=>{
  S.audio.hiss(t,{f:1500*p,to:380*p,q:2.2,len:.075,vol:.09*v,pan:n}); // the breath in
  S.audio.hiss(t,{f:360*p,to:3100*p,q:.9,len:.26,vol:.24*v,at:.06,pan:n});S.audio.tone(t,{f:150*p,to:470*p,len:.17,vol:.09*v,at:.06,pan:n});
  for(let i=0;i<4;i++)S.audio.hiss(t,{f:900*p,to:700,q:1.5,len:.03,vol:.05*v*(1-i*.2),at:.17+i*.042,pan:n})}); // sail flutter
 S.audio.define('52bolt',(t,p,v,n)=>{
  S.audio.hiss(t,{f:7200,to:1900,q:.5,len:.045,vol:.36*v,type:'highpass',pan:n});
  for(let i=0;i<5;i++)S.audio.hiss(t,{f:5200-i*700,to:900,q:1.6,len:.05,vol:(.22-.03*i)*v,at:.02+i*.027,pan:n});
  S.audio.tone(t,{f:150*p,to:32,len:.5,vol:.42*v,at:.01,pan:n});S.audio.hiss(t,{f:900,to:80,q:.4,len:.58,vol:.34*v,type:'lowpass',at:.05,pan:n})});
 S.audio.define('52fried',(t,p,v,n)=>{for(let i=0;i<6;i++)S.audio.tone(t,{f:(i%2?1500:620)*p,to:300*p,len:.035,vol:.08*v,type:'sawtooth',at:i*.028,pan:n});S.audio.tone(t,{f:640*p,to:120*p,len:.42,vol:.11*v,type:'triangle',at:.17,pan:n})});
 S.audio.define('52solo',(t,p,v,n)=>{[0,7,12,16,19].forEach((k,i)=>S.audio.tone(t,{f:523*p*2**(k/12),len:.5,vol:.075*v,type:'triangle',at:.1+i*.055,pan:n}));S.audio.hiss(t,{f:5200,to:8200,q:2,len:.4,vol:.03*v,at:.2,pan:n})});

 const calm={deep:0x100736,mid:0x34209a,crest:0x8a72f2,rim:0xb9adff},hot={deep:0x1c0436,mid:0x6a128c,crest:0xf23f92,rim:0xffa0b4};
 S.add(52,{
  look:{sky:[0x1c3fd6,0x58b4ff,0xc6f0ff],horizon:.52,sun:[.8,.9,0],glow:0xffe9b0,light:0xfff0d0,fill:0xe6f1ff,ground:0x86a7f0,ambient:1.45,power:2.1,rim:0x9fd4ff},
  bounds:{x:5,z:3.81,top:1.35},span:6.9,tight:.35,dust:0xffffff,hitColor:0xaef7ff,vignette:.14,
  build(root,kit,ctx){
   const T=kit.T,round=new T.SphereGeometry(1,13,9),fine=new T.SphereGeometry(1,18,11),cotton=cumulus(T,{deep:0x6f93e2,mid:0xbdd6ff,line:.66,melt:.2}),list=[];
   // Cloud island: scalloped rim, then a shrinking keel that hangs below.
   for(let k=0;k<58;k++){
    const a=(k+hash(k)*.6)/58*TAU,ex=cos(a),ez=sin(a),q=max(abs(ex)/5.28,abs(ez)/4.08),r=.36+hash(k*3)*.42;
    list.push([ex/q*(1+.012*hash(k)),-.34-hash(k+9)*.16,ez/q,r*1.2,r*.78,r])
   }
   for(let k=0;k<44;k++){
    const d=hash(k*5),a=hash(k*7)*TAU,s=1-d*.72,r=.95-d*.35;
    list.push([cos(a)*4.7*s,-.95-d*2.3,sin(a)*3.4*s,r*1.35,r,r*1.15])
   }
   puffs(kit,root,list,cotton,round);
   const deck=kit.mesh(root,kit.slab(10.3,.4,8,1),0xe9f3ff,[0,-.215,0]);deck.receiveShadow=false;
   kit.painted(root,10,7.62,c=>{
    const g=c.createLinearGradient(0,-3.8,0,3.8);g.addColorStop(0,'#a9e2ff');g.addColorStop(.55,'#8fd2ff');g.addColorStop(1,'#74bdfb');c.fillStyle=g;c.fillRect(-5,-3.81,10,7.62);
    // Vapour curls, drawn as spirals of falling width.
    c.lineCap='round';
    for(let k=0;k<17;k++){
     const x=(hash(k*5)-.5)*9,z=(hash(k*11)-.5)*6.6,r=.35+hash(k)*.5,way=k%2?1:-1;
     for(let i=0;i<22;i++){
      const u=i/22,a=way*(.3+u*4.6),q=r*(1-u*.8);c.strokeStyle='rgba(255,255,255,'+(.42*(1-u*.4))+')';c.lineWidth=.1*(1-u)+.02;
      c.beginPath();c.moveTo(x+cos(a)*q,z+sin(a)*q*.7);const b=a+way*.23,s=r*(1-(u+1/22)*.8);c.lineTo(x+cos(b)*s,z+sin(b)*s*.7);c.stroke()
     }
     c.strokeStyle='rgba(255,255,255,.36)';c.lineWidth=.07;c.beginPath();c.moveTo(x+r*.95,z+.02);c.lineTo(x+r*.95+1.1*hash(k+4),z+.02);c.stroke()
    }
    c.fillStyle='rgba(255,255,255,.75)';
    for(let k=0;k<60;k++){const a=k<34,x=a?(k/33-.5)*10:(k%2?5:-5),z=a?(k%2?3.81:-3.81):((k-34)/25-.5)*7.62;c.beginPath();c.ellipse(x,z,.2+hash(k)*.2,.13+hash(k+3)*.13,0,0,TAU);c.fill()}
   },{y:.005});
   // A sea of cloud below and drifting banks behind: four parallax layers.
   const layers=[];
   for(const [n,z0,z1,y,size,fog,v] of [[34,11,-3,-6.6,1.5,.12,.05],[30,-6,-11,-6.2,1.35,.2,.12],[24,-13,-20,-12.5,2.2,.42,.07]]){
    const l=[];
    for(let k=0;k<n;k++){
     const c=floor(k/4),x=(hash(c*9+n)-.5)*(z0>0?34:58)+(k%4-1.5)*size*1.05,z=lerp(z0,z1,hash(c*3+n)),r=size*(.62+.55*hash(k*7));
     l.push([x,y+(hash(c*5+n)-.5)*size*1.7+(k%4===1||k%4===2?r*.35:0),z,r*1.15,r*.72,r*.8])
    }
    layers.push({m:puffs(kit,root,l,cumulus(T,{fog,haze:z0>0?0xa5d6ff:0x7dbdf8,lump:0,deep:0x6f93e2,mid:0xbdd6ff,line:.64,melt:.25}),fine),v})
   }
   // Weather post on each corner. The socks show which way the front moves.
   const posts=kit.group(root),corners=[[-5.35,-4.05],[5.35,-4.05],[-5.35,4.1],[5.35,4.1]];
   for(const [x,z] of corners){
    kit.mesh(posts,'can',0x2a1c62,[x,.32,z],[.055,.75,.055]);kit.mesh(posts,'can',0xfff8e2,[x,-.1,z],[.15,.16,.15]);kit.mesh(posts,'ball',ink.gold,[x,1.12,z],.1,{kind:'gloss'})
   }
   // Balloons and a far weather station give the horizon something to do.
   const far=[[-8.6,-4.6,-7,ink.coral],[9.4,-5.4,-8.5,ink.gold],[1.6,-7.5,-10.5,0x7a5cff]].map(([x,y,z,c],i)=>{
    const g=kit.group(root,x,y,z);
    for(let k=0;k<7;k++)kit.mesh(g,'ball',k%2?0xfff8e2:c,[cos(k/7*TAU)*.34,0,sin(k/7*TAU)*.34],[.72,1.12,.72],{receive:false});
    kit.mesh(g,'cone',c,[0,-1.05,0],[.55,.7,.55],{receive:false,rx:PI});kit.mesh(g,'box',0x8a4b2c,[0,-1.75,0],[.42,.34,.42],{receive:false});
    kit.merge(g);g.scale.setScalar(1.15+i*.25);return {g,y}
   });
   kit.merge(posts);
   const small=new T.SphereGeometry(1,13,9),stormy=cumulus(T,{...calm,world:.72,low:-.1,high:1.2,lump:.03,line:.7,melt:.9,lining:.85,sun:[-.35,.82,.3]});
   const storm=kit.batch(root,small,300);storm.mesh.material=stormy;storm.mesh.receiveShadow=false;
   const shade=[0,1].map(()=>{const m=new T.Mesh(kit.geo.plane,new T.MeshBasicMaterial({color:0x1b1050,transparent:true,opacity:.8,depthWrite:false}));m.renderOrder=1;root.add(m);return m});
   // The lethal line. Nothing in the storm is ever drawn on its safe side.
   const wall=[0,1].map(()=>{
    const m=new T.Mesh(kit.geo.plane,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},hot:{value:0},live:{value:1},size:{value:new T.Vector2(1,10)}},
     vertexShader:'varying vec2 u;uniform vec2 size;void main(){u=vec2((uv.x-.5)*size.x,uv.y*size.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     // u.x is metres from the line, positive into the storm.
     fragmentShader:`varying vec2 u;uniform float time,hot,live;
      void main(){float x=u.x,z=.022*(sin(u.y*9.+time*17.)+sin(u.y*23.-time*29.));
       float ink=smoothstep(.135,.115,abs(x)),core=smoothstep(.078,.062,abs(x));
       float arc=smoothstep(.034,.016,abs(x-z));
       float teeth=step(.0,x)*step(x,.46)*step(.5,fract(u.y*1.55+x*1.4-time*.55*(1.+hot)))*(1.-x/.5);
       vec3 coral=mix(vec3(1.,.07,.17),vec3(1.,.22,.05),hot*.5);
       vec3 c=mix(coral,vec3(.012,.004,.05),ink*(1.-core));c=mix(c,vec3(1.,.88,.62),arc*core);
       float a=max(ink,teeth*(.62+.38*hot))*live;if(x<-.12)a*=.8;
       gl_FragColor=vec4(c,a);
       #include <colorspace_fragment>
      }`}));
    m.renderOrder=2;root.add(m);return m
   });
   const [frame,trim]=wing(T);
   const bits=kit.batch(root,'box',70,{kind:'glow'}),face=kit.batch(root,'bead',40,{kind:'glow'});
   const sail=kit.batch(root,frame,14),deckle=kit.batch(root,trim,14),sock=kit.batch(root,'cone',16);
   const beam=new T.Mesh(new T.CylinderGeometry(.5,1.1,7,28,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{a:{value:0}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform float a;void main(){gl_FragColor=vec4(1.,.8,.3,a*(1.-u.y)*(.55+.2*sin(u.x*50.)));
     #include <colorspace_fragment>
     }`}));
   beam.visible=false;beam.renderOrder=6;root.add(beam);
   overlay[52]=guide52;
   return {layers,far,corners,storm,stormy,shade,wall,bits,face,sail,deckle,sock,beam,rib:ribbon(kit,root,5200),A:Object.fromEntries(Object.entries(calm).map(([k,c])=>[k,new T.Color(c)])),B:Object.fromEntries(Object.entries(hot).map(([k,c])=>[k,new T.Color(c)])),
    top:new T.Color(),day:new T.Color(0x1c3fd6),dusk:new T.Color(0x2a1a86),mid:new T.Color(0x58b4ff),late:new T.Color(0x7f7cf2)}
  },
  camera(w,ctx){
   // Arrive wide, sink with the closing walls, hold still for the last beat,
   // drop on the bolt, then rise to count who is left.
   const a=w.play,left=a.end-ctx.t,k=a.result?0:ease.inOut(clamp(1-left/1.25)),after=a.result?ease.arch(clamp((ctx.t-a.end)/.6)):0;
   const lean=a.axis==='x'?clamp((a.finish-a.center)*.55,-1,1)*(1-k):0;
   const s={tilt:50-5.5*k+3*after+(ctx.tall?12:0),zoom:1+.055*k-.025*after,roll:lean,include:[a.axis==='x'?{x:a.center,z:0}:{x:0,z:a.center}]};
   // On a tall phone, widen until the bright lane is back in the picture.
   const me=w.b[ctx.me];const wide=ctx.memo('wide',()=>({x:6.9})),want=me&&a.axis==='x'?clamp(2*(abs(me.x-a.center)-a.radius*.2+.5),6.9,8.4):6.9;
   // Slower than the lens itself, so the frame and its centre move together.
   wide.x=S.damp(wide.x,want,2.2,ctx.dt);if(me&&ctx.W/ctx.H<.82&&!ctx.still&&!ctx.preview)s.span=wide.x;
   if(ctx.still){s.tilt=50+(ctx.tall?12:0);s.roll=0;s.zoom=1}
   return s
  },
  press(w,ctx,e){
   const p=w.b[ctx.me],g=ctx.memo('gust',()=>[]);
   g[ctx.me]={at:ctx.time,x:p.x,z:p.z,r:2.18,own:true};
   ctx.cast.squash(ctx.me,.55);ctx.cam.punch(-.022);ctx.sound('52gust',{i:ctx.me});return false
  },
  shoved(w,p,i,ctx){
   ctx.hit(p.x,p.z,p.shoveX??0,p.shoveZ??0,{seats:[i,p.shoveBy].filter(k=>k>=0),power:.95,color:0xaef7ff,sound:'smack',y:.5});ctx.cast.squash(i,.34);
   ctx.fx.burst({x:p.x,z:p.z,y:.45,n:8,color:0xffffff,speed:3.2,up:1.4,gravity:.6,drag:3,size:.17,life:.45,shape:'puff',dir:[p.shoveX||0,p.shoveZ||0],spread:.5});return false
  },
  watch(w,ctx){
   const a=w.play,{fx,cam}=ctx,g=ctx.memo('gust',()=>[]);
   for(const [i,p] of w.b.entries())if(ctx.edge('gust'+i,p.pulse)&&ctx.fresh(p.pulse)&&!(g[i]&&ctx.time-g[i].at<.5)){
    g[i]={at:ctx.time,x:p.originX,z:p.originZ,r:p.power};ctx.cast.squash(i,.5);ctx.sound('52gust',{x:p.x,i,vol:.7})
   }
   // The breath in lasts 80 ms, then the ring leaves the wing.
   for(const [i,q] of g.entries())if(q&&!q.gone&&ctx.time-q.at>=.08){
    q.gone=true;ctx.cast.squash(i,-.5);
    fx.ring({x:q.x,z:q.z,y:.1,r:q.r,from:.35,color:0xffffff,life:.32,width:.32,alpha:.8});
    fx.burst({x:q.x,z:q.z,y:.25,n:8,color:[0xffffff,0xaef7ff],speed:7,up:.8,gravity:.4,drag:3.6,size:.08,life:.34,radius:.45})
   }
   if(ctx.edge('round',a.round)){ctx.sound('52front',{vol:.8});if(a.round===10){fx.pop({x:cam.state.x,y:1.6,z:-1.4,text:'LAST STRIKE!',color:ink.gold,size:.62,life:1.2});ctx.sound('bell',{pitch:.75})}}
   const beat=a.result?-1:Math.ceil((a.end-ctx.t)/.31);
   if(ctx.edge('beat',beat)&&beat>0&&beat<=2){ctx.sound('52tick',{pitch:beat===1?1.26:1,vol:.9});if(!ctx.still)cam.shake(.1)}
   if(ctx.edge('strike'+a.round,a.result)&&a.result){
    const q=ctx.memo('bolts',()=>({}));q.at=a.end;q.list=targets(a).map(b=>({...b,fat:.8}));
    fx.flash(0xfff0b8,.12,.13);cam.shake(.55);cam.punch(.06);cam.kick(0,1,.12);ctx.sound('52bolt');ctx.buzz([18],ctx.me);
    for(const b of q.list){fx.mark({x:b.x,z:b.z,r:.6,color:0xffd23f,life:.4,alpha:.95});fx.burst({x:b.x,z:b.z,y:.12,n:6,color:[0xffe35c,0xffffff,ink.coral],speed:3.4,up:4.6,life:.45,size:.085})}
    for(const [i,p] of w.b.entries())if(p.singed&&!p.left){
     q.list.push({x:p.x,z:p.z,k:i*17+a.round*7,fat:1.2,hit:true,
      // A stroke on the near bank must not cross the safe lane on screen.
      top:a.axis==='z'&&p.z>a.center?max(1.15,(p.z-a.center-a.radius)*Math.tan(cam.state.pitch)+.1):7.5});
     fx.mark({x:p.x,z:p.z,r:.85,color:0x1a0b40,life:1.6,alpha:.8});fx.ring({x:p.x,z:p.z,r:1.35,color:0xffe35c,life:.34,width:.4});
     fx.glow({x:p.x,y:.7,z:p.z,r:1.7,color:0xfff2b0,life:.2});fx.hitStop(i,.13);ctx.buzz('heavy',i);
     fx.burst({x:p.x,z:p.z,y:.6,n:13,color:[0xffe35c,0xffffff,0x7a5cff],speed:4.6,up:4.8,life:.6});
     ctx.sound('52fried',{x:p.x,i,vol:i===ctx.me?1:.6});if(i===ctx.me)cam.shake(.35)
    }
    // Alone in the sky: the sun comes out for one player.
    const solo=a.saved===1&&w.b.filter(p=>!p.left&&p.started).length>1?w.b.findIndex(p=>!p.left&&p.started&&!p.singed):-1;
    if(solo>=0){
     const p=w.b[solo];ctx.memo('solo',()=>({})).i=solo;ctx.memo('solo').at=a.end;
     ctx.sound('52solo',{x:p.x});fx.confetti(p.x,p.z,30,1.2);fx.ring({x:p.x,z:p.z,r:1.9,color:ink.gold,life:.55,width:.3});ctx.buzz('win',solo);
     if(ctx.me<0)cam.hero(p.x,p.z,.6,.45)
    }
   }
  },
  scored:(w,p,i,gain)=>({text:gain>1?'ONLY ONE! +2':'+1',color:gain>1?ink.gold:ink.mint,all:gain>1,sound:gain>1?'gem':'coin'}),
  pose(w,p,i,o,ctx){
   const a=w.play,t=ctx.t,m=o.model,T=ctx.time,g=ctx.memo('gust',()=>[])[i],age=g?T-g.at:9;
   const speed=hypot(p.vx,p.vz);
   // Balance like a surfer: arms out, one dipping into the turn.
   if(!ctx.still){
    const tip=clamp(p.vx*.09,-.5,.5);
    m.arms.forEach((arm,k)=>{const s=k?1:-1;arm.rotation.z+=s*(.95+.1*sin(T*7+i))-tip});
    o.lean.rotation.z+=clamp(-p.vx*.045,-.3,.3);o.lean.rotation.x+=clamp(p.vz*.03,-.18,.2);
    m.feet.forEach(f=>{f.rotation.x=0;f.position.z=.27});
    if(age<.08){const u=age/.08;o.lean.scale.y*=1-.26*u;o.lean.scale.x*=1+.16*u;m.arms.forEach((arm,k)=>arm.rotation.z-=(k?1:-1)*1.5*u)}
    else if(age<.5){const u=(age-.08)/.42;o.lean.position.y+=.34*ease.arch(u);o.body.rotation.y+=TAU*ease.out(u);m.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*.9*(1-u))}
    if(!a.result&&a.end-t<.62&&abs(p[a.axis]-lane(a,t))>a.radius)o.lean.position.x+=.028*sin(T*70+i);
    if(p.singed){
     const u=t-a.end;
     if(u<.15){o.lean.scale.y*=1.26;o.lean.scale.x*=.84;o.lean.position.x+=.05*sin(T*120);o.lean.position.y+=.12;m.arms.forEach((arm,k)=>arm.rotation.z=(k?1:-1)*1.25)}
     else{
      // Tumble about the belly, not the feet, or the body dives through the floor.
      const k=clamp((u-.15)/.45),q=TAU*ease.out(k)*(i%2?1:-1),h=o.size;o.lean.rotation.z+=q;o.lean.position.x+=h*sin(q);o.lean.position.y+=h*(1-cos(q))+.35*ease.arch(k);o.lean.scale.multiplyScalar(1-.3*sin(PI*k))}
    }else if(a.result&&p.started){const k=clamp((t-a.end-.08)/.5);m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*.9*ease.arch(k))}
   }else if(p.singed)o.lean.rotation.z=.5*(i%2?1:-1)
  },
  draw(w,ctx,set){
   const a=w.play,t=ctx.t,T=ctx.still?0:ctx.time,x=a.axis==='x',c=lane(a,t),far=x?HALF.x:HALF.z,wide=x?7.62:10,left=a.end-t,me=w.b[ctx.me];
   const warm=a.result?0:step(.85,.5,left),charge=a.result?0:clamp(1-left/.62),gone=a.result?ease.inOut(clamp((t-a.end-.12)/.44)):0,arrive=ease.out(clamp((t-a.start)/.34));
   const late=clamp((a.round-1)/9),blast=a.result?max(0,1-(t-a.end)/.3):0,u=set.stormy.uniforms,pitch=ctx.cam.state.pitch;
   // Evening gathers as the storms get tighter, and the sky holds its breath.
   const sky=ctx.kit.sky.material.uniforms;
   sky.top.value.copy(set.day).lerp(set.dusk,late*.9);sky.mid.value.copy(set.mid).lerp(set.late,late*.75).multiplyScalar(1-.22*charge+.35*blast);
   ctx.fx.vignette(.14+.2*charge*(me&&abs(me[a.axis]-c)>a.radius?1.6:.5));
   if(!ctx.still)for(const [k,l] of set.layers.entries())l.m.position.x=5*sin(T*l.v*.4+k*2);
   for(const [i,f] of set.far.entries()){f.g.position.y=f.y+.22*sin(T*.7+i*2);f.g.rotation.y=T*.12}
   for(const k of ['deep','mid','crest','rim'])u[k].value.copy(set.A[k]).lerp(set.B[k],warm*.8);
   u.spark.value.setHex(blast>0?0xfff3c4:0xb58cff);
   u.time.value=T*2.2;
   for(const k of ['storm','bits','face','sail','deckle','sock'])set[k].begin();
   set.rib.begin(pitch);
   // Sheet lightning wanders through the banks and quickens before a strike.
   const flick=ctx.still?.25:max(0,noise(T*(5+16*charge),2))*(.35+.75*charge);
   const th=pitch,fy=sin(th),fz=cos(th);
   [-1,1].forEach((s,j)=>{
    const front=c+s*(a.radius+(1-arrive)*2.4+gone*(far-s*c-a.radius+.4)),size=max(0,far-s*front),mid=(front+s*far)/2,m=set.shade[j],L=set.wall[j],near=!x&&s>0;
    m.visible=L.visible=size>.02;
    if(!m.visible){u[j?'fb':'fa'].value.set(0,-99,0,0);return}
    m.position.set(x?mid:0,.02,x?0:mid);m.scale.set(x?size:wide,1,x?wide:size);
    m.material.opacity=.84*(1-gone);m.material.color.setHex(warm>.5?0x3a0b45:0x1b1050);
    // Metres across the line run into the storm on both sides.
    const q=L.material.uniforms;q.time.value=T;q.hot.value=warm;q.live.value=1-gone*gone;q.size.value.set(1,wide);
    L.position.set(x?front:0,.035,x?0:front);L.rotation.y=x?(s>0?0:PI):(s>0?-PI/2:PI/2);L.scale.set(1,1,wide);
    const spot=floor(T*(3+5*charge))+j*7,at=[(hash(spot)-.5)*wide*.8,.5+hash(spot+3)*min(size,2.6)];
    u[j?'fb':'fa'].value.set(x?front+s*at[1]:at[0],.55,x?at[0]:front+s*at[1],flick*1.3+blast*2.4);
    // Everyone inside is given a clearing, so a body is never buried.
    const inside=w.b.filter(p=>!p.left&&s*(p[a.axis]-front)>-.35);
    const put=(d,v,y,r,ry,c=0xffffff)=>{
     let k=clamp((size+.12-d)/.4);if(k<=.12)return;
     const X=x?front+s*d:v,Z=x?v:front+s*d;
     for(const p of inside){const e=hypot((X-p.x)/.95,(Z-p.z-.22)/1.05);k*=.22+.78*step(.55,1.15,e)}
     set.storm.put(c,X,y*k,Z,r*k*1.12,ry*k,r*k*1.05)
    };
    // Shelf cloud: a low rolling lip, then banks that climb behind it.
    // Height stays under the sight line, so the near wall hides no floor.
    const lip=near?.5:.42,n=x?17:23;
    for(let k=0;k<n;k++)for(let l=0;l<2;l++){
     const f=T*(1.5+.7*warm)+k*2.4+l*PI,r=(.235+.09*hash(k*3+l))*(.86+.2*sin(f));
     put(lip+.02+.16*cos(f)+.12*l,(k-(n-1)/2+.4*(hash(k+l*9)-.5))*wide/n,.09+.13*sin(f),r,r*.86,0xd8d8d8)
    }
    const nv=x?11:15,nd=9;
    for(let d=0;d<nd;d++){
     const D=.78+d*.56;if(D-.3>size)break;
     for(let k=0;k<nv;k++){
      const h=hash(k*13+d*7+j*31),v=(k-(nv-1)/2+(d%2?.5:0)+(h-.5)*.7)*wide/nv;if(abs(v)>wide/2+.1)continue;
      const e=D+(hash(k*5+d*3)-.5)*.34,r=.29+.44*hash(k*7+d+j)**1.5,tone=clamp(.84+.26*noise(v*.7+d*.5+j*9,4),.55,1)*255|0,cap=min(near?.74:x?.8:1.02,.12+.62*e),swell=.05*sin(T*1.3+k*1.7+d*2.1);
      put(e,v,max(.06,cap-r*.78)+swell,r,r*.8,tone*0x10101)
     }
    }
    // The thunderhead's face hunts along the wall after its nearest prey.
    const F=ctx.memo('face'+j,()=>({v:0,look:0}));
    let prey=me&&!me.left?me:null,best=99;
    if(!prey)for(const p of w.b){const d=abs(p[a.axis]-front);if(!p.left&&d<best){best=d;prey=p}}
    const goal=clamp((prey?.[x?'z':'x']??0)+(size>0&&prey&&s*(prey[a.axis]-front)>-.5?1.55*(prey[x?'z':'x']>0?-1:1):0),-wide/2+1.2,wide/2-1.2);
    F.v=ctx.still?goal:S.damp(F.v,goal,1.8,ctx.dt);
    const big=clamp((size-.5)/1.1)*(1-gone);
    if(big>.25){
     const D=min(1.32,size*.62),r=.66*big,X=x?front+s*D:F.v,Z=x?F.v:front+s*D,Y=.4*big+(ctx.still?0:.04*sin(T*2+j)),puff=charge*(a.result?0:1);
     for(const [dx,dy,dz,k] of [[0,0,0,1],[-.72,-.12,.02,.66],[.74,-.1,.04,.7],[-.36,.3,-.3,.62],[.38,.32,-.28,.66]])set.storm.put(0xffffff,X+dx*r*(1+.1*puff),max(.05,Y+dy*r),Z+dz*r,r*k*1.12,r*k*.86,r*k);
     const P=(A,B,C=.98)=>[X+A*r,Y+B*r*fz+C*r*fy,Z-B*r*fy+C*r*fz],eye=warm>.5?0xfff05a:0xffffff,open=1+.35*puff,lx=clamp(((prey?.x??0)-X)*.05,-.06,.06),ly=prey?clamp((Z-prey.z)*.05,-.06,.06):0;
     for(const k of [-1,1]){
      set.face.put(eye,...P(k*.34,.12),.185*r,.235*r*open,.09*r,0,0,-th);
      set.face.put(0x1a0838,...P(k*.34+lx*2,.1+ly*2,1.07),.085*r,.115*r,.05*r,0,0,-th);
      set.bits.put(0x120630,...P(k*.35,.4+.05*puff,1.04),.42*r,.115*r,.08*r,0,k*(.38+.2*puff),-th)
     }
     set.face.put(0x120630,...P(0,-.3,1.02),(.2+.1*puff)*r,(.07+.2*puff)*r,.06*r,0,0,-th);
     if(puff>.3)set.face.put(ink.gold,...P(0,-.3,1.09),.16*r*puff,.13*r*puff,.05*r,0,0,-th)
    }
    // Rain only falls where the bolt will.
    if(!ctx.still)for(let k=0;k<13;k++){
     const d=.5+hash(k*3+j)*(size-.4),v=(hash(k*17+j)-.5)*wide,f=(T*2.4+hash(k*5))%1;if(d>size)continue;
     set.bits.put(0xc4c9ff,(x?front+s*d:v)+.12*f,1.9*(1-f),x?v:front+s*d,.022,.34*(1-gone),.022,0,-.12)
    }
   });
   // The centre line pays out on a tie. A row of small lamps marks it.
   if(!a.result)for(let k=-3;k<=3;k++)set.bits.put(k%2?0xffffff:ink.gold,x?c:k*1.35,.03,x?k*1.05:c,.13,.03,.13,PI/4);
   for(const [i,[X,Z]] of set.corners.entries())for(let k=0;k<3;k++){
    const v=clamp((a.finish-c)*1.4+(x?0:.2),-1,1),r=.15-.035*k,bob=ctx.still?0:.12*sin(T*6+i+k*.8);
    set.sock.put(k%2?0xffffff:ink.coral,X+(x?sgn(v||1)*(.16+k*.2):.1),.98-k*.05+bob*k*.4,Z+(x?.05:sgn(v||1)*(.14+k*.16)),r,.24,r,0,x?-sgn(v||1)*1.5:0,x?0:sgn(v||1)*1.5)
   }
   // Lightning. A thin feeler gropes down first, the stroke lands on the
   // exact frame of judgement, then one restrike and an afterglow.
   const q=ctx.memo('bolts',()=>({}));
   if(!a.result&&left<.2&&left>0&&!ctx.still)for(const b of targets(a).slice(0,5))stroke(set.rib,b.x,b.z,b.k,{reach:.3+.55*(1-left/.2),alpha:.55,fat:.3,top:b.top});
   if(q.list&&t-q.at<.36){
    const g=t-q.at,off=!ctx.still&&g>.11&&g<.155;
    if(!off)for(const b of q.list)stroke(set.rib,b.x,b.z,b.k+(!ctx.still&&g>.13?100:0),{alpha:clamp((.36-g)/.2)**1.5,top:b.top,fat:b.fat*(1-.4*clamp(g/.36))})
   }
   const solo=ctx.memo('solo',()=>({i:-1,at:-9})),shine=solo.i>=0?ease.arch(clamp((t-solo.at)/.95)):0,star=ctx.cast.seats[solo.i];
   set.beam.visible=shine>0&&!!star;if(set.beam.visible){set.beam.position.set(star.x,3.4,star.z);set.beam.material.uniforms.a.value=.75*shine;set.beam.rotation.y=T*.4}
   const gusts=ctx.memo('gust',()=>[]),tips=ctx.memo('tips',()=>[]);
   for(const [i,p] of w.b.entries()){
    const o=ctx.cast.seats[i];if(p.left||!o?.base.visible)continue;
    const s=o.size*(w.b.length>8?1.12:1.22),r=o.lean.rotation,spin=p.singed&&t-a.end>.15,yaw=o.yaw*.75,X=o.x+o.lean.position.x*.4,Y=o.y+(age(gusts[i],ctx)<.5?o.lean.position.y*.75:0)-.005,g=age(gusts[i],ctx);
    const dip=g<.08?-.07*g/.08:0,roll=clamp(r.z,-7,7)*(spin?1:1.25);
    set.sail.put(p.singed?0x3d3157:o.ink,X,Y+dip,o.z,s,s,s,yaw,roll,r.x*1.2);
    set.deckle.put(p.singed?0x6a5c86:i===ctx.me?0xd9fff6:0xfff8e2,X,Y+dip+.045*s,o.z+.02,s,s,s,yaw,roll,r.x*1.2);
    // Vapour peels off both wingtips when the glider is really moving.
    const h=tips[i]||=[],v=hypot(p.vx,p.vz),cy=cos(yaw),sy=sin(yaw);
    if(!ctx.still){
     for(const e of h)e.age+=ctx.dt;while(h.length&&h.at(-1).age>.3)h.pop();
     if(v>2.4&&!p.singed){const last=h[0];if(!last||hypot(last.x-X,last.z-o.z)>.09)h.unshift({x:X,z:o.z,y:Y+.18,c:cy*s*1.25,s:sy*s*1.25,k:step(2.4,6.5,v),age:0});if(h.length>12)h.length=12}
     if(h.length>2)for(const e of [-1,1]){const pts=[X+e*cy*s*1.25,Y+.18-e*0,o.z-e*sy*s*1.25];for(const d of h)pts.push(d.x+e*d.c,d.y,d.z-e*d.s);set.rib.line(pts,f=>.055*(1-f)*(.4+h[0].k),i===ctx.me?0x9cfff0:0xffffff,f=>.9*(1-f))}
    }
    // Gust: three crescents of wind curl outwards and thin as they go.
    const G=gusts[i];
    if(G&&g<.5){
     if(g<.08)for(let k=0;k<5&&!ctx.still;k++){const A=k/5*TAU+i,R=1.15*(1-g/.08)+.35;set.rib.line([G.x+cos(A)*R,.3,G.z+sin(A)*R,G.x+cos(A+.25)*(R+.28),.3,G.z+sin(A+.25)*(R+.28),G.x+cos(A+.4)*(R+.6),.3,G.z+sin(A+.4)*(R+.6)],f=>.05*(1-f),0xffffff,.8)}
     else{const f=clamp((g-.08)/(ctx.still?.42:.34)),R=.4+(G.r-.4)*ease.out(f);
      for(let k=0;k<3;k++){const pts=[],A=k/3*TAU+(ctx.still?0:f*2.6)+i;for(let e=0;e<=11;e++){const z=A+e/11*1.55,q=R*(1-.16*(1-e/11));pts.push(G.x+cos(z)*q,.26,G.z+sin(z)*q)}
       set.rib.line(pts,e=>.17*sin(PI*e)*(1-f*.75),0x2f7de8,.4*(1-f*f));set.rib.line(pts,e=>.115*sin(PI*e)*(1-f*.75),0xffffff,1-f*f)}}
    }
    if(p.singed&&!ctx.still){const g=t-a.end;if(g>.12)for(let k=-1;k<2;k++){const pts=[],R=clamp((g-.12)/.3);for(let e=0;e<7;e++)pts.push(X+k*.16+.13*sin(e*1.1+T*5+k*2)*(e/6),o.y+.75*o.size+e*.2*R,o.z+.1);set.rib.line(pts,f=>.05+.12*f,0x35294f,f=>.75*(1-f)*clamp((.62-g)*5),.8)}}
    // Static crawls over anyone who was struck.
    if(p.singed&&t-a.end<.26&&!ctx.still)for(let k=0;k<3;k++){
     const A=floor(T*22)*2.1+k*2,pts=[];for(let e=0;e<6;e++)pts.push(X+cos(A+e*.5)*o.size*(.95+.35*hash(A+e)),o.y+o.lean.position.y+o.size*(.4+e*.32),o.z+.5*o.size+sin(A+e)*.1);
     set.rib.line(pts,.032,k?0xffe35c:0xffffff,1)
    }
   }
   for(const k of ['storm','bits','face','sail','deckle','sock','rib'])set[k].end()
  }
 });
 const age=(g,ctx)=>g?ctx.time-g.at:9;
 // Coral collar at the height of the wing, with an arrow towards safety.
 // Only the near half is drawn, so it wraps the glider and not the face.
 function guide52(w,me,{ctx:c,project}){
  const a=w.play,t=w.visualT??w.t,def=globalThis.PartyCore.festival.games[52];if(a.result||t-a.start<.34)return true;
  c.save();c.lineCap=c.lineJoin='round';
  for(const [i,p] of w.b.entries()){
   if(p.left||!p.started||me>=0&&i!==me)continue;
   const off=p[a.axis]-lane(a,t);if(abs(off)<=a.radius)continue;
   const [x,y,u]=project(p.x,p.z,def.height(w,p)),r=.62*u,s=off>0?-1:1,ax=a.axis==='x'?s:0,az=a.axis==='x'?0:s,go=.86+.09*sin(t*14),squash=.74;
   for(const [color,width] of [['#1d1240',max(5,u*.11)],['#ff4467',max(2.5,u*.06)]]){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y+.05*u,r,r*squash,0,.12*PI,.88*PI);c.stroke()}
   const X=x+ax*go*u,Y=y+.05*u+az*go*u*(az<0?1.72:squash),k=max(7,u*.17);
   c.save();c.translate(X,Y);c.rotate(atan2(az,ax));c.beginPath();c.moveTo(k,0);c.lineTo(-k*.55,-k);c.lineTo(-k*.2,0);c.lineTo(-k*.55,k);c.closePath();
   c.strokeStyle='#1d1240';c.lineWidth=max(4,u*.08);c.stroke();c.fillStyle='#ffd23f';c.fill();c.restore()
  }
  c.restore();return true
 }

 // ---- 53 Rocket Orchard ---------------------------------------------
 // Side-on race up through an orchard at sundown. Everyone rides a fruit
 // rocket with a trampoline on its nose. Feet touch down on the beat, the
 // spring loads, and then the rocket fires the lot of them up the vine.
 const M=.21,GOAL=60,FRUIT=[0xff355a,0xff961d,0xa859eb,0xff588e];
 const gap53=n=>n<=3?1.9:n<=4?1.72:n<=6?1.5:n<=8?1.32:n<=10?1.18:1.06,size53=n=>min(.5,.345*gap53(n));
 const lane53=(n,i)=>(i-(n-1)/2)*gap53(n),foot=n=>3.35*size53(n),padAt=(n,h)=>foot(n)+M*h;
 const peak=n=>2.15*size53(n);
 // Climb with a hard shove and a small overshoot, inside the room's window.
 function height53(p,t,still){
  const u=clamp((t-p.lift)/.46);if(u>=1||still&&u>.6)return p.height;
  return lerp(p.from,p.height,ease.out(u)+(still?0:.055*sin(PI*clamp((u-.45)/.55))))
 }
 // 0 at take-off, 1 at touchdown. The landing is always the shared beat.
 function hop53(a,ms){
  if(!a.active)return 1;
  const off=a.start+(a.turn===1?130:415);return clamp((ms-off)/(a.beat-off))
 }
 const tall53=a=>.74+.3*clamp((a.beat-a.start-950)/650);
 S.audio.define('53tick',(t,p,v,n)=>{S.audio.tone(t,{f:1180*p,to:1050*p,len:.045,vol:.09*v,type:'triangle',pan:n});S.audio.tone(t,{f:1770*p,len:.16,vol:.04*v,at:.012,pan:n})});
 S.audio.define('53lock',(t,p,v,n)=>{S.audio.tone(t,{f:620*p,to:930*p,len:.05,vol:.12*v,type:'triangle',pan:n});S.audio.hiss(t,{f:2600,to:1700,len:.025,vol:.08*v,pan:n})});
 S.audio.define('53boing',(t,p,v,n)=>{
  S.audio.hiss(t,{f:1500,to:300,q:.7,len:.05,vol:.17*v,pan:n});S.audio.tone(t,{f:170*p,to:74*p,len:.13,vol:.24*v,pan:n});
  for(let i=0;i<4;i++)S.audio.tone(t,{f:(i%2?300:215)*p*(1+.06*i),to:(i%2?215:300)*p,len:.055,vol:.08*v*(1-i*.2),type:'triangle',at:.05+i*.05,pan:n})});
 S.audio.define('53flop',(t,p,v,n)=>{S.audio.tone(t,{f:200*p,to:92*p,len:.16,vol:.12*v,type:'triangle',pan:n});S.audio.hiss(t,{f:700,to:240,q:.6,len:.16,vol:.08*v,at:.03,pan:n})});
 S.audio.define('53launch',(t,p,v,n)=>{
  S.audio.tone(t,{f:120*p,to:640*p,len:.16,vol:.16*v,type:'triangle',pan:n}); // the spring lets go
  S.audio.hiss(t,{f:260*p,to:1700*p,q:.5,len:.42,vol:.27*v,type:'lowpass',at:.02,pan:n});S.audio.hiss(t,{f:3600,to:900,q:.8,len:.3,vol:.09*v,at:.03,pan:n});S.audio.tone(t,{f:84*p,to:46,len:.36,vol:.26*v,at:.02,pan:n})});
 S.audio.define('53perfect',(t,p,v,n)=>[0,4,7,12].forEach((k,i)=>S.audio.tone(t,{f:784*p*2**(k/12),len:.26,vol:.07*v,type:'triangle',at:.03+i*.042,pan:n})));
 S.audio.define('53bell',(t,p,v,n)=>{for(const [f,l,g] of [[523,1.3,.13],[1046,.9,.07],[1571,.6,.05],[2510,.3,.04]])S.audio.tone(t,{f:f*p,len:l,vol:g*v,pan:n});S.audio.hiss(t,{f:5200,to:2600,len:.04,vol:.12*v,pan:n})});

 // One merged, vertex-coloured fruit per kind. Radius 1, nose up.
 function fruits(real){
  const T=real.T,low={ball:new T.SphereGeometry(1,13,9),bead:new T.SphereGeometry(1,7,5),can:new T.CylinderGeometry(1,1,1,14),cone:new T.ConeGeometry(1,1,7)},kit={mesh:(g,k,...o)=>real.mesh(g,low[k]||k,...o),merge:real.merge},leaf=0x3fbf4e,dark=0x1f8f58,out=[];
  const common=g=>{
   kit.mesh(g,'can',0x2a1a4a,[0,-1.02,0],[.42,.26,.42]);kit.mesh(g,'can',ink.gold,[0,-1.13,0],[.5,.09,.5]);
   for(const [x,z,k] of [[-.86,.1,1],[.86,.1,-1],[0,-.8,0]]){kit.mesh(g,'ball',leaf,[x,-.78,z],[.2,.56,.36],{rz:k*-.62});kit.mesh(g,'ball',0x9bea58,[x*1.03,-.74,z+.1],[.07,.46,.3],{rz:k*-.62})}
   kit.mesh(g,'can',0x7a4524,[0,.98,0],[.34,.2,.34]);
   kit.mesh(g,real.geo.ball,0x1d1240,[0,0,.98],[.56,.45,.14]);kit.mesh(g,real.geo.ball,0xfff8e2,[0,0,1.04],[.48,.375,.14])
  };
  const crown=(g,n,c=leaf)=>{for(let k=0;k<n;k++){const a=k/n*TAU+.3;kit.mesh(g,'ball',k%2?c:dark,[cos(a)*.42,.86,sin(a)*.42],[.42,.09,.2],{ry:-a,rz:-.32})}};
  const kinds=[g=>{ // strawberry
    kit.mesh(g,new T.LatheGeometry([[0,-1],[.34,-.9],[.7,-.42],[.94,.15],[.9,.58],[.6,.86],[0,.95]].map(([x,y])=>new T.Vector2(x,y)),22),0xff2f52);
    for(let k=0;k<30;k++){const y=.62-(k%5)*.3,a=k/6*TAU+(k%5)*.55,r=[.9,.95,.88,.74,.55][k%5];kit.mesh(g,'bead',0xffe08a,[cos(a)*r,y,sin(a)*r],[.045,.075,.045])}crown(g,8)},
   g=>{ // orange, with a cut segment band
    kit.mesh(g,real.geo.ball,0xff9416,[0,0,0],[.98,.95,.98]);kit.mesh(g,'ball',0xffc04a,[-.34,.42,.62],[.24,.15,.12],{rz:.5});
    for(let k=0;k<22;k++){const a=hash(k)*TAU,y=(hash(k+5)-.5)*1.5,r=Math.sqrt(1-y*y*.98)*.97;kit.mesh(g,'bead',0xe56f00,[cos(a)*r,y*.95,sin(a)*r],.035)}crown(g,5)},
   g=>{ // grapes
    for(const [y,r,n,s] of [[.55,.56,7,.38],[.05,.6,7,.4],[-.45,.4,5,.38],[-.8,.12,2,.34]])for(let k=0;k<n;k++){const a=k/n*TAU+y*3;kit.mesh(g,'ball',k%2?0x9b4be8:0xb668ff,[cos(a)*r,y,sin(a)*r],s);if(sin(a)>-.2)kit.mesh(g,'bead',0xe9c9ff,[cos(a)*r-.11,y+.16,sin(a)*r+s*.84],[.07,.05,.03])}crown(g,5)},
   g=>{ // dragon fruit
    kit.mesh(g,real.geo.ball,0xff4c93,[0,0,0],[.86,.98,.86]);
    for(let k=0;k<20;k++){const row=k%4,a=k/5*TAU+row*.6,y=.62-row*.38,r=Math.sqrt(max(0,1-y*y))*.84;kit.mesh(g,'cone',row%2?0xb8f05a:0x74d65a,[cos(a)*r,y,sin(a)*r],[.15,.42,.09],{ry:-a+PI/2,rx:.55})}crown(g,6,0x8be05a)}];
  for(const make of kinds){const g=new T.Group();make(g);common(g);kit.merge(g);out.push(g.children[0])}
  return out
 }
 // Bunting and height plates, drawn once as a wide transparent strip.
 function garland(kit,parent,w,h,px,draw){
  const T=kit.T,c=globalThis.document?.createElement('canvas');let tex=null;
  if(c?.getContext){c.width=px;c.height=Math.round(px*h/w);const g=c.getContext('2d');g.scale(px/w,px/w);g.translate(w/2,0);draw(g);tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4}
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));m.renderOrder=1;parent.add(m);return m
 }
 const FONT='px ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif';
 S.add(53,{
  look:{sky:[0x2f9fe6,0xffe3a6,0xffc98a],horizon:.34,sun:[.7,.5,0],light:0xffe6b0,fill:0xfff0da,ground:0xe59a6a,ambient:1.5,power:2.1,key:[-5,8,9],rim:0xff9a5a,rimPower:1.7,bounds:[.01,.01]},
  bounds:{x:6,z:1,top:4},follow:false,marker:true,shadows:false,names:false,vignette:.12,dust:0xfff0d0,
  build(root,kit,ctx){
   const T=kit.T,wide=new T.TorusGeometry(1,.08,6,36).rotateX(PI/2),thin=new T.TorusGeometry(1,.08,5,22).rotateX(PI/2),fine=new T.SphereGeometry(1,13,9),haze=0xe9f6cf,trunks=kit.group(root),bark=0x8a4f2d;
   const green=[],leafy=(fog,o)=>green[green.length]=cumulus(T,{deep:0x0e6b56,mid:0x27a864,crest:0xa4e65c,haze,fog,lump:.035,line:.62,melt:.35,sun:[-.5,.7,.5],...o});
   // Meadow with mown stripes that run to the horizon.
   const plain=kit.mesh(root,'plane',new T.MeshBasicMaterial({color:0xbfe6a4}),[0,-.02,-54],[190,1,78]);
   kit.mesh(root,'plane',0x57c65a,[0,-.03,-10],[90,1,34],{receive:false});
   kit.painted(root,40,28,c=>{
    c.fillStyle='#57c65a';c.fillRect(-20,-14,40,28);
    for(let k=0;k<20;k++){c.fillStyle=k%2?'#4dbb55':'#68d064';c.beginPath();const a=(k-10)*3.1,b=(k-10)*.95;c.moveTo(a,14);c.lineTo(a+3.1,14);c.lineTo(b+.95,-14);c.lineTo(b,-14);c.fill()}
    for(let k=0;k<150;k++){c.fillStyle=['#fff3c4','#ffffff','#ffb3c8','#ffd23f'][k%4];c.beginPath();c.ellipse((hash(k)-.5)*39,(hash(k+400)-.5)*27,.07,.11,0,0,TAU);c.fill()}
   },{y:.005}).mesh.position.z=-1;
   // Tufts, daisies and windfalls close to the lens. They stay under the pads.
   const front=kit.group(root);
   for(let k=0;k<46;k++){
    const x=(hash(k*3)-.5)*19,z=1.9+hash(k*5)*5.2,q=.6+.7*hash(k);
    if(k%5<3)for(let j=-1;j<2;j++)kit.mesh(front,'cone',j?0x2f9d4c:0x46b954,[x+j*.09*q,.13*q,z],[.05*q,(.36-.08*abs(j))*q,.04*q],{rz:-j*.35,receive:false});
    if(k%5===3){kit.mesh(front,'can',0x2f9d4c,[x,.12,z],[.02,.24,.02],{receive:false});for(let j=0;j<6;j++)kit.mesh(front,'bead',k%2?0xffffff:0xffb3c8,[x+cos(j/6*TAU)*.08,.26+sin(j/6*TAU)*.08,z],[.05,.05,.02],{receive:false});kit.mesh(front,'bead',ink.gold,[x,.26,z+.02],.045,{receive:false})}
    if(k%5===4){kit.mesh(front,'bead',FRUIT[k%4],[x,.12,z],.13,{receive:false});kit.mesh(front,'bead',0x3fbf4e,[x+.05,.25,z],[.08,.02,.04],{receive:false})}
   }
   kit.merge(front);
   // Rows of trees. Each row sits deeper in the evening haze.
   const spin=[];
   for(const [n,z,y,r,fog,step] of [[8,-5,2.7,1.2,.3,3.6],[10,-9,3.5,1.55,.5,4.2],[11,-15,4.6,2.2,.68,5.6]]){
    const l=[];
    for(let k=0;k<n;k++){
     const x=(k-(n-1)/2)*step+(hash(k*3+n)-.5)*1.3,Y=y+(hash(k*7+n)-.5)*1.2,s=r*(.85+.35*hash(k+n));
     for(let j=0;j<6;j++){const a=j/6*TAU+k;l.push([x+cos(a)*s*.72,Y+sin(a)*s*.42+(j===1?s*.45:0),z+sin(a*2)*.35,s*.74,s*.64,s*.62])}
     kit.mesh(trunks,'can',new T.Color(bark).lerp(new T.Color(haze),fog).getHex(),[x,Y/2-.2,z-.1],[.15*r,Y,.15*r],{receive:false});
     if(fog<.4)for(let j=0;j<4;j++)kit.mesh(trunks,'bead',new T.Color(FRUIT[(k+j)%2?0:1]).lerp(new T.Color(haze),fog).getHex(),[x+(hash(k*9+j)-.5)*s*1.8,Y+(hash(k*5+j)-.62)*s*1.1,z+s*.78],.13*s,{receive:false})
    }
    puffs(kit,root,l,leafy(fog),fine)
   }
   // Hills, and a windmill turning on the ridge.
   const hills=[];for(let k=0;k<9;k++)hills.push([(k-4)*9.5+hash(k)*3,-1.5,-30-hash(k*3)*8,8.5,4+hash(k*7)*3.4,5]);
   puffs(kit,root,hills,leafy(.72,{lump:0}),fine);
   const mill=kit.group(root,6.8,4.3,-20);kit.mesh(mill,'can',0xffe9c4,[0,-1.3,0],[.75,3.4,.75],{receive:false});kit.mesh(mill,'cone',0xd98a6a,[0,.8,0],[1,1.1,1],{receive:false});kit.merge(mill);
   const sails=kit.group(mill,0,.1,1);for(let k=0;k<4;k++)kit.mesh(sails,'box',0xfff6e0,[cos(k*PI/2)*1.35,sin(k*PI/2)*1.35,0],[.5,2.3,.06],{rz:k*PI/2+PI/2,receive:false});kit.merge(sails);spin.push(sails);
   // Crates and baskets by the launch pads.
   for(let k=0;k<9;k++){const x=(k-4)*2.35+hash(k)*.7,z=-1.9-hash(k*3)*.8,s=.34+.12*hash(k*5);kit.mesh(trunks,'box',k%2?0xc98247:0xb06a38,[x,s*.6,z],[s*2.2,s*1.2,s*1.5],{receive:false});kit.mesh(trunks,'box',0xe9ad6c,[x,s*.6,z+s*.77],[s*2.3,s*.22,.03],{receive:false});for(let j=0;j<5;j++)kit.mesh(trunks,'bead',FRUIT[(k+j)%4],[x+(j-2)*s*.42,s*1.3,z+(j%2)*.12],s*.32,{receive:false})}
   kit.merge(trunks);
   // Sun that sinks as the race climbs, then a field of early stars.
   const sun=kit.mesh(root,new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0xfff3bd,fog:false}),[-9,8,-60],5.2);sun.renderOrder=-20;
   const halo=new T.Sprite(new T.SpriteMaterial({map:kit.soft,color:0xffd98a,transparent:true,opacity:.75,depthWrite:false}));halo.position.set(-9,8,-61);halo.scale.setScalar(30);halo.renderOrder=-21;root.add(halo);
   const stars=kit.batch(root,'gem',70,{kind:'glow'});stars.begin();for(let k=0;k<70;k++)stars.put(k%4?0xfff8e2:0xffd9f0,(hash(k)-.5)*62,14+hash(k*3)*20,-42,.09+.1*hash(k*7));stars.end();
   // Clouds fill the climb at three depths.
   const banks=[];
   for(const [n,z,lo,hi,size,fog,v] of [[7,-5.5,7,17,.55,.05,.16],[10,-12,8,20,1.15,.24,.1],[9,-24,9,22,2.4,.45,.05]]){
    const l=[];for(let k=0;k<n*4;k++){const c=floor(k/4),j=k%4;l.push([((c/n+hash(c+n)*.1)-.5)*(z<-20?64:z<-10?40:22)+(j-1.5)*size*.95,lerp(lo,hi,hash(c*3+n))+(j===1||j===2?size*.24:0),z+j*.1,size*(.85+.3*hash(k)),size*(.45+.2*(j%3>0)),size*.6])}
    banks.push({m:puffs(kit,root,l,cumulus(T,{deep:0xd9789a,mid:0xffc9b0,crest:0xfffaec,haze:0xffc39a,fog,lump:.02,line:.6,melt:.3}),fine),v})
   }
   // The two old giants that carry the finish. draw() stands them clear
   // of the outer lanes whatever the seat count.
   const giants=[-1,1].map(s=>{
    const g=kit.group(root),l=[];
    for(let k=0;k<15;k++){const y=k*1.12;kit.mesh(g,'can',k%2?0x8a4f2d:0x96582f,[s*.16*sin(k*.9),y+.5,-1.6],[.36-.008*k,1.2,.36-.008*k],{receive:false,rz:.1*cos(k*.9)});
     if(k>1)for(let j=0;j<3;j++)l.push([s*(-.35+1.35*hash(k*3+j)),y+hash(k*7+j)*.8,-1.7+(j-1)*.45,.62+.3*hash(k+j),.45+.16*hash(k*5+j),.55]);
     if(k%2)for(let j=0;j<2;j++)kit.mesh(g,'ball',FRUIT[(k+j)%4],[s*(.1+.75*j),y+.05-.3*j,-.98],.17,{kind:'gloss'})}
    for(let k=0;k<5;k++)kit.mesh(g,'ball',0x7c4527,[cos(k*1.3)*.42,.05,-1.55+sin(k*1.3)*.35],[.34,.22,.3],{receive:false});
    kit.merge(g);puffs(kit,g,l,leafy(.05),fine);return g
   });
   const gate=kit.group(root),beam=kit.mesh(gate,'can',0x96582f,[0,2.95,-1.6],[.2,1,.2],{rz:PI/2,receive:false});
   const arch=[];for(let k=0;k<19;k++)arch.push([(k-9)/18,3+.16*sin(k*2.1),-1.55+(k%2?.2:-.2),.05,.34+.13*hash(k),.42]);
   const top=puffs(kit,gate,arch,leafy(0,{lump:0}),fine);kit.mesh(gate,'can',0x7a4524,[0,2.78,-1.45],[.05,.5,.05],{receive:false});
   const bell=kit.group(gate,0,2.5,-1.35),brass=new T.LatheGeometry([[.72,-.95],[.7,-.84],[.5,-.62],[.42,-.1],[.27,.16],[0,.24]].map(([x,y])=>new T.Vector2(x,y)),26);
   kit.mesh(bell,brass,new T.MeshPhongMaterial({color:0xffc21e,shininess:80,specular:0xfff0b0,emissive:0x7a3c00,side:T.DoubleSide}));kit.mesh(bell,'ball',0x7a4524,[0,-1,0],.15);
   // Bunting every ten metres, checkers at sixty.
   const marks=[10,20,30,40,50].map(h=>({h,m:garland(kit,root,24,.9,2048,c=>{
    c.lineCap='round';c.strokeStyle='#2c7a3f';c.lineWidth=.06;
    for(let k=-6;k<6;k++){c.beginPath();c.moveTo(k*2,.12);c.quadraticCurveTo(k*2+1,.42,k*2+2,.12);c.stroke();
     for(let j=1;j<8;j++){const u=j/8,x=k*2+u*2,y=.12+.3*2*u*(1-u);if(abs(((x+100)%2)-1)>.42)continue;c.fillStyle=['#ff4467','#ffd23f','#fff8e2','#7a5cff'][(j+k+12)%4];c.beginPath();c.moveTo(x-.1,y);c.lineTo(x+.1,y);c.lineTo(x,y+.24);c.fill()}}
    c.textAlign='center';c.textBaseline='middle';
    for(let k=-5;k<=5;k++){const x=k*2;c.fillStyle='#4a2a5e';c.beginPath();c.roundRect?.(x-.5,.06,1,.56,.2);c.fill();c.fillStyle='#fff8e2';c.font='1000 .4'+FONT;c.fillText(h+'m',x,.35)}
   })}));
   const tape=garland(kit,root,24,1.05,2048,c=>{
    for(let k=0;k<80;k++)for(let j=0;j<2;j++){c.fillStyle=(k+j)%2?'#1d1240':'#fff8e2';c.fillRect(-12+k*.3,.1+j*.3,.31,.31)}
    c.fillStyle='#ffd23f';c.fillRect(-12,.03,24,.08);c.fillRect(-12,.69,24,.08);c.textAlign='center';c.textBaseline='middle';
    for(let k=-4;k<=4;k++){const x=k*2.5;c.fillStyle='#ff4467';c.strokeStyle='#1d1240';c.lineWidth=.07;c.beginPath();c.roundRect?.(x-.95,.04,1.9,.72,.26);c.fill();c.stroke();c.fillStyle='#fff8e2';c.font='1000 .46'+FONT;c.fillText('FINISH',x,.42)}
   });
   // Rockets, one instanced mesh per fruit.
   const rockets=fruits(kit).map(m=>{const b=kit.batch(root,m.geometry,12);b.mesh.material=kit.mat(0xffffff,'toon',{vertexColors:true});return b});
   const glow={outer:kit.batch(root,'cone',16,{kind:'glow'}),mid:kit.batch(root,'cone',16,{kind:'glow'}),core:kit.batch(root,'cone',16,{kind:'glow'})};
   const lamp=new T.Sprite(new T.SpriteMaterial({map:kit.soft,color:0xffc21e,transparent:true,depthWrite:false}));lamp.renderOrder=2;root.add(lamp);
   const set={green,plain,air:[new T.Color(haze),new T.Color(0xf2a7a6)],field:[new T.Color(0xbfe6a4),new T.Color(0xd98f9b)],spin,sun,halo,stars,banks,giants,gate,beam,top,bell,marks,tape,rockets,lamp,flame:glow,
    ring:kit.batch(root,thin,64,{}),bed:kit.batch(root,'ball',14),blob:kit.batch(root,'plane',12,{kind:'glow'}),cue:kit.batch(root,wide,14,{kind:'glow'}),edge:kit.batch(root,wide,14,{kind:'glow'}),leaf:kit.batch(root,'bead',190),gem:kit.batch(root,'gem',60,{kind:'glow'}),
    rib:ribbon(kit,root,4200,{order:0}),glint:ribbon(kit,root,900),sky:[[0x5cbcec,0x3b1f9c],[0xfff0c6,0xff7894],[0xffd79c,0xffc26a]].map(q=>q.map(c=>new T.Color(c)))};
   // Only the far side of a slightly larger ring is drawn: an ink outline.
   // Soft blobs stand in for the shadow map, which this scene climbs out of.
   set.blob.mesh.material=new T.MeshBasicMaterial({map:kit.soft,transparent:true,opacity:.5,depthWrite:false});set.blob.mesh.renderOrder=0;
   set.edge.mesh.material=kit.mat(0xffffff,'glow',{side:T.BackSide});
   overlay[53]=(w,me,o)=>guide53(w,me,o,ctx);
   return set
  },
  camera(w,ctx){
   // Hold the pack, climb with it, and look up at the bell for the last
   // jumps. A phone keeps its own rocket centred; the ladder shows the rest.
   const n=w.b.length,a=w.play,t=ctx.t,s=size53(n),live=w.b.map((p,i)=>({p,i})).filter(q=>!q.p.left);
   const y=p=>padAt(n,height53(p,t,ctx.still));let lo=99,hi=-99,lead=0,at=0;
   for(const {p,i} of live){const h=y(p);lo=min(lo,h);if(h>hi){hi=h;at=i}lead=max(lead,p.height)}
   const last=step(38,57,lead),open=!ctx.still&&a.active?step(a.open-120,a.beat,t*1000):0,half=(n-1)/2*gap53(n)+.86,top=padAt(n,GOAL)+2.25;
   let x=0,l,r,z=.4,tilt=13-7*last;
   if(ctx.phone&&w.b[ctx.me]){
    const me=w.b[ctx.me],h=y(me),X=lane53(n,ctx.me),win=ctx.tall?min(2*half,4.25):3,m=max(0,half-win/2+.3);
    // Drift towards rivals who are close enough to share the picture.
    let pull=0;for(const {p,i} of live)if(i!==ctx.me)pull+=clamp((y(p)-h)*.35,-.3,.3)/max(1,live.length-1);
    x=ctx.tall?clamp(X,-m,m)-(n>1?.33:0):clamp(X,-1,1)*.4;l=x-win/2;r=x+win/2;
    lo=h-2.95*s;hi=h+peak(n)+(ctx.tall?3.5:3)*s;const lift=pull+(me.height>=45?.35:0);lo+=min(0,lift);hi+=max(0,lift)
   }else{
    lo-=2.95*s;hi=lerp(hi+peak(n)+2.2*s,max(top,hi+peak(n)+2.2*s),last*(ctx.still?0:1));l=-half;r=half;
    if(!ctx.still)x=lane53(n,at)*.1*last
   }
   const mid=(lo+hi)/2,k=v=>v-mid+.4;
   return {points:[{x:l,z:0,y:k(lo)},{x:r,z:0,y:k(lo)},{x:l,z:0,y:k(hi)},{x:r,z:0,y:k(hi)}],x,y:mid-.4,z:0,tilt,lead:0,zoom:ctx.still?1:1+.022*open,roll:ctx.still||ctx.phone?0:-clamp(lane53(n,at)*.16,-.8,.8)*last}
  },
  press(w,ctx,e){
   // The verdict is a step away. The body answers now: a tuck and a click.
   const o=ctx.cast.seats[ctx.me],m=ctx.memo('tap',()=>({}));m.at=ctx.time;
   ctx.cast.squash(ctx.me,.26);ctx.sound('tick',{i:ctx.me,pitch:1.2});
   if(o)ctx.fx.ring({x:o.x,z:.1,y:ctx.memo('deck',()=>[])[ctx.me]??o.y,r:size53(w.b.length)*1.7,color:0xffffff,life:.2,width:.35});return false
  },
  scored(w,p,i,gain,ctx){
   // Points ride above the top of the next hop, clear of every face.
   const n=w.b.length,s=size53(n),mine=i===ctx.me,end=gain>1000,best=gain===5||end;ctx.cast.hop(i,.12);
   if(!mine&&ctx.me>=0&&!(end&&w.play.first===p.finishMs))return false;
   ctx.fx.pop({x:lane53(n,i),y:padAt(n,p.height)+peak(n)+(mine?2.1:2.45)*s,z:.2,rise:.16,life:.8,text:end?(ctx.me<0||!mine?(p.finishMs/1000).toFixed(2)+'s':'FINISH!'):best&&mine?'PERFECT!':'+'+gain+'m',color:best?ink.gold:ink.mint,size:mine?best?.46:.42:(.66*s+.06)*clamp(ctx.cam.state.dist/12.4,1,1.9)});
   ctx.sound(best?'53perfect':'pop',{x:lane53(n,i),i,vol:ctx.me<0?.55:1});return false
  },
  watch(w,ctx){
   const a=w.play,n=w.b.length,s=size53(n),ms=ctx.t*1000,{fx,cam}=ctx,deck=ctx.memo('deck',()=>[]),K=springs(ctx,n);
   const live=(p,i)=>!p.left&&p.finishMs==null&&ctx.cast.seats[i];
   if(ctx.edge('open',a.active&&ms>=a.open?a.turn:a.turn-1)&&a.active&&ms>=a.open)ctx.sound('53tick',{vol:.8});
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const x=lane53(n,i),y=deck[i]??padAt(n,p.height),mine=i===ctx.me;
    if(ctx.edge('tap'+i,p.pressTurn)&&p.pressTurn===a.turn&&ctx.once('tap'+i+'/'+a.turn)){
     const best=p.amount===5;
     ctx.sound('53lock',{x,i,pitch:best?1.35:1,vol:ctx.me<0?.4:1});
     if(mine||ctx.me<0)fx.ring({x,z:0,y:y+.04,r:s*(best?2.1:1.6),color:best?ink.gold:ink.mint,life:.3,width:.4});
     if(ms>=a.beat){K[i].load.goal=.8;K[i].load.kick(5)}
    }
    if(ctx.edge('early'+i,p.earlyAt)&&p.earlyAt!=null&&mine){ctx.sound('tick',{i,pitch:.55});K[i].no=ctx.time}
    // The rocket fires. Everything that was squeezed lets go at once.
    if(ctx.edge('lift'+i,p.lift)&&ctx.fresh(p.lift)){
     const best=p.gain===5,k=K[i];k.load.goal=0;k.load.kick(best?-30:-22);k.streak=best?(k.streak||0)+1:0;k.best=best;
     ctx.cast.squash(i,best?-.85:-.6);
     if(!p.from)fx.burst({x,z:-.1,y:y-3*s,n:best?9:6,color:[0xfff0d0,0xffd7b0],speed:1.9,up:-1.2,gravity:.3,drag:2.6,size:.2*s*2,life:.7,shape:'puff',floor:.1});
     fx.burst({x,z:.1,y:y-2.6*s,n:best?14:7,color:best?[ink.gold,0xffffff,0xff961d]:[0xff961d,ink.coral],speed:1.6,up:-3.2,gravity:3,size:.085,life:.45,floor:.03});
     if(best){fx.glow({x,y:y-.1,z:.2,r:1.25,color:ink.gold,life:.22});fx.burst({x,z:.2,y:y+.15,n:8,color:[ink.gold,0xffffff],speed:2.6,up:3.4,gravity:5,size:.1,life:.55,floor:-9})}
     ctx.sound('53launch',{x,i,pitch:(best?1.12:.95)+.03*min(5,k.streak),vol:ctx.me<0?.55:1});
     if(mine){cam.shake(best?.3:.16);cam.punch(best?-.05:-.025);ctx.buzz(best?'heavy':'hit',i)}else if(ctx.me<0)cam.shake(best?.07:.03);
     if(floor(p.from/10)<floor(p.height/10)&&(mine||ctx.me<0)){fx.burst({x,z:-1,y:padAt(n,floor(p.height/10)*10),n:7,color:[0x6ad65a,0xb6ee5c,ink.coral],speed:2.2,up:1.6,gravity:4,drag:1.5,size:.1,life:.8,shape:'strip',floor:-9});if(mine)ctx.sound('bell',{i,pitch:.8+.1*floor(p.height/10),vol:.7})}
    }
    if(ctx.edge('done'+i,p.finishMs)&&p.finishMs!=null){
     fx.confetti(x,.2,mine||ctx.me<0?26:12,y+1);fx.ring({x,z:0,y,r:1.7,color:ink.gold,life:.6,width:.3});ctx.buzz('win',i);
     const f=ctx.memo('first',()=>({}));if(f.at===undefined){f.at=ctx.time;ctx.sound('53bell');if(ctx.me<0||mine){fx.flash(0xffe9a0,.14,.2);cam.shake(.35)}}
    }
   }
   // Touchdown. One beat for the whole orchard, on the frame it is due.
   if(ctx.edge('land',a.active&&ms<a.beat?a.turn-1:a.turn)&&a.active&&ms>=a.beat){
    let any=false;
    for(const [i,p] of w.b.entries())if(live(p,i)){
     const hit=p.pressTurn===a.turn,k=K[i],x=lane53(n,i),y=deck[i];any||=hit;
     ctx.cast.squash(i,hit?.75:.4);k.load.goal=hit?.8:0;k.load.kick(hit?17:11);
     if(hit){fx.hitStop(i,.06);if(i===ctx.me||ctx.me<0)fx.burst({x,z:.2,y:y+.05,n:p.amount===5?8:4,color:p.amount===5?[ink.gold,0xffffff]:[ink.mint,0xffffff],speed:3,up:1.5,gravity:5,size:.075,life:.32,floor:-9})}
     if(i===ctx.me){ctx.sound(hit?'53boing':'53flop',{i});if(hit)ctx.buzz('hit',i)}
    }
    if(ctx.me<0)ctx.sound(any?'53boing':'53flop',{vol:.8})
   }
  },
  pose(w,p,i,o,ctx){
   // Heights are drawn on a taller scale than the canvas fallback, so the
   // rocket, rider and lens can all travel. The order never changes.
   const n=w.b.length,a=w.play,t=ctx.t,ms=t*1000,s=size53(n)*(i===ctx.me?1.04:1),m=o.model,k=springs(ctx,n)[i];
   const c=ctx.still?0:clamp(k.load.x,-.55,1.05),pad=padAt(n,height53(p,t,ctx.still))-.42*s*c,done=p.finishMs!=null&&t*1000-p.finishMs>650;
   const u=p.finishMs!=null&&t>p.lift?1:hop53(a,ms),missed=p.gain===0&&a.turn>1,H=peak(n)*tall53(a)*(missed?.62:1)*(ctx.still?.55:1),air=u<1?4*u*(1-u):0;
   ctx.memo('deck',()=>[])[i]=pad;
   o.x=lane53(n,i);o.z=.02;o.size=s;o.y=pad+air*H;
   o.body.scale.setScalar(s);o.body.rotation.set(0,0,0);
   if(ctx.still){if(ms<a.beat+440&&p.pressTurn===a.turn)m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*.8);return}
   const dir=j=>j?1:-1,held=a.active&&p.pressTurn===a.turn&&ms>=a.beat;
   if(done){o.y+=.2*s*abs(sin(t*7+i));o.lean.rotation.z+=.14*sin(t*7+i);m.arms.forEach((arm,j)=>arm.rotation.z+=dir(j)*(1.15+.3*sin(t*14+j*2)))}
   else if(held){ // squeezed on the spring, shaking with it
    const v=clamp((ms-a.beat)/440);o.lean.scale.y*=1-.2*(1-.4*v);o.lean.scale.x*=1+.14;o.lean.position.x+=.03*s*sin(t*92)*v;m.arms.forEach((arm,j)=>arm.rotation.z-=dir(j)*.55)
   }else if(u<1){
    const up=1-clamp(u/.42),down=clamp((u-.55)/.4);
    o.lean.scale.y*=1+.2*up*(missed?.3:1)-.06*ease.arch(u)+.1*down;o.lean.scale.x*=1-.1*up-.05*down;
    m.arms.forEach((arm,j)=>arm.rotation.z+=dir(j)*(.25-.7*up+1.15*down+.16*sin(t*26+j)*down));
    m.feet.forEach((f,j)=>{f.position.y+=.24*ease.arch(u);f.position.z+=.2*down;f.rotation.x=-.5*down+.6*up});
    o.lean.rotation.z+=.09*sin(i*3+t*4)*ease.arch(u);
    // A perfect landing earns a somersault about the middle of the body.
    if(p.gain===5&&u>.06&&u<.72){const v=ease.inOut((u-.06)/.66)*TAU;o.body.rotation.x=v;o.body.position.y+=s*(1-cos(v));o.body.position.z-=s*sin(v)}
    // A locked-in tap tucks in, ready to stamp.
    if(p.pressTurn===a.turn){o.lean.scale.y*=.94;m.feet.forEach(f=>f.position.y+=.12);m.arms.forEach((arm,j)=>arm.rotation.z=dir(j)*1.05)}
   }
  },
  draw(w,ctx,set){
   const n=w.b.length,a=w.play,t=ctx.t,ms=t*1000,T=ctx.still?0:ctx.time,s=size53(n),R=1.14*s,cam=ctx.cam.state,K=springs(ctx,n),deck=ctx.memo('deck',()=>[]),W=gap53(n);
   const climb=clamp((cam.y-2)/11),u=ctx.kit.sky.material.uniforms,half=(n-1)/2*W+1.25;
   for(const [k,name] of ['top','mid','low'].entries())u[name].value.copy(set.sky[k][0]).lerp(set.sky[k][1],climb);
   u.horizon.value=.36+.16*climb;
   set.plain.material.color.copy(set.field[0]).lerp(set.field[1],climb);
   for(const m of set.green)m.uniforms.haze.value.copy(set.air[0]).lerp(set.air[1],climb);
   // The sun hangs far back and sinks behind the hills as we rise.
   for(const o of [set.sun,set.halo])o.position.set(-9+cam.x*.8,6.5+cam.y*.72,o===set.sun?-60:-61);
   for(const b of set.banks)b.m.position.x=ctx.still?0:3*sin(T*b.v*.35+b.v*30);
   for(const o of set.spin)o.rotation.z=T*.5;
   const base=foot(n);
   for(const {h,m} of set.marks)m.position.set(0,base+M*h-.24,-1.25);
   set.tape.position.set(0,base+M*GOAL-.12,-1.2);
   for(const [j,g] of set.giants.entries())g.position.set((j?1:-1)*(half+.55),0,0);
   set.gate.position.y=base+M*GOAL;set.beam.scale.y=set.top.scale.x=2*half+1.6;
   const first=ctx.memo('first',()=>({})),rung=first.at===undefined?9:ctx.time-first.at;
   set.bell.rotation.z=ctx.still?0:rung<3?.75*sin(rung*9)*Math.exp(-rung*1.1):.05*sin(T*1.2);
   for(const k of ['ring','bed','blob','cue','edge','leaf','gem','rib','glint'])set[k].begin(cam.pitch);
   for(const b of set.rockets)b.begin();for(const b of Object.values(set.flame))b.begin();
   const span=a.beat-a.open,gold=a.active&&ms>=a.open&&ms<=a.close,sweet=a.active&&abs(ms-a.beat)<=90,off=a.start+(a.turn===1?0:440),near=min(1.55,W*.5/R),wide=min(2.7,W*.56/R);
   let lead=-1,best=0;for(const [i,p] of w.b.entries())if(!p.left){if(p.height>best){best=p.height;lead=i}else if(p.height===best)lead=-1}
   set.lamp.visible=false;
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const k=K[i],x=lane53(n,i),o=ctx.cast.seats[i],mine=i===ctx.me,pad=deck[i]??base;k.load.step(ctx.dt);
    const c=ctx.still?0:clamp(k.load.x,-.55,1.05),age=t-p.lift,burn=age>=0&&age<.62?1-age/.62:0,power=p.gain===5?1:.66,tapped=a.active&&p.pressTurn===a.turn,held=tapped&&ms>=a.beat;
    const jitter=ctx.still?0:held?.018*sin(T*95+i):burn*.02*sin(T*80+i),top=padAt(n,height53(p,t,ctx.still)),y=top-1.62*s+.05*s*c,X=x+jitter,tilt=ctx.still?0:.03*sin(T*1.7+i*2)*(1-burn);
    set.rockets[i%4].put(0xffffff,X,y,0,s*(1.0+.09*c),s*(1.02-.11*c),s*(1+.09*c),0,tilt);
    // Spring: three coils that really close up when it is loaded.
    const seat=y+1.02*s*(1.02-.11*c);
    for(let j=0;j<4;j++)set.ring.put(j%2?0xffffff:0xcfd6ff,X,lerp(seat,pad-.07*s,(j+.5)/4),0,.5*s,s*1.05,.5*s);
    const early=ctx.time-(k.no??-9)<.22;
    const cloth=tapped?p.amount===5?ink.gold:ink.mint:early?ink.coral:gold&&p.finishMs==null?(sweet?0xfff3b0:ink.gold):0x3a2a78;
    set.ring.put(o?.ink??0xffffff,X,pad-.035*s,0,R,s*2.1,R);
    set.bed.put(cloth,X,pad-.05*s-.06*s*max(0,c),0,R*.97,.075*s+.13*s*max(0,c),R*.97);
    // The timing ring closes on the cloth and turns gold when a tap counts.
    if(a.active&&p.finishMs==null&&!tapped&&ms<a.close+40&&ms>off){
     const f=ms<a.open?lerp(wide,near,clamp((ms-off)/max(1,a.open-off))):lerp(near,1,clamp((ms-a.open)/span)),hue=gold?sweet?0xffe94a:ink.gold:0xfff8e2,z=R*f,fat=(gold?sweet?3:2.1:1.1)*s*(mine||ctx.me<0?1:.8);
     set.edge.put(0x1d1240,X,pad+.03*s,.02,z*1.012,fat*1.75,z*1.012);set.cue.put(hue,X,pad+.03*s,.02,z,fat,z)
    }
    if(gold&&mine&&p.finishMs==null&&!tapped){const f=clamp((ms-a.open)/90);set.lamp.visible=true;set.lamp.position.set(X,pad+.1,-.5);set.lamp.scale.set(5.2*s*f,(sweet?4.6:3.4)*s*f,1);set.lamp.material.opacity=sweet?.95:.7}
    // Flame: pilot light, a cough while loaded, then a full burn.
    const f=max(.3,held?.34+.12*noise(T*30,i):0,burn>0?(1-(1-burn)**2)*1.75*power:0)*(p.finishMs!=null&&age>.7?.4:1),fl=ctx.still?1:1+.13*noise(T*28,i+3),q=y-1.2*s,blue=k.streak>2&&burn>0;
    for(const [name,color,b,h] of [['outer',blue?0x7a5cff:burn&&power===1?0xff9a16:ink.coral,.46,1.75],['mid',blue?0x6fe7ff:ink.gold,.31,1.25],['core',0xfffbe0,.17,.75]])set.flame[name].put(color,X,q-h*s*f*fl*.5,name==='outer'?0:name==='mid'?.12*s:.22*s,b*s*(.72+.3*min(1,f)),h*s*f*fl,b*s*.7,0,PI+tilt);
    const low=clamp(1-(y-1.6*s)/2.6);set.blob.put(0x0e3a2c,x,.03,0,s*(3.4-1.2*low),1,s*(1.9-.6*low)*(low>0?1:0));
    // The vine it pulls out of the ground is its progress bar.
    const nozzle=y-1.18*s,stem=[],len=max(.2,nozzle),segs=9;
    for(let j=0;j<=segs;j++){const v=j/segs;stem.push(x+.07*sin(v*len*2.3+i*2)*sin(PI*v),v*nozzle,-.32)}
    set.rib.line(stem,.062,0x14614a,1);set.rib.line(stem,.037,0x5ccf55,1);
    for(let h=2.5;h<60;h+=n>8?5:3.4){const Y=h*M;if(Y>nozzle-.12)break;const v=Y/len,side=Math.round(h*2)%2?1:-1,g=clamp((nozzle-Y)/.7),pop=ctx.still?1:ease.back(g),sx=x+.07*sin(v*len*2.3+i*2)*sin(PI*v);set.leaf.put(side>0?0x7fdc52:0x3fbf4e,sx+side*.13*pop,Y+.03,-.3,.15*pop,.06*pop,.08*pop,0,side*.5)}
    // Exhaust column that the rocket climbs out of.
    if(age>=0&&age<1&&!ctx.still){const f=1-age,from=padAt(n,p.from)-2.9*s;set.rib.line([x,from-.35,-.2,x,lerp(from,nozzle,.5),-.2,x,nozzle-.1,-.2],v=>s*(.75-.3*v)*(1+age*.8),p.gain===5?0xffe08a:0xfff3dd,v=>.95*f*f*(.4+.6*v),.55);
     for(let j=-1;j<2;j+=2)if(burn>.35)set.glint.line([x+j*s*1.35,nozzle-.5,.3,x+j*s*1.35,nozzle+.5+1.2*burn,.3],.022,0xffffff,v=>burn*sin(PI*v))}
    if(o&&i===lead&&best>=10&&n>1){const Y=o.y+o.lean.position.y+2.28*s+(mine?.62*s:0);for(let j=-1;j<2;j++)set.gem.put(ink.gold,o.x+j*.17*s*1.3,Y+(j?0:.06)*s+.12*s,o.z+.1,.1*s,(j?.2:.27)*s,.1*s);set.gem.put(0xffa800,o.x,Y,o.z+.1,.36*s,.1*s,.2*s)}
   }
   for(const k of ['ring','bed','blob','cue','edge','leaf','gem','rib','glint'])set[k].end();
   for(const b of set.rockets)b.end();for(const b of Object.values(set.flame))b.end()
  }
 });
 function springs(ctx,n){return ctx.memo('springs',()=>Array.from({length:n},()=>({load:new Spring(0,3.6,.3),streak:0})))}
 // Height on every rocket, and on a phone a ladder with the whole race.
 function guide53(w,me,{ctx:c,project},ctx){
  if(ctx.world?.born!==w.born)return false;
  const n=w.b.length,s=size53(n),deck=ctx.memo('deck',()=>[]),t=ctx.t,W=ctx.W,H=ctx.H,inks=ctx.cast.seats;
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const [i,p] of w.b.entries()){
   if(p.left||deck[i]===undefined)continue;
   const y=padAt(n,height53(p,t,ctx.still))-1.62*s,[X,Y,u]=project(lane53(n,i),.9*s,y);
   if(X<-20||X>W+20||Y<-20||Y>H+20)continue;
   const f=max(8,u*s*.56);c.font='1000 '+f+FONT;c.fillStyle='#2a1450';c.fillText(p.height,X,Y+f*.05);
   const [,Z]=project(lane53(n,i),1.1*s,y-1.02*s),g=clamp(u*s*.42,10,20),name=i===me?'YOU':'P'+(i+1);c.font='1000 '+g+FONT;
   const b=c.measureText(name).width/2+g*.45;
   c.fillStyle=i===me?css(ink.mint):'#1d1240';c.strokeStyle=i===me?'#1d1240':css(inks[i]?.ink??0xffffff);c.lineWidth=2;c.beginPath();c.roundRect?.(X-b,Z-g*.68,2*b,g*1.36,g*.68);c.fill();c.stroke();c.fillStyle=i===me?'#1d1240':'#fff8e2';c.fillText(name,X,Z+g*.05)
  }
  if(n>1&&!ctx.preview){
   const safe=ctx.cam.safe,x=ctx.tall?20:30,y0=H*(1-safe.bottom)-8,y1=H*safe.top+26,at=h=>lerp(y0,y1,h/GOAL),bar=(b,color)=>{c.strokeStyle=color;c.lineWidth=b;c.lineCap='round';c.beginPath();c.moveTo(x,y0);c.lineTo(x,y1);c.stroke()};
   bar(13,'rgba(29,18,64,.85)');bar(7,'#fff3d6');
   const mine=me>=0&&w.b[me]?height53(w.b[me],t,ctx.still):0;c.strokeStyle=css(ink.mint);c.beginPath();c.moveTo(x,y0);c.lineTo(x,at(mine));c.stroke();
   for(let h=10;h<60;h+=10){c.fillStyle='#1d1240';c.fillRect(x-4,at(h)-1,8,2)}
   for(let k=0;k<8;k++){c.fillStyle=(k+(k>>2))%2?'#1d1240':'#fff8e2';c.fillRect(x-10+(k%4)*5,y1-15+(k>>2)*5,5,5)}
   const used=[];
   for(const i of w.b.map((_,i)=>i).filter(i=>i!==me&&!w.b[i].left).concat(me>=0?me:[])){
    let Y=at(height53(w.b[i],t,ctx.still));const own=i===me,all=own?0:used.filter(v=>abs(v-Y)<11).length,lane=all%2;if(!own)used.push(Y);Y-=(all>>1)*15;
    const X=x+(own?0:17+lane*15),r=own?11:8.5;c.fillStyle=css(own?ink.mint:inks[i]?.ink??0xffffff);c.strokeStyle='#1d1240';c.lineWidth=2.5;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill();c.stroke();
    if(!own){c.font='1000 11'+FONT;c.fillStyle='#fff';c.lineWidth=3;c.strokeText(i+1,X,Y+.5);c.fillText(i+1,X,Y+.5)}
   }
  }
  c.restore();return true
 }
 const css=S.hex;
})();
