// Arena extensions. Each factory is called once when its room first opens.
// Decorative props stay behind the playable volume. Only score cues, water
// and checkpoint beacons update, all from the existing replicated game state.
(()=>{
 const {PI,sin,cos,hypot,max,min}=Math,TAU=PI*2,sides=[-1,1];
 const white=0xfff9e5,lemon=0xffe940,gold=0xffa306,cream=0xffdb94,
  pink=0xff3976,aqua=0x31f4e6,navy=0x2b1953,teal=0x0b9eac,red=0xeb2250;
 let shapes;
 function molds(T){
  // A soft-edged block. Leave the faces flat so long rails catch a clean
  // specular strip instead of looking like stretched spheres.
  const soft=new T.BoxGeometry(1,1,1,3,3,3);
  const p=soft.attributes.position,n=soft.attributes.normal;
  const v=new T.Vector3(),d=new T.Vector3();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);
   d.set(Math.abs(v.x)>.4?Math.sign(v.x):0,Math.abs(v.y)>.4?Math.sign(v.y):0,Math.abs(v.z)>.4?Math.sign(v.z):0).normalize();
   v.set(Math.sign(v.x)*.36,Math.sign(v.y)*.36,Math.sign(v.z)*.36).addScaledVector(d,.14);
   p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,d.x,d.y,d.z)
  }
  return {soft,bead:new T.SphereGeometry(1,9,6),mini:new T.SphereGeometry(1,7,4),can:new T.CylinderGeometry(1,1,1,14),
   lamp:new T.SphereGeometry(1,8,5),hoop:new T.TorusGeometry(1,.13,6,24)}
 }
 function stage(parent,A){
  const {T,mesh,mat,group,box}=A;
  if(!shapes)shapes=molds(T);
  const root=group(parent),paint=group(root),reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pad=(...args)=>mesh(paint,shapes.soft,...args);
  const block=(...args)=>box(paint,...args);
  // Tiny fruit stems and teddy faces get a much cheaper mold.
  const bead=(...args)=>mesh(paint,args[4]<.17?shapes.mini:shapes.bead,...args);
  const can=(c,x,y,z,r,h)=>mesh(paint,shapes.can,c,x,y,z,r,h,r);
  const hoop=(c,x,y,z,r)=>mesh(paint,shapes.hoop,c,x,y,z,r);
  // Only small unmapped light balls use an unlit material. Instance counts
  // can change each frame, so their bounds must not depend on the first one.
  function lamps(cap){
   const o=new T.InstancedMesh(shapes.lamp,mat(0xffffff,-1),cap);
   o.frustumCulled=false;root.add(o);
   const pose=new T.Object3D(),col=new T.Color();
   return {
    reset(){o.count=0},
    put(c,x,y,z,a,b=a,h=a){
     if(o.count>=cap||a<.002)return;
     pose.position.set(x,y,z);pose.scale.set(a,b,h);pose.updateMatrix();
     o.setMatrixAt(o.count,pose.matrix);o.setColorAt(o.count++,col.setHex(c))
    },
    end(){
     o.visible=o.count>0;
     if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
    }
   }
  }
  return {...A,root,paint,reduced,pad,block,bead,can,hoop,lamps}
 }
 function market(A){
  const {root,pad,block,bead,lamps,group,box,mesh,arc,fuse,reduced}=A;
  const fruit=[0xe32947,0x8bc829,0xffa415,0x9d55e0,0xffca30,0x65bd55];
  // Produce stands wrap three sides. Large enough fruit to read as bunches
  // from a couch, with every crate on the far side of a teal bumper.
  for(const s of sides){
   block(0xc87545,s*6.4,.28,-4.8,9.18,1.07,1.54);
   block(0xe08241,s*8.1,-.31,0,5.65,.47,8.43);
   for(let j=0;j<5;j++){
    const x=s*(2.56+j*1.77),c=fruit[(j+(s>0?2:0))%fruit.length];
    for(let row=0;row<2;row++){
     const z=-4.31-row*.61,y=.34+row*.42;
     pad(0xffbe77,x,y-.13,z,1.75,.49,.71);
     block(0x953922,x,y+.12,z,1.59,.074,.49);
     pad(cream,x,y,z+.34,1.7,.068,.06);
     for(let i=-1;i<=1;i++){
      const a=x+i*.526;
      bead(c,a,y+.28,z,.263,.255,.248);
      bead(0x488f25,a+.05,y+.518,z,.107,.04,.088).rotation.z=.55
     }
     for(const k of sides)bead(c,x+k*.26,y+.49,z-.139,.258,.25,.219)
    }
   }
   for(let j=0;j<5;j++){
    const z=-3.18+j*1.65,c=fruit[(j+(s>0?3:0))%fruit.length];
    pad(0xffb04d,s*6.23,.095,z,1.61,.58,1.58);
    block(0x85303a,s*6.24,.39,z,1.4,.014,1.39);
    for(let i=0;i<4;i++){
     const x=s*(5.92+(i%2)*.624);
     bead(c,x,.58,z+(i<2?-.31:.31),.307,.32,.307);
     bead(0x409a30,x+.072,.884,z+(i<2?-.31:.31),.159,.046,.071).rotation.z=.39
    }
    bead(c,s*6.24,.86,z,.321,.321,.323);
    pad(0xfafeec,s*5.55,.365,z,.17,.09,.46);
    pad(j%2?red:teal,s*5.54,.412,z,.116,.032,.24);
    // Color-blocked shelf cartons beyond the fresh produce aisle.
    pad(0xffb653,s*8.55,.17,z,2.83,.71,1.58);
    for(let i=0;i<4;i++){
     const x=s*(7.6+i*.628),h=.53+.22*(i%2);
     pad(fruit[(i+j)%6],x,.51+h/2,z,.545,h,1.27);
     block(0xffefd0,x,.55+h,z,.446,.044,.381)
    }
   }
   for(let j=0;j<7;j++)pad(teal,s*5.293,.123,-3.54+j*1.18,.339,.39,1.17);
   pad(0x75f0d6,s*5.28,.301,0,.14,.045,8.1);
   // Frame the bonus sign above the bumper, clear of the pickups.
   pad(gold,s*1.48,.557,-4.22,.342,1.46,.51);
   pad(lemon,s*1.47,.61,-3.991,.123,1.19,.085);
   bead(gold,s*1.376,1.22,-4.22,.284,.277,.258);
   pad(teal,s*3.42,.12,-4.034,3.64,.326,.281)
  }
  pad(teal,0,.003,4.127,10.66,.273,.32);
  pad(0x117778,0,-.336,4.145,10.67,.448,.305);
  block(0x8afbe6,0,.109,4.096,10.31,.064,.078);
  pad(gold,0,1.276,-4.21,2.887,.426,.536);
  pad(0xffd636,0,1.328,-3.969,2.845,.149,.092);
  pad(0x106a84,0,.558,-4.726,3.07,1.516,.27);
  for(let j=-7;j<=7;j++)block(0x248aa1,.181*j,.592,-4.554,.093,1.239,.066);
  // Molded shopping cart pictogram, tilted toward the gameplay camera.
  const sign=group(root,0,1.168,-3.829);
  sign.rotation.x=-.66;
  mesh(sign,shapes.soft,cream,0,0,0,1.511,.951,.222);
  mesh(sign,shapes.soft,0xff7402,0,0,.059,1.383,.842,.215);
  arc(sign,white,[[-.405,.261,.189],[-.258,.244,.19],[-.132,-.129,.19],[.249,-.126,.19],[.322,.128,.19],[-.185,.135,.19]],.035);
  box(sign,white,.055,0,.189,.458,.048,.054);
  for(const s of sides){
   mesh(sign,shapes.bead,white,.185*s+.05,-.232,.19,.064);
   box(sign,white,s*.078+.049,0,.19,.049,.247,.042)
  }
  fuse(sign,'market-cart-symbol');
  const lights=lamps(72);
  return (w,t,me)=>{
   lights.reset();
   // The third item pays anywhere. Keep the marquee off the road and
   // throw a pair of green chasers out from the cart on every payout.
   let pulse=0;
   for(const p of w.b){
    const age=w.t-p.bankedAt;
    if(!p.left&&age>=0&&age<.62)pulse=max(pulse,1-age/.62)
   }
   for(const side of sides)for(let j=0;j<10;j++){
    const hit=pulse>0&&(reduced||Math.abs(j-12*(1-pulse))<2.1);
    lights.put(hit?0x69ffba:j%2?white:lemon,side*(1.72+j*.354),.319,-3.96,hit?.124:.068)
   }
   // Aim inward from outside the prize silhouette. The moving glint
   // disappears during restock and still reads when a cart masks the toy.
   for(const item of w.items){
    if(item.readyAt>w.t||item.kind!=='apple'&&item.kind!=='coin')continue;
    const coin=item.kind==='coin',r=.405+(reduced?0:.037*cos(5*t+item.z));
    for(const side of sides){
     const x=item.x+side*r;
     lights.put(navy,x,.063,item.z,.112,.041,.213);
     lights.put(coin?lemon:aqua,x,.096,item.z,.072,.034,.171)
    }
   }
   lights.end();
   sign.scale.setScalar(1+(reduced?0:.14*sin(PI*pulse)))
  }
 }
 function lagoon(A){
  const {T,root,paint,mesh,mat,group,fuse,lamps,reduced}=A;
  const water=group(root);
  // Water beyond the ring sits below the active island. Its fixed scenery
  // keeps its size as the actual scoring rim shrinks from launch to launch.
  mesh(water,new T.PlaneGeometry(48,48),mat(0x29b6d1,-1),0,-.83,0).rotation.x=-PI/2;
  const rim=new T.TorusGeometry(5.056,.177,8,8,TAU/24);
  for(let j=0;j<24;j++){
   const m=mesh(paint,rim,j%2?0xff415d:0xfffbea,0,.034,0);
   m.rotation.set(PI/2,0,j*TAU/24)
  }
  mesh(paint,new T.TorusGeometry(5.036,.248,8,64),0x1398d9,0,-.269,0).rotation.x=PI/2;
  const rafts=[];
  for(const s of sides){
   // Lane slides curve down to the pool outside the back corners.
   const start=[new T.Vector3(7.95*s,1.48,-3.98),new T.Vector3(6.84*s,1.4,-3.84),
    new T.Vector3(5.69*s,.54,-3.39),new T.Vector3(4.74*s,-.22,-3.18),
    new T.Vector3(4.021*s,-.425,-4.033)];
   const tube=(path,r,c)=>mesh(water,new T.TubeGeometry(new T.CatmullRomCurve3(path),18,r,10,false),c,0,0,0);
   tube(start,.469,s<0?0xeb3979:0xff9724);
   for(const sign of sides)tube(start.map(pt=>new T.Vector3(pt.x,pt.y+.302,pt.z+sign*.375)),.128,lemon);
   for(const x of [6.66,7.94]){
    mesh(water,shapes.can,0xfff9de,x*s,.172,-3.94,.114,2.28,.114)
   }
   const raft=group(water,s*6.693,-.657,s*1.136);
   mesh(raft,shapes.hoop,0xff8a0a,0,0,0,.926,.954,1.394).rotation.x=PI/2;
   mesh(raft,shapes.bead,lemon,.586*s,.335,0,.534);
   mesh(raft,shapes.bead,gold,.597*s,.272,.475,.247,.127,.289);
   for(const j of sides)mesh(raft,shapes.bead,navy,.59*s+.198*j,.484,.482,.061,.109,.047);
   mesh(raft,shapes.bead,lemon,-.958*s,.151,0,.269,.313,.287);
   fuse(raft,'duckTube'+s);rafts.push(raft)
  }
  for(let j=0;j<93;j++){
   const x=11.4*sin(j*34.24),z=7.52*cos(j*28.444);
   if(x*x+z*z>30)mesh(water,shapes.bead,mat(j%2?0x60def0:0x42cfed,-1),x,-.792,z,.192+(j%8)*.057,.021,.072)
  }
  A.batchParts(water);
  const drops=lamps(144);
  return (d,t)=>{
   water.scale.set(5/d.edge,1,5/d.edge);
   if(reduced)t=0;
   drops.reset();
   for(let i=0;i<rafts.length;i++){
    const raft=rafts[i];raft.position.y=-.658+.058*cos(2*t+i);raft.rotation.set(.083*sin(2.22*t),.16*cos(.96*t+i),-.061*cos(1.78*t))
   }
   for(const p of d.b){
    // Project a danger arc onto the pool lip itself, where it stays
    // visible behind a crowd. Private aim vectors never drive these lights.
    if(!p.out&&!p.left&&hypot(p.x,p.z)>d.edge-.9){
     const angle=Math.atan2(p.z,p.x),outward=p.x*p.vx+p.z*p.vz>.04;
     for(let j=-3;j<=3;j++){
      const a=angle+j*.053,size=(4-Math.abs(j))*.021+.056;
      drops.put(j===0?white:outward?0xff2640:lemon,5.06*cos(a),.248,5.06*sin(a),size,outward?.156:.078,size)
     }
    }
    const age=d.tick-p.fell;
    if(!p.out||age<0||!(age<=34)||reduced)continue;
    const u=age/34;
    for(let j=0;j<12;j++){
     const a=j*2.4,r=.22+u*(.77+(j%4)*.2),h=.21+sin(PI*u)*(.72+.31*(j%3)),size=.131*(1-u);
     drops.put(j%2?white:0x8afaff,p.x*5/d.edge+cos(a)*r,h,p.z*5/d.edge+sin(a)*r,size,size*1.48,size)
    }
   }
   drops.end()
  }
 }
 function carnival(A){
  const {pad,can,bead,block,root,group,mesh,fuse,lamps,reduced}=A;
  // Giant high-striker machines bookend the ring. Each registers blows
  // delivered on its own half of the stage, including multi-player steals.
  const bells=[];
  for(const s of sides){
   const tone=s===1?pink:teal,x=s*6.49;
   pad(navy,x,-.227,0,2.39,.651,7.97);
   pad(tone,x,.057,0,2.06,.234,7.55);
   pad(0x512076,x,.197,-.11,1.733,.177,6.82);
   pad(navy,x,.279,-.16,.728,.103,5.88);
   for(const k of sides){
    pad(cream,x+k*.349,.321,-.135,.058,.064,5.63);
    for(let i=0;i<7;i++)block(cream,x+k*.531,.315,-2.1+i*.673,.146+(i%2)*.17,.06,.071)
   }
   const bell=group(root,x,.493,-2.882);
   mesh(bell,shapes.can,0x7a3053,0,-.07,0,.738,.168,.738);
   mesh(bell,shapes.bead,gold,0,.027,0,.683,.578,.683);
   mesh(bell,shapes.bead,lemon,0,.213,0,.588,.437,.587);
   mesh(bell,shapes.bead,navy,0,.542,0,.146,.186,.146);
   fuse(bell,'striker-bell');
   bells.push(bell);
   can(white,x,.394,2.874,.694,.223);
   can(0x71124b,x,.48,2.874,.648,.218);
   bead(red,x,.601,2.874,.592,.306,.592);
   // Padded rear posts and carnival-striped shade.
   for(let k=0;k<6;k++){
    const a=(.441+k*.869)*s;
    pad(k%2?tone:white,a,.851,-4.498,.884,.25,.876).rotation.x=.216;
    bead(k%2?tone:white,a,.717,-4.088,.431,.23,.107);
    pad(0x46166c,a,.266,-4.529,.873,.883,.327)
   }
   for(let i=0;i<9;i++){
    pad(i%2?tone:0x7c3abd,s*5.274,.064,-3.52+i*.885,.266,.328,.869)
   }
   for(const z of [-3.89,3.89]){
    can(navy,s*5.173,.149,z,.229,.39);can(tone,s*5.173,.356,z,.238,.137);bead(gold,s*5.173,.512,z,.197,.182,.197)
   }
   // Pairs of oversized crossed carnival mallets.
   for(const offset of [0,3.587]){
    const a=s*(.42+offset),y=.239,z=-4.1;
    block(cream,a,y+.323,z,.098,1.062,.118).rotation.z=-s*.635;
    const u=a+s*.29;
    can(navy,u,.959,z,.255,.888).rotation.z=PI/2-s*.636;
    for(const i of sides){
     can(tone,u+.32*i,.959-.235*s*i,z,.298,.149).rotation.z=PI/2-s*.636;
     can(lemon,u+.213*i,.959-.157*s*i,z,.268,.083).rotation.z=PI/2-s*.636
    }
   }
  }
  pad(0x41166e,0,-.185,4.213,10.59,.486,.291);
  pad(pink,0,.044,4.169,10.398,.113,.258);
  const bulbs=lamps(78);
  return (w,t)=>{
   bulbs.reset();
   for(let k=0;k<2;k++){
    const x=k?6.49:-6.49;
    let high=0,ringAge=1;
    for(const p of w.b)if(p.struck&&p.swingAt!=null&&(p.x<0)===(k===0)){
     const dt=w.t-p.swingAt;
     const jackpot=p.loot||p.struck>1;
     if(dt>=0&&dt<1.07)high=max(high,min(dt/.225,1,(1.07-dt)/.58)*(jackpot?1:.72));
     if(jackpot&&dt>=.225)ringAge=min(ringAge,(dt-.225)/.45)
    }
    bells[k].position.y=.493+(!reduced&&high>.978?.068*sin(t*32):0);
    // A physical puck rides the meter, touching the bell on a steal or
    // multi-hit. Its trajectory follows the replicated swing timestamp.
    const z=2.31-high*4.54;
    bulbs.put(navy,x,.434,z,.414,.144,.266);
    bulbs.put(high>.978?lemon:white,x,.513,z,.354,.137,.198);
    if(!reduced&&ringAge<1)for(let j=0;j<9;j++){
     const a=j*TAU/9,r=.48+.78*ringAge;
     bulbs.put(j%2?lemon:white,x+r*cos(a),.86+.84*sin(PI*ringAge),-2.882+r*sin(a),.136*(1-ringAge))
    }
    for(let j=0;j<12;j++)bulbs.put(j+.45<high*12?j>9?0xff435c:j>6?lemon:aqua:0x754290,x,.35,2.134-j*.361,.238,.065,.112)
   }
   for(let j=-12;j<=12;j++)bulbs.put((j+(reduced?0:Math.floor(t*5)))%3?white:lemon,j*.403,-.182,4.35,.061,.061,.041);
   bulbs.end()
  }
 }
 function arcade(A){
  const {pad,block,can,bead,lamps,root,mesh,T}=A;
  const orchid=0x891c9f,candy=0xf6399b;
  const toys=[0x39c8ca,0xffb54a,0xff6192,0x9c75ff,0x5db4ea];
  function friend(x,z,y,i){
   const c=toys[i%5];
   const bunny=i%3===1;
   bead(c,x,y,z,.392,.358,.324);
   for(const j of sides){
    bead(c,x+.214*j,y+(bunny?.416:.279),z-.083,.132,bunny?.345:.163,.12).rotation.z=-j*.24;
    bead(0xffadba,x+.214*j,y+(bunny?.455:.29),z+.003,.068,bunny?.204:.083,.054).rotation.z=-j*.24;
    bead(navy,x+.138*j,y+.106,z+.283,.041,.049,.038);
    bead(c,x+.239*j,y-.183,z+.27,.106,.099,.102)
   }
   bead(white,x,y-.004,z+.277,.106,.077,.09);
   bead(navy,x,y+.037,z+.363,.052,.027,.024)
  }
  pad(0x6729a5,0,.498,-4.935,15.24,1.77,.529);
  pad(orchid,0,.108,-4.412,15.26,.41,1.049);
  for(let j=0;j<15;j++)friend((j-7)*.965,-4.359,.549,j);
  for(const s of sides){
   // Two glass bins against the long walls, with the actual playable toys
   // clear of the plush display. No opaque panes over the playfield.
   const x=s*6.444;
   pad(orchid,x,-.109,.014,2.13,.423,8.55);
   pad(candy,x,-.082,.044,1.7,.464,8.1);
   pad(candy,x+s*1.06,.592,0,.307,1.8,8.52);
   for(let j=0;j<8;j++){
    friend(x-s*.462,-3.422+.917*j,.393,j);
    friend(x+s*.416,-3.01+.917*j,.526,j+2)
   }
   pad(aqua,s*5.256,.133,0,.228,.418,8.436);
   pad(white,s*5.273,.816,0,.084,.083,8.421);
   mesh(root,new T.BoxGeometry(.037,.602,8.36),new T.MeshPhongMaterial({color:0xaaffff,transparent:true,opacity:.3,depthWrite:false}),s*5.271,.53,0);
   for(const z of [-4.169,4.169]){
    pad(candy,s*5.305,.491,z,.299,1.581,.349);
    bead(gold,s*5.299,1.313,z,.223,.194,.223);
    pad(white,s*5.295,.511,z+.176,.082,1.218,.088)
   }
   // Three race-to-win lights on each side use the scoreboard colors.
   for(let j=1;j<=3;j++){
    const x=s*(1.01*j+.619);
    can(navy,x,1.097,-4.229,.278,.244).rotation.x=PI/4;
    can(white,x,1.17,-4.156,.217,.244).rotation.x=PI/4
   }
   pad(candy,s*6.492,.216,4.161,2.203,.65,1.394);
   pad(orchid,s*6.493,.529,4.118,1.954,.17,1.018);
   can(navy,s*6.88,.61,4.143,.303,.149);
   can(aqua,s*6.88,.715,4.143,.238,.157);
   can(navy,s*6.055,.61,4.169,.34,.149);
   can(white,s*6.055,.946,4.169,.078,.656);
   bead(red,s*6.055,1.324,4.169,.273,.275,.273)
  }
  pad(aqua,0,.036,-4.062,10.422,.22,.18);
  pad(candy,0,-.198,4.226,10.686,.59,.336);
  pad(aqua,0,.061,4.102,10.406,.095,.159);
  pad(navy,0,-.22,4.355,3.21,.38,.256);
  block(white,0,-.105,4.475,3.071,.075,.068);
  const lights=lamps(48);
  return (w,t)=>{
   lights.reset();
   const c=w.claw;if(!c){lights.end();return}
   for(const s of sides){
    const score=s<0?c.catches:c.misses;
    for(let j=1;j<=3;j++)lights.put(score>=j?(s<0?0xff2266:0x11ebff):navy,s*(1.01*j+.619),1.26,-4.071,.173)
   }
   // Match the cabinet lamps to the gold Grab cue and the red Dash cue.
   const ready=c.phase==='aim'&&globalThis.PartyCore.clawTarget(w,true)>=0;
   const color=c.phase==='result'?(c.caught>=0?0xff4683:0x31efff):c.phase==='drop'?0xff3244:ready?0xffda26:0x81faff;
   // A cabinet timer empties toward the middle. The three rail shoes
   // track the claw on both axes even behind a packed pile of toys.
   const span=c.phase==='aim'?globalThis.PartyCore.clawTiming.aim:globalThis.PartyCore.clawTiming.drop;
   const time=c.phase==='aim'||c.phase==='drop'?max(0,(c.end-(w.at-w.born))/span):1;
   for(let j=0;j<22;j++)lights.put(Math.abs(j-10.5)<11*time?color:navy,(j-10.5)*.467,.167,-3.95,.157,.071,.093);
   const claw=w.b[w.lead];
   if(claw&&!claw.left&&c.phase!=='done'){
    for(const side of sides){
     lights.put(navy,side*5.27,.844,claw.z,.164,.136,.476);
     lights.put(color,side*5.27,.932,claw.z,.156,.146,.362);
     lights.put(white,side*5.27,1.017,claw.z,.131,.096,.086)
    }
    lights.put(navy,claw.x,.137,4.122,.492,.127,.173);
    lights.put(color,claw.x,.214,4.122,.379,.111,.153);
    lights.put(white,claw.x,.278,4.122,.091,.085,.141)
   }
   lights.end()
  }
 }
 function race(A){
  const {T,root,group,mesh,mat,pad,block,can,bead,lamps,reduced,fuse}=A;
  const C=globalThis.PartyCore;
  // Bounded only by the edges of the drivable area. Racers can still cut
  // across the grass, so there are no solid-looking walls on the infield.
  for(const s of sides){
   pad(navy,6.832*s,-.414,0,3.254,.428,8.724);
   for(let j=0;j<18;j++){
    pad(j%2?red:white,s*5.309,.063,-3.835+j*.454,.285,.328,.461);
    pad(j%2?white:red,(j-8.5)*.581,.068,s*4.126,.588,.314,.276)
   }
   for(const q of sides){
    const x=5.654*s,z=3.863*q;
    can(0x723654,x,.519,z,.053,1.688);
    bead(gold,x,1.4,z,.101);
    for(let i=0;i<6;i++)for(let k=0;k<3;k++){
     const u=i*.213+.086;
     block((i+k)%2?0x26214d:white,x+s*u,1.234-k*.213+.1*sin(u*5),z,.221,.251,.075)
    }
   }
   // A traffic light at the starting stripe.
   if(s<0){
    pad(navy,-2.73,.694,-4.14,2.033,.746,.307);
    for(const side of sides)can(navy,-2.73+.821*side,.224,-4.126,.055,.59);
    for(let i=-1;i<=1;i++){
     can(white,-2.73+i*.558,.791,-4.011,.221,.144).rotation.x=PI/4;
     bead(navy,-2.73+i*.558,.841,-3.945,.187)
    }
   }
  }
  // Distinct roadside toys for each course. Only build a variant after a
  // room has actually selected it. Identical shapes use instance colors.
  const decor=new Map();
  function scenery(id){
   const art=stage(root,A);
   const {pad,can,bead,hoop}=art;
   for(const s of sides){
    const palette=[0x58b760,0xf475c2,0xdb8e46,0x3aa1de,0xf4bb67];
    pad(palette[id]||palette[0],s*7.549,-.239,0,4.4,.203,8.083);
    for(let i=0;i<6;i++){
     const x=s*(6.199+i%2*.901),z=-2.921+i*1.188;
     switch(id){
      case 1: // Jelly Bend
       can(cream,x,.292,z,.061,1.021);
       bead([0xf74782,0x62e4ff,lemon][i%3],x,.899,z,.576,.621,.288);
       hoop(white,x,.986,z+.166,.373).rotation.x=-.62;
       bead(white,x+.17,1.221,z+.143,.091);
       break;
      case 2: // Pretzel Run
       for(const k of sides){
        hoop(0xb95e24,x+.277*k,.466,z,.41).rotation.x=-.77;
        bead(white,x+.362*k,.762,z-.167,.061)
       }
       pad(0xf89c41,x,.274,z+.32,.925,.156,.162);
       break;
      case 3: // Bubble Eight
       bead(i%2?0x3a8fe2:0x1ac9dd,x,.333,z,.593);
       bead(white,x-.161,.853,z+.146,.132,.062,.092);
       bead(0xc4fafa,x-.273,.737,z+.312,.059);
       break;
      case 4: // Cactus Loop
       pad(0x15ad6b,x,.516,z,.386,1.455,.383);
       for(const k of sides){
        pad(0x2fbc6d,x+k*.236,.444+k*.113,z,.53,.213,.261);
        pad(0x2fbc6d,x+k*.409,.623+k*.113,z,.236,.539,.261)
       }
       bead(red,x,1.244,z,.143,.125,.147);break;
      default: // Peanut Park
       can(0x943825,x,.271,z,.147,.961);
       bead(i%2?0x2cbb60:0x8aca27,x,.743,z,.568,.603,.561);
       bead(i%2?0x63c847:0x95dc35,x+.317,.467,z+.242,.364);
       bead(lemon,x-.264,1.097,z+.342,.109);
     }
    }
   }
   art.batchParts(art.paint);decor.set(id,art.root);
   return art.root
  }
  // An open-top pair of pylons leaves the nearest kart visible, including
  // when driving directly toward the camera. The animated band exactly
  // matches the 1.03-unit checkpoint. Gold belongs to this phone's racer.
  const pole=group(root);
  for(const s of sides){
   mesh(pole,shapes.can,navy,s*1.033,.065,0,.141,.121,.141);
   mesh(pole,shapes.can,white,s*1.033,.313,0,.084,.467,.084);
   for(const y of [.207,.411])mesh(pole,shapes.can,0x4158bf,s*1.033,y,0,.087,.076,.087);
   mesh(pole,shapes.bead,navy,s*1.033,.556,0,.134,.135,.134)
  }
  fuse(pole,'checkpoint-posts');
  const post=new T.InstancedMesh(pole.children[0].geometry,pole.children[0].material,8);
  root.remove(pole);root.add(post);post.frustumCulled=false;
  const halo=new T.InstancedMesh(new T.TorusGeometry(1.03,.049,6,32),mat(0xffffff,-1),8);
  halo.frustumCulled=false;root.add(halo);
  const pose=new T.Object3D(),color=new T.Color(),lights=lamps(96);
  let last,layer,born;
  const pulse=new Float32Array(8),next=new Int8Array(12),vectors=[];
  return (w,t,me)=>{
   const gates=C.raceGates(w);
   if(last!==gates||born!==w.born){
    last=gates;born=w.born;
    if(layer)layer.visible=false;
    layer=decor.get(w.track)||scenery(w.track);layer.visible=true;
    post.count=gates.length;
    for(let i=0;i<gates.length;i++){
     const p=gates[i],a=gates[(gates.length+i-1)%gates.length],b=gates[(i+1)%gates.length];
     const before=hypot(p.x-a.x,p.z-a.z),after=hypot(p.x-b.x,p.z-b.z);
     const angle=Math.atan2((p.x-a.x)/before+(b.x-p.x)/after,(p.z-a.z)/before+(b.z-p.z)/after);
     vectors[i]=[cos(angle),-sin(angle)];
     pose.position.set(p.x,0,p.z);pose.scale.setScalar(1);pose.rotation.set(0,angle,0);pose.updateMatrix();
     post.setMatrixAt(i,pose.matrix)
    }
    post.instanceMatrix.needsUpdate=true;
    pulse.fill(-10);next.fill(-1)
   }
   for(let i=0;i<w.b.length;i++){
    if(w.b[i].left)continue;
    const target=w.b[i].next;
    if(target!==next[i]){
     if(next[i]>=0)pulse[next[i]]=w.t;
     next[i]=target
    }
   }
   lights.reset();halo.count=0;
   // Give the stripe precedence over the first checkpoint until the
   // actual lap crossing. One bounded spray even for a 12-way finish.
   const racer=w.b[me],stripe=C.kartRace.stripeX;
   let crossing=false,final=false,finish=Infinity;
   for(const p of w.b){
    if(p.left||p.out)continue;
    if(p.finishMs!=null)finish=min(finish,w.t-p.finishMs/1000);
    else if(p.toStripe&&(!racer||p===racer)){
     crossing=true;final||=p.laps===C.kartRace.laps-1
    }
   }
   for(let j=-1;j<=1;j++)lights.put(finish<.72?white:final?lemon:crossing?aqua:0x05e477,stripe+j*.558,.911,-3.878,.163);
   if(crossing)for(const z of [-3.63,-1.38])for(let j=0;j<5;j++){
    const hot=reduced||Math.floor(t*10)%5===j;
    lights.put(hot?white:final?lemon:aqua,stripe-.88+j*.22,.123,z,hot?.119:.071)
   }
   if(!reduced&&finish>=0&&finish<.72)for(let j=0;j<20;j++){
    const u=finish/.72,z=j%2?-3.63:-1.38;
    lights.put(j%3?lemon:aqua,stripe+u*(.54+1.41*sin(j*7)),.26+sin(PI*u)*(1+j%4*.27),z+.47*u*cos(j*3),.082*(1-u),.155*(1-u),.084*(1-u))
   }
   for(let i=0;i<gates.length;i++){
    const p=gates[i],active=me<0?w.b.some(q=>!q.out&&!q.left&&q.finishMs==null&&!q.toStripe&&q.next===i):racer?.next===i&&!racer.toStripe&&racer.finishMs==null;
    const kart=w.b[me],ready=active&&kart&&kart.wait<=.05&&C.boostZone(w,kart);
    const pass=w.t-pulse[i],cleared=pass>=0&&pass<.36,glow=ready?0xffff60:active?(kart?0xadcdff:0xffdf13):cleared?0x61ff9f:0xabd8ff;
    const r=ready?1.14+(reduced?0:.1*sin(t*12)):active?1:cleared?1+pass*.66:0;
    if(r>0){
     pose.position.set(p.x,.061,p.z);pose.rotation.set(PI/2,0,0);pose.scale.setScalar(r);pose.updateMatrix();
     halo.setMatrixAt(halo.count,pose.matrix);halo.setColorAt(halo.count++,color.setHex(glow))
    }
    const [u,v]=vectors[i];
    for(const side of sides){
     const x=p.x+u*side*1.033,z=p.z+v*side*1.033;
     const size=ready?.218:active?.157:.094;
     lights.put(glow,x,.679,z,size,size*1.15,size);
     if(active||cleared){
      const h=active?.29+(reduced?0:.07*sin(8*t)):.21+.42*pass;
      lights.put(glow,x,.301,z,.11,h,.11);
      lights.put(white,x,.786,z,.076)
     }
    }
   }
   lights.end();halo.visible=halo.count>0;
   if(halo.visible){halo.instanceMatrix.needsUpdate=true;halo.instanceColor.needsUpdate=true}
  }
 }
 const makers={0:market,1:lagoon,6:carnival,8:arcade,13:race};
 globalThis.PartySets=(parent,id,A)=>{
  if(!Object.hasOwn(makers,id))return;
  const s=stage(parent,A),show=makers[id](s);
  s.batchParts(s.paint);
  return show
 }
})();
