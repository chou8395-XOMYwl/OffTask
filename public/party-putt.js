// The player sets the line. Time only moves the bonus, never the aim.
// A private target stays on the phone until the stroke is committed.
(()=>{
 const C=globalThis.PartyCore,F=C.festival;
 const duration=30,roll=.64,reset=1.13,tee=1.54,hole=-2.46,radius=.8;
 const paint=[0xf93278,0x3baaff,0xff9925,0x944cff,0x19e4cb,0xff4934,0x4269ef,0xff70e1,0xffe429,0x6fe432,0x19d7ff,0x973cff];
 // Retain the last committed direction after a refresh. An unplayed
 // adjustment belongs to the current controller alone.
 const aim=(play,i)=>play.shots[i]?.x??0;
 // Project both ends using the actual camera. Grabbing the middle of a
 // diagonal guide must not snap the endpoint to the finger's screen X.
 function drag(project,p,chosen,x,y){
  const [tx,ty]=project(p.x,tee),[lx,cy]=project(-4.25,hole);
  const width=project(4.25,hole)[0]-lx;
  if(!(width>0)||ty<=cy)return ()=>chosen;
  const end=lx+width*(chosen+4.25)/8.5;
  const fraction=F.clamp((ty-y)/(ty-cy),0,1);
  const near=Math.hypot(x-(tx+(end-tx)*fraction),y-(ty+(cy-ty)*fraction))<=22;
  // Start anywhere else on the green to place the endpoint directly.
  // Keep fine adjustments at the cups one-to-one, even on small screens.
  if(!near||fraction>.91)return px=>F.clamp(8.5*(px-lx)/width-4.25,-4.25,4.25);
  return px=>F.clamp(chosen+8.5*(px-x)/(width*Math.max(.45,fraction)),-4.25,4.25)
 }
 const lane=(play,x)=>play.cups.findIndex(c=>Math.abs(c.x-x)<=radius);
 // The first ten seconds teach the three cups. The bonus then slides
 // inside its cup. Both the host and the phone sample it at release time.
 function goldSpot(x,t){
  const slide=.45*F.clamp((t-10)/6,0,1);
  const age=Math.max(0,t-10);
  return {x:x+slide*Math.sin(age*(2.05+.019*age)),r:radius-slide}
 }
 function goldGap(play,k,x,t){
  const spot=goldSpot(play.cups[k].x,t);
  return Math.abs(spot.x-x)-spot.r
 }
 const onGold=(play,k,x,t)=>goldGap(play,k,x,t)<=1e-6;
 // Between cups, the pinwheel hatches take turns opening. A clean shot
 // through a narrow hatch pays +4. Only the server release clock counts,
 // just like gold, so a long diagonal roll never loses its bonus in flight.
 function gate(t){
  if(!(t>=10&&t<duration))return null;
  const turn=Math.floor((t-10)/2.5),u=t-10-turn*2.5;
  return {x:turn%2?1.625:-1.625,r:.365,open:u>=1,remaining:u>=1?(2.5-u)/1.5:1-u}
 }
 const through=(gate,x)=>gate&&Math.abs(gate.x-x)<=gate.r+1e-6;
 const valid=x=>Number.isFinite(x)&&Math.abs(x)<=4.25;
 const guide=(w,i)=>valid(w.aimX)?w.aimX:aim(w.play,i);
 function newShot(play,i,at,seen=at,chosen){
  const x=valid(chosen)?chosen:aim(play,i),k=lane(play,x);
  if(k<0){
   const door=gate(at);
   if(through(door,x))return {x,k,at,gate:door.x,value:door.open?4:0,done:false}
  }
  // A ball released before another player's bonus lands keeps its value.
  let gold=play.gold;
  for(const swap of play.history){
   if(seen+1e-6>=swap.at)break;
   gold=swap.from
  }
  // Judge a close shave at release too. The target can be on another
  // cup by the time a ball rolls in.
  const gap=k===gold?goldGap(play,k,x,at):Infinity;
  const shot={x,k,at,value:k<0?0:gap<=1e-6?3:1,done:false};
  if(shot.value===1&&gap<=.16)shot.near=true;
  return shot
 }
 // The second component identifies the last room frame actually seen.
 // Recover that frame only within the most recent second.
 function vector(at,seen){return [at/duration,-.01*F.clamp(at-seen,0,1)]}
 function contact(w,p){return F.clamp(p.mx*duration,Math.max(0,w.t-.45),w.t+.075)}
 function wait(shot,t){return shot&&shot.at+reset-t>1e-6?shot.at+reset-t:0}
 // Pass only a bounded target to the existing room-side strike. Never
 // accept a requested cup, score, bonus or reset interval from a phone.
 function strike(w,i,x){
  const p=w?.b[i];
  if(w?.g!==38||!p||p.left||x!==undefined&&!valid(x))return false;
  try{p.chosen=x;C.use(w,i,'skill')}
  finally{delete p.chosen}
  return true
 }
 C.putt={aim,gate,goldSpot,reset,duration,newShot,vector,wait,drag,valid,strike};
 function position(p,shot,t){
  if(!shot||t-shot.at>=reset)return [p.x,tee,.185,1];
  const a=Math.max(0,(t-shot.at)/roll),u=Math.min(1,a);
  const f=u*(1.38-.38*u);
  const center=shot.gate??(shot.k-1)*3.25;
  const aimX=shot.value?F.clamp(shot.x,center-radius,center+radius):shot.x;
  const x=p.x+(aimX-p.x)*f,z=tee+(hole-tee)*f;
  if(!shot.value){
   const past=Math.min(1,Math.max(0,a-1)*2);
   if(shot.gate)return [x+(p.x-x)*past*.20,z+1.08*past,.185+.39*Math.sin(past*Math.PI),1-past**3];
   return [x,z-Math.sin(past*2.3)*.91,.185+.22*Math.sin(past*Math.PI),1-past**3]
  }
  const pull=F.clamp((a-.74)/.33,0,1);
  const sink=F.clamp((a-.93)/.25,0,1);
  if(shot.gate)return [x,z-.47*sink,.185+.52*Math.sin(Math.PI*sink),1-sink];
  return [x+(center-aimX)*pull*pull,z,.185-.21*sink,1-sink]
 }
function green(root,A){
 const {T,group,mat,mesh,oval,cyl,batchParts,deck}=A;
 const {sin,cos,PI}=Math,tau=PI*2,flat=c=>mat(c,-1);
 const xs=[-3.25,0,3.25],z=-2.46;
 deck(root,0x098466,0xc81f79,0xffdf6a);
 // Cut grass, fringe and recessed cup liners share one static texture.
 const board=document.createElement('canvas');board.width=1030;board.height=800;
 const b=board.getContext('2d');b.setTransform(100,0,0,100,515,400);
 function boxPath(x,y,r){
  b.beginPath();b.moveTo(-x+r,-y);b.lineTo(x-r,-y);b.quadraticCurveTo(x,-y,x,-y+r);
  b.lineTo(x,y-r);b.quadraticCurveTo(x,y,x-r,y);b.lineTo(-x+r,y);
  b.quadraticCurveTo(-x,y,-x,y-r);b.lineTo(-x,-y+r);b.quadraticCurveTo(-x,-y,-x+r,-y);b.closePath()
 }
 function fill(c){b.fillStyle=c;b.fill()}
 function line(c,d){b.strokeStyle=c;b.lineWidth=d;b.stroke()}
 function disc(x,y,r,c){b.beginPath();b.arc(x,y,r,0,tau);fill(c)}
 function blend(g,...stops){stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g}
 function shade(x,y,w,h){
  b.save();b.translate(x,y);b.scale(w,h);
  disc(0,0,1,blend(b.createRadialGradient(0,0,0,0,0,1),'#041435b0','#06273873','#02304000'));b.restore()
 }
 b.fillStyle='#0a9063';b.fillRect(-5.15,-4,10.3,8);
 boxPath(5.1,3.95,.47);line('#c1ef70',.064);
 boxPath(4.96,3.81,.66);fill('#56c543');line('#087052',.055);
 boxPath(4.84,3.69,.82);fill('#148548');line('#baec56',.034);
 boxPath(4.76,3.61,.91);fill(blend(b.createLinearGradient(0,-3.5,0,3.5),'#36bd60','#49cb6c','#1bb773','#0d9c68'));
 b.save();b.clip();
 for(let j=-8;j<8;j++){
  const y=j*1.46;
  b.beginPath();b.moveTo(-5,y+.7);b.bezierCurveTo(-1,y+1.27,1,y-1.25,5,y-.68);
  b.lineTo(5,y+.05);b.bezierCurveTo(1,y-.52,-1,y+2,-5,y+1.43);b.closePath();fill('#d6ff7233')
 }
 // Tiny tufts catch sunlight without being mistaken for a ball.
 for(let j=1;j<420;j++){
  const x=9.6*((j*91%421)/421-.5),y=7.2*((j*j*61%419)/419-.5);
  b.beginPath();b.moveTo(x-.039,y-.038);b.lineTo(x,y);b.lineTo(x+.02,y-.061);
  line(j%3?'#007e502b':'#e0ff992e',.016)
 }
 b.restore();
 for(const x of xs){
  shade(x+.04,z+.04,.98,.95);
  disc(x,z,.742,'#086344');disc(x,z,.704,'#bff4af');
  disc(x,z,.633,blend(b.createLinearGradient(0,z-.64,0,z+.3),'#47406f','#241b46','#180e33'));
  disc(x,z+.057,.565,blend(b.createRadialGradient(x,z-.08,.05,x,z-.08,.71),'#0e0b2a','#170e34','#332357'));
  shade(x-.35,-3.02,.44,.14)
 }
 for(const s of [-1,1]){
  shade(1.63*s+.09,-3.56,.73,.43);
  for(const u of [-1,1])shade(4.75*s,3.56*u,.58,.43)
 }
 const texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace;
 const tile=new T.Shape(),x=5.15,y=4,r=.45;
 tile.moveTo(-x+r,-y);tile.lineTo(x-r,-y);tile.quadraticCurveTo(x,-y,x,-y+r);
 tile.lineTo(x,y-r);tile.quadraticCurveTo(x,y,x-r,y);tile.lineTo(-x+r,y);
 tile.quadraticCurveTo(-x,y,-x,y-r);tile.lineTo(-x,-y+r);tile.quadraticCurveTo(-x,-y,-x+r,-y);
 const surface=new T.ShapeGeometry(tile,8),uv=surface.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/10.3,.5+uv.getY(i)/8);
 mesh(root,surface,new T.MeshBasicMaterial({map:texture}),0,.003,0).rotation.x=-PI/2;
 const fixed=group(root),rotors=[];
 const roof=new T.ConeGeometry(.432,.46,24),wall=new T.CylinderGeometry(.297,.39,.64,24);
 function daisy(x,y,z,color,q=1){
  for(let k=0;k<5;k++){
   const a=k*tau/5;
   oval(fixed,color,x+q*.09*sin(a),y,z+q*.09*cos(a),.061*q,.04*q,.093*q).rotation.y=a
  }
  oval(fixed,0xffb510,x,y+.033*q,z,.075*q,.06*q,.075*q)
 }
 for(const s of [-1,1]){
  const x=1.625*s,z=-3.73,paint=s<0?0xff427e:0x00beda;
  mesh(fixed,wall,0xfff5d0,x,.321,z);
  mesh(fixed,cyl,paint,x,.075,z,.401,.132,.401);
  mesh(fixed,cyl,0xffca32,x,.637,z,.405,.082,.405);
  mesh(fixed,roof,paint,x,.887,z);
  oval(fixed,0xffc533,x,1.116,z,.091);
  oval(fixed,0x543375,x,.22,z+.367,.094,.149,.039);
  // Candy-coated pinwheels tipped towards the audience.
  const hub=group(root,x,.674,z+.37);hub.rotation.x=-.75;
  const rotor=group(hub);rotors.push(rotor);
  for(let j=0;j<4;j++){
   const a=j*PI/2;
   oval(rotor,0xfff4cf,.314*cos(a),.314*sin(a),0,.281,.115,.049).rotation.z=a+.17;
   oval(rotor,paint,.41*cos(a),.41*sin(a),.032,.15,.105,.04).rotation.z=a+.17
  }
  oval(rotor,0x7a3245,0,0,.06,.148,.148,.09);
  oval(rotor,0xffcd11,0,0,.117,.125,.125,.092);
  batchParts(rotor);
  for(const u of [-1,1]){
   oval(fixed,0x1a9949,4.65*s,.11,3.76*u,.29,.20,.22);
   oval(fixed,0x86ca26,4.92*s,.126,3.45*u,.21,.22,.25);
   daisy(4.79*s,.315,3.58*u,u===s?0xff689f:0xfffbdc,1.24)
  }
  for(let j=-2;j<=2;j++){
   const z=j*1.29+.11*s;
   oval(fixed,0x41b43d,4.981*s,.071,z+.12,.139,.103,.21);
   oval(fixed,0x91d635,4.917*s,.068,z-.137,.127,.116,.169);
   daisy(4.94*s,.16,z,j%2?0xff63b0:0xfffcef,.94)
  }
 }
 const lip=new T.TorusGeometry(.662,.05,8,56),rod=flat(0xfffcdf);
 const flags=[],rims=[];
 // A piped, swallowtail pennant flexes around each fixed two-tone pole.
 const red=[0x951749,0xfff7d2,0xf32b68],yellow=[0xad5504,0xfffabe,0xffbd07];
 function pennant(x){
  const geometry=new T.BufferGeometry(),pos=[],idx=[],colors=[[],[]];
  const rows=[-.32,-.278,-.245,.245,.278,.32],cols=[0,.04,.073,.235,.397,.559,.721,.883,1.04,1.074,1.114];
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols.length-1;i++){
   const weight=Math.min(j,rows.length-2-j,i,cols.length-2-i,2);
   const p=pos.length/3;
   for(let corner=0;corner<4;corner++){
    const h=rows[j+(corner>>1)],d=cols[i+corner%2];
    pos.push(d-Math.max(0,(d-.73)*.46)*(1-Math.abs(h)/.32),h,0);
    new T.Color(red[weight]).toArray(colors[0],pos.length-3);
    new T.Color(yellow[weight]).toArray(colors[1],pos.length-3)
   }
   idx.push(p,p+1,p+2,p+2,p+1,p+3)
  }
  geometry.setIndex(idx);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const palettes=colors.map(c=>new T.Float32BufferAttribute(c,3));
  geometry.setAttribute('color',palettes[0]);
  const flag=mesh(root,geometry,new T.MeshBasicMaterial({vertexColors:true}),x-.5,.96,-3.03);
  flag.rotation.x=-.93;
  flags.push({geometry,palettes,base:pos})
 }
 for(const x of xs){
  mesh(fixed,cyl,0x672151,x-.5,.566,-3.03,.051,1.13,.051);
  for(let j=0;j<4;j++)mesh(fixed,cyl,rod,x-.5,.12+j*.29,-3.03,.053,.14,.053);
  oval(fixed,0xffc426,x-.5,1.204,-3.03,.088);
  const rim=mesh(root,lip,rod,x,.031,z);rim.rotation.x=-PI/2;rims.push(rim);
  pennant(x)
 }
 batchParts(fixed);
 // One moving golden collar and halo track the active bonus.
 const crown=group(root);
 const coin=group(root,0,0,z);coin.name='putt-gold';
 mesh(coin,cyl,0xffac02,0,.061,0,1,.086,1);
 mesh(coin,cyl,flat(0xffec39),0,.11,0,.89,.02,.89);
 mesh(coin,cyl,flat(0xfff9c8),0,.129,0,.47,.01,.47);
 batchParts(coin);
 const band=mesh(crown,new T.TorusGeometry(.699,.087,9,60),0xffb600,0,.048,z);
 band.rotation.x=-PI/2;
 const glow=mesh(crown,new T.RingGeometry(.78,.85,60),flat(0xffe328),0,.015,z);
 glow.rotation.x=-PI/2;
 // Matching candy posts frame the gap. Retract the latch into the grass
 // on the same tick as the release window, with no tween to guess through.
 const arch=group(root,0,0,z),rails=group(arch);
 arch.name='putt-gate';
 for(const d of [-1,1]){
  mesh(rails,cyl,0x422159,.48*d,.29,0,.095,.58,.095);
  mesh(rails,cyl,0xfff1ad,.48*d,.39,0,.103,.18,.103);
  oval(rails,0x32ffe1,d*.48,.62,0,.133)
 }
 batchParts(rails);
 const latch=group(arch);
 A.box(latch,0xe32d56,0,.27,0,.85,.29,.105);
 for(let j=-1;j<=1;j++)A.box(latch,0xfff4ce,.235*j,.27,.06,.082,.29,.022).rotation.z=.41;
 batchParts(latch);
 const pad=mesh(arch,cyl,flat(0x0ee1cd),0,.025,0,.366,.039,.366);
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),flat(0xffffff),56);
 root.add(sparks);sparks.frustumCulled=false;
 const piece=new T.Object3D(),tints=[0xffffff,0xffe91c,0xff617d,0x82f7ff,0xffac00].map(c=>new T.Color(c));
 let count=0;
 function glint(x,y,z,s,i){
  piece.position.set(x,y,z);piece.scale.set(.55*s,s,.63*s);piece.rotation.x=-.87;
  piece.updateMatrix();sparks.setMatrixAt(count,piece.matrix);sparks.setColorAt(count++,tints[i])
 }
 return (w,t,me)=>{
  const now=w.visualT??w.t,p=w.play;
  const door=gate(now);
  arch.visible=!!door;
  if(door){
   arch.position.x=door.x;latch.visible=!door.open;pad.visible=door.open
  }
  count=0;
  crown.position.x=xs[p.gold]??0;
  const spot=goldSpot(crown.position.x,now);
  crown.visible=now<=10;
  coin.visible=!crown.visible;
  coin.position.x=spot.x;
  coin.scale.set(spot.r,1,spot.r);
  const wave=sin(now*5.6);
  glow.scale.setScalar(1.032+.031*wave);
  rotors.forEach((o,i)=>o.rotation.z=(i?1:-1)*now*1.2+.54);
  for(let j=0;j<8;j++){
   const a=now*1.4+j*PI/4;
   glint(spot.x+(spot.r+.127)*cos(a),.145,z+(spot.r+.127)*sin(a),.08+.043*sin(3*a),j%2)
  }
  for(let i=0;i<3;i++){
   const gold=p.gold===i,{geometry,palettes,base}=flags[i],v=geometry.attributes.position;
   if(geometry.attributes.color!==palettes[+gold])geometry.setAttribute('color',palettes[+gold]);
   rims[i].material=gold?flat(0xfffa92):rod;
   rims[i].position.y=gold?.108:.031;
   for(let j=0;j<v.count;j++){
    const u=base[3*j],a=now*4.5+i+u*5;
    v.setY(j,base[3*j+1]+u*.041*sin(a));v.setZ(j,.079*u*cos(a))
   }
   v.needsUpdate=true;
   const cup=p.cups?.[i],dt=now-(cup?.at??-10);
   if(dt<0||dt>.68)continue;
   const u=dt/.68;
   for(let k=0;k<(cup.gold?16:10);k++){
    const a=2.4*k+.5,r=.12+u*(.63+.115*(k%5));
    glint(xs[i]+r*cos(a),.09+4*u*(1-u)*(cup.gold?1.24:.79),z+r*sin(a),(.165+.025*(k%3))*(1-u),cup.gold?[1,4,0][k%3]:k%4)
   }
  }
  sparks.count=count;sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true
 }
}
 F.add(38,{
  title:'Putt Parade',kind:'solo',seconds:duration,action:'Putt',
  short:'Drag to aim, then tap Putt. Gold scores triple!',
  lesson:()=>({goal:'Score the most points in 30 seconds',how:'Drag the dotted line to a cup. Lift to hold your aim, then tap Putt.',points:'Cup +1. Gold +3. After 10s, shoot through the open teal gate for +4!'}),
  hint(w,i){
   if(i<0&&gate(w.t))return 'Open teal gate +4 · Gold +3';
   if(i<0)return w.t>10?'Hit the sliding gold spot!':'Gold moves when someone sinks it!';
   const p=w.b[i],t=w.visualT??w.t;
   if(p.wait>0)return p.flashUntil>t?p.flash:'Rolling…';
   const k=lane(w.play,guide(w,i)),door=gate(t);
   if(through(door,guide(w,i)))return door.open?'Putt through for +4!':'Wait for teal!';
   if(k<0)return 'Drag the line onto a cup';
   return k===w.play.gold&&onGold(w.play,k,guide(w,i),t)?'Putt for gold!':'Tap Putt for +1'
  },
  banner:w=>w.t-w.play.gateAt<.8?'Gate +4! · '+(w.play.gateHits.length>3?w.play.gateHits.length+' players':w.play.gateHits.map(i=>'P'+(i+1)).join(' ')):
   w.t>=10?'Teal gate +4  ·  Gold +3':'Gold +3  ·  Others +1',
  init(w){
   Object.assign(w.play,{gold:1,history:[],shots:w.b.map(()=>null),
    cups:[-3.25,0,3.25].map(x=>({x,z:hole,at:-10,gold:false}))});
   const n=w.b.length;
   w.b.forEach((p,i)=>{
    p.x=(i-(n-1)/2)*Math.min(2.24,8.65/Math.max(1,n-1));
    p.z=3.11;p.dx=p.x>0?-.24:.24;p.dz=1;p.giant=Math.min(1,8.75/n);
    p.vx=p.vz=0;p.next=.55+F.rand(i+3)*1.38
   })
  },
  speed:()=>0,
  bot(w,p,i){
   const fire=p.wait<=0&&w.t>=p.next;
   if(fire){
    // Practice opponents pick a target once per stroke, with some error.
    const seed=i*187+Math.floor(p.next*20);
    const k=(w.play.gold+(F.rand(seed)<.55?0:1+seed%2))%3;
    p.chosen=F.clamp(w.play.cups[k].x+(F.rand(seed+77)-.5)*1.95,-4.25,4.25);
    p.next=w.t+1.36+F.rand(i+w.t)*.69
   }
   return [w.t/duration,0,fire]
  },
  ready(w,p,i){return !wait(w.play.shots[i],contact(w,p))},
  skill(w,p,i){
   // Keep the timestamp and bonus history independent of manual aim.
   const at=contact(w,p),seen=at+F.clamp(p.mz*100,-1,0);
   w.play.shots[i]=newShot(w.play,i,at,seen,p.chosen);
   delete p.chosen;
   p.wait=wait(w.play.shots[i],w.t)
  },
  step(w){
   const a=w.play;let swap=false;
   for(let i=0;i<a.shots.length;i++){
    const s=a.shots[i],p=w.b[i];
    p.wait=wait(s,w.t);
    if(!s||s.done||w.t+1e-6<s.at+roll&&w.t<duration-.05)continue;
    s.done=true;
    if(p.left)continue;
    if(!s.value){F.say(w,p,s.gate?'Blocked!':'Miss!',.45);continue}
    if(s.gate){
     if(a.gateAt!==w.t){a.gateAt=w.t;a.gateHits=[]}
     a.gateHits.push(i);p.score+=s.value;
     F.say(w,p,'Gate +4!',.58);F.fx(w,p,'dance');
     continue
    }
    const c=a.cups[s.k];
    c.gold=s.value===3||c.at===w.t&&c.gold;c.at=w.t;
    if(s.value===3){
     // Keep simultaneous gold putts together. Never reveal a private
     // aim line or pending hit while a ball is still rolling.
     if(c.goldAt!==w.t){c.goldAt=w.t;c.aces=[]}
     c.aces.push(i)
    }else if(s.near){
     if(c.nearAt!==w.t){c.nearAt=w.t;c.close=[]}
     c.close.push(i)
    }
    p.score+=s.value;F.say(w,p,s.value===3?'Gold +3!':s.near?'Nearly gold! +1':'+1',.5);
    if(s.value===3&&s.k===a.gold&&s.at>=(a.history[0]?.at??0))swap=true
   }
   if(swap){
    a.history.unshift({from:a.gold,at:w.t});a.history.length=Math.min(a.history.length,3);
    a.gold=(a.gold+1+Math.floor(F.rand((w.seed??0)+w.t)*2))%3
   }
  },
  hud(w,i,{ctx:c,project}){
   const t=w.visualT??w.t,a=w.play;
   c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
   a.cups.forEach((q,j)=>{
    const [x,y,u]=project(q.x,-3.03,.96);
    const big=j===a.gold;
    c.font='1000 '+Math.max(13,u*.4)+'px system-ui';
    c.lineWidth=Math.max(3,u*.075);c.strokeStyle=big?'#8d4104':'#741546';c.fillStyle='#fff';
    c.strokeText(big?'+3':'+1',x,y);c.fillText(big?'+3':'+1',x,y);
    let row=0;
    function result(seats,near){
     const hit=seats.includes(i)?'YOU':'P'+(seats[0]+1);
     const txt=hit+(seats.length>1?' + '+(seats.length-1)+' more':'')+(near?' · Nearly gold!':' ★');
     const [left,top]=project(q.x,-1.69,.42);
     const size=F.clamp(.34*u,11,22),y=top+row++*(size+c.lineWidth);
     c.font='900 '+size+'px system-ui';
     c.strokeStyle='#491544';c.fillStyle=near?'#adfff4':'#fff576';
     c.strokeText(txt,left,y,u*2.96);c.fillText(txt,left,y,u*2.96)
    }
    if(q.aces?.length&&t-q.goldAt<.72)result(q.aces,false);
    if(q.close?.length&&t-q.nearAt<.82)result(q.close,true)
   });
   const door=gate(t);
   if(door){
    const [x,y,u]=project(door.x,hole),tone=door.open?'#60ffe0':'#ff8f9f';
    // The ring counts down to the next opening or closing. Labels stay
    // clear of the three flag prices, even on a small phone.
    c.beginPath();c.arc(x,y,u*door.r,0,Math.PI*2);
    c.strokeStyle='#132045';c.lineWidth=Math.max(4,.12*u);c.stroke();
    c.beginPath();c.arc(x,y,u*door.r,-Math.PI/2,Math.PI*(door.remaining*2-.5));
    c.strokeStyle=tone;c.lineWidth=Math.max(2,.078*u);c.stroke();
    const label=door.open?'+4':'×',size=F.clamp(.43*u,12,27);
    c.font='1000 '+size+'px system-ui';c.lineWidth=Math.max(3,.08*u);
    c.strokeStyle='#21154c';c.fillStyle=tone;
    c.strokeText(label,x,y-.65*u);c.fillText(label,x,y-.65*u)
   }
   if(i<0){
    // Show a stationary ready ring on the shared tee. Manual aim is
    // private. Once the ball lands, identify the shooter in their lane.
    w.b.forEach((p,j)=>{
     if(p.left)return;
     const shot=a.shots[j],ready=!wait(shot,t);
     if(!ready&&!shot?.done)return;
     const [x,y,u]=project(p.x,tee),r=u*.26;
     c.beginPath();c.ellipse(x,y,r,r*.82,0,0,Math.PI*2);
     c.strokeStyle=ready?'#ffffffe0':'#201747';c.lineWidth=Math.max(2,u*.05);c.stroke();
     if(ready)return;
     c.fillStyle=shot.value===4?'#60ffe0':shot.value===3?'#ffe553':shot.value?'#8dfffc':'#fff';c.fill();
     c.font='900 '+Math.max(10,u*.285)+'px system-ui';
     c.fillStyle='#26164c';c.fillText(String(j+1),x,y)
    });
    return
   }
   const x=guide(w,i),k=lane(a,x);
   // The next putt is already steerable while the first ball rolls.
   // Show the actual reset clock at the tee even when aiming again.
   const remaining=wait(a.shots[i],t);
   if(remaining>0){
    const [x,y,u]=project(w.b[i].x,tee),r=Math.max(9,u*.31);
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);
    c.lineWidth=Math.max(4,u*.107);c.strokeStyle='#162345bb';c.stroke();
    c.beginPath();c.arc(x,y,r,-Math.PI*.5,Math.PI*(1.5-2*remaining/reset));
    c.lineWidth=Math.max(2,u*.059);c.strokeStyle='#f7fcff';c.stroke()
   }
   if(w.b[i].wait>0&&!w.aiming)return;
   const [fx,fy,u]=project(w.b[i].x,tee),[tx,ty]=project(x,hole);
   const golden=k===a.gold&&onGold(a,k,x,t);
   const open=through(door,x)&&door.open;
   const color=open?'#60ffe0':golden?'#fff451':k>=0?'#8dfffc':'#ff8f9f';
   const d=Math.hypot(tx-fx,ty-fy);
   c.beginPath();
   for(let h=u*.36;h<d-u*.23;h+=Math.max(9,u*.285)){
    const px=fx+(tx-fx)*h/d,py=fy+(ty-fy)*h/d;
    c.moveTo(px,py);c.lineTo(px+.02,py)
   }
   c.lineWidth=Math.max(7,u*.18);c.strokeStyle='#10304388';c.stroke();
   c.lineWidth=Math.max(4,u*.123);c.strokeStyle=color;c.stroke();
   if(k>=0){
    const spot=golden?goldSpot(a.cups[k].x,t):{x:a.cups[k].x,r:radius};
    const [cx,cy]=project(spot.x,hole);
    c.beginPath();c.ellipse(cx,cy,u*spot.r,u*spot.r*.83,0,0,Math.PI*2);
    c.lineWidth=Math.max(7,u*.21);c.strokeStyle='#082f5ba3';c.stroke();
    c.lineWidth=Math.max(4,u*.132);c.strokeStyle=color;c.stroke();
    c.lineWidth=Math.max(1,u*.032);c.strokeStyle='white';c.stroke()
   }
   // A color-independent readout follows the line just behind its
   // endpoint. The small moving gold zone uses the real shot test.
   const label=open?'+4':golden?'+3':k>=0?'+1':'×',size=Math.max(13,u*.353);
   const lx=tx+(fx-tx)*.283,ly=ty+(fy-ty)*.283;
   c.beginPath();c.arc(lx,ly,size*.85,0,2*Math.PI);c.fillStyle='#152743';c.fill();
   c.lineWidth=Math.max(1.6,u*.043);c.strokeStyle=color;c.stroke();
   c.font='1000 '+size+'px system-ui';c.fillStyle=color;c.fillText(label,lx,ly,size*1.45);
   c.beginPath();c.arc(tx,ty,Math.max(w.aiming?7:5,u*(w.aiming?.21:.16)),0,Math.PI*2);
   c.fillStyle=color;c.fill();c.lineWidth=Math.max(2,u*.052);c.strokeStyle='#152743';c.stroke()
  },
  art(root,A){
   const {T,group,oval,mat,box,ring,batchParts}=A,stage=green(root,A);
   // Shared blur streaks make each rolling ball easy to follow on TV.
   // One draw for every streak, even when twelve players hit at once.
   const marks=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat(0xffffff,-1),paint.length*4);
   const trail=new T.Object3D(),color=new T.Color();
   marks.frustumCulled=false;root.add(marks);
   const line=mat(0xfffeef,-1);
   const slots=paint.map(tint=>{
    const base=group(root),ball=group(base),club=group(base);
    oval(ball,0xfffdf3,0,0,0,.181,.181,.181,1);
    ring(ball,tint,0,0,0,.166,.025,false);
    const dot=oval(ball,tint,0,.153,.069,.097,.02,.085);
    dot.rotation.x=.44;batchParts(ball);
    const shade=oval(base,0x157156,0,.046,0,.213,.012,.177);
    const shaft=group(club);shaft.rotation.z=.36;shaft.scale.set(1,1.45,1);
    box(shaft,0x5d3c84,0,-.31,0,.067,.73,.067);
    box(shaft,0xffd23c,0,-.1,0,.095,.24,.09);
    box(shaft,tint,.025,-.672,0,.377,.126,.149);
    box(shaft,0xffffff,.025,-.64,-.074,.343,.075,.031);
    batchParts(shaft);
    const halo=ring(base,line,0,.043,tee,.302,.036);
    return {base,ball,shade,halo,club}
   });
   return(w,time,me)=>{
    stage(w,time,me);
    const t=w.visualT??w.t;
    marks.count=0;
    slots.forEach(({base,ball,shade,halo,club},i)=>{
     const p=w.b[i],s=w.play.shots[i],mine=i===me;
     base.visible=!!p&&!p.left;if(!base.visible)return;
     const age=s?t-s.at:10,[x,z,y,size]=position(p,s,t);
     ball.position.set(x,y,z);ball.scale.setScalar(size*(mine?1.18:1));
     ball.rotation.set((z-tee)*4.9,0,(p.x-x)*4.9);
     shade.position.set(x,.046,z);shade.scale.set(.21*size,.012,.19*size);
     halo.visible=mine&&size>.4;halo.position.set(x,.052,z);
     // Pivot the putter behind the ball along the actual line of play.
     const target=age<.65?s.x:mine?guide(w,i):p.x;
     const yaw=Math.atan2(p.x-target,tee-hole);
     club.position.set(p.x-.36+.48*Math.sin(yaw),.86,tee+.46+.48*Math.cos(yaw));
     club.rotation.y=yaw;
     club.rotation.x=.77+Math.sin(time*4+i)*.022;
     if(age<.58)club.rotation.x+=1.08*Math.sin(Math.PI*Math.sqrt(Math.max(0,age/.58)));
     if(age>=.74||age<=.036)return;
     trail.rotation.y=Math.atan2(s.x-p.x,hole-tee);
     for(let j=0;j<4&&age>.036*(j+1);j++){
      const [xx,zz]=position(p,s,t-(j+1)*.038);
      const r=(.097-.018*j)*(mine?1.35:1);
      trail.position.set(xx,.115,zz);trail.scale.set(r,.58*r,1.84*r);
      trail.updateMatrix();
      marks.setMatrixAt(marks.count,trail.matrix);
      marks.setColorAt(marks.count++,color.setHex(j?paint[i]:0xffffff))
     }
    });
    marks.visible=!!marks.count;
    if(marks.visible)marks.instanceMatrix.needsUpdate=marks.instanceColor.needsUpdate=true
   }
  },
  fallback(c,w,project,me){
   function disk(x,z,r,fill){
    const [u,v,k]=project(x,z);c.fillStyle=fill;c.beginPath();c.arc(u,v,r*k,0,Math.PI*2);c.fill()
   }
   const t=w.visualT??w.t;
   w.play.cups.forEach((q,k)=>{disk(q.x,hole,radius,k===w.play.gold&&t<=10?'#ffcf18':'#ff556f');disk(q.x,hole,.59,'#281a40')});
   const door=gate(t);
   if(door){
    disk(door.x,hole,.45,'#231749');disk(door.x,hole,door.r,door.open?'#10c9b0':'#e32d56');
    for(const d of [-1,1])disk(door.x+d*.48,hole,.104,'#fff6cc')
   }
   if(t>10){
    const spot=goldSpot(w.play.cups[w.play.gold].x,t);
    disk(spot.x,hole,spot.r,'#ffcf18');disk(spot.x,hole,spot.r*.47,'#fff9c8')
   }
   w.b.forEach((p,i)=>{
    if(p.left)return;
    const [x,z,,s]=position(p,w.play.shots[i],w.visualT??w.t);
    disk(x,z,.225*s,i===me?'#fff655':'#32275b');disk(x,z,.16*s,'#fff')
   })
  }
 })
})();
