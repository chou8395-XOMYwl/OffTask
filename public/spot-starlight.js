// Spotlight views: 58 Neon Tailors and 59 Ghost Freight.
(()=>{
 const S=globalThis.Spot;if(!S)return;
 const {clamp,ease,lerp,damp,TAU,ink,noise,hash}=S,{sin,cos,abs,min,max,PI,atan2,hypot,floor,round}=Math;
 const F=globalThis.PartyCore.festival;
 // Small pentatonic ladder, so a run of dyed patches climbs like a tune.
 const ladder=[0,2,4,7,9,12,14,16,19,21,24],step=k=>2**(ladder[min(ladder.length-1,k)]/12);

 // ---- 58 Neon Tailors -----------------------------------------------
 // A fashion house after dark. One luminous cloth is floor, scoreboard
 // and light source. The room lights take the colour of whoever leads.
 const A=S.audio,PITCH=.61,COLS=16,ROWS=12;
 A.define('58dye',(t,p,v,n)=>{A.tone(t,{f:523*p,to:560*p,len:.075,vol:.045*v,type:'triangle',pan:n});A.hiss(t,{f:5200,to:2600,q:1.2,len:.03,vol:.03*v,pan:n})});
 A.define('58zip',(t,p,v,n)=>{
  A.hiss(t,{f:900*p,to:7200*p,q:3.4,len:.19,vol:.2*v,pan:n});
  for(let k=0;k<6;k++)A.tone(t,{f:(700+k*210)*p,len:.022,vol:.05*v,type:'square',at:.03+k*.027,pan:n});
  A.tone(t,{f:240*p,to:1500*p,len:.2,vol:.06*v,type:'sawtooth',pan:n})});
 // Cloth pulled taut: a dry crack, a low body and a short flutter.
 A.define('58snap',(t,p,v,n)=>{
  A.hiss(t,{f:5200,to:1500,q:.7,len:.045,vol:.3*v,pan:n});A.tone(t,{f:300*p,to:120*p,len:.09,vol:.15*v,type:'triangle',pan:n});
  for(let k=1;k<4;k++)A.hiss(t,{f:2600-k*420,to:900,q:1.1,len:.04,vol:.1*v/k,at:k*.034,pan:n})});
 A.define('58stop',(t,p,v,n)=>{A.tone(t,{f:170*p,to:62,len:.13,vol:.2*v,pan:n});A.tone(t,{f:2100*p,to:2060*p,len:.2,vol:.035*v,at:.01,pan:n})});
 A.define('58lost',(t,p,v,n)=>{A.hiss(t,{f:2200,to:500,q:.8,len:.2,vol:.13*v,pan:n});A.tone(t,{f:392*p,to:247*p,len:.19,vol:.08*v,type:'triangle',pan:n})});
 A.define('58clock',(t,p,v)=>{A.tone(t,{f:880*p,to:830*p,len:.09,vol:.12*v,type:'triangle'});A.tone(t,{f:110*p,to:55,len:.16,vol:.22*v});A.hiss(t,{f:6000,to:3000,len:.025,vol:.08*v})});
 A.define('58bell',(t,p,v)=>{[0,7,12].forEach((k,i)=>A.tone(t,{f:587*p*2**(k/12),len:.7,vol:.09*v,at:i*.03}));A.hiss(t,{f:900,to:5000,q:.6,len:.4,vol:.14*v})});

 const clothVertex=`uniform float t,calm;uniform vec4 rip[6];varying vec2 p;varying float h;
  void main(){p=(modelMatrix*vec4(position,1.)).xz;h=0.;
   for(int k=0;k<6;k++){float a=rip[k].z,d=length(p-rip[k].xy);h+=rip[k].w*exp(-pow((d-a*6.5)*2.1,2.))*max(0.,1.-a*1.5);}
   vec4 q=modelMatrix*vec4(position,1.);q.y+=calm*(h*.11+.012*sin(p.x*2.1+t*1.7)*sin(p.y*1.8-t*1.3));
   gl_Position=projectionMatrix*viewMatrix*q;}`;
 // The cloth reads a 16x12 texture: owner, former owner, time, theft.
 // Each owner has a dye and a weave, so two blues are never confused.
 const clothPixel=`uniform sampler2D data;uniform vec3 dye[12];uniform float t,mine,late,beat,calm;varying vec2 p;varying float h;
  float line(float x,float w){return smoothstep(w+.04,w,abs(fract(x)-.5));}
  float weave(int o,vec2 g){
   if(o==0)return 0.;
   if(o==1)return line((g.x+g.y)*1.5,.17);
   if(o==2){vec2 q=fract(g*1.5)-.5;return smoothstep(.25,.2,length(q));}
   if(o==3)return line(g.y*2.,.17);
   if(o==4){vec2 q=step(.5,fract(g));return q.x==q.y?1.:0.;}
   if(o==5)return line(g.y*1.5+abs(fract(g.x)-.5)*1.5,.18);
   if(o==6)return max(line((g.x+g.y)*1.,.09),line((g.x-g.y)*1.,.09));
   if(o==7)return line(g.x*2.,.17);
   if(o==8){vec2 q=abs(fract(g)-.5);return step(min(q.x,q.y),.09)*step(max(q.x,q.y),.29);}
   if(o==9){float r=length(fract(g)-.5);return smoothstep(.05,.02,abs(r-.27));}
   if(o==10)return line(g.y*1.5+.2*sin(g.x*6.2832),.17);
   vec2 q=fract(g);return step(q.y,.8)*step(.2,q.y)*step(abs(q.x-.5),(q.y-.2)*.6);}
  vec4 cell(vec2 c){return texture2D(data,(c+.5)/vec2(16.,12.));}
  void main(){
   vec2 g=p/.61+vec2(8.,6.);if(g.x<0.||g.y<0.||g.x>=16.||g.y>=12.)discard;
   vec2 c=floor(g),f=fract(g),q=abs(f-.5);vec4 d=cell(c);
   float age=t-d.z,check=mod(c.x+c.y,2.);
   vec3 bare=mix(vec3(.030,.022,.098),vec3(.043,.031,.130),check);
   // Tailor's chalk: a faint dashed grid with crosses at the corners.
   float edge=max(q.x,q.y),chalk=smoothstep(.465,.485,edge)*step(.45,fract((q.x>q.y?f.y:f.x)*3.));
   bare+=vec3(.10,.08,.24)*chalk;
   vec3 col=bare;
   if(d.x>=0.){
    int o=int(d.x+.5);vec3 ink=dye[o];
    float w=weave(o,g),lum=dot(ink,vec3(.3,.6,.1));
    vec3 cloth=mix(ink,lum>.42?ink*.62:mix(ink,vec3(1.),.36),w*.8);
    // Quilted shading and a slow roll of light across the silk.
    cloth*=1.-.16*smoothstep(.36,.5,edge)+.07*(.5-f.y);
    cloth*=1.+.13*calm*sin(p.x*1.3+p.y*.9-t*1.6);
    // Dye soaks outward from the first drop. A theft shows at once.
    float soak=d.w>.5||calm<.5?1.:smoothstep(-.12,.02,age*5.2-length(f-.5));
    col=mix(bare,cloth,soak);
    col+=(ink*.9+.25)*exp(-max(0.,age)*(d.w>.5?6.:8.))*.62*soak*(.35+.65*calm);
    // Hems only where the owner changes, so land reads as one garment.
    float own=abs(d.x-mine)<.5?1.:0.;
    vec4 near=vec4(cell(c+vec2(-1.,0.)).x,cell(c+vec2(1.,0.)).x,cell(c+vec2(0.,-1.)).x,cell(c+vec2(0.,1.)).x);
    if(c.x<.5)near.x=-1.;if(c.x>14.5)near.y=-1.;if(c.y<.5)near.z=-1.;if(c.y>10.5)near.w=-1.;
    vec4 dist=vec4(f.x,1.-f.x,f.y,1.-f.y),differ=step(.5,abs(near-d.x));
    float hem=1.;for(int k=0;k<4;k++)if(differ[k]>.5)hem=min(hem,dist[k]);
    float along=fract(((dist.x<dist.z&&dist.x<dist.w)||(dist.y<dist.z&&dist.y<dist.w)?g.y:g.x)*2.);
    col=mix(col,ink*.28,smoothstep(.07,.04,hem)*soak);
    float thread=smoothstep(.185,.165,hem)*smoothstep(own>.5?.05:.09,own>.5?.07:.11,hem);
    col=mix(col,own>.5?vec3(1.,1.,.94):mix(ink,vec3(1.),.72),thread*(own>.5?1.:step(.3,along))*soak);
    col*=1.+late*(.10+.30*beat)*(own>.5?1.3:1.);
   }else{
    col*=1.+late*beat*.9;col+=vec3(.25,.2,.6)*exp(-max(0.,age)*5.)*.2;
   }
   col*=1.+clamp(h,0.,1.2)*.85;col+=vec3(.06,.05,.12)*clamp(h,0.,1.);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`;
 // Curve of the zip in the rules. Used here to know where the thread runs.
 const reach=age=>F.games[58].stitch?.(age)??clamp(age/.3)*3.3;

 S.add(58,{
  look:{sky:[0x120a34,0x4a1a72,0x1c0f48],horizon:.55,sun:[.5,1.02,.5],glow:0xff5ac8,light:0xffe9f6,fill:0xd8c6ff,ground:0x6a2a86,ambient:1.35,power:1.9,key:[-4,11,5],rim:0xff4fc3,rimPower:2.2},
  // My pointer sits clear of the leader's crown.
  arrow:(w,ctx)=>ctx.set.crown.visible&&ctx.set.crown.owner===ctx.me?1.15:0,
  bounds:{x:4.95,z:3.72,top:1.35},tilt:53,span:6.3,tight:.22,dust:0xffd9f4,hitColor:0xffe9ff,vignette:.34,
  build(root,kit){
   const {T}=kit,plum=0x2c1a5e,brass=0xffc45e;
   const set=kit.group(root);
   // Cutting-table stage with brass edging and a skirt of draped velvet.
   kit.mesh(set,kit.slab(10.35,.42,7.95,.5),0x3a2378,[0,-.24,0],1,{});
   kit.mesh(set,kit.slab(10.62,.16,8.22,.56),brass,[0,-.42,0],1,{kind:'gloss'});
   for(let k=0;k<30;k++){
    const u=(k+.5)/30,x=(u-.5)*10.3;
    kit.mesh(set,'can',k%2?0x6b2aa0:0x54208a,[x,-1.55,3.93],[.2,2.2,.17],{});
    if(k<22){const z=((k+.5)/22-.5)*7.8;for(const s of [-1,1])kit.mesh(set,'can',k%2?0x5a2496:0x46197a,[s*5.13,-1.55,z],[.17,2.2,.2],{})}
   }
   // Giant cotton reels sit outside every corner of the playfield.
   const reel=(x,z,c,s,y=-.1)=>{
    kit.mesh(set,'can',0xf0b98a,[x,y+.09*s,z],[.62*s,.18*s,.62*s],{cast:true});kit.mesh(set,'can',0xf0b98a,[x,y+1.21*s,z],[.62*s,.18*s,.62*s],{cast:true});
    for(let j=0;j<7;j++)kit.mesh(set,'can',j%2?c:new T.Color(c).multiplyScalar(.8).getHex(),[x,y+(.25+j*.135)*s,z],[(.5+.03*(j%2))*s,.14*s,(.5+.03*(j%2))*s],{cast:true});
    kit.mesh(set,'can',0x2a153f,[x,y+1.31*s,z],[.17*s,.02,.17*s],{kind:'glow'})
   };
   reel(-5.95,-3.5,0xff288e,.85,-.6);reel(5.95,-3.5,0x05cdaa,.85,-.6);reel(-6.5,3.1,0xe6d10a,1,-1.3);reel(6.5,3.1,0xff8b14,1,-1.3);
   // Pincushion, scissors and a tape measure on the near side.
   kit.mesh(set,'ball',0xf2355b,[-3.3,-2.0,5.6],[1.25,.85,1.05],{});
   for(let k=0;k<9;k++){const a=k*2.4,r=.32+.09*k;const x=-3.3+cos(a)*r*.8,z=5.6+sin(a)*r*.6;kit.mesh(set,'can',0xe9f2ff,[x,-1.05,z],[.025,.75,.025],{kind:'gloss',rz:-.3*cos(a),rx:.3*sin(a)});kit.mesh(set,'bead',[0xffd23f,0x5bffe4,0xffffff][k%3],[x+.12*cos(a),-.66,z+.12*sin(a)],.1,{kind:'glow'})}
   for(const s of [-1,1]){
    kit.mesh(set,kit.slab(2.6,.09,.3,.12),0xcfe0ff,[3.2+s*.12,-1.9+s*.05,5.4],1,{kind:'gloss',ry:s*.28});
    kit.mesh(set,new T.TorusGeometry(.38,.12,8,22).rotateX(PI/2),0xff288e,[4.75,-1.86,5.4-s*.62],1,{})
   }
   // Loose haberdashery fills the foreground of a tall phone.
   const button=(x,z,c,r)=>{kit.mesh(set,'can',c,[x,-2.6,z],[r,.16,r],{});kit.mesh(set,new T.TorusGeometry(r*.86,r*.13,8,26).rotateX(PI/2),c,[x,-2.5,z],1,{});for(const a of [-1,1])for(const b of [-1,1])kit.mesh(set,'can',0x1b0f45,[x+a*r*.24,-2.5,z+b*r*.24],[r*.12,.03,r*.12],{kind:'glow'})};
   button(.6,7.9,0x5bffe4,.62);button(-1.1,9.5,0xffd23f,.8);button(2.6,9.7,0xff288e,.56);button(-5.6,8.6,0xb678ff,.7);button(6.3,8.1,0xff8b14,.66);
   for(let k=0;k<46;k++){const x=-8+k*.36,z=7+.5*sin(k*.32)+(k%2?0:0);kit.mesh(set,'box',k%4?0xffe26a:0xff6f8f,[x,-2.66,z],[.37,.03,.34],{ry:-.16*cos(k*.32)});if(k%2)kit.mesh(set,'box',0x3a1f58,[x,-2.64,z-.09],[.04,.03,.14],{kind:'glow'})}
   // Dress forms watch from both wings. Hems and necklaces glow.
   const form=(x,z,c,s)=>{
    const g=kit.group(set,x,-2.7,z);g.scale.setScalar(s);g.rotation.y=-.5*Math.sign(x);
    kit.mesh(g,'can',brass,[0,.1,0],[.5,.12,.5],{kind:'gloss'});kit.mesh(g,'can',brass,[0,.8,0],[.05,1.5,.05],{kind:'gloss'});
    kit.mesh(g,new T.CylinderGeometry(.33,1.02,1.5,18,1),c,[0,1.75,0],1,{});kit.mesh(g,'ball',c,[0,2.72,0],[.5,.62,.36],{});
    kit.mesh(g,'can',0xf7d9c6,[0,3.3,0],[.13,.3,.13],{});kit.mesh(g,'ball',brass,[0,3.5,0],[.16,.1,.16],{kind:'gloss'});
    for(let k=0;k<14;k++){const a=k/14*TAU;kit.mesh(g,'bead',0xfff3c4,[cos(a)*1.0,1.05,sin(a)*1.0],.06,{kind:'glow'})}
    kit.mesh(g,new T.TorusGeometry(.36,.045,6,20).rotateX(PI/2),0xfff3c4,[0,2.42,0],1,{kind:'glow'})
   };
   [[-7.7,-1.4,0xff4f9d,1.05],[7.7,-1.4,0x16b5c9,1.05],[-9.7,-4.6,0x7a48ff,1.25],[9.7,-4.6,0xff9d2e,1.25],[-8.7,2.1,0x25b56a,1.1],[8.7,2.1,0xb23cff,1.1]].forEach(a=>form(...a));
   // The great sewing machine behind the stage, edged in neon tube.
   const dark=0x3a1f78,rig=kit.group(set,0,-1.75,-1.35),neon=(x,y,z,w,h,d,c)=>kit.mesh(rig,'box',c,[x,y,z],[w,h,d],{kind:'glow'});rig.scale.setScalar(.62);
   kit.mesh(rig,kit.slab(8.6,.9,2.2,.4),dark,[0,-2.1,-8],1,{});kit.mesh(rig,kit.slab(1.7,4,1.6,.5),dark,[3.1,.1,-8],1,{});
   kit.mesh(rig,kit.slab(7.6,1.35,1.5,.6),dark,[0,1.9,-8],1,{});kit.mesh(rig,kit.slab(1.35,2,1.3,.4),dark,[-3,.6,-8],1,{});
   kit.mesh(rig,'can',0xdfe8ff,[-3,-.9,-7.6],[.07,1.5,.07],{kind:'gloss'});kit.mesh(rig,'can',0xff288e,[4.35,1.6,-8],[1.05,.35,1.05],{rz:PI/2});
   neon(0,2.62,-7.2,7,.07,.07,0xff64c8);neon(0,1.22,-7.2,4.4,.07,.07,0x5bffe4);neon(0,-1.7,-6.88,8,.07,.07,0xff64c8);neon(2.22,-.2,-7.18,.07,2.7,.07,0x5bffe4);neon(3.98,.2,-7.18,.07,3.6,.07,0xff64c8);
   kit.merge(set);
   // Workshop floor far below: herringbone boards and pools of lamplight.
   const low=kit.painted(root,40,26,c=>{
    c.fillStyle='#1b0f45';c.fillRect(-20,-13,40,26);
    for(let j=-14;j<15;j++)for(let i=-22;i<23;i++){c.save();c.translate(i*.95+(j%2)*.47,j);c.rotate((i+j)%2?.78:-.78);c.fillStyle=(i+j)%2?'#251457':'#20114c';c.fillRect(-.7,-.2,1.4,.4);c.restore()}
    for(const [x,z,r,col] of [[-8,-2,6,'255,70,170'],[8,-2,6,'40,210,255'],[0,8,8,'150,80,255'],[-9,5,5,'255,190,80'],[9,5,5,'255,80,160']]){const g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,'rgba('+col+',.34)');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(-20,-13,40,26)}
   },{y:-2.75,glow:true});
   // City lights through the back windows, two depths of bokeh.
   const lights=kit.batch(root,'bead',70,{kind:'glow',opacity:.75});
   lights.begin();for(let k=0;k<70;k++){const r=.06+.16*hash(k*3);lights.put([0xff7ad1,0xffd27a,0x7ad8ff,0xb18cff][k%4],(hash(k)-.5)*46,-1+hash(k*7)*8,-13-hash(k*11)*10,r)}lights.end();
   // The cloth itself.
   const cells=new Float32Array(COLS*ROWS*4).fill(-1),data=new T.DataTexture(cells,COLS,ROWS,T.RGBAFormat,T.FloatType);data.needsUpdate=true;
   const dyes=F.games[58].dyes;
   const uniforms={data:{value:data},dye:{value:dyes.map(c=>new T.Color(c))},t:{value:0},mine:{value:-1},late:{value:0},beat:{value:0},calm:{value:1},rip:{value:Array.from({length:6},()=>new T.Vector4(0,0,9,0))}};
   const cloth=new T.Mesh(new T.PlaneGeometry(COLS*PITCH,ROWS*PITCH,80,60).rotateX(-PI/2),new T.ShaderMaterial({uniforms,vertexShader:clothVertex,fragmentShader:clothPixel}));
   cloth.position.y=.02;cloth.frustumCulled=false;root.add(cloth);
   const shade=new T.Mesh(kit.geo.plane,new T.ShadowMaterial({color:0x0b0428,opacity:.42,depthWrite:false}));shade.scale.set(COLS*PITCH,1,ROWS*PITCH);shade.position.y=.05;shade.receiveShadow=true;shade.renderOrder=1;root.add(shade);
   const rail=[];for(const [x,z,w,d] of [[0,-3.86,10.0,.07],[0,3.86,10.0,.07],[-4.98,0,.07,7.7],[4.98,0,.07,7.7]]){const m=kit.mesh(root,'box',new T.MeshBasicMaterial({color:0xffffff}),[x,.01,z],[w,.09,d]);rail.push(m)}
   // Two follow spots: open cones that swing across the room.
   const beam=()=>{const m=new T.Mesh(new T.CylinderGeometry(.12,1.5,9,24,1,true).translate(0,-4.5,0),new T.MeshBasicMaterial({color:0xff8be0,transparent:true,opacity:.055,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));root.add(m);return m};
   const beams=[beam(),beam()];beams[0].position.set(-6.4,8.4,-4.6);beams[1].position.set(6.4,8.4,-4.6);
   // Moving pieces.
   const flap=kit.batch(root,'box',150,{kind:'glow',cast:true}),thread=kit.batch(root,'box',200,{kind:'glow'}),steel=kit.batch(root,'cone',14,{kind:'gloss'}),spool=kit.batch(root,'can',40,{kind:'toon'});
   const crown=new T.Mesh((()=>{const g=new T.CylinderGeometry(.3,.23,.2,20,1,true),P=g.attributes.position;for(let i=0;i<P.count;i++)if(P.getY(i)>0&&i%4<2&&i%2===0)P.setY(i,.27);return g})(),new T.MeshToonMaterial({color:ink.gold,gradientMap:kit.ramp,side:T.DoubleSide,emissive:0x8a5a00}));root.add(crown);
   return {cells,data,uniforms,rail,beams,flap,thread,steel,spool,crown,tint:new T.Color(0xb48cff),goal:new T.Color()}
  },
  camera(w,ctx){
   const t=ctx.t,late=ctx.still?0:ease.inOut(clamp((t-24.6)/1.2)),start=ctx.still?0:1-ease.out(clamp(t/1.6));
   return {tilt:53+(ctx.tall?14:0)-4*late+5*start,zoom:1+.03*late-.05*start,tight:.1*(1-late),lead:.24}
  },
  enter(w,ctx){ctx.memo('cloth',()=>({last:null,flaps:[],rip:[],ripAt:0,zips:[],lost:0,lostAt:0,run:0}))},
  press(w,ctx){
   const p=w.b[ctx.me];
   ctx.cast.squash(ctx.me,.75);ctx.cam.punch(-.018);ctx.fx.ring({x:p.x,z:p.z,r:.8,from:.95,color:F.games[58].dyes[ctx.me],life:.16,width:.3});
   ctx.sound('58zip',{i:ctx.me,vol:.9});return false
  },
  watch(w,ctx){
   const m=ctx.memo('cloth',()=>({last:null,flaps:[],rip:[],ripAt:0,zips:[],lost:0,lostAt:0,run:0})),{fx,cam,cast,t}=ctx,{cells,data}=ctx.set,cloth=w.play.cloth,dyes=F.games[58].dyes;
   if(!cloth)return;
   if(!m.last){
    m.last=cloth.slice();cloth.forEach((o,j)=>{cells[j*4]=o;cells[j*4+1]=-1;cells[j*4+2]=-9;cells[j*4+3]=0});data.needsUpdate=true
   }
   const ripple=(x,z,n)=>{m.rip[m.ripAt=(m.ripAt+1)%6]={x,z,at:ctx.time,n}};
   let changed=false;
   for(let j=0;j<cloth.length;j++){
    const o=cloth[j],was=m.last[j];if(o===was)continue;
    m.last[j]=o;changed=true;
    cells[j*4]=o;cells[j*4+1]=was;cells[j*4+2]=t;cells[j*4+3]=was>=0&&o>=0?1:0;
    if(o<0)continue;
    const x=(j%COLS-(COLS-1)/2)*PITCH,z=(floor(j/COLS)-(ROWS-1)/2)*PITCH,p=w.b[o],z0=m.zips[o],zipping=t-p.zip<.42;
    if(was>=0){
     if(!ctx.still&&m.flaps.length<48){
      // The snap runs away from the needle, across the grain of the zip.
      const dx=zipping?p.needleX:p.dx||0,dz=zipping?p.needleZ:p.dz||1,d=abs((x-p.x)*dz-(z-p.z)*dx);
      m.flaps.push({x,z,from:dyes[was],to:dyes[o],at:t+min(.09,d*.085),along:abs(dx)>abs(dz),sign:abs(dx)>abs(dz)?Math.sign(dx):Math.sign(dz)||1,big:zipping?1:.55,o})
     }
     if(z0&&zipping){z0.n++;z0.x+=x;z0.z+=z}
     if(was===ctx.me){m.lost++;m.lostAt=t;m.by=o}
     if(!zipping)ctx.sound('58snap',{x,i:[o,was],vol:.3,pitch:1.25,gap:.07})
    }else if(o===ctx.me||ctx.me<0){
     // Freshly dyed: notes climb while the run is unbroken.
     if(o===ctx.me){m.run=t-m.runAt<.5?m.run+1:0;m.runAt=t}
     ctx.sound('58dye',{x,i:o,vol:ctx.me<0?.45:.8,pitch:step(ctx.me<0?j%6:m.run%11),gap:.075})
    }
   }
   if(changed)data.needsUpdate=true;
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    if(ctx.edge('zip'+i,p.zip)&&ctx.fresh(p.zip,.35)){
     m.zips[i]={n:0,x:0,z:0,at:p.zip};
     if(i!==ctx.me)ctx.sound('58zip',{x:p.x,i,vol:.6});
     fx.dust(p.threadX,p.threadZ,6,0xffffff,p.needleX,p.needleZ);ripple(p.threadX,p.threadZ,.7);
     if(i===ctx.me)cam.kick(p.needleX,p.needleZ,.08)
    }
    const z0=m.zips[i];
    if(z0&&!z0.done&&t-z0.at>.31){
     z0.done=true;
     // Contact. The needle bites, the body snaps back, the cloth jumps.
     const mine=i===ctx.me,n=z0.n,x=p.x,z=p.z;
     cast.squash(i,.6);cast.lean(i,-p.needleX,-p.needleZ,.55);ripple(x,z,.8+min(1,n*.09));
     fx.ring({x,z,r:1.1+.07*n,color:dyes[i],life:.3,width:.34});
     ctx.sound('58stop',{x,i,vol:.7});
     if(n){
      fx.hitStop(i,min(.09,.035+n*.006));
      ctx.sound('58snap',{x,i,vol:.6+min(.5,n*.06),pitch:1.08-min(.3,n*.025)});
      fx.burst({x,z,y:.25,n:min(18,5+n),color:[dyes[i],0xffffff,dyes[i]],speed:4.2,up:4,dir:[p.needleX,p.needleZ],spread:1.1,size:.11,life:.6,shape:'strip',spin:16});
      if(mine||ctx.me<0){cam.shake(min(.34,.07+n*.024)*(mine?1:.6));cam.kick(p.needleX,p.needleZ,mine?.13:.05)}
      if(mine){cam.punch(min(.05,.012+n*.004));ctx.buzz(n>5?'heavy':'hit',i)}
      if(mine&&n>=3)fx.pop({x,z,y:1.7,text:'STOLE '+n+(n>=9?'!':''),color:n>=9?ink.gold:ink.white,size:.44+min(.14,n*.011),life:.9});
      else if(ctx.me<0&&n>=6)fx.pop({x,z,y:1.6,text:'+'+n,color:n>=10?ink.gold:ink.white,size:.46+min(.12,n*.01),life:.7})
     }
    }
   }
   // Being robbed is one clear sentence, not a stream of minus signs.
   if(m.lost&&t-m.lostAt>.16){
    const p=w.b[ctx.me];
    if(p&&m.lost>=3&&!(t-p.zip<1.1)){ctx.sound('58lost',{i:ctx.me});ctx.buzz('soft',ctx.me);fx.pop({x:p.x,z:p.z,y:1.5,text:'−'+m.lost,color:0xff7d95,size:.42,life:.7,rise:-.35})}
    m.lost=0
   }
   // Who leads? The rails, the lamps and one crown say it for everybody.
   let best=0,lead=-1;for(const [i,p] of w.b.entries())if(!p.left){const s=p.score||0;if(s>best){best=s;lead=i}else if(s===best)lead=-1}
   if(best<6)lead=-1;
   if(lead>=0&&m.lead!==lead&&t-(m.leadAt??-9)>.5){
    if(m.lead!==undefined&&ctx.edge('lead',lead)){const p=w.b[lead];ctx.sound('bell',{x:p.x,i:lead,vol:lead===ctx.me||ctx.me<0?.6:.3});fx.ring({x:p.x,z:p.z,r:1.5,color:ink.gold,life:.4,width:.24})}
    else ctx.edge('lead',lead);
    m.lead=lead;m.leadAt=t
   }
   const left=30-t,sec=Math.ceil(left);
   if(ctx.edge('sec',sec)&&sec<=5&&sec>0){
    ctx.sound('58clock',{pitch:1+(5-sec)*.09,vol:.75});cam.punch(.022);
    fx.pop({x:cam.state.x,z:-2.9,y:1.3,text:String(sec),color:sec<=2?0xff6f8f:ink.gold,size:ctx.tall?.9:1.05,life:.72,rise:.12})
   }
   if(ctx.edge('last',t>=25)&&t>=25){fx.flash(0xff9be6,.14,.2);ripple(0,0,1.4);ctx.sound('whoosh',{pitch:.7,vol:.8})}
   if(ctx.edge('closed',!!w.play.closed)&&w.play.closed){
    ctx.sound('58bell');fx.flash(0xffffff,.22,.25);cam.punch(.05);cam.shake(.3);ripple(0,0,2);
    if(lead>=0){const p=w.b[lead];fx.confetti(p.x,p.z,34,1);cast.hop(lead,.8)}
   }
  },
  scored:()=>false,
  pose(w,p,i,a,ctx){
   const t=ctx.t,age=t-p.zip,s=a.size;
   if(ctx.still)return;
   if(age>=0&&age<.31){
    const dive=clamp((age-.045)/.05)*clamp((.31-age)/.05),dip=clamp(age/.03)*(1-clamp((age-.04)/.03)),yaw=atan2(p.needleX,p.needleZ);
    a.body.rotation.y+=S.turn(a.body.rotation.y,yaw)*max(dive,dip);
    // Crouch for one beat, then thread-thin along the line of travel.
    a.body.scale.set(s*(1+.22*dip-.36*dive),s*(1-.4*dip-.3*dive),s*(1+.15*dip+.85*dive));
    a.lean.position.y+=s*.42*dive;a.lean.rotation.set(0,0,0);a.body.rotation.x+=.34*dive;
    a.model.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*1.5*dive)
   }else{
    // Springy stride: the body stretches at the top of every step.
    const speed=hypot(p.vx,p.vz);
    if(speed>.6){const b=abs(sin(a.step)),k=min(1,speed/4.6);a.lean.position.y+=.09*b*k*s*2;a.lean.scale.multiply({x:1-.06*b*k+.05*k,y:1+.13*b*k-.07*k,z:1-.06*b*k+.05*k})}
    if(age>=.31&&age<.62){const u=(age-.31)/.31;a.body.rotation.x-=.42*sin(PI*u)*(1-u)}
   }
   if(w.play.closed){const u=t*2.4+i;a.lean.position.y+=.22*abs(sin(u*2.2))*(i===ctx.memo('cloth').lead?1.6:.4)}
  },
  draw(w,ctx,set){
   const t=ctx.t,m=ctx.memo('cloth'),U=set.uniforms,dyes=F.games[58].dyes,late=clamp((t-24.8)/.4)*(w.play.closed?0:1);
   U.t.value=t;U.mine.value=ctx.me;U.calm.value=ctx.still?0:1;U.late.value=ctx.still?late*.3:late;U.beat.value=ctx.still?0:(1-(t%1))**3;
   for(let k=0;k<6;k++){const r=m.rip?.[k];r?U.rip.value[k].set(r.x,r.z,min(9,ctx.time-r.at),r.n):U.rip.value[k].set(0,0,9,0)}
   set.goal.setHex(m.lead>=0?dyes[m.lead]:0xb48cff);set.tint.lerp(set.goal,1-Math.exp(-ctx.dt*5));
   for(const r of set.rail)r.material.color.copy(set.tint).multiplyScalar(1+(ctx.still?0:late*.8*(1-(t%1))));
   for(const [k,b] of set.beams.entries()){
    const s=k?-1:1,v=ctx.still?0:1,f=1+late*2.2;
    b.rotation.set(-.62+.12*sin(ctx.time*.5*f+k*2)*v,0,s*(.62+.26*sin(ctx.time*.43*f+k)*v));b.material.color.copy(set.tint);b.material.opacity=.05+.035*late
   }
   for(const k of ['flap','thread','steel','spool'])set[k].begin();
   for(let k=m.flaps.length-1;k>=0;k--){
    const f=m.flaps[k],u=(t-f.at)/(.2+.08*f.big);
    if(u>=1){m.flaps.splice(k,1);if(f.big===1&&(k%3)===0)ctx.fx.dust(f.x,f.z,1,f.to);continue}
    const v=clamp(u),turn=PI*(v<.8?ease.out(v/.8)*1.06:lerp(1.06,1,(v-.8)/.2)),y=.06+sin(PI*v)*.52*f.big-.07*clamp((v-.9)*10),q=turn*f.sign,w1=.56;
    const nx=f.along?-sin(-q):0,ny=cos(q),nz=f.along?0:sin(q),roll=f.along?-q:0,pitch=f.along?0:q;
    set.flap.put(f.from,f.x+nx*.02,y+ny*.02,f.z+nz*.02,w1,.03,w1,0,roll,pitch);
    set.flap.put(f.to,f.x-nx*.02,y-ny*.02,f.z-nz*.02,w1,.03,w1,0,roll,pitch);
    set.flap.put(0xffffff,f.x,y,f.z,w1+.06,.014,w1+.06,0,roll,pitch)
   }
   for(const [i,p] of w.b.entries()){
    const o=ctx.cast.seats[i];if(p.left||!o?.base.visible)continue;
    const s=o.size,tint=dyes[i],age=t-p.zip;
    // Bobbin under the feet: the owner's dye, always at the owner.
    const y=.07;
    set.spool.put(0x150a33,o.x,y,o.z,s*1.12,.03,s*.98);set.spool.put(tint,o.x,y+.022,o.z,s*1.02,.03,s*.88);
    set.spool.put(0xffffff,o.x,y+.036,o.z,s*.7,.02,s*.6);
    if(age>=0&&age<1.15){
     // The rules slide a zip along the hem of the floor. So does its thread.
     const L=reach(min(age,.3)),yaw=atan2(p.needleX,p.needleZ),at=d=>[clamp(p.threadX+p.needleX*d,-4.65,4.65),clamp(p.threadZ+p.needleZ*d,-3.4,3.4)],gone=clamp((age-.45)/.7),n=max(1,round(L/.34));
     // Running stitch: bright dashes dip in and out of the cloth.
     for(let k=0;k<n;k++){
      const u=(k+.5)/n;if(u<gone)continue;
      const [x0,z0]=at(L*(u-.36/n)),[x1,z1]=at(L*(u+.36/n)),len=hypot(x1-x0,z1-z0);if(len<.04)continue;
      const x=(x0+x1)/2,z=(z0+z1)/2,way=atan2(x1-x0,z1-z0),wob=ctx.still?0:.05*sin(k*2.6+t*30)*(1-clamp(age/.5)),glow=1-gone;
      set.thread.put(tint,x-p.needleZ*wob,.085,z+p.needleX*wob,.17*glow+.03,.02,len+.03,way);
      set.thread.put(0xffffff,x-p.needleZ*wob,.1,z+p.needleX*wob,.085*glow+.02,.025,len,way)
     }
     if(age<.31&&!ctx.still){
      const out=s*1.5+.25;
      set.steel.put(0xf4f8ff,o.x+p.needleX*out,s*.95,o.z+p.needleZ*out,.085,1.05,.085,yaw,0,PI/2);
      ctx.fx.trail(i,o.x,s*.7,o.z,tint,s*.62,.24)
     }
    }
   }
   for(const k of ['flap','thread','steel','spool'])set[k].end();
   const L=ctx.cast.seats[m.lead];set.crown.visible=!!L?.base.visible&&m.lead>=0;
   set.crown.owner=m.lead;if(set.crown.visible){const s=L.size;set.crown.position.set(L.x,L.y+L.lean.position.y+s*2.75+(ctx.still?0:.05*sin(ctx.time*4)),L.z);set.crown.scale.setScalar(s*1.9);set.crown.rotation.y=ctx.still?0:ctx.time*1.4;set.crown.rotation.x=ctx.tall?-.6:-.3}
  }
 });

 // ---- 59 Ghost Freight ----------------------------------------------
 // A moonlit junction in the fog. Three open carriages wait at the ends
 // of three lines. Nobody knows who holds which ticket until the ghost
 // engine slams into one of them. Until then this view may only show that
 // a rival is ready, and never where the hidden train is.
 A.define('59chug',(t,p,v,n)=>{A.hiss(t,{f:520*p,to:190,q:.8,len:.1,vol:.2*v,pan:n});A.tone(t,{f:74*p,to:44,len:.13,vol:.2*v,type:'triangle',pan:n})});
 A.define('59rumble',(t,p,v)=>{A.hiss(t,{f:130*p,to:70,q:.5,len:.55,vol:.34*v,type:'lowpass'});A.tone(t,{f:52*p,to:41,len:.5,vol:.16*v})});
 // Steam whistle: three beating pipes, a bend up, then a sigh.
 A.define('59whistle',(t,p,v,n)=>{for(const [f,k] of [[466,1],[554,.8],[698,.6]]){A.tone(t,{f:f*.86*p,to:f*p,len:.12,vol:.07*v*k,type:'triangle',pan:n});A.tone(t,{f:f*p,to:f*.93*p,len:.5,vol:.075*v*k,type:'triangle',at:.1,pan:n});A.tone(t,{f:f*1.007*p,to:f*.92*p,len:.46,vol:.04*v*k,at:.1,pan:n})}A.hiss(t,{f:2600,to:1500,q:2,len:.5,vol:.07*v,pan:n})});
 A.define('59switch',(t,p,v,n)=>{A.hiss(t,{f:4600,to:1700,q:1.5,len:.05,vol:.26*v,pan:n});for(const f of [1210,1830,2710])A.tone(t,{f:f*p,to:f*.985*p,len:.24,vol:.05*v,pan:n});A.tone(t,{f:230*p,to:80,len:.12,vol:.22*v,at:.03,pan:n});for(let k=0;k<4;k++)A.hiss(t,{f:6500,to:4200,q:3,len:.03,vol:.07*v,at:.05+k*.028,pan:n})});
 A.define('59punch',(t,p,v,n)=>{A.hiss(t,{f:3600,to:1500,q:1,len:.028,vol:.22*v,pan:n});A.tone(t,{f:392*p,to:587*p,len:.09,vol:.11*v,type:'triangle',at:.012,pan:n});A.tone(t,{f:1175*p,len:.12,vol:.05*v,at:.05,pan:n})});
 A.define('59star',(t,p,v,n)=>[0,5,9,12,17].forEach((k,i)=>A.tone(t,{f:587*p*2**(k/12),len:.2,vol:.07*v,type:'triangle',at:i*.04,pan:n})));
 A.define('59gate',(t,p,v)=>{A.hiss(t,{f:2600,to:300,q:.6,len:.11,vol:.24*v});A.tone(t,{f:150*p,to:52,len:.2,vol:.27*v});A.tone(t,{f:311*p,to:294*p,len:.32,vol:.05*v,type:'triangle',at:.06})});
 A.define('59couple',(t,p,v,n)=>{A.hiss(t,{f:3400,to:240,q:.4,len:.34,vol:.36*v,type:'lowpass',pan:n});A.tone(t,{f:138*p,to:34,len:.42,vol:.42*v,pan:n});for(const f of [830,1246,2090])A.tone(t,{f:f*p,to:f*.97*p,len:.42,vol:.045*v,pan:n});A.hiss(t,{f:5200,to:2200,q:.7,len:.5,vol:.1*v,at:.07,pan:n})});
 A.define('59aboard',(t,p,v)=>[0,4,7,12,16,19].forEach((k,i)=>A.tone(t,{f:392*p*2**(k/12),len:.3,vol:.085*v,type:'triangle',at:i*.052})));
 A.define('59miss',(t,p,v,n)=>{[0,-1,-3,-8].forEach((k,i)=>A.tone(t,{f:311*p*2**(k/12),to:290*p*2**(k/12),len:.17,vol:.1*v,type:'triangle',at:i*.105,pan:n}));A.hiss(t,{f:1400,to:260,q:.8,len:.45,vol:.13*v,pan:n})});
 A.define('59boo',(t,p,v)=>{A.tone(t,{f:330*p,to:494*p,len:.3,vol:.05*v});A.tone(t,{f:494*p,to:294*p,len:.4,vol:.05*v,at:.28})});

 const LANE=[0xff386a,0x9a6bff,0x2aa8ff],G=()=>F.games[59],DECK=.13;
 // The route as one smooth line, so cars follow each other's wheels.
 function line59(a){
  const y=G().yard,path=G().route(a),pts=[{x:y.track[path[0]],z:-7.4,s:0,u:-1}];
  const add=(x,z,u)=>{const q=pts.at(-1),s=q.s+hypot(x-q.x,z-q.z);if(s>q.s+1e-6)pts.push({x,z,s,u})};
  for(let k=0;k<=70;k++){const u=k/14,e=y.engine(path,u);add(e.x,e.z,u)}
  return {path,pts,end:pts.at(-1).s,start:pts.find(q=>q.u===0).s}
 }
 function along(L,s){
  const P=L.pts;let k=1;while(k<P.length-1&&P[k].s<s)k++;
  const a=P[k-1],b=P[k],f=(s-a.s)/(b.s-a.s);
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:atan2(b.x-a.x,b.z-a.z)}
 }
 const arcAt=(L,u)=>{const P=L.pts;let k=1;while(k<P.length-1&&P[k].u<u)k++;const a=P[k-1],b=P[k];return a.s+(b.s-a.s)*clamp((u-a.u)/(b.u-a.u))};
 const NOSE=.8,IMPACT=.17;

 S.add(59,{
  look:{sky:[0x0a1140,0x2d3f8f,0x7d6bb8],horizon:.42,sun:[.77,.8,.0],glow:0xcfe4ff,light:0xe4ecff,fill:0xb9c6ff,ground:0x3d3a86,ambient:1.5,power:2.0,key:[5,10,3],rim:0x54ffe0,rimPower:1.9,bounds:[7,7]},
  bounds:{x:4.9,z:4.4,top:1.2},tilt:47,follow:false,marker:true,shadows:true,dust:0xc9d2ff,hitColor:0x8ffff0,vignette:.42,
  build(root,kit){
   const {T}=kit,set=kit.group(root),y=G().yard,X=y.track,stone=0x4a4a8c,stone2=0x5c5aa3,moss=0x265a68;
   const ground=kit.painted(root,34,34,c=>{
    c.fillStyle='#20265c';c.fillRect(-17,-17,34,34);
    for(let k=0;k<900;k++){c.fillStyle=['#262d68','#1b2152','#2b3474','#1f3a66'][k%4];c.beginPath();c.ellipse((hash(k)-.5)*34,(hash(k*3)-.5)*34,.1+.3*hash(k*7),.05+.12*hash(k*5),hash(k)*3,0,TAU);c.fill()}
    // Ballast shoulders under the yard and warm spill from the platforms.
    c.fillStyle='#2c2f63';c.beginPath();c.roundRect?.(-4.9,-4.6,9.8,5.4,.5);c.fill();
    for(let k=0;k<700;k++){c.fillStyle=k%3?'#3a3c78':'#23264f';c.fillRect((hash(k*11)-.5)*9.6,-4.5+hash(k*17)*5.2,.07,.05)}
    for(const [x,z,r,col,a] of [[-7.6,.5,4,'255,180,90',.3],[7.6,.5,4,'255,180,90',.3],[0,6,7,'255,150,120',.16],[0,-6,9,'140,190,255',.2]]){const g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(-17,-17,34,34)}
    // The pond carries the moon that a high camera cannot see.
    const g=c.createLinearGradient(0,6,0,12);g.addColorStop(0,'#27408f');g.addColorStop(1,'#141f5c');c.fillStyle='#151b4c';c.beginPath();c.ellipse(0,9,5.7,3,0,0,TAU);c.fill();c.fillStyle=g;c.beginPath();c.ellipse(0,9.08,5.5,2.85,0,0,TAU);c.fill();
    c.fillStyle='rgba(255,246,216,.07)';c.beginPath();c.ellipse(-.4,9,2.1,1.75,0,0,TAU);c.fill();c.fillStyle='#6f7ab4';for(let k=-7;k<8;k++){const w=1.35*Math.sqrt(1-(k/7.6)**2);c.fillRect(-.4-w+.12*sin(k*2.1),9+k*.17,w*2,.12)}
    c.fillStyle='rgba(190,220,255,.3)';for(let k=0;k<26;k++)c.fillRect((hash(k)-.5)*9-.4,7+hash(k*3)*4,.4+hash(k*7)*.7,.035)
   },{y:-.02});
   // Retaining wall with three tunnels.
   const arch=(x)=>{
    kit.mesh(set,'can',0x080720,[x,.52,-4.33],[.74,.02,.86],{kind:'glow',rx:PI/2});kit.mesh(set,'box',0x080720,[x,.26,-4.33],[1.48,.56,.02],{kind:'glow'});
    for(let k=0;k<11;k++){const a=PI*k/10,cx=x-cos(a)*.88,cy=.54+sin(a)*1.0;kit.mesh(set,kit.slab(.3,.3,.36,.06),k===5?ink.gold:k%2?0x8482cf:0x716fbc,[cx,cy,-4.24],1,{rz:PI/2-a})}
    for(const s of [-1,1])kit.mesh(set,kit.slab(.32,.62,.38,.06),0x7a78c6,[x+s*.88,.26,-4.24],1,{})
   };
   for(const [cx,w] of [[-5.9,3.9],[-1.57,1.62],[1.57,1.62],[5.9,3.9]])for(let j=0;j<4;j++){const n=round(w/.8);for(let i=0;i<n;i++)kit.mesh(set,'box',hash(i*7+j*3+cx)>.5?stone:stone2,[cx-w/2+(i+.5)*w/n,.2+j*.45,-4.75],[w/n-.035,.425,.7],{cast:true})}
   for(const x of X){arch(x);for(let i=0;i<3;i++)kit.mesh(set,kit.slab(.62,.34,.7,.07),i%2?stone:stone2,[x+(i-1)*.64,1.72,-4.75],1,{})}
   kit.mesh(set,kit.slab(15.8,.2,1.1,.1),0x6f6bbd,[0,2.0,-4.72],1,{cast:true});
   kit.mesh(set,kit.slab(19,2,7,.8),moss,[0,1.02,-8.5],1,{});
   // Graveyard and crooked trees on the bank, a clock tower on the right.
   for(let k=0;k<13;k++){const x=-8+k*1.35+hash(k)*.5,z=-6-hash(k*5)*2.2,c=k%2?0x8e93cf:0x7378b8;kit.mesh(set,kit.slab(.44,.62,.16,.05),c,[x,2.3,z],1,{rz:(hash(k*9)-.5)*.35,cast:true});kit.mesh(set,'can',c,[x-(hash(k*9)-.5)*.2,2.6,z],[.22,.16,.22],{rx:PI/2})}
   const tree=(x,z,s,b)=>{const limb=(px,py,pz,len,r,a,lean)=>{const g=kit.group(set,px,py,pz);g.rotation.z=a;g.rotation.x=lean;kit.mesh(g,new T.CylinderGeometry(r*.55,r,len,7),0x191848,[0,len/2,0],1,{cast:true});return [px-sin(a)*len,py+cos(a)*len,pz+sin(lean)*len*.5]};
    const t=limb(x,b,z,1.6*s,.2*s,.12*(x>0?-1:1),0);for(const [a,l] of [[.7,1.1],[-.65,1.25],[.15,1.1],[1.25,.7],[-1.2,.65]]){const q=limb(...t,l*s,.1*s,a,.15);limb(...q,.55*s,.05*s,a+.6,0);limb(...q,.5*s,.05*s,a-.5,0)}};
   tree(-6.6,-3.2,1.15,0);tree(6.9,-2.6,1.05,0);tree(-9.4,1.4,1.4,0);tree(9.6,2,1.3,0);tree(-4.7,-7,1.1,2);tree(1.7,-7.6,1.2,2);
   const tw=kit.group(set,5.2,2,-7.2);kit.mesh(tw,kit.slab(1.3,2.6,1.3,.12),0x3b3a80,[0,1.2,0],1,{cast:true});kit.mesh(tw,new T.ConeGeometry(1.15,1.5,4).rotateY(PI/4),0x5d3aa0,[0,3.2,0],1,{});kit.mesh(tw,'can',0xffedb0,[0,1.9,.67],[.44,.05,.44],{kind:'glow',rx:PI/2});kit.mesh(tw,'box',0x20164c,[0,2.03,.72],[.06,.3,.02],{kind:'glow'});kit.mesh(tw,'box',0x20164c,[.1,1.9,.72],[.24,.06,.02],{kind:'glow'});
   // Hills, and the moon behind them for the low opening shot.
   for(const [x,z,r,h,c] of [[-13,-19,9,5,0x2b3580],[3,-21,12,5.6,0x28307a],[15,-18,8,4.6,0x313a88],[-4,-15,7,3.4,0x222a6c],[10,-14,6,3.2,0x20276a]])kit.mesh(set,'ball',c,[x,-1,z],[r,h,3],{});
   kit.mesh(set,'can',0xfff6d8,[-6.5,8.6,-30],[4.1,.1,4.1],{kind:'glow',rx:PI/2});for(const [x,yy,r] of [[-7.6,9.6,.8],[-5.4,7.6,1.1],[-6.2,10.8,.5],[-8.4,7.6,.55]])kit.mesh(set,'can',0xe9dcc0,[x,yy,-29.8],[r,.1,r],{kind:'glow',rx:PI/2});
   // Platform lamps in the wings, fence and luggage in the near ground.
   for(const s of [-1,1]){
    for(const z of [-1.9,2.2]){kit.mesh(set,'can',0x15123c,[s*5.55,.9,z],[.05,1.8,.05],{cast:true});kit.mesh(set,'box',0x15123c,[s*5.4,1.8,z],[.4,.05,.05],{});kit.mesh(set,'cone',0x15123c,[s*5.25,1.72,z],[.24,.18,.24],{});kit.mesh(set,'bead',0xffd98a,[s*5.25,1.58,z],.13,{kind:'glow'})}
    for(let k=0;k<9;k++)kit.mesh(set,'cone',0x262a6e,[s*(5.6+k*.42),.36,3.7+.02*k],[.07,.8,.07],{});kit.mesh(set,'box',0x262a6e,[s*7.3,.42,3.75],[3.9,.06,.06],{});kit.mesh(set,'box',0x262a6e,[s*7.3,.18,3.75],[3.9,.06,.06],{})
   }
   const bag=(x,z,c,w,h,r)=>{kit.mesh(set,kit.slab(w,h,.5,.1),c,[x,h/2-.3,z],1,{ry:r});kit.mesh(set,'box',ink.gold,[x,h/2-.3,z],[w*.9,.07,.53],{ry:r})};
   bag(-5.8,5.2,0xb2475a,1,.7,.3);bag(-5.6,5.9,0x8a5bd0,.8,.55,-.2);bag(5.8,5.3,0x2e8a96,1.05,.75,-.25);
   // The waiting concourse with a yellow safety line.
   kit.mesh(set,kit.slab(10.2,.34,1.72,.12),0x6b4470,[0,-.06,4.32],1,{});for(let k=0;k<17;k++)kit.mesh(set,kit.slab(.55,.03,1.5,.04),k%2?0xa87482:0x9a6879,[(k-8)*.59,.115,4.36],1,{});
   kit.mesh(set,'box',ink.gold,[0,.13,3.6],[9.9,.015,.09],{kind:'glow'});
   // Reeds and lily pads round the moonlit pond on tall screens.
   for(let k=0;k<22;k++){const a=k/22*TAU,x=cos(a)*(5.6+hash(k)*.5),z=9+sin(a)*(2.9+hash(k*3)*.3);kit.mesh(set,'ball',k%2?0x2a4a8a:0x26608a,[x,-.1,z],[.45+hash(k)*.4,.3,.34],{});if(k%3===0&&z>8.2)for(let j=0;j<4;j++){kit.mesh(set,'can',0x5aa39a,[x+j*.13,.35,z-.1*j],[.025,.9+.2*hash(k+j),.025],{rz:(hash(k*j)-.5)*.3});kit.mesh(set,'capsule',0x7a4a6a,[x+j*.13,.85,z-.1*j],[.1,.16,.1],{})}}
   for(let k=0;k<7;k++){const x=(hash(k*5)-.5)*8,z=8+hash(k*9)*2.6;kit.mesh(set,'can',0x23706f,[x,.0,z],[.34,.03,.3],{});if(k%2)kit.mesh(set,'ball',0xb98ac8,[x,.08,z],[.13,.1,.13],{kind:'glow'})}
   kit.merge(set);
   // Yard: bed, sleepers and rails. Redrawn only when the points change.
   const bed=kit.batch(root,'box',170),rails=kit.batch(root,'box',330,{kind:'glow'}),arrows=kit.batch(root,'box',110,{kind:'glow'});
   rails.mesh.renderOrder=2;arrows.mesh.renderOrder=3;
   // One open carriage per lane. Its rim is the colour of its button.
   const cars=X.map((x,i)=>{
    const g=kit.group(root,x,0,0),b=kit.group(g),wood=[0x7a4a6a,0x6a55a0,0x4a6aa6][i];
    kit.mesh(b,kit.slab(2.8,.16,2.66,.14),0x2a1f58,[0,.0,2.02],1,{cast:true});
    for(let k=0;k<9;k++)kit.mesh(b,kit.slab(2.56,.05,.255,.04),k%2?wood:new T.Color(wood).multiplyScalar(1.16).getHex(),[0,.1,.9+k*.28],1,{cast:true});
    for(const s of [-1,1]){for(const z of [1.1,2.9])kit.mesh(b,'can',0x9fb0ea,[s*1.36,-.02,z],[.24,.1,.24],{rz:PI/2,cast:true});kit.mesh(b,'box',0x2a1f58,[s*1.32,.32,.8],[.09,.5,.09],{cast:true})}
    kit.mesh(b,'can',ink.gold,[0,.06,.62],[.13,.22,.13],{rx:PI/2,cast:true});kit.mesh(b,'can',0xc9d4ff,[0,.06,.52],[.22,.05,.22],{rx:PI/2,cast:true});
    kit.merge(b);
    const rim=new T.MeshBasicMaterial({color:LANE[i]}),frame=kit.group(g);
    for(const [px,pz,w,d] of [[0,.7,2.82,.09],[0,3.33,2.82,.09],[-1.4,2.02,.09,2.72],[1.4,2.02,.09,2.72]])kit.mesh(frame,'box',0xffffff,[px,.14,pz],[w,.07,d],{kind:'glow'});
    for(const s of [-1,1])kit.mesh(frame,'bead',0xffffff,[s*1.32,.62,.8],.13,{kind:'glow'});
    kit.merge(frame);frame.children.forEach(m=>{m.material=rim});
    const pool=kit.mesh(g,'plane',new T.MeshBasicMaterial({map:kit.soft,color:LANE[i],transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending}),[0,.135,2.02],[3.2,1,3.2]);
    return {g,rim,pool,y:new S.Spring(0,3.4,.36),z:new S.Spring(0,3.6,.4),roll:new S.Spring(0,3,.36),lit:0,base:new T.Color(LANE[i])}
   });
   // The engine: a bone-white face on a midnight boiler.
   const loco=kit.group(root),hull=kit.group(loco),night=0x1c2468,teal=0x18b6b4;
   kit.mesh(hull,kit.slab(1.0,.22,1.6,.1),0x141640,[0,.2,-.1],1,{cast:true});
   kit.mesh(hull,'can',0x2b3a94,[0,.58,.12],[.4,.95,.4],{rx:PI/2,cast:true});for(const z of [-.15,.3])kit.mesh(hull,'can',ink.gold,[0,.58,z],[.425,.07,.425],{rx:PI/2,kind:'gloss'});
   kit.mesh(hull,kit.slab(.98,.9,.62,.1),night,[0,.72,-.58],1,{cast:true});kit.mesh(hull,kit.slab(1.2,.14,.82,.1),teal,[0,1.2,-.58],1,{cast:true});
   for(const s of [-1,1]){kit.mesh(hull,'box',0xffc25e,[s*.5,.84,-.58],[.02,.3,.34],{kind:'glow'});for(const z of [-.55,-.02,.42])kit.mesh(hull,'can',0x8fa4e8,[s*.53,.2,z],[.21,.1,.21],{rz:PI/2,kind:'gloss'});kit.mesh(hull,'box',ink.gold,[s*.6,.2,-.06],[.04,.07,1.05],{kind:'gloss'})}
   kit.mesh(hull,'can',night,[0,1.05,.28],[.13,.34,.13],{cast:true});kit.mesh(hull,new T.CylinderGeometry(.27,.15,.22,16),teal,[0,1.28,.28],1,{cast:true});kit.mesh(hull,'can',0x7dffe8,[0,1.4,.28],[.2,.02,.2],{kind:'glow'});kit.mesh(hull,'ball',ink.gold,[0,1.0,-.12],[.15,.13,.15],{kind:'gloss'});
   for(let k=-2;k<=2;k++)kit.mesh(hull,kit.slab(.13,.3,.16,.03),k%2?0xff5a72:0xffe2e6,[k*.17,.14,.82-.05*abs(k)],1,{rx:-.4});
   kit.mesh(hull,'ball',0xf4f6ff,[0,.6,.58],[.42,.43,.2],{cast:true});
   kit.merge(hull);
   const eyes=kit.group(loco,0,.66,.76);for(const s of [-1,1]){kit.mesh(eyes,'bead',0x141033,[s*.155,0,0],[.095,.15,.05],{kind:'glow'});kit.mesh(eyes,'bead',0x7dffe8,[s*.155+.02,.05,.045],[.035,.05,.02],{kind:'glow'})}kit.merge(eyes);
   const mouth=kit.mesh(loco,'bead',0x141033,[0,.42,.76],[.09,.06,.05],{kind:'glow'});
   const lamp=kit.mesh(loco,'bead',0xfff6c4,[0,1.06,.62],.15,{kind:'glow'});
   const wagon=()=>{const g=kit.group(root);kit.mesh(g,kit.slab(.92,.2,.92,.1),0x141640,[0,.2,0],1,{cast:true});kit.mesh(g,kit.slab(.86,.5,.84,.12),night,[0,.52,0],1,{cast:true});kit.mesh(g,'box',teal,[0,.78,0],[.92,.06,.92],{cast:true});for(const x of [-.22,.2])for(const z of [-.2,.2])kit.mesh(g,'ball',0x9bfff0,[x,.84,z],[.24,.22,.24],{kind:'glow'});for(const s of [-1,1])for(const z of [-.26,.26])kit.mesh(g,'can',0x8fa4e8,[s*.48,.18,z],[.19,.1,.19],{rz:PI/2,cast:true});return kit.merge(g)};
   const cargo=[wagon(),wagon()];
   const soft=(color,opacity,add,n=1)=>new T.MeshBasicMaterial({map:kit.soft,color,transparent:true,opacity,depthWrite:false,...add?{blending:T.AdditiveBlending}:{}});
   const beam=new T.Mesh(kit.geo.plane,soft(0xfff0a8,.75,true));beam.renderOrder=4;root.add(beam);
   const mouthGlow=new T.Mesh(new T.PlaneGeometry(1,1),soft(0xffe7a0,0,true));mouthGlow.renderOrder=4;root.add(mouthGlow);
   const mist=kit.batch(root,'plane',60,{kind:'glow'}),bank=kit.batch(root,'plane',60,{kind:'glow'}),wisps=kit.batch(root,'plane',50,{kind:'glow'});
   mist.mesh.material=soft(0xffffff,.2);bank.mesh.material=soft(0xffffff,.8);wisps.mesh.material=soft(0xffffff,.3);bank.mesh.renderOrder=1;mist.mesh.renderOrder=4;wisps.mesh.renderOrder=5;
   const bits=kit.batch(root,'box',90,{kind:'glow'}),bobs=kit.batch(root,'bead',90,{kind:'glow'}),steam=kit.batch(root,'bead',16,{kind:'glow',opacity:.5});
   // Additive black is invisible, so the vertex colours fade the beam out.
   const shaft=new T.CylinderGeometry(.12,.95,3.6,24,6,true),fade=[];for(let k=0,P=shaft.attributes.position;k<P.count;k++){const f=((P.getY(k)+1.8)/3.6)**1.6;fade.push(f,f,f)}
   shaft.setAttribute('color',new T.Float32BufferAttribute(fade,3));
   const cone=new T.Mesh(shaft.translate(0,-1.8,0).rotateX(-PI/2+.2),new T.MeshBasicMaterial({color:0xfff0b8,vertexColors:true,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));cone.position.set(0,1.06,.66);loco.add(cone);
   return {ground,bed,rails,arrows,cars,loco,eyes,mouth,lamp,cargo,beam,mouthGlow,mist,bank,wisps,bits,bobs,steam,cone}
  },
  enter(w,ctx){ctx.memo('yard',()=>({}))},
  // Everything about this instant. `hidden` guards every train clue.
  state(w,ctx){
   const a=w.play,m=ctx.memo('yard',()=>({})),t=ctx.t,y=G().yard;
   if(m.round!==a.round){m.round=a.round;m.line=line59(a);m.hit=null;m.landed=false;m.leap={};m.from=m.now;m.now=null}
   if(a.result&&m.hit==null)m.hit=clamp(t,a.next-1,a.next-.72);
   if(!a.result)m.hit=null;
   const u=y.progress(a,t),hidden=y.dim(a,u),r=a.result?t-m.hit:-1;
   return {a,m,t,u,hidden,r,L:m.line,win:a.result?m.line.path[5]:-1,mine:ctx.me>=0?w.b[ctx.me]?.signal??-1:-1}
  },
  camera(w,ctx){
   const q=this.state(w,ctx),{a,t,u,r}=q,age=t-a.start,tall=ctx.tall,n=w.b.length;
   // Low and wide for the arrival, up for the reading, in for the finish.
   const low=ctx.still?0:1-ease.inOut(clamp((age-.4)/.85)),commit=ctx.still?0:ease.inOut(clamp((u-1)/4)),shut=ctx.still?0:a.result?1-clamp((r-.55)/.4)*.5:ease.out(clamp((t-a.end)/.2));
   const back=lerp(tall?-4.35:ctx.H<500?-3.2:-3.9,-3.0,shut),front=n>6?4.75:4.35;
   return {x:0,tilt:(tall?59:47)-(tall?20:23)*low*(a.round===1?1:.55)-(tall?6:4)*shut,zoom:(1-.05*low)*(1+(tall?.02:.05)*commit)*(1+(tall?.02:.06)*shut),lead:0,
    points:[-1,1].flatMap(s=>[{x:s*(tall?4.4:4.85),z:back,y:tall?.9:.5},{x:s*4.66,z:front}]),roll:q.hidden||ctx.still?0:(q.m.bank||0)}
  },
  press(w,ctx,e){
   const a=w.play,t=ctx.t,p=w.b[ctx.me],set=ctx.set;
   if(a.result||t<a.go||t>=a.end){ctx.sound('tick',{pitch:.6,vol:.6});return false}
   const k=e.button===1||e.button===2?e.button:e.axis?.[1]<-.5?1:e.axis?.[0]>.5?2:0,again=p.signal===k,car=set.cars[k];
   car.y.kick(-2.6);ctx.cast.hop(ctx.me,.2);ctx.fx.ring({x:G().yard.track[k],z:2,y:.2,r:1.7,from:1.1,color:again&&!p.express?ink.gold:0xffffff,life:.3,width:.2});
   ctx.fx.burst({x:G().yard.track[k],z:1.5,y:.4,n:7,color:[LANE[k],0xffffff],speed:2.4,up:3.2,size:.09,life:.4,shape:'strip'});
   ctx.cam.kick((k-1)*.5,1,.05);ctx.sound('59punch',{i:ctx.me,pitch:1.15});return false
  },
  watch(w,ctx){
   const q=this.state(w,ctx),{a,m,t,u,hidden,r,L,win}=q,{fx,cam,cast,set}=ctx,X=G().yard.track,me=ctx.me;
   if(ctx.edge('depart',a.round)||!m.begun){m.begun=true;if(t-a.start<.6){ctx.sound('59rumble',{vol:.9});m.toot=a.start+.34}}
   if(m.toot&&t>m.toot){m.toot=0;if(!hidden){ctx.sound('59whistle',{x:X[a.depot],vol:.8,pitch:.9+.04*a.round});cam.shake(.16)}}
   // Wheel beats quicken as the platform nears. They carry no direction
   // once the fog has swallowed the engine.
   if(!a.result&&t<a.end&&u>0){
    const beat=floor(u*2.4+u*u*.28);
    if(ctx.edge('beat',beat)){ctx.sound('59chug',{x:hidden?cam.state.x:m.x||0,vol:.35+.1*u,pitch:.95+.05*u,gap:.06});if(!ctx.still&&me<0||u>3.6)cam.shake(.035+.02*u)}
   }
   for(const j of [1,3]){
    const turn=L.path[j+1]-L.path[j];
    if(ctx.edge('points'+j,u>j+.12)&&u>j+.12&&u<j+1&&!hidden&&!a.result){
     if(turn){
      // The punchline: after leaning the wrong way, it snaps across.
      const e=along(L,arcAt(L,u));ctx.sound('59switch',{x:e.x});cam.tip(-turn*1.1);cam.kick(turn,.2,.09);cam.shake(.2);cam.punch(.022);
      fx.burst({x:e.x,z:e.z,y:.15,n:16,color:[0xffe35c,0xffffff,0xff9d2e],speed:5,up:3.4,dir:[-turn,-.5],spread:.6,size:.09,life:.45});fx.ring({x:e.x,z:e.z,r:1.1,color:ink.gold,life:.26})
     }else if(a.swap[(j-1)/2]>=0){ctx.sound('59punch',{x:X[L.path[j]],pitch:.6,vol:.5})}
    }
   }
   if(ctx.edge('fog',hidden)&&hidden){
    // It was in plain sight a frame ago, so the last puff gives nothing new.
    fx.burst({x:m.seenX,z:m.seenZ,y:.5,n:20,color:[0xc9bcff,0xa596ee,0xe9e2ff],speed:2.6,up:1.4,gravity:-.4,drag:2.4,size:.34,life:.9,shape:'puff',radius:.4});ctx.sound('59boo',{vol:.8});ctx.sound('whoosh',{pitch:.5,vol:.7})}
   const gate=!a.result&&t>=a.end;
   if(ctx.edge('gate',gate)&&gate){ctx.sound('59gate',{});cam.punch(.03);if(!ctx.still)cam.shake(.1)}
   const last=!a.result&&a.end-t<1&&t<a.end?Math.ceil((a.end-t)/.34):0;
   if(ctx.edge('hurry',last)&&last)ctx.sound('warn',{pitch:.8+.12*(3-last),vol:.45});
   // Ready is public. The lane is not, so nothing here has a position clue.
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    if(ctx.edge('check'+i,p.checkIn)&&p.checkIn&&i!==me&&!a.result)ctx.sound('59punch',{i,vol:.35,pitch:1.1});
    if(ctx.edge('express'+i,p.express)&&p.express===a.round&&ctx.once('express'+i+'/'+a.round)){const s=cast.seats[i];if(s){fx.burst({x:s.x,z:s.z,y:1.2,n:9,color:[ink.gold,0xffffff],speed:2.4,up:3.6,life:.6,size:.1,shape:'strip'});if(i===me)fx.pop({x:clamp(s.x,-3.4,3.4),z:s.z,y:1.7,text:'EXPRESS!',color:ink.gold,size:.5,life:.8})}ctx.sound('59star',{i,vol:.8});ctx.buzz('hit',i)}
   }
   if(ctx.edge('leap',a.result&&a.round)&&a.result){ctx.sound('59whistle',{x:X[win],pitch:1.12});ctx.sound('whoosh',{x:X[win],pitch:.7})}
   if(a.result&&!m.landed&&r>=IMPACT){
    m.landed=true;if(r>.6)return;
    const x=X[win],own=w.b[me],got=own?.prize>0,some=a.arrivals>0,n=me<0?1:got?1.15:.75;
    ctx.sound('59couple',{x,vol:1});fx.flash(got||me<0?0xbafff0:0x8a90ff,.24,.2);
    cam.shake(.62*n);cam.kick(0,1,.2*n);cam.punch(.05*n);
    fx.glow({x,z:.7,y:.6,r:2.4,color:0x9bfff0,life:.26});fx.ring({x,z:1.9,y:.2,r:2.6,color:0x9bfff0,life:.42,width:.34});
    for(const s of [-1,1])fx.burst({x:x+s*.7,z:.5,y:.3,n:10,color:[0xffffff,0xcfe8ff],speed:4.5,up:1.2,gravity:-.6,drag:2.6,dir:[s,.15],spread:.4,size:.24,life:.7,shape:'puff'});
    fx.burst({x,z:.7,y:.3,n:14,color:[0xffe35c,0xffffff],speed:5,up:4,life:.5,size:.09});
    set.cars[win].z.kick(5.5);set.cars[win].y.kick(1.6);
    for(let k=0;k<3;k++)if(k!==win){set.cars[k].y.kick(-3.2);set.cars[k].roll.kick((k-win>0?-1:1)*.55);fx.dust(X[k],3.2,7,0x9aa0d8);fx.dust(X[k],.9,5,0x9aa0d8)}
    if(some)fx.confetti(x,2,me<0?34:24,.9);
    for(const [i,p] of w.b.entries()){
     if(p.left)continue;const s=cast.seat(i);
     if(p.prize){cast.squash(i,.5);if(p.express===a.round&&(me<0||i===me))fx.pop({x:x+(s.x-x)*.8,z:s.z,y:i===me?2.3:1.5,text:'★+'+p.prize,color:ink.gold,size:i===me?.7:.42,life:.95});else if(i===me)fx.pop({x:s.x,z:s.z,y:2.1,text:'+'+p.prize,color:ink.mint,size:.72,life:.9})}
     else if(p.started||p.signal>=0){cast.squash(i,.7);if(i===me)fx.pop({x:clamp(s.x,-2.9,2.9),z:s.z,y:1.9,text:p.signal<0?'TOO SLOW!':'MISSED!',color:0xff8aa0,size:.74,life:.85,rise:.3})}
    }
    if(me<0){if(some)ctx.sound('59aboard',{vol:.8});else ctx.sound('59miss',{vol:.8})}
    else if(got){ctx.sound('59aboard',{});if(own.express===a.round)ctx.sound('59star',{pitch:1.2});ctx.buzz('win',me)}
    else if(own?.started){ctx.sound('59miss',{});ctx.buzz('heavy',me)}
   }
  },
  scored:()=>false,
  pose(w,p,i,b,ctx){
   const q=this.state(w,ctx),{a,m,t,r,win,hidden}=q,spot=m.now||={},X=G().yard.track,s=b.size,seat={x:b.x,y:b.y,z:b.z,size:s};
   if(a.result&&p.signal>=0){
    // One leap from the concourse to the chosen carriage.
    const wait=ctx.memo('queue',()=>({}))[i]||seat,at=m.leap[i]??=t,v=ctx.still?1:ease.out(clamp((t-min(at,m.hit+.45))/.22)),car=ctx.set.cars[p.signal];
    b.x=lerp(wait.x,seat.x,v);b.z=lerp(wait.z,seat.z,v)+car.z.x*v;b.y=lerp(wait.y,seat.y,v)+car.y.x*v+(ctx.still?0:1.25*sin(PI*v)*(1-v*.2));
    b.body.scale.multiplyScalar(lerp(wait.size,seat.size,v)/seat.size);b.lean.rotation.z+=car.roll.x*v*.9;
    ctx.memo('left',()=>({}))[i]={x:b.x,y:b.y,z:b.z,size:seat.size};
    if(ctx.still){if(!p.prize){b.lean.rotation.z+=.35*(i%2?1:-1)}return}
    const h=r-IMPACT;
    if(h>0){
     if(p.prize){
      const big=p.express===a.round?1.5:1,hop=abs(sin(h*9.4+i*.5))*(1-clamp(h/.95)*.3);
      b.y+=hop*.42*big*(s/.32);b.model.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*(1.7+.4*sin(t*22+i)));b.body.rotation.y+=big>1?TAU*ease.out(clamp(h/.6)):.35*sin(h*12+i)
     }else{
      // The passing train's wind bowls them over. They stay down.
      const side=Math.sign(X[p.signal]-X[win])||1,f=clamp(h/.3),fall=S.ease.back(f);
      b.lean.rotation.z-=side*1.32*fall;b.y+=.32*sin(PI*f)*s/.32;b.x+=side*.12*fall;b.lean.position.y+=s*.35*f;
      b.model.feet.forEach((foot,k)=>foot.rotation.x+=.7*sin(t*26+k*PI)*(1-clamp(h/.8)));b.model.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*1.2)
     }
    }
    return
   }
   const Q=ctx.memo('queue',()=>({})),O=ctx.memo('left',()=>({}));Q[i]=seat;
   if(a.result){if(r>IMPACT&&!ctx.still){const h=clamp((r-IMPACT)/.35);b.lean.rotation.x+=.35*sin(PI*h);b.model.arms.forEach((arm,k)=>arm.rotation.z+=(k?1:-1)*1.1*h)}return}
   if(ctx.still)return;
   const age=t-a.start,ready=p.signal>=0||p.reserved;
   // A new train: the whole crowd bounces back into line together.
   if(a.round>1&&age<.34&&O[i]){const v=ease.inOut(clamp(age/.34)),o=O[i];b.x=lerp(o.x,b.x,v);b.z=lerp(o.z,b.z,v);b.y=lerp(o.y,b.y,v)+.7*sin(PI*v);b.body.scale.multiplyScalar(lerp(o.size,s,v)/s)}
   const c=(t-p.checkIn)/.37;if(p.checkIn&&c>0&&c<1){b.y+=.42*sin(PI*c);b.lean.scale.multiply({x:1-.12*sin(PI*c),y:1+.18*sin(PI*c),z:1-.12*sin(PI*c)})}
   if(ready)b.model.arms[i%2].rotation.z+=(i%2?1:-1)*(1.9+.1*sin(t*5+i));
   // All eyes follow the engine while it can be seen. Then they shiver.
   if(!hidden&&t<a.end)b.body.rotation.y+=clamp(((m.x??0)-b.x)*.13,-.55,.55);
   else b.x+=.014*sin(t*46+i*2);
   if(a.end-t<1)b.y+=.05*abs(sin(t*13+i))
  },
  draw(w,ctx,set){
   const q=this.state(w,ctx),{a,m,t,u,hidden,r,L,win,mine}=q,T=ctx.time,still=ctx.still,y=G().yard,X=y.track,dt=ctx.dt;
   const key=a.round+':'+a.swap.join();
   if(set.drawn!==key){
    set.drawn=key;set.bed.begin();set.rails.begin();
    y.tracks(a,(p,e,bend,over,h)=>{
     const x=e.x-p.x,z=e.z-p.z,len=hypot(x,z)+.03,yaw=-atan2(z,x),cx=(p.x+e.x)/2,cz=(p.z+e.z)/2,k=over?.115:.05,nx=-z/len,nz=x/len;
     set.bed.put(over?0x1a1240:0x191645,cx,k,cz,len,.05,.74,yaw);
     for(let n=0,c=max(1,round(len/.27));n<c;n++){const f=(n+.5)/c;set.bed.put(bend?0x8a6250:0x6b5a92,p.x+x*f,k+.035,p.z+z*f,.1,.04,.66,yaw)}
     for(const s of [-1,1]){set.rails.put(0x0d0b2c,cx+nx*s*.21,k+.07,cz+nz*s*.21,len,.03,.15,yaw);set.rails.put(bend?ink.gold:0xb9dcff,cx+nx*s*.21,k+.09,cz+nz*s*.21,len,.05,.085,yaw)}
     if(over&&h%2===0)set.rails.put(0xffffff,cx,k+.09,cz,len*.8,.03,.1,yaw)
    });
    // Fixed lengths join the yard to the tunnels and the buffers.
    for(const px of X)for(const [z0,z1] of [[-4.3,-3.4],[.38,.6]]){
     const len=z1-z0+.03,cz=(z0+z1)/2;set.bed.put(0x191645,px,.05,cz,.74,.05,len);
     for(let n=0,c=max(1,round(len/.27));n<c;n++)set.bed.put(0x6b5a92,px,.085,z0+(z1-z0)*(n+.5)/c,.66,.04,.1);
     for(const s of [-1,1]){set.rails.put(0x0d0b2c,px+s*.21,.12,cz,.15,.03,len);set.rails.put(0xb9dcff,px+s*.21,.14,cz,.085,.05,len)}
    }
    set.bed.end();set.rails.end()
   }
   for(const k of ['arrows','mist','bank','wisps','bits','bobs','steam'])set[k].begin();
   // Gold chevrons run along each crossing, towards the platforms.
   for(const [n,k] of a.swap.entries())if(k>=0){
    const j=n*2+1;
    for(const [i,to] of [[k,k+1],[k+1,k]])for(let c=0;c<3;c++){
     const f=((still?0:T*.55)+c/3+.12)%1,e=f*f*(3-2*f),x=X[i]+(X[to]-X[i])*e,z=y.zs[j]+(y.zs[j+1]-y.zs[j])*f,yaw=atan2((X[to]-X[i])*6*f*(1-f),y.zs[j+1]-y.zs[j]),lift=(i<to?.115:.05)+.12,v=.2*sin(PI*f)+.02;
     for(const s of [-1,1])set.arrows.put(0xfff3b8,x+s*.075*cos(yaw),lift,z-s*.075*sin(yaw),.05,.02,v,yaw-s*.75)
    }
    // Crossbuck and twin lamps at the lineside.
    const x=k?4.72:-4.72,z=(y.zs[j]+y.zs[j+1])/2;
    set.bits.put(0xe9e6ff,x,.42,z,.06,.84,.06);for(const s of [-1,1]){set.bits.put(ink.gold,x,.86,z+.05,.62,.1,.04,0,s*.72);set.bobs.put((still?s>0:floor(T*3.2)%2===(s>0?1:0))?0xff4467:0x4a1f4c,x+s*.17,.52,z+.06,.085)}
   }
   // --- The engine. Its nose is the point the rules move.
   const age=t-a.start,enter=still?0:3.1*(1-clamp(age/.62))**2,arc=arcAt(L,u);
   let s=arc-NOSE-enter,push=0,drawX,show=!hidden,yaw,z,x;
   if(a.result){
    // Out of the fog on the true line, into the couplings, then away.
    show=true;const v=still?1:ease.in(clamp(r/IMPACT)),fog=a.round>=3;
    x=X[win];z=lerp(fog?-3.4:.38-NOSE,.62-NOSE,v)+set.cars[win].z.x*(r>IMPACT?1:0);yaw=0;push=max(0,set.cars[win].y.x)
   }else{const e=along(L,s);x=e.x;z=e.z;yaw=e.yaw}
   m.x=hidden?0:x;if(!hidden){m.seenX=x;m.seenZ=z}
   set.loco.visible=show;let look=0,roll=0;
   if(show&&!a.result&&!still)for(const j of [1,3]){
    const turn=L.path[j+1]-L.path[j],k=a.swap[(j-1)/2],d=u-j;
    // The bluff. It leans and stares the wrong way until the points bite.
    const tease=turn?-turn:k>=0?(k*2+1-L.path[j]*2>0?1:-1)*(L.path[j]===k||L.path[j]===k+1?0:1):0;
    if(d>-.62&&d<.1&&!y.dim(a,j-.02)){const f=clamp((d+.62)/.25);look=tease*f;roll=tease*.17*f;m.bank=tease*.5*f}
    else if(d>=.1&&d<1&&turn){const f=1-clamp((d-.1)/.9);look=turn*1.1;roll=-turn*.3*f;m.bank=-turn*1.1*f}
   }
   if(!look)m.bank=damp(m.bank||0,0,5,dt);
   if(hidden)m.bank=0;
   m.look=still?0:damp(m.look||0,look,18,dt);m.lean=still?0:damp(m.lean||0,roll,14,dt);
   if(show){
    const chug=still?0:.028*abs(sin(u*13)),lunge=a.result&&!still?.34*S.ease.hit(clamp((r-IMPACT+.06)/.45)):0;
    set.loco.position.set(x,.1+chug+push,z);set.loco.rotation.set(-lunge*.35,yaw,m.lean);set.loco.scale.set(1.12*(1+lunge*.3),1.12*(1-lunge*.4),1.12*(1-lunge*.35));
    set.eyes.position.x=m.look*.13;set.eyes.position.y=.66;set.eyes.scale.set(1,a.result?1.25:t%2.7<.1&&!still?.15:1,1);
    const howl=a.result?1:clamp(1-abs(age-.6)/.35);set.mouth.scale.set(.09+.05*howl,.06+.13*howl,.05);
    set.lamp.scale.setScalar(.15+.02*sin(T*17));
    const n=5;for(let k=0;k<n;k++)if(!still){const f=((T*1.5+k/n)%1),R=.12+.24*f,c=cos(yaw),sn=sin(yaw);set.steam.put(k%2?0xdffcff:0xa8fff0,x+.3*sn-.35*f*sn+.1*sin(T*5+k),1.62+push+.8*f,z+.3*c-.7*f,R*(1-f*.5))}
   }
   for(const [k,c] of set.cargo.entries()){
    const e=a.result?{x,z:z-1.32-k*1.05,yaw:0}:along(L,s-1.32-k*1.05);
    c.visible=show&&(a.result?r>.03:s-1.32-k*1.05>.1&&e.z>-5.4);if(c.visible){c.position.set(e.x,.08+(still?0:.02*abs(sin(u*13+k+1)))+push*.7,e.z);c.rotation.set(0,e.yaw,m.lean*.6)}
   }
   set.cone.rotation.y=m.look*.28+(still?0:.45*sin(age*5)*clamp(1-age/1.1));set.cone.material.opacity=a.result?.3*clamp(1-r/.6):.24+.2*clamp(1.6-age);
   // Headlight. It swings with the bluff, and is off inside the fog.
   set.beam.visible=show&&!(a.result&&r>.75);
   if(set.beam.visible){const g=yaw+m.look*.28+(still?0:.45*sin(age*5)*clamp(1-age/1.1)),far=a.result?2.2:1.75;set.beam.position.set(x+sin(g)*far,.22,z+cos(g)*far);set.beam.rotation.y=g;set.beam.scale.set(1.9,1,3.4);set.beam.material.opacity=a.result?.8:.62}
   const wake=clamp((age+.2)/.3)*clamp(1-(age-.3)/.7);set.mouthGlow.visible=wake>.02&&!a.result;set.mouthGlow.position.set(X[a.depot],.72,-4.18);set.mouthGlow.scale.setScalar(2.6);set.mouthGlow.material.opacity=wake*.95;
   // Depot lamps keep the starting tunnel readable for the whole round.
   for(let j=0;j<3;j++)for(const e of [-1,1])set.bobs.put(j===a.depot?0x7dffe8:0x393878,X[j]+e*.6,1.52,-3.98,j===a.depot?.12+(still?0:.02*sin(T*8)):.08);
   // --- Fog. One density for all three lines, never a hole at the train.
   for(let k=0;k<26;k++){const d=T*(.1+.12*hash(k)),px=((hash(k*3)*18+d)%18)-9,edge=abs(px)>5?0:1,pz=edge?-4.9-2*hash(k*5):-5+hash(k*7)*11;set.mist.put(k%2?0xb8c6ff:0xd9d2ff,px,.55+.35*hash(k),pz,3.4+hash(k)*2,1,1.7)}
   m.fog=damp(m.fog??0,hidden||a.round>=3&&!a.result&&t>=a.end?1:0,a.result?16:7,still?1:dt);
   if(m.fog>.02){
    // A solid milk-violet floor, with the rails and their gold left on top.
    for(let k=0;k<54;k++){const col=k%6,row=floor(k/6),roll=still?0:.22*sin(T*.8+row+col*1.7);set.bank.put((row+col)%2?0x9c8bf0:0x8674dc,(col-2.5)*1.75+roll,.03,-3.55+row*.47,3.5*m.fog,1,1.75*m.fog)}
    for(let k=0;k<30;k++){const col=k%5,row=floor(k/5),d=still?0:((T*.22+hash(row))%1)*2;set.wisps.put(row%2?0xe6dcff:0xc3b4ff,(col-2)*2.1-1+d,.5+.1*(row%3),-3.3+row*.68,2.4*m.fog,1,.75*m.fog)}
    // Peekaboo. Eyes open in every lane in turn, so they give nothing away.
    if(hidden&&!still){const beat=T*2.6,lane=[0,1,2,1][floor(beat)%4],f=sin(PI*(beat%1));for(const e of [-1,1])set.bobs.put(0xffffff,X[lane]+e*.17,.5,-1.62+.3*(floor(beat)%2),.1*f)}
   }
   // --- Carriages.
   for(const [i,c] of set.cars.entries()){
    const won=a.result&&r>=IMPACT&&i===win,lost=a.result&&r>=IMPACT&&i!==win;
    if(still){c.y.set(won?.12:lost?-.06:0);c.z.set(0);c.roll.set(0)}
    else{c.y.step(dt,won?.2*ease.inOut(clamp((r-IMPACT-.1)/.4))+.05*sin(r*9):lost?-.07:0);c.z.step(dt,won?.12:0);c.roll.step(dt,won?.03*sin(r*8):lost?(i>win?-.05:.05):0)}
    c.g.position.set(X[i],c.y.x,c.z.x);c.g.rotation.z=c.roll.x;
    // Only this phone's own ticket lights a lane before the reveal.
    const own=mine===i,fast=own&&w.b[ctx.me].express===a.round,pulse=still?.5:.5+.5*sin(T*(own?9:2.4)-i*.6);
    c.rim.color.copy(c.base);
    if(won)c.rim.color.setHex(floor(T*12)%2&&!still?0xffffff:ink.gold);else if(lost)c.rim.color.setHex(0x3a3966);else if(own&&!a.result)c.rim.color.setHex(fast?ink.gold:0xffffff);else c.rim.color.multiplyScalar(mine>=0&&!a.result?.62:.85+.2*pulse);
    c.pool.material.opacity=won?.55:lost?0:own&&!a.result?.75+.15*pulse:mine>=0?.12:.28+.08*pulse;c.pool.material.color.setHex(won?0x7dffe8:own?(fast?ink.gold:0x5bffe4):LANE[i]);
    if(won&&!still)for(let k=0;k<10;k++){const f=(T*1.1+k/10)%1;set.bobs.put(k%2?0x7dffe8:0xffffff,X[i]+(hash(k)-.5)*3,.1+f*1.5,3.4-.2*(k%3)+c.z.x,.06*(1-f))}
   }
   // --- Tickets. Raised when a seat is ready, gold for Express.
   for(const [i,p] of w.b.entries()){
    const o=ctx.cast.seats[i];if(p.left||!o?.base.visible||a.result)continue;
    if(!(p.signal>=0||p.reserved))continue;
    const e=p.express===a.round,k=o.size,wave=still?0:.12*sin(T*5+i),side=i%2?1:-1,tx=o.x+side*k*1.25,ty=o.y+o.lean.position.y+k*2.15;
    set.bits.put(e?ink.gold:0xfff6dc,tx,ty,o.z+.05,k*.82,k*.5,.03,0,wave+side*-.2);set.bits.put(e?0xffffff:0xff5f8a,tx,ty,o.z+.07,k*.5,k*.1,.03,0,wave+side*-.2)
   }
   for(const k of ['arrows','mist','bank','wisps','bits','bobs','steam'])set[k].end()
  }
 });
})();
