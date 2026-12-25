// Spotlight views: 54 Stampede Station and 55 Magnet Mayhem.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,lerp,damp,ease,TAU,ink,noise,hash,rnd,Spring}=S,{sin,cos,abs,min,max,PI,hypot,floor,sign,atan2}=Math;
 const {tone,hiss,define}=S.audio;
 const len=(a,b)=>hypot(a.x-b.x,a.z-b.z);

 // Bake a small model into one coloured geometry, then draw many of it in
 // one call from a jointed skeleton of plain nodes.
 function bake(kit,draw){const g=new kit.T.Group();draw(g);kit.merge(g);return g.children[0].geometry}
 function troop(kit,parent,geom,cap,{cast=true,kind='toon'}={}){
  const {T}=kit,m=new T.InstancedMesh(geom,kit.mat(0xffffff,kind,{vertexColors:true}),cap),c=new T.Color();
  m.count=0;m.frustumCulled=false;m.castShadow=cast;m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m);
  return {begin(){m.count=0},
   put(node,hex=0xffffff){if(m.count<cap){m.setMatrixAt(m.count,node.matrixWorld);m.setColorAt(m.count++,c.setHex(hex))}},
   end(){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
 }
 // Tip an actor about its middle, along a floor direction.
 function tip(a,dx,dz,angle){
  const d=hypot(dx,dz);if(d<.01||!angle)return;
  dx/=d;dz/=d;
  const {quaternion:q,position:p}=a.lean,c=a.size*1.02;
  axis??=new (a.lean.position.constructor)();q.setFromAxisAngle(axis.set(dz,0,-dx),angle);
  p.x-=dx*sin(angle)*c;p.z-=dz*sin(angle)*c;p.y+=c*(1-cos(angle))
 }
 let axis;
 // A soft-edged upright beam, for the thing everybody wants.
 function beam(kit,parent,color,r=.6,h=3.4,alpha=.5){
  const {T}=kit,m=new T.Mesh(new T.CylinderGeometry(r*1.25,r,h,28,1,true).translate(0,h/2,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,
   uniforms:{c:{value:new T.Color(color)},a:{value:alpha},t:{value:0}},
   vertexShader:'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
   fragmentShader:`varying vec2 u;varying float f;uniform vec3 c;uniform float a,t;void main(){float y=1.-u.y;
    float s=.72+.28*sin(u.x*37.7+t*2.);gl_FragColor=vec4(c,a*y*y*s*smoothstep(0.,.55,f));
    #include <colorspace_fragment>
    }`}));
  m.renderOrder=4;parent.add(m);return m
 }

 // ---- 54 Stampede Station -------------------------------------------
 // A frontier railway platform at sundown. Five boarded lanes run from
 // gate to gate. Rams paw behind a gate, the lane ahead of them lights up,
 // and the boards jump as they thunder across. The gold case is the only
 // thing that glows, so the holder can be found at a glance.
 const row=j=>(j-2)*1.48,GATE=5.16;
 const wool=0x4a2869,tuft=0x5b347c,face=0x2a1538,horn=0xfff0d2;
 const run54=(h,t)=>{const u=(t-h.go)/h.travel;return {x:h.dir*(11.1*u-5.55),z:h.from+(h.to-h.from)*u,u}};
 define('54hoof',(t,p,v,n)=>{tone(t,{f:118*p,to:44,len:.09,vol:.26*v,pan:n});hiss(t,{f:900,to:220,q:.7,len:.05,vol:.17*v,pan:n});tone(t,{f:96*p,to:40,len:.09,vol:.2*v,at:.062,pan:n})});
 define('54snort',(t,p,v,n)=>{hiss(t,{f:620*p,to:240,q:1.6,len:.17,vol:.3*v,pan:n});tone(t,{f:120*p,to:72*p,len:.2,vol:.13*v,type:'sawtooth',pan:n});hiss(t,{f:2600,to:900,q:.7,len:.1,vol:.09*v,at:.02,pan:n})});
 define('54paw',(t,p,v,n)=>{hiss(t,{f:1500*p,to:420,q:.9,len:.1,vol:.16*v,pan:n});tone(t,{f:150*p,to:70,len:.06,vol:.1*v,pan:n})});
 define('54gate',(t,p,v,n)=>{hiss(t,{f:2300,to:500,q:.8,len:.06,vol:.26*v,pan:n});tone(t,{f:240*p,to:88,len:.14,vol:.2*v,type:'square',pan:n});tone(t,{f:640*p,to:310,len:.09,vol:.05*v,type:'square',at:.03,pan:n})});
 define('54bell',(t,p,v)=>[0,.17].forEach(at=>{tone(t,{f:1180*p,len:.32,vol:.05*v,at});tone(t,{f:2790*p,len:.16,vol:.022*v,at})}));
 define('54slam',(t,p,v,n)=>{hiss(t,{f:3600,to:380,q:.5,len:.09,vol:.34*v,pan:n});tone(t,{f:190*p,to:38,len:.32,vol:.42*v,pan:n});tone(t,{f:310*p,to:92,len:.13,vol:.18*v,type:'square',pan:n});tone(t,{f:240*p,to:880*p,len:.34,vol:.07*v,type:'triangle',at:.07,pan:n})});
 define('54case',(t,p,v,n)=>{tone(t,{f:172*p,to:88,len:.12,vol:.26*v,type:'triangle',pan:n});hiss(t,{f:4200,to:2100,q:2,len:.05,vol:.16*v,pan:n});[1568,2093,2637].forEach((f,i)=>tone(t,{f:f*p,len:.13,vol:.035*v,type:'triangle',at:.02+i*.034,pan:n}))});
 define('54steal',(t,p,v,n)=>{hiss(t,{f:700,to:4200,q:1.3,len:.16,vol:.22*v,pan:n});tone(t,{f:300*p,to:96,len:.1,vol:.26*v,type:'square',pan:n});[0,5,9,14].forEach((k,i)=>tone(t,{f:587*p*2**(k/12),len:.17,vol:.085*v,type:'triangle',at:.07+i*.05,pan:n}))});
 define('54lost',(t,p,v,n)=>{[7,3,0].forEach((k,i)=>tone(t,{f:294*p*2**(k/12),to:270*p*2**(k/12),len:.13,vol:.1*v,type:'triangle',at:i*.075,pan:n}))});
 define('54dive',(t,p,v,n)=>{hiss(t,{f:360*p,to:3000*p,q:1.1,len:.16,vol:.24*v,pan:n});tone(t,{f:150*p,to:430*p,len:.13,vol:.13*v,pan:n});tone(t,{f:92,to:50,len:.08,vol:.2*v,pan:n})});
 define('54skid',(t,p,v,n)=>{hiss(t,{f:1900*p,to:420,q:.8,len:.24,vol:.15*v,pan:n});tone(t,{f:108,to:52,len:.09,vol:.16*v,pan:n})});
 define('54whistle',(t,p,v)=>{for(const [at,l] of [[0,.24],[.3,.62]])for(const f of [523,659,784])tone(t,{f:f*p*.985,to:f*p,len:l,vol:.055*v,type:'triangle',at});hiss(t,{f:3200,to:2600,q:.5,len:.9,vol:.05*v})});
 define('54chuff',(t,p,v)=>hiss(t,{f:480*p,to:180,q:.7,len:.15,vol:.16*v}));
 const case54=ctx=>ctx.memo('case',()=>({x:new Spring(0,4.6,.48),y:new Spring(0,5.2,.4),z:new Spring(0,4.6,.48),fresh:true,at:-9,fx:0,fy:0,fz:0,spin:0,big:new Spring(1,5,.4),px:0,py:.3,pz:0}));
 // Dive clock. The thumb starts it at once and the room's own time takes over.
 const dive54=(w,p,i,ctx)=>{
  if(p.diveUntil!=null&&ctx.t-p.diveUntil<.34)return ctx.t-(p.diveUntil-.48);
  const q=ctx.memo('press',()=>({at:-9}));
  return i===ctx.me&&ctx.t-q.at<.3?ctx.t-q.at:9
 };
 S.add(54,{
  // The case rides overhead: lift my pointer above it, tag its owner first.
  arrow:w=>w.play.owner>=0?1.25:0,holder:w=>w.play.owner,
  look:{sky:[0x5b2a6e,0xc65a4e,0xe58a4a],horizon:.5,sun:[.8,.9,0],light:0xffdcb0,fill:0xd9c8ff,ground:0xc98aa0,ambient:1.3,power:2.4,key:[-7.5,8,5.2],rim:0xff8a5c,rimPower:1.5,bounds:[9,7]},
  bounds:{x:5.35,z:3.9,top:1.5},span:7,tight:.36,dust:0xffe3bd,hitColor:0xfff0b0,vignette:.24,
  build(root,kit){
   const {T}=kit,far=kit.group(root),deck=kit.group(root);
   // Desert floor, painted once: long evening streaks and a worn trail.
   kit.painted(far,64,46,c=>{
    const g=c.createLinearGradient(0,-23,0,23);g.addColorStop(0,'#5a3270');g.addColorStop(.3,'#9a4a68');g.addColorStop(.62,'#b9626a');g.addColorStop(1,'#7d4270');
    c.fillStyle=g;c.fillRect(-32,-23,64,46);
    for(let k=0;k<150;k++){const x=(hash(k*3)-.5)*62,z=(hash(k*7)-.5)*44,l=.7+hash(k*5)*3.4;c.fillStyle=k%3?'rgba(84,38,92,.18)':'rgba(255,190,150,.22)';c.beginPath();c.ellipse(x,z,l,.1+hash(k)*.24,.06,0,TAU);c.fill()}
    for(const z of [-5.55,5.75]){c.fillStyle='#6d3d5e';c.fillRect(-32,z-1.05,64,2.1);for(let k=0;k<420;k++){c.fillStyle=k%2?'#8f5a72':'#5a3050';c.fillRect((hash(k+z)-.5)*62,z-1+hash(k*9)*2,.13,.09)}}
   },{y:-.72,px:2048});
   const g=kit.group(far);
   // Two tracks frame the platform.
   for(const z of [-5.55,5.75]){
    for(let k=-26;k<=26;k++)kit.mesh(g,'box',k%2?0x573253:0x643b5c,[k*.72,-.66,z],[.3,.12,1.9]);
    for(const s of [-.6,.6]){kit.mesh(g,'box',0x54424f,[0,-.55,z+s],[40,.13,.11]);kit.mesh(g,'box',0xf0c9a0,[0,-.475,z+s],[40,.03,.075])}
   }
   // Station house behind the train.
   kit.mesh(g,'box',0x8c3f3c,[-1.2,.35,-9.3],[11,2.1,2.2]);
   kit.mesh(g,'box',0x35676c,[-1.2,1.62,-8.5],[11.8,.18,2.3],{rx:.42});kit.mesh(g,'box',0x2a5259,[-1.2,1.62,-10.2],[11.8,.18,2],{rx:-.42});
   for(let k=0;k<9;k++)kit.mesh(g,'box',0x2b525a,[-6.6+k*1.36,1.74,-8.5],[.09,.1,2.26],{rx:.42});
   for(let k=0;k<5;k++)kit.mesh(g,'box',0xffd98a,[-5.6+k*2.2,.4,-8.17],[.9,.85,.04],{kind:'glow'});
   // Water tower and windmill silhouettes.
   for(const [x,z,s] of [[7.4,-9.4,1.25],[-10.4,-8.2,1]]){
    for(const a of [-1,1])for(const b of [-1,1])kit.mesh(g,'box',0x5b3134,[x+a*.8*s,.35*s,z+b*.7*s],[.17*s,2.3*s,.17*s],{rz:a*.1});
    kit.mesh(g,'can',0xa85a42,[x,2.2*s,z],[1.15*s,1.5*s,1.15*s]);for(const y of [1.75,2.65])kit.mesh(g,'can',0x5b3134,[x,y*s,z],[1.18*s,.1,1.18*s]);
    kit.mesh(g,'cone',0x35676c,[x,3.35*s,z],[1.35*s,.85*s,1.35*s])
   }
   // Mesas, at two depths.
   for(const [x,z,a,b,h] of [[-13,-15,5,3,4.4],[-5,-18,6,3,3.2],[4,-16.5,4.6,3,5],[12.5,-14.5,5.4,3.4,3.7],[19,-10,4,4,4],[-20,-9,5,4,3.4]]){
    kit.mesh(g,kit.slab(a,h,b,.9),0xa4485a,[x,h/2-.8,z]);kit.mesh(g,kit.slab(a*.94,h*.3,b*.92,.8),0xd06a55,[x,h*.72-.8,z]);kit.mesh(g,kit.slab(a*.9,.3,b*.88,.7),0xf09a63,[x,h-.72,z])
   }
   // Cactus, rocks, hay and barrels line the outside.
   const cactus=(x,z,s)=>{
    kit.mesh(g,'capsule',0x3f8a63,[x,.1*s-.2,z],[.5*s,.62*s,.5*s],{cast:true});
    for(const q of [-1,1]){kit.mesh(g,'capsule',0x4f9f70,[x+q*.42*s,.12*s+q*.1*s,z],[.27*s,.32*s,.27*s],{cast:true});kit.mesh(g,'can',0x4f9f70,[x+q*.27*s,-.08*s+q*.1*s,z],[.1*s,.34*s,.1*s],{rz:PI/2})}
    kit.mesh(g,'bead',0xff8fb0,[x,.78*s-.1,z],.13*s)
   };
   for(const v of [[-8.3,-3.9,1],[8.6,-4.1,1.15],[-7.6,7.6,1.2],[4.6,9.4,1],[-2.6,9.6,.9],[9,7.8,1.3],[1.4,8.2,.7]])cactus(...v);
   for(let k=0;k<26;k++){const x=(hash(k*13)-.5)*22,z=k%2?7.2+hash(k*3)*5:-7.4-hash(k*3)*3,r=.16+hash(k)*.3;kit.mesh(g,'gem',k%3?0x9c4c4b:0xc77650,[x,-.68,z],[r*1.5,r,r*1.2],{ry:k,cast:true})}
   for(const s of [-1,1])for(const [z,h] of [[-4.55,0],[4.55,1]]){
    kit.mesh(g,'can',0x9b5638,[s*6.2,-.3,z],[.36,.8,.36],{cast:true});for(const y of [-.5,-.1])kit.mesh(g,'can',0x4b3340,[s*6.2,y,z],[.375,.07,.375]);
    kit.mesh(g,'can',0xf2bd58,[s*7.15,-.32,z+.1],[.44,.72,.44],{rz:PI/2,ry:.3*s,cast:true});
    if(h)kit.mesh(g,'can',0xf2bd58,[s*6.75,-.32,z+1.05],[.44,.72,.44],{rz:PI/2,ry:-.4*s,cast:true})
   }
   // A handcar and a luggage trolley wait on the near track.
   for(const [x,w] of [[-3.1,2.3],[2.9,1.7]]){
    kit.mesh(g,kit.slab(w,.2,1.5,.12),0x35676c,[x,-.2,5.75],1,{cast:true});for(const a of [-1,1])for(const b of [-.6,.6])kit.mesh(g,'can',0x3a2338,[x+a*w*.32,-.38,5.75+b],[.22,.12,.22],{rx:PI/2});
    for(let k=0;k<4;k++)kit.mesh(g,kit.slab(.62,.42,.5,.1),[0xffcb5c,0xe9738a,0x7fd0c4,0xfff0d2][(k+(w>2))%4],[x+(k%2-.5)*.74+(k>1?.1:0),.12+(k===3?.02:0),5.45+(k>1?.62:0)],1,{ry:.2*(k-1.5),cast:true})
   }
   // Stock pens at both ends. Beaten earth and rails between the lanes.
   for(const s of [-1,1]){
    kit.mesh(g,'box',0x7f4560,[s*7.7,-.42,0],[4.7,.6,7.7]);kit.mesh(g,'box',0xa05f6c,[s*7.7,-.115,0],[4.6,.03,7.4]);
    for(let j=0;j<=5;j++){
     const z=row(j)-.74;
     for(const x of [6.3,7.7,9.1])kit.mesh(g,'box',0x6e3a38,[s*x,.16,z],[.13,.66,.13],{cast:true});
     for(const y of [.14,.36])kit.mesh(g,'box',0x86483f,[s*7.6,y,z],[4.2,.08,.07],{cast:true})
    }
   }
   kit.merge(g);
   // Platform: dark timber frame, a brass edge, lanterns on the corners.
   kit.mesh(deck,'box',0x5a2f3b,[0,-.41,0],[10.5,.62,7.86]);
   for(let k=-6;k<=6;k++){kit.mesh(deck,'box',0x7a4240,[k*.84,-.38,3.96],[.16,.58,.12]);if(k<6)kit.mesh(deck,'box',0x6a3840,[k*.84+.42,-.4,3.93],[.09,.86,.07],{rz:k%2?.9:-.9})}
   for(const s of [-1,1]){
    kit.mesh(deck,'box',0xffe2a6,[0,.012,s*3.77],[10.3,.07,.13]);kit.mesh(deck,'box',0x7a3f3f,[0,-.02,s*3.9],[10.5,.12,.15],{cast:true});
    for(let j=0;j<=5;j++){
     const z=row(j)-.74;
     kit.mesh(deck,'box',0x7c3f3c,[s*GATE,.2,z],[.2,.62,.2],{cast:true});kit.mesh(deck,'box',0xffd98a,[s*GATE,.53,z],[.26,.07,.26],{cast:true})
    }
   }
   kit.merge(deck);
   const boards=kit.batch(root,'box',120,{}),tones=[0xe6bf98,0xdab088,0xeec9a2,0xe0b78e];
   // The train. It idles at the platform and pulls out for the finale.
   const train=kit.group(root,0,0,-5.55),roll=kit.group(train);
   for(let k=0;k<4;k++){
    const x=-9.6+k*3.7;
    kit.mesh(roll,kit.slab(3.4,1.25,1.5,.16),k%2?0x1f7f86:0x19717a,[x,.36,0],1,{cast:true});kit.mesh(roll,kit.slab(3.56,.2,1.7,.2),0xffe6bd,[x,1.05,0]);kit.mesh(roll,kit.slab(3,.18,.86,.16),0xe6b678,[x,1.2,0]);
    kit.mesh(roll,'box',0xffcb5c,[x,-.02,.77],[3.36,.07,.03]);
    for(let j=-1;j<=1;j++)kit.mesh(roll,'box',0xffe9a8,[x+j*1.02,.52,.765],[.7,.5,.03],{kind:'glow'});
    for(const j of [-1.05,1.05])kit.mesh(roll,'can',0x3a2338,[x+j,-.36,.7],[.32,.14,.32],{rx:PI/2})
   }
   const ex=5.4;
   kit.mesh(roll,'can',0x2d2242,[ex+.9,.52,0],[.62,2.9,.62],{rz:PI/2,cast:true});for(const x of [-.2,.75,1.7])kit.mesh(roll,'can',0xffcb5c,[ex+x,.52,0],[.65,.1,.65],{rz:PI/2});
   kit.mesh(roll,kit.slab(1.3,1.6,1.6,.16),0x19717a,[ex-1.15,.55,0],1,{cast:true});kit.mesh(roll,kit.slab(1.6,.2,1.9,.2),0xffe6bd,[ex-1.15,1.42,0]);kit.mesh(roll,'box',0xffe9a8,[ex-1.15,.78,.81],[.6,.5,.03],{kind:'glow'});
   kit.mesh(roll,'can',0x2d2242,[ex+1.9,1.32,0],[.2,.6,.2],{cast:true});kit.mesh(roll,'cone',0x2d2242,[ex+1.9,1.72,0],[.42,.4,.42],{rx:PI,cast:true});kit.mesh(roll,'ball',0xffcb5c,[ex+.75,1.16,0],[.28,.26,.28]);
   kit.mesh(roll,'cone',0xffcb5c,[ex+2.75,-.2,0],[.62,.9,.7],{rz:-PI/2,cast:true});kit.mesh(roll,'bead',0xfff6c8,[ex+2.4,.72,0],[.12,.24,.24],{kind:'glow'});
   for(const j of [-.1,.75,1.6])kit.mesh(roll,'can',0xffcb5c,[ex+j,-.3,.72],[.4,.12,.4],{rx:PI/2});
   kit.merge(roll);
   // Gates, lane lights and the ground cues.
   const bars=kit.batch(root,'box',44,{cast:true}),lamps=kit.batch(root,'bead',40,{kind:'glow'});
   const lane=kit.batch(root,'plane',12,{kind:'glow',opacity:.42}),marks=kit.batch(root,'box',150,{kind:'glow'});
   lane.mesh.renderOrder=1;
   // Rams: woolly body, dropped head with curled horns, four quick legs.
   const body=troop(kit,root,bake(kit,g=>{
    kit.mesh(g,'ball',wool,[0,0,0],[.62,.42,.43]);
    for(let k=0;k<22;k++){const a=k*2.4,x=-.56+k*.052,r=.33*Math.sqrt(max(.1,1-(x/.72)**2));kit.mesh(g,'bead',k%3?wool:tuft,[x,.08+abs(cos(a))*r*1.02,sin(a)*r*1.12],[.2,.17,.2])}
    kit.mesh(g,'can',ink.coral,[-.06,.05,0],[.5,.36,.52],{rz:PI/2});for(const x of [-.25,.13])kit.mesh(g,'can',0xffd98a,[x,.05,0],[.515,.05,.535],{rz:PI/2});
    kit.mesh(g,'bead',horn,[-.66,.14,0],[.15,.12,.12])
   }),8),head=troop(kit,root,bake(kit,g=>{
    kit.mesh(g,'ball',face,[.24,-.06,0],[.4,.3,.29]);kit.mesh(g,'ball',0xb07f9e,[.56,-.17,0],[.17,.165,.2]);for(const s of [-1,1])kit.mesh(g,'bead',face,[.69,-.13,s*.09],[.045,.05,.04]);
    for(let k=0;k<5;k++)kit.mesh(g,'bead',tuft,[.02+.07*(k%2),.2,(k-2)*.1],[.18,.13,.13]);
    // Horns curl back, down and out to the front, clear of the cheeks.
    for(const s of [-1,1])for(let k=0;k<16;k++){const f=k/15,a=1.35+f*4.5,R=.33-.1*f;kit.mesh(g,'bead',k%4===3?0xc9955f:horn,[.1+cos(a)*R,-.02+sin(a)*R,s*(.3+.3*f)],.15-.085*f)}
   }),8),leg=troop(kit,root,bake(kit,g=>{kit.mesh(g,'can',face,[0,-.13,0],[.085,.3,.085]);kit.mesh(g,'can',0x1a0d26,[.02,-.29,0],[.11,.1,.105])}),32);
   const eyes=troop(kit,root,bake(kit,g=>{for(const s of [-1,1])kit.mesh(g,'bead',0xffffff,[.52,.08,s*.15],[.085,.1,.075])}),8,{cast:false,kind:'glow'});
   const node=(p,x=0,y=0,z=0)=>{const o=new T.Object3D();o.position.set(x,y,z);p?.add(o);return o};
   const base=node(),hull=node(base,0,.6,0),neck=node(hull,.46,.14,0),legs=[[.36,-.2,.2],[.36,-.2,-.2],[-.36,-.2,.2],[-.36,-.2,-.2]].map(v=>node(hull,...v));
   base.rotation.order='YXZ';
   // The prize: brass-bound, heavy and the brightest thing in the scene.
   const prize=kit.group(root),shell=kit.group(prize);
   kit.mesh(shell,kit.slab(.86,.36,.58,.1),ink.gold,[0,0,0],1,{kind:'gloss',rx:PI/2,cast:true});
   for(const x of [-.27,.27])kit.mesh(shell,'box',0x8a3b2c,[x,0,0],[.1,.6,.39],{cast:true});
   for(const x of [-1,1])for(const y of [-1,1])kit.mesh(shell,'bead',0xfff6cf,[x*.39,y*.25,.13],[.075,.075,.08]);
   kit.mesh(shell,'box',0x5a2432,[0,.38,0],[.36,.06,.08]);for(const x of [-.15,.15])kit.mesh(shell,'box',0x5a2432,[x,.33,0],[.07,.12,.08]);
   kit.mesh(shell,'can',0xfff6cf,[0,.02,.2],[.12,.05,.12],{rx:PI/2});kit.mesh(shell,'box',0x5a2432,[0,0,.235],[.04,.1,.02]);
   kit.merge(shell);
   const halo=new T.Sprite(new T.SpriteMaterial({map:kit.soft,color:0xffc43a,transparent:true,depthWrite:false,opacity:.75}));halo.renderOrder=1;prize.add(halo);
   const spot=beam(kit,root,0xffc42e,.66,3.9,.85),pad=new T.Mesh(kit.geo.disc,new T.MeshBasicMaterial({color:ink.night,transparent:true,opacity:.42,depthWrite:false}));pad.renderOrder=1;root.add(pad);
   const chips=kit.batch(root,'box',64,{kind:'glow'}),stars=kit.batch(root,'gem',40,{kind:'glow'}),sweat=kit.batch(root,'plane',24,{kind:'glow'});
   sweat.mesh.material=new T.MeshBasicMaterial({map:kit.soft,transparent:true,opacity:.5,depthWrite:false});sweat.mesh.renderOrder=1;
   // Tumbleweeds and two lamps near the lens give the pan some depth.
   const weeds=kit.batch(root,'ring',12,{cast:true});
   return {boards,tones,train,bars,lamps,lane,marks,body,head,leg,eyes,rig:{base,hull,neck,legs},prize,shell,halo,spot,pad,chips,stars,sweat,weeds,all:[boards,bars,lamps,lane,marks,body,head,leg,eyes,chips,stars,sweat,weeds]}
  },
  // Wide while the gates load, so every lane can be read. Then it drops and
  // leans in for the chase, and closes further for the double-score finish.
  camera(w,ctx){
   const a=w.play,t=ctx.t,go=min(...a.herd.map(h=>h.go)),run=ease.inOut(clamp((t-go)/.5))*(1-ease.inOut(clamp((t-a.start-2.55)/.4)));
   const late=ease.inOut(clamp((t-24)/1.2)),mine=a.owner===ctx.me&&ctx.me>=0,b=w.b[a.owner]||a.prize;
   // A tighter shot may never crop a live lane or the ram in it.
   const danger=a.herd.filter(h=>t<h.go+h.travel).flatMap(h=>{const v=run54(h,t),x=clamp(v.x,-5,5);return [{x,z:h.from},{x,z:h.to}]});
   return {tilt:(ctx.tall?60:47)-(ctx.still?0:5*run),zoom:1+.035*run+.045*late+(mine?.035:0),tight:.08+.2*run,include:[b,...danger],lead:mine?.3:.22,roll:ctx.still?0:.35*run*sin(t*1.7)}
  },
  press(w,ctx,e){
   const p=w.b[ctx.me],q=ctx.memo('press',()=>({at:-9}));
   const m=hypot(...e.axis),bag=w.b[w.play.owner]||w.play.prize;
   q.at=ctx.t;q.x=m>.1?e.axis[0]/m:bag!==p?bag.x-p.x:p.dx;q.z=m>.1?e.axis[1]/m:bag!==p?bag.z-p.z:p.dz;
   ctx.sound('54dive',{i:ctx.me});ctx.buzz('tap',ctx.me);ctx.cam.punch(.02);ctx.cam.kick(q.x,q.z,.05);
   ctx.fx.dust(p.x,p.z,6,0xffe3bd,q.x,q.z);ctx.fx.ring({x:p.x,z:p.z,r:.9,color:ink.cream,life:.22,width:.4});
   return false
  },
  scored(w,p,i,gain,ctx){
   // Above the case, so the pay-out never hides what is being carried.
   const o=ctx.cast.seats[i],mine=i===ctx.me,q=ctx.memo('streak',()=>({i:-1,n:0}));
   if(q.i!==i){q.i=i;q.n=0}
   ctx.fx.pop({x:(o?.x??p.x)+.62,y:(o?.y??0)+2.05,z:o?.z??p.z,text:'+'+gain,color:gain>1?ink.gold:mine?ink.mint:ink.white,size:mine?.6:.46,life:.7});
   ctx.cast.hop(i,.14);ctx.sound(gain>1?'gem':'coin',{x:p.x,i,vol:mine?1:.7,pitch:1+.07*min(7,q.n++)});if(mine)ctx.buzz('soft',i);
   return false
  },
  watch(w,ctx){
   const a=w.play,t=ctx.t,{fx,cam,cast}=ctx,me=w.b[ctx.me],loud=ctx.me<0;
   const keep=ctx.memo('herd',()=>({now:a.herd,old:[]}));
   if(ctx.edge('wave',a.round)){
    keep.old=keep.now.map(h=>({...h}));ctx.sound('54bell',{vol:.7})
   }
   keep.now=a.herd;
   const near=h=>{const v=run54(h,t);if(v.u<0||v.u>1.05)return 0;return me?clamp(1-(hypot(v.x-me.x,(v.z-me.z)*1.25)-.4)/3.2):.5};
   let rumble=0,close=null;
   for(const [k,h] of a.herd.entries()){
    const key=k+'r'+(a.round%2),v=run54(h,t),left=h.go-t,from=-5.5*h.dir;
    // Two snorts and a stamp before the gate bangs open.
    if(left>0){
     const beat=floor(left/.24);
     if(ctx.edge('paw'+key,beat)&&beat<3){
      fx.burst({x:from-.35*h.dir,z:h.from+.2,y:.05,n:4,color:0xf0c08a,speed:2.4,up:1.1,gravity:2,size:.15,life:.4,shape:'puff',dir:[-h.dir,0],spread:.5});
      if(k<2)ctx.sound(beat===1?'54snort':'54paw',{x:from,vol:loud?.6:.5,pitch:1+.1*k});
      if(beat===1)for(const s of [-1,1])fx.burst({x:from+.95*h.dir,z:h.from+s*.09,y:.42,n:3,color:0xffffff,speed:2.6,up:.3,gravity:-.5,drag:4,size:.13,life:.42,shape:'puff',dir:[h.dir,s*.5],spread:.25})
     }
    }
    if(ctx.edge('go'+key,t>=h.go)&&t>=h.go&&t-h.go<.3){
     ctx.sound('54gate',{x:from,vol:.7,gap:.03});cam.kick(h.dir,0,loud?.05:.025);
     fx.burst({x:from-.3*h.dir,z:h.from,y:.1,n:12,color:[0xffe3bd,0xd99a68],speed:3.4,up:1.8,gravity:2.4,size:.22,life:.55,shape:'puff',dir:[-h.dir,0],spread:1})
    }
    if(v.u<0||v.u>1.02)continue;
    const c=near(h);if(c>rumble)rumble=c;if(!close||c>close.c)close={c,x:v.x};
    if(ctx.edge('hoof'+key,floor((t-h.go)*7.5)))fx.burst({x:v.x-.55*h.dir,z:v.z+.24*sin(t*47),y:.06,n:3,color:[0xffe7c6,0xe6ad78],speed:1.9,up:1.5,gravity:1.6,drag:3,size:.21,life:.55,shape:'puff',dir:[-h.dir,0],spread:.8})
   }
   if(close){
    // One gallop for the herd. It swells and rattles the lens as they pass.
    if(ctx.edge('gallop',floor(t*7.5)))ctx.sound('54hoof',{x:close.x,vol:.16+.8*rumble*rumble,pitch:.94+.12*rumble});
    const goal=(loud?.27:.46)*rumble;if(!ctx.still&&cam.state.trauma<goal)cam.shake(goal-cam.state.trauma);
    if(me&&ctx.edge('buzz',floor(t*5))&&rumble>.72)ctx.buzz('soft',ctx.me)
   }
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    // Every player meets a wave at most once: thrown, or clean past it.
    if(ctx.edge('meet'+i,p.safeWave)&&p.safeWave){
     const h=a.herd.reduce((b,h)=>{const v=run54(h,t),d=hypot(v.x-p.x,v.z-p.z);return !b||d<b.d?{h,d,k:a.herd.indexOf(h)}:b},null);
     if(p.dizzy>0||!(p.diveUntil>t-.8)){
      const dir=h?h.h.dir:1;
      ctx.memo('fly',()=>({}))[i]={at:t,dir,spin:hash(i+a.round)<.5?1:-1};
      ctx.memo('toss',()=>({}))[h?.k+'r'+(a.round%2)]=t;
      ctx.hit(p.x,p.z,dir,-.18,{seats:[i],power:1.35,color:0xffe0a0,sound:'54slam',stop:.09,y:.6});
      if(i===ctx.me||loud)cam.tip(-dir*(loud?.5:1.1));
      fx.burst({x:p.x,z:p.z,y:.7,n:7,color:[ink.gold,0xffffff],speed:5,up:5,size:.13,life:.7,dir:[dir,0],spread:1});
      cast.squash(i,.3)
     }else{
      const pop=i===ctx.me||loud;
      if(i===ctx.me||loud&&w.b.length<7)fx.pop({x:p.x,y:1.5,z:p.z,text:'DODGED!',color:0x9dfff0,size:.4,life:.6});
      if(pop)ctx.sound('whoosh',{x:p.x,i,pitch:.7,vol:.8});
      fx.ring({x:p.x,z:p.z,r:1.1,color:0x9dfff0,life:.3,width:.25})
     }
    }
    const f=ctx.memo('fly',()=>({}))[i];
    if(f&&ctx.edge('land'+i,t-f.at>.5)&&t-f.at>.5&&t-f.at<.8){cast.squash(i,.45);fx.dust(p.x,p.z,8,0xffe3bd);ctx.sound('thump',{x:p.x,i,vol:.55,pitch:1.2})}
    if(ctx.edge('dive'+i,p.diveUntil)&&p.diveUntil>t-.2&&i!==ctx.me){ctx.sound('54dive',{x:p.x,i,vol:.7});fx.dust(p.x,p.z,5,0xffe3bd,p.dx,p.dz)}
    const age=p.diveUntil!=null?t-p.diveUntil:9,down=age>=-.03&&age<.3;
    if(ctx.edge('skid'+i,down)&&down){
     ctx.sound('54skid',{x:p.x,i,vol:.7});cast.squash(i,.36);
     const d=hypot(p.vx,p.vz)||1,ux=(p.vx||p.dx)/d,uz=(p.vz||p.dz)/d;
     fx.dust(p.x,p.z,7,0xffe3bd,-ux,-uz);fx.mark({x:p.x-ux*.3,z:p.z-uz*.3,r:.62,rz:.2,yaw:atan2(-uz,ux),color:0x6b3130,life:1.6,alpha:.5})
    }
   }
   // The case changes hands. Its flight is drawn from the old hands.
   const c=case54(ctx),b=w.b[a.owner];
   if(ctx.edge('owner',a.owner)){
    const old=ctx.before,taker=a.owner;
    c.at=t;c.fx=c.px;c.fy=c.py;c.fz=c.pz;c.arc=taker>=0;
    if(b&&old>=0){
     const v=w.b[old],dx=v.x-b.x,dz=v.z-b.z,d=hypot(dx,dz)||1,mine=ctx.mine(taker,old);
     ctx.hit((v.x+b.x)/2,(v.z+b.z)/2,dx,dz,{seats:[taker,old],power:mine||loud?1.15:.6,color:ink.gold,sound:'54steal',stop:.085});
     fx.burst({x:v.x,z:v.z,y:1.2,n:14,color:[ink.gold,0xfff3b0],speed:3.6,up:5,size:.12,life:.75});
     cast.lean(old,dx/d,dz/d,.5);cast.squash(old,.3);cast.hop(taker,.3);
     if(taker===ctx.me)cam.punch(.06);
     if(old===ctx.me){ctx.sound('54lost',{i:old});cam.punch(-.05)}
     if(loud||mine)fx.pop({x:b.x,y:3,z:b.z,text:'STOLEN!',color:ink.gold,size:.5,life:.75})
    }else if(b){
     ctx.sound('54case',{x:b.x,i:taker});cast.hop(taker,.32);cast.squash(taker,.25);
     fx.ring({x:b.x,z:b.z,r:1.6,color:ink.gold,life:.4});fx.burst({x:b.x,z:b.z,y:.6,n:12,color:[ink.gold,0xffffff],speed:3,up:4.4,size:.11,life:.6});
     ctx.buzz('hit',taker);if(taker===ctx.me)cam.punch(.045)
    }else if(old>=0){
     fx.burst({x:c.px,z:c.pz,y:1.3,n:16,color:[ink.gold,0xfff3b0],speed:4,up:5,size:.12,life:.8});
     if(old===ctx.me)ctx.sound('54lost',{i:old})
    }
   }
   const down=a.owner<0&&t>=a.available;
   if(ctx.edge('thud'+a.sequence,down)&&down&&t-a.available<.4){
    ctx.sound('54case',{x:a.prize.x,vol:.8,pitch:.8});fx.ring({x:a.prize.x,z:a.prize.z,r:1.5,color:ink.gold,life:.4});fx.dust(a.prize.x,a.prize.z,7,0xffe3bd);c.big.kick(-7);cam.kick(0,1,loud?.05:.03)
   }
   // The express pulls out. From here every second counts double.
   if(ctx.edge('double',t>=24)&&t>=24&&t<25){
    ctx.sound('54whistle',{vol:.9});fx.flash(0xffc36b,.2,.3);cam.punch(.05);cam.shake(.3);
    const v=b||a.prize;fx.pop({x:v.x,y:2.3,z:v.z,text:'DOUBLE!',color:ink.gold,size:.72,life:1.2});fx.confetti(v.x,v.z,22,1.6)
   }
   if(t>=24&&ctx.edge('chuff',floor((t-24)*(2.4+(t-24)*.5))))ctx.sound('54chuff',{vol:.55});
   if(t<24&&ctx.edge('last',floor(t))&&t>=21&&ctx.t<24)ctx.sound('tick',{vol:.8,pitch:1+.12*(floor(t)-21)})
  },
  pose(w,p,i,a,ctx){
   const t=ctx.t,m=a.model,own=w.play.owner===i,age=dive54(w,p,i,ctx),L=a.lean;
   if(own)m.arms.forEach((v,k)=>{v.rotation.z=(k?1:-1)*(1.18+(ctx.still?0:.06*sin(t*13)));v.rotation.y=(k?-1:1)*.3});
   if(ctx.still){if(age<.48)tip(a,p.dx,p.dz,.7);return}
   const fly=ctx.memo('fly',()=>({}))[i],u=fly?(t-fly.at-.07)/.45:9;
   if(u>0&&u<1){
    // Thrown by a ram: up and over, twice, arms out.
    L.position.y+=1.75*4*u*(1-u);L.rotation.z=0;tip(a,fly.dir,-.12,TAU*1.5*ease.out(u)*1+PI*u);
    if(u>.0)a.body.rotation.y=a.yaw;m.arms.forEach((v,k)=>v.rotation.z=(k?1:-1)*1.3);return
   }
   if(age<.72){
    // Launch flat, hang, then a belly skid and a push back to the feet.
    const q=ctx.memo('press',()=>({at:-9})),local=!(p.diveUntil>t-.4),dx=local?q.x:p.dx,dz=local?q.z:p.dz;
    const flat=age<.1?ease.back(age/.1):age<.47?1:1-ease.back(clamp((age-.47)/.25)),out=ease.arch(clamp(age/.36));
    L.rotation.set(0,0,0);tip(a,dx,dz,1.36*flat);
    L.scale.set(1-.17*out,1+.42*out,1-.17*out);
    if(age>.44&&age<.62)L.position.y-=a.size*.42*sin(PI*(age-.44)/.18);
    m.arms.forEach((v,k)=>{v.rotation.z=(k?1:-1)*lerp(-.9,1.5,flat);v.rotation.y=0});m.feet.forEach((f,k)=>f.rotation.x=.9*flat+.3*sin(t*30+k*PI)*out);
    if(age<.44)ctx.fx.trail(i,a.x,a.y+L.position.y+a.size*.7,a.z,i===ctx.me?ink.mint:ink.cream,a.size*.75,.28)
   }
  },
  draw(w,ctx,set){
   const a=w.play,t=ctx.t,T=ctx.time,still=ctx.still,keep=ctx.memo('herd',()=>({now:a.herd,old:[]})),{kit,fx}=ctx;
   for(const b of set.all)b.begin();
   // Evening falls through the round, and drops to embers for the finish.
   const dusk=clamp(t/26),late=ease.inOut(clamp((t-23.6)/1.4));
   kit.key.color.setRGB(1,lerp(.79,.58,dusk),lerp(.56,.36,dusk));kit.key.intensity=2.4+.45*dusk;
   // --- Rams ---
   const herd=[];
   for(const [k,h] of keep.old.entries())if(t>=h.go+h.travel*.9&&!a.herd.some(q=>q.go===h.go&&q.from===h.from))herd.push([h,k+'r'+((a.round+1)%2),true]);
   for(const [k,h] of a.herd.entries())herd.push([h,k+'r'+(a.round%2),false]);
   const {base,hull,neck,legs}=set.rig,toss=ctx.memo('toss',()=>({})),live=[],hot={};
   for(const [h,key] of herd){
    const v=run54(h,t),twin=a.herd.some(q=>q.from===h.from&&q.go<h.go),left=h.go-t,lead=h.go-(twin?.32:0)-a.start;
    let x=v.x,y=0,pitch=0,nod=0,sx=1,sy=1,gait=0,charge=0,paw=0;
    if(left>0){
     // Trot up to the gate, dig in, draw back, coil.
     const s=clamp((t-a.start)/.3),wind=clamp((t-a.start-.28)/max(.1,lead-.28)),coil=ease.in(clamp(1-left/.16));
     x=h.dir*(-5.55-1.9*(1-ease.out(s))-(twin?1.45*(1-ease.inOut(clamp(1-left/.32))):0)-.34*ease.inOut(wind)+.1*coil);
     if(!still){x+=.022*wind*sin(t*70);paw=s>=1?max(0,sin((t-a.start)*21))*(1-coil):0;gait=s<1?1:0}
     nod=-.5*ease.inOut(wind)-.25*coil+(still?0:.12*sin(t*19)*(1-coil)*wind);pitch=-.1*wind-.12*coil;sx=1-.1*coil;sy=1+.06*wind-.16*coil;charge=wind
    }else{
     gait=1;charge=1;const age=-left,kick=still?0:Math.exp(-age*7);sx=1+.3*kick;sy=1-.16*kick;nod=-.72;
     // Past the far gate they leap off the boards and are gone.
     const out=abs(v.x)-4.75;if(v.u>.5&&out>0){if(out>5.4)continue;y=out<2.6?.95*sin(PI*out/2.6):0;pitch=out<2.6?.42*cos(PI*out/2.6):0}
    }
    const beat=still?0:(t-h.go)*7.5*PI,hit=t-(toss[key]??-9);
    if(hit<.3){nod=-.72+1.65*ease.arch(hit/.3);pitch+=.18*ease.arch(hit/.3)}
    base.position.set(x,y+(gait?.12*abs(sin(beat)):0),v.u>1?h.to:left>0?h.from:v.z);
    base.rotation.set(0,atan2(-(h.to-h.from),h.dir*11.1)*(1),0);base.scale.set(1.12*sx,1.12*sy,1.12);
    hull.rotation.set(0,0,pitch+(gait&&left<=0?.13*cos(beat):0));neck.rotation.set(still?0:.1*sin(t*9)*(left>0?1:0),0,nod);
    legs.forEach((o,k)=>o.rotation.z=gait?1.05*sin(beat+(k<2?0:2.3)+(k%2)*.5):k===0?1.15*paw:0);
    base.updateMatrixWorld(true);
    set.body.put(hull);set.head.put(neck);for(const o of legs)set.leg.put(o);
    set.eyes.put(neck,left>0&&charge<.55?0xffd98a:!still&&t*8%2<1&&left>0?0xffffff:0xff5a3c);
    set.sweat.put(0x2b1030,x,.024,base.position.z,2.5,1,1.7);
    if(v.u>-.3&&v.u<1.05)live.push({x,z:base.position.z,on:v.u>=0});
    if(left>-.35)hot[(h.dir>0?'L':'R')+Math.round(h.from/1.48+2)]=left>0?charge:2
   }
   // --- Lanes: the warning sweeps out from the gate, then empties behind ---
   for(const h of a.herd){
    const v=run54(h,t),wait=h.go-t,first=a.herd.find(q=>q.from===h.from&&q.go<h.go);if(v.u>1||first&&t<first.go)continue;
    const born=clamp((t-a.start-.05)/.4),from=wait>0?-4.98*h.dir:clamp(v.x,-4.98,4.98),ahead=first?clamp(run54(first,t).x-.9*h.dir,-4.98,4.98):4.98*h.dir,to=wait>0&&!first?lerp(-4.98,4.98,ease.out(born))*h.dir:ahead,l=(to-from)*h.dir;
    // Two rams in one lane share a stripe: the second owns what is behind the first.
    if(l<.08)continue;
    const z=x=>h.from+(h.to-h.from)*(x*h.dir+5.55)/11.1,mx=(from+to)/2,slope=(h.to-h.from)/(11.1*h.dir),yaw=-Math.atan(slope),L=l*hypot(1,slope);
    const urgent=wait>0&&wait<.22,blink=urgent&&!still&&floor(t*16)%2;
    set.lane.put(wait>0?blink?0xffa050:0xe0183f:0xff4b3a,mx,.018,z(mx),L,1,1.2,yaw);
    for(const s of [-1,1])set.marks.put(urgent?0xffe35c:ink.coral,mx,.03,z(mx)+s*.61,L,.03,.055,yaw);
    const step=1.25,drift=still?.4:(t*(wait>0?2.2:5))%step;
    for(let q=0;q<9;q++){
     const x=h.dir*(-4.9+q*step+drift);if((x-from)*h.dir<.25||(to-x)*h.dir<.2)continue;
     for(const s of [-1,1])set.marks.put(urgent?0xffffff:0xffd2a0,x-.1*h.dir,.034,z(x)+s*.155,.44,.03,.105,yaw+s*h.dir*.78)
    }
   }
   // --- Boards jump as the herd goes over ---
   for(let j=0;j<5;j++)for(let k=0;k<22;k++){
    const x=(k-10.5)*.472;let y=0;
    if(!still)for(const r of live)if(r.on&&abs(r.z-row(j))<1){const d=x-r.x;if(abs(d)<1.5)y=max(y,.085*(1+cos(d*2.1))*(.5+.5*sin(t*50+k*1.7)))}
    set.boards.put(set.tones[(k*7+j*3)%4],x,-.05+y,row(j),.452,.1,1.452,0,y*(k%2?1:-1)*.8)
   }
   // --- Gates ---
   for(const s of [-1,1])for(let j=0;j<5;j++){
    const state=hot[(s<0?'L':'R')+j]||0,open=state===2,key='g'+s+j,g=ctx.memo(key,()=>({v:0}));
    g.v=still?+open:damp(g.v,open?1:0,open?30:7,ctx.dt);
    for(const q of [-1,1])for(const y of [.17,.37]){
     // Two leaves swing outwards over the pen's posts.
     const an=q*g.v*1.75*s,l=.31;set.bars.put(state?ink.coral:0xa35a45,s*GATE+sin(abs(an))*l*-s*-1,y,row(j)+q*(.64-l*cos(an)),.07,.09,l*2,-an*1)
    }
    for(const q of [-1,1])set.lamps.put(state?(floor(t*7+(q>0))%2||still?0xff3b4f:0xffd0a0):late>0?ink.gold:0xffb85c,s*GATE,.63,row(j)+q*.74,state?.12:.07)
   }
   // --- The case ---
   const c=case54(ctx),b=w.b[a.owner],seat=b&&ctx.cast.seats[a.owner],p=a.prize;
   let gx,gy,gz;
   if(seat){gx=seat.x+seat.lean.position.x*.6;gz=seat.z+seat.lean.position.z*.6;gy=seat.y+seat.lean.position.y+seat.size*2.35+.22}
   else{
    const f=clamp(1-(a.available-t)/.29);
    if(p.fromX!=null&&f<1){gx=lerp(p.fromX,p.x,f);gz=lerp(p.fromZ,p.z,f);gy=.42+1.1*(1-f)+sin(PI*f)*.9}
    else{gx=p.x;gz=p.z;gy=.46+(still?0:.06*sin(T*3.2))}
   }
   if(c.fresh||still||hypot(c.x.x-gx,c.z.x-gz)>4){c.fresh=false;c.x.set(gx);c.y.set(gy);c.z.set(gz)}
   else if(!seat){c.x.set(gx);c.z.set(gz);c.y.step(ctx.dt,gy)}
   else{c.x.step(ctx.dt,gx);c.y.step(ctx.dt,gy);c.z.step(ctx.dt,gz);
    // Heavy, but it never swings off the head of its owner.
    c.x.x=clamp(c.x.x,gx-.3,gx+.3);c.z.x=clamp(c.z.x,gz-.3,gz+.3);c.y.x=clamp(c.y.x,gy-.16,gy+.6)}
   let X=c.x.x,Y=c.y.x,Z=c.z.x;const hand=c.arc?clamp((t-c.at)/.24):1;
   if(hand<1&&!still){const e=ease.inOut(hand);X=lerp(c.fx,X,e);Y=lerp(c.fy,Y,e)+1.15*sin(PI*hand);Z=lerp(c.fz,Z,e);fx.trail(15,X,Y,Z,ink.gold,.42,.3)}
   else if(seat&&!still&&hypot(b.vx,b.vz)>2)fx.trail(15,X,Y-.1,Z,ink.gold,.3,.34);
   c.px=X;c.py=Y;c.pz=Z;c.big.step(ctx.dt,seat?.98:1.3);
   const loose=!seat,flick=loose&&t<a.available?clamp(1-(a.available-t)/.29):1;
   set.prize.position.set(X,Y,Z);const q=c.big.x*(late?1.08:1);
   set.shell.scale.set(q*(1+(1-min(1,q))*.3),q,q);
   set.shell.rotation.set(-.42+(still?0:clamp((c.z.x-gz)*1.4,-.5,.5)),still?0:(1-hand)*TAU*1.5+(loose?.35*sin(T*1.6):0),still?0:clamp((gx-c.x.x)*1.7,-.6,.6)+(1-flick)*TAU);
   set.halo.scale.setScalar(2.5+(still?0:.22*sin(T*5))+late*.5);
   const fxz=seat?[seat.x,seat.z]:[X,Z],lock=clamp((a.available-t)/1);
   set.spot.position.set(fxz[0],.02,fxz[1]);set.spot.scale.set(1+.1*late,1,1+.1*late);set.spot.material.uniforms.t.value=still?0:T;set.spot.material.uniforms.a.value=seat?.9:.7;
   set.pad.position.set(fxz[0],.02,fxz[1]);set.pad.scale.set(1.12,1,1.12);
   // Twenty chips fill once a second. A full ring pays out.
   const r=.93,done=seat?b.carried||0:0,pay=b?.bankAt!=null?t-b.bankAt:9;
   for(let k=0;k<20;k++){
    const g=k/20*TAU-PI/2+(loose&&!still?T*.9:0),on=seat?k<done||pay<.12:k%2===0,lift=pay<.3&&!still?.14*sin(PI*pay/.3):0;
    set.chips.put(on?seat&&lock>0?0xffffff:ink.gold:0x8a5a3c,fxz[0]+cos(g)*r,.05+lift,fxz[1]+sin(g)*r,on?.13:.08,.05,on?.22:.13,-g)
   }
   // Fresh owner: a tightening white ring shows when a steal can land.
   if(seat&&lock>0)for(let k=0;k<4;k++){const g=k*PI/2+(still?0:T*3);set.chips.put(0xc9fbff,fxz[0]+cos(g)*(r+.22+.3*lock),.07,fxz[1]+sin(g)*(r+.22+.3*lock),.09,.05,.42,-g)}
   // My dive would connect: brackets close on the carrier.
   const me=w.b[ctx.me];
   if(me&&seat&&b!==me&&len(me,b)<2.28&&me.wait<=.1&&!me.dizzy&&t>=a.available-.1)for(let k=0;k<4;k++){const g=k*PI/2+PI/4+(still?0:T*2),R=1.28+(still?0:.07*sin(T*14));for(const s of [-1,1])set.chips.put(ink.mint,fxz[0]+cos(g+s*.16)*R,.08,fxz[1]+sin(g+s*.16)*R,.1,.06,.36,-g-s*.5)}
   // Dizzy stars.
   for(const [i,p] of w.b.entries())if(p.dizzy>0&&ctx.cast.seats[i]?.base.visible){const o=ctx.cast.seats[i];for(let k=0;k<4;k++){const g=k*PI/2+(still?0:T*7);set.stars.put(k%2?ink.gold:0xffffff,o.x+cos(g)*o.size*1.1,o.y+o.lean.position.y+o.size*2.2,o.z+sin(g)*o.size*.8,.09,.13,.09,g)}}
   // --- Backdrop life ---
   const off=max(0,t-24),go=still?0:.55*off*off;
   set.train.position.x=go+(still||off?0:.012*sin(T*31));
   if(!still&&!ctx.preview&&ctx.edge('steam',floor(T*(off?5:1.6))))fx.burst({x:set.train.position.x+7.3,y:2.1,z:-5.55,n:off?4:2,color:0xfff1e4,speed:.5,up:2.2,gravity:-.6,drag:1.4,size:.42,life:1.3,shape:'puff'});
   for(let k=0;k<3;k++){const x=((T*(1.1+.3*k)+k*9)%30)-15,z=[7.1,-7.2,8.8][k],s=.32+.08*k,y=-.72+s+(still?0:abs(sin(T*2.4+k))*.35);for(let j=0;j<3;j++)set.weeds.put(0xb9824e,still?[6.4,-9,-6][k]:x,y,z,s,s,s,j*1.1,still?j:-T*3+j*1.05,j)}
   for(const b of set.all)b.end()
  }
 });

 // ---- 55 Magnet Mayhem ----------------------------------------------
 // A neon arcade reactor, hung over its own core. The floor is strewn with
 // iron filings: they always point at the gold wall, lean towards players
 // and are combed outwards by every pulse, so the field can be seen. The
 // walls are sprung panels. A rival sticks flat, the panel caves in, and
 // the camera takes the blow in the same direction.
 const sides=[{x:1,z:0},{x:0,z:1},{x:-1,z:0},{x:0,z:-1}],neon={cyan:0x3de8ff,pink:0xff4fc3,violet:0x8d6bff,deep:0x1b1450};
 const reach55=a=>2.18+.16*(a.round-1),WX=5.06,WZ=3.82;
 // Which wall is this knock-out on?
 const wall55=q=>sides.reduce((b,r,j)=>{const d=j%2?3.4-q.z*r.z:4.65-q.x*r.x;return d<b.d?{d,j}:b},{d:9,j:0}).j;
 define('55charge',(t,p,v,n)=>{tone(t,{f:130*p,to:760*p,len:.13,vol:.13*v,type:'sawtooth',pan:n});for(let i=0;i<4;i++)hiss(t,{f:rnd(2600,6000),to:rnd(1200,2400),q:4,len:.03,vol:.13*v,at:i*.027,pan:n})});
 define('55pulse',(t,p,v,n)=>{tone(t,{f:150*p,to:34,len:.34,vol:.42*v,pan:n});tone(t,{f:520*p,to:90,len:.2,vol:.1*v,type:'sawtooth',pan:n});hiss(t,{f:4600,to:300,q:.9,len:.26,vol:.2*v,pan:n});tone(t,{f:980*p,to:240,len:.16,vol:.07*v,type:'triangle',at:.02,pan:n})});
 define('55fling',(t,p,v,n)=>{hiss(t,{f:900*p,to:4400*p,q:2,len:.17,vol:.2*v,pan:n});tone(t,{f:420*p,to:1250*p,len:.15,vol:.08*v,type:'square',pan:n})});
 define('55slam',(t,p,v,n)=>{hiss(t,{f:5200,to:600,q:.5,len:.07,vol:.34*v,pan:n});tone(t,{f:165*p,to:36,len:.32,vol:.44*v,pan:n});[331,523,871,1240].forEach((f,i)=>tone(t,{f:f*p,to:f*p*.985,len:.42-.07*i,vol:(.085-.015*i)*v,type:'triangle',pan:n}));for(let i=0;i<3;i++)hiss(t,{f:rnd(2400,5200),to:1200,q:4,len:.04,vol:.1*v,at:.06+i*.045,pan:n})});
 define('55gold',(t,p,v,n)=>{hiss(t,{f:5600,to:500,q:.5,len:.08,vol:.36*v,pan:n});tone(t,{f:150*p,to:30,len:.46,vol:.48*v,pan:n});tone(t,{f:262*p,to:255*p,len:.5,vol:.1*v,type:'triangle',pan:n});[0,4,7,12,16,19,24].forEach((k,i)=>tone(t,{f:784*p*2**(k/12),len:.22,vol:.075*v,type:i%2?'square':'triangle',at:.09+i*.05,pan:n}));hiss(t,{f:7000,to:5000,q:3,len:.4,vol:.05*v,at:.1,pan:n})});
 define('55shift',(t,p,v)=>{tone(t,{f:98*p,to:392*p,len:.5,vol:.12*v,type:'sawtooth'});[0,7,12].forEach((k,i)=>tone(t,{f:440*p*2**(k/12),len:.3,vol:.08*v,type:'square',at:.2+i*.08}));hiss(t,{f:400,to:5200,q:1.2,len:.45,vol:.12*v})});
 define('55back',(t,p,v,n)=>{tone(t,{f:340*p,to:120,len:.12,vol:.16*v,type:'triangle',pan:n});tone(t,{f:660*p,to:990*p,len:.16,vol:.06*v,at:.04,pan:n})});
 define('55relay',(t,p,v)=>{tone(t,{f:1240*p,to:1180*p,len:.045,vol:.06*v,type:'square'});hiss(t,{f:3600,to:2000,q:3,len:.03,vol:.09*v})});
 S.add(55,{
  look:{sky:[0x0d0730,0x110a38,0x110a38],horizon:.5,sun:[.5,.5,0],light:0xeaf0ff,fill:0xb7a8ff,ground:0x6a2fa8,ambient:1.5,power:2,key:[-4,10,5],rim:neon.pink,rimPower:2.4,bounds:[7,6]},
  bounds:{x:5.35,z:4.1,top:1.4},span:7.1,tight:.22,dust:0x9fe8ff,hitColor:0xaef7ff,vignette:.32,
  build(root,kit){
   const {T}=kit,far=kit.group(root),deck=kit.group(root);
   // The core, far below: rings of light that climb towards the arena.
   const pit=kit.painted(far,46,46,c=>{
    const g=c.createRadialGradient(0,0,1,0,0,17);g.addColorStop(0,'#9440b4');g.addColorStop(.16,'#5e2898');g.addColorStop(.42,'#351a7d');g.addColorStop(1,'#110a38');c.fillStyle=g;c.fillRect(-23,-23,46,46);
    for(let k=1;k<9;k++){c.strokeStyle=k%2?'rgba(76,232,255,.36)':'rgba(255,110,214,.34)';c.lineWidth=k%3?.07:.18;c.beginPath();c.arc(0,0,1.9*k,0,TAU);c.stroke()}
    c.lineCap='round';for(let k=0;k<40;k++){const a=k/40*TAU,r=3+hash(k)*4,e=r+3+hash(k*3)*6;c.strokeStyle=k%3?'rgba(96,120,255,.3)':'rgba(90,240,255,.45)';c.lineWidth=.1;c.beginPath();c.moveTo(cos(a)*r,sin(a)*r);c.lineTo(cos(a)*e,sin(a)*e);c.lineTo(cos(a+.12)*(e+1.2),sin(a+.12)*(e+1.2));c.stroke()}
   },{y:-9,glow:true,px:1280});
   const rings=[0,1,2].map(k=>{
    const o=kit.group(far,0,-2.6-k*2.1,.6),R=9.6-k*1.1,seg=kit.group(o);
    kit.mesh(seg,new T.TorusGeometry(R,.34,8,56).rotateX(PI/2),[0x3a2c92,0x4a2a86,0x5a267c][k]);
    for(let j=0;j<12;j++){const a=j/12*TAU;kit.mesh(seg,'box',j%3?0x2a2070:0x6a55d8,[cos(a)*R,.1,sin(a)*R],[1.1,.7,.9],{ry:-a});kit.mesh(seg,'box',k%2?neon.pink:neon.cyan,[cos(a)*R,.48,sin(a)*R],[.7,.06,.14],{ry:-a,kind:'glow'})}
    kit.merge(seg);return o
   });
   const g=kit.group(far);
   // Two horseshoe magnets lean over the back wall, two more at the sides.
   const magnets=[[-2.9,-5.9,1.05,0],[2.9,-5.9,1.05,1],[-8.2,-3.2,1.1,1],[8.2,-3.2,1.1,0]].map(([x,z,s,k])=>{
    const o=kit.group(far,x,-1.55,z),m=kit.group(o),c=k?0x2fb8ff:0xff3f73;m.scale.setScalar(s);
    kit.mesh(m,new T.TorusGeometry(.95,.36,12,26,PI),c,[0,1.7,0]);
    for(const q of [-1,1]){kit.mesh(m,'can',c,[q*.95,1.35,0],[.36,.72,.36]);kit.mesh(m,'can',0xeef3ff,[q*.95,.8,0],[.38,.44,.38]);kit.mesh(m,'can',0xffffff,[q*.95,2.0,0],[.375,.07,.375],{kind:'glow'})}
    kit.mesh(m,'box',0x2a2070,[0,.42,0],[3,.4,1.3]);kit.merge(m);m.rotation.x=.12;return m
   });
   // Side decks carry a row of arcade cabinets.
   for(const s of [-1,1]){
    kit.mesh(g,kit.slab(2.6,.4,6.2,.4),0x2c2275,[s*7.5,-1,1.2]);kit.mesh(g,'box',neon.pink,[s*6.18,-.95,1.2],[.05,.08,5.8],{kind:'glow'});
    for(let k=0;k<4;k++){
     const z=-1.1+k*1.5,c=[0xff4f8b,0x36c9ff,0xffb52e,0x8d6bff][(k+(s>0?2:0))%4],o=kit.group(g,s*7.55,-.8,z);o.rotation.y=-s*.75;
     kit.mesh(o,kit.slab(.95,1.5,.85,.12),c,[0,.75,0]);kit.mesh(o,'box',0x140e38,[0,1.02,.38],[.78,.62,.12],{rx:-.25});kit.mesh(o,'box',k%2?0x7dffea:0xfff07a,[0,1.03,.45],[.62,.46,.05],{rx:-.25,kind:'glow'});
     kit.mesh(o,'box',0x140e38,[0,.6,.56],[.86,.1,.36]);kit.mesh(o,'bead',0xff4467,[-.2,.72,.58],.09,{kind:'glow'});kit.mesh(o,'box',0xffffff,[0,1.52,.2],[.8,.16,.4],{kind:'glow'})
    }
   }
   kit.merge(g);
   // Arena: a dark plate with an insulated rim and lit skirt.
   kit.mesh(deck,kit.slab(11.4,.7,8.9,.5),0x2e2478,[0,-.4,0]);kit.mesh(deck,kit.slab(11.5,.08,9,.5),neon.cyan,[0,-.55,0],1,{kind:'glow'});kit.mesh(deck,kit.slab(10.9,.5,8.4,.5),0x1b1450,[0,-.95,0]);
   for(const x of [-1,1])for(const z of [-1,1]){
    const h=z<0?1.5:.62,o=kit.group(deck,x*5.42,0,z*4.16);
    kit.mesh(o,'can',0x3a2c92,[0,.08,0],[.42,.3,.42],{cast:true});kit.mesh(o,'can',0x7461d9,[0,h/2,0],[.2,h,.2],{cast:true});
    for(let k=1;k<=(z<0?5:2);k++)kit.mesh(o,'ring',k%2?0xff8a3c:0xffc45c,[0,h*k/(z<0?6:3),0],[.3,.9,.3])
   }
   kit.merge(deck);
   kit.painted(root,10.12,7.66,c=>{
    const g=c.createRadialGradient(0,0,.4,0,0,6);g.addColorStop(0,'#4b3fae');g.addColorStop(.6,'#372d8e');g.addColorStop(1,'#2a2276');c.fillStyle=g;c.fillRect(-5.06,-3.83,10.12,7.66);
    // Hexagon plates, a faint second read below the filings.
    const s=.62;c.lineWidth=.035;
    for(let j=-5;j<=5;j++)for(let i=-7;i<=7;i++){const x=(i+(j&1?.5:0))*s*1.732,z=j*s*1.5;c.beginPath();for(let k=0;k<6;k++){const a=k*PI/3+PI/6;c[k?'lineTo':'moveTo'](x+cos(a)*s*.95,z+sin(a)*s*.95)}c.closePath();c.fillStyle=hash(i*7+j*13)>.72?'rgba(130,112,255,.2)':'rgba(20,12,70,.13)';c.fill();c.strokeStyle='rgba(150,136,255,.28)';c.stroke()}
    c.strokeStyle='rgba(255,110,214,.6)';c.lineWidth=.09;c.beginPath();c.arc(0,0,1.36,0,TAU);c.stroke();c.strokeStyle='rgba(90,240,255,.6)';c.lineWidth=.05;c.beginPath();c.arc(0,0,1.2,0,TAU);c.stroke()
   },{y:.004});
   // Sprung wall panels, each with its own dent.
   const panels=[];
   for(const [j,r] of sides.entries()){
    const n=r.x?7:10,step=(r.x?7.66:10.12)/n,h=r.x?.82:r.z<0?1.06:.44;
    for(let k=0;k<n;k++){const u=(k-(n-1)/2)*step;panels.push({j,x:r.x*(WX+.2)+(r.z?u:0),z:r.z*(WZ+.2)+(r.x?u:0),u,w:step*.95,h,k,mid:abs(k-(n-1)/2)/n,d:new Spring(0,2.9,.24),hot:0,flash:0})}
   }
   const plates=kit.batch(root,kit.slab(1,1,1,.12),40,{cast:true}),strips=kit.batch(root,'box',200,{kind:'glow'});
   const iron=kit.batch(root,'box',300,{kind:'glow'}),ticks=kit.batch(root,'box',170,{kind:'glow'}),bolts=kit.batch(root,'box',190,{kind:'glow'}),caps=kit.batch(root,'ball',8,{kind:'glow'});
   const bubble=kit.batch(root,'ball',14,{kind:'glow',opacity:.15,add:true}),pool=kit.batch(root,'plane',8,{kind:'glow'});
   pool.mesh.material=new T.MeshBasicMaterial({map:kit.soft,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending});pool.mesh.renderOrder=1;
   // Pulse fields: a rim-lit dome per seat.
   const fields=Array.from({length:12},()=>{
    const m=new T.Mesh(new T.SphereGeometry(1,30,12,0,TAU,0,PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()},a:{value:0},t:{value:0}},
     vertexShader:'varying vec3 n,e;varying vec2 u;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
     fragmentShader:`varying vec3 n,e;varying vec2 u;uniform vec3 c;uniform float a,t;void main(){float f=pow(1.-abs(dot(n,e)),2.2),w=smoothstep(.35,0.,u.y),l=smoothstep(.86,1.,sin(u.x*100.5+sin(u.y*24.+t*30.)*.8));
      gl_FragColor=vec4(mix(c,vec3(1.),f*.4),a*(f*.75+w*.5+l*.35*(1.-u.y)));
      #include <colorspace_fragment>
      }`}));
    m.visible=false;m.renderOrder=4;root.add(m);return m
   });
   // "×2" is printed on the floor in front of the gold wall.
   const sign=kit.painted(root,1.9,1.2,c=>{c.clearRect?.(-1,-1,2,2);c.font='1000 1.05px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=.2;c.strokeStyle='#3a1a08';c.strokeText('×2',0,.05);c.fillStyle='#ffd23f';c.fillText('×2',0,.05)},{glow:true,px:256,y:.05}).mesh;
   sign.material.transparent=true;sign.material.depthWrite=false;sign.renderOrder=2;
   // Solo practice partner: a chrome bumper drone.
   const pod=kit.group(root),pb=kit.group(pod);
   kit.mesh(pb,'ball',0xeaf0ff,[0,.55,0],[.5,.46,.48],{cast:true});kit.mesh(pb,'ball',0x1d1240,[0,.6,.2],[.38,.24,.34]);for(const s of [-1,1]){kit.mesh(pb,'bead',neon.cyan,[s*.15,.62,.53],[.07,.11,.04],{kind:'glow'});kit.mesh(pb,'can',s>0?0x2fb8ff:0xff3f73,[s*.55,.55,0],[.2,.2,.2],{rz:PI/2,cast:true})}
   kit.mesh(pb,'ring',neon.pink,[0,.16,0],[.36,1,.36],{kind:'glow'});kit.mesh(pb,'can',0x8d6bff,[0,1.06,0],[.05,.22,.05]);kit.mesh(pb,'bead',0xffd23f,[0,1.2,0],.1,{kind:'glow'});kit.merge(pb);
   // Colour ramps for the filings.
   const ramp=(a,b)=>Array.from({length:8},(_,k)=>new T.Color(a).lerp(new T.Color(b),k/7).getHex());
   return {pit,rings,magnets,panels,plates,strips,iron,ticks,bolts,caps,bubble,pool,fields,sign,pod,pb,sway:new Spring(0,1.6,.18),
    ramps:{gold:ramp(0x5f52c4,ink.gold),lit:ramp(0x5f52c4,0xffffff)},all:[plates,strips,iron,ticks,bolts,caps,bubble,pool]}
  },
  // Leans in as the reactor builds, braces when somebody is in the air, and
  // rides the direction of each slam (see watch).
  camera(w,ctx){
   const a=w.play,build=(a.round-1)/5,flying=w.b.some(p=>p.coast)||!!a.pod?.coast,me=w.b[ctx.me],r=sides[a.hot],turn=ctx.t-(a.end-5);
   const look=ctx.still||a.round===1?0:ease.arch(clamp(turn/1.1));
   return {tilt:(ctx.tall?60:48)-(ctx.still?0:3.5*build+(flying?1.5:0)),zoom:1+.05*build+(flying?.03:0)-(me?.rescue?.06:0),z:r.z*.55*look,roll:ctx.still?0:-r.x*.8*look,include:a.pod?[a.pod]:[],lead:.2}
  },
  press(w,ctx,e){
   const p=w.b[ctx.me],q=ctx.memo('press',()=>({at:-9}));q.at=ctx.t;
   ctx.sound('55charge',{i:ctx.me});ctx.buzz('tap',ctx.me);ctx.cam.punch(-.035);
   ctx.fx.ring({x:p.x,z:p.z,from:reach55(w.play)*.8,r:.35,color:ink.mint,life:.17,width:.3});
   ctx.fx.glow({x:p.x,z:p.z,y:.5,r:1.1,color:ink.mint,life:.2,alpha:.7});
   return false
  },
  // The pulse lands. The wall is the pay-off, so this stays a notch below it.
  shoved(w,p,i,ctx){
   const by=p.shoveBy;
   ctx.hit(p.x,p.z,p.shoveX||0,p.shoveZ||0,{seats:[i],power:ctx.mine(by)?.95:w.b.length>6?.45:.7,color:0xaef7ff,sound:'55fling',stop:.05});
   return false
  },
  scored:(w,p,i,gain,ctx)=>({text:'+'+gain,color:gain>1?ink.gold:i===ctx.me?ink.mint:ink.white,all:i===ctx.me||ctx.me<0,sound:'tick'}),
  watch(w,ctx){
   const a=w.play,t=ctx.t,{fx,cam,cast}=ctx,loud=ctx.me<0,set=ctx.set,slams=ctx.memo('slams',()=>[]),waves=ctx.memo('waves',()=>({}));
   const tint=i=>i===ctx.me?ink.mint:cast.seats[i]?.ink??0xffffff;
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    // Wind-up: sparks are dragged in for a tenth of a second.
    if(ctx.edge('pulse'+i,p.pulseAt)&&ctx.fresh(p.pulseAt)&&i!==ctx.me){
     ctx.sound('55charge',{x:p.x,i,vol:.5});cast.squash(i,.35);fx.ring({x:p.x,z:p.z,from:reach55(a)*.75,r:.35,color:tint(i),life:.15,width:.25,alpha:.7})
    }
    const blast=p.pulseAt!=null&&t>=p.pulseAt+.1?p.pulseAt:0;
    if(ctx.edge('blast'+i,blast)&&blast&&t-blast<.6){
     const r=reach55(a),c=tint(i),mine=i===ctx.me;waves[i]={at:p.pulseAt+.1,x:p.x,z:p.z,r,c};
     fx.ring({x:p.x,z:p.z,r:r*1.02,color:mine?0xffffff:c,life:.26,width:.14});if(mine)fx.ring({x:p.x,z:p.z,r,color:c,life:.38,width:.5,alpha:.7});
     fx.glow({x:p.x,z:p.z,y:.5,r:1.2,color:c,life:.16,alpha:mine?.9:.5});
     fx.burst({x:p.x,z:p.z,y:.35,n:12,color:[c,0xffffff],speed:7,up:.8,gravity:1,drag:3.4,size:.1,life:.32,radius:.45});
     ctx.sound('55pulse',{x:p.x,i,vol:mine?1:.6,pitch:1.08-.05*a.round});cast.hop(i,.2);
     if(mine){cam.punch(.055);cam.shake(.16);ctx.buzz('tap',i)}
    }
   }
   const slam=(q,i)=>{
    const zap=(a.zaps||[]).find(z=>z.at===q.rescue.at&&abs(z.x-q.x)+abs(z.z-q.z)<3)||{by:-1,points:1},gold=zap.points===2,j=wall55(q.rescue),r=sides[j],{x,z}=q.rescue;
    const c=gold?ink.gold:0xaef7ff,mine=ctx.mine(i,zap.by),k=loud?.8:mine?1:.25;
    ctx.hit(x+r.x*.45,z+r.z*.45,r.x,r.z,{seats:[i,zap.by].filter(n=>n>=0),power:gold?1.7:1.25,color:c,sound:gold?'55gold':'55slam',stop:.1,y:.65});
    // The lens is thrown at the wall, then swings back past centre.
    cam.kick(r.x,r.z,(gold?.3:.19)*k);cam.tip(-r.x*(gold?1.8:1.1)*k);if(loud||mine)cam.punch(gold?.05:.03);
    if(gold&&(mine||loud)){fx.flash(0xffdc5e,mine?.22:.13,.18);fx.hitStop(null,.05)}
    fx.burst({x:x+r.x*.4,z:z+r.z*.4,y:.6,n:gold?26:14,color:gold?[ink.gold,0xffffff,0xff9d3c]:[neon.cyan,0xffffff,neon.pink],speed:gold?7:5.4,up:gold?6:4,size:gold?.14:.11,life:gold?.9:.6,dir:[-r.x,-r.z],spread:1.25});
    if(gold)fx.confetti(x-r.x*.3,z-r.z*.3,24,1.1);
    fx.mark({x:x+r.x*.15,z:z+r.z*.15,r:r.x?.45:1,rz:r.x?1:.45,color:0x0c0730,life:1.6,alpha:.6});
    if(mine||loud&&(gold||w.b.length<7))fx.pop({x:x-r.x*.6,y:r.z<0?1.5:1.9,z:z-r.z*.35,text:gold?'GOLD KO!':'KO!',color:gold?ink.gold:0xffffff,size:gold?.66:.5,life:gold?1:.75});
    ctx.memo('pin',()=>({}))[i]=ctx.time;slams.push({x,z,j,gold,at:t});if(slams.length>6)slams.shift();
    for(const o of set.panels)if(o.j===j){const d=r.x?o.z-z:o.x-x,f=Math.exp(-d*d*(gold?.5:.9));o.d.kick((gold?15:10.5)*f);o.flash=max(o.flash,f+(gold?.4:0))}
    set.sway.kick((r.x||.5)*(gold?2.4:1.4))
   };
   const list=w.b.map((p,i)=>[p,i]);if(a.pod)list.push([a.pod,-1]);
   for(const [q,i] of list){
    const at=q.rescue?.at??0;
    if(ctx.edge('ko'+i,at)&&at&&t-at<.6)slam(q,i);
    const home=at&&t-at<.72;
    if(ctx.edge('home'+i,!!home)&&!home&&q.guardUntil>t-.2){if(i>=0)cast.squash(i,.42);ctx.sound('55back',{x:q.x,i:i<0?undefined:i,vol:.6});fx.ring({x:q.x,z:q.z,r:1.1,color:neon.cyan,life:.32});fx.dust(q.x,q.z,5,0xbfeaff)}
    if(i<0&&ctx.edge('podhit',q.coast?.at??0)&&q.coast)ctx.hit(q.x,q.z,q.coast.dx,q.coast.dz,{seats:[0],power:.9,color:0xaef7ff,sound:'55fling'})
   }
   // Every five seconds the gold moves and the reactor steps up.
   if(ctx.edge('round',a.round)){
    ctx.sound('55shift',{pitch:.86+.07*a.round});cam.punch(-.06);cam.shake(loud?.2:.14);ctx.memo('shift',()=>({})).at=t;
    const r=sides[a.hot];for(const o of set.panels)if(o.j===a.hot)o.flash=1;
    for(let k=-2;k<=2;k++)fx.burst({x:r.x?r.x*4.7:k*1.9,z:r.z?r.z*3.5:k*1.4,y:.5,n:4,color:[ink.gold,0xffffff],speed:2.6,up:4,life:.6,dir:[-r.x,-r.z]});
    if(a.round===6)fx.pop({x:0,y:.6,z:1.2,text:'MAX POWER!',color:ink.gold,size:.7,life:1.2})
   }
   const left=a.round<6?a.end-t:9,beat=left<.95?Math.ceil(left/.3):0;
   if(ctx.edge('beat',beat)&&beat)ctx.sound('55relay',{vol:.8,pitch:beat%2?1:1.2})
  },
  pose(w,p,i,a,ctx){
   const t=ctx.t,L=a.lean,m=a.model,q=ctx.memo('press',()=>({at:-9}));
   const wide=v=>m.arms.forEach((o,k)=>o.rotation.z=(k?1:-1)*v);
   if(p.rescue){
    const k=p.rescue,r=sides[wall55(k)],since=ctx.time-(ctx.memo('pin',()=>({}))[i]??-9);
    // A late packet still gets its contact frame; the arc catches up after.
    let age=t-k.at;if(since<.12&&age<.4)age=min(age,.13);
    if(age<.14){
     a.x=a.hx=k.x;a.z=a.hz=k.z;a.y=0;a.ox=k.x-p.x;a.oz=k.z-p.z;
     // Pancaked. The body fills the dent it made.
     const f=ctx.still?.5:1;L.rotation.set(0,0,0);L.position.set(r.x*.4,r.z>0?.02:.12,r.z*.4);
     L.scale.set(r.x?lerp(1,.3,f):lerp(1,1.34,f),lerp(1,1.3,f),r.z?lerp(1,.3,f):lerp(1,1.34,f));wide(1.35);m.feet.forEach((o,k)=>o.rotation.z=(k?1:-1)*.7);return
    }
    if(ctx.still)return;
    a.y*=clamp((since-.12)/.09+.25);
    const u=clamp((age-.14)/.58),dx=p.rescue.toX-p.rescue.x,dz=p.rescue.toZ-p.rescue.z,peel=1-ease.out(clamp(u/.3));
    L.rotation.set(0,0,0);L.position.set(r.x*.4*peel,0,r.z*.4*peel);tip(a,dx,dz,TAU*ease.inOut(u));L.scale.set(1-.12*ease.arch(u),1+.22*ease.arch(u),1-.12*ease.arch(u));wide(1.2);return
   }
   if(ctx.still)return;
   const c=p.coast;
   if(c&&t-c.at<.4){
    // Thrown backwards, drawn out along the flight.
    L.rotation.set(0,0,0);L.position.set(0,.22,0);tip(a,c.dx,c.dz,1.15);L.scale.set(.82,1.4,.82);wide(1.4);
    ctx.fx.trail(i,a.x,a.y+a.size*.9,a.z,c.rail===wallAhead(p,c)?ink.gold:0xaef7ff,a.size*1.15,.34);return
   }
   const live=p.pulseAt!=null&&t-p.pulseAt<.5?t-p.pulseAt:i===ctx.me&&t-q.at<.1?t-q.at:9;
   if(live<.5){
    // Coil, burst with every limb out, settle.
    if(live<.1){const u=ease.out(live/.1);L.scale.multiplyScalar(1);L.scale.set(1+.26*u,1-.32*u,1+.26*u);L.position.x+=.03*sin(t*90);wide(-1.2)}
    else{const u=clamp((live-.1)/.36),k=ease.hit(clamp(u+.05));L.scale.set(1-.16*k,1+.34*k,1-.16*k);L.position.y+=.32*ease.arch(u);wide(lerp(-.9,1.5,k))}
   }
  },
  draw(w,ctx,set){
   const a=w.play,t=ctx.t,T=ctx.time,still=ctx.still,dt=ctx.dt,{T:H}=ctx.kit,me=w.b[ctx.me],waves=ctx.memo('waves',()=>({})),slams=ctx.memo('slams',()=>[]),shift=ctx.memo('shift',()=>({at:-9}));
   for(const b of set.all)b.begin();
   const power=(a.round-1)/5,r=sides[a.hot],left=a.round<6?a.end-t:9,warn=left<.95&&!still&&floor(left/.15)%2===0;
   // --- Core and set ---
   set.rings.forEach((o,k)=>{if(!still)o.rotation.y=T*(k%2?-.16:.13)*(1+power*1.6)});
   set.sway.step(dt,0);set.magnets.forEach((o,k)=>{o.rotation.z=still?0:set.sway.x*(k%2?-.5:.5)+.02*sin(T*1.3+k);o.position.y=still?0:.12*sin(T*.9+k*1.7)});
   // --- Walls ---
   for(const o of set.panels){
    const s=sides[o.j],gold=o.j===a.hot,since=(t-(a.end-5))-o.mid*.5,want=gold&&(a.round===1||since>0)?1:0;
    o.hot=still?want:damp(o.hot,want,12,dt);o.flash=max(0,o.flash-dt*3.2);
    if(!still&&(abs(o.d.x)>.0005||abs(o.d.v)>.001))o.d.step(dt,0);else o.d.set(0);
    const d=clamp(o.d.x,-.16,.62),x=o.x+s.x*d,z=o.z+s.z*d,up=o.hot*.16+(gold&&!still?.03*sin(T*6+o.k*.9):0),h=o.h+up,lean=d*.7,lit=o.flash>.45;
    set.plates.put(lit?o.hot>.5?0xfff0b0:0xffffff:o.hot>.5?(warn?0xa86f1d:0xf0a51f):0x4a3bb0,x,h/2-.02,z,s.x?.36:o.w,h,s.x?o.w:.36,0,-s.x*lean,s.z*lean);
    const c=o.flash>.12?0xffffff:o.hot>.5?(warn?0xc98a2c:0xffe77a):o.j%2?neon.pink:neon.cyan,ix=x-s.x*(.19-lean*h*.4),iz=z-s.z*(.19-lean*h*.4);
    set.strips.put(c,ix,h*.62,iz,s.x?.04:o.w*.78,.075,s.x?o.w*.78:.04);
    set.strips.put(c,x+s.x*lean*h*.5,h-.005,z+s.z*lean*h*.5,s.x?.1:o.w*.8,.05,s.x?o.w*.8:.1);
    if(o.hot>.5&&o.h>.5)for(const q of [-1,1])set.strips.put(0xb9651a,ix+(s.z?q*.2:0),h*.34,iz+(s.x?q*.2:0),s.x?.03:.1,.16,s.x?.1:.03)
   }
   // Light spilling off the gold wall, chevrons that lead to it, and its price.
   const pulse=still?1:.9+.1*sin(T*7),glow=(warn?.5:1)*pulse;
   set.pool.put(0xffb52e,r.x*4.7,.03,r.z*3.45,r.x?4.2*glow:11.6,1,r.x?9.4:3.4*glow);
   for(let q=0;q<3;q++)for(let k=-1;k<=1;k++){
    if(!k&&q)continue;
    const f=still?q/3:(T*.75+q/3)%1,u=(r.x?3.15:1.95)+f*1.25,v=k*(r.x?1.9:2.7),fade=sin(PI*f);if(!k)continue;
    for(const s of [-1,1])set.ticks.put(ink.gold,r.x*(u-.09)+r.z*(v+s*.14),.04,r.z*(u-.09)+r.x*(v+s*.14),.4*fade+.01,.02,.1*fade+.005,(r.x?(r.x>0?0:PI):r.z>0?-PI/2:PI/2)+s*(r.x?1:-1)*.8)
   }
   set.sign.position.set(r.x*3.95,.05,r.z*2.75);set.sign.scale.set(1.9*pulse,1,1.2*pulse);
   for(const [k,[x,z]] of [[-1,-1],[1,-1],[-1,1],[1,1]].entries())set.caps.put(a.round===6?ink.gold:k%2?neon.pink:neon.cyan,x*5.42,z<0?1.62:.74,z*4.16,.25+(still?0:.04*sin(T*8+k)));
   // --- Iron filings ---
   const live=w.b.filter(p=>!p.left&&!p.rescue);if(a.pod&&!a.pod.rescue)live.push(a.pod);
   const act=Object.values(waves).filter(v=>t-v.at<.6&&t>=v.at-.02);
   for(let j=0;j<13;j++)for(let k=0;k<19;k++){
    let x=(k-9)*.53+(j&1?.13:-.13),z=(j-6)*.56,fx=r.x*.8,fz=r.z*.8,hot=0,tone=set.ramps.gold,y=.03,l=.25;
    const near=clamp(1-(r.x?4.9-x*r.x:3.7-z*r.z)/2.6);hot=near*.95*(still?.8:.65+.35*sin(T*5-(r.x?x*r.x:z*r.z)*2.2));
    for(const p of live){const dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;if(d<3.2){const f=.95/(d+.35);fx+=dx*f;fz+=dz*f}}
    if(!still)for(const v of act){
     const dx=x-v.x,dz=z-v.z,d=hypot(dx,dz)||1,u=(t-v.at)/.2,R=v.r*ease.out(clamp(u)),band=1-abs(d-R)/.6,fade=1-clamp((t-v.at-.2)/.4);
     if(d<R+.3&&fade>0){const f=5*fade;fx+=dx/d*f;fz+=dz/d*f;l=.25+.12*fade}
     if(band>0&&fade>0){const b=band*fade;x+=dx/d*b*.42;z+=dz/d*b*.42;y+=.2*b;hot=max(hot,b);tone=set.ramps.lit;l=.25+.2*b}
    }
    set.iron.put(tone[clamp(floor(hot*8),0,7)],x,y,z,l,.022,.05+.03*hot,atan2(-fz,fx))
   }
   // --- Pulses ---
   // In a crowd only the latest few get a dome, so the floor stays readable.
   const crowd=w.b.length>6,recent=act.length>4?act.map(v=>v.at).sort((a,b)=>b-a)[3]:0;
   for(const [i,m] of set.fields.entries()){
    const v=waves[i],age=v?t-v.at:9;m.visible=age>=0&&age<.42&&(i===ctx.me||v.at>=recent);if(!m.visible)continue;
    const R=v.r*(still?1:ease.out(clamp(age/.17)));m.position.set(v.x,.02,v.z);m.scale.set(R,R*.62,R);m.material.uniforms.c.value.setHex(v.c);m.material.uniforms.a.value=(1-clamp((age-.1)/.32))**1.4*(still?.45:i===ctx.me?.85:crowd?.36:.52);m.material.uniforms.t.value=still?0:T
   }
   const bolt=(x0,y0,z0,x1,y1,z1,n,amp,wd,c,s)=>{
    let px=x0,py=y0,pz=z0;
    for(let k=1;k<=n;k++){
     const f=k/n,e=k===n?0:amp,x=lerp(x0,x1,f)+(hash(s+k*3.1)-.5)*e,y=lerp(y0,y1,f)+(hash(s+k*7.7)-.5)*e,z=lerp(z0,z1,f)+(hash(s+k*5.3)-.5)*e,dx=x-px,dy=y-py,dz=z-pz,l=hypot(dx,dy,dz)||.01;
     set.bolts.put(k%2?c:0xffffff,(x+px)/2,(y+py)/2,(z+pz)/2,l+.03,wd,wd,atan2(-dz,dx),Math.asin(clamp(dy/l,-1,1)));px=x;py=y;pz=z
    }
   },flick=floor(T*24);
   if(!still)for(const [i,p] of w.b.entries()){
    const o=ctx.cast.seats[i];if(!o?.base.visible)continue;
    const q=ctx.memo('press',()=>({at:-9})),age=p.pulseAt!=null&&t-p.pulseAt<.22?t-p.pulseAt:i===ctx.me&&t-q.at<.12?t-q.at:9,c=i===ctx.me?ink.mint:o.ink;
    if(age<.22)for(let k=0;k<6;k++){const g=k/6*TAU+flick*.9,out=age<.1?1.5-6*age:1+8*(age-.1);bolt(o.x+cos(g)*.35,.5,o.z+sin(g)*.35,o.x+cos(g+.3)*out,.12+hash(flick+k)*.7,o.z+sin(g+.3)*out,3,.34,.045,c,flick*7+k)}
    // A victim still fizzes while it flies.
    if(p.coast)for(let k=0;k<2;k++)bolt(o.x,.6,o.z,o.x-p.coast.dx*(.8+k*.5),.3+hash(flick+k),o.z-p.coast.dz*(.8+k*.5),3,.5,.04,0xaef7ff,flick*5+k)
   }
   for(const s of slams){
    const age=t-s.at;if(age<0||age>.42||still)continue;const q=sides[s.j],f=ease.out(clamp(age/.3)),c=s.gold?ink.gold:neon.cyan,L=(s.gold?4.6:2.7)*f;
    for(const n of [-1,1]){const x=q.x?q.x*4.95:clamp(s.x+n*L,-4.95,4.95),z=q.z?q.z*3.7:clamp(s.z+n*L,-3.7,3.7);bolt(q.x?q.x*4.95:s.x,.5,q.z?q.z*3.7:s.z,x,.45+.3*hash(flick),z,s.gold?8:6,.42,s.gold?.075:.055,c,flick*3+n)}
   }
   // The pylons leak a spark now and then; more as the power climbs.
   if(!still&&hash(floor(T*3))<.3+.5*power){const s=floor(T*3)%2?1:-1,z=-4.16,f=(T*3)%1;if(f<.4)bolt(s*5.42,1.62,z,s*(5.42-2.4*hash(floor(T*3)+4)),1.05,-4.02,6,.34,.04,s>0?neon.pink:neon.cyan,flick)}
   // --- My range, recharge and aim ---
   if(me&&!me.left&&!me.rescue){
    const R=reach55(a),o=ctx.cast.seats[ctx.me],X=o?.x??me.x,Z=o?.z??me.z,charge=me.wait>.1?1-clamp(me.wait/1.15):1,ready=charge>=1;
    const foes=(a.pod?[a.pod]:w.b).filter(q=>q!==me&&!q.left&&!q.rescue&&!q.coast&&!(q.guardUntil>t)&&len(me,q)<=R),N=30;
    for(let k=0;k<N;k++){const g=k/N*TAU-PI/2+(ready&&!still?T*.35:0),on=k/N<charge;set.ticks.put(!on?0x6a5fc0:ready?foes.length?0xffffff:ink.mint:0x9fb4ff,X+cos(g)*R,.045,Z+sin(g)*R,.045+(ready&&foes.length?.05:0),.02,on?.27:.12,-g)}
    if(ready)for(const q of foes){
     // Where would they go? The line ends on the wall if this is a knock-out.
     const d=len(me,q)||1,dx=(q.x-me.x)/d,dz=(q.z-me.z)/d,go=2.38+.255*(a.round-1)+.74*(1-clamp(d/R)),tx=dx>0?(4.6-q.x)/dx:dx<0?(-4.6-q.x)/dx:99,tz=dz>0?(3.35-q.z)/dz:dz<0?(-3.35-q.z)/dz:99,far=min(tx,tz),ko=far<=go,rail=tx<tz?dx>0?0:2:dz>0?1:3,c=ko?rail===a.hot?ink.gold:ink.mint:0xb9b0ff,L=max(.5,min(far,go)),yaw=atan2(-dz,dx);
     for(let s=.62+(still?0:(T*2.4%1)*.42);s<L;s+=.42)for(const n of [-1,1])set.ticks.put(c,q.x+dx*s-dz*n*.09,.06,q.z+dz*s+dx*n*.09,.24,.02,ko?.1:.06,yaw+n*.75);
     for(let k=0;k<4;k++){const g=k*PI/2+PI/4+(still?0:T*2.4);set.ticks.put(c,q.x+cos(g)*.72,.06,q.z+sin(g)*.72,.09,.03,.42,-g)}
     if(ko)set.pool.put(rail===a.hot?0xffd23f:neon.cyan,q.x+dx*L,.05,q.z+dz*L,1.7,1,1.7)
    }
   }
   // Fresh back in play: a shield nobody can push.
   for(const [i,p] of w.b.entries()){const o=ctx.cast.seats[i];if(p.guardUntil>t&&!p.rescue&&!p.coast&&o?.base.visible&&(still||p.guardUntil-t>.25||floor(T*16)%2))set.bubble.put(neon.cyan,o.x,o.y+o.size,o.z,o.size*1.45)}
   // --- Practice drone ---
   const pod=a.pod,g=set.pod;g.visible=!!pod;
   if(pod){
    const s=ctx.memo('pod',()=>({x:pod.x,z:pod.z}));s.x=hypot(s.x-pod.x,s.z-pod.z)>3?pod.x:damp(s.x,pod.x,26,dt);s.z=damp(s.z,pod.z,26,dt);
    let y=still?.05:.08+.05*sin(T*4),sx=1,sy=1,sz=1,ox=0,oz=0,spin=0;
    if(pod.rescue){const age=t-pod.rescue.at,q=sides[wall55(pod.rescue)];if(age<.14){sx=q.x?.35:1.3;sz=q.z?.35:1.3;sy=1.25;ox=q.x*.4;oz=q.z*.4}else{const u=clamp((age-.14)/.58);y=1.72*sin(PI*u);spin=TAU*u}}
    else if(pod.coast){sx=1+.3*abs(pod.coast.dx);sz=1+.3*abs(pod.coast.dz);ctx.fx.trail(14,s.x,.6,s.z,0xaef7ff,.6,.34)}
    g.position.set(s.x+ox,y,s.z+oz);g.scale.set(sx,sy,sz);set.pb.rotation.set(0,still?0:.3*sin(T*1.4),still?0:spin);
    set.bubble.put(0x120a34,s.x,.03,s.z,.5,.01,.4);if(pod.guardUntil>t&&!pod.rescue)set.bubble.put(neon.cyan,s.x,.55,s.z,.78)
   }
   for(const b of set.all)b.end()
  }
 });
 // The wall a flying rival is heading for.
 function wallAhead(p,c){const tx=c.dx?((c.dx>0?4.6:-4.6)-p.x)/c.dx:99,tz=c.dz?((c.dz>0?3.35:-3.35)-p.z)/c.dz:99;return tx<tz?c.dx>0?0:2:c.dz>0?1:3}
})();
