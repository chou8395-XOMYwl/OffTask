// A seaside festival sprint on the same WebGL context as the plaza. No input
// or scoring is inferred from the animation. The room owns every jump.
(()=>{
 const {min,max,PI,sin,cos,abs}=Math;
 const clamp=x=>max(0,min(1,x)),ease=x=>x*x*(3-2*x);
 const pitch=.47,slope=sin(pitch),run=.211;
 const mint=0x28fff4,gold=0xffdd2c,ink=0x28204f,white=0xfffaf0;
 function create(renderer,canvas,A){
  const {T,put,group,box,mesh,oval,mat,puppet,fuse,cyl}=A;
  const small=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // A slightly longer lens keeps the full incoming silhouettes in
  // frame through a second of approach, even on the outside lanes.
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(17.5,1,.1,5000);
  scene.add(new T.HemisphereLight(0xfff5ec,0xbfa3fa,1.69));
  put(scene,new T.DirectionalLight(0xffefe0,1.92),-5,7,4);
  put(scene,new T.DirectionalLight(0xa1efff,2),3,5,-3);
  const floor=group(scene);floor.rotation.x=pitch;
  const flat=c=>mat(c,-1),lanes=[],cast=new Map();
  // Use one draw per moving layer, irrespective of how many lanes the TV shows.
  const batches=[],at=new T.Object3D(),tint=new T.Color();
  function batch(geo,material,count){
   const m=new T.InstancedMesh(geo,material,count);floor.add(m);m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);batches.push(m);
   return (x,y,z,w,h,d,c=white,rx=0,ry=0,rz=0)=>{
    at.position.set(x,y,z);at.scale.set(w,h,d);at.rotation.set(rx,ry,rz);
    at.updateMatrix();m.setMatrixAt(m.count,at.matrix);
    if(c!==null)m.setColorAt(m.count,tint.set(c));
    m.count++
   }
  }
  const strips=batch(new T.BoxGeometry(),flat(0xffffff),1350);
  const twinkle=batch(new T.OctahedronGeometry(),mat(0xffffff,1),180);
  const spot=batch(new T.CircleGeometry(1,32),flat(0xffffff),64);
  const touchdown=batch(new T.RingGeometry(.84,1,28),flat(0xffffff),12);
  // A soft pool of light down the middle of each lane, tinted per runner.
  const trackGeo=new T.PlaneGeometry(1,1,8,8),light=[],vertices=trackGeo.attributes.position;
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),l=1-.9*x*x-.49*(.5-y);
   light.push(l,l,l)
  }
  trackGeo.setAttribute('color',new T.Float32BufferAttribute(light,3));
  const surface=batch(trackGeo,new T.MeshBasicMaterial({vertexColors:true}),12);
  batches.at(-1).name='sprint.boardwalk';
  // A cone has a rubber foot, tapered reflective tape, and a solid end cap.
  // A second band and a gold cap mark the double-value finish stretch.
  const pink=0xff199f;
  function coneForm(double,launch=false){
   const m=new T.Group(),paint=launch?pink:double?0xf4285e:0xff5113;
   box(m,0x55204c,0,.048,0,.96,.095,.94);
   box(m,paint,0,.112,0,.93,.09,.9);
   const taper=(lo,hi,c,r=0)=>{
    const width=u=>.42-.332*u+r;
    mesh(m,new T.CylinderGeometry(width(hi),width(lo),hi-lo,18),c,0,.15+(hi+lo)/2,0,1,1,1,1)
   };
   taper(0,1,paint);taper(.39,.60,0xfffee8,.012);
   if(double||launch)taper(.15,.28,launch?mint:gold,.012);
   if(launch)taper(.72,.86,mint,.012);
   const cap=launch?.18:double?.145:.092;
   oval(m,launch?white:double?gold:paint,0,1.15,0,cap,launch?.15:.085,cap,1);
   fuse(m,'sprint.cone.'+(launch?'pink':double));
   return batch(m.children[0].geometry,m.children[0].material,44)
  }
  const marker=[coneForm(false),coneForm(true),coneForm(false,true)];
  batches.at(-1).name='sprint.pink';
  // The top rail and two banks of spectators stay clear of landing zones.
  const candy=[0xff3378,0x05d7eb,0xffb40f,0x8a52ef,0x34e77d,0xff7f3d];
  const fan=batch(new T.SphereGeometry(1,10,7),mat(0xffffff),102);
  const eye=batch(new T.CircleGeometry(1,8),flat(0xffffff),204);
  // Chunky track numbers are geometry, so they stay crisp on both displays.
  function badge(seat){
   const g=group(floor),digits=String(seat+1);
   const font=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd'];
   const strokes=[['a',0,-1],['b',.59,-.5],['c',.59,.5],['d',0,1],['e',-.59,.5],['f',-.59,-.5],['g',0,0]];
   for(let i=0;i<digits.length;i++){
    const base=(i-(digits.length-1)*.5)*1.95;
    if(digits[i]==='1'){
     box(g,white,base,0,0,.38,.09,2.89);
     box(g,white,base-.2,0,-1.19,.51,.09,.42);
     box(g,white,base,0,1.32,1.23,.09,.41);
     continue
    }
    for(const [line,x,z] of strokes){
     if(!font[digits[i]].includes(line))continue;
     box(g,white,x+base,0,z*1.32,x?.34:1.45,.09,x?1.54:.41)
    }
   }
   fuse(g,'sprint.number.'+seat);return g
  }
  const badges=new Map();
  function crown(){
   const m=new T.Group();
   mesh(m,cyl,0xff9835,0,.1,0,.59,.21,.59);
   mesh(m,cyl,gold,0,.27,0,.62,.21,.62);
   for(let i=0;i<6;i++){
    const a=PI*i/3;
    mesh(m,new T.CylinderGeometry(.034,.235,.47,5),gold,.42*sin(a),.54,.42*cos(a));
    oval(m,i%2?mint:0xff247e,.42*sin(a),.779,.42*cos(a),.1)
   }
   fuse(m,'sprint.winner');
   return batch(m.children[0].geometry,m.children[0].material,12)
  }
  const tiara=crown();
  // Cut the pier out against the sea. The characters, obstacles, rails and
  // stands share one perspective camera. All decorative movement is derived
  // from room time so the phones and TV arrive at sunset on the same jump.
  const horizon=new T.PlaneGeometry(1,1,1,1);
  const sky=new T.Mesh(horizon,new T.MeshBasicMaterial({vertexColors:true}));
  const skyColors=new T.Float32BufferAttribute(new Float32Array(12),3);
  horizon.setAttribute('color',skyColors);
  scene.add(sky);
  const sea=batch(new T.PlaneGeometry(),flat(0xffffff),1);
  const scenery=batch(new T.SphereGeometry(1,14,9),mat(0xffffff),190);
  const flag=batch(new T.CylinderGeometry(.01,1,1,3),flat(0xffffff),56);
  const torus=batch(new T.TorusGeometry(1,.047,6,32),flat(0xffffff),4);
  const shade=A.shadow(floor,1,1);shade.visible=false;
  const pool=batch(shade.geometry,shade.material,64);
  batches.at(-1).name='sprint.contact';
  const trail=batch(new T.SphereGeometry(1,7,5),flat(0xffffff),300);
  batches.at(-1).name='sprint.trail';
  const skyColor=new T.Color(),sunColor=new T.Color(),skyEnd=new T.Color(0xff9579),sunEnd=new T.Color(0xffe790);
  const palette=[0xffb52e,0xff5985,0x00d8c4,0xb497ff];
  function pier(v,w,h,t,depth,span,phase,progress){
   const {ms,q}=v,d=small?0:t;
   const sunset=ease(clamp((progress-.54)*3));
   skyColor.set(0x20bcff).lerp(skyEnd,sunset);
   sunColor.set(0xc6faff).lerp(sunEnd,sunset);
   for(let i=0;i<4;i++){
    const c=i<2?skyColor:sunColor;
    skyColors.setXYZ(i,c.r,c.g,c.b)
   }
   skyColors.needsUpdate=true;
   sky.position.set(w*.5,.12*h,-h*2);
   sky.scale.set(2.54*w,1.34*h,1);
   // Distant islands, cumulus clouds and the wheel behind the cheering fans.
   const size=min(w,h),r=size*.116;
   const cloud=0xfffbf2;
   for(let k=0;k<9;k++){
    const x=w*(k*.242-.47)+.032*w*sin(d*.24+k);
    const z=-.23*depth;
    scenery(x,.006*h,z,.16*w,h*(.081+.071*cos(k*7.7)),.061*h,k%2?0x7bbac7:0x90cdda);
    if(k%2){
     const y=h*(.186+.055*cos(k*7));
     for(let j=-1;j<=1;j++)scenery(x+j*r*.75,y-.03*h*abs(j),z-.15*h,r*.92,r*(j?.43:.80),.49*r,cloud)
    }
   }
   const wheel=w*.973,y=h*.134,z=-depth*.093;
   torus(wheel,y,z,r,r,r,0xfff2b5,-pitch,0,0);
   torus(wheel,y,z,r*.74,r*.74,r*.74,0xf96676,-pitch,0,0);
   for(let k=0;k<12;k++){
    const a=k*PI/6+d*.31,dx=r*cos(a),dy=r*sin(a);
    strips(wheel+dx*.5,y+dy*.5*cos(pitch),z-dy*.5*slope,r,r*.018,r*.019,white,-pitch,0,a);
    scenery(wheel+dx,y+dy*cos(pitch)+r*.036,z-dy*slope+r*.06,r*.137,r*.127,r*.115,palette[k%4])
   }
   scenery(wheel,y,z+.08*r,.16*r,.16*r,.16*r,gold);
   // Shoreline and two rows of foam on each side of the running surface.
   sea(.5*w,-h*.039,.423*depth,w*1.94,depth*1.28,1,0x0bbfda,-PI/2);
   for(const side of [-1,1]){
    const edge=w*.5+side*span*.5;
    for(let i=0;i<31;i++){
     const m=(i*.193-phase*.16+.9)%1;
     const x=edge+side*(w*(.063+.23*(.5+.48*sin(i*11+7*side))));
     const wisp=1+.31*sin(d*4+i*12.7);
     strips(x,-h*.035,m*.98*depth,h*.04*wisp,.8,.005*h,i%3?0x5de5eb:white)
    }
    // Peaked kiosks and palms. The fan fronds rock around the same pivot
    // as their coconuts. The runner-facing edge stays clear of decorations.
    const island=edge+side*.132*w;
    const trunk=min(.113*h,.165*w);
    for(let i=0;i<3;i++){
     const z=depth*(.108+i*.223),x=island+side*.039*w*cos(3*i);
     const u=trunk*(.82+.12*sin(2*i));
     scenery(x,-.035*h,z,u*1.46,.31*u,u*1.07,0xffdc88);
     scenery(x,-.017*h,z,u*1.19,.20*u,u*.91,0x90de46);
     if(i===1){
      scenery(x,.52*u,z,.09*u,.72*u,.09*u,0xa95c44);
      for(let k=0;k<8;k++){
       const a=k*PI/4;
       scenery(x+u*.44*cos(a),u*1.29,z+u*.44*sin(a),u*.40,u*.164,u*.206,k%2?0xff525c:white,0,-a,-.24)
      }
     }else{
      const drift=.11+.05*sin(d*3+i);
      for(let k=0;k<6;k++)scenery(x+side*u*drift*k/3,u*k*.254,z,u*(.16-k*.01),u*.19,u*(.16-k*.01),k%2?0xa35535:0xd08546);
      const cx=x+side*u*drift*2;
      for(let k=0;k<7;k++){
       const a=k*PI*2/7+d*.043;
       scenery(cx+.50*u*cos(a),u*(1.41+.19*sin(k*4.3+d*2)),z+.50*u*sin(a),.64*u,.11*u,.197*u,k%2?0x21b861:0x82dd30,0,-a,sin(d*2+k)*.45)
      }
      scenery(cx,u*1.27,z+.18*u,u*.18,u*.18,u*.18,0x93482c)
     }
    }
    // Boardwalk bumpers, beacon lights and alternating pennants.
    const curb=min(.031*w,.058*h);
    strips(edge+side*curb*.45,-.017*h,.499*depth,curb,.058*h,.953*depth,ink);
    strips(edge+side*curb*.45,.017*h,.499*depth,curb*.97,.018*h,.955*depth,white);
    for(let k=0;k<20;k++){
     const k0=(k*2+2*(1-phase))%40,z=(.052+.0219*k0)*depth;
     strips(edge+side*.45*curb,.027*h,z,.9*curb,.007*h,.0227*depth,progress>.79?ink:0xfc4565)
    }
    for(let k=0;k<4;k++){
     const z=(.091+k*.178)*depth,x=edge+side*curb*1.9;
     const hp=h*(.163-k*.014);
     strips(x,hp*.46,z,curb*.165,hp,curb*.165,0xfff4da);
     scenery(x,hp,z,curb*.22,curb*.22,curb*.22,gold);
     const len=.65*hp;
     flag(x+side*len*.51,hp*.76,z,.188*hp,len,.052*hp,palette[k],0,.169*sin(d*3+k),-side*PI/2)
    }
   }
   // Cheering grandstand set behind the moving road. Overhead bulbs sweep
   // lane to lane. The whole crowd jumps on perfect clears or the finish.
   const count=min(43,Math.ceil(w/size*14)),gap=1.10*w/count;
   const seat=min(.046*h,.486*gap),back=.052*depth;
   strips(w*.5,.005*h,back-.048*h,w*1.22,.092*h,.095*h,ink);
   const contact=q.hurdles.findLast?.(s=>s<=ms),age=ms-contact;
   const celebration=ms>=q.hurdles.at(-1)+420;
   const cheer=small?0:celebration?1:age>=0&&age<530?sin(PI*age/530):0;
   for(let row=0;row<2;row++)for(let i=0;i<count;i++){
    const x=(i+.34+row*.32)*gap-w*.05,z=back-(2.67-row*1.37)*seat;
    const bounce=sin(d*6+i*1.4-row);
    const y=.022*h+seat*(1.77-row*.86+.16*bounce+cheer*(.61+.41*bounce));
    fan(x,y,z,seat*.88,seat*(.96+bounce*.05),seat*.88,candy[(i+row*3)%6],-pitch);
    for(const side of [-1,1])eye(x+side*seat*.26,y+seat*.48,z+seat*.77,seat*.093,seat*.182,1,ink,-pitch)
   }
   strips(.5*w,.019*h,back,1.20*w,.058*h,.025*h,0x3b2c77);
   strips(.5*w,.048*h,back,1.2*w,.009*h,.024*h,0xff4f96);
   for(let k=0;k<32;k++)strips(((k+.5)/32-.5)*1.16*w+.5*w,.025*h,back+.014*h,w*.020,.016*h,.003*h,
    !small&&(k+Math.floor(d*8))%6<2?white:progress>.81?gold:0x7af7ff);
   // The checkerboard runs under the characters just after the last cone.
   const end=ms-q.hurdles.at(-1),line=.941-.00045*end;
   if(line<1.06&&line>0){
    const count=max(14,min(92,Math.floor(span/(size*.044))));
    const cell=span/count;
    for(let k=0;k<count;k++)for(let j=0;j<2;j++)
     strips(w*.5-span*.5+(k+.5)*cell,1.31,line*depth+j*cell/slope,cell,.38,cell/slope,(j+k)%2?white:ink)
   }
   if(!small&&end>530)for(let i=0;i<72;i++){
    const f=clamp((end-530-120*(1+sin(i*11)))/1200),x=w*(.5+.47*sin(i*5.63)+.032*sin(f*6+i));
    const a=f*5+i;
    strips(x,h*(.52+.18*cos(i)-f*.65),depth*(.744+.06*sin(i)),size*.009,size*.023,size*.004,palette[i%4],a,a,a)
   }
  }
  let room='',last=0,W=0,H=0;
  return v=>{
   const {ms,q,me,tv}=v,list=v.lanes,n=list.length;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!n||!w||!h)return;
   if(W!==w||H!==h||canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())){
    W=w;H=h;
    renderer.setPixelRatio(min(1.8,devicePixelRatio,Math.sqrt(1400000/(w*h))));
    renderer.setSize(w,h,false);
    // The running line is one unit per CSS pixel. A true lens gives the
    // approaching cones weight without a camera wobble or a moving target.
    const focal=.5*h/Math.tan(PI*camera.fov/360);
    camera.position.set(w*.5,-.5*h,focal+.60*h/Math.tan(pitch));
    Object.assign(camera,{aspect:w/h,near:h*.045,far:h*9});camera.updateProjectionMatrix()
   }
   const t=ms*.001,key=q.open+':'+list.map(p=>p.i).join(',');
   const blend=room===key&&!small?1-Math.exp(-max(0,ms-last)/160):1;
   room=key;last=ms;
   for(const m of batches)m.count=0;
   for(const p of cast.values())p.root.visible=false;
   for(const b of badges.values())b.visible=false;
   const depth=h/slope,span=w*PartyCore.taps.coneSpan(n),lane=span/n,leftRail=(w-span)*.5,ready=ms<q.open,finished=ms>=q.hurdles.at(-1)+480;
   const seconds=max(0,(min(ms,q.hurdles.at(-1)+480)-q.open)*.001);
   const progress=clamp(seconds*1000/(q.hurdles.at(-1)-q.open));
   const phase=small?0:seconds*run/.0438%1;
   const best=v.lead??max(...list.map(p=>p.score)),low=v.low??min(...list.map(p=>p.score));
   const cue=PartyCore.taps.cone(q,ms);
   const next=cue?.i??q.hurdles.length;
   const obstacles=[];
   for(let i=max(0,next-1);i<min(q.hurdles.length,next+2);i++){
    const obstacle=PartyCore.taps.cone(q,ms,i);
    if(obstacle.left>=-350)obstacles.push(obstacle)
   }
   pier(v,w,h,t,depth,span,phase,progress);
   for(const [j,p] of list.entries()){
    const player=p.i===me,mine=!tv&&player,x=leftRail+(j+.5)*lane;
    const u=min(lane*(mine?.37:.334),h*(mine?.115:.11));
    // One lane per contender, a fixed center for YOU, and no lane-swapping.
    // Compression only affects the visible lead. Scores use the room values.
    const target=.584+.070*((p.score-(best+low)*.5)/max(3,best-low));
    const y=lanes[j]=target*blend+(1-blend)*(lanes[j]??target),z=y*depth;
    const prev=next-1,elapsed=ms-q.hurdles[prev];
    const scored=i=>i>=0&&!!(p.cones&(1<<i));
    const clear=scored(prev),oops=prev>=0&&!clear&&elapsed<520;
    const winner=finished&&best>0&&p.score===best;
    const incoming=p.roller===next;
    const final=next>=q.hurdles.length-3;
    const color=incoming?0xd72885:mine?0x00bfc7:final?(j%2?0x8753c6:0x7653ba):(j%2?0x407ac8:0x3a68b5);
    surface(x,-.06,.513*depth,lane+.13,.938*depth,1,color,-PI/2);
    const trim=max(1,min(.016*lane,.0055*h));
    for(const side of [-1,1]){
     strips(x+side*.49*lane,.09,.518*depth,trim,.1,.927*depth,incoming?0xff9bd9:mine?mint:final?0xffcc57:0x93ebff);
     for(let k=0;k<6;k++){
      const yy=(k/6-(small?0:seconds*run)+16)%1;
      if(yy>.088)strips(x+side*.45*lane,.17,yy*depth,trim*1.5,.09,.037*depth,mine?0x67ebec:final?0xb989f3:0x6caae6)
     }
    }
    // A persistent lane marker for the last shared result. A check
    // and cross use different shapes, even on small or muted screens.
    if(prev>=0&&!finished&&elapsed<590){
     const r=min(lane*.109,h*.039),at=.247*depth;
     if(clear){
      strips(x-.58*r,1,at+.17*r,r,.2,.36*r,mint,0,-.76);
      strips(x+.34*r,1,at-.12*r,1.81*r,.2,.36*r,mint,0,.84)
     }else for(const d of [-1,1])strips(x,1,at,r*1.73,.2,.36*r,0xff9a8a,0,d*.79)
    }
    const b=badges.get(p.i)??badge(p.i);badges.set(p.i,b);
    b.visible=true;b.position.set(x,.37,.136*depth);
    const digit=min(h*.03,lane*.115);
    b.scale.setScalar(digit);
    spot(x,.19,.136*depth,digit*2.22,digit*3.34,1,mine?0x055777:0x283b82,-PI/2);
    // The tape is precisely as deep as this cone's take-off window.
    if(cue&&!p.done){
     const range=depth*run*cue.window*.001;
     const active=cue.lit&&ms>=p.lock;
     const middle=depth*run*cue.ideal*.001,margin=incoming?cue.counter:cue.margin;
     strips(x,.4,z+range*.5,lane*.91,.12,range,active?gold:0x41447f);
     strips(x,.57,z+range,lane*.92,.12,trim*2.2,active?white:0xffb521);
     strips(x,.6,z+middle,lane*.91,.12,depth*run*margin*.002,active?0xfff4a7:0xf4a130);
     const center=active&&abs(cue.left-cue.ideal)<=margin;
     strips(x,.75,z+middle,lane*.93,.15,trim*2,center?0xff7183:white);
     // The two deck lights run inwards until the takeoff window opens.
     const ticks=min(5,Math.ceil((cue.left-cue.window)/126));
     for(let r=0;r<ticks;r++)for(const side of [-1,1]){
      const size=min(lane*.051,.022*h);
      strips(x+side*lane*.421,.93,z+range+depth*(.017+.021*r),size,.13,size*1.22,
       cue.launch?0xff88ce:final?gold:0xd4ffff)
     }
     // Closing jaws on the edges of the stripe put timing information
     // to either side of the cone. The tip lands on the precise center.
     if(active){
      const aim=small?0:clamp(abs(cue.left-cue.ideal)/cue.window);
      for(const side of [-1,1]){
       const xx=x+side*lane*(.32+.16*aim);
       for(const dir of [-1,1]){
        strips(xx,1.42,z+middle+dir*trim*2.5,lane*.12,.25,trim*2.6,center?pink:ink,0,-side*dir*.65)
       }
      }
     }
    }
    if(mine){
     for(const side of [-1,1])strips(x+lane*.413*side,.93,z+u*.05,trim*2,.4,u*.62,white,0,-side*.56);
     strips(x,1,z,lane*.83,.3,trim*2,mint)
    }
    // Jump arcs are pinned to the collision time. Early clears hang in
    // the air through contact. A late press still produces a visible hop.
    const age=ms-p.at,hit=q.hurdles[p.jump],offset=ms-hit;
    const valid=p.jump>=0&&scored(p.jump)&&age>=0&&offset<320;
    const early=p.jump>=0&&!scored(p.jump)&&age>=0&&age<min(440,hit-p.at);
    const lift=valid?sin(PI/2*clamp(age/max(90,hit-p.at)))*cos(PI/2*clamp(offset/320)):
     early?.52*sin(PI*age/min(440,hit-p.at)):0;
    const hitPose=oops?1-clamp(elapsed/480):0;
    // Load the knees as the approaching cone reaches the takeoff tape.
    // The tape and the physical contact line never move with the pose.
    const brace=small||!cue||valid||early||oops||p.done?0:
     clamp((cue.window+190-cue.left)/190)*clamp((cue.left-cue.ideal)/135);
    const streak=p.jump>=1&&p.perfect&&(p.centers&(1<<(p.jump-1)));
    const launch=p.jump===cue?.shot&&p.to!=null;
    const flair=small||!valid||!streak&&!launch?0:lift;
    const leap=lift*(small?1.20:1.63);
    let slot=p.char;
    while(cast.get(slot)?.root.visible)slot+=32;
    let actor=cast.get(slot);
    if(!actor){actor=puppet(floor,p.char,false);cast.set(slot,actor)}
    actor.root.visible=true;
    actor.shade.visible=false;
    const stride=(ms-q.open)*.001*(1+.005*seconds)+p.i*.32;
    const running=!ready&&!finished&&!valid&&!early&&!oops;
    actor.animate(small?0:stride,oops?'bonk':winner?'dance':finished?'pose':'',hitPose,running&&!small);
    const lean=small?0:hitPose*.29*sin(PI*hitPose)+.109*brace;
    // A clean chain earns a star jump. The higher hands and colored
    // streamers show a perfect takeoff to the players on either side.
    if(flair>.02)for(const side of [-1,1]){
     const shade=launch?pink:gold;
     for(let j=0;j<4;j++){
      const k=j/4,r=u*(.103-.037*k)*flair;
      twinkle(x+side*u*(1.04-.29*k)*flair,u*(.74+leap*(1-.79*k)),z-u*(.49+.3*k),
       r,r*1.45,r,j%2?white:shade,-pitch,0,side*(k+flair))
     }
    }
    actor.root.position.set(x,u*(.078+leap),z);
    const face=Math.atan2(w*.5-x,h*2.72);
    actor.root.rotation.set(-pitch+.155+lean,face*.75+(small?0:.042*sin(j+t)),lean*.55);
    // A landing belongs to a scored obstacle, not a predicted button
    // press. Keep the shoe shadow on the lane as the runner rises.
    const land=!small&&clear?clamp((elapsed-320)/210):0;
    const settle=sin(PI*land);
    const squash=clamp(1-(age-50)/110)*clamp(age/60);
    const push=oops?1-hitPose*.23:valid?1+.045*lift:1;
    actor.root.scale.set(u*(1+.052*settle+.061*brace),u*(push-(valid?.07*squash:0)-.108*settle-.105*brace),u);
    if(land>0&&land<1){
     const radius=u*(.88+.63*land);
     touchdown(x,1.25,z,radius,radius*.89,1,mine?mint:white,-PI/2);
     for(let k=0;k<6;k++){
      const a=k*PI/3,rr=u*(.06+.13*(1-land));
      trail(x+cos(a)*radius,1.47+.4*u*settle,z+sin(a)*radius*.72,rr,rr,rr,white)
     }
    }
    // Lift the knees so the stride is legible from directly ahead.
    if(running&&!small){
     const step=sin(stride*15);
     actor.rig.position.y+=abs(step)*.093;
     for(let k=0;k<2;k++){
      const foot=actor.feet[k],kick=k?step:-step;
      foot.position.y+=max(0,kick)*.16;
      foot.position.z+=kick*.29;
      foot.rotation.x-=kick*.49
     }
    }else if(valid||early){
     for(let k=0;k<2;k++){
      const dir=k?1:-1;
      actor.feet[k].rotation.x+=lift*.74*dir;
      actor.feet[k].position.y+=lift*(dir>0?.13:.34);
      actor.feet[k].position.z+=lift*(dir>0?.45:-.29);
      actor.arms[k].rotation.z+=(lift*1.2+flair*.84)*dir;
      actor.feet[k].rotation.x+=dir*flair*.41
     }
    }
    pool(x,1.10,z,3.44*u*(1-lift*.30+settle*.068),2.43*u*(1-lift*.26),1,null,-PI/2);
    if(!small&&running){
     for(const side of [-1,1]){
      const f=(stride*2.44+side*.25+1)%1,r=u*(.16-.13*f);
      trail(x+side*u*(.56+.29*f),1.44+.34*u*sin(PI*f),z-u*(.36+1.24*f),r,r,r,0xb1edff)
     }
    }
    if(winner)tiara(x,u*3.16,z,u*.81,u*.81,u*.81,null,-pitch+.13,0,.17);
    for(const {i,left,double,launch} of obstacles){
     const passed=left<0,bonk=passed&&!scored(i);
     if(passed&&launch&&p.to!=null&&!small)continue;
     const f=passed?clamp(-left/350):0;
     const size=min(u*1.48,lane*.39,h*.14)*(1-ease(f));
     const line=z+(left*.001*run)*depth;
     if(line>depth||size<.1)continue;
     const lean=small||!bonk?0:(i%2?-1:1)*f*1.9;
     const base=x+lean*.16*lane;
     pool(base,1.20,line,size*1.94,size*1.85,1,null,-PI/2);
     const height=1.35+(small?0:bonk?.45*sin(f*PI)*u:0);
     if(i===p.roller){
      // Roll on its side, centered on the normal cone's contact line.
      // Twin tails point down the challenged lane even in reduced motion.
      const spin=small?.24:left*.012;
      marker[2](base+size*.6,height+size*.58,line,size,size,size,null,spin,lean,PI/2);
      for(const side of [-1,1]){
       strips(base+side*size*.38,1.32,line+size*1.16,size*.105,.1,size*.98,mint);
       strips(base+side*size*.38,1.32,line+size*2,size*.09,.1,size*.37,pink)
      }
     }else marker[launch?2:Number(double)](base,height,line,size,size,size,null,0,.17,lean)
    }
    // Show the launch flying into the destination lane. Keep it in the
    // foreground and off the track before the next gold stripe opens.
    if(!small&&p.to!=null&&prev===cue?.shot&&elapsed<640){
     const dest=list.findIndex(r=>r.i===p.to),dir=p.to>p.i?1:-1;
     const stop=dest<0?(dir>0?w+u:-u):leftRail+(dest+.5)*lane;
     const f=clamp(elapsed/640),arc=sin(PI*f),size=min(u*1.25,lane*.36,h*.12);
     const cx=x+(stop-x)*ease(f),line=z+depth*.21*f;
     // A dotted ribbon connects the launcher and the defender. End the
     // flight over the destination lane, in front of the next jump.
     for(let k=0;k<8;k++){
      const u=max(0,f-.019*k),radius=size*(.093-k*.008);
      trail(x+(stop-x)*ease(u),size*(.14+sin(PI*u)*.67),z+depth*.21*u,radius,radius,radius,k%2?mint:pink)
     }
     marker[2](cx,size*(.14+arc*.67),line,size,size,size,null,f*PI,0,dir*f*PI*1.5)
    }
    // Bounce an intercepted roller back toward its sender. The deflection
    // carries no new collision or input, even before final score settlement.
    if(!small&&prev===p.roller&&p.from!=null&&(p.returns&(1<<prev))&&elapsed<315){
     const dir=p.from>p.i?1:-1;
     const f=clamp(elapsed/315),dist=lane*.81*dir;
     for(let k=0;k<7;k++){
      const a=max(0,f-k*.04),rr=u*(.17-.017*k)*(1-f);
      trail(x+a*dist,u*(.7+sin(a*PI)*.72),z+u*.9,rr,rr,rr,k%2?white:mint)
     }
    }
    // Quick glints at take-off, a spill at impact, and a checkerboard finish.
    const spark=winner?1:valid&&p.perfect?clamp(1-age/490):oops?hitPose:0;
    if(spark>0&&!small)for(let k=0;k<5;k++){
     const a=2*PI*k/5+spark+(winner?t:0),r=u*(1.48-.38*spark);
     const d=u*.108*spark;
     twinkle(x+cos(a)*r,u*(1.4+.45*sin(a)+leap),z+.9*u,d,d*2,d,
      oops?0xff8062:k%2?white:gold,-pitch,0,a)
    }
   }
   for(const m of batches){
    m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
   renderer.render(scene,camera)
  }
 }
 globalThis.PartyConeArt={create}
})();
