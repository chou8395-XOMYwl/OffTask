// Film sets for the shared floor games. All coordinates are in simulation units.
// Outer walls and spectators stay beyond the reachable floor, even on portrait
// displays. Only the moving parts and score cues change during a round.
(()=>{
const {cos,sin,PI}=Math, tau=2*PI;
const cream=0xfff0ce,white=0xfffcf2,gold=0xffac16,mint=0x1fdec1,red=0xf52b48,
 pink=0xff5280,ink=0x211538,deep=0x32164d,wood=0x9f4c35,blue=0x246add;
const sides=[-1,1];
let ball,can,brick;
globalThis.PartyScenery=(root,id,A)=>{
 if(![3,4,5,7,9,10].includes(id))return;
 const {T,group,mat,mesh,box,ring,fuse,batchParts}=A;
 const still=group(root), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // A shared low-poly bevel catches light along the edges of the toy furniture.
 if(!brick){
  brick=new T.BoxGeometry(1,1,1,3,3,3);
  const {position:p,normal:n}=brick.attributes;
  const v=new T.Vector3(),q=new T.Vector3();
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j);
   for(const axis of ['x','y','z'])if(Math.abs(v[axis])<.4)v[axis]*=2.5;
   q.copy(v).clampScalar(-.416,.416);
   v.sub(q).normalize();q.addScaledVector(v,.084);
   n.setXYZ(j,v.x,v.y,v.z);p.setXYZ(j,q.x,q.y,q.z)
  }
  ball=new T.SphereGeometry(1,12,8);can=new T.CylinderGeometry(1,1,1,24)
 }
 const bead=(g,c,x,y,z,w,h=w,d=w)=>mesh(g,ball,c,x,y,z,w,h,d);
 const disc=(g,c,x,y,z,r,h,d=r)=>mesh(g,can,c,x,y,z,r,h,d);
 const soft=(g,c,x,y,z,w,h,d)=>mesh(g,brick,c,x,y,z,w,h,d);
 const fixed=(...v)=>soft(still,...v);
 const glow=c=>mat(c,-1);
 const jet=glow(0xfffbd8);
 // Small stage lights and crumbs share a bounded draw. The simulation
 // clock controls timing, including after a late join or skipped snapshot.
 function accents(parent,capacity){
  const batch=new T.InstancedMesh(new T.SphereGeometry(1,7,4),glow(0xffffff),capacity);
  const pose=new T.Object3D(),color=new T.Color();
  batch.frustumCulled=false;parent.add(batch);
  return {
   begin(){batch.count=0},
   add(tint,x,y,z,r,h=r,d=r,yaw=0){
    if(r<.003||batch.count>=capacity)return;
    pose.position.set(x,y,z);pose.scale.set(r,h,d);pose.rotation.y=yaw;pose.updateMatrix();
    batch.setMatrixAt(batch.count,pose.matrix);batch.setColorAt(batch.count++,color.setHex(tint))
   },
   end(){
    batch.visible=batch.count>0;
    if(batch.visible)batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
   }
  }
 }
 function copies(model,count){
  const part=model.children[0],batch=new T.InstancedMesh(part.geometry,part.material,count);
  root.remove(model);root.add(batch);batch.frustumCulled=false;
  return batch
 }
 function pot(x,z,base=0){
  disc(still,wood,x,base+.26,z,.34,.52);
  disc(still,0xf9965b,x,base+.49,z,.38,.11);
  for(let i=-2;i<3;i++)bead(still,i%2?0x16a76c:0x54dc70,x+i*.15,base+.77-.04*Math.abs(i),z+.07*(i%2),.152,.46,.118).rotation.z=-i*.5
 }
 function runner(c,z=-4.48){
  fixed(c,0,.04,z,19.8,.24,1);
  for(const s of sides)fixed(c,s*7.78,-.21,-.05,5,.34,8.4)
 }
 function serviceBell(c){
  const g=group(root);
  disc(g,ink,0,.08,0,.456,.1);
  disc(g,c,0,.14,0,.43,.08);
  bead(g,c,0,.17,0,.375,.304,.375);
  disc(g,ink,0,.47,0,.049,.145);
  bead(g,c,0,.556,0,.146,.056,.146);
  bead(g,white,-.159,.395,.161,.045,.029,.068);
  fuse(g,'deskBell'+c);
  return g
 }
 function pizza(){
  // Deep-dish pan, rounded oven crust and rivulets of melted cheese.
  const table=0xc94c45;
  box(still,cream,0,-.95,0,22,.22,14);
  for(let j=-10;j<=10;j++){
   box(still,0xf3bbb0,j,-.837,0,.501,.005,14);
   for(let i=-6;i<=6;i++){
    box(still,table,j,-.83,i,.5,.008,.5);
    box(still,0xf3bbb0,j+.5,-.831,i,.5,.008,.5)
   }
  }
  disc(still,0x883b2f,0,-.81,0,4.6,.04);
  disc(still,0x5c2323,0,-.61,0,4.41,.39);
  disc(still,0xed9b48,0,-.417,0,4.41,.12);
  disc(still,0xdf7024,0,-.36,0,4.22,.115);
  disc(still,0xb74723,0,-.294,0,3.95,.12);
  disc(still,0xe35316,0,-.162,0,3.904,.157);
  for(let j=0;j<48;j++){
   const a=tau*j/48,d=3.83;
   bead(still,j%3?0xf79827:0xf28820,d*cos(a),-.09,d*sin(a),.205,.24+.036*cos(j*32),.354).rotation.y=-a;
   if(j%2)bead(still,0xffc236,4*cos(a),-.168,4*sin(a),.087,.111+.084*sin(j*14),.093)
  }
  // Pizza cutter trails the danger bar just outside the playable radius.
  const blade=group(root.userData.arm||root,4.02,.28,0);
  disc(blade,0x61243a,0,0,0,.385,.101).rotation.z=PI/2;
  disc(blade,0xd6e6f3,0,0,0,.343,.12).rotation.z=PI/2;
  disc(blade,red,0,0,0,.128,.174).rotation.z=PI/2;
  for(let j=0;j<5;j++)disc(blade,0x7894ae,0,.235*cos(tau*j/5),.235*sin(tau*j/5),.041,.138).rotation.z=PI/2;
  fuse(blade,'pizzaWheel');
  for(const s of sides){
   const x=s*5.92;
   // Wedge of basil and a matched pair of chunky salt and chilli shakers.
   disc(still,0x903628,x,-.802,-1.34,.62,.026,.72);
   disc(still,cream,x,-.222,-1.42,.54,1.156);
   disc(still,s<0?red:0x179768,x,-.133,-1.42,.553,.432);
   bead(still,0xafbece,x,.366,-1.42,.52,.31,.52);
   for(let j=0;j<5;j++)bead(still,ink,x+.205*cos(j*tau/5),.646,-1.42+.205*sin(j*tau/5),.05,.016,.05);
   disc(still,0xa03529,x,-.806,1.697,.94,.04);
   disc(still,0x2d9671,x,-.735,1.62,.94,.14);
   disc(still,cream,x,-.642,1.62,.868,.058);
   for(let j=0;j<3;j++){
    const a=tau*j/3;
    bead(still,red,x+.371*cos(a),-.287,1.62+.369*sin(a),.36,.336,.36);
    bead(still,0x37aa31,x+.371*cos(a),.051,1.62+.369*sin(a),.184,.055,.083).rotation.y=a
   }
  }
  const crumbs=accents(root,60);
  return w=>{
   const a=w.sweep||0;
   // The cutter rolls along the crust. Mark the leading edge of the
   // half-second warning on the outer lip, beyond the players' feet.
   blade.rotation.x=a*4.02/.385;
   crumbs.begin();
   const lead=globalThis.PartyCore.pizzaAngle(w.t+.53);
   if(lead>a+.01)for(let j=0;j<3;j++){
    const r=3.82+.22*j,x=r*cos(lead),z=r*sin(lead);
    crumbs.add(ink,x,.196,z,.146,.088,.166,-lead);
    crumbs.add(j===1?white:red,x,.264,z,.12,.093,.132,-lead)
   }
   // A tapering, broken red trail follows the blade. The leading gold
   // dots indicate where to jump. Nothing here advances the hit test.
   if(!reduced&&a>0)for(let j=1;j<=5;j++){
    const b=globalThis.PartyCore.pizzaAngle(w.t-.036*j);
    if(!(b>0))continue;
    for(let n=0;n<7;n++){
     const r=.66+.46*n;
     crumbs.add(j<3?0xff243b:0xff6e36,r*cos(b),.118,r*sin(b),
       .19-.025*j,.026,.066-.009*j,-b)
    }
   }
   if(!reduced&&a>0)for(let j=0;j<12;j++){
    const u=(w.t*2.75+j/12)%1,b=a-.36*u,r=4.04+u*(.3+.16*(j%4));
    crumbs.add(j%3?cream:gold,r*cos(b),.16+(.17+.099*(j%5))*sin(PI*u),r*sin(b),.094*(1-u))
   }
   crumbs.end()
  }
 }
 function hotel(){
  // Velvet, walnut, brass and a small working bank of lift doors.
  runner(0x532950);
  fixed(0x712147,0,.79,-4.76,19.56,1.91,.37);
  const panel=group(root);
  soft(panel,0xffb343,0,0,0,.691,1.738,.056);
  soft(panel,0xc16829,0,0,.045,.557,1.487,.045);
  soft(panel,0xffc34b,0,0,.087,.447,1.39,.033);
  fuse(panel,'hotelDoor');
  const doors=copies(panel,14);
  function lift(index,open){
   for(let j=0;j<2;j++){
    panel.position.set((index-3)*2.42+sides[j]*(.36+.282*open),.942,-4.277);
    panel.scale.x=1-.82*open;panel.updateMatrix();
    doors.setMatrixAt(2*index+j,panel.matrix)
   }
   doors.instanceMatrix.needsUpdate=true
  }
  for(let j=-3;j<=3;j++){
   const x=j*2.42;
   fixed(wood,x,1.04,-4.56,1.77,2.11,.37);
   fixed(gold,x,1.04,-4.368,1.596,1.94,.08);
   fixed(ink,x,.942,-4.311,1.44,1.762,.05);
   lift(j+3,0);
   bead(still,wood,x,2.087,-4.439,.539,.329,.24);
   bead(still,jet,x,2.094,-4.327,.439,.245,.202);
   fixed(0x762c3d,x,2.099,-4.109,.052,.256,.042).rotation.z=.53;
   if(j<3)pot(x+1.21,-4.327,.11)
  }
  for(const s of sides){
   fixed(0x9e2642,6.26*s,.02,.065,1.555,.097,7.69);
   for(const z of [-3.5,-1.25,1.04,3.36]){
    const x=6.09*s;
    disc(still,wood,x,.096,z,.258,.132);
    disc(still,gold,x,.573,z,.066,.93);
    bead(still,gold,x,1.05,z,.139);
    if(z<3)for(let i=0;i<12;i++)bead(still,red,x,.92-.35*sin(i*PI/12),z+.191*i,.076,.082,.143)
   }
   for(const z of [-1.89,1.94]){
    fixed(0x9c174c,7.33*s,.19,z,1.091,.464,2.76);
    fixed(0xc9295c,7.681*s,.66,z,.378,.826,2.76);
    for(const i of sides)fixed(0xffb941,7.29*s,.56,z+i*.71,.467,.255,.672).rotation.z=-s*.44
   }
  }
  const bags=[],bells=[],edges=[];
  for(let i=0;i<3;i++){
   const z=(i-1)*2.65,g=group(root,-4.1,.45,z);
   // A front-facing miniature case with wheels, handle, label and straps.
   soft(g,ink,0,.338,0,.359,.202,.087);
   soft(g,0x412574,0,.312,0,.217,.123,.096);
   soft(g,0x43259c,0,0,0,.859,.598,.299);
   soft(g,0x7b3fe9,0,0,.134,.797,.523,.133);
   for(const s of sides){
    soft(g,pink,.229*s,0,.014,.09,.623,.382);
    bead(g,ink,.304*s,-.31,0,.074)
   }
   soft(g,cream,.055,.028,.218,.191,.191,.033).rotation.z=.25;
   fuse(g,'hotelCase');
   g.rotation.x=-.726;bags.push(g);
   const bell=serviceBell(gold);bell.position.set(4.17,0,z);bells.push(bell);
   for(const s of sides){
    const x=s<0?-4.1:4.17;
    const edge=ring(root,mat(s<0?0xa7fdff:0xffef51,-1),x,.04,z,.741,.041);
    edges.push(edge)
   }
  }
  // Pin the bell to the first frame of each delivery. A porter can run
  // all the way into the adjacent lane before the celebration is over.
  let born;
  const events=[],until=[0,0,0],openings=[0,0,0];
  return (w,t,me)=>{
   const p=w.b[me],boss=!!w.sides&&w.lead===me;
   if(born!==w.born){born=w.born;events.length=0;until.fill(0)}
   for(let j=0;j<w.b.length;j++){
    const q=w.b[j];
    if(q.flashUntil>w.t&&q.flash?.startsWith('Delivered')&&events[j]!==q.flashUntil){
     const lane=Math.max(0,Math.min(2,1+Math.round(q.z/2.65)));
     events[j]=q.flashUntil;until[lane]=Math.max(until[lane],q.flashUntil)
    }
   }
   for(let i=0;i<3;i++){
    const left=Math.max(0,until[i]-w.t,w.saveBell?.lane===i?w.saveBell.at+.75-w.t:0),delivered=left>0;
    const open=reduced?0:Math.min(1,left*6,Math.max(0,.75-left)*6);
    bags[i].position.y=.45+.056*sin(4*t+i);
    bells[i].rotation.z=delivered?.27*sin(t*21):0;
    if(openings[i]!==open){lift(i+2,open);openings[i]=open}
    // The manager can intercept at either end. Porters only need the
    // relevant stations, while the shared display always shows both.
    edges[2*i].visible=!p||boss||!p.bag;
    edges[2*i+1].visible=!p||boss||!!p.bag||delivered;
    edges[2*i+1].scale.setScalar(1+.33*open)
   }
  }
 }
 function soda(){
  runner(0x39968f);
  // A striped awning and a diner counter with jars of soda and cream.
  fixed(0x45bebb,0,.481,-4.557,18,.943,.711);
  fixed(cream,0,.897,-4.439,18,.143,.884);
  for(let j=-14;j<=14;j++){
   const x=j*.566,c=j%2?cream:red;
   fixed(c,x,1.926,-4.682,.569,.143,1.02).rotation.x=.384;
   bead(still,c,x,1.713,-4.215,.283,.167,.13);
   if(j%4===0){
    fixed(cream,x,.957,-4.513,.125,1.731,.165);
    for(let k=1;k<4;k++){
     const u=x+k*.52;
     disc(still,k===2?0xfcc262:0xd93755,u,1.177,-4.36,.152,.393);
     disc(still,cream,u,1.351,-4.36,.16,.051);
     bead(still,white,u,1.388,-4.36,.061)
    }
   }
  }
  for(const s of sides){
   fixed(0xe8455d,s*6.83,.314,.01,.725,.718,8.1);
   for(const z of [-2.5,0,2.5]){
    const x=s*6.184;
    // Three waiting diners either side face the matching serving station.
    bead(still,z===0?0xff9e1e:s>0?0x55dedd:0xaea5ff,x,.679,z,.552,.612,.534);
    for(const k of sides)bead(still,ink,x-.421*s,.912,z+.194*k,.072,.096,.072);
    bead(still,cream,x-.525*s,.775,z,.082,.052,.108);
    fixed(cream,s*5.634,.418,z,.703,.099,1.711);
    disc(still,pink,s*5.651,.487,z+.327,.216,.072);
    disc(still,white,s*5.651,.526,z+.327,.165,.013)
   }
  }
  const cup=group(root);
  disc(cup,red,0,.235,0,.192,.443);
  disc(cup,white,0,.207,0,.197,.127);
  disc(cup,cream,0,.471,0,.222,.083);
  soft(cup,mint,.057,.638,0,.065,.299,.065).rotation.z=-.286;
  bead(cup,pink,-.079,.52,.084,.083);
  fuse(cup,'dinerFloat');
  const bells=copies(serviceBell(gold),6),silver=copies(serviceBell(0x8594b3),6),drinks=copies(cup,6);
  const batches=[bells,silver,drinks],pose=new T.Object3D();
  const stations=Array.from({length:6},(_,i)=>{
   const x=i<3?3.96:-3.96,z=((i%3)-1)*2.5;
   const hot=ring(root,glow(0xffef47),x,.041,z,.727,.066);
   return {x,z,hot}
  });
  return (w,t,me)=>{
   const p=w.b[me];
   for(const batch of batches)batch.count=0;
   for(let i=0;i<stations.length;i++){
    const {x,z,hot}=stations[i];
    // The previous order is derivable even if the first frames after a
    // serve were missed. Do not transfer the drink to a nearby table.
    let active=false,left=0;
    for(const q of w.b){
     if(q.left||q.out)continue;
     if(q.table===i&&q.bag&&(!p||q===p))active=true;
     const previous=(q.table<3?3:0)+(q.table+2)%3;
     if(previous===i&&q.flashUntil>w.t&&q.flash?.startsWith('Served'))left=Math.max(left,q.flashUntil-w.t)
    }
    const served=left>0;
    if(served){
     pose.position.set(Math.sign(x)*5.651,.545,z+.327);pose.rotation.z=0;
     pose.scale.setScalar(reduced?1:Math.max(.01,Math.min(1,left*7,(.75-left)*6)));
     pose.updateMatrix();drinks.setMatrixAt(drinks.count++,pose.matrix)
    }
    hot.visible=active||served;
    hot.scale.setScalar(1.3+.046*sin(7*t));
    const batch=active||served?bells:silver;
    pose.position.set(x,.024,z);pose.rotation.z=served?.264*sin(t*27):0;
    pose.scale.setScalar(p&&active?1.17:active||served?.916:.727);
    pose.updateMatrix();batch.setMatrixAt(batch.count++,pose.matrix)
   }
   for(const batch of batches){
    batch.visible=!!batch.count;
    if(batch.visible)batch.instanceMatrix.needsUpdate=true
   }
  }
 }
 function studio(){
  // The press pit stays off the carpet. An overhead rail camera follows
  // the active spot so the whole scoring area stays visible in the scrum.
  runner(0x401b61);
  for(let i=-17;i<=17;i++){
   fixed(i%2?0xbb1354:0x8f1052,i*.459,.93,-4.644,.488,1.99,.438);
   bead(still,jet,i*.459,1.734,-4.385,.087)
  }
  fixed(gold,0,.271,-4.23,11.481,.129,.168);
  fixed(ink,0,.437,-4.23,11.481,.143,.142);
  const rail=group(root,0,1.1,-4.138);
  function camera(g,scale){
   soft(g,ink,0,0,0,1.164,.784,.396);
   soft(g,0xf74879,0,0,.041,1.126,.679,.405);
   soft(g,deep,0,.34,0,.439,.261,.294);
   soft(g,white,.371,.201,.267,.217,.13,.053);
   disc(g,ink,0,-.033,.324,.324,.207).rotation.x=PI/2;
   disc(g,0x80fffc,0,-.033,.439,.269,.068).rotation.x=PI/2;
   disc(g,deep,0,-.033,.474,.213,.046).rotation.x=PI/2;
   bead(g,white,-.084,.018,.52,.05);
   fuse(g,'photoRail');g.scale.setScalar(scale);g.rotation.x=-.565
  }
  camera(rail,1.327);
  const lamp=bead(rail,jet,.381,.207,.327,.16);
  for(const s of sides){
   for(let i=0;i<5;i++){
    const z=i*1.54-3.1,x=s*6.1;
    disc(still,gold,s*5.45,.335,z,.052,.71);bead(still,cream,s*5.45,.73,z,.121);
    if(i<4)fixed(red,s*5.45,.481,z+.77,.106,.129,1.55);
    disc(still,ink,x,.356,z,.085,.832);
    const press=group(root,x,.92,z);camera(press,.811);press.rotation.y=-1.209*s
   }
  }
  const sight=group(root),ticks=group(sight);
  ring(sight,glow(0x601436),0,.043,0,1.75,.086);
  ring(sight,glow(0xfff55d),0,.067,0,1.75,.055);
  disc(sight,glow(0xfff66c),0,.043,0,.198,.036);
  for(let i=0;i<8;i++){
   const a=tau*i/8;
   box(ticks,white,1.559*cos(a),.096,1.559*sin(a),.224,.052,.092).rotation.y=-a
  }
  fuse(ticks,'snapTicks');
  const lights=accents(root,40);
  return (w,t)=>{
   const a=w.items[0],last=w.flash-w.t;
   if(!a)return;
   rail.position.x=a.x;rail.position.y=1.099+.05*sin(t*4);
   sight.position.set(a.x,0,a.z);
   sight.visible=w.shot!==7;
   lamp.visible=sight.visible&&last<.95;lamp.scale.setScalar(.24+.097*sin(16*t));
   ticks.rotation.y=t*.394;ticks.scale.setScalar(last<.95?.851+.102*sin(10*t):1);
   // Finish the shutter countdown on the velvet ropes, visible even if
   // all twelve players cover the center. No full-screen flash.
   lights.begin();
   for(const side of sides)for(let j=0;j<5;j++){
    const z=j*1.54-3.1;
    if(sight.visible){
     const lit=last<=(5-j)*.32;
     lights.add(lit?0xfff14d:ink,side*5.45,.816,z,.145)
    }
    if(!reduced&&w.photo){
     const age=(w.at-w.photo.at)/1000-.033*j;
     if(age>=0&&age<.29){
      const r=.26*sin(PI*age/.29);
      lights.add(white,side*5.84,1.176,z,r,r*.48,r*.66);
      lights.add(cream,side*5.84,1.176,z,r*.36,r*1.39,r*.66)
     }
    }
   }
   lights.end()
  }
 }
 function observatory(){
  // A toy orrery borders the landing pad. Flat gold halos and pink
  // crosses stay on their actual targets throughout the descent.
  runner(0x28245c);
  for(const side of sides){
   for(let j=0;j<3;j++){
    const x=side*(6.2+.26*j),z=-3.17+j*3;
    const planet=group(still,x,.32,z),r=j===1?.43:.7;
    planet.rotation.z=side*(.25+j*.15);
    bead(planet,[0x62e8ef,0xff8954,0x8789ff][j],0,0,0,r);
    ring(planet,j===1?cream:mint,0,0,0,r*1.42,.067);
    for(const k of sides)bead(planet,ink,k*r*.24,r*.48,r*.83,r*.069,r*.144,r*.069);
    fuse(planet,'skyPlanet'+j)
   }
   for(let i=0;i<5;i++){
    const x=side*(.55+i*1.08);
    fixed(0x6049a8,x,.11,-4.43,.94,.41,.83);
    fixed(i%2?0x67faea:0xffdb65,x,.31,-4.43,.72,.1,.21)
   }
  }
  const face=new T.Shape();
  for(let j=0;j<10;j++){
   const h=j*PI/5,r=j%2?.246:.47;
   face[j?'lineTo':'moveTo'](r*sin(h),r*cos(h))
  }
  face.closePath();
  const geometry=new T.ExtrudeGeometry(face,{depth:.117,bevelThickness:.046,bevelSize:.038,bevelSegments:2});
  const C=globalThis.PartyCore;
  function makeDrop(bad){
   const g=new T.Group(),actor=group(g),pad=group(g),radius=bad?C.rockRange:C.catchRange;
   const color=bad?0xff247a:0xffdf32;
   ring(pad,glow(color),0,.053,0,radius,.053);
   if(bad){
    for(const d of sides)soft(pad,glow(0xff65a3),0,.062,0,.186,.028,1.173).rotation.y=d*.79;
    bead(actor,0xfb2566,0,0,0,.399);
    for(let j=0;j<7;j++)bead(actor,0xb2185f,.342*cos(j*tau/7),.343*sin(j*tau/7),-.061,.117);
    for(const d of sides){
     bead(actor,white,d*.131,.038,.374,.116,.122,.041);
     bead(actor,ink,d*.111,.022,.409,.054,.073,.018);
     soft(actor,ink,d*.136,.154,.398,.295,.061,.051).rotation.z=.41*d
    }
    bead(actor,ink,0,-.143,.365,.118,.047,.033)
   }else{
    mesh(actor,geometry,0xffc00b,0,0,0);
    for(const d of sides){
     bead(actor,ink,d*.102,.02,.158,.038,.069,.022);
     bead(actor,pink,d*.177,-.065,.157,.064,.031,.014);
     soft(pad,glow(0xfff3b5),d*.772,.061,0,.222,.034,.108)
    }
    bead(actor,ink,0,-.069,.16,.05,.046,.022);
    bead(actor,pink,0,-.089,.18,.032,.018,.01)
   }
   fuse(actor,bad?'grumpyMeteor':'smileyStar');
   fuse(pad,bad?'meteorCross':'goldCatch');
   const countdown=ring(g,glow(bad?0xffadcd:0xfff8bd),0,.068,0,radius,.026);
   // Each type costs three draws, independent of the number of
   // landing sites. Keep the warning rings unlit on dark screens.
   const batch=m=>{
    const o=new T.InstancedMesh(m.geometry,m.material,bad?4:8);
    o.frustumCulled=false;root.add(o);return o
   };
   const mark=batch(pad.children[0]);
   mark.material=new T.MeshBasicMaterial({vertexColors:true});
   return {body:batch(actor.children[0]),mark,clock:batch(countdown)}
  }
  const pool=[makeDrop(false),makeDrop(true)],parts=pool.flatMap(Object.values),pose=new T.Object3D();
  function draw(batch,x,y,z,size,pitch=0,yaw=0,roll=0){
   pose.position.set(x,y,z);pose.rotation.set(pitch,yaw,roll);pose.scale.setScalar(size);pose.updateMatrix();
   batch.setMatrixAt(batch.count++,pose.matrix)
  }
  return (w,t)=>{
   for(const part of parts)part.count=0;
   for(const a of w.items){
    if(a.kind!=='meteor'&&a.kind!=='rock')continue;
    const rock=a.kind==='rock',impact=rock?w.rocksAt:w.meteorAt;
    const {body,mark,clock}=pool[+rock];
    const left=impact-(w.visualT??w.t),life=Math.max(0,Math.min(1,1+left/.33));
    if(!life)continue;
    const f=Math.max(0,Math.min(1,left/(impact-w.skyStart)));
    if(left>0){
     draw(mark,a.x,0,a.z,1);
     draw(clock,a.x,.068,a.z,.1+.89*f,PI/2)
    }
    // At the steep phone camera a high object would overlap the next
    // row. Bound the arc, then accelerate through the last half second.
    draw(body,a.x,.25+1.61*Math.sqrt(f),a.z,life,-.84,.23*cos(t*3+a.z),.166*sin(t*4+a.x))
   }
   for(const part of parts){
    part.visible=part.count>0;
    if(part.visible)part.instanceMatrix.needsUpdate=true
   }
  }
 }
 function lounge(){
  // A sunny play room with a bay window, stuffed sofa and low bookshelves.
  runner(0xbf6d49);
  fixed(0x6bbcae,0,1.009,-4.819,19.66,2.396,.357);
  for(let i=-3;i<=3;i++){
   const x=i*2.433;
   fixed(cream,x,1.21,-4.65,2.082,1.719,.2);
   fixed(0x85dafa,x,1.21,-4.548,1.854,1.528,.1);
   fixed(white,x,1.21,-4.471,.076,1.528,.05);
   fixed(white,x,1.21,-4.471,1.854,.076,.05)
  }
  fixed(0xe75846,0,.456,-4.485,4.038,1.181,.663);
  fixed(0xfa7a4d,0,.27,-4.218,4.017,.538,.517);
  for(const s of sides){
   fixed(0xf87852,s*1.967,.346,-4.377,.385,.884,.789);
   fixed(0xf7c538,s*1.193,.697,-4.218,.677,.657,.247).rotation.z=.271*s;
   pot(s*3.246,-4.338,.11);pot(s*6.161,3.349);
   fixed(wood,s*6.49,.411,-.515,1.74,.887,5.859);
   for(let j=-3;j<=3;j++){
    fixed(0x763e43,s*6.035,.395,j*.786-.55,.91,.728,.696);
    for(let i=0;i<4;i++)fixed([mint,pink,blue,gold][(i+j+4)%4],s*5.81,.3,j*.786+i*.15-.783,.573,.347+.256*Math.abs(cos(j+i)),.117)
   }
   fixed(0xe7b27a,s*6.49,.899,-.515,1.828,.125,5.973)
  }
  const vac=group(root),hull=group(vac),wheels=[];
  disc(hull,ink,0,.156,0,.766,.246);
  disc(hull,white,0,.321,0,.742,.163);
  disc(hull,red,0,.421,0,.718,.131);
  disc(hull,ink,0,.484,0,.606,.042);
  for(const s of sides){
   // Keep the eyebrows on the top panel so the charge reads at any heading.
   bead(hull,0xfff9bc,s*.233,.527,.078,.101,.043,.153);
   box(hull,0xf62446,s*.211,.543,-.117,.365,.054,.086).rotation.y=s*.485;
   soft(hull,0xffdf4d,s*.318,.247,.66,.188,.104,.11);
   const brush=group(vac,s*.573,.098,.47);
   for(let j=0;j<4;j++)soft(brush,j%2?red:cream,0,0,0,.521,.058,.084).rotation.y=j*PI*.25;
   fuse(brush,'brush');wheels.push(brush)
  }
  fuse(hull,'vacuum');
  const beacon=bead(vac,glow(0xff234c),0,.557,-.418,.13,.11,.13);
  const danger=ring(vac,glow(0xff2539),0,.038,0,.94,.045);
  const charge=accents(vac,30);
  return (w,t)=>{
   const a=w.items[0];if(!a)return;
   vac.position.set(a.x,0,a.z);vac.rotation.y=Math.atan2(a.dx||0,a.dz||0);
   const stun=w.bonkUntil-w.t,flat=stun>0&&!reduced?Math.max(0,stun-.71)*1.8:0;
   hull.scale.set(1+flat*.17,1-flat*.64,1+flat*.17);
   hull.rotation.z=stun>0?.22*sin(23*t)*stun:0;
   hull.rotation.x=w.lock&&w.t<w.lock.launch?-.066*Math.abs(sin(22*t)):0;
   wheels[0].rotation.y=t*8;wheels[1].rotation.y=-t*8;
   beacon.visible=!!w.lock;beacon.scale.setScalar(.158+.063*sin(17*t));
   danger.material=w.lock?glow(0xff1733):glow(0xff5f36);
   // Fill the vacuum's rear gauge toward its face, then leave a dust
   // wake only along the part of the locked path already traveled.
   charge.begin();
   if(w.lock){
    const q=w.lock,u=Math.max(0,(w.t-q.start)/(q.launch-q.start)),run=u>=1;
    for(const side of sides)for(let j=0;j<6;j++){
     const b=.24+.342*j,x=.686*side*sin(b),z=-.686*cos(b);
     charge.add(run?red:j<6*u?0xffef47:ink,x,.536,z,.097,.068,.094)
    }
    if(run&&!reduced){
     const travel=Math.hypot(a.x-q.fromX,a.z-q.fromZ);
     for(let j=0;j<12;j++){
      const f=(3.4*w.t+j/12)%1,d=.58+f*1.46;
      if(d>travel+.58)continue;
      charge.add(j%3?cream:white,sides[j%2]*(.286+.32*f),.113+.23*f,-d,.154*(1-f),.131*(1-f),.281*(1-f))
     }
    }
   }
   charge.end()
  }
 }
 const animate=({3:pizza,4:hotel,5:soda,7:studio,9:observatory,10:lounge})[id]();
 batchParts(still);
 return (w,t,me)=>animate(w,reduced?0:t,me)
};
// Pin the number to the bell, above the drink badges and route trails.
// Only the TV needs all six pins. A runner sees just their destination.
globalThis.PartyScenery.bellPins=(c,W,H,w,me,scene)=>{
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 w.items.forEach((bell,i)=>{
  if(bell.kind!=='bell'||me>=0&&w.b[me]?.table!==i)return;
  const [a,b,u]=scene.project(bell.x,bell.z);
  const r=Math.min(30,Math.max(11,u*.325));
  const x=Math.max(r+3,Math.min(W-r-3,a)),y=Math.max(r+3,Math.min(H-r-3,b-Math.max(r*2.05,u*.98)));
  c.fillStyle=globalThis.PartyCore.bellTint(i);c.strokeStyle='#29124c';c.lineWidth=Math.max(2,r*.16);
  c.beginPath();c.arc(x,y,r,Math.PI*.72,Math.PI*2.28);
  c.lineTo(x,y+r*1.48);c.closePath();c.fill();c.stroke();
  c.font='1000 '+Math.round(r*1.48)+'px system-ui';c.fillStyle='#29124c';
  c.fillText(String(globalThis.PartyCore.bellNumber(i)),x,y+r*.04);
  // Keep the symbol on the inside edge on narrow phone displays.
  const ax=x+Math.sign(-bell.x)*1.48*r;
  c.fillStyle=globalThis.PartyCore.bellTint(i);c.beginPath();
  if(i%3===0)c.arc(ax,y,r*.42,0,tau);
  else {
   c.moveTo(ax,y-r*.53);
   if(i%3===1){c.lineTo(ax+r*.5,y+r*.43);c.lineTo(ax-r*.5,y+r*.43)}
   else {c.lineTo(ax+r*.48,y);c.lineTo(ax,y+r*.53);c.lineTo(ax-r*.48,y)}
   c.closePath()
  }
  c.fill();c.stroke()
 });
 c.restore()
};
// Short shared reactions. Use exactly the replicated hit and serve clocks
// thousands of miles away or on the other side of the sofa. Nothing in the
// overlay changes the contest or measures when a press arrived.
globalThis.PartyScenery.hud=(c,W,H,s,w,ms,scene,quiet)=>{
 const g=w.g;
 if(g!==3&&g!==4&&g!==5&&g!==6&&g!==8&&g!==10)return;
 const t=w.visualT??w.t,me=s.me,project=(x,z,y=.1)=>scene.project(x,z,y);
 const bounded=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
 const ink='#281344',yellow='#ffdf29',teal='#62ffe4',milk='#fffdf5';
 const icon=i=>globalThis.PartyCore.icons?.[s.people[i]?.char]||'P'+(i+1);
 const scale=u=>bounded(u*.255,11,W>900?24:17);
 const seat=i=>'#'+(globalThis.PartyArt?.inks?.[i]??0xff34a9).toString(16).padStart(6,'0');
 function stamp(text,x,y,h,color=milk,max=h*5){
  x=bounded(x,max/2+2,W-max/2-2);y=bounded(y,h,H-h);
  c.font='1000 '+Math.round(h)+'px system-ui';c.lineWidth=h*.27+1;
  c.strokeStyle=ink;c.fillStyle=color;
  c.strokeText(text,x,y,max);c.fillText(text,x,y,max)
 }
 function token(text,x,y,r,color=yellow){
  c.fillStyle=color;c.strokeStyle=ink;c.lineWidth=bounded(r*.18,1.6,4);
  c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.stroke();
  c.font='1000 '+Math.round(r*1.44)+'px system-ui';c.fillStyle=ink;
  c.fillText(text,x,y+r*.034,1.72*r)
 }
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineCap=c.lineJoin='round';
 if(g===4&&w.sides){
  const boss=w.b[w.lead];
  if(boss&&!boss.left){
   // The manager needs one more tag than the amount that would tie
   // the porters. Label the actual catch total if already ahead.
   let total=0;
   for(const p of w.b)if(!p.left&&p!==boss)total+=p.score;
   const unit=w.tagValue||1,count=Math.round(boss.score/unit),target=Math.floor(total/unit)+1;
   // In a crowd, use the empty elevator lintel for a steady callout.
   // It stays clear of the runner labels as the manager crosses lanes.
   const crowded=w.b.length>6;
   const [x,y,u]=crowded?project(0,-4.57,.43):project(boss.x,boss.z),a=scale(u);
   const line=crowded?y:y+.85*u;
   const charge=globalThis.PartyCore.bellCharge(w);
   if(charge){
    const left=charge===2?w.alarmUntil-t:boss.firstSteal+1.25-t;
    const title=charge===2?'TEAM DING!':'1/2 STEALS';
    stamp(title,x,line,a*1.08,charge===2?teal:yellow,7.4*a);
    // Two short slots above the target. Drain the fuse as the team
    // rescue expires. Everyone sees the same clock, including the boss.
    for(let k=0;k<2;k++){
     const l=x+(k-1)*3.18*a;
     c.fillStyle=ink;c.fillRect(l,line+a*.65,3.1*a,.46*a);
     c.fillStyle=k<charge?charge===2?teal:yellow:'#66597b';
     c.fillRect(l+.08*a,line+a*.72,2.94*a*(k===charge-1?bounded(left/1.25,0,1):1),a*.32)
    }
   }
   else if(!crowded||!(w.teamBell&&t-w.teamBell.at<.84)){
    const lead=count>=target?(crowded?'Manager leads':'LEAD'):(target-count)+' to lead';
    stamp(lead,x,line,a,count>=target?yellow:milk,(crowded?8.6:5.4)*a)
   }
  }
  // The approaching manager is already ringed in red. Highlight the
  // porter who can counter in mint, with a shrinking gold time arc.
  for(const p of w.b){
   if(!(p.dingUntil>t)||p.wait||!p.bag||p.left||p.guard||me>=0&&w.b[me]!==p)continue;
   const [x,y,u]=project(p.x,p.z),r=.68*u,a=scale(u);
   c.beginPath();c.ellipse(x,y,r,.77*r,0,0,tau);
   c.strokeStyle=ink;c.lineWidth=a*.37;c.stroke();c.strokeStyle=teal;c.lineWidth=a*.21;c.stroke();
   c.beginPath();c.ellipse(x,y,r,.77*r,0,-PI/2,-PI/2+tau*bounded((p.dingUntil-t)/.45,0,1));
   c.strokeStyle=yellow;c.stroke();
   if(me>=0)stamp('DING!',x,y-1.36*u,a*1.1,yellow,3.5*a)
  }
  const block=w.saveBell,rally=w.teamBell;
  if(rally&&t>=rally.at&&t-rally.at<.84){
   const [x,y,u]=project(4.17,0,.69),a=scale(u);
   token(icon(rally.by),x,y-.65*u,a*1.17,teal);
   stamp('TEAM DING!',x,y+.18*u,a,teal,6.8*a)
  }else if(block&&t>=block.at&&t-block.at<.81){
   const [x,y,u]=project(4.17,2.65*(block.lane-1),.69);
   const a=scale(u),lift=quiet?0:.28*u*sin((t-block.at)*PI/.81);
   token(icon(block.by),x,y-.53*u-lift,a*1.17,teal);
   stamp('DING!',x,y+.18*u,a,yellow,3.2*a)
  }
 }
 if(g===5){
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i],bell=w.items[p.table];
   if(p.left||!bell||!p.bag||me>=0&&me!==i)continue;
   const [x,y,u]=project(p.x+.43,p.z+.15,.59);
   const r=bounded(u*.195,8,20),n=globalThis.PartyCore.bellNumber(p.table);
   // Same number on the controller, drink and destination. Keep the
   // short wrong-table assist private to avoid a web of crossing arrows.
   if(me===i&&Math.abs(p.x)>2.7&&w.items.some(a=>a!==bell&&a.kind==='bell'&&Math.hypot(a.x-p.x,a.z-p.z)<1.31)){
    const [x1,y1]=project(p.x,p.z),[x2,y2]=project(bell.x,bell.z);
    const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy)||1,step=bounded(.43*u,14,44);
    for(let j=.47*u+(quiet?0:(ms%440)/440*step);j<length-.5*u;j+=step){
     const q=j/length;
     c.beginPath();c.arc(x1+q*dx,y1+q*dy,step*.145,0,tau);
     c.strokeStyle=ink;c.lineWidth=2.5;c.stroke();c.fillStyle=yellow;c.fill()
    }
   }
   token(String(n),x,y,r,globalThis.PartyCore.bellTint(p.table));
   const mate=w.b[p.relaySeat];
   if(p.relayUntil>t&&mate&&!mate.left&&mate.served===p.relayOrder){
    token('×2',x+r*1.55,y-r*.68,r*.82,teal)
   }else if(!p.wait&&globalThis.PartyCore.cupMate(w,p)){
    stamp('SAVE!',x,y-r*1.85,r*1.16,teal)
   }
  }
 }
 if(g===6){
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];if(p.left)continue;
   const landed=p.struck&&t>=p.swingAt&&t-p.swingAt<.46;
   const hit=t>=p.bonkAt&&t-p.bonkAt<.46;
   if(!landed&&!hit)continue;
   const [x,y,u]=project(p.x,p.z),size=scale(u)*(w.b.length>6?.92:1.12);
   const from=hit?(p.shoveBy??i):i;
   const k=(t-(hit?p.bonkAt:p.swingAt))/.46,impact=quiet?1:.52+.61*sin(PI*Math.sqrt(k));
   c.save();c.translate(x,y-(hit?1.4:1.15)*u);c.rotate(hit?.17:-.17);
   c.scale(impact,impact);c.globalAlpha=bounded((1-k)*6,0,1);
   c.beginPath();
   for(let j=0;j<22;j++){
    const a=tau*j/22,r=j%2?.71:1;
    const dx=size*1.75*r*cos(a),dy=size*1.05*r*sin(a);
    if(j)c.lineTo(dx,dy);else c.moveTo(dx,dy)
   }
   c.closePath();c.fillStyle=seat(from);c.strokeStyle=ink;c.lineWidth=2.6;c.stroke();c.fill();
   c.fillStyle=milk;c.strokeStyle=ink;c.lineWidth=size*.18;
   const label=hit?'BAM!':'+1';
   c.font='1000 '+Math.round(size*.93)+'px system-ui';
   c.strokeText(label,0,0,size*2.45);c.fillText(label,0,0,size*2.45);c.restore()
  }
 }
 if(g===3||g===10){
  for(const p of w.b){
   if(p.left)continue;
   if(p.air&&!scene.match&&globalThis.PartyCore.chargedLanding(w,p)){
    const [x,y,u]=project(p.x,p.z,0),r=globalThis.PartyCore.landingRadius*u;
    c.beginPath();c.ellipse(x,y,r,r*(scene.tilt||.86),0,0,tau);
    c.lineWidth=3;c.strokeStyle=yellow;c.stroke()
   }
   const dt=t-p.comboAt;
   if(dt>=0&&dt<.68){
    const [x,y,u]=project(p.x,p.z),h=scale(u);
    stamp('BUMP +1',x,bounded(y-u*(1.09+(quiet?0:.41*dt)),H*.14+h,H*.84),h,yellow,h*4.75)
   }
  }
 }
 if(g===8&&w.claw?.phase==='aim'){
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];
   if(p.left||w.lead===i||p.started&&!(t-p.awakeAt<.55))continue;
   const [x,y,u]=project(p.x,p.z),a=scale(u),awake=p.started;
   const lift=quiet?0:awake?.44*u*sin((t-p.awakeAt)*PI/.55):.06*u*cos(3*t+i);
   stamp(awake?'✓':'Zz',x+u*.35,y-u*.85-lift,1.14*a,awake?teal:milk,1.72*a)
  }
 }
 if(g===10){
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i],age=t-p.snagAt;
   if(p.left||!(age>=0&&age<.86))continue;
   const [x,y,u]=project(p.x,p.z),a=scale(u);
   const label=me===p.snagFrom?'P'+(i+1)+' stole it!':(me===i?'YOU':'P'+(i+1))+' +1';
   stamp(label,x,y-u*(1.09+(quiet?0:.52*age)),a,yellow,a*(me===p.snagFrom?6.2:4))
  }
 }
 c.restore()
};
})();
