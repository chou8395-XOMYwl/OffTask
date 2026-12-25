// Spotlight views: 56 Tide Riders and 57 Fuse Garden.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,ease,lerp,damp,TAU,ink,noise,hash,Spring}=S,{sin,cos,abs,min,max,PI,exp,floor,hypot,atan}=Math;
 const rules=g=>globalThis.PartyCore.festival.games[g],{define,tone,hiss}=S.audio;
 const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};

 // ---- 56 Tide Riders ------------------------------------------------
 // A sunset downwind sprint. The riders hold their place on screen while the
 // whole ocean pours past at their real speed. Water, boards, foam and flags
 // all read one height function, so a swell truly lifts what is on it.
 define('56wash',(t,p,v,n)=>hiss(t,{f:520*p,to:1500*p,q:.5,len:.55,vol:.05*v,pan:n}));
 define('56paddle',(t,p,v,n)=>{for(const at of [0,.09])hiss(t,{f:700*p,to:2300*p,q:1.1,len:.09,vol:.15*v,at,pan:n});tone(t,{f:180*p,to:300*p,len:.12,vol:.07*v,pan:n})});
 define('56cue',(t,p,v,n)=>{tone(t,{f:784*p,len:.07,vol:.09*v,type:'triangle',pan:n});tone(t,{f:1175*p,len:.13,vol:.11*v,type:'triangle',at:.06,pan:n})});
 define('56surge',(t,p,v,n)=>{hiss(t,{f:260*p,to:5200*p,q:.7,len:.5,vol:.3*v,pan:n});tone(t,{f:82*p,to:330*p,len:.42,vol:.22*v,type:'sawtooth',pan:n});tone(t,{f:150*p,to:50,len:.2,vol:.3*v,pan:n});[0,7,12,16].forEach((k,i)=>tone(t,{f:523*p*2**(k/12),len:.22,vol:.055*v,type:'triangle',at:.05+i*.045,pan:n}))});
 define('56gate',(t,p,v,n)=>{for(let i=0;i<4;i++)hiss(t,{f:2900-i*380,to:1300,q:2.4,len:.035,vol:.12*v,at:i*.034,pan:n});tone(t,{f:659*p,to:988*p,len:.13,vol:.09*v,type:'triangle',pan:n})});
 define('56wipe',(t,p,v,n)=>{hiss(t,{f:3800,to:320,q:.5,len:.42,vol:.3*v,pan:n});tone(t,{f:360*p,to:62,len:.36,vol:.2*v,type:'triangle',pan:n});for(let i=0;i<4;i++)tone(t,{f:420+i*110,to:900+i*90,len:.05,vol:.05*v,at:.24+i*.06,pan:n})});
 define('56land',(t,p,v,n)=>{tone(t,{f:135*p,to:38,len:.26,vol:.36*v,pan:n});hiss(t,{f:3000,to:420,q:.5,len:.3,vol:.25*v,pan:n});hiss(t,{f:5200,to:2600,q:1.2,len:.2,vol:.07*v,at:.1,pan:n})});
 define('56finish',(t,p,v,n)=>{[0,4,7,12,16,19].forEach((k,i)=>tone(t,{f:392*p*2**(k/12),len:.42,vol:.085*v,type:'triangle',at:i*.06,pan:n}));tone(t,{f:98,to:196,len:.5,vol:.13*v,type:'sawtooth',pan:n});hiss(t,{f:2400,to:7000,q:.6,len:.6,vol:.09*v,at:.1,pan:n})});

 const WAVES=5,sheet=`uniform float s,sails;uniform vec4 W[${WAVES}];
  float mask(float x,vec4 w){float sp=9.1/sails,k=clamp(floor((x-w.z)/sp+sails*.5),0.,sails-1.);return abs(x-w.z-(k-(sails-1.)*.5)*sp);}
  float bend(float z){float d=max(0.,-z-5.);return -.0145*d*d;}`;
 // Shared with the shader below. d is the distance on the riders' side.
 const bend=z=>{const d=max(0,-z-5);return -.0145*d*d};
 const swell=z=>.96*(.3+.7*smooth(-15,-1,z))*(1-smooth(2,4.3,z));
 function level(o,x,z){
  let y=.05*sin(x*1.1+(z-o.s)*.9)+.035*sin(x*-1.7+(z-o.s)*1.45);
  for(const w of o.waves){
   const d=z-w.z;if(d>2.4||d<-3.6)continue;
   const inside=1-smooth(w.half-.14,w.half+.12,off(o,x,w)),face=lerp(.42,.78,inside);
   y+=w.amp*lerp(1,.72,inside)*exp(-((d/(d>0?face:1.15))**2))*(1-.6*smooth(5.4,10,abs(x)))
  }
  return y
 }
 const off=(o,x,w)=>{const sp=9.1/o.sails,k=clamp(floor((x-w.x)/sp+o.sails/2),0,o.sails-1);return abs(x-w.x-(k-(o.sails-1)/2)*sp)};
 const pace=(p,t)=>p.finishMs!=null?7:8.35+(p.rideUntil>t?4.65:0)+(p.fastUntil>t?5.7:0)-(t-(p.splashAt??-9)<.62?4.5:0)-(t-p.foamAt<.56?2.7:0);
 function ocean(kit){
  const {T}=kit,X=[],Z=[],pos=[],idx=[];
  for(let x=-34;x<34;x+=abs(x)<5.4?.24:abs(x)<9?.7:2.6)X.push(x);X.push(34);
  for(let z=26;z>-46;z-=z>5?1.1:z>-6?.115:z>-14?.4:1.5)Z.push(z);
  for(const z of Z)for(const x of X)pos.push(x,0,z);
  for(let j=0;j<Z.length-1;j++)for(let i=0;i<X.length-1;i++){const a=j*X.length+i,b=a+X.length;idx.push(a,a+1,b,a+1,b+1,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const u={s:{value:0},t:{value:0},rush:{value:0},sails:{value:1},W:{value:Array.from({length:WAVES},()=>new T.Vector4(-99,0,0,1))},hot:{value:-1},live:{value:Array(WAVES).fill(1)}};
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:`${sheet}
   varying vec3 P;varying vec2 G;
   float H(float x,float z){float y=.05*sin(x*1.1+(z-s)*.9)+.035*sin(x*-1.7+(z-s)*1.45);
    for(int i=0;i<${WAVES};i++){vec4 w=W[i];float d=z-w.x;if(d>2.4||d<-3.6)continue;
     float q=1.-smoothstep(w.w-.14,w.w+.12,mask(x,w)),f=d>0.?mix(.42,.78,q):1.15;
     y+=w.y*mix(1.,.72,q)*exp(-(d/f)*(d/f))*(1.-.6*smoothstep(5.4,10.,abs(x)));}
    return y;}
   void main(){vec3 p=position;float h=H(p.x,p.z);G=vec2(H(p.x+.06,p.z)-h,H(p.x,p.z+.06)-h)/.06;
    P=vec3(p.x,p.z,h);p.y=h+bend(p.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`${sheet}
   uniform float t,rush,hot,live[${WAVES}];varying vec3 P;varying vec2 G;
   float h1(float n){return fract(sin(n*127.1)*43758.5453);}
   vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
   float cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+.15+.7*h2(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
    return sqrt(b)-sqrt(a);}
   void main(){float x=P.x,z=P.y,h=P.z,far=smoothstep(-9.,-30.,z),lane=1.-smoothstep(4.86,4.94,abs(x));
    vec3 deep=vec3(.012,.075,.42),mid=vec3(.02,.19,.78),foam=vec3(.93,.98,1.),teal=vec3(.03,.9,.6),mint=vec3(.55,1.,.86);
    vec3 c=mix(deep,mid,.35+.5*lane);
    c=mix(c,vec3(.03,.33,.95),smoothstep(-.02,.1,h)*.55);
    // Net of light, stretched along the run so it blurs into speed.
    float e=cells(vec2(x*.95+.12*sin(z*.6+t),(z-s)*mix(.5,.27,rush)));
    c=mix(c,vec3(.1,.55,1.),(1.-smoothstep(.015,.075,e))*(1.-far)*.5);
    // Foam streaks tearing past.
    for(int k=0;k<2;k++){float f=float(k),q=x*(3.1+f*1.7)+f*3.7,col=floor(q),v=(z-s*(1.12+.2*f))*(.15+.05*f)*mix(1.,.72,rush)+h1(col+f*51.)*9.,cell=floor(v),r=fract(v);
     float on=step(.66-.16*rush,h1(col*3.1+cell*17.3+f*7.))*smoothstep(0.,.12,r)*smoothstep(1.,.35,r)*smoothstep(.2,.07,abs(fract(q)-.5));
     c=mix(c,foam,on*(1.-far)*(.42+.2*rush-.14*f));}
    // Low sun: a burning path to the horizon.
    float path=smoothstep(7.,0.,abs(x)-(-z)*.10);
    c=mix(c,vec3(.62,.12,.42),far*.8);
    c=mix(c,vec3(1.,.5,.2),path*smoothstep(-8.,-26.,z)*(.35+.5*step(.5,fract(sin(floor((z-s*.3)*2.)*3.7)*9.+x*.25))));
    c*=1.+clamp(-G.y,-.6,.6)*.35;
    for(int i=0;i<${WAVES};i++){vec4 w=W[i];float d=z-w.x;if(d>2.4||d<-3.||w.y<.01)continue;
     float o=mask(x,w),q=1.-smoothstep(w.w-.02,w.w+.02,o),vis=smoothstep(0.,.2,w.y),edge=lane;
     float n=.5+.5*sin(x*6.3+s*1.3)*sin(x*2.7-t*5.);
     // Breaker: navy wall, torn white lip, foam boiling at its foot.
     float wall=smoothstep(1.,.75,d)*smoothstep(-.5,-.1,d);
     vec3 b=mix(vec3(.01,.12,.62),vec3(.05,.45,1.),step(.6,fract(x*2.3+sin(d*7.+x)*.16)));
     b=mix(b,foam,max(smoothstep(.36+.14*n,.3+.14*n,d),smoothstep(.62+.1*n,.7+.1*n,d)*smoothstep(1.05,.85,d)));
     c=mix(c,b,wall*(1.-q)*vis*edge);
     c=mix(c,foam,smoothstep(-2.,-.2,d)*step(d,0.)*(1.-q)*vis*edge*smoothstep(.16+.5*clamp(-d*.5,0.,1.),.24+.5*clamp(-d*.5,0.,1.),cells(vec2(x*1.9,d*2.1-t*1.5)))*.9);
     // Clean teal lane, exactly as long as the press window.
     float run=q*step(0.,d)*step(d,2.14)*live[i],mine=step(abs(float(i)-hot),.1),beat=mine*(.5+.5*sin(t*22.));
     float ch=fract((d+o*.62)*1.4+t*2.2);
     vec3 r=mix(teal,mint,step(ch,.34)*(.75+.25*mine));r=mix(r,vec3(1.),beat*.3);
     r=mix(r,vec3(1.),smoothstep(w.w-.13,w.w-.1,o));
     c=mix(c,vec3(0.,.02,.2),smoothstep(w.w+.09,w.w+.06,o)*(1.-q)*step(0.,d)*step(d,2.14)*live[i]*vis*edge*.75);
     c=mix(c,r,run*vis*edge*.94);
     c=mix(c,mix(mix(vec3(.1,.6,1.),teal,live[i]),vec3(1.),smoothstep(-.35,-.02,d)),q*step(d,0.)*smoothstep(-1.2,-.1,d)*vis*edge);
     c=mix(c,vec3(1.),q*smoothstep(.11,.07,abs(d))*vis*edge);}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`}));
  m.frustumCulled=false;return {m,u}
 }
 // Wakes are one ribbon mesh: a V that remembers where each board has been.
 const ROWS=15,HULLS=12;
 function wakes(kit){
  const {T}=kit,g=new T.BufferGeometry(),n=HULLS*ROWS*3,P=new Float32Array(n*3),U=new Float32Array(n*3),idx=[];
  for(let i=0;i<HULLS;i++)for(let j=0;j<ROWS;j++)for(let k=0;k<3;k++){
   const v=((i*ROWS+j)*3+k)*3;U[v]=k-1;U[v+1]=j/(ROWS-1);
   if(j<ROWS-1&&k<2){const a=(i*ROWS+j)*3+k;idx.push(a,a+3,a+1,a+1,a+3,a+4)}
  }
  g.setAttribute('position',new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage));g.setAttribute('q',new T.BufferAttribute(U,3).setUsage(T.DynamicDrawUsage));g.setIndex(idx);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{s:{value:0}},
   vertexShader:'attribute vec3 q;varying vec3 v;varying float z;void main(){v=q;z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float s;varying vec3 v;varying float z;void main(){float a=abs(v.x),n=.5+.5*sin((z-s)*7.+a*5.);
    float arm=smoothstep(.5+.18*n,.74,a)*smoothstep(1.,.93,a),core=smoothstep(.42,.12,a)*(.35+.4*n)*(1.-v.y);
    float o=max(arm,core)*pow(1.-v.y,.8)*min(1.,v.z);gl_FragColor=vec4(mix(vec3(.8,.96,1.),vec3(1.,.72,.12),clamp(v.z-1.,0.,1.)),o);
    #include <colorspace_fragment>
    }`}));
  m.frustumCulled=false;m.renderOrder=2;return {m,P,U}
 }
 function hull(kit){
  const g=new kit.T.SphereGeometry(1,18,10),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i),nose=max(0,-z),tail=max(0,z);
   p.setXYZ(i,p.getX(i)*.37*(1-.3*nose*nose),p.getY(i)*.075+.2*nose**3+.04*tail**3,z)
  }
  g.computeVertexNormals();return g
 }
 // Scenery that streams past, one merged mesh each.
 function islet(kit,parent,k){
  const g=kit.group(parent),big=k%3===0;
  kit.mesh(g,'ball',0xffd98a,[0,-.1,0],[1.7,.42,1.5]);kit.mesh(g,'ball',0x6fdc6a,[.1,.12,-.1],[1.15,.4,1]);
  if(k%2===0)for(let j=0;j<(big?3:2);j++){
   const x=(j-.6)*.75,z=(j%2)*.5-.2,h=1.9+hash(k*3+j)*.8,b=(hash(k+j*7)-.5)*.9;
   for(let n=0;n<5;n++)kit.mesh(g,'can',n%2?0xa65b3c:0xc9764a,[x+b*(n/5)**2,.3+h*n/5,z],[.12-.01*n,h/5*1.1,.12-.01*n],{rz:-b*n/9});
   for(let n=0;n<7;n++){const a=n/7*TAU+j;kit.mesh(g,'bead',n%2?0x1fae6e:0x49d67c,[x+b+.5*sin(a),.3+h-.12,z+.5*cos(a)],[.17,.07,.62],{ry:a,rx:.42})}
   kit.mesh(g,'bead',0xff9d2e,[x+b+.1,.2+h,z+.12],.13)
  }else if(k%4===1){
   // Striped lighthouse.
   for(let n=0;n<5;n++)kit.mesh(g,'can',n%2?0xffffff:0xff4d6d,[0,.5+n*.52,0],[.46-.045*n,.53,.46-.045*n]);
   kit.mesh(g,'can',0xffe07a,[0,3.1,0],[.2,.34,.2],{kind:'glow'});kit.mesh(g,'cone',0x3c2a8f,[0,3.5,0],[.38,.5,.38])
  }else{
   // Rock arch.
   for(const d of [-1,1])kit.mesh(g,'ball',0x8a4fa8,[d*.85,.8,0],[.55,1.3,.6]);
   kit.mesh(g,'ball',0xa865bd,[0,1.95,0],[1.35,.5,.62]);kit.mesh(g,'ball',0x6fdc6a,[0,2.3,0],[1.05,.24,.5])
  }
  return kit.merge(g)
 }
 const tide=()=>rules(56).track;
 // What the player in seat i should be reading right now.
 function cue(w,p,t,o){
  const g=w.play.tides[p.nextGate];if(!g||p.left||p.finishMs!=null)return null;
  const z=tide().crest(g,t),left=(p.z-z)/tide().speed,inside=off(o,p.x,g)<=g.half;
  return {g,z,left,inside,open:left<=.86&&left>-.05&&inside,ready:left<=.86&&left>-.05&&inside&&!(p.wait>0)&&!(p.surgeUntil>t)}
 }
 S.add(56,{
  look:{sky:[0x4a2bb0,0xff6a8e,0xffc05e],horizon:.66,sun:[.5,.8,0],light:0xffe9c4,fill:0xffe3ee,ground:0x5f7ce8,ambient:1.6,power:2.1,key:[-4,9,8],rim:0xff8a5c,rimPower:2.2,bounds:[8,7]},
  bounds:{x:5,z:3.4,top:1.4},span:5.9,tight:0,front:3.2,shadows:false,dust:0xffffff,hitColor:0xbff6ff,vignette:.16,
  floor:(x,z,w)=>level(w56,x,z),
  build(root,kit){
   const {T}=kit,sea=ocean(kit),wake=wakes(kit);root.add(sea.m,wake.m);
   // A striped retro sun standing in the water at the end of the course.
   const sun=new T.Mesh(new T.PlaneGeometry(26,26),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;void main(){float r=length(u),y=u.y*2.;float cut=y<.15?step(.18+.34*(.15-y),fract((y-.15)*3.6)):1.;
     vec3 c=mix(vec3(1.,.2,.3),vec3(1.,.82,.25),smoothstep(-.3,.5,u.y));float d=smoothstep(.5,.492,r)*cut;
     float g=smoothstep(1.,.45,r)*.45;gl_FragColor=vec4(mix(vec3(1.,.62,.35),c,d),max(d,g));
     #include <colorspace_fragment>
     }`}));
   sun.position.set(0,bend(-44)+8,-47);sun.renderOrder=-50;root.add(sun);
   const far=kit.group(root);
   for(let k=0;k<11;k++){const x=(k-5)*8.4+hash(k)*4;if(abs(x)<8)continue;kit.mesh(far,'ball',k%2?0x7b3a9e:0x963f9c,[x,bend(-43)-.6,-43],[4.4+hash(k*3)*3,2.4+hash(k*7)*3.4,1.5],{kind:'glow'})}
   kit.merge(far);
   const clouds=kit.group(root);
   for(let k=0;k<9;k++){const x=(k-4)*10+hash(k*5)*5,y=bend(-46)+11+hash(k*2)*11;for(let j=0;j<3;j++)kit.mesh(clouds,'ball',j===1?0xffd9c2:0xffb3b8,[x+(j-1)*2.1,y+(j===1)*.5,-48],[2.3,.75+(j===1)*.5,.5],{kind:'glow'})}
   kit.merge(clouds);
   const isles=Array.from({length:8},(_,k)=>({g:islet(kit,root,k),side:k%2?1:-1,x:7.6+hash(k*4)*5.5,z:k*7.4,size:.85+hash(k*6)*.55}));
   return {sea,wake,sun,clouds,isles,
    board:kit.batch(root,hull(kit),40,{kind:'gloss',cast:false}),
    foam:kit.batch(root,'bead',210),buoy:kit.batch(root,'bead',90),pole:kit.batch(root,'box',190),lamp:kit.batch(root,'box',90,{kind:'glow'}),
    ring:kit.batch(root,new T.TorusGeometry(1,.045,6,44).rotateX(PI/2),30,{kind:'glow'}),wind:kit.batch(root,'box',44,{kind:'glow',opacity:.5}),gull:kit.batch(root,'box',16)}
  },
  camera(w,ctx){
   const o=read(w,ctx),me=w.b[ctx.me],t=ctx.t,land=!ctx.tall;
   // Chase camera. It sits behind the pack, drops and stretches on a surge,
   // rides the swell with me and banks into the carve.
   const base=land?ctx.phone?25:27:28,p=me&&me.finishMs==null?me:null;
   // On the TV it leans towards the busy side and closes in for the last 60 m.
   let mid=0,n=0,far=0;for(const q of w.b)if(!q.left){mid+=q.x;n++;if(q.finishMs==null)far=max(far,q.meters)}
   const end=smooth(255,315,far);
   return {thumbGuard:!ctx.preview,tilt:base-7*o.rush+1.8*o.rise*(land?1:.8)-2.5*end,zoom:1-.085*o.rush+.03*o.brace+.04*end,...me?{}:{x:mid/max(1,n)*.3},z:(land?-.1:-2.7)+.35*o.rush,y:.16*o.lift+(p?.32*rules(56).height(w,p):0),
    roll:p?-3.1*o.carve:-.9*o.carve,lead:0,
    points:[{x:-4.9,z:-5.2},{x:4.9,z:-5.2},{x:-4.9,z:land?2.9:3.2},{x:4.9,z:land?2.9:3.2},{x:0,z:-5.2,y:1.4}]}
  },
  press(w,ctx){
   const p=w.b[ctx.me],o=read(w,ctx),q=cue(w,p,ctx.t,o),y=level(o,p.x,p.z);
   ctx.memo('press',()=>({})).at=ctx.time;
   ctx.cast.squash(ctx.me,.42);ctx.sound('56paddle',{i:ctx.me});ctx.cam.punch(q?.open?.045:.02);
   ctx.fx.ring({x:p.x,z:p.z,y:y+.08,r:1.05,color:q?.open?ink.mint:0xffffff,life:.26,width:.5});
   ctx.fx.burst({x:p.x,z:p.z+.35,y:y+.1,n:8,color:[0xffffff,0xbdf3ff],speed:3,up:2.6,dir:[0,1],spread:.9,size:.1,life:.34,shape:'bead'});
   return true
  },
  scored:()=>false,
  watch(w,ctx){
   const {fx,cam}=ctx,t=ctx.t,a=w.play,o=read(w,ctx);
   const whip=(j,mine)=>{const q=o.whip[j];o.whip[j]={at:mine||!q?.mine?ctx.time:q.at,mine:mine||!!q?.mine}};
   if(ctx.edge('wash',floor(t/.62)))ctx.sound('56wash',{pitch:.9+.35*o.rush,vol:.6+.7*o.rush});
   if(ctx.edge('go',t>.05)){cam.punch(-.04)}
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const mine=i===ctx.me,tv=ctx.me<0,near=mine||tv,s=ctx.cast.seats[i],x=s?.x??p.x,z=s?.z??p.z,y=level(o,x,z),q=cue(w,p,t,o);
    // The cue: one sound and one ripple at the instant the lane opens.
    if(ctx.edge('open'+i,q?.ready?p.nextGate+1:0)&&q?.ready){
     if(mine){ctx.sound('56cue',{i,pitch:1+.03*p.nextGate});ctx.buzz('soft',i)}
     if(near)fx.ring({x,z,y:y+.07,r:mine?1.5:.95,color:ink.mint,life:.4,width:.3})
    }
    if(ctx.edge('gates'+i,p.gates||0)&&(p.gates||0)>0&&ctx.fresh(p.catchAt)){
     whip(p.nextGate-1,mine);
     if(near){ctx.sound('56gate',{i,x,pitch:2**(min(9,p.gates-1)/12),vol:mine?1:.4});cam.punch(mine?-.018:0)}
     for(const d of [-1,1])fx.burst({x:x+d*.3,z:z+.3,y:y+.1,n:mine?6:3,color:[0xffffff,0x8ff5ff],speed:3.4,up:2.8,dir:[d,.8],spread:.4,size:.1,life:.4,shape:'bead'});
     if(mine&&!(p.surgeUntil>t)&&p.fastUntil<t)fx.pop({x,y:y+1.7,z,text:'CLEAN',color:ink.white,size:.36,life:.5,rise:.4})
    }
    if(ctx.edge('surge'+i,p.liftAt)&&ctx.fresh(p.liftAt)){
     // Take-off. Everything the camera does for a surge starts here.
     whip(p.nextGate-1,mine);
     fx.hitStop(i,.06);ctx.cast.squash(i,-.55);
     fx.ring({x,z,y:y+.1,r:1.7,color:ink.gold,life:.34,width:.3,alpha:.8});
     fx.burst({x,z:z+.4,y:y+.15,n:near&&ctx.phone?24:11,color:[0xffffff,0xffffff,0x8ff5ff,ink.gold],speed:6.5,up:4.2,dir:[0,1],spread:1.1,size:.085,life:.6,shape:'bead'});
     if(near)fx.glow({x,y:y+.5,z,r:1.5,color:0xffe27a,life:.18});
     if(mine){cam.kick(0,1,.16);cam.punch(-.075);cam.shake(.26);fx.flash(0xfff0b0,.12,.12);fx.pop({x,y:y+(ctx.tall?2:1.5),z,text:'SURGE!',color:ink.gold,size:ctx.tall?.56:.44,life:.6,rise:.5})}
     else if(tv){cam.shake(.1);cam.punch(-.012)}
     ctx.sound('56surge',{i,x,vol:mine?1:tv?.6:.8});ctx.buzz('heavy',i)
    }
    if(ctx.edge('land'+i,p.landed)&&ctx.fresh(p.landed)){
     ctx.cast.squash(i,.6);
     fx.ring({x,z,y:y+.08,r:1.58,color:0xffffff,life:.38,width:.42});
     fx.burst({x,z,y:y+.1,n:near?18:8,color:[0xffffff,0xbdf3ff],speed:3.4,up:4.4,size:.095,life:.5,radius:.4,shape:'bead'});
     if(mine){cam.kick(0,-1,.1);cam.shake(.22);cam.punch(.035)}else if(tv)cam.shake(.08);
     ctx.sound('56land',{i,x,vol:mine?1:.55});ctx.buzz('hit',i)
    }
    if(ctx.edge('wipe'+i,p.splashAt)&&ctx.fresh(p.splashAt)){
     const dir=Math.sign(p.carve)||(i%2?1:-1);
     ctx.hit(x,z,dir,1,{seats:[i],power:mine?1.25:.7,color:0xbff6ff,sound:'56wipe',y:y+.5});
     fx.burst({x,z,y:y+.2,n:near?24:10,color:[0xffffff,0xd8fbff,0x7fdcff],speed:4.2,up:6,size:.115,life:.7,radius:.3,shape:'bead'});
     if(mine){cam.tip(dir*2.4);fx.pop({x,y:y+1.8,z,text:'WIPEOUT',color:ink.coral,size:.5,life:.75})}
    }
    if(ctx.edge('foam'+i,p.foamAt)&&ctx.fresh(p.foamAt)){
     ctx.hit(x,z,p.drift||1,0,{seats:[i],power:.95,color:0xffffff,sound:'splash',y:y+.5});
     ctx.cast.lean(i,Math.sign(p.drift)||1,0,.4);
     const by=a.leaper;if(near||by===ctx.me)fx.pop({x,y:y+1.6,z,text:'SPLASHED',color:0xbff6ff,size:.4,life:.6})
    }
    if(ctx.edge('done'+i,p.finishMs!=null)&&p.finishMs!=null){
     const first=p.finishMs===a.first;
     fx.confetti(x,z,first?34:16,y+1);fx.ring({x,z,y:y+.1,r:2.3,color:first?ink.gold:ink.mint,life:.6,width:.4});ctx.cast.hop(i,.7);
     if(near||first)fx.pop({x,y:y+1.9,z,text:first?'FIRST!':(p.finishMs/1000).toFixed(2)+'s',color:first?ink.gold:ink.mint,size:mine||first?.56:.36,life:mine||first?1.4:.8});
     if(near)fx.flash(0xfff0b0,.16,.2);
     cam.shake(mine?.35:tv?.2:0);cam.punch(mine||tv&&first?.05:0);ctx.sound('56finish',{i,x,vol:first||mine?1:.5});ctx.buzz('win',i)
    }
    // Rooster tail while a rail is buried. Timed, so frame rate is irrelevant.
    const beat=floor(ctx.time*(ctx.quality?9:14)+i*.37);
    if(o.beat[i]!==beat){
     o.beat[i]=beat;
     const lean=o.roll[i]?.x??0,fast=p.fastUntil>t,air=rules(56).height(w,p)>.05;
     if(!ctx.still&&!air&&p.finishMs==null&&(near||fast)&&(abs(lean)>.2||fast))
      fx.burst({x:x+Math.sign(lean)*-.2,z:z+.75,y:y+.08,n:fast?3:2,color:fast?[0xffffff,0xffe48a]:[0xffffff,0xbdf3ff],speed:2.2+abs(lean)*4,up:2.4+abs(lean)*3,dir:[-Math.sign(lean)*-1*abs(lean)*2,1],spread:.5,size:.1,life:.38,shape:'bead'})
    }
   }
  },
  pose(w,p,i,a,ctx){
   const o=read(w,ctx),t=ctx.t,m=a.model,y=level(o,a.x,a.z),h=rules(56).height(w,p);
   const roll=o.roll[i]??=new Spring(0,3.1,.5),pitch=o.pitch[i]??=new Spring(0,3.4,.5),side=o.side[i]??={v:i%2?1:-1};
   const live=p.finishMs==null,carve=live?p.carve:0,slope=(level(o,a.x,a.z+.3)-level(o,a.x,a.z-.3))/.6;
   roll.step(ctx.dt,-carve*.62);pitch.step(ctx.dt,-atan(slope)*(live?.85:.4)+(p.surgeUntil>t?.13:0));
   side.v=damp(side.v,abs(carve)>.25?Math.sign(carve):side.v>0?1:-1,7,ctx.dt);
   a.y+=y;
   const board=o.board[i]??={},u=h>0?clamp((t-p.liftAt)/.79):0;
   if(ctx.still){Object.assign(board,{x:a.x,y:a.y,z:a.z,yaw:-carve*.2,roll:0,pitch:0,s:a.size});a.lean.position.y+=a.size*.16;a.body.rotation.y=.6;return}
   let R=roll.x,Q=pitch.x,yaw=-carve*.5,flip=0;
   // Nose up at take-off, level at the top, stomp down through the landing.
   if(u>0){Q+=.75*sin(PI*min(1,u*1.7))*(1-u)-.42*smooth(.55,.95,u);flip=TAU*ease.inOut(clamp((u-.06)/.8))*(side.v>0?-1:1)}
   const wipe=clamp((t-(p.splashAt??-9))/.7),soak=clamp((t-p.foamAt)/.6);
   a.lean.rotation.set(Q,0,R);
   const pressed=ctx.memo('press',()=>({})),tap=i===ctx.me?ctx.time-(pressed.at??-9):p.surgeUntil>t?.1:9;
   const crouch=(tap<.3?ease.hit(tap/.3+.05):0)*.2+(p.surgeUntil>t?.14:0)+(u>0?-.1*sin(PI*u):0);
   a.lean.scale.y*=1-crouch;a.lean.scale.x*=1+crouch*.6;
   // Side-on surf stance with the face kept to the lens.
   a.body.rotation.y=side.v*.72+flip;a.body.rotation.z=-R*.45;
   Object.assign(board,{x:a.x,y:a.y+a.lean.position.y*.3,z:a.z,yaw:yaw+flip,roll:R,pitch:Q,s:a.size});
   a.lean.position.y+=a.size*.17;
   m.arms.forEach((arm,k)=>{const d=k?1:-1;arm.rotation.z+=d*(.75+.35*sin(t*5+i+k)+(u>0?.9*sin(PI*u):0))+R*.9;if(p.surgeUntil>t)arm.rotation.x-=t*17+k*PI});
   if(wipe>0&&wipe<1){
    const k=ease.out(wipe),d=side.v>0?1:-1;
    a.lean.position.y+=.95*sin(PI*min(1,wipe*1.15));a.lean.rotation.z+=TAU*k*d;a.lean.rotation.x+=.7*sin(PI*wipe);
    board.y+=.5*sin(PI*wipe);board.roll-=TAU*k*d;board.yaw+=1.7*sin(PI*wipe);board.x-=d*.45*sin(PI*wipe)
   }
   if(soak>0&&soak<1){const k=(1-soak)**2;a.lean.rotation.z+=.7*sin(soak*19)*k;board.roll+=.4*sin(soak*19+.6)*k}
   if(!live){const k=t*6+i;a.lean.position.y+=abs(sin(k))*.32;a.lean.rotation.z=.16*sin(k);a.body.rotation.y=.35*sin(k*.5);m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(2.3+.3*sin(k*2)))}
  },
  draw(w,ctx,set){
   const t=ctx.t,T=ctx.time,o=read(w,ctx),still=ctx.still,a=w.play,{u}=set.sea,me=w.b[ctx.me];
   u.s.value=o.s;u.t.value=still?0:T%600;u.rush.value=o.rush;u.sails.value=o.sails;set.wake.m.material.uniforms.s.value=o.s;
   const mine=me?cue(w,me,t,o):null;u.hot.value=-1;
   for(let k=0;k<WAVES;k++){const q=o.waves[k],v=u.W.value[k];if(q){v.set(q.z,q.amp,q.x,q.half);u.live.value[k]=q.live;if(mine?.ready&&q.g===mine.g)u.hot.value=k}else v.set(-99,0,0,1)}
   for(const k of ['board','foam','buoy','pole','lamp','ring','wind','gull'])set[k].begin();
   const X=ctx.cam.state.x;
   set.sun.position.x=X*.8;set.clouds.position.x=X*.7;
   // Scenery streams on a loop. Growing out of the horizon hides the wrap.
   for(const q of set.isles){
    const L=59,z=((q.z+o.s*.62)%L)-44,k=q.size*smooth(-44,-34,z)*(1-smooth(11,15,z));
    q.g.visible=k>.02;q.g.position.set(q.side*q.x,bend(z)-.1,z);q.g.scale.setScalar(max(.01,k))
   }
   for(let k=0;k<44;k++){
    const d=k%2?1:-1,z=((floor(k/2)*1.3+o.s*.9)%28.6)-20,r=.17*(1-smooth(7,8.6,z));
    set.buoy.put(floor(k/2)%2?0xffffff:ink.coral,d*4.98,level(o,d*4.98,z)+bend(z)+.07,z,r,r*.92,r)
   }
   // Breakers and gates.
   for(const q of o.waves){
    const y0=bend(q.z),fade=smooth(.05,.35,q.amp);
    if(q.z>-13)for(let k=0;k<31;k++){
     const x=(k-15)*.325;if(off(o,x,q)<q.half+.1)continue;
     const v=still?.5:.5+.5*noise(T*5+k*3.1,k),z=q.z+.2+.12*v,r=(.17+.12*v)*fade;
     set.foam.put(k%3?0xffffff:0xc9f0ff,x,level(o,x,z)+y0+.03+.07*v,z,r*1.15,r,r,still?0:T*3+k);
     if(k%2&&!still){const f=(T*1.9+hash(k))%1;set.foam.put(0xffffff,x+.2*sin(k),level(o,x,q.z)+y0+.1+1.1*f*(1-f)*2,q.z+.25+.5*f,.075*(1-f)*fade)}
    }
    const whip=o.whip[q.j],age=whip?ctx.time-whip.at:9,rise=smooth(-19,-12,q.z)*(1-smooth(2.3,3.3,q.z))*(whip?.mine?1-smooth(.4,.75,age):1);
    if(rise<=.02)continue;
    for(let n=0;n<o.sails;n++)for(const d of [-1,1]){
     const cx=q.x+(n-(o.sails-1)/2)*9.1/o.sails,x=cx+d*q.half,y=level(o,x,q.z)+y0-(1-rise)*.7,kick=still?0:age<.8?.55*exp(-age*5)*sin(age*30):0,clear=whip?.mine||whip&&ctx.me<0;
     set.buoy.put(ink.coral,x,y+.1,q.z,.24,.2,.24);set.buoy.put(0xffffff,x,y+.2,q.z,.17,.12,.17);
     const top=1.42*rise,lx=x-d*kick*.55;
     set.pole.put(0x2a1a5e,(x+lx)/2,y+.2+top/2,q.z,.065,top,.065,0,d*kick*.42);
     set.lamp.put(clear?ink.gold:0xffffff,lx,y+.24+top,q.z,.14,.14,.14,.8);
     // A pennant in five links. It hangs off the outside and never hides the lane.
     for(let e=0;e<5;e++){
      const f=age<.8?1-age/.8:0,sway=still?0:sin(T*(9+16*f)-e*1.05+q.j)*(.05+.13*f)*(e+.6),h=.46-.075*e;
      set.pole.put(clear?ink.gold:e%2?0xffffff:ink.coral,lx+d*(.1+e*.165),y+.0+top-.06+sway*.35,q.z+.03+sway*.6,.18,h*rise,.045,0,d*sway*.5)
     }
    }
   }
   // Finish line: chequered floats closing in at true racing speed.
   const lead=me??w.b.reduce((x,p)=>!p.left&&(!x||p.meters>x.meters)?p:x,null);
   if(lead&&lead.started){
    const z=lead.finishMs==null?lead.z-(320-lead.meters)*.9:lead.z+(t-lead.finishMs/1000)*11;
    if(z>-26&&z<9){
     const k=smooth(-26,-20,z);
     for(let c=0;c<20;c++)for(let r=0;r<2;r++){const x=(c-9.5)*.49,zz=z+r*.42;set.pole.put((c+r)%2?0xffffff:0x1d1240,x,level(o,x,zz)+bend(zz)+.05,zz,.48,.09,.41)}
     for(const d of [-1,1]){for(let n=0;n<6;n++)set.pole.put(n%2?0xffffff:ink.gold,d*5.25,bend(z)+.3+n*.5*k,z,.62,.5*k,.62);set.buoy.put(ink.coral,d*5.25,bend(z)+.35+3.1*k,z,.42)}
    }
   }
   const wake=set.wake;
   for(let i=0;i<HULLS;i++){
    const p=w.b[i],b=o.board[i],s=ctx.cast.seats[i],on=p&&!p.left&&s?.base.visible&&b;
    const base=i*ROWS*3;
    if(!on){for(let j=0;j<ROWS*3;j++)wake.U[(base+j)*3+2]=0;continue}
    const color=ctx.cast.seats[i].ink,k=b.s/.525,ux=-sin(b.roll),fast=p.fastUntil>t,air=rules(56).height(w,p);
    set.board.put(0xfff6dc,b.x,b.y+.05,b.z,k*1.04,k,k*1.06,b.yaw,b.roll,b.pitch);
    set.board.put(color,b.x+ux*.03,b.y+.082,b.z,k*.88,k*.9,k*.97,b.yaw,b.roll,b.pitch);
    set.board.put(fast?ink.gold:0xffffff,b.x+ux*.045,b.y+.1,b.z,k*.2,k*.9,k*.95,b.yaw,b.roll,b.pitch);
    // Shadow and landing target, so an airborne board is always placed.
    if(air>.05){const f=1-clamp((t-p.liftAt)/.79);set.ring.put(i===ctx.me?ink.gold:color,b.x,level(o,b.x,b.z)+.07,b.z,.5+1.08*(1-f),.5,.5+1.08*(1-f))};
    const q=cue(w,p,t,o);
    if(q?.ready&&(ctx.me<0||i===ctx.me)){
     // The timing ring closes onto the board exactly as the wave arrives.
     const f=clamp(q.left/.86),r=.72+.95*f;set.ring.put(ink.mint,b.x,b.y+.1,b.z,r,1.1,r);
     if(i===ctx.me)set.ring.put(0xffffff,b.x,b.y+.09,b.z,.72,1.3,.72)
    }
    // Wake: replay the last half second of steering, streaming backwards.
    const track=o.track[i]??=[];
    const v=pace(p,t)*.55;
    for(let j=0;j<ROWS;j++){
     const age=j/(ROWS-1)*.62,h=track[min(track.length-1,floor(age/.04))]??{x:b.x},z=b.z+.35*k+age*v,half=(.16+age*1.5)*k*(fast?1.35:1);
     for(let e=0;e<3;e++){
      const n=(base+j*3+e)*3,x=h.x+(e-1)*half;
      wake.P[n]=x;wake.P[n+1]=level(o,x,z)+.045;wake.P[n+2]=z;wake.U[n+2]=air>.05?0:(fast?2:1)*(p.started?1:.25)*(h.dry?.1:1)
     }
    }
   }
   wake.m.geometry.attributes.position.needsUpdate=wake.m.geometry.attributes.q.needsUpdate=true;
   // Speed lines frame the picture. They stay off the lane itself.
   if(!still){
    const n=floor(6+36*o.rush);
    for(let k=0;k<n;k++){
     const L=34,z=((hash(k*3)*L+o.s*1.7+T*4)%L)-24,side=k%2?1:-1,x=X+side*(ctx.tall?2.5+hash(k)*2:4.9+hash(k)*5),y=.5+hash(k*7)*(ctx.tall?3.4:2.8);
     set.wind.put(k%5?0xffffff:0xffe9a0,x,y+bend(z),z,.028,.028,(1+hash(k*9)*1.5)*(1+1.6*o.rush))
    }
    for(let k=0;k<6;k++){const f=T*.5+k*1.7,x=sin(f*.6+k)*9,z=-17-k*2.2,y=3+k*.7+.4*sin(f*2),flap=.5*sin(T*7+k*2);for(const d of [-1,1])set.gull.put(0xffffff,x+d*.24,y+bend(z)*.6+abs(flap)*.1,z,.52,.045,.17,0,d*flap)}
   }
   for(const k of ['board','foam','buoy','pole','lamp','ring','wind','gull'])set[k].end()
  }
 });
 // One reading of the sea per frame, shared by camera, poses and drawing.
 let w56={waves:[],sails:1,s:0};
 function read(w,ctx){
  const o=ctx.memo('sea',()=>({s:0,frame:-1,rush:0,lift:0,carve:0,rise:0,brace:0,whip:{},beat:[],roll:[],pitch:[],side:[],board:[],track:[],waves:[]}));
  if(o.frame===ctx.time)return o;
  o.frame=ctx.time;w56=o;
  const a=w.play,t=ctx.t,dt=ctx.dt,me=w.b[ctx.me],still=ctx.still;
  o.sails=a.sails;o.waves.length=0;
  for(const [j,g] of a.tides.entries()){
   const z=tide().crest(g,t);
   if(z>-24&&z<5&&o.waves.length<WAVES)o.waves.push({g,j,z,x:g.x,half:g.half,amp:swell(z),live:me?+(me.nextGate<=j):+w.b.some(p=>!p.left&&p.nextGate<=j)})
  }
  let v=0,n=0,fast=0,carve=0;
  for(const p of w.b)if(!p.left&&(!me||p===me)){v+=pace(p,t);n++;fast+=p.fastUntil>t?1:0;carve+=p.finishMs==null?p.carve:0}
  v=n?v/n:8;o.s+=(still?1.4:v*.8)*dt;
  o.rush=damp(o.rush,still?0:me?fast:min(1,fast/max(2,n*.45)),fast?7:2.6,dt);
  o.carve=damp(o.carve,still||!n?0:carve/n,6,dt);
  o.lift=me?level(o,me.x,me.z):0;
  const near=o.waves.reduce((m,q)=>q.z<2?max(m,q.z):m,-99);o.rise=smooth(-3,1.2,near);
  o.brace=me&&me.surgeUntil>t?1:0;
  // Remember steering for the wakes, 25 samples a second.
  const tick=floor(ctx.time*25);
  if(o.tick!==tick){o.tick=tick;for(const [i,p] of w.b.entries()){const h=o.track[i]??=[];h.unshift({x:ctx.cast.seats[i]?.x??p.x,dry:rules(56).height(w,p)>.05});if(h.length>18)h.length=18}}
  return o
 }

 // ---- 57 Fuse Garden ------------------------------------------------
 // A moonlit greenhouse where the flowers are bombs. Three things have to
 // read at a glance: which flower I would light, where a fuse is heading,
 // and the exact edge of the blast. Everything else is stage dressing.
 define('57lit',(t,p,v,n)=>{hiss(t,{f:5200,to:2600,q:2,len:.05,vol:.2*v,pan:n});tone(t,{f:240*p,to:620*p,len:.11,vol:.16*v,type:'triangle',pan:n});hiss(t,{f:2600,to:6800,q:1.6,len:.34,vol:.09*v,at:.05,pan:n})});
 define('57sizzle',(t,p,v,n)=>{for(let i=0;i<7;i++)hiss(t,{f:(3400+i*420)*p,to:(5200+i*420)*p,q:3,len:.03,vol:(.06+.012*i)*v,at:i*.033,pan:n});tone(t,{f:420*p,to:1150*p,len:.25,vol:.045*v,pan:n})});
 define('57blast',(t,p,v,n)=>{hiss(t,{f:5200,to:900,q:.6,len:.05,vol:.26*v,pan:n});tone(t,{f:170*p,to:40,len:.32,vol:.4*v,pan:n});hiss(t,{f:1900*p,to:150,q:.4,len:.36,vol:.3*v,type:'lowpass',pan:n});tone(t,{f:523*p,len:.26,vol:.12*v,type:'triangle',at:.015,pan:n});tone(t,{f:1046*p,len:.16,vol:.06*v,type:'triangle',at:.06,pan:n})});
 define('57launch',(t,p,v,n)=>{hiss(t,{f:3200,to:800,q:.7,len:.06,vol:.24*v,pan:n});tone(t,{f:260*p,to:1040*p,len:.24,vol:.15*v,type:'triangle',pan:n});tone(t,{f:980*p,to:300*p,len:.3,vol:.08*v,at:.24,pan:n})});
 define('57flop',(t,p,v,n)=>{tone(t,{f:170*p,to:60,len:.14,vol:.24*v,pan:n});hiss(t,{f:1200,to:400,q:.6,len:.1,vol:.12*v,pan:n})});
 define('57sprout',(t,p,v,n)=>{tone(t,{f:300*p,to:760*p,len:.07,vol:.09*v,pan:n});tone(t,{f:900*p,len:.06,vol:.04*v,type:'triangle',at:.05,pan:n})});
 define('57danger',(t,p,v,n)=>{for(let i=0;i<3;i++)tone(t,{f:620*p*(1+.12*i),len:.05,vol:.075*v,type:'square',at:i*.075,pan:n})});
 define('57point',(t,p,v,n)=>[0,7,12].forEach((k,i)=>tone(t,{f:784*p*2**(k/12),len:.18,vol:.085*v,type:'triangle',at:i*.05,pan:n})));
 const COLS=5,bedX=j=>(j%COLS-2)*1.94,bedZ=j=>(floor(j/COLS)-1)*2.27,TILT=.86;
 const hues=[0xffc928,0xff6fb0,0xff8f3a,0xb99bff,0xfff0d6];
 // One vine between two neighbouring beds, always bending the same way.
 const vine=(a,b,u)=>{const flip=a>b;if(flip){[a,b]=[b,a];u=1-u}const v=.17*sin(u*TAU)*((a+b)%2?1:-1),side=b-a===1;return [lerp(bedX(a),bedX(b),u)+(side?0:v),lerp(bedZ(a),bedZ(b),u)+(side?v:0)]};
 const scale=[0,3,5,7,10,12,15,17];
 const late57={sky:[0x24083a,0x5a1a6a,0x8a2f5a],light:0xffd9b8,fill:0xffc9d6,ground:0x6a3f8a,ambient:1.5,power:2.1,rim:0xff6a4a,rimPower:2.6,key:[-4,10,6],bounds:[8,7]};
 const night57={sky:[0x0d0930,0x241a66,0x1c5a74],light:0xfff1d6,fill:0xcfe0ff,ground:0x2f6f9a,ambient:1.45,power:2,rim:0x7fd0ff,rimPower:2.2,key:[-4,10,6],bounds:[8,7]};
 S.add(57,{
  look:night57,bounds:{x:5,z:3.81,top:1.3},span:6.2,tight:.45,dust:0x9fe8b0,hitColor:0xffe07a,vignette:.32,
  build(root,kit){
   const {T}=kit,soil=0x32193f;
   kit.mesh(root,'plane',0x12343f,[0,-.16,-2],[90,1,60]);
   // Terrace, stepping stones and a moonlit pond in front of the beds.
   kit.painted(root,34,34,c=>{
    const g=c.createRadialGradient(0,1,4,0,1,17);g.addColorStop(0,'#2b6f78');g.addColorStop(.6,'#1d4f62');g.addColorStop(1,'#12343f');c.fillStyle=g;c.fillRect(-17,-17,34,34);
    for(let j=-17;j<17;j++)for(let i=-11;i<11;i++){const x=i*1.55+(j%2?.78:0),v=hash(i*7+j*31);c.fillStyle=v>.66?'rgba(140,225,230,.13)':v>.33?'rgba(6,24,52,.2)':'rgba(120,120,220,.12)';c.beginPath();c.roundRect?.(x+.05,j+.05,1.45,.9,.16);c.fill()}
    const pond=(x,z,a,b)=>{c.fillStyle='#8d7bd0';c.beginPath();c.ellipse(x,z,a+.28,b+.28,0,0,TAU);c.fill();const q=c.createRadialGradient(x,z-.4,.2,x,z,a);q.addColorStop(0,'#49b8d8');q.addColorStop(1,'#1c4f9c');c.fillStyle=q;c.beginPath();c.ellipse(x,z,a,b,0,0,TAU);c.fill();
     c.strokeStyle='rgba(200,250,255,.5)';c.lineWidth=.06;for(const k of [.35,.6,.82]){c.beginPath();c.ellipse(x,z,a*k,b*k,0,.4,2.1);c.stroke()}c.fillStyle='#fff3c4';c.beginPath();c.arc(x+a*.3,z-b*.3,.34,0,TAU);c.fill()};
    pond(.4,7.9,2.7,1.45);pond(-9.3,1,1.7,2.6);
    for(const [x,z] of [[-3.6,5.5],[-4.4,6.7],[-3.9,8],[4.6,5.7],[4.9,7],[4.2,8.4],[2.9,10.2],[.8,10.9],[-1.4,10.6],[-3,9.8]]){c.fillStyle='rgba(6,20,44,.4)';c.beginPath();c.ellipse(x+.06,z+.1,.6,.42,0,0,TAU);c.fill();c.fillStyle='#8fa9c9';c.beginPath();c.ellipse(x,z,.56,.38,0,0,TAU);c.fill()}
   },{y:-.12});
   const set=kit.group(root);
   // Raised lawn in a stone frame.
   kit.mesh(set,kit.slab(11.2,.3,8.8,.7),0x7b62b8,[0,-.17,0],1);kit.mesh(set,kit.slab(10.7,.3,8.3,.55),0x4d3a86,[0,-.155,0],1);
   for(let k=0;k<46;k++){
    const top=k<30,d=k%2?1:-1,j=floor(k/2),x=top?(j-7)*.76:d*5.55,z=top?d*4.36:(j-15-3.5)*1.04;
    if(top&&d>0&&abs(x)>5.4)continue;
    kit.mesh(set,'bead',j%3?0x0f6a55:0x178a63,[x,.05,z],[.46,.3+.1*hash(k),.4]);
    if(j%2)kit.mesh(set,'bead',hues[k%5],[x+.12,.36,z+.12],[.1,.1,.1]);
   }
   for(let j=0;j<15;j++){
    const x=bedX(j),z=bedZ(j);
    kit.mesh(set,'can',0xb78cf0,[x,.04,z],[.64,.13,.64]);kit.mesh(set,'can',soil,[x,.1,z],[.54,.05,.54]);
    for(let n=0;n<5;n++){const a=n/5*TAU+j;kit.mesh(set,'bead',n%2?0x4a2a57:0x24102f,[x+.36*sin(a),.12,z+.36*cos(a)],[.12,.06,.1])}
    for(const b of [j%COLS<COLS-1?j+1:-1,j+COLS<15?j+COLS:-1])if(b>=0){
     const path=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const [vx,vz]=vine(j,b,.2+.6*i/8);return new T.Vector3(vx,.05+.035*sin(i*1.9),vz)}));
     kit.mesh(set,new T.TubeGeometry(path,16,.062,6),0x0c3f3f);
     for(const u of [.36,.64]){const [vx,vz]=vine(j,b,u);kit.mesh(set,'bead',0x3fbf74,[vx+.1,.07,vz+.07],[.12,.03,.065],{ry:j+u*4})}
    }
   }
   // Storybook clutter around the frame: mushrooms, pots, can and ferns.
   const mushroom=(x,z,s,c)=>{kit.mesh(set,'can',0xf4e3ff,[x,s*.45,z],[s*.17,s*.95,s*.17]);kit.mesh(set,'ball',c,[x,s*.92,z],[s*.62,s*.4,s*.62]);for(let n=0;n<5;n++){const a=n*1.26+x;kit.mesh(set,'bead',0xfff3dc,[x+s*.36*sin(a),s*1.24,z+s*.36*cos(a)],[s*.1,s*.05,s*.1],{kind:'glow'})}};
   mushroom(-6.8,-3.4,1.5,0xff5d7d);mushroom(-7.9,-1.7,.9,0xa66bff);mushroom(6.9,-2.7,1.2,0x9a6bff);mushroom(7.9,-.8,1.7,0xff7a5c);mushroom(-6.9,2.2,.8,0xff5d7d);mushroom(6.8,3.3,.8,0xff5d7d);
   for(const [x,z,s] of [[-2.5,6.2,.62],[-3,6.6,.42],[3.6,6.6,.7],[3.3,9.1,.5],[-4.9,8.8,.9],[5.6,9,1],[-1.9,9.7,.55]])mushroom(x,z,s,s>.6?0xa66bff:0xff5d7d);
   for(const [x,z,s] of [[-.8,7.5,.42],[.9,8.6,.34],[1.9,7.3,.3]]){kit.mesh(set,'can',0x35b978,[x,-.08,z],[s,.04,s*.8]);kit.mesh(set,'bead',0xff8fc4,[x+.05,.03,z],[s*.32,s*.24,s*.32])}
   const pot=(x,z,s)=>{kit.mesh(set,'can',0xd9724a,[x,s*.4,z],[s*.42,s*.75,s*.42]);kit.mesh(set,'can',0xf08c5c,[x,s*.8,z],[s*.52,s*.2,s*.52]);for(let n=0;n<6;n++){const a=n/6*TAU;kit.mesh(set,'bead',n%2?0x2fae78:0x56d38a,[x+s*.34*sin(a),s*1.25,z+s*.34*cos(a)],[s*.12,s*.1,s*.5],{ry:a,rx:-.7})}};
   pot(-5.9,-6,1.2);pot(-4.2,-6.8,.9);pot(5.4,-6.1,1.1);pot(7.3,-5.6,1.5);pot(1.4,-7.4,1);
   kit.mesh(set,'can',0x55c9d8,[3.1,.6,-6.3],[.62,1.1,.62]);kit.mesh(set,'can',0x55c9d8,[3.95,.85,-6.2],[.1,1.1,.1],{rz:-.9});kit.mesh(set,'can',0x8ae6ee,[4.42,1.2,-6.2],[.26,.12,.26],{rz:-.9});kit.mesh(set,'ring',0x8ae6ee,[2.45,.75,-6.3],[.42,.8,.42],{rx:PI/2});
   for(let k=0;k<20;k++){const d=k%2?1:-1,x=d*(8.6+hash(k)*5),z=-7+floor(k/2)*1.7;for(let n=0;n<3;n++)kit.mesh(set,'bead',n%2?0x0d5a58:0x137062,[x+(n-1)*.45,.55,z],[.26,1.05+hash(k+n)*.6,.14],{rz:(n-1)*-.55,ry:k})}
   // Greenhouse ribs arch over the far side.
   for(const [z,r,c] of [[-5.4,8.4,0x3f7fa3],[-8.6,9.6,0x2c5b86],[-12,11,0x223f70]]){
    const rib=new T.TorusGeometry(r,.1,6,44,PI);kit.mesh(set,rib,c,[0,-.3,z]);
    for(let n=1;n<8;n++){const a=n/8*PI;kit.mesh(set,'can',c,[r*cos(a),r*sin(a)-.3,z-1.5],[.05,3.4,.05],{rx:PI/2})}
   }
   kit.merge(set);
   const lawn=kit.painted(root,10.1,7.7,c=>{
    c.fillStyle='#17705c';c.fillRect(-5.1,-3.9,10.2,7.8);
    for(let j=0;j<11;j++)if(j%2){c.fillStyle='#1b7c63';c.fillRect(-5.05+j*.92,-3.9,.92,7.8)}
    // Moonlight through the panes.
    c.fillStyle='rgba(150,235,255,.15)';
    for(let k=0;k<3;k++)for(let r=0;r<2;r++){const x=-4.3+k*3.3+r*1.1,z=-3.3+r*3.4;c.beginPath();c.moveTo(x,z);c.lineTo(x+1.9,z);c.lineTo(x+2.75,z+2.9);c.lineTo(x+.85,z+2.9);c.fill()}
    c.lineCap='round';
    for(let k=0;k<150;k++){const x=(hash(k*5)-.5)*9.8,z=(hash(k*11)-.5)*7.4;c.strokeStyle=k%3?'rgba(120,235,160,.35)':'rgba(8,52,60,.4)';c.lineWidth=.035;for(const d of [-.06,0,.06]){c.beginPath();c.moveTo(x+d*.4,z);c.lineTo(x+d,z-.13);c.stroke()}}
    for(let k=0;k<26;k++){c.fillStyle=k%2?'#ffe9a8':'#ffb3d1';c.beginPath();c.arc((hash(k*17)-.5)*9.6,(hash(k*29)-.5)*7.2,.035,0,TAU);c.fill()}
   },{y:.012});
   const floorBatch=(g,cap,opacity,order)=>{const b=kit.batch(root,g,cap,{kind:'glow',opacity});b.mesh.renderOrder=order;return b};
   return {lawn,
    zone:floorBatch('disc',16,.42,1),fill:floorBatch('disc',16,.5,2),pool:(()=>{const b=kit.batch(root,'plane',20,{kind:'glow'});b.mesh.material=new T.MeshBasicMaterial({map:kit.soft,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending});b.mesh.renderOrder=1;return b})(),
    rim:kit.batch(root,new T.TorusGeometry(1,.032,6,48).rotateX(PI/2),40,{kind:'glow'}),
    petal:kit.batch(root,'bead',170,{cast:true}),bulb:kit.batch(root,'ball',34,{kind:'gloss',cast:false}),
    leaf:kit.batch(root,'bead',64),face:kit.batch(root,'bead',110,{kind:'glow'}),
    glow:kit.batch(root,'bead',330,{kind:'glow'}),spark:kit.batch(root,'gem',50,{kind:'glow'}),dash:kit.batch(root,'box',30,{kind:'glow'}),
    puff:kit.batch(root,new T.SphereGeometry(1,14,10),190),post:kit.batch(root,'can',20)}
  },
  enter(w,ctx){ctx.kit.dress(night57)},
  camera(w,ctx){
   // The lens looks where the fuse is going, then takes the kick when it lands.
   const t=ctx.t,m=ctx.memo('cam',()=>({x:0,z:0,k:0})),me=w.b[ctx.me];
   let next=null,near=0;
   for(const b of w.play.beds)if(b.by>=0){
    if(!next||b.due<next.due)next=b;
    if(me&&b.by!==ctx.me)near=max(near,(1-clamp((hypot(b.x-me.x,b.z-me.z)-w.play.radius)/.9))*clamp(1-(b.due-t)/.8))
   }
   m.k=damp(m.k,me?near:next?clamp(1-(next.due-t)/.6):0,9,ctx.dt);
   m.x=damp(m.x,next?next.x:0,next?5:1.6,ctx.dt);m.z=damp(m.z,next?next.z:0,next?5:1.6,ctx.dt);
   const late=smooth(21.8,22.6,t);
   if(me)return {thumbGuard:!ctx.preview,tilt:(ctx.tall?56:39)-4*m.k-1.5*late,zoom:1+.05*m.k+.02*late,z:ctx.tall?m.z*.05:.1+m.z*.05,lead:.24,...ctx.tall?{}:{x:m.x*.06+me.x*.1}};
   let L=5,R=-5;for(const p of w.b)if(!p.left){L=min(L,p.x);R=max(R,p.x)}
   const c=R>=L?(max(-5,L-1.5)+min(5,R+1.5))/2*.45:0;
   return {tilt:48-4*m.k-2*late,zoom:1+.045*m.k+.02*late,x:c+(m.x-c)*.17,z:m.z*.1,include:w.play.beds.filter(b=>b.by>=0)}
  },
  press(w,ctx){
   const p=w.b[ctx.me],k=rules(57).track.closest(w,p),b=w.play.beds[k];
   ctx.memo('press',()=>({})).at=ctx.time;ctx.cast.squash(ctx.me,.45);
   if(!b){ctx.sound('tick',{i:ctx.me,pitch:.7});ctx.fx.dust(p.x,p.z,5,0x9fe8b0);return true}
   ctx.fx.ring({x:b.x,z:b.z,r:.95,color:ink.mint,life:.24,width:.5});ctx.fx.glow({x:b.x,z:b.z,y:.7,r:.9,color:0xfff0b0,life:.14});
   ctx.fx.burst({x:b.x,z:b.z,y:1,n:9,color:[0xffffff,ink.gold],speed:2.6,up:3.2,size:.08,life:.32,shape:'shard'});
   ctx.cam.punch(.022);ctx.sound('57lit',{i:ctx.me});return true
  },
  shoved(w,p,i,ctx){
   const by=p.shoveBy,mine=i===ctx.me,own=by===ctx.me;
   ctx.hit(p.x,p.z,p.shoveX??0,p.shoveZ??0,{seats:own?[i,by]:[i],power:mine?1.35:own?1.15:.95,color:0xffe07a,sound:'57launch',y:.7});
   ctx.fx.burst({x:p.x,z:p.z,y:.7,n:9,color:[0xffffff,0xff6fb0,ink.gold],speed:3.5,up:5,size:.12,life:.8,shape:'strip'});
   ctx.cast.squash(i,-.5);return false
  },
  scored(w,p,i,gain,ctx){
   const n=max(gain,p.combo||0);
   ctx.sound('57point',{x:p.x,i:ctx.me>=0?i:undefined,pitch:2**(scale[min(7,n-1)]/12),vol:i===ctx.me?1:.5});
   return {text:n>1?'×'+n:'+'+gain,color:n>1?ink.gold:ink.mint,sound:'',all:n>2}
  },
  watch(w,ctx){
   const {fx,cam}=ctx,t=ctx.t,a=w.play,me=w.b[ctx.me],links=ctx.memo('links',()=>new Map());
   const close=b=>me?1-clamp((hypot(b.x-me.x,b.z-me.z)-1.6)/3.4):1;
   let risk=0;
   for(const [k,b] of a.beds.entries()){
    const src=a.beds[b.source],mine=b.by===ctx.me&&ctx.me>=0;
    if(ctx.edge('lit'+k,b.lit)&&b.by>=0&&b.source<0&&ctx.fresh(b.lit)){
     if(!mine){ctx.sound('57lit',{x:b.x,vol:.35+.4*close(b)});fx.ring({x:b.x,z:b.z,r:.9,color:0xffffff,life:.24,width:.5})}
     fx.burst({x:b.x,z:b.z,y:1,n:6,color:[0xffffff,ink.gold],speed:2.4,up:3,size:.07,life:.3})
    }
    if(ctx.edge('run'+k,b.by>=0&&src&&t>=b.due-.25?b.id:0)&&b.by>=0&&src)ctx.sound('57sizzle',{x:src.x,pitch:1+.12*(links.get(b.id)||0),vol:.4+.6*close(b)});
    if(ctx.edge('blast'+k,b.blast)&&ctx.fresh(b.blast)){
     const n=(links.get(b.id)||0)+1,near=close(b),owner=b.paint===ctx.me&&ctx.me>=0,dx=src?b.x-src.x:0,dz=src?b.z-src.z:-1,d=hypot(dx,dz)||1,hue=hues[k%5];
     links.set(b.id,n);if(links.size>40)links.delete(links.keys().next().value);
     const power=(.75+.22*min(4,n))*(ctx.me<0?1:.35+.65*near);
     fx.glow({x:b.x,y:.7,z:b.z,r:a.radius*1.25,color:0xffdf8a,life:.2});
     fx.ring({x:b.x,z:b.z,y:.09,r:a.radius,color:0xffffff,life:.34,width:.34});
     fx.ring({x:b.x,z:b.z,y:.07,r:a.radius*1.22,from:.5,color:hue,life:.5,width:.2,alpha:.6});
     fx.burst({x:b.x,z:b.z,y:.6,n:12,color:[hue,hue,0xffffff],speed:5.4,up:5.6,gravity:7,drag:2.2,size:.17,life:.95,shape:'strip',spin:9});
     fx.burst({x:b.x,z:b.z,y:.5,n:7,color:[0xfff3c4,ink.gold],speed:6.5,up:2.6,size:.11,life:.38,shape:'shard'});
     fx.mark({x:b.x,z:b.z,r:1,color:0x0c0620,life:1.3,alpha:.6});
     cam.shake(.3*power);cam.kick(dx/d,dz/d,.12*power);cam.punch(.026*power);
     if(n>=3)fx.flash(0xffe9b0,.09,.12);
     ctx.sound('57blast',{x:b.x,pitch:2**(scale[min(7,n-1)]/12),vol:(owner||ctx.me<0?1:.3+.6*near)*(.8+.07*n)});
     if(owner)ctx.buzz('hit',ctx.me)
    }
    if(ctx.edge('grown'+k,b.by<0&&t>=b.ready?b.ready:-1)&&b.by<0&&b.ready>0&&t>=b.ready){
     fx.burst({x:b.x,z:b.z,y:.5,n:5,color:[0xd9ffb0,hues[k%5]],speed:1.6,up:2.6,size:.07,life:.4,shape:'bead'});
     ctx.sound('57sprout',{x:b.x,pitch:1+.05*(k%5),vol:.28*(.3+.7*close(b))})
    }
    if(me&&!me.left&&b.by>=0&&!mine&&hypot(b.x-me.x,b.z-me.z)<=a.radius)risk=max(risk,b.id)
   }
   if(me&&ctx.edge('risk',risk)&&risk){ctx.sound('57danger',{i:ctx.me,vol:.8});ctx.buzz('soft',ctx.me)}
   if(ctx.edge('final',t>=22)&&t>=22){
    ctx.kit.dress(late57);fx.flash(0xff8a5c,.2,.3);cam.punch(.05);ctx.sound('warn',{pitch:1.2});ctx.sound('bell',{pitch:.75});
    if(me)fx.pop({x:me.x,y:2.1,z:me.z,text:'FAST FUSES!',color:ink.coral,size:.44,life:1.1});else fx.pop({x:0,y:1.4,z:-1.2,text:'FAST FUSES!',color:ink.coral,size:.7,life:1.2})
   }
   for(const [i,p] of w.b.entries())if(!p.left&&ctx.edge('flop'+i,p.blown>0&&t-p.blown>.56?p.blown:0)&&p.blown>0&&t-p.blown>.56&&t-p.blown<1){
    ctx.cast.squash(i,.5);fx.dust(p.x,p.z,7,0x9fe8b0);if(i===ctx.me||ctx.me<0)ctx.sound('57flop',{x:p.x,i:ctx.me>=0?i:undefined,vol:ctx.me<0?.45:.9})
   }
  },
  pose(w,p,i,a,ctx){
   if(ctx.still)return;
   const t=ctx.t,m=a.model,out=(n,wave=0)=>m.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*(n+wave*sin(t*26+k*2)));
   const press=ctx.memo('press',()=>({})),mine=i===ctx.me?(ctx.time-(press.at??-9))/.34:9,room=(t-p.fired)/.34,u=mine<1?mine:i===ctx.me?9:room;
   // Hop up, slam the flower, bounce off it.
   if(u>=0&&u<1){a.lean.position.y+=.62*sin(PI*min(1,u*1.25));a.lean.rotation.x+=.75*ease.hit(clamp((u-.25)/.75));out(1.5*(1-u))}
   const v=(t-p.blown)/.58;
   if(p.blown>0&&v>=0&&v<1){
    // Launched: a high arc with a full tumble along the shove, face up at the end.
    a.lean.position.y+=1.35*sin(PI*v);a.lean.rotation.x+=-(p.shoveZ||0)*-TAU*ease.out(v);a.lean.rotation.z+=-(p.shoveX||0)*TAU*ease.out(v);out(1.9,.5);
    const c=a.size;a.lean.position.y+=c*.35*sin(PI*v)
   }else if(p.blown>0&&v>=1&&v<1.9){const k=(1.9-v)/.9;a.lean.rotation.z+=.3*sin(v*21)*k;out(.7*k)}
   else for(const b of w.play.beds)if(b.by>=0&&b.by!==i&&hypot(b.x-a.x,b.z-a.z)<w.play.radius){
    // Panic inside somebody else's ring.
    const k=clamp(1-(b.due-t)/.6);a.lean.position.x+=.035*sin(t*52+i)*k;out(1.7*k,.35);a.lean.scale.y*=1+.06*k;break
   }
   if(t-p.wonAt<.42&&t>=p.wonAt){a.lean.position.y+=.45*sin(PI*(t-p.wonAt)/.42);out(1.9,.3)}
  },
  draw(w,ctx,set){
   const a=w.play,t=ctx.t,still=ctx.still,T=still?0:ctx.time,me=w.b[ctx.me],late=t>=22;
   const all=['zone','fill','pool','rim','petal','bulb','leaf','face','glow','spark','dash','puff','post'];
   for(const k of all)set[k].begin();
   const pick=me&&!me.left?rules(57).track.closest(w,me):-1;
   for(const [k,b] of a.beds.entries()){
    const hot=b.by>=0,mine=hot&&b.by===ctx.me,{x,z}=b,hue=hues[k%5],f=hot?clamp((t-b.lit)/(b.due-b.lit)):0,left=b.due-t;
    const tone57=mine?ink.mint:ink.coral;
    if(hot){
     // The disc is the exact blast radius. The bright core fills to meet it.
     const blink=!still&&left<.09;
     set.zone.put(mine?0x18b89a:0xd81e4c,x,.03+k*.0012,z,a.radius,1,a.radius);
     const r=a.radius*ease.inOut(f);set.fill.put(blink?0xffffff:mine?0x5bffe4:0xff6a4a,x,.05+k*.0012,z,r,1,r);
     set.rim.put(blink?0xffffff:tone57,x,.07,z,a.radius,1,a.radius)
    }
    // Fuse along the vine: a dotted route first, then the racing spark.
    if(hot&&b.source>=0){
     const run=(t-b.due+.25)/.25,N=13;
     for(let n=1;n<=N;n++){
      const u=n/(N+1),[vx,vz]=vine(b.source,k,u);
      if(run>0&&u<run){const heat=1-min(1,(run-u)*1.6);set.glow.put(heat>.55?0xffffff:heat>.2?ink.gold:0xff7a2f,vx,.12+.05*heat,vz,.06+.055*heat)}
      else{const pulse=still?.5:.5+.5*sin(u*16-T*15);set.glow.put(tone57,vx,.1,vz,.045+.032*pulse)}
     }
     if(run>0&&run<1){
      const [hx,hz]=vine(b.source,k,clamp(run)),q=still?1:.8+.35*noise(T*30,k);
      set.glow.put(0xffffff,hx,.3,hz,.19*q);for(let n=0;n<3;n++)set.spark.put(n?ink.gold:0xffffff,hx,.3,hz,.11,.62*q,.11,0,T*13+n*PI/3);
      set.pool.put(0xffb648,hx,.06,hz,2.2,1,2.2);
      const S0=ctx.memo('fizz',()=>({})),beat=floor(ctx.time*30);if(!still&&S0[k]!==beat){S0[k]=beat;ctx.fx.burst({x:hx,z:hz,y:.25,n:2,color:[0xffffff,ink.gold,0xff8a3a],speed:2.4,up:2.6,size:.065,life:.3})}
     }
    }
    const age=(t-b.blast)/.3;
    if(age>0&&age<1&&b.blast>0){
     // Cartoon fireball: white heart, gold, coral, then plum smoke.
     const cool=[0xffffff,0xfff0a8,ink.gold,0xff8a3a,0xff4a5e,0x8a3f9a],R=a.radius*(.3+.42*ease.out(min(1,age*1.4))),s=.33*(1-age)**1.1*(age<.1?age/.1:1);
     for(let n=0;n<10;n+=still?2:1){const h=n/10*TAU+k,rr=R*(.72+.28*(n%2)),c=cool[min(5,floor(age*5.2+(n%3)*.5))];set.puff.put(c,x+rr*sin(h),.3+.7*sin(PI*min(1,age*1.2))*(.6+.4*(n%3)),z+rr*cos(h)*.92,s*(.75+.3*(n%2)))}
     if(age<.4&&!still)set.puff.put(age<.16?0xffffff:0xfff0a8,x,.7,z,.6*(1-age*2.2));
     if(b.source>=0)for(let n=1;n<=9;n++){const [vx,vz]=vine(b.source,k,n/10);set.glow.put(0xff7a2f,vx,.1,vz,.06*(1-age))}
    }
    // The plant itself. Bud while it regrows, bomb once it opens.
    const open=hot?1:clamp((t-b.ready+.3)/.3),bud=b.ready>0?clamp((t-b.blast-.2)/max(.2,b.ready-b.blast-.45)):1;
    const shown=pick===k&&!hot,close=w.b.some(p=>!p.left&&abs(p.x-x)<.55&&p.z-z<.5&&p.z-z>-.75);
    const sway=still?0:.07*sin(T*1.8+k),pop=open>0?(still?open:ease.back(open)):0;
    const squeeze=hot&&left<.07&&!still?.78:1,swell=(1+(hot?.36*f*f:0)+(shown&&!still?.06*sin(T*8):0))*squeeze*(close&&!hot?.86:1);
    const jx=hot&&!still?noise(T*34,k)*.075*f:0,jz=hot&&!still?noise(T*31,k+9)*.05*f:0;
    const g=pop*swell,cy=.2+.42*max(pop,bud*.35)+(hot?.16*f:0),cx=x+sway*.6+jx,cz=z+jz;
    for(let n=0;n<3;n++){const h=n/3*TAU+k*1.3,s=.35+.65*max(pop,bud);set.leaf.put(n%2?0x2fae62:0x5bd97a,x+.36*s*sin(h),.16,z+.36*s*cos(h),.12*s,.05*s,.3*s,h,0,-.25)}
    if(open<=0){
     // Closed and green means not yet.
     if(bud>0){set.leaf.put(0x74e08a,cx,.18+.2*bud,cz,.15*bud+.05,.24*bud+.05,.15*bud+.05);set.petal.put(hue,cx,.32+.25*bud,cz,.07*bud,.1*bud,.07*bud)}
     continue
    }
    const white=hot&&!still&&sin(f*f*19)>.4&&f>.2,petal=white?0xffffff:hot?mine?0x3ff0cc:0xff5470:hue,alt=white?0xffffff:hot?mine?0xb9fff0:0xffc2a0:hue===0xfff0d6?0xffb3d1:0xfff0d0;
    set.leaf.put(0x35c26a,x+sway*.3,cy*.5,z,.075,cy*.55,.075);
    const st=sin(TILT),ct=cos(TILT);
    for(let n=0;n<9;n++){
     const h=n/9*TAU+(still?0:sin(T*.7+k)*.12),r=.35*g*(hot?1+.1*f:1),ry=r*sin(h),curl=hot?.1*f*g:0;
     set.petal.put(n%3===1?alt:petal,cx+r*cos(h),cy+ry*ct+curl,cz-ry*st+curl,.235*g,.15*g,.09*g,0,h,-TILT+.001)
    }
    // Fat glossy bulb and its face.
    const R=.3*g*(1+(hot?.12*f:0)),nx=0,ny=st,nz=ct;
    set.bulb.put(hot&&left<.09&&!still?0xffffff:hot?mine?0x0f6e6a:0x8c1238:0x3d1c4f,cx,cy+.09*g,cz+.05*g,R,R*.96,R);
    const ex=R*.36,ey=cy+.09*g+R*.93*ny*.86,ez=cz+.05*g+R*.93*nz*1.05;
    if(hot){for(const d of [-1,1]){set.face.put(0xffffff,cx+d*ex,ey+.03*g,ez,.085*g*(1+.4*f));set.face.put(0x1d1240,cx+d*ex*.9,ey+.05*g,ez+.06*g,.036*g)}set.face.put(0xffd23f,cx,ey-.12*g,ez+.07*g,.05*g*(1+f),.04*g*(1+f),.03*g)}
    else for(const d of [-1,1]){const nap=!shown&&!still&&sin(T*.9+k*2.4)>.93;set.face.put(0xffffff,cx+d*ex,ey,ez,.062*g,nap?.012:.075*g,.05*g);set.face.put(0x1d1240,cx+d*ex,ey+.018*g,ez+.045*g,.03*g,nap?.008:.036*g,.02*g)}
    // Stub of fuse on top, burning once lit by hand.
    set.leaf.put(0xd8b98a,cx+.05*g,cy+.09*g+R*1.08,cz-.02,.03*g,.13*g,.03*g,0,-.35);
    if(hot&&b.source<0){const q=still?1:.7+.5*abs(noise(T*28,k));const fy=cy+.09*g+R+.2*g*(1-f);set.glow.put(0xffffff,cx+.1*g,fy,cz,.08*q);for(let n=0;n<3;n++)set.spark.put(n?ink.gold:0xffffff,cx+.1*g,fy,cz,.05,.28*q,.05,0,T*15+n*PI/3)}
    if(shown){
     // Target reticle: eight turning dashes, bright only when a press works.
     const live=!(me.wait>0),r=.86+(still?0:.05*sin(T*8));
     for(let n=0;n<8;n++){const h=n/8*TAU+T*1.5;set.dash.put(live?0xffffff:0x9fb4c8,x+r*sin(h),.12,z+r*cos(h),live?.3:.18,.05,live?.1:.07,h)}
     if(live)set.pool.put(0x7dffe0,x,.05,z,2.6,1,2.6)
    }
   }
   // Lanterns flare for the last eight seconds.
   for(let k=0;k<6;k++){
    const d=k%2?1:-1,x=k<4?d*5.5:d*2.1,z=k<2?-4.35:k<4?4.35:-4.5,b=still?1:1+.08*noise(T*(late?9:2),k),c=late?0xff5a4a:0xffc65a;
    set.post.put(0x2c1a55,x,.45,z,.05,.95,.05);set.glow.put(c,x,1.05,z,.2*b,.25*b,.2*b);set.post.put(0x2c1a55,x,1.33,z,.16,.06,.16);set.pool.put(c,x,.05,z,4.6*b,1,3.8*b)
   }
   if(!still)for(let k=0;k<26;k++){const x=(hash(k)-.5)*15+sin(T*.5+k*2)*.7,z=(hash(k*7)-.5)*15+cos(T*.4+k)*.6,r=.022+.022*max(0,sin(T*2.2+k*1.7));if(abs(x)<5&&abs(z)<4&&k%3)continue;set.glow.put(0xe9ff8a,x,.7+hash(k*3)*1.6+.2*sin(T+k),z,r)}
   for(const k of all)set[k].end()
  }
 });
})();
