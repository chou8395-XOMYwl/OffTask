// Articulated soft toy cast. Shared geometry and materials keep the mobile scene small.
(()=>{
const T=THREE, V=T.Vector3,PI=Math.PI,sin=Math.sin,cos=Math.cos;
const smooth=new T.SphereGeometry(1,24,18),sphere=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,28);
const materials={},dark=0x34132d,milk=0xfff4de,pink=0xff6990,orange=0xff7523;
// Character colors follow the fixed room slots, independent of team and seat.
const coats=[
 0xffb800,0xa83bfa,0xffd290,0x10e39a,0x64e5ff,
 0x183776,0xff1684,0xff8d08,0xffef18,0xe82962,
 0xfffbf2,0x88e800,0xf3a5ff,0x258cff,0x7060e8,
 0xf41930,0xff4055,0xff3810,0x292045,0xffeda0
];
const soles=[
 orange,0x6d24c4,0x863619,0x00b373,0xe2f9ff,
 0xff8529,0x8d3821,0xd85205,0x6915d1,0xb7005c,
 0x2e183b,0x61bf0b,0xef2371,0x11398e,0x4726be,
 0x991539,0x00894c,0xe22312,0xffbd00,0x137e65
];
// These trim pieces only move with their parent. Bake repeated colors into a
// single mesh so a mane, hat or tentacles don't add a draw call per piece.
function addCostume(k,head,acc,c){
 const teal=0x02dabe,lemon=0xffd222,rose=0xeb387e,plum=0x372246;
 function parts(parent){
  const buckets=new Map();
  // Ellipsoid in the local axes of the puppet. Reuse the small sphere topology.
  function blob(color,x,y,z,w,h,d,rz=0,rx=0,ry=0,shine=0){
   const surface=mat(color,shine);
   if(!buckets.has(surface))buckets.set(surface,{pos:[],normal:[],index:[]});
   const {pos,normal,index}=buckets.get(surface);
   const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'ZXY'));
   const v=new V(),p=sphere.attributes.position,n=sphere.attributes.normal,offset=pos.length/3;
   for(let i=0;i<p.count;i++){
    v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(rot);
    pos.push(v.x+x,v.y+y,v.z+z);
    v.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize().applyQuaternion(rot);
    normal.push(v.x,v.y,v.z)
   }
   for(const i of sphere.index.array)index.push(i+offset);
  }
  function bake(){
   for(const [surface,{pos,normal,index}] of buckets){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geo.setIndex(index);put(parent,new T.Mesh(geo,surface))
   }
  }
  return {blob,bake}
 }
 const fixed=parts(head),bouncy=parts(acc),f=fixed.blob,a=bouncy.blob;
 const sides=[-1,1];
 const nose=(color,w=.09)=>f(color,0,.05,.888,w,.061,.058,0,0,0,1);
 if(k===4){
  // Pogo's left ear flops sideways. The other wears a mint bow.
  a(c,-.49,.99,.008,.211,.606,.158,.58);
  a(milk,-.497,1.016,.116,.12,.429,.049,.58);
  a(c,.363,1.056,.024,.198,.576,.16,-.15);
  a(milk,.374,1.077,.141,.105,.391,.047,-.15);
  for(const j of sides)a(0xfa2074,.392+j*.129,.923+j*.032,.262,.139,.113,.089,.2+j*.34);
  a(lemon,.389,.928,.324,.077,.081,.065);
  nose(0xc42e69);
  f(milk,0,-.36,-.789,.224,.222,.213);
 }else if(k===5){
  // Nori balances a piece of salmon nigiri on an absurdly round head.
  for(const j of sides){
   f(milk,j*.279,.145,.681,.322,.343,.139,0,-.16,j*.25);
   f(milk,j*.305,.213,.806,.121,.132,.026,0,0,j*.25);
  }
  f(0xff9414,0,.051,.923,.184,.084,.114,0,0,0,1);
  acc.rotation.z=-.22;
  a(milk,0,.927,.037,.483,.19,.312);
  a(0xff663a,0,1.061,.058,.55,.114,.351);
  for(const j of sides)a(0xffdbc0,.288*j,1.102,.098,.026,.072,.258,0,0,-.25);
  a(0x184659,0,1.006,.055,.142,.209,.374);
 }else if(k===7){
  // Churro's scalloped mane and crooked little jelly crown.
  for(let j=0;j<12;j++){
   if(j===7)continue;
   const t=(j-1)*2*PI/12;
   a(0x9c3319,.875*sin(t),.807*cos(t),-.103,.34,.286,.32,-t)
  }
  for(const j of sides){
   f(c,j*.672,.639,.202,.234,.227,.146);
   f(0xf26635,j*.672,.648,.31,.133,.124,.066);
   f(milk,j*.097,-.013,.842,.132,.089,.059)
  }
  nose(0x6c2732,.104);
  acc.rotation.z=.16;
  a(lemon,-.137,1.106,.097,.349,.114,.229);
  for(const j of [-1,0,1]){
   a(lemon,-.137+j*.211,1.216,.095,.091,.171,.123,-j*.334);
   a(rose,-.137+j*.26,1.361,.095,.06,.062,.061)
  }
  a(teal,-.137,1.116,.314,.074,.083,.039,0,0,0,1);
 }else if(k===9){
  // Squish. Four extra limbs, a curly snorkel and goggles on the forehead.
  for(const j of sides){
   f(c,j*.728,-.658,-.048,.206,.355,.228,-j*.64);
   f(c,j*.937,-.78,-.021,.197,.148,.187);
   f(0xffb2c9,j*.952,-.81,.141,.087,.052,.031);
   f(c,j*.325,-.69,-.424,.193,.287,.233,-j*.32);
   a(lemon,j*.237,.733,.469,.239,.207,.107,0,-.478,j*.237);
   a(0x31d4ff,j*.251,.771,.539,.163,.135,.066,0,-.478,j*.237,1)
  }
  a(lemon,0,.731,.503,.131,.067,.064);
  a(teal,.825,.538,-.092,.068,.594,.065,-.204);
  a(lemon,.939,1.095,-.092,.097,.107,.098,-.204);
  for(let j=-1;j<=1;j++)f(0xffa7b4,-.716+j*.116,.346+j*.086,.488+j*.066,.042,.042,.038)
 }else if(k===10){
  // Tofu. Eye patches sit just behind the normal, blinking eyes.
  for(const j of sides){
   a(plum,j*.704,.682,.001,.298,.292,.217);
   a(0x885780,j*.716,.691,.16,.151,.146,.076);
   f(0x211739,j*.348,.17,.706,.243,.25,.102,j*.54,-.214,j*.36);
   f(milk,j*.302,.21,.797,.119,.142,.034,0,0,j*.25)
  }
  nose(plum);
  a(0x508e31,.136,1.006,.108,.031,.205,.033,-.19);
  a(0x90df22,.318,1.245,.135,.12,.222,.071,-1.027);
  a(0x63c11c,.004,1.201,.115,.102,.211,.078,1.267);
 }else if(k===12){
  // Gloop, an axolotl blowing a tiny bubble of gum.
  for(const j of sides)for(let i=0;i<3;i++){
   const t=(i-1)*.65;
   a(rose,j*.88,.28+.35*(i-1),-.08,.4,.106,.139,j*t);
   a(0xff619d,j*(.9+.29*cos(t)),.28+.35*(i-1)+.29*sin(t),-.08,.152,.151,.146);
   a(milk,j*(.9+.29*cos(t)),.32+.35*(i-1)+.29*sin(t),.032,.052,.046,.024)
  }
  f(teal,.29,-.34,1.018,.217,.208,.214,0,0,0,1);
  f(milk,.235,-.26,1.194,.048,.047,.02);
  a(rose,0,.89,0,.181,.222,.32);
 }else if(k===14){
  // Toot's elephant trunk curls up like a party blower.
  for(const j of sides){
   a(c,j*.888,.24,-.06,.452,.59,.194,-j*.3);
   a(0xff8cd7,j*.969,.236,.035,.299,.437,.137,-j*.28);
   f(milk,j*.424,-.173,.783,.078,.164,.073,-j*.36)
  }
  for(let j=0;j<8;j++)f(c,.12*j-.04,.023-.072*j+.012*j*j,.931+.054*j,.174-j*.006,.134,.146);
  f(0x3920a1,.795,.127,1.39,.071,.05,.063);
  mesh(acc,new T.ConeGeometry(.27,.53,12),rose,-.18,1.09,0).rotation.z=.36;
  a(lemon,-.28,1.36,0,.104,.11,.11);
 }else if(k===17){
  // Pinchy waves two spare claws and wears a tiny sailor cap.
  for(const j of sides){
   a(c,j*.83,.538,0,.096,.421,.104,-j*.49);
   a(0xff600d,j*1.01,.856,0,.24,.214,.17);
   for(const n of sides)a(0xff8212,j*1.035+n*.134,1.015,.015,.103,.212,.121,n*.28);
   for(let i=0;i<2;i++)f(c,j*.884,-.443-i*.16,-.147,.242,.082,.08,j*.14)
  }
  a(milk,0,.999,0,.462,.225,.36);
  a(0x1b4799,0,.909,.11,.465,.102,.351);
  a(lemon,0,.93,.45,.09,.088,.034)
 }else if(k===18){
  // Puff is a pufferfish with a single stray curl and kissy lips.
  for(let j=0;j<14;j++){
   const t=2*PI*j/14;
   a(j%2?0xffba00:0xffe915,.962*sin(t),.88*cos(t),0,.096,.224,.118,-t)
  }
  for(const j of sides){
   f(0x1bcbb7,.87*j,-.015,-.16,.36,.309,.141,j*.58);
   for(let i=0;i<3;i++)f(orange,j*(.65+i*.041),.39-.129*i,.54,.056,.058,.05)
  }
  ring(head,rose,0,-.286,.98,.264,.09,false).scale.y=.79;
  ring(acc,teal,.058,1.147,0,.171,.053,false);
  a(teal,-.12,1.037,0,.053,.158,.054)
 }else if(k===19){
  // Fungo's spotted mushroom cap supports a sleepy, hitchhiking snail.
  a(milk,0,.659,-.097,1.145,.158,.857);
  a(0x00bb82,0,.766,-.132,1.145,.537,.883);
  for(let j=-2;j<=2;j++)a(milk,j*.43,.921+(j%2)*.102,.711-.052*j*j,.126,.124,.06,0,-.28,j*.26);
  a(0xff547d,.351,1.254,.017,.382,.095,.149);
  a(0xff547d,.601,1.338,.019,.144,.143,.14);
  a(lemon,.288,1.395,0,.19,.183,.156);
  a(0xff6405,.288,1.396,.14,.081,.08,.025);
  for(const j of sides)a(plum,.618+.053*j,1.373,.148,.021,.032,.027);
  nose(orange,.1);
 }
 fixed.bake();bouncy.bake()
}

const inks=[0xff288e,0x92dd1a,0xff8b14,0x228afa,0xb678ff,0x05cdaa,0xff4e4e,0x1275db,0xe6d10a,0x9834ff,0x35bb63,0xff63d4];
// One palette for player rings, name tags, protective auras and the 2D fallback.
function teamPaint(w,i){
 if(!w?.sides)return;
 if(w.play)return w.sides[i]?0x29eaff:0xff317e;
 if(w.g===4)return i===w.lead?0xff244a:0x42ffcb;
 if(w.g===5)return w.sides[i]?0x16e6ff:0xff2177
}
function mat(color,gloss=0){
 const key=color+'_'+gloss;
 if(!materials[key])materials[key]=gloss===-1?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color,shininess:gloss?48:12,specular:gloss?0x747474:0x151012});
 return materials[key];
}
function put(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
// Three walks even hidden descendants for transforms. Skip cached rooms,
// unused costumes and props until they reappear. Recompute their whole
// branch on return, including any parent motion during the hidden frames.
class ArtGroup extends T.Group{
 updateMatrixWorld(force){
  if(!this.visible){this.matrixWorldNeedsUpdate=true;return}
  super.updateMatrixWorld(force)
 }
}
const group=(g,...p)=>put(g,new ArtGroup(),...p);
function mesh(g,geo,c,x,y,z,w=1,h=w,d=w,shine=0){
 const m=put(g,new T.Mesh(geo,c.isMaterial?c:mat(c,shine)),x,y,z);m.scale.set(w,h,d);return m
}
const oval=(g,...a)=>mesh(g,a[4]>.3?smooth:sphere,...a),box=(g,...a)=>mesh(g,cube,...a);
function arc(g,c,pts,r){
 const path=new T.CatmullRomCurve3(pts.map(a=>new V(...a)));
 const o=mesh(g,new T.TubeGeometry(path,12,r,7,false),c,0,0,0);
 for(const pt of [pts[0],pts.at(-1)])oval(g,c,...pt,r);
 return o
}
function ring(g,c,x,y,z,r,t,flat=true){
 const m=mesh(g,new T.TorusGeometry(r,t,8,40),c,x,y,z);if(flat)m.rotation.x=PI/2;return m
}
function fabric(c){
 // Tiny tapered strands, angled away from the roots to soften silhouettes.
 const pos=[],col=[],color=new T.Color(c);
 for(let i=0;i<10500;i++){
  const a=i*2.39996,y=i/5250-1,r=Math.sqrt(1-y*y),x=cos(a)*r,z=sin(a)*r,l=1.013+Math.random()*.021;
  const light=(.62+.3*y+.19*z-.12*x)*(.7+Math.random()*.5);
  pos.push(x,y,z,x*l+.007*sin(a),y*l-.012,z*l);
  for(const v of [.76,1.14])col.push(color.r*light*v+.04,color.g*light*v+.014,color.b*light*v+.04);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 return new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.44,depthWrite:false}))
}
const fur=[];
function radial(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#200442bc');grad.addColorStop(.5,'#36127463');grad.addColorStop(1,'#43138700');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
}
const shadowMat=radial(),plane=new T.PlaneGeometry(1,1);
function shadow(g,w,h){const o=mesh(g,plane,shadowMat,0,.015,0,w,h,1);o.rotation.x=-PI/2;return o}
function star(g,x,y,z){
 const s=new T.Shape();for(let j=0;j<10;j++){
  let r=j%2?.23:.37,a=j*PI/5;s[j?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
 }s.closePath();
 const m=mesh(g,new T.ExtrudeGeometry(s,{depth:.05,bevelThickness:.03,bevelSize:.025,bevelSegments:3}),0xff3692,x,y,z);
 mesh(m,new T.ExtrudeGeometry(s,{depth:.03,bevelThickness:.01,bevelSize:.01}),0x31154e,0,0,.076,.8,.8,1,1);
}
// Eyes, mitten seams, hats and soles are rigid within each joint. Bake them
// once per costume, then reuse the geometry across the three cameras.
const skinParts=new Map(),skinFinish=new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x26202a});
function fuse(joint,key,fixed){
 const pieces=joint.children.filter(o=>o.isMesh&&!o.children.length&&o!==fixed&&!o.material.transparent);
 if(pieces.length<2)return;
 let geo=skinParts.get(key);
 if(!geo){
  const pos=[],norm=[],colors=[],indices=[],nm=new T.Matrix3(),v=new V();
  for(const part of pieces){
   const {position,normal}=part.geometry.attributes,c=part.material.color;
   part.updateMatrix();nm.getNormalMatrix(part.matrix);
   const start=pos.length/3;
   for(let j=0;j<position.count;j++){
    v.fromBufferAttribute(position,j).applyMatrix4(part.matrix);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(normal,j).applyNormalMatrix(nm);norm.push(v.x,v.y,v.z);
    colors.push(c.r,c.g,c.b)
   }
   if(part.geometry.index)for(const idx of part.geometry.index.array)indices.push(start+idx);
   else for(let j=0;j<position.count;j++)indices.push(start+j)
  }
  geo=new T.BufferGeometry();geo.setIndex(indices);
  for(const [k,attr] of [['position',pos],['normal',norm],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(attr,3));
  skinParts.set(key,geo)
 }
 for(const o of pieces)joint.remove(o);
 joint.add(new T.Mesh(geo,skinFinish))
}
// A ring of dough with a separate, open-centred icing shell. The outer lip
// drips over the back, where a vanilla zigzag follows the baked surface.
let bakery;
function glazeBody(head,acc,c){
 const R=.675,Y=.132,X=1.05,Z=1.24;
 if(!bakery){
  const columns=48,rows=15,pos=[],idx=[];
  for(let i=0;i<columns;i++){
   const a=i*2*PI/columns;
   const front=-.12-.97*(.5+.5*sin(7*a+.8*sin(3*a)))**2;
   const inner=PI+.25+.12*cos(5*a);
   for(let j=0;j<rows;j++){
    const lip=Math.min(j,rows-1-j);
    const b=front+(inner-front)*Math.max(0,Math.min(1,(j-1)/(rows-3)));
    const radius=lip===0?.31:lip===1?.357:.37;
    const d=R+radius*cos(b);
    pos.push(d*cos(a),d*sin(a),radius*sin(b));
    if(j){
     const p=i*rows+j,q=(i+1)%columns*rows+j;
     idx.push(p-1,q-1,q,p-1,q,p)
    }
   }
  }
  const icing=new T.BufferGeometry();
  icing.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  icing.setIndex(idx);icing.computeVertexNormals();
  const drizzle=new T.TorusGeometry(R,.037,5,columns),v=drizzle.attributes.position;
  for(let i=0;i<v.count;i++){
   const a=(i%(columns+1))*2*PI/columns,d=.127*sin(a*12);
   v.setXYZ(i,v.getX(i)+d*cos(a),v.getY(i)+d*sin(a),v.getZ(i)-Math.sqrt(.335**2-d*d))
  }
  drizzle.computeVertexNormals();
  bakery={icing,drizzle,bread:new T.TorusGeometry(R,.335,10,32),sugar:new T.SphereGeometry(1,7,4),stem:new T.CylinderGeometry(.027,.032,.224,8)}
 }
 mesh(head,bakery.bread,0xea811c,0,Y,0,X,1,Z);
 mesh(head,bakery.drizzle,milk,0,Y,0,X,1,Z);
 const coat=mesh(head,bakery.icing,c,0,Y,0,X,1,Z,1);
 const confetti=[0x73fff2,0xffed23,0xfff7e3,0x6916b7,0x9aff3d];
 // Lay each sprinkle tangent to the frosting. Leave room for the moving face.
 function sprinkle(i,a,b,twist){
  const d=R+.381*cos(b);
  const s=mesh(head,bakery.sugar,confetti[i%5],X*d*cos(a),Y+d*sin(a),Z*.381*sin(b),.116,.048,.049);
  const along=cos(twist),across=sin(twist)*sin(b);
  s.quaternion.setFromUnitVectors(new V(1,0,0),new V(
   -X*(sin(a)*along+cos(a)*across),cos(a)*along-sin(a)*across,Z*sin(twist)*cos(b)
  ).normalize())
 }
 for(let i=0;i<13;i++)sprinkle(i,i*2*PI/13+.05,.18+.17*cos(i*2.5),.88*sin(i*2.1+.7));
 for(let i=0;i<7;i++)sprinkle(3*i,.48+.355*i,i%2?1.62:.965,.81*cos(2.4*i));
 for(const j of [-1,1]){
  sprinkle(2+j,1.5*PI+.79*j,1.36,j*.82);
  sprinkle(3+j,1.5*PI+.42*j,.83,-j*.6)
 }
 // Cherry and a mint leaf bob together with the player's movement.
 oval(acc,0xf40732,-.611,1.014,.082,.232,.224,.214,1);
 mesh(acc,bakery.sugar,milk,-.685,1.105,.262,.048,.043,.022);
 mesh(acc,bakery.stem,0x753026,-.65,1.308,.087).rotation.z=.39;
 oval(acc,0x00eb9b,-.489,1.285,.087,.194,.084,.1).rotation.z=.43;
 return {coat,eyeX:.662,eyeY:.108,eyeZ:.45,browY:.4,browZ:.469,
  cheekX:.759,cheekY:-.128,cheekZ:.44,mouthY:-.505,mouthZ:.447,mouthScale:.81}
}

// A continuous curled tail, candy-blue scutes and a broad, soft-edged snout.
let rexShapes;
function rexBody(head,acc,c){
 if(!rexShapes){
  // Flatten the cheeks and nose without the sharp corners of a box.
  function cushion(s){
   const g=new T.SphereGeometry(1,20,14),{position:p,normal:n}=g.attributes;
   const round=v=>v*(1+s*(1-v*v)),slope=v=>1+s*(1-3*v*v);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,round(x),round(y),round(z));
    const a=new V(x/slope(x),y/slope(y),z/slope(z)).normalize();
    n.setXYZ(i,a.x,a.y,a.z)
   }
   return g
  }
  const spine=new T.SphereGeometry(1,10,7),{position:p,normal:n}=spine.attributes;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),t=1-.67*y;
   const a=new V(p.getX(i),y*t+.67*(1-y*y),p.getZ(i)).normalize();
   p.setXYZ(i,p.getX(i)*t,y,p.getZ(i)*t);
   n.setXYZ(i,a.x,a.y,a.z)
  }
  const path=new T.CatmullRomCurve3([[0,0,0],[.20,-.15,-.55],[.61,-.10,-.75],[.90,.105,-.68],[1.06,.52,-.49]].map(pt=>new V(...pt)));
  const tail=new T.TubeGeometry(path,16,1,12,false),pos=tail.attributes.position,nor=tail.attributes.normal;
  const length=path.getLength();
  for(let i=0;i<=16;i++){
   const u=i/16,center=path.getPointAt(u),axis=path.getTangentAt(u);
   const r=.362-.21*u-.152*u*u;
   for(let j=0;j<=12;j++){
    const ix=i*13+j,v=new V().fromBufferAttribute(nor,ix);
    pos.setXYZ(ix,center.x+r*v.x,center.y+r*v.y,center.z+r*v.z);
    v.addScaledVector(axis,(.21+.304*u)/length).normalize();
    nor.setXYZ(ix,v.x,v.y,v.z)
   }
  }
  rexShapes={body:cushion(.14),nose:cushion(.36),spine,tail,dot:new T.SphereGeometry(1,8,6)}
 }
 const {body,nose,spine,tail,dot}=rexShapes,blue=0x1952e4,deep=0x113cbd;
 const coat=mesh(head,body,c,0,.008,-.04,.933,.926,.81);
 mesh(head,body,0xffed9c,0,-.451,.645,.676,.324,.422);
 mesh(head,nose,0xa8ef13,0,-.063,.804,.742,.272,.365);
 for(const j of [-1,1]){
  mesh(head,dot,0x185132,j*.181,.057,1.159,.051,.077,.026,1).rotation.set(-.28,0,-.26*j);
  mesh(head,spine,milk,j*.367,-.294,1.116,.084,.135,.069).rotation.z=PI-j*.16;
  mesh(head,dot,0x05925b,j*.865,.295,.265,.062,.093,.097);
  mesh(head,dot,0x05925b,j*.91,.13,.203,.037,.056,.058);
  mesh(head,dot,0x05925b,j*.815,.186,.415,.056,.057,.052);
  mesh(acc,spine,deep,j*.416,.89,-.077,.117,.302,.149).rotation.z=-.52*j
 }
 mesh(acc,spine,blue,0,1.037,.046,.181,.384,.208);
 for(let i=1;i<=3;i++){
  const a=.51*i;
  mesh(acc,spine,i%2?deep:blue,0,.969*cos(a),-.895*sin(a),.139,.382-.051*i,.165).rotation.x=-a
 }
 const curl=acc.userData.tail=group(head,.12,-.27,-.45);
 mesh(curl,tail,c,0,0,0);
 mesh(curl,spine,blue,.48,.102,-.704,.116,.196,.096).rotation.z=-.1;
 mesh(curl,spine,deep,.738,.135,-.733,.091,.154,.076).rotation.z=.48;
 mesh(curl,spine,blue,.90,.274,-.64,.062,.119,.067).rotation.z=1.06;
 fuse(curl,'rexTail');
 return {coat,eyeX:.405,eyeY:.407,eyeZ:.687,browY:.687,browZ:.526,
  cheekX:.586,cheekY:-.061,cheekZ:1.116,mouthY:-.373,mouthZ:1.076,mouthScale:1.06}
}

// Reuse the beveled molds for all cameras. The face sits on the front cap,
// with the same thickness behind it so these two read from either side.
function toyMold(path,depth,edge,lift,segments=3,curves=4){
 const geo=new T.ExtrudeGeometry(path,{depth,bevelSegments:segments,bevelSize:edge,bevelThickness:lift,curveSegments:curves});
 return geo.translate(0,0,-depth/2)
}
function melonBody(head,acc,c){
 // The peel, pith and flesh curve together around the entire slice.
 const green=0x008d55,lime=0x87ee27,ink=0x31132f;
 if(!melonBody.molds){
  const flesh=new T.Shape();
  flesh.moveTo(-.143,.991);flesh.quadraticCurveTo(0,1.2,.143,.991);
  flesh.lineTo(1.05,-.2);flesh.quadraticCurveTo(1.108,-.27,.998,-.294);
  flesh.quadraticCurveTo(0,-.844,-.998,-.294);
  flesh.quadraticCurveTo(-1.108,-.27,-1.05,-.2);flesh.closePath();
  const bands=[];
  for(const [top,base,w,lip,depth] of [[-.549,-.628,1.097,.019,1.210],[-.649,-.715,1.102,.019,1.205],[-.741,-.833,1.069,.049,1.114]]){
   const path=new T.Shape(),curve=.262*w*w;
   path.moveTo(-w,top+curve);path.quadraticCurveTo(0,top-curve,w,top+curve);
   path.lineTo(w,base+curve);path.quadraticCurveTo(0,base-curve,-w,base+curve);path.closePath();
   bands.push(toyMold(path,depth,lip,lip,2,9))
  }
  const seed=new T.SphereGeometry(1,8,5),p=seed.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-.35*p.getY(i)));
  seed.computeVertexNormals();
  melonBody.molds={pulp:toyMold(flesh,.965,.092,.127,3,8),bands,seed}
 }
 const {pulp,bands,seed}=melonBody.molds;
 mesh(head,pulp,c,0,0,0);
 bands.forEach((g,i)=>mesh(head,g,[0xfffbca,lime,green][i],0,0,0));
 for(const j of [-1,1]){
  // Seeds on the cut edges make the wedge legible in overhead races.
  for(const [y,z] of [[.66,-.18],[.34,.17],[.04,-.17]]){
   const pit=mesh(head,seed,ink,j*(.143+.762*(.991-y)+.114),y,z,.033,.116,.066);
   pit.rotation.z=j*.652
  }
  for(const [x,y,t] of [[0,.814,0],[-.21,.59,-.37],[.21,.59,.37],[-.744,-.306,-.9],[.744,-.306,.9]])
   mesh(head,seed,ink,x,y,j*.611,.056,.101,.029).rotation.z=t;
  for(let i=-2;i<=2;i++){
   const x=.422*i;
   mesh(head,seed,0x01d77f,x,-.787+.262*x*x,j*.605,.086,.06,.016).rotation.z=x*.54
  }
 }
 acc.position.y=1.087;
 oval(acc,green,-.145,.105,.016,.201,.089,.135).rotation.z=-.51;
 oval(acc,lime,.161,.092,.012,.238,.098,.155).rotation.z=.39;
 return {coat:null,eyeX:.315,eyeY:.072,eyeZ:.619,browY:.315,browZ:.632,cheekX:.508,cheekY:-.146,cheekZ:.615,mouthY:-.266,mouthZ:.613,mouthScale:.8}
}
function starBody(head,acc,c){
 // Zap's broad, rounded points frame the face. A raised flash marks the back.
 const purple=0x6411da,aqua=0x02eee5;
 if(!starBody.molds){
  const path=new T.Shape(),corners=[];
  for(let i=0;i<10;i++){
   const a=i*PI/5,r=i%2?.575:i?1.16:1.141;
   corners.push([r*sin(a),r*cos(a)])
  }
  for(let i=0;i<10;i++){
   const [x,y]=corners[i],r=i%2?.109:.181;
   const toward=j=>[x+(corners[j][0]-x)*r,y+(corners[j][1]-y)*r];
   path[i?'lineTo':'moveTo'](...toward((i+9)%10));
   path.quadraticCurveTo(x,y,...toward((i+1)%10))
  }
  path.closePath();
  const flash=new T.Shape();
  flash.moveTo(-.32,.406);flash.lineTo(.102,.406);flash.lineTo(.341,-.086);
  flash.lineTo(.04,-.086);flash.lineTo(.124,-.495);flash.lineTo(-.347,.059);
  flash.lineTo(-.111,.059);flash.closePath();
  starBody.molds={puff:toyMold(path,.664,.146,.267,4,4),bolt:toyMold(flash,.025,.014,.012,1),
   disc:new T.CylinderGeometry(1,1,1,16),band:new T.TorusGeometry(.9,.087,6,20,PI)}
 }
 const {puff,bolt,disc,band}=starBody.molds;
 mesh(head,puff,c,0,.122,0);
 mesh(head,bolt,purple,0,.083,-.616);
 mesh(head,bolt,aqua,0,.082,-.646,.68,.69,.71);
 // Tilt the music pads toward the camera. Their double headband shows from above.
 for(const j of [-1,1]){
  mesh(head,band,purple,0,.056,j*.126);
  const pad=(color,d,r,h)=>{
   const part=mesh(head,disc,color,j*(.741+d*.79),.047,.026+d*.61,r,h,r);
   part.rotation.set(0,-j*.657,-j*PI/2,'YXZ')
  };
  pad(0x330a72,.05,.278,.22);
  pad(aqua,.19,.299,.129);
  pad(purple,.293,.267,.108);
  pad(0x290c65,.346,.212,.04);
  const decal=mesh(head,bolt,c,j*1.05,.059,.266,.365,.365,.68);
  decal.rotation.y=j*.914
 }
 return {coat:null,eyeX:.33,eyeY:.177,eyeZ:.609,browY:.423,browZ:.616,cheekX:.492,cheekY:-.064,cheekZ:.598,mouthY:-.186,mouthZ:.602,mouthScale:.82}
}

// A portable CRT with phosphor eyes, twin aerials and a winding key on the back.
function tellyBody(head,acc,c){
 if(!tellyBody.shapes){
  function shell(x,y,r,d){
   const p=new T.Shape();p.moveTo(-x+r,-y);p.lineTo(x-r,-y);
   p.quadraticCurveTo(x,-y,x,-y+r);p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);
   p.lineTo(-x+r,y);p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y);
   return toyMold(p,d,.06,.066,3)
  }
  tellyBody.shapes=[shell(.845,.681,.21,1.1),shell(.781,.56,.17,.156),shell(.687,.476,.14,.092)]
 }
 const [cabinet,rim,display]=tellyBody.shapes;
 const coat=mesh(head,cabinet,c,0,-.104,0,1,1,1,1);
 mesh(head,rim,0x1044a6,0,-.064,.582);
 mesh(head,display,0x101744,0,-.064,.688);
 for(const j of [-1,1]){
  box(head,0x19217a,j*.92,-.112,0,.18,.58,.49);
  mesh(head,cyl,0xffa103,j*1.04,-.115,0,.248,.166,.248).rotation.z=PI/2;
  mesh(head,cyl,0xffed57,j*1.13,-.115,0,.137,.026,.137).rotation.z=PI/2;
  oval(acc,0x1a1a64,j*.27,.911,0,.036,.389,.036).rotation.z=-j*.46;
  oval(acc,j>0?0xff265e:0xffd800,j*.45,1.263,0,.157,.163,.157,1);
  for(let l=-1;l<=1;l++)box(head,0x102682,j*.54,.025+l*.132,-.614,.255,.065,.054)
 }
 mesh(head,cyl,0x1734a3,0,.645,0,.306,.112,.306);
 for(let i=-1;i<=1;i++)box(head,[0xfa3a97,0xfff554,0x33ffe0][i+1],i*.185,-.754,.55,.114,.056,.072);
 // Rear charging port
 box(head,0x19217a,0,-.137,-.63,.54,.52,.054);
 for(let i=0;i<3;i++)box(head,0xb2ff29,0,-.28+i*.14,-.67,.355,.082,.041)
 return {coat,eyeX:.288,eyeY:.012,eyeZ:.794,browY:.254,browZ:.813,
  cheekX:.507,cheekY:-.14,cheekZ:.801,mouthY:-.266,mouthZ:.803,mouthScale:.65}
}
// The stripes wrap around Pop's tapered bucket, even in the overhead view.
function popBody(head,acc,c){
 const butter=0xffd54b,caramel=0xff8d11,salt=0xfff7d5;
 if(!popBody.tub){
  const tub=new T.CylinderGeometry(.89,.644,1.5,40,1);
  // Rotate the segments so a single red stripe is centered on the face.
  const colors=[],flat=tub.toNonIndexed();
  for(let i=0;i<flat.attributes.position.count;i++){
   const sector=Math.floor(i/6);
   const color=new T.Color(sector<40&&Math.floor((sector+1)/2)%2?salt:c);
   colors.push(color.r,color.g,color.b)
  }
  flat.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  popBody.tub=flat
 }
 const coat=mesh(head,popBody.tub,skinFinish,0,-.065,0);
 // Keep the striped tub recognizable on the sides and give Pop a clear face.
 popBody.label??=new T.CylinderGeometry(.868,.675,1.135,20,1,true,-.828,1.656);
 mesh(head,popBody.label,salt,0,-.058,0);
 ring(head,0xfff3bc,0,.674,0,.89,.085);ring(head,c,0,-.764,0,.659,.064);
 // Popcorn clusters and a jumping kernel, with a butter pat on top.
 mesh(head,smooth,butter,0,.757,0,.873,.364,.804);
 for(let i=0;i<9;i++){
  const a=i*2*PI/9,x=.69*cos(a),z=.69*sin(a),y=.813+.055*cos(a*3);
  const tint=i%3?salt:butter;
  mesh(head,sphere,tint,x,y,z,.246,.221,.217);
  mesh(head,sphere,tint,x*.97-.114*sin(a),y+.115,z*.99+.085*cos(a),.179,.177,.164);
  mesh(head,sphere,caramel,x*1.25,y+.016,z*1.25,.081,.067,.062)
 }
 oval(acc,salt,-.26,1.098,.033,.31,.225,.311);
 oval(acc,salt,.14,1.15,-.07,.216,.192,.235);
 box(acc,0xffaf0e,.248,1.18,.117,.514,.171,.372).rotation.set(.33,-.36,-.35);
 return {coat,eyeX:.325,eyeY:.158,eyeZ:.749,browY:.415,browZ:.793,cheekX:.536,cheekY:-.105,cheekZ:.547,mouthY:-.252,mouthZ:.748,mouthScale:.85}
}
const characterBodies={6:glazeBody,8:starBody,11:rexBody,13:tellyBody,15:popBody,16:melonBody};

function puppet(scene,k,detail){
 const root=group(scene),shade=shadow(root,2.55,1.52),rig=group(root),head=group(rig,0,1,0),c=coats[k];
 const arms=[],feet=[],eyes=[],brows=[],happy=[],acc=group(head);
 const form=characterBodies[k]?.(head,acc,c);
 const coat=form?form.coat:oval(head,c,0,0,0,1,.935,.856);
 const fuzz=detail&&!form&&[0,1,2,4,5,7,10].includes(k)?(fur[k]??=fabric(c)).clone():null;
 if(fuzz)coat.add(fuzz);
 const {eyeX=.335,eyeY=.202,eyeZ=.77,browY=.48,browZ=.68,cheekX=.64,cheekY=-.087,
  cheekZ=.647,mouthY=-.297,mouthZ=.854,mouthScale=1}=form||{};
 const bright=k===13,wide=k===0||k===3||k===11||k===18;
 const eyeInk=bright?0x50ffea:dark,browInk=bright||k===18||k===5?milk:dark;
 const flat=[6,8,11,13,16].includes(k);
 const mitt=k===10?soles[k]:k===13?0xffb512:k===6?0xffa338:k===15?milk:k===16?0x00bb6e:c;
 for(let j=0;j<2;j++){
  const q=j?1:-1;
  const foot=group(rig,q*.385,.135,.27);feet.push(foot);
  oval(foot,soles[k],0,0,0,k===11?.345:.29,.16,k===11?.391:.34);
  if(k===11)for(let l=-1;l<=1;l++)oval(foot,milk,l*.154,-.037,.327-.057*Math.abs(l),.062,.06,.1);
  if(k===2){
   oval(foot,0xf697a9,0,-.14,0,.135,.034,.123);
   for(let l=-1;l<=1;l++)oval(foot,pink,l*.12,-.106,.188-.04*Math.abs(l),.05,.033,.056)
  }
  if(k===0)for(let l=-1;l<=1;l++)oval(foot,orange,l*.15,0,.205,.12,.102,.17);
  const arm=group(head,q*(k===6?.89:.75),-.25,k===6?.07:.29);arms.push(arm);
  if(k===11)arm.scale.setScalar(.69);
  oval(arm,mitt,q*.23,0,0,.35,.16,.175);oval(arm,mitt,q*.48,.005,.02,.19,.175,.185);
  const blush=oval(head,[6,9,16,17].includes(k)?0xff9c9d:0xff6992,q*cheekX,cheekY,cheekZ,form?.138:.18,bright?.044:.092,.043);blush.rotation.y=q*(flat?.13:.68);
  const eye=group(head,q*eyeX,eyeY,eyeZ);eye.rotation.y=q*(flat?0:.25);eyes.push(eye);
  const whiteSize=k===11?.212:k===18?.19:.27;
  if(wide)oval(eye,0xfff8fe,0,0,0,whiteSize,whiteSize*1.064,.155,1);
  const e=wide?.155:.052,look=k===0?.096:flat?0:-q*.04;
  oval(eye,eyeInk,look,.008,e,bright?.076:.091,bright?.139:.118,.057,1);
  oval(eye,0xffffff,look-.021,.056,e+.048,.029,.029,.014,-1);
  const lid=group(head,q*eyeX,eyeY-.02,eyeZ+(form?.035:.074));happy.push(lid);lid.rotation.y=q*(flat?0:.35);
  arc(lid,bright||k===18?0xffffff:dark,[[-.15,0,0],[0,.085,.006],[.15,0,0]],.036);
  const brow=group(head,q*eyeX,browY,browZ);brows.push(brow);brow.rotation.y=q*(flat?0:.37);
  arc(brow,browInk,[[-.108,0,0],[0,.028,.014],[.108,0,0]],.035);
  if(k===1){
   const ear=group(head,q*.643,.666,.012);ear.rotation.z=-q*.36;
   mesh(ear,new T.ConeGeometry(.354,.68,24),c,0,.117,0,1,1,.78);
   mesh(ear,new T.ConeGeometry(.228,.44,20),0xff92bd,0,.124,.115,1,1,.72);
   for(let n of [-1,1])oval(head,0x7139b7,q*.865,.052+n*.084,.423,.14,.032,.044).rotation.y=q*.91;
  }else if(k===2){
   oval(head,0x965033,q*.864,.013,0,.34,.679,.365).rotation.z=q*.29;
   oval(head,milk,q*.143,-.061,.866,.185,.13,.096);
  }else if(k===3)oval(head,c,q*.431,.55,.14,.409,.376,.367);
 }
 const mouth=group(head,0,mouthY,mouthZ);
 if(!k)oval(mouth,orange,0,0,0,.548,.39,.18);
 oval(mouth,bright?0x69fbff:0x480e2a,0,-.013,k===0?.115:0,.398,.297,.139);
 const tongue=oval(mouth,0xff507f,.048,-.194,k===0?.26:.122,.223,.123,.084);
 if(!k)oval(mouth,orange,0,.284,.09,.47,.056,.08);
 if([0,3,4,7,10,12,15,17].includes(k))for(let j of [-1,1])box(mouth,0xfffdf4,j*.071,.208,k===0?.252:.114,.13,.135,.06);
 if(k===1||k===2)oval(head,k===1?pink:dark,0,.035,k===1?.904:.977,.095,.064,.059,1);
 if(!k){
  acc.position.set(-.21,.824,.031);acc.rotation.z=.27;
  for(let i=0;i<9;i++)oval(acc,milk,.396*cos(i*.698),0,.371*sin(i*.698),.276,.092,.278);
  oval(acc,milk,0,0,0,.532,.105,.5);oval(acc,0xffa000,0,.08,.07,.327,.236,.33,1);
 }else if(k===1){
  ring(acc,0xa3ec20,0,.533,0,.774,.126).scale.y=.88;
  for(let i=-1;i<=1;i++)oval(head,0x783ab3,i*.183,.74,.467,.052,.136,.05).rotation.x=-.7;
 }else if(k===2){
  acc.position.set(.254,.804,.01);acc.rotation.z=-.32;
  mesh(acc,cyl,orange,0,0,0,.575,.096,.575,1);
  mesh(acc,new T.CylinderGeometry(.106,.406,.68,32),orange,0,.37,0,1,1,1,1);
  mesh(acc,new T.CylinderGeometry(.205,.275,.154,32),milk,0,.41,0);
  ring(acc,orange,0,.712,0,.086,.032);
 }else if(k===3){
  acc.position.set(0,.69,.498);acc.rotation.z=-.12;acc.rotation.x=-.34;
  for(let j of [-1,1])star(acc,j*.405,0,0);box(acc,0xff3692,0,0,0,.33,.091,.09);
 }
 if(k>=4&&!form)addCostume(k,head,acc,c);
 const bubble=oval(head,new T.MeshPhongMaterial({color:0xb4eeff,transparent:true,opacity:.52,shininess:90,specular:0xffffff}),-.2,.15,1.03,.16);
 oval(bubble,0xffffff,-.31,.48,.84,.161,.129,.079,-1);
 for(const [i,list] of [eyes,arms,feet,happy,brows].entries()){
  for(const [j,part] of list.entries())fuse(part,k+':'+i+':'+j)
 }
 fuse(head,k+'h',coat);fuse(mouth,k+'m',tongue);fuse(acc,k+'a');
 const tilt=acc.rotation.z;
 function animate(t,mood='',amount=0,running=false){
  const h=t*3.5+k,sleep=mood==='sleep',poke=mood==='poke',jump=mood==='jump',spin=mood==='spin',dance=mood==='dance',laugh=mood==='laugh'||dance;
  // A hit goes through a wide-eyed recoil, a squash and a smaller rebound.
  // The face and hat follow through a beat later than the center of mass.
  const wallop=mood==='bonk',shock=wallop?Math.min(1,Math.max(0,amount)):0;
  const spring=shock?sin((1-shock)*PI*2)*shock:0;
  const stride=running&&!sleep&&!laugh&&!poke&&!wallop?sin(15*t):0;
  const clap=laugh?sin(h*2):0;
  const hop=jump?sin(amount*PI)*1.21:wallop?.38*shock*sin(PI*shock):laugh?.24*clap*clap:0;
  const bounce=sleep?.035*sin(h*.63):.038*sin(h)+.027*sin(2*h);
  rig.position.y=hop+Math.max(bounce,0);
  rig.rotation.set(sleep?-.36:0,spin?amount*PI*2:0,dance?.32*sin(h*2):sleep?-.2:poke?-.17*amount:.041*sin(h*.75));
  rig.scale.set(1-bounce*.49,1+bounce,1-bounce*.49);
  const pop=.28*spring+.061*clap+.04*Math.abs(stride);
  rig.scale.x*=1-.48*pop;rig.scale.y*=1+pop;rig.scale.z*=1-.48*pop;
  rig.rotation.z+=.56*spring+.075*stride;
  rig.rotation.x+=-.4*shock+.11*Math.abs(stride);
  shade.scale.x=2.55-hop*.5;
  head.position.y=1;
  head.rotation.set(.038*sin(h)+.02,running?0:poke?.48*amount:.102*sin(h*.63),sleep?-.16:sin(h*.53)*.066);
  if(acc.userData.tail)acc.userData.tail.rotation.y=.12*sin(h)+.12*stride+.09*clap;
  acc.rotation.x=(k===3?-.34:0)+sin(h-.62)*.055+.16*clap+.23*spring;
  acc.rotation.z=tilt+.052*sin(h*1.8)-.18*spring-.096*stride;
  if(wallop)head.rotation.z+=.34*shock*sin(16*shock);
  for(let j=0;j<2;j++){
   let sign=j?1:-1;
   const wink=mood==='pose'&&j===0;
   const closed=wink||sleep||laugh||(!wallop&&h%13<.42);
   // Each impact has a wide-eyed windup followed by a quick squint.
   const goggle=shock*(.82+.18*sign);
   eyes[j].scale.set(1+.39*goggle+.08*Math.abs(stride),1+.51*goggle-.38*spring,1+.22*shock);
   eyes[j].visible=!closed;happy[j].visible=closed;happy[j].rotation.z=sleep?PI:0;
   brows[j].rotation.z=sign*(k===0?-.32:poke?.46*amount:.17);
   arms[j].rotation.z=sign*(sleep?-1.27:laugh?.84+sin(h*2)*.45:poke&&j?-.14:k===0?.82+.24*sin(h*2):-.91+.18*sin(h));
   arms[j].rotation.y=-sign*(sleep?1.43:poke&&j?(running?1.56:.08):k===0?1.12:.76);
   arms[j].scale.x=poke&&j?1+.84*amount:k===11?.69:1;
   feet[j].rotation.x=sleep?-1.66:.1*sin(h)*sign;
   feet[j].position.y=sleep?.45+.04*sin(h)*sign:.143+(dance?.16*Math.max(0,sin(h*2)*sign):0);
   feet[j].position.z=sleep?.935:.27+.12*stride*sign;
   brows[j].position.y=browY+.083*shock+.03*clap;
   brows[j].rotation.z+=sign*(-.74*shock+.2*stride);
   arms[j].rotation.z+=sign*(1.56*shock+.52*sign*stride+(mood==='pose'?1.61:.0));
   // Keep Glaze’s eyes outside the reach of its waving mitts.
   if(k===6&&!poke&&!sleep)arms[j].rotation.y*=(laugh?.31:.6);
   if(stride)arms[j].rotation.y+=stride*.69;
   if(wallop)feet[j].rotation.x+=sign*shock*1.4;
  }
  bubble.visible=sleep;bubble.scale.setScalar(.19+.055*sin(h*.63));
  tongue.rotation.z=.145*sin(h);if(!k){tongue.position.z=.341;tongue.scale.set(.223,.13,.195);tongue.position.y=-.246+.046*sin(h*2)};tongue.position.x=.046+.056*sin(h*1.5);
  mouth.scale.y=sleep?.36:jump||laugh||!k?1+.1*sin(h*2):.69+.104*sin(h);
  mouth.scale.x=1-.53*shock+.075*clap;
  mouth.scale.y+=.39*shock;
  mouth.scale.z=1;mouth.scale.multiplyScalar(mouthScale);
  mouth.position.y=k===0?-.237:mouthY+(sleep?.072:0);
 }
 return {root,rig,head,animate,k,shade,feet,arms,fuzz}
}
// Bake rigid parts in their parent's local coordinates, retaining movable groups
// (like the exhaust jets). Instance colors keep the paint and chrome distinct.
function batchParts(root){
 const groups=new Map(),keep=[];
 for(const child of root.children){
  if(!child.isMesh){keep.push(child);continue}
  const key=child.geometry.id+':'+child.material.type;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(child)
 }
 root.clear();
 for(const o of keep)root.add(o);
 for(const list of groups.values()){
  if(list.length===1){root.add(list[0]);continue}
  const proto=list[0],batch=new T.InstancedMesh(proto.geometry,mat(0xffffff,proto.material.isMeshBasicMaterial?-1:1),list.length);
  list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,o.material.color)});
  root.add(batch)
 }
}
function kart(base,i){
 const k=group(base),paint=mat(inks[i],1),jet=group(k);
 oval(k,dark,0,.17,0,.43,.13,.64);
 oval(k,paint,0,.31,.04,.48,.22,.67);
 box(k,milk,0,.37,.535,.14,.135,.3);
 box(k,paint,0,.52,-.54,.98,.11,.18);
 for(const s of [-1,1]){
  box(k,dark,s*.26,.41,-.47,.055,.22,.075);
  oval(k,mat(0xfffbbf,-1),s*.23,.355,.566,.107,.094,.073);
  for(const end of [-1,1]){
   mesh(k,cyl,dark,.427*s,.189,.35*end,.192,.166,.192).rotation.z=PI/2;
   mesh(k,cyl,milk,.51*s,.189,.35*end,.095,.025,.095).rotation.z=PI/2
  }
  oval(jet,mat(0xff6c2d,-1),s*.23,.2,-.75,.106,.105,.394);
  oval(jet,mat(0xfff83a,-1),s*.23,.25,-.688,.08,.1,.259)
 }
 batchParts(k);batchParts(jet);k.userData.jet=jet;
 return k
}
// Build the trolley only in Bumper Carts. The tyres stay planted while
// the flexible basket pitches and the fruit bounces separately on impact.
function cart(g,i){
 const vehicle=group(g);
 vehicle.userData.slot=i;
 return vehicle
}
function fitCart(vehicle){
 const u=vehicle.userData,paint=inks[u.slot],tyre=0x221445,steel=0xceecff,trim=0x5387b0;
 const disc=fitCart.disc??=new T.CylinderGeometry(1,1,1,14);
 const round=fitCart.round??=new T.SphereGeometry(1,10,6);
 const chassis=group(vehicle),rack=u.rack=group(vehicle),jets=u.jets=group(vehicle,0,.245,-.565);
 const sides=[-1,1];
 // Solid rubber bumpers, four castors and raised hubcaps.
 box(chassis,tyre,0,.218,.017,.69,.092,1.04);
 box(chassis,tyre,0,.247,.562,1.018,.154,.158);
 box(rack,paint,0,.277,.618,1.057,.096,.105);
 for(const s of sides){
  for(const end of sides){
   const z=end*.379;
   mesh(chassis,disc,tyre,s*.432,.145,z,.144,.162,.144).rotation.z=PI/2;
   mesh(chassis,disc,steel,s*.514,.145,z,.091,.018,.091).rotation.z=PI/2;
   mesh(chassis,disc,trim,s*.529,.145,z,.046,.021,.046).rotation.z=PI/2
  }
  mesh(chassis,round,0xfffb92,.37*s,.28,.664,.084,.05,.026);
  box(chassis,steel,0,.172,.38*s,.851,.068,.054);
  mesh(chassis,disc,trim,.261*s,.244,-.507,.117,.175,.117).rotation.x=PI/2;
  mesh(chassis,disc,tyre,.261*s,.244,-.596,.087,.024,.087).rotation.x=PI/2;
  mesh(jets,round,0xff5713,s*.261,0,-.342,.098,.083,.339);
  mesh(jets,round,0xffed38,s*.261,.035,-.221,.079,.075,.236)
 }
 fuse(chassis,'cartWheels');
 batchParts(jets);
 // Open wire sides, a flared rim, and an oversized push handle behind the rider.
 box(rack,paint,0,.326,.028,.87,.083,.94);
 box(rack,tyre,0,.376,-.166,.645,.059,.553);
 for(const s of sides){
  box(rack,paint,.451*s,.625,.031,.095,.099,1.077);
  box(rack,steel,.424*s,.475,.032,.036,.039,.971);
  for(let j=-2;j<=2;j++)
   box(rack,steel,.43*s,.48,.218*j+.034,.036,.318,.039).rotation.z=-s*.135;
  box(rack,trim,.414*s,.594,-.493,.062,.474,.063).rotation.x=-.464;
  mesh(rack,round,paint,.448*s,.627,.539,.064,.065,.066);
  box(rack,paint,0,.624,.5*s+.034,.899,.092,.092);
  box(rack,steel,0,.482,.482*s+.031,.861,.036,.035);
  for(let j=-2;j<=2;j++)
   box(rack,steel,.161*j,.479,.482*s+.031,.038,.315,.038).rotation.x=s*.13;
  box(rack,milk,.078*s,.676,.538,.178,.014,.054).rotation.y=.44*s;
  mesh(rack,round,tyre,.461*s,.802,-.598,.068,.076,.074)
 }
 mesh(rack,disc,paint,0,.8,-.597,.069,.926,.069).rotation.z=PI/2;
 fuse(rack,'cartRack'+u.slot);
 // The groceries are part of the trolley, never loose pickups on the board.
 const cargo=u.cargo=group(rack,0,.657,.354);
 for(const s of sides){
  const a=group(cargo);
  for(const side of sides)
   mesh(a,round,s<0?0xff142c:0x8bf400,side*.051,0,0,.145,.179,.178);
  box(a,0x652437,0,.183,0,.031,.12,.032).rotation.z=.21;
  mesh(a,round,0x00c661,.062,.215,0,.11,.046,.056).rotation.z=.47;
  mesh(a,round,milk,-.102,.087,.132,.034,.049,.017);
  fuse(a,s<0?'cartRed':'cartGreen')
 }
 const coin=group(cargo,0,.124,-.104);
 mesh(coin,disc,0xffad00,0,0,0,.183,.069,.183).rotation.x=PI/2;
 mesh(coin,disc,0xffed4d,0,0,0,.141,.081,.141).rotation.x=PI/2;
 box(coin,milk,0,0,0,.046,.157,.093);
 coin.rotation.set(-.35,.43,-.32);
 fuse(coin,'cartToken')
}
function animateCart(vehicle,body,t,yaw,mini,n){
 const u=vehicle.userData;
 if(!u.rack)fitCart(vehicle);
 const {rack,cargo,jets}=u,bag=body.bag||0;
 const hit=mini?0:Math.min(1,body.hit||0),recoil=hit*cos(6*(1-hit));
 const ax=body.bumpX||0,az=body.bumpZ||0;
 const roll=mini?0:Math.min(1,Math.hypot(body.vx,body.vz)/5);
 const boost=body.boost>0,bounce=.012*roll*sin(t*19+u.slot)-.054*recoil;
 vehicle.rotation.y=yaw;
 rack.position.y=bounce;
 rack.rotation.x=-.21*recoil*(ax*sin(yaw)+az*cos(yaw))-(boost&&!mini?.07:0);
 rack.rotation.z=.224*recoil*(ax*cos(yaw)-az*sin(yaw));
 jets.visible=boost;
 jets.scale.z=(n>8?.77:1)*(mini?.93:1+.18*sin(t*38));
 cargo.visible=bag>0;
 if(bag){
  const [apple,green,coin]=cargo.children;
  const lift=hit*sin(PI*hit)*.31;
  cargo.position.y=.675+lift+.016*roll*cos(t*19+u.slot);
  cargo.rotation.z=-.29*recoil+.071*roll*sin(t*8);
  apple.position.x=bag>1?-.212:0;
  green.visible=bag>1;green.position.x=.212;
  coin.visible=bag>=3
 }
 return .383+bounce+.106*hit
}

// Hammer Time. One solid, striped squeaker per player and a tapered streak
// only during the spin. Both finishes share geometry across all twelve seats.
let malletKit;
function mallet(base,i){
 if(!malletKit){
  const white=0xfff9de,blue=0x33105f,aqua=0x3bfbff,gold=0xffbb0c;
  const disc=new T.CylinderGeometry(1,1,1,16),dome=new T.SphereGeometry(1,14,8);
  const star=new T.Shape();
  for(let j=0;j<10;j++){
   const a=j*PI/5,r=j%2?.083:.158;
   star[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
  }
  star.closePath();
  const badge=new T.ExtrudeGeometry(star,{depth:.014,bevelSize:.006,bevelThickness:.006,bevelSegments:1});
  function make(local){
   const g=new T.Group(),rubber=local?gold:0xf02172,band=local?0xff3a20:aqua;
   // Grip, shaft, spring collar.
   mesh(g,disc,blue,0,.32,0,.076,.89,.076);
   mesh(g,disc,gold,0,.48,0,.081,.44,.081);
   mesh(g,dome,band,0,-.118,0,.114,.085,.114);
   for(const y of [.078,.21,.654])mesh(g,disc,white,0,y,0,.09,.043,.09);
   mesh(g,disc,band,0,.746,0,.134,.152,.134);
   const barrel=(color,x,r,w)=>{mesh(g,disc,color,x,1,0,r,w,r).rotation.z=PI/2};
   barrel(blue,0,.227,.62);
   for(const s of [-1,1]){
    barrel(white,s*.2,.234,.051);
    barrel(band,s*.26,.259,.074);
    barrel(rubber,s*.341,.289,.121);
    mesh(g,dome,rubber,s*.399,1,0,.073,.289,.289);
    mesh(g,dome,white,s*.445,1,0,.031,.198,.198);
   }
   // Tilt the embossed star up towards the arena camera.
   mesh(g,badge,local?white:gold,0,1.157,.167).rotation.x=-.75;
   fuse(g,'squeaker'+local);
   return g.children[0].geometry
  }
  const arc=new T.RingGeometry(1.08,1.43,14,1,0,1.17),p=arc.attributes.position;
  for(let j=0;j<p.count;j++){
   const a=Math.atan2(p.getY(j),p.getX(j)),r=1.26+(j<15?-.18:.17)*(1-a/1.17);
   p.setXYZ(j,r*cos(a),r*sin(a),0)
  }
  malletKit={local:make(true),normal:make(false),arc,
   shine:new T.MeshPhongMaterial({vertexColors:true,shininess:44,specular:0x64456b}),
   cooling:new T.MeshPhongMaterial({vertexColors:true,color:0xa190bf}),
   swipe:new T.MeshBasicMaterial({color:0xfff6ac,transparent:true,opacity:.77,depthWrite:false,side:T.DoubleSide})}
 }
 const m=group(base),d=m.userData;d.seat=i;d.cast={x:0,z:0,h:0};
 d.club=put(m,new T.Mesh(malletKit.normal,malletKit.shine));
 d.trail=put(m,new T.Mesh(malletKit.arc,malletKit.swipe),0,.409,0);
 d.trail.rotation.x=PI/2;d.trail.visible=false;
 return m
}
function animateMallet(m,body,t,now,yaw,mini,n,me){
 const {club,trail,seat}=m.userData;
 const age=(now-(body.stamp??-Infinity))*.001;
 const swing=age>=0&&age<.46;
 const drop=swing?sin(.5*PI*Math.min(1,age/.074,(.46-age)/.14)):0;
 const u=swing?Math.min(1,age/.36):0;
 const spin=mini?0:2*PI*u*u*(3-2*u);
 const cooling=body.wait>0&&!swing;
 const idle=mini?0:.053*sin(t*5+seat*1.77);
 const lift=body.air?.66*sin(PI*Math.min(1,body.air/.55)):0;
 const size=me?1:n>8?.81:n>5?.88:.94;
 // The springy overshoot is cosmetic. A miss still has the shorter recovery.
 const rebound=!mini&&swing&&body.struck===0&&age>.22?sin((age-.22)/.24*PI):0;
 const roll=(cooling?.92:.48)+idle-.44*rebound;
 // Keep the resting head beside the mascot even when facing sideways.
 // Extend the arm as the squeaker spins out to the edge of the scoring ring.
 m.rotation.y=.17*sin(yaw)-.115+spin;
 m.position.y=lift;
 club.geometry=me?malletKit.local:malletKit.normal;
 club.material=cooling?malletKit.cooling:malletKit.shine;
 club.position.set(.315+.024*drop,.455+.05*(1-drop),.043);
 club.rotation.z=-roll-(1.541-roll)*drop+.42*rebound;
 club.scale.setScalar(size+(1-size)*drop);
 // Project the center of the physical barrel into its player's space.
 const dx=club.position.x-sin(club.rotation.z)*club.scale.y,dz=club.position.z,a=m.rotation.y;
 const cast=m.userData.cast;
 cast.x=dx*cos(a)+dz*sin(a);cast.z=dz*cos(a)-dx*sin(a);
 cast.h=lift+club.position.y+cos(club.rotation.z)*club.scale.y;
 trail.visible=!mini&&u>.12&&u<.94
}

// Each toy bakes down once into a single indexed mesh. Instances share its geometry.
const toyShapes=new Map();
const toyFinish=new T.MeshPhongMaterial({vertexColors:true,shininess:43,specular:0x636172});
function toyModel(kind){
 const out=new T.Group();out.name=kind;
 if(!toyShapes.has(kind)){
  const pos=[],norm=[],rgb=[],index=[];
  const red=0xff244f,gold=0xffbc00,lemon=0xffe72d,ice=0x8ceffa,white=0xfff9ea,
   wood=0xbb471e,blue=0x1961df,violet=0x7131d8,grape=0x290f56,ink=0x171431,
   mint=0x36f4bb,lime=0x7fe324,rose=0xff319e,tangerine=0xff6710,sky=0x10c6fb;
  const tint=new T.Color(),v=new V(),n=new V(),xf=new T.Matrix4(),nm=new T.Matrix3();
  const pose=new T.Matrix4(),rot=new T.Quaternion(),rpy=new T.Euler();
  const ballShape=kind==='fan'?new T.SphereGeometry(1,7,5):new T.SphereGeometry(1,12,8);
  const discShape=new T.CylinderGeometry(1,1,1,18);
  function face(rx=0,rz=0){pose.makeRotationFromEuler(rpy.set(rx,0,rz))}
  function stamp(geo,c,x,y,z,a=1,b=a,d=a,rx=0,rz=0){
   const offset=pos.length/3,raw=geo.attributes;
   tint.set(c);
   xf.compose(v.set(x,y,z),rot.setFromEuler(rpy.set(rx,0,rz)),n.set(a,b,d)).premultiply(pose);
   nm.getNormalMatrix(xf);
   for(let j=0;j<raw.position.count;j++){
    v.fromBufferAttribute(raw.position,j).applyMatrix4(xf);
    n.fromBufferAttribute(raw.normal,j).applyNormalMatrix(nm);
    pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);rgb.push(tint.r,tint.g,tint.b);
   }
   if(geo.index)for(const j of geo.index.array)index.push(j+offset);
   else for(let j=0;j<raw.position.count;j++)index.push(j+offset)
  }
  const puff=(...args)=>stamp(ballShape,...args),brick=(...args)=>stamp(cube,...args);
  const disc=(c,x,y,z,r,h,rx=0,rz=0)=>stamp(discShape,c,x,y,z,r,h,r,rx,rz);
  const hoop=(c,x,y,z,r,b,rx=0)=>stamp(new T.TorusGeometry(r,b,6,20),c,x,y,z,1,1,1,rx);
  const tube=(c,r,pts)=>stamp(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),10,r,6,false),c,0,0,0);
  function badge(c,x,y,z,r){
   const s=new T.Shape();
   for(let j=0;j<10;j++){
    let a=j*PI/5,k=r*(j%2?.53:1);
    s[j?'lineTo':'moveTo'](sin(a)*k,cos(a)*k)
   }
   s.closePath();
   stamp(new T.ExtrudeGeometry(s,{depth:r*.32,bevelThickness:r*.103,bevelSize:r*.09,bevelSegments:1}),c,x,y,z)
  }
  const sides=[-1,1];
  switch(kind){
   case 'moleCounter':{
    // A single vertex-coloured mesh per cabinet, including all nine holes.
    const turf=0x85e647;
    for(const [c,y,r,h] of [[grape,-.24,2.39,.37],[wood,-.12,2.42,.43],[gold,.058,2.45,.22],[turf,.18,2.39,.15]]){
     stamp(discShape,c,0,y,0,r,h,r*.76,.338)
    }
    for(let i=0;i<9;i++){
     const row=Math.floor(i/3)-1,lane=i%3-1;
     const z=row*1.09,x=lane*(row===0?1.54:1.32);
     for(const [c,y,r] of [[0xb26924,.26,.57],[0x361335,.32,.48]])
      puff(c,x,y*cos(.338)-z*sin(.338),z*cos(.338)+y*sin(.338),r,.055,r*.83,.338)
    }
    for(const sign of sides){
     for(let j=0;j<3;j++)puff(lemon,sign*(1.22+j*.36),-.83+j*.084,1.92,.079);
     for(let j=0;j<3;j++)puff(j===1?lime:mint,sign*(2.03+j*.09),.41,-.46,.09,.29,.08,0,-sign*(j-1)*.57)
    }
    break;
   }
   case 'fan':
    // The outer colour is supplied by the containing instanced mesh.
    puff(white,0,.044,0,.352,.34,.31);
    for(const sign of sides){
     puff(white,sign*.223,.297,0,.121);
     puff(ink,sign*.107,.069,.302,.034,.063,.021);
     puff(rose,sign*.184,.006,.267,.069,.039,.028)
    }
    puff(grape,0,-.035,.298,.07,.067,.028);
    puff(rose,0,-.064,.317,.042,.026,.018);break;
   case 'gavel':
    disc(tangerine,0,.396,0,.108,.792);
    disc(grape,0,.12,0,.136,.18);
    disc(rose,0,.932,0,.268,.632,0,PI/2);
    for(const side of sides){
     disc(lemon,side*.24,.932,0,.295,.106,0,PI/2);
     disc(red,side*.349,.932,0,.278,.113,0,PI/2);
    }
    badge(white,0,.932,.258,.137);
    break;
   case 'whacker':
    puff(rose,0,0,0,.354,.345,.31);
    for(let j of sides)disc(lemon,0,j*.22,0,.314,.074);
    disc(red,0,-.33,0,.345,.143);disc(rose,0,.33,0,.345,.143);
    badge(white,0,0,.312,.16);break;
   case 'bonkStar':
    badge(lemon,0,0,0,.16);break;
   case 'apple':
    face(-.38);
    for(let j of sides)puff(red,.091*j,0,0,.229,.275,.268,0,-.18*j);
    disc(wood,0,.286,0,.03,.191,0,-.2);puff(lime,.11,.321,0,.143,.06,.085,0,.46);
    puff(white,-.158,.154,.221,.046,.047,.023);break;
   case 'banana':
    face(-.71,.25);
    tube(lemon,.119,[[-.315,.149,0],[-.233,-.071,0],[.053,-.15,0],[.28,-.09,0],[.362,.046,0]]);
    puff(lemon,-.306,.155,0,.12,.123,.117);puff(lemon,.359,.038,0,.115,.116,.115);
    disc(wood,-.311,.298,0,.048,.115,0,.36);puff(wood,.396,.12,0,.043);break;
   case 'coin':
    face(-.81,-.12);
    disc(gold,0,0,0,.327,.123,PI/2);hoop(lemon,0,0,.063,.286,.039);
    badge(0xfff9ad,0,0,.07,.182);break;
   case 'bag':
    face(-.59);
    hoop(ink,0,.218,0,.113,.026);
    brick(violet,0,0,0,.61,.439,.309);
    for(let j of sides){
     brick(rose,j*.172,0,0,.06,.455,.328);puff(ink,j*.206,-.233,0,.05);
    }
    brick(lemon,.035,.015,.169,.14,.159,.039,0,.24);break;
   case 'bell':
    disc(grape,0,.05,0,.326,.091);
    puff(gold,0,.117,0,.275,.229,.275);
    hoop(lemon,0,.117,0,.261,.031,PI/2);
    disc(tangerine,0,.355,0,.042,.118);
    puff(lemon,0,.417,0,.112,.044,.112);break;
   case 'managerCap':
    // A scarlet pillbox cap with star badge, tilted to face the elevated camera.
    face(-.71,.075);
    disc(ink,0,.023,0,.36,.115);
    puff(ink,0,.01,.249,.365,.059,.262);
    disc(red,0,.192,0,.366,.322);
    disc(gold,0,.081,0,.374,.067);
    disc(lemon,0,.338,0,.374,.041);
    disc(rose,0,.369,0,.336,.044);
    badge(lemon,0,.213,.377,.136);
    puff(lemon,0,.42,0,.09,.055,.09);
    break;
   case 'blueFizz':
   case 'drink':
    face(-.23);
    stamp(new T.CylinderGeometry(.231,.157,.468,16),kind==='blueFizz'?sky:rose,0,0,0);
    disc(white,0,.244,0,.25,.066);
    disc(sky,.063,.318,0,.028,.229,0,-.23);
    puff(lemon,-.12,.28,0,.125,.125,.038);badge(white,0,.021,.191,.101);break;
   case 'glue':
    face(-.44,-.22);
    puff(white,0,0,0,.244,.271,.179);disc(blue,0,.226,0,.139,.094);
    stamp(new T.CylinderGeometry(.046,.106,.201,12),tangerine,0,.36,0);
    puff(blue,0,-.011,.144,.167,.168,.048);puff(lemon,0,-.02,.194,.075,.09,.02);break;
   case 'ruler':
    face(-1.26,-.65);
    brick(gold,0,0,0,.828,.243,.097);
    for(let j=-3;j<=3;j++)brick(grape,.109*j,j%2?.048:.077,.056,.029,j%2?.127:.067,.018);
    brick(lemon,0,-.079,.049,.825,.042,.016);break;
   case 'balloon':
    puff(rose,0,.477,0,.271,.318,.271);
    stamp(new T.ConeGeometry(.067,.102,8),red,0,.142,0);
    tube(white,.013,[[0,.143,0],[-.043,.054,0],[.032,-.045,0]]);
    puff(white,-.116,.668,.181,.05,.056,.032);break;
   case 'hammer':
    face(-.69,-.56);
    disc(gold,0,-.093,0,.073,.566);disc(red,0,-.331,0,.087,.145);
    disc(blue,0,.211,0,.159,.477,0,PI/2);
    for(let j of sides)disc(ice,j*.252,.211,0,.182,.084,0,PI/2);break;
   case 'camera':
    face(-.773);
    brick(rose,0,0,0,.719,.476,.285);
    brick(ink,0,.261,0,.29,.125,.216);
    brick(white,.236,.135,.153,.114,.077,.038);
    disc(grape,0,-.008,.203,.212,.155,PI/2);
    hoop(ice,0,-.008,.291,.152,.028);puff(blue,0,-.008,.285,.132,.132,.051);
    puff(white,-.04,.043,.323,.038);break;
   case 'claw':
    disc(grape,0,.331,0,.05,.237);
    disc(rose,0,.171,0,.158,.138);
    disc(lemon,0,.111,0,.162,.05);
    for(let j=0;j<3;j++){
     const x=cos(PI*j*2/3-PI/6),z=sin(PI*j*2/3-PI/6);
     tube(ice,.053,[[x*.086,.115,z*.086],[x*.343,-.106,z*.343],[x*.338,-.222,z*.338],[x*.19,-.336,z*.19]]);
     puff(violet,x*.19,-.336,z*.19,.071);
    }break;
   case 'plush':
    face(-.64);
    puff(0xff9244,0,0,0,.283,.259,.229);
    for(let j of sides){
     puff(wood,j*.217,.188,0,.122);puff(rose,j*.217,.19,.085,.069,.063,.039);
     puff(ink,j*.114,.025,.221,.033);
    }
    puff(white,0,-.067,.228,.114,.085,.036);puff(ink,0,-.043,.261,.049,.037,.025);break;
   case 'battery':
    face(-.68,-.41);
    disc(lime,0,0,0,.21,.518);disc(ink,0,.241,0,.217,.141);disc(ice,0,.346,0,.096,.089);
    disc(ink,0,-.241,0,.213,.065);
    brick(grape,0,0,.214,.198,.056,.035);brick(grape,0,0,.214,.056,.194,.035);break;
   case 'sock':
    face(-.83,-.31);
    puff(mint,-.091,.073,0,.146,.316,.144);
    puff(mint,.044,-.152,0,.269,.143,.138);
    puff(rose,.212,-.153,0,.127,.126,.131);
    disc(rose,-.091,.304,0,.172,.127);disc(white,-.091,.223,0,.158,.041);break;
   case 'roomba':
    disc(ink,0,.112,0,.401,.205);disc(ice,0,.22,0,.38,.047);
    disc(blue,0,.251,0,.33,.036);hoop(mint,0,.271,0,.103,.023,PI/2);
    for(let j of sides){puff(lemon,j*.128,.156,.384,.044);disc(rose,j*.309,.028,.221,.118,.041)}break;
   case 'box':
    brick(0xf58f3c,0,0,0,.583,.507,.548);
    brick(0xffdc77,0,0,0,.157,.518,.563);
    brick(white,.138,.264,.025,.173,.012,.214,0,.01);
    brick(wood,0,.262,-.095,.035,.013,.263);break;
   case 'penguin':
    face(-.46);
    puff(ink,0,0,0,.263,.332,.22);
    puff(white,0,-.052,.132,.211,.23,.124);
    for(let j of sides){
     puff(white,.084*j,.118,.176,.116,.118,.075);
     puff(ink,.092*j,.114,.249,.031);
     puff(gold,.125*j,-.291,.091,.113,.048,.103);
    }
    puff(tangerine,0,.042,.263,.079,.044,.069);break;
   case 'parcel':
    brick(rose,0,0,0,.544,.475,.546);brick(red,0,.212,0,.598,.12,.597);
    brick(lemon,0,.019,0,.12,.511,.607);brick(lemon,0,.019,0,.61,.511,.12);
    for(let j of sides)hoop(lemon,.103*j,.341,0,.102,.037,-.31);
    puff(gold,0,.32,0,.083);break;
   case 'prizeStar':
    face(-.889,.025);badge(grape,0,0,-.142,.398);badge(gold,0,0,-.069,.365);
    badge(lemon,0,0,.025,.302);badge(white,0,0,.096,.139);break;
   case 'star':
    face(-.869,.073);badge(gold,0,0,-.097,.367);badge(lemon,0,0,.046,.282);
    for(let j of sides)puff(grape,.076*j,.046,.152,.023,.051,.023);break;
   case 'cloud':
    face(-.44);
    puff(white,0,.066,0,.24,.228,.219);puff(ice,0,-.073,0,.388,.125,.199);
    for(let j of sides)puff(white,j*.225,-.015,0,.177,.165,.175);break;
   case 'cartwheel':{
    // A runaway suitcase. Its handle, wheels and brass straps still read
    // from the couch, even with the teeth and googly eyes facing camera.
    face(-.82);
    hoop(ink,0,.36,0,.185,.041);brick(ink,0,.532,0,.256,.073,.086);
    brick(grape,0,0,0,1.11,.74,.45);
    brick(red,0,.018,.047,1.074,.698,.462);
    for(const s of sides){
     const x=.408*s;
     puff(ink,x,-.384,0,.103,.113,.104);
     puff(lemon,x,-.393,.066,.061);
     brick(gold,x,0,.043,.077,.731,.511);
     for(const y of [-.293,.3])puff(wood,x,y,.313,.028);
     puff(red,s*.552,.09,0,.115,.272,.219);
     stamp(new T.ConeGeometry(1,1,12),lemon,s*.468,.396,.058,.107,.263,.107,0,-s*.48);
     puff(grape,s*.198,.192,.295,.209,.2,.139);
     puff(white,s*.198,.192,.347,.187,.182,.128);
     puff(ink,s*.139,.174+s*.037,.454,.075,.096,.051);
     puff(white,s*.118,.213+s*.037,.504,.022)
    }
    puff(ink,0,-.133,.285,.376,.183,.085);
    puff(rose,.087,-.254,.346,.163,.089,.033);
    for(const s of sides){
     stamp(new T.ConeGeometry(1,1,10),white,s*.206,-.124,.371,.078,.156,.058,PI);
     puff(tangerine,s*.348,-.012,.348,.057,.031,.023);
    }
    break;
   }
   case 'cone':
    brick(tangerine,0,.043,0,.541,.084,.541);
    stamp(new T.CylinderGeometry(.041,.254,.59,16),tangerine,0,.368,0);
    stamp(new T.CylinderGeometry(.117,.168,.138,16),white,0,.392,0);break;
   case 'hot':
    face(-.76,-.11);
    disc(red,0,0,0,.283,.209,PI/2);
    disc(white,0,0,.112,.224,.031,PI/2);
    brick(ink,0,.07,.145,.04,.165,.03);
    brick(ink,.056,-.03,.146,.161,.039,.029,0,-.48);
    for(let j of sides){
     puff(gold,j*.202,.234,0,.142,.08,.118,0,-.59*j);
     disc(ink,j*.171,-.236,0,.032,.162,0,.48*j)
    }break;
   case 'portal':
    face(-.99);disc(grape,0,0,0,.33,.081,PI/2);
    hoop(sky,0,0,.041,.305,.071);hoop(mint,0,0,.083,.261,.027);
    hoop(violet,0,0,.063,.149,.045);puff(ice,0,0,.087,.057);break;
   case 'pizza':
    face(-.603,-.675);disc(ink,0,-.276,0,.066,.313);
    disc(rose,0,-.323,0,.086,.225);disc(ice,0,.115,0,.283,.079,PI/2);
    hoop(blue,0,.115,.04,.223,.021);disc(grape,0,.115,0,.083,.112,PI/2);
    disc(lemon,0,.115,.06,.045,.053,PI/2);break;
   case 'plane':
    puff(ice,0,0,0,.109,.119,.44);puff(white,0,0,-.023,.434,.058,.128);
    puff(blue,0,.076,.156,.087,.073,.129);puff(rose,0,.039,-.353,.228,.047,.076);
    puff(red,0,.127,-.354,.032,.143,.072);break;
   default: puff(mint,0,0,0,.281);
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  for(const [k,a] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
  geo.computeBoundingBox();
  const center=geo.boundingBox.getCenter(new V());
  geo.translate(-center.x,-geo.boundingBox.min.y,-center.z);
  toyShapes.set(kind,geo);
 }
 out.add(new T.Mesh(toyShapes.get(kind),toyFinish));
 return out
}

// Miniature dioramas. Share a single canvas map across rectangular playfields.
// All solid props in one room are batched by geometry into instanced draws.
// A reusable carnival stage. Each game builds and animates its own props on top.
// Bevels follow the real board footprint, so a player at the edge stays visible.
function deck(root,base,edge,trim){
 const rails=group(root);
 function layer(y,depth,width,height,r,c){
  const x=width/2,z=height/2,shape=new T.Shape();
  shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
  shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);
  shape.quadraticCurveTo(-x,z,-x,z-r);shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
  const geo=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelThickness:.028,bevelSize:.033,bevelSegments:2,curveSegments:6});
  const m=mesh(root,geo,c,0,y-depth-.028,0);m.rotation.x=-PI/2
 }
 layer(-.28,.32,10.34,8.04,.51,0x481668);
 layer(-.12,.31,10.45,8.15,.53,edge);
 layer(-.05,.10,10.48,8.18,.54,trim);
 layer(0,.07,10.31,8.01,.44,base);
 for(const k of [-1,1]){
  for(let j=-10;j<=10;j++)oval(rails,mat(j%2?0xffffd9:trim,-1),.448*j,-.255,k*4.112,.064,.063,.055);
  for(let j=-7;j<=7;j++)oval(rails,mat(0xfff5d0,-1),k*5.15,.018,j*.474,.043,.035,.043);
  for(const i of [-1,1]){
   oval(rails,edge,4.94*i,.038,k*3.75,.208,.126,.208);
   oval(rails,trim,4.94*i,.122,k*3.75,.15,.089,.15);
   oval(rails,0xffffff,4.909*i,.208,k*3.72,.066,.028,.065)
  }
 }
 batchParts(rails)
}
const arenaTools={T,group,mat,mesh,put,oval,box,cyl,ring,arc,star,shadow,batchParts,fuse,deck};
function buildArena(scene) {
 const root=group(scene), rooms=new Map();
 let active=-1,room,map,solid,round,cone,shine;
 const colors={
  // base, accent, edge
  0:['#ffd39c','#ffcf47',0x0f8889],4:['#85458d','#ffc953',0x781b58],
  5:['#ffacaa','#c5387c',0xc83e80],6:['#6441bb','#ff76a8',0x311476],
  7:['#d5336d','#ffce4d',0x710b54],8:['#4a40b3','#fc65d8',0x42127c],
  9:['#33449f','#42ecff',0x18194d],10:['#da875c','#98f1ce',0x7c3941],
  11:['#57768c','#ffb91d',0x29366a],13:['#33af98','#ffe645',0x212866],
  15:['#17c0df','#eefff7',0x0b72a1],21:['#9cdfff','#ffffff',0x409fc6],
  24:['#8949ca','#d6ff53',0x502196],25:['#35286d','#00fff3',0x5e1cb3],
  26:['#4464c3','#fbeb54',0x282a8b]
 };
 function paint(id,pal,world){
  if(!map){
   const c=document.createElement('canvas');c.width=1040;c.height=810;
   map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  }
  const ctx=map.image.getContext('2d'),[bg,accent]=pal;
  ctx.setTransform(100,0,0,100,520,405);
  const rectangle=(x,z,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,z,w,h)};
  function line(path,color,width=.025,close=false){
   ctx.beginPath();for(let i=0;i<path.length;i+=2)ctx.lineTo(path[i],path[i+1]);
   if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function dot(x,z,r,c){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,2*PI);ctx.fill()
  }
  function poly(points,c){
   ctx.beginPath();for(let j=0;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
   ctx.closePath();ctx.fillStyle=c;ctx.fill()
  }
  function shape(x,z,w,h,r){
   ctx.beginPath();ctx.moveTo(x+r,z);ctx.arcTo(x+w,z,x+w,z+h,r);ctx.arcTo(x+w,z+h,x,z+h,r);
   ctx.arcTo(x,z+h,x,z,r);ctx.arcTo(x,z,x+w,z,r);ctx.closePath()
  }
  function glow(x,z,r,c){
   const f=ctx.createRadialGradient(x,z,0,x,z,r);f.addColorStop(0,c);f.addColorStop(1,c.slice(0,7)+'00');
   rectangle(x-r,z-r,r*2,r*2,f)
  }
  function twinkle(x,z,r,c){
   const p=[];for(let i=0;i<8;i++){const q=r*(i%2?.34:1);p.push(x+q*cos(i*PI/4),z+q*sin(i*PI/4))}poly(p,c)
  }
  function checkered(x,z,w,n,m,c,d){
   for(let a=0;a<n;a++)for(let b=0;b<m;b++)rectangle(x+a*w,z+b*w,w+.004,w+.004,(a+b)%2?c:d)
  }
  function arrow(x,z,w,c){
   poly([x-w,z-w,x,z-w,x+w,z,x,z+w,x-w,z+w,x,z],c)
  }
  const white='#ffffff',ink='#220e58';
  rectangle(-5.2,-4.05,10.4,8.1,bg);
  ctx.lineCap='round';ctx.lineJoin='round';
  switch(id){
   case 0:case 5:{
    checkered(-5.4,-4.05,.9,12,9,id===0?'#fff5dca9':'#fff9e336',id===0?'#fe815733':'#e3dcfa0a');
    for(let j=0;j<14;j++)line([-5.4+j*.9,-4.1,-5.4+j*.9,4.1],'#ffffff52',.015);
    for(let j=0;j<9;j++)line([-5.3,-4.05+j*.9,5.3,-4.05+j*.9],'#ffffff52',.015);
    for(const x of [-4.9,-.6,3.6])poly([x,-4.1,x+1.36,-4.1,x-1.4,4.1,x-1.76,4.1],'#ffffff17');
    if(id===0){
     // Show the three-item bonus on a gold scoreboard behind the rail.
     const end=PartyCore.brawlRadius.checkout;
     rectangle(-5.2,-4.06,10.4,4.06+end,'#ef7e09');
     rectangle(-5.2,-3.87,10.4,3.75+end,'#ffcf23');
     for(const side of [-1,1])for(let j=0;j<3;j++){
      const x=side*(2.05+j*.92);
      shape(x-.309,-3.595,.618,.618,.3);ctx.fillStyle='#d68409';ctx.fill();
      shape(x-.288,-3.646,.576,.576,.28);ctx.fillStyle='#fffadd';ctx.fill();
     }
     shape(-1.38,-3.76,2.76,1.064,.244);ctx.fillStyle='#993815';ctx.fill();
     shape(-1.38,-3.835,2.76,1.064,.244);ctx.fillStyle='#412167';ctx.fill();
     rectangle(-5.2,end-.15,10.4,.15,'#125e78');
    }
    if(id===5)for(const s of [-1,1])for(const z of [-2.5,0,2.5]){
     // Scalloped doilies framing each bell.
     for(let j=0;j<18;j++)dot(s*3.96+.99*cos(j*PI/9),z+.99*sin(j*PI/9),.15,'#fffce4');
     dot(s*3.96,z,1.02,'#692259');dot(s*3.96,z,.97,'#ffefce');dot(s*3.96,z,.82,'#ff6990');
    }
    break
   }
   case 4:{
    for(let j=-9;j<=9;j++)for(const s of [-1,1])line([j-4*s,-4,j+4*s,4],'#ffc65336',.025);
    if(world.sides){
     // One wide carpet, no color-matching lanes. All three bells are valid.
     rectangle(-5.2,-3.73,10.4,7.46,'#760e4282');
     for(const sign of [-1,1]){
      for(const edge of [3.62,3.72])line([-5.2,sign*edge,5.2,sign*edge],accent,.04);
      for(let j=-5;j<6;j++)twinkle(.54*j,sign*3.29,.12,'#ffdf9099');
      for(const z of [-2.65,0,2.65]){
       const x=sign*4.15,goal=sign===1;
       dot(x,z,.94,ink);dot(x,z,.89,goal?'#ffde41':'#8efbff');dot(x,z,.76,goal?'#bd5a06':'#4253bc');
       for(let j=0;j<10;j++)dot(x+.83*cos(j*PI/5),z+.83*sin(j*PI/5),.049,white);
       for(const offset of [-.2,.2])arrow(2.25*sign+offset,z,.19,goal?'#ffdf75be':'#ceffff7a')
      }
     }
     break
    }
    for(const z of [-2.6,0,2.6]){
     const lane=['#2878bc','#aa1758','#24706f'][Math.round(z/2.6)+1];
     rectangle(-5.2,z-.94,10.4,1.88,lane+'c7');
     for(const sign of [-1,1]){
      dot(4.12*sign,z,.86,ink+'77');
      dot(4.12*sign,z,.77,'#ffe8c5');
      dot(4.12*sign,z,.68,lane)
     }
     for(const x of [-2.36,2.36])arrow(x,z,.24,'#ffffd576');
     for(const d of [-1,1])for(const w of [.89,1.02])line([-5.2,z+w*d,5.2,z+w*d],accent+'bb',.025);
     for(let j=-6;j<=6;j++)twinkle(.8*j,z,.135,'#ffd68e61');
    }
    break
   }
   case 6:{
    // A padded carnival stage with concentric seams and marquee lights.
    for(let i=0;i<16;i++){
     const a=i*PI/8,b=(i+1)*PI/8;
     poly([0,0,7*cos(a),7*sin(a),7*cos(b),7*sin(b)],i%2?'#c089ff24':'#322e9e24')
    }
    for(const r of [1.86,3.23]){
     ctx.beginPath();ctx.arc(0,0,r,0,PI*2);ctx.strokeStyle='#f2e2ff38';ctx.lineWidth=.044;ctx.stroke()
    }
    for(const edge of [0,.2]){
     shape(-5.16+edge,-4.016+edge,10.32-2*edge,8.032-2*edge,.53);
     ctx.lineWidth=edge?.052:.246;ctx.strokeStyle=edge?'#ffbdd6':'#ff4385';ctx.stroke()
    }
    for(const j of [-1,1]){
     for(let i=-11;i<=11;i++)dot(.399*i,j*3.99,.051,white);
     for(let i=-8;i<=8;i++)dot(j*5.12,.394*i,.051,white)
    }
    break
   }
   case 7:{
    for(const s of [-1,1]){
     rectangle(s>0?3.48:-5.25,-4.05,1.77,8.1,'#501366');
     rectangle(s*3.45-.05,-4.05,.1,8.1,accent);
     for(let i=0;i<10;i++)twinkle(4.34*s,-3.65+i*.82,.25,'#ffcd657d');
     poly([4.3*s,-4,5*s,-4,-1.34*s,4,-5*s,4],'#fff2ad29');
     glow(-2*s,1.55,2.7,'#ffd47d55');
    }
    break
   }
   case 8:case 25:{
    if(id===8){
     for(let j=0;j<80;j++)twinkle(4.9*sin(j*1.162),3.75*cos(j*.721),.035+(j%7)*.016,j%2?'#f3c7ff82':'#b3f1ff61');
     for(let j=-5;j<=5;j++)for(let i=-4;i<=4;i++)dot(j,i,.23,'#e677ff1f');
    }else{
     for(let j=-5;j<=5;j++)for(let k=-4;k<=4;k++){
      const p=[];for(let i=0;i<6;i++)p.push(j+.43*cos(i*PI/3),k+.43*sin(i*PI/3));
      line(p,'#39f6ff28',.013,true)
     }
     for(const s of [-1,1])for(const b of [-1,1]){
      line([s*5,3*b,s*3,3*b,s*2,2*b,s*2,1.18*b],accent+'76',.05);
      dot(2*s,1.18*b,.105,accent+'aa');
      glow(2*s,1.18*b,.72,accent+'55')
     }
    }
    break
   }
   case 9:{
    glow(-2,-2,4.9,'#5356e9c0');glow(3,2,4.7,'#9c49ca9e');
    for(let i=0;i<96;i++){
     const x=4.95*sin(137*i),z=3.92*cos(51*i);
     if(i%6)dot(x,z,.013+i%3*.008,'#d0bfff66');
     else twinkle(x,z,.093,'#a1eeee91')
    }
    for(let i=1;i<=3;i++){
     ctx.beginPath();ctx.ellipse(0,0,1.86*i,1.01*i,-.37,0,PI*2);ctx.strokeStyle='#c7deff33';ctx.lineWidth=.022;ctx.stroke()
    }
    break
   }
   case 10:{
    for(let j=0;j<13;j++)for(let i=0;i<5;i++){
     const x=-6.7+(j%2)*1.35+2.7*i,z=-4.05+j*.66;
     rectangle(x,z,2.69,.648,['#ffdd9d4e','#984a3526','#ed945555'][(i+j)%3]);line([x,z+.03,x+2.7,z+.03],'#ffdc9444');
     for(let k=0;k<5;k++)line([x+.19+k*.12,z+.1+.1*k,x+2.12,z+.12+k*.1],'#c5603638',.013)
    }
    shape(-2.8,-1.58,5.6,3.16,.4);ctx.fillStyle='#248a8c';ctx.fill();ctx.strokeStyle='#ffce7c';ctx.lineWidth=.1;ctx.stroke();
    for(let i=-4;i<5;i++)for(const s of [-1,1])line([.5*i-.24,s*.96,.5*i,s*1.27,.5*i+.24,s*.96],'#b1ffe382',.05);
    break
   }
   case 11:{
    for(let i=0;i<3;i++){
     const z=(i-1)*2.6;
     rectangle(-5.2,z-.92,10.4,1.84,'#13274a66');
     for(let j=-11;j<12;j++)line([j*.47,z-.9,j*.47,z+.9],'#92d4ff48',.025);
     for(const s of [-1,1])line([-5.2,z+s*.95,5.2,z+s*.95],'#afdbff',.061);

    }
    for(let i=-13;i<=13;i++)for(const s of [-1,1]){let x=.45*i;poly([x,s*3.68,x+.19,s*3.68,x+.47,s*4.08,x+.28,s*4.08],accent)}
    break
   }
   case 13:{
    const gates=PartyCore.raceGates(world);
    // Park lawn, candy stripes and a waffle field give the courses distinct silhouettes.
    if(world.track===1){
     rectangle(-5.2,-4.05,10.4,8.1,'#a648a7');
     for(let i=-9;i<10;i++)line([i-3,-4.2,i+3,4.2],'#f994c259',.38)
    }else if(world.track===2){
     rectangle(-5.2,-4.05,10.4,8.1,'#e99955');
     for(let i=-10;i<=10;i++)for(const d of [-1,1])line([i-d*4.2,-4.2,i+d*4.2,4.2],'#ad522557',.098)
    }else if(world.track===3||world.track===4){
     rectangle(-5.2,-4.05,10.4,8.1,world.track===3?'#2cadd2':'#f2af66')
    }else{
     for(let i=-6;i<=6;i+=2)rectangle(i,-4.05,1,8.1,'#bbff6144')
    }
    for(let j=0;j<110;j++){
     const x=5*sin(j*12.04),z=3.92*cos(j*1.142);
     line([x,z,x+.077*cos(j),z+.077*sin(j)],j%3?'#fff4dd8a':'#ffdd368a',.058)
    }
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
    for(const p of gates)ctx.lineTo(p.x,p.z);
    ctx.closePath();
    for(const [width,c] of [[2.35,'#f8eee1'],[2.23,'#fd3158'],[1.98,'#273557'],[1.81,'#455982']]){
     ctx.strokeStyle=c;ctx.lineWidth=width;ctx.setLineDash(width===2.23?[.4,.4]:[]);ctx.stroke()
    }
    ctx.setLineDash([.25,.26]);ctx.strokeStyle='#fff7d798';ctx.lineWidth=.055;ctx.stroke();ctx.setLineDash([]);
    checkered(-2.99,-3.44,.18,3,10,white,ink);
    for(let i=0;i<gates.length;i++){
     const a=gates[i],b=gates[(i+1)%gates.length];
     ctx.save();ctx.translate((a.x+b.x)/2,(a.z+b.z)/2);ctx.rotate(Math.atan2(b.z-a.z,b.x-a.x));
     for(const x of [-.16,.16])line([x-.1,-.21,x+.08,0,x-.1,.21],accent,.08);
     ctx.restore()
    }
    ctx.restore();
    break
   }
   case 15:{
    for(let j=0;j<74;j++){
     const x=4.94*sin(j*73),z=3.92*cos(j*3.61);
     line([x-.25,z-.03,x-.12,z+.034,x,z,x+.12,z+.034,x+.25,z-.03],j%2?'#affff49c':'#027edb51',.046)
    }
    for(const x of [-4.4,-1.5,1.5,4.4])for(const z of [-1.8,1.8]){glow(x,z,1.66,'#005fa6a1');dot(x,z,.95,'#b9fffc');dot(x,z,.9,'#1666a0')}
    break
   }
   case 21:{
    for(let j=0;j<26;j++){
     const x=5.07*sin(j*9.7),z=3.96*cos(j*7.1);
     for(let i=0;i<3;i++){const u=.16*cos(i*PI/3),v=.16*sin(i*PI/3);line([x-u,z-v,x+u,z+v],white+'88',.036)}
    }
    for(let i=-4;i<5;i+=2)poly([i,-4.1,i+1,-4.1,i-1,4.1,i-1.56,4.1],'#f0ffff42');
    break
   }
   case 24:{
    for(let i=1;i<9;i++){ctx.beginPath();ctx.arc(0,0,i*.69,0,2*PI);ctx.lineWidth=.07;ctx.strokeStyle='#ffbbff42';ctx.stroke()}
    for(let i=0;i<18;i++)line([0,0,8*cos(i*PI/9),8*sin(i*PI/9)],'#ffedfc2b',.21);
    for(const s of [-1,1])for(let j=-5;j<6;j++)arrow(j*.9,3.55*s,s*.23,accent);
    break
   }
   case 26:{
    for(let j=0;j<6;j++){
     const z=-3.3+j*1.32;
     if(j%2)rectangle(-5.2,z-.66,10.4,1.32,'#562c9b60');
     line([-5.2,z-.66,5.2,z-.66],'#dffcff6b',.034);
     for(let x=-3;x<=3;x+=3)arrow(x,z,.3,'#cbe5ff51')
    }
    checkered(4.27,-4.05,.162,3,50,white,ink);
    line([-4.5,-4.05,-4.5,4.05],accent,.083);
    break
   }
  }
  for(const s of [-1,1]){
   glow(s*3.75,-3.62,3.3,'#fef4ff48');glow(s*4.7,3.8,2.77,accent+'4f')
  }
  shape(-5.19,-4.04,10.38,8.08,.32);
  ctx.lineWidth=.17;ctx.strokeStyle='#23084643';ctx.stroke();
  shape(-5.08,-3.93,10.16,7.86,.25);ctx.lineWidth=.035;ctx.strokeStyle='#ffffffbe';ctx.stroke();
  map.needsUpdate=true;
 }
 // Tiny near-bevels on the floating plinths catch the colored rim light.
 function panel(w,d,r,h){
  const shape=new T.Shape(),x=w/2,z=d/2;
  shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);shape.lineTo(x,z-r);
  shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r);
  shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
  const geo=h?new T.ExtrudeGeometry(shape,{depth:h,curveSegments:5,bevelThickness:.04,bevelSize:.04,bevelSegments:2}):new T.ShapeGeometry(shape,5);
  if(!h){
   const p=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/d+.5)
  }
  geo.rotateX(-PI/2);
  return geo;
 }
 let deck,cap,trim;
 function makeRoom(g,id,pal){
  const edge=pal[2],accent=parseInt(pal[1].slice(1),16);
  deck??=panel(10.72,8.46,.46,.43);cap??=panel(10.4,8.1,.32,0);trim??=panel(10.8,8.54,.49,.034);
  mesh(g,deck,edge,0,-.56,0,1,1,1,1);
  mesh(g,trim,mat(accent,-1),0,-.28,0);
  mesh(g,trim,accent,0,-.088,0,1,1,1,1);
  mesh(g,cap,new T.MeshBasicMaterial({map}),0,0,0);
  if(globalThis.PartySets&&[0,6,8,13].includes(id))return;
  const chunks=new Map(),pose=new T.Object3D();
  const cream=0xfff1cb,ruby=0xff2260,teal=0x12ddd9,gold=0xffac12,leaf=0x48c766,navy=0x21236d;
  // One instanced draw per distinct shape, with per-instance colors.
  function part(geo,color,x,y,z,w,h,d,angle=0,tilt=0,yaw=0){
   let pile=chunks.get(geo);if(!pile){pile=[];chunks.set(geo,pile)}
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(tilt,yaw,angle);
   pose.updateMatrix();pile.push([pose.matrix.clone(),color])
  }
  const rect=(...a)=>part(cube,...a),bead=(...a)=>part(round,...a),can=(...a)=>part(solid,...a);
  const sides=[-1,1],stalls=[-4.26,-2.14,0,2.14,4.26],sweets=[ruby,gold,leaf,teal,0xdf51f1];
  function tree(x,z){
   can(0xc07032,x,.22,z,.09,.56,.09);
   for(let n=0;n<6;n++)bead(n%2?0x28b35b:0x7deb62,x+.21*cos(n*PI/3),.59,z+.2*sin(n*PI/3),.28,.079,.145,0,0,-n*PI/3)
  }
  function caseOf(x,z,c){
   rect(c,x,.178,z,.51,.49,.52,.02);
   for(const v of sides)rect(cream,x+v*.14,.18,z,.054,.51,.54);
   rect(cream,x,.179,z,.54,.51,.052);
   bead(cream,x-.055,.48,z,.089,.05,.066,.37);bead(cream,x+.055,.48,z,.089,.05,.066,-.37)
  }
  if(!globalThis.PartyScenery||![4,5,7,9,10].includes(id))for(let j=0;j<5;j++){
   const x=stalls[j],z=-4.194,c=sweets[j];
   switch(id){
    case 0:
     rect(0xb95445,x,.187,z,1.82,.45,.49);rect(cream,x,.321,z+.27,1.8,.056,.032);
     for(let k=-2;k<=2;k++){
      const a=x+k*.336;
      bead(c,a,.486,z,.164,.169,.17);bead(leaf,a+.045,.644,z,.076,.04,.052,.5)
     }
     break;
    case 4:
     if(j%2){tree(x,z);can(gold,x,.14,z,.23,.29,.23);break}
     rect(0x5a1256,x,.43,z,1.42,.94,.29);
     for(const v of sides){rect(gold,x+v*.313,.408,z+.165,.59,.831,.062);rect(cream,x+v*.313,.407,z+.206,.063,.823,.019)}
     bead(cream,x,.991,z,.13,.077,.13);break;
    case 5:
     for(let i=-2;i<=2;i++){
      const u=x+i*.412,C=i%2?cream:ruby;
      rect(C,u,.415,z,.416,.176,.536,.0,.23);bead(C,u,.31,z+.225,.208,.178,.087)
     }
     break;
    case 6:
     for(let i=-1;i<=1;i++){
      const u=x+i*.566,col=(i+j)%2?teal:ruby;
      can(navy,u,.124,z,.263,.21,.263);can(col,u,.27,z,.253,.18,.253);
      can(gold,u,.36,z,.257,.043,.257);bead(cream,u,.416,z,.184,.147,.184)
     }
     break;
    case 7:
     rect(navy,x,.285,z,.94,.499,.388);
     rect(cream,x-.186,.594,z,.265,.155,.187);
     can(teal,x,.272,z+.18,.21,.291,.21,0,PI/2);
     can(navy,x,.27,z+.34,.147,.068,.147,0,PI/2);
     break;
    case 8:
     for(const v of sides)bead(c,x+v*.238,.562,z,.134,.124,.092);
     bead(c,x,.32,z,.392,.369,.23);
     for(const v of sides)bead(navy,x+v*.138,.36,z+.212,.04,.063,.036);
     bead(cream,x,.234,z+.22,.115,.074,.047);break;
    case 9:
     bead(c,x,.57,z,.38,.38,.38);
     can(cream,x,.57,z,.593,.057,.593,.39);
     break;
    case 10:
     if(j%2===0){tree(x,z);can(0xff9771,x,.126,z,.236,.343,.236)}
     else{
      rect(teal,x,.286,z,1.6,.64,.257);
      rect(0x43bca5,x,.132,z+.161,1.55,.22,.308);
      for(const v of sides)bead(gold,x+v*.49,.313,z+.194,.206,.225,.068,.19)
     }
     break;
    case 11:case 24:
     caseOf(x-.29,z,id===11?0xc58848:c);caseOf(x+.29,z,id===11?0xe0a25b:sweets[(j+2)%5]);break;
    case 13:case 26:
     for(let i=-2;i<=2;i++)rect((i+j)%2?cream:ruby,x+i*.422,.139,z,.43,.378,.316);
     if(!(j%2)){
      can(navy,x-.219,.536,z,.035,.81,.035);
      rect(accent,x+.074,.785,z,.556,.314,.05,0,0,.18)
     }break;
    case 15:
     if(j%2===0){bead(0xffdc88,x,.064,z,.38,.13,.29);tree(x,z)}
     else {can(cream,x,.096,z,.155,.325,.155);can(ruby,x,.13,z,.167,.152,.167);bead(ruby,x,.238,z,.153,.146,.149)}
     break;
    case 21:
     if(j%2){part(cone,0x26a884,x,.38,z,.39,.97,.39);part(cone,cream,x,.629,z,.227,.579,.227)}
     else{
      bead(0xe8ffff,x,.14,z,.326,.307,.293);bead(0xffffff,x,.541,z,.244,.244,.235);
      can(ruby,x,.366,z,.255,.1,.241);
      for(const v of sides)bead(navy,x+v*.085,.59,z+.214,.031,.037,.032);
      part(cone,0xff6b12,x,.515,z+.303,.076,.236,.075,0,PI/2)
     }break;
    case 25:
     for(let i=-2;i<=2;i++){
      const h=.52-.15*Math.abs(i);rect(navy,x+i*.186,h*.5,z,.153,h,.27);
      rect(i%2?0xe533ff:accent,x+i*.186,h+.035,z,.141,.071,.225)
     }break
   }
  }
  for(const s of sides){
   for(let n=0;n<17;n++){
    bead(n%2===0?cream:accent,s*5.296,.063,-3.62+n*.452,.083,.071,.085);
    bead(n%2===0?accent:cream,-4.83+n*.601,-.367,s*4.244,.092,.043,.051)
   }
   for(const j of sides){
    const x=s*5.14,z=j*3.93;
    can(edge,x,.056,z,.213,.161,.213);
    bead(cream,x,.165,z,.174,.149,.174)
   }
  }
  if(id===15)for(const x of [-4.4,-1.5,1.5,4.4])for(const z of [-1.8,1.8]){
   can(0xe09543,x,.023,z,.983,.046,.861);
   can(0xffdc73,x,.057,z,.950,.026,.822);
   can(0x8ddb3d,x,.072,z,.831,.019,.707);
   for(let i=0;i<7;i++)bead(0xffefb4,x+.885*cos(i*.898),.077,z+.768*sin(i*.898),.047,.042,.053)
  }
  for(const [geo,list] of chunks){
   const inst=new T.InstancedMesh(geo,shine,list.length),color=new T.Color();
   for(let j=0;j<list.length;j++){inst.setMatrixAt(j,list[j][0]);inst.setColorAt(j,color.set(list[j][1]))}
   inst.instanceMatrix.needsUpdate=inst.instanceColor.needsUpdate=true;g.add(inst)
  }
 }
 function makePizza(g){
  const a=PI/5,base=new T.CylinderGeometry(3.92,3.88,.24,10,1,false,PI/2-a,a),
   topping=new T.CylinderGeometry(3.8,3.81,.082,10,1,false,PI/2-a,a),
   crust=new T.TorusGeometry(3.808,.192,9,15,a);
  // Bake the stationary slices and toppings down to one draw per shape.
  const slices=group(g);
  for(let i=0;i<10;i++){
   const piece=group(slices);
   piece.rotation.y=-i*a;
   mesh(piece,base,0xc85926,0,-.191,0);
   mesh(piece,topping,i%2?0xffb91a:0xffca31,0,-.041,0);
   const rim=mesh(piece,crust,0xe67b24,0,-.021,0);rim.rotation.x=PI/2;
   box(piece,0xd65a22,1.82,.004,0,3.64,.011,.022);
   for(let j=0;j<3;j++){
    const rad=j===0?1.57:j===1?2.51:3.09,b=a*(j===0?.5:j===1?.27:.72);
    mesh(piece,solid,0xdd2542,cos(b)*rad,.024,sin(b)*rad,.277,.045,.277);
   }
   const u=a*.73;
   mesh(piece,round,0x5ca530,2.29*cos(u),.037,2.29*sin(u),.2,.042,.088).rotation.y=-u-.4;
   mesh(piece,solid,0x452134,3.21*cos(.21),.025,3.21*sin(.21),.141,.051,.141);
   mesh(piece,solid,0xffba27,3.21*cos(.21),.052,3.21*sin(.21),.074,.014,.074);

  }
  slices.updateMatrixWorld();
  const piles=new Map();
  slices.traverse(o=>{
   if(!o.isMesh)return;
   if(!piles.has(o.geometry))piles.set(o.geometry,[]);
   piles.get(o.geometry).push(o)
  });
  for(const [geo,list] of piles){
   const batch=new T.InstancedMesh(geo,mat(0xffffff),list.length);
   list.forEach((o,i)=>{batch.setMatrixAt(i,o.matrixWorld);batch.setColorAt(i,o.material.color)});
   g.add(batch)
  }
  g.remove(slices);
  mesh(g,solid,0xffd544,0,-.083,0,.32,.196,.32);

  const arm=g.userData.arm=group(g);
  // Leading safety chevrons rotate with the arm, ahead of the actual collider.
  for(const x of [1.24,2.15,3.06])for(const sign of [-1,1]){
   const stripe=box(arm,mat(0xda1541,-1),x+.121*sign,.118,.55,.37,.026,.146);
   stripe.rotation.y=.64*sign;
   box(arm,mat(0xfff8c6,-1),x+.121*sign,.139,.55,.314,.02,.066).rotation.y=.64*sign
  }
  // Contact shadow follows the bar itself. The pale chevrons still
  // show the direction it is approaching from.
  box(arm,0xb34830,1.92,.074,.062,3.78,.012,.429);
  mesh(arm,cyl,dark,0,.18,0,.31,.36,.31);
  oval(arm,milk,0,.37,0,.27,.09,.27);
  box(arm,0x76102e,1.95,.15,0,3.68,.2,.35);
  box(arm,mat(0xff1647,-1),1.95,.262,0,3.66,.16,.31);
  for(let i=0;i<6;i++)box(arm,milk,.55+.54*i,.352,0,.106,.023,.31).rotation.y=-.38;
  oval(arm,0xff1042,3.67,.24,0,.23,.23,.24);
  batchParts(arm);
 }
 let lastTrack,lastBrawl;
 function show(game,t,world,me){
  if(world.play){
   if(active!==game){
    if(room)room.visible=false;
    active=game;room=rooms.get(game);
    if(!room){
     room=group(root);rooms.set(game,room);
     room.userData.animate=PartyCore.festival.games[game].art(room,arenaTools)
    }
    room.visible=true
   }
   room.userData.animate(world,t,me);return
  }
  const brawl=game===4&&!!world.sides;
  if(active!==game||game===13&&world.track!==lastTrack||brawl!==lastBrawl){
   lastTrack=world.track;lastBrawl=brawl;
   if(room)room.visible=false;
   active=game;room=rooms.get(game);
   if(!room&&game!==3&&!colors[game])return;
   if(game!==3)paint(game,colors[game],world);
   if(!room){
    solid??=new T.CylinderGeometry(1,1,1,14);
    round??=new T.SphereGeometry(1,10,7);
    cone??=new T.ConeGeometry(1,1,12);
    shine??=new T.MeshPhongMaterial({color:0xffffff,shininess:42,specular:0x515151});
    room=group(root);rooms.set(game,room);
    if(game===3)makePizza(room);else makeRoom(room,game,colors[game]);
    const extras=[0,6,8,13].includes(game)?globalThis.PartySets:globalThis.PartyScenery;
    room.userData.cues=extras?.(room,game,arenaTools)
   }
   room.visible=true
  }
  if(game===3)room.userData.arm.rotation.y=-(world.sweep||0);
  room.userData.cues?.(world,t,me);
  if(game===7){
   // The camera's pool of light fills the scoring radius, then warms before the flash.
   const light=room.userData.spot??=mesh(room,new T.CircleGeometry(1.75,48),
    new T.MeshBasicMaterial({color:0xffeb65,transparent:true,depthWrite:false}),0,.018,0);
   light.rotation.x=-PI/2;
   light.position.set(world.items[0].x,.018,world.items[0].z);
   light.material.opacity=world.flash-world.t<.95?.5:.21
  }
 }
 return {root,show}
}

// Keep the back row level across the three castle thresholds.
function hill(x,z){return .444-.023*z*z-.012*x*x*Math.max(0,Math.min(1,(z+4)*.65))}
function buildPlaza(scene){
 const root=group(scene), tau=2*PI;
 const colors=[0xff388d,0xffab18,0x8155ff], lights=[0xffd6ef,0xfffa91,0xc3edff];
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ball=new T.SphereGeometry(1,10,7);
 // The playable coordinates stay in the room's x/z plane. The terrain,
 // pads, feet and shadows sample the same dome, including around the rim.
 const land=group(root),grove=group(root),skyline=group(root),wind=[],drift=[];
 const surface=new T.PlaneGeometry(10.54,8.2,64,48);
 surface.rotateX(-PI/2);
 const pos=surface.attributes.position,uv=surface.attributes.uv;
 const edge=[];
 for(let j=0;j<=48;j++)for(let i=0;i<=64;i++){
  const k=j*65+i;
  let x=pos.getX(k),z=pos.getZ(k);
  const a=Math.max(0,Math.abs(x)-3.84),b=Math.max(0,Math.abs(z)-2.67);
  // Round only the corners outside the walking limits.
  x-=Math.sign(x)*a*b*b*.14;z-=Math.sign(z)*b*a*a*.14;
  pos.setXYZ(k,x,hill(x,z),z);uv.setXY(k,.5+x/10.54,.5-z/8.2)
 }
 surface.computeVertexNormals();
 for(let i=0;i<64;i++)edge.push(i);
 for(let j=0;j<48;j++)edge.push(64+j*65);
 for(let i=64;i>0;i--)edge.push(48*65+i);
 for(let j=48;j>0;j--)edge.push(j*65);
 // A thick slice of suspended hillside. Edge sections share vertices so
 // the bevel catches the key light and the underside recedes into shade.
 const verts=[],tints=[],idx=[],dye=new T.Color();
 const rims=[[1,0,0xb5f24c],[1.012,-.09,0x84db43],[1.013,-.24,0x34bd6d],[.997,-.36,0x178578],[.986,-.37,0xffd281],[.958,-.65,0xdd855a],[.941,-.72,0xbd5c48],[.88,-1.09,0xae5069],[.67,-1.42,0x75388c],[.49,-1.82,0x413087],[0,-2.36,0x241958]];
 rims.forEach(([s,dy,c],layer)=>edge.forEach((k,j)=>{
  const v=j+layer*edge.length,w=(j+1)%edge.length+layer*edge.length;
  const r=s+(layer>5&&s ? .018*sin(j*.43+layer):0);
  verts.push(pos.getX(k)*r,pos.getY(k)+dy+(layer<3?0:.061*sin(j*.42)*Math.min(3,layer-2)),pos.getZ(k)*r);
  tints.push(...dye.setHex(c).multiplyScalar(.96+.04*cos(j*.52)).toArray());
  if(layer)idx.push(v,v-edge.length,w,w,v-edge.length,w-edge.length)
 }));
 const wall=new T.BufferGeometry();
 wall.setAttribute('position',new T.Float32BufferAttribute(verts,3));wall.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 wall.setIndex(idx);wall.computeVertexNormals();
 mesh(land,wall,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0);
 const board=document.createElement('canvas');board.width=1280;board.height=996;
 const b=board.getContext('2d'),u=1280/10.54;
 b.translate(640,498);b.scale(u,u);
 const meadow=b.createRadialGradient(-.6,-.8,.8,0,0,6.8);
 for(const [at,c] of [[0,'#a3e45b'],[.6,'#73d855'],[1,'#23b995']])meadow.addColorStop(at,c);
 b.fillStyle=meadow;b.fillRect(-6,-5,12,10);
 function dot(x,z,r,c,h=r){
  b.beginPath();b.ellipse(x,z,r,h,0,0,tau);b.fillStyle=c;b.fill()
 }
 let seed=811;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let i=0;i<480;i++)dot(rand()*11-5.5,rand()*9-4.5,.07+rand()*.44,i%3?'#fff9980d':'#0884500d',.04+rand()*.23);
 for(let i=0;i<820;i++){
  const x=rand()*11-5.5,z=rand()*8.5-4.25;
  b.beginPath();b.moveTo(x-.05,z-.04);b.lineTo(x,z);b.lineTo(x+.03,z-.07);
  b.lineWidth=.019;b.strokeStyle=i%3?'#167e4933':'#fffca984';b.stroke()
 }
 b.lineCap=b.lineJoin='round';
 for(const [size,col] of [[1.04,'#3b9b633d'],[.91,'#ffefb3'],[.8,'#f4cb81']])for(let j=-1;j<=1;j++){
  b.beginPath();b.moveTo(0,.56);b.bezierCurveTo(j*1.6,.1,j*3.5,-.83,j*3.5,-2.89);
  b.lineWidth=size;b.strokeStyle=col;b.stroke()
 }
 for(let j=-1;j<=1;j++){
  const x=j*3.5,c=['#ff4a88','#ffae28','#8058fb'][j+1];
  for(const [r,tint] of [[1.13,'#39856462'],[1.07,'#fff7cc'],[.99,c],[.85,'#ffe1a1']])dot(x,-2.62,r,tint);
  for(let k=0;k<12;k++)dot(x+.92*sin(k*tau/12),-2.62+.92*cos(k*tau/12),.034,'#fff6da');
  dot(x,-3.83,1.69,'#24394445',.48)
 }
 // Inlaid sunburst at the meeting point.
 for(const [r,c] of [[1.43,'#378b6044'],[1.36,'#ffefb3'],[1.26,'#dfa367'],[1.2,'#ffe4a0'],[1.06,'#ffcd71']])dot(0,.68,r,c);
 b.save();b.translate(0,.68);
 for(let k=0;k<16;k++){
  b.rotate(tau/16);dot(0,1.13,.034,'#fffde2');
  b.beginPath();b.moveTo(-.11,.55);b.lineTo(0,k%2?.82:1);b.lineTo(.11,.55);b.fillStyle='#ffecb4';b.fill()
 }
 dot(0,0,.54,'#ffecb4');dot(0,0,.34,'#ffce78');b.restore();
 for(let j=0;j<edge.length;j+=2){
  const k=edge[j],x=pos.getX(k),z=pos.getZ(k);
  dot(.983*x,.979*z,.055,'#f7ffbb');
  if(j%8||z<-3.75&&Math.abs(x)<4.7)continue;
  for(let q=0;q<3;q++){
   const a=x*.952+rand()*.15-.075,d=z*.946+rand()*.12-.06;
   for(let l=0;l<5;l++)dot(a+.049*cos(l*tau/5),d+.049*sin(l*tau/5),.04,['#fff999','#fffef2','#ff9dc9'][q]);
   dot(a,d,.033,'#ffa824')
  }
 }
 const tex=new T.CanvasTexture(board);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 mesh(land,surface,new T.MeshLambertMaterial({map:tex}),0,0,0);
 const taper=new T.CylinderGeometry(.98,.52,1,12),stick=new T.CylinderGeometry(.61,1,1,9);
 function tree(g,x,y,z,s,paint){
  mesh(g,stick,0x963e50,x,y+.45*s,z,.145*s,1.03*s,.145*s);
  for(const [dx,dy,r] of [[0,1.37,.51],[-.29,1.13,.34],[.32,1.11,.32]])
   mesh(g,ball,paint,x+dx*s,y+dy*s,z,r*s,r*1.24*s,r*s);
  for(let j=0;j<4;j++)mesh(g,ball,j%2?0xffcf2c:0xfff3a6,x+sin(j*4)*s*.34,y+(1.37+.32*cos(j*4))*s,z+.4*s,.066*s)
 }
 for(const side of [-1,1]){
  for(let j=0;j<6;j++){
   const z=-3.82+.23*j,x=side*(4.82+.12*sin(j));
   mesh(grove,ball,j%2?0x008f85:0x19bf81,x,hill(x,z)+.1,z,.31,.26+.11*sin(j),.36)
  }
  // Outlying orchards and windmills sit across a clear gap from the ledge.
  for(let j=0;j<2;j++){
   const x=side*(j?8.17:8.76),z=j?1.43:-5.4;
   const g=group(root,x,j?-.84:-.39,z),orchard=group(g),s=j?.85:1.09;
   g.scale.setScalar(s);
   mesh(orchard,taper,0xa05a71,0,-.76,0,1.48,1.31,1.34);
   mesh(orchard,ball,0x27b798,0,-.19,0,1.55,.42,1.45);
   mesh(orchard,ball,0x90df53,0,-.07,0,1.54,.38,1.43);
   tree(orchard,-.82*side,.18,.26,j?.82:1.11,j?0xff7391:0x37cd99);
   tree(orchard,.09,.24,-.58,.67,j?0xffb636:0x76dd56);
   if(!j){
    mesh(orchard,stick,0xffedc3,.62,.96,.24,.56,1.48,.56);
    mesh(orchard,new T.ConeGeometry(.59,.81,12),0xff4276,.62,2,.24);
    const rotor=group(g,.62,1.49,.74);wind.push(rotor);
    for(let k=0;k<4;k++){
     const a=tau*k/4;
     box(rotor,0xfff9d3,sin(a)*.51,cos(a)*.51,0,.21,.81,.057).rotation.z=-a;
     box(rotor,0xffb11e,sin(a)*.80,cos(a)*.80,.034,.21,.11,.055).rotation.z=-a
    }
    mesh(rotor,ball,0xff7447,0,0,.1,.16);batchParts(rotor)
   }else tree(orchard,.79,.27,.24,.61,0x19b98b);
   batchParts(orchard);drift.push([g,g.position.y])
  }
 }
 for(let j=0;j<16;j++){
  const x=(j%2?1:-1)*(5+(j*17%12)),y=-4.4+(j%5)*.75,z=-(j*37%15)-2;
  for(let k=-2;k<=2;k++)mesh(skyline,ball,k%2?0xdedcff:0xfbfbff,x+k*.88,y-.17*k*k,z,1.31,.91-.14*Math.abs(k),1.1)
 }
 // Small glints and suspended crystals under the cliff.
 const shard=new T.OctahedronGeometry(1);
 for(let j=0;j<32;j++){
  const x=sin(j*4.21)*11,y=-1.74+cos(j*7.61)*1.4,z=1+sin(1.69*j)*4;
  mesh(skyline,shard,mat(j%3?0xfff9bf:0xbcfaff,-1),x,y,z,.04,.132,.04)
 }
 batchParts(grove);batchParts(skyline);
 // Enamel heart, star and lightning medallions also double as party confetti.
 function charm(i){
  const s=new T.Shape();
  if(i===0){
   s.moveTo(0,-.9);s.bezierCurveTo(-2,.23,-.63,1.57,0,.58);s.bezierCurveTo(.63,1.57,2,.23,0,-.9)
  }else if(i===1){
   for(let j=0;j<10;j++){let a=j*PI/5,r=j%2?.55:1;s[j?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)}
  }else{
   const p=[[.13,1],[-.7,-.12],[-.06,-.12],[-.29,-1],[.75,.2],[.11,.2],[.57,1]];
   p.forEach(([x,y],j)=>s[j?'lineTo':'moveTo'](x,y))
  }
  s.closePath();return new T.ExtrudeGeometry(s,{depth:.15,bevelThickness:.068,bevelSize:.056,bevelSegments:2,curveSegments:6});
 }
 const icons=[0,1,2].map(charm);
 // Set the keeps along the back lip, beyond walking range. Tip the
 // façades up so the folding doors read clearly in the overhead camera.
 const town=group(root,0,.079,-3.98),fixed=group(town);
 town.rotation.x=-.22;
 const roof=new T.ConeGeometry(1,1,16),stone=new T.CylinderGeometry(1,1,1,16);
 const gold=0xffbb18,cream=0xffedcc,berry=0x3c195e;
 const dusk=[0xaf114c,0xc34b10,0x452594];
 const flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(.42,-.034);
 flag.lineTo(.302,-.146);flag.lineTo(.41,-.265);flag.lineTo(0,-.207);flag.closePath();
 const cloth=new T.ExtrudeGeometry(flag,{depth:.042,bevelEnabled:false});
 const doorway=new T.Shape();
 doorway.moveTo(-.7,0);doorway.lineTo(-.7,.708);
 doorway.bezierCurveTo(-.7,1.625,.7,1.625,.7,.708);
 doorway.lineTo(.7,0);doorway.closePath();
 const entry=new T.ShapeGeometry(doorway,16);
 const sides=[-1,1];
 const leaves=sides.map(d=>{
  const s=new T.Shape();
  s.moveTo(0,0);s.lineTo(0,.708);
  s.bezierCurveTo(0,1.087,-.308*d,1.386,-.666*d,1.386);
  s.lineTo(-.666*d,0);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:.057,bevelThickness:.015,bevelSize:.015,bevelSegments:2,curveSegments:8})
 });
 const gates=[],bulbs=new T.InstancedMesh(ball,new T.MeshBasicMaterial(),42),temp=new T.Object3D(),color=new T.Color();
 root.add(bulbs);
 const haloGeo=new T.RingGeometry(1.01,1.1,48),glowGeo=new T.RingGeometry(.86,1.02,48);
 const haloMat=new T.MeshBasicMaterial({color:0xffffcb,transparent:true,depthWrite:false,opacity:.4});
 for(let i=0;i<3;i++){
  const {x,z}=PartyCore.gate(i),c=colors[i],light=mat(lights[i],-1),shade=dusk[i];
  const gate=group(root,x,hill(x,z)+.062,z),flags=[],doors=[],lamps=[];
  gate.rotation.x=-.119+.009*x*x;gate.rotation.z=-.021*x;
  // Iced battlements, shuttered windows and glazed cone roofs.
  box(fixed,cream,x,.704,-.073,2.25,1.411,.43);
  box(fixed,shade,x,1.347,-.027,2.28,.093,.48);
  for(let j=-2;j<=2;j++)box(fixed,cream,x+j*.397,1.46,-.025,.235,.255,.394);
  mesh(fixed,entry,shade,x,.015,.151,1.235,1.126,1);
  mesh(fixed,entry,gold,x,.015,.163,1.128,1.066,1);
  mesh(fixed,entry,berry,x,.015,.174,1,1,1);
  sides.forEach((d,j)=>{
   const a=x+1.159*d;
   mesh(fixed,stone,cream,a,.649,0,.346,1.29,.346);
   mesh(fixed,stone,shade,a,.128,0,.389,.22,.389);
   mesh(fixed,stone,gold,a,.261,0,.361,.068,.361);
   mesh(fixed,stone,c,a,1.19,0,.397,.168,.397);
   mesh(fixed,stone,gold,a,1.294,0,.431,.087,.431);
   mesh(fixed,roof,c,a,1.721,0,.453,.803,.453);
   mesh(fixed,ball,berry,a,.721,.331,.11,.23,.052);
   mesh(fixed,ball,light,a,.718,.372,.065,.149,.026);
   mesh(fixed,stone,gold,a,2.143,0,.029,.482,.029);
   mesh(fixed,ball,gold,a,2.39,0,.067);
   const pennant=mesh(town,cloth,mat(c,-1),a,2.346,0);
   if(d>0)pennant.rotation.y=PI;
   flags.push(pennant);
   // Each door opens from its own hinge. The leaves fold short so
   // the rotating tips cannot bury a character standing in the pad.
   const hinge=group(town,x+.698*d,.017,.193);
   mesh(hinge,leaves[j],0xa93525,0,0,0);
   for(const k of [.215,.452])box(hinge,0x631d37,-d*k,.6,.059,.031,1.2,.006);
   for(const y of [.239,.889]){
    box(hinge,0x692341,-d*.23,y,.068,.493,.094,.019);
    mesh(hinge,ball,gold,-d*.399,y,.084,.042)
   }
   mesh(hinge,ball,gold,-d*.545,.61,.096,.086);
   batchParts(hinge);doors.push(hinge)
  });
  const crest=group(town,x,1.553,.237);
  mesh(crest,ball,shade,0,0,0,.37,.366,.139);
  mesh(crest,ball,c,0,0,.07,.31,.31,.137);
  mesh(crest,icons[i],light,0,0,.208,.214,.223,.214);
  const magic=group(town,x,.015,.181);
  mesh(magic,entry,mat(c,-1),0,0,0);
  mesh(magic,entry,light,0,.006,.006,.841,.9,1);
  const spark=mesh(magic,icons[i],mat(shade,-1),0,.622,.009,.273);
  const floor=mesh(gate,haloGeo,light,0,0,0);floor.rotation.x=-PI/2;
  const pulse=mesh(gate,glowGeo,haloMat,0,.004,0);pulse.rotation.x=-PI/2;
  for(let j=0;j<2;j++)for(const d of sides){
   box(gate,light,d*.11,.004,1.36+j*.19,.274,.008,.057).rotation.y=-d*.52
  }
  batchParts(gate);
  for(let j=0;j<11;j++){
   const a=j*PI/10,pos=new V(x+.756*cos(a),.719+.755*sin(a),.217);
   pos.applyEuler(town.rotation).add(town.position);lamps.push(pos)
  }
  gates.push({gate,crest,lamps,flags,doors,magic,spark,pulse})
 }
 // All static pieces across the three keeps share a handful of draws.
 batchParts(fixed);
 bulbs.frustumCulled=false;
 // One instanced draw per particle shape, regardless of the number of players.
 function pool(geometry,material){
  const m=new T.InstancedMesh(geometry,material,180);m.frustumCulled=false;m.count=0;root.add(m);return m
 }
 const puffs=pool(ball,mat(0xffffff,1)),bits=icons.map(g=>pool(g,mat(0xffffff,-1)));
 const shock=pool(new T.TorusGeometry(1,.043,5,32),mat(0xffffff,-1));
 const layers=[puffs,...bits,shock,bulbs];
 function piece(layer,c,x,y,z,sx,sy=sx,sz=sx,rx=0,rz=0){
  if(layer.count>=layer.instanceMatrix.count||sx<.001)return;
  temp.position.set(x,y+(layer===bulbs?0:hill(x,z)),z);temp.rotation.set(rx,0,rz);
  temp.scale.set(sx,sy,sz);temp.updateMatrix();
  const i=layer.count++;layer.setMatrixAt(i,temp.matrix);layer.setColorAt(i,color.setHex(c))
 }
 function play(e){
  const {x,z,age:a,kind}=e;
  if(!(a>=0&&a<1))return;
  const dx=e.dx||0,dz=e.dz||(!dx?1:0),s=Math.sin(Math.PI*Math.sqrt(a)),drift=1-(1-a)**3;
  if(kind==='fart'){
   const q=.35+drift*1.15,cx=x-dx*q,cz=z-dz*q,h=.41+a*.71;
   for(let j=0;j<7;j++){
    const u=j*2.4+a*.61,r=(.14+.065*j)*s,k=(.36-.029*j)*s;
    piece(puffs,j%2?0x90df27:0xbafa38,cx+cos(u)*r,h+sin(u)*r,cz+.11*sin(j*1.6),k,k*.92,k)
   }
   for(let j=0;j<3;j++)piece(puffs,0xd2ff78,cx+sin(j*4)*.49,h+.56+a*j*.17,cz,.057*s)
  }else if(kind==='punch'){
   const cx=x+dx*(.65+.56*drift),cz=z+dz*(.65+.56*drift),h=.6+.17*s;
   const u=Math.max(0,1-a*1.88);
   piece(bits[1],0xff3c66,cx,h,cz,.59*u,.59*u,.55*u,-.68,a*5);
   piece(bits[1],0xfff898,cx,h+.068,cz+.11,.43*u,.43*u,.48*u,-.68,a*5+.45);
   for(let j=0;j<6;j++){
    const v=j*PI/3+a*.54,r=.21+drift*.75;
    piece(bits[2],j%2?0xffdc22:0xfffef3,cx+cos(v)*r,h+.64*sin(v)*r,cz-.47*sin(v)*r,.099*s,.164*s,.115*s,-.73,v-1.94)
   }
  }else if(kind==='jump'){
   const radius=.25+drift*.78;
   if(a<.62)piece(shock,0xfffcde,x,.063,z,radius,radius,s,PI/2);
   for(let j=0;j<8;j++){
    const v=tau*j/8,k=.115*s;
    piece(puffs,j%2?0xffefce:0xd4fbff,x+radius*cos(v),.081+.23*s,z+radius*sin(v),k,k*.85,k)
   }
  }else if(kind==='dance'){
   for(let j=0;j<8;j++){
    const v=j*PI/4+a*3.2,k=.139*s,r=.61+.32*s;
    piece(bits[j%3],j%2?colors[j%3]:lights[j%3],x+r*cos(v),.37+a*1.64+.24*sin(j*2),z+r*sin(v),k,k,k,-.73,v)
   }
  }
 }
 function animate(t,voting,counts=[],effects=[],bodies=[],parade){
  for(const m of layers)m.count=0;
  if(reduced)t=0;
  wind.forEach((rotor,j)=>rotor.rotation.z=.45+j+.47*t);
  drift.forEach(([g,y],j)=>g.position.y=y+.14*sin(.68*t+j*1.4));
  skyline.position.x=.33*sin(.17*t);
  gates.forEach(({gate,crest,lamps,flags,doors,magic,spark,pulse},i)=>{
   const focus=parade?.door===i;
   const open=parade?focus&&parade.locked:voting&&i<counts.length;
   const tally=open?(parade?1:counts[i]||0):0,active=tally>0;
   const wave=sin(t*3.5+i*.76),beat=1+.029*wave;
   flags.forEach((f,k)=>f.rotation.z=.09*sin(t*3.7+i+k*.57));
   if(!open)delete gate.userData.opened;
   else gate.userData.opened??=t;
   const u=open?reduced?1:parade?Math.min(1,parade.age/330):Math.min(1,Math.max(0,(t-gate.userData.opened-i*.06)/.45)):0;
   const swing=u*u*(3-2*u);
   doors.forEach((door,j)=>{
    door.rotation.y=sides[j]*swing*1.565;
    door.scale.x=1-.53*swing
   });
   gate.visible=magic.visible=open;
   if(open)gate.scale.setScalar(.45+.55*swing);
   spark.rotation.z=.18*wave;
   crest.rotation.z=open?.12*wave:0;crest.scale.setScalar(focus?1.26:open?beat*(active?1.11:1):1);
   if(focus){
    // The bulbs chase the same castle as the three name boards.
    if(!open)for(const p of lamps)piece(bulbs,0xfff87b,p.x,p.y,p.z,.087);
    else if(!reduced)for(let j=0;j<20;j++){
     const u=(parade.age/830+j/20)%1,r=(1-u)*1.15+.16;
     const a=parade.age*.006+j*2.4;
     piece(bulbs,j%2?0xfff98e:0xffffff,gate.position.x+r*cos(a),
      .7+r*.65*sin(a),-3.97+2.67*(1-u),.033+.039*u)
    }
   }
   if(!open){gate.userData.votes=0;delete gate.userData.pulse;return}
   // A short fountain of charms follows a vote, without hiding the doorway.
   if(active&&!reduced&&tally>(gate.userData.votes||0))gate.userData.pulse=t;
   gate.userData.votes=tally;
   const age=t-(gate.userData.pulse??-1);
   if(age>=0&&age<.68){
    const u=age/.68;
    for(let j=0;j<7;j++){
     const theta=PI*j/3.5,r=.28+.84*u;
     piece(bits[i],j%2?lights[i]:colors[i],gate.position.x+r*cos(theta),
      1.23+.93*sin(PI*u),gate.position.z+.85*r*sin(theta),.144*(1-u),.144*(1-u),.14,-.51,theta+u*4)
    }
   }
   pulse.scale.setScalar(active?beat:.74+wave*.15);
   for(let n=0;n<lamps.length;n++){
    const p=lamps[n],chase=(Math.floor(t*9)+n+i)%7;
    const size=(active?.055:.044)*(chase===0?1.29:1);
    piece(bulbs,chase===0||active?0xffffff:chase===1?lights[i]:0xffec99,p.x,p.y,p.z,size)
   }
  });
  for(const e of effects||[])play(e);
  // Both effects follow the shared room timers, including on late joins.
  if(!reduced)for(const p of bodies){
   if(p.left)continue;
   const fall=p.fall>0;
   if(!fall&&!p.shield)continue;
   const a=fall?(1.2-p.fall)/.67:(1.52-p.shield)/.5;
   if(a<0||a>=1)continue;
   const x=Math.max(-4.84,Math.min(4.84,p.x)),z=Math.max(-3.6,Math.min(3.6,p.z));
   const r=.21+.8*Math.sqrt(a);
   piece(shock,fall?0xffcf39:0xbaffff,x,.065,z,r,r,1-a,PI/2);
   for(let j=0;j<7;j++){
    const u=tau*j/7,h=(.1+.57*sin(PI*a))*(1+.3*cos(j*3));
    if(fall)piece(bits[1],j%2?0xffcd14:0xfff7bd,x+r*cos(u),h+.2,z+r*sin(u),.142*(1-a),.142*(1-a),.14,-.7,u+4*a);
    else piece(puffs,j%2?0xa7f9ff:0xffffff,x+r*cos(u),.1+h*.44,z+r*sin(u),.2*(1-a))
   }
  }
  for(const m of layers){
   m.visible=m.count>0;
   if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
 animate(0,false);return {root,animate}
}

// Mascots look along local +Z. Turn around the arena's vertical axis,
// including the rear half of the circle. Keep the last heading at rest.
function heading(slot,body,kind,character,born,t){
 const racing=kind===13;
 const moving=Math.hypot(body.vx,body.vz)>.12;
 const target=racing?PI/2-body.theta:moving?Math.atan2(body.vx,body.vz):Math.atan2(body.dx||0,body.dz||0);
 if(kind===46||slot.born!==born||slot.character!==character||slot.yaw==null)slot.yaw=target;
 else if(racing||moving){
  const turn=Math.atan2(sin(target-slot.yaw),cos(target-slot.yaw));
  const limit=Math.max(0,t-slot.facingTime)*36;
  slot.yaw+=Math.min(limit,Math.max(-limit,turn))
 }
 slot.character=character;slot.born=born;slot.facingTime=t;
 return slot.yaw
}
// Cable, smiling motor and three articulated jaws. Project the catch circle
// onto the floor separately so it stays readable beneath a crowd of toys.
function crane(scene){
 const root=group(scene),head=group(root),jaws=[];
 const chrome=mat(0xbce8ff,1),rose=mat(0xff3c79,1),gold=mat(0xffc221,1);
 const cable=mesh(root,cyl,0x432661,0,0,0,.054,1,.054);
 mesh(head,cyl,gold,0,.27,0,.155,.2,.155);
 oval(head,rose,0,.055,0,.43,.32,.43,1);
 ring(head,gold,0,-.055,0,.405,.064);
 const visor=group(head,0,.17,.245);visor.rotation.x=-.73;
 oval(visor,0x261844,0,0,0,.31,.15,.095);
 for(let s of [-1,1])oval(visor,mat(0x67ffff,-1),s*.108,.01,.093,.039,.079,.024);
 for(let i=0;i<3;i++){
  const turn=group(head);turn.rotation.y=2*PI*i/3+PI/6;
  const joint=group(turn,.25,-.11,0);
  oval(joint,gold,0,0,0,.1);
  arc(joint,chrome,[[0,0,0],[.31,-.25,0],[.38,-.57,0],[.27,-.85,0],[.14,-.93,0]],.079);
  oval(joint,rose,.14,-.93,0,.118);
  jaws.push(joint)
 }
 function pose(x,z,height,closed,t){
  root.position.set(x,0,z);head.position.y=height;head.rotation.y=.14*sin(t*3);
  const length=Math.max(.1,5.4-height);
  cable.scale.y=length;cable.position.y=height+length/2;
  for(const j of jaws)j.rotation.z=.22-closed*.47
 }
 return {root,pose}
}
// One stage, in screen coordinates. The foreground controls line up with the
// playable props even when Safari changes the height of the viewport.
// Molds and stamps are shared across the box on the belt, the parcel in
// flight and all three physical chutes. Each rigid prop bakes down once.
function mailMolds(){
 if(mailMolds.cache)return mailMolds.cache;
 const paint=[0xf82369,0x0a9efc,0xff8d03],ink=[0x841151,0x1039a3,0xb14007];
 function rounded(w,h,r){
  const s=new T.Shape(),x=w/2,y=h/2;
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return s
 }
 function die(i){
  const s=new T.Shape();
  if(!i)s.absarc(0,0,.195,0,2*PI);
  else if(i===1){
   s.moveTo(0,.234);s.lineTo(.213,-.155);s.lineTo(-.213,-.155)
  }else for(let j=0;j<10;j++){
   const r=j%2?.121:.243;s[j?'lineTo':'moveTo'](r*sin(j*PI/5),r*cos(j*PI/5))
  }
  s.closePath();return toyMold(s,.017,.016,.01,2,6)
 }
 const outline=rounded(.926,.738,.102);
 outline.holes.push(rounded(.804,.616,.088));
 const shell=toyMold(outline,.559,.029,.035).rotateX(-PI/2);
 const lip=toyMold(outline,.036,.032,.024).rotateX(-PI/2);
 const brick=toyMold(rounded(.932,.742,.061),.687,.034,.038);
 const decal=toyMold(rounded(.559,.525,.074),.01,.012,.008);
 const signs=[0,1,2].map(die);
 function mark(g,i,y,z,scale){
  mesh(g,signs[i],ink[i],0,y-.023,z,scale,scale,.7);
  mesh(g,signs[i],0xffffff,0,y,z+.018,scale,scale,1)
 }
 function carton(g,i=-1){
  mesh(g,brick,0xffb25a,0,0,0);
  mesh(g,brick,0xffde95,0,.30,0,1.008,.205,1.011);
  box(g,0xfff0ad,0,.004,0,.197,.831,.786);
  if(i>=0){
   mesh(g,decal,milk,0,.007,.398,1.114,1.12,1);
   mesh(g,decal,paint[i],0,.007,.412);
   mark(g,i,.007,.437,1)
  }
  fuse(g,'post.carton'+i)
 }
 return mailMolds.cache={paint,ink,shell,lip,carton,mark,rounded}
}

function sortingCounter(set){
 const {paint,ink,shell,lip,carton,mark}=mailMolds();
 const stage=group(set),belt=group(stage);
 // Three colored chutes with real recessed openings and beveled lips.
 const bins=paint.map((c,i)=>{
  const g=group(stage),body=group(g);
  mesh(body,shell,c,0,0,0);
  mesh(body,lip,c,0,.297,0);
  // Shadow on the floor of the chute, below the opening.
  box(body,ink[i],0,.17,0,.87,.026,.69);
  mark(body,i,-.017,.409,.89);
  fuse(body,'post.bin'+i);
  const light=mesh(g,lip,mat(0xfff888,-1),0,.30,0,1.04,1,1.04);
  return {g,light}
 });
 const counter=group(stage);
 box(counter,0x137f8b,0,-.068,0,1,.16,.075);
 box(counter,0xffac57,0,.026,0,1,.044,.136);
 box(counter,0xffd995,0,.052,0,1,.02,.137);
 box(counter,0xfff0c4,0,.044,.07,1,.011,.01);
 for(let j=-5;j<=5;j++)box(counter,0x0c6676,j*.09,-.035,.038,.008,.065,.009);
 fuse(counter,'post.counter');
 // High, quiet conveyor in the distance, with arriving stock.
 box(belt,0x224261,0,0,-.02,1,.072,.04);
 box(belt,0x78dbdd,0,.04,-.02,1,.012,.04);
 for(let i=0;i<15;i++){
  const x=(i-7)*.066;
  oval(belt,0x459eab,x,0,0,.021,.021,.01);
  oval(belt,0x16465e,x,0,.01,.011,.011,.005)
 }
 fuse(belt,'post.belt');
 const stock=Array.from({length:5},(_,i)=>{
  const g=group(belt);carton(g);g.scale.setScalar(i%2?.091:.122);return g
 });
 const queue=[0,1,2,-1].map(i=>{const g=group(stage);carton(g,i);return g});
 // A successful tap throws a second stamped parcel. The next target is
 // already readable on the counter while this arc finishes.
 const dispatch=[0,1,2].map(i=>{const g=group(stage);carton(g,i);return g});
 const sparks=Array.from({length:5},()=>oval(stage,mat(0xffef90,-1),0,0,0));
 const packageShade=mesh(stage,plane,shadowMat,0,0,0);
 const glow=mesh(stage,cube,mat(0xffea3c,-1),0,0,0);
 return function sort(v,w,h,top,bottom,p){
  stage.visible=v.game===11;
  if(!stage.visible)return;
  const {t,age,active,last,miss}=v;
  const hit=last>=0&&miss<0&&age<300,wrong=miss>=0&&age<310;
  const f=Math.min(1,age/300),pop=sin(f*PI);
  const d=top-bottom,unit=Math.min(.19*w,(h-top)/3.78);
  const level=top+.072*h;
  const size=Math.min(.355*w,.395*h);
  const x=.722*w,y=level+.469*size+.016*size*sin(4*t);
  const depth=.40*w;
  // Left of the label, facing the arriving box and winding up the next throw.
  p.root.scale.setScalar(unit);
  p.root.position.set(.277*w,level-.09*unit,0);
  p.root.rotation.set(.06,.215+.36*pop,wrong?.13*pop:-.12*pop);
  p.arms[1].rotation.set(0,-.41,.05+1.39*pop+.13*sin(5*t));
  p.arms[0].rotation.set(0,.47,.53-pop);
  counter.scale.setScalar(w);counter.position.set(w*.5,level-.051*w,depth);
  belt.position.set(w*.5,.784*h,-.43*w);belt.scale.setScalar(w);
  stock.forEach((g,i)=>g.position.set(.60-((t*.059+i*.24)%1.2),.042+.405*g.scale.y,-.031));
  queue.forEach((g,i)=>{
   g.visible=i===(active>=0&&active<3?active:3);
   if(!g.visible)return;
   const jiggle=wrong?pop*sin(age*.064):0;
   g.rotation.set(.16,-.225,-.064+.04*sin(4*t)+.13*jiggle);
   g.position.set(x+size*.045*jiggle,y+.072*size*pop,depth+.008*w);
   g.scale.setScalar(size*(1-.10*(hit?1-f:0)))
  });
  packageShade.position.set(x,level-.012*w,depth+.071*w);
  packageShade.scale.set(size*1.26,.071*w,1);
  glow.visible=!!v.golden;
  if(glow.visible){
   glow.position.set(x,y+.072*size*pop,depth-.075*w);
   glow.rotation.set(.16,-.225,-.064+.04*sin(4*t));
   glow.scale.set(size*1.086,size*.915,size*.771)
  }
  const bw=.308*w,bh=.994*d;
  bins.forEach(({g,light},i)=>{
   const land=hit&&last===i?sin(PI*Math.max(0,(f-.55)/.45)):0;
   const shake=miss===i&&wrong?pop*sin(age*.077):0;
   g.position.set((i+.5)*w/3,bottom+.487*d-.037*d*land,depth+.18*w);
   g.scale.set(bw,bh*(1-.099*land),Math.min(bw,1.05*d));
   g.rotation.set(.412,0,.089*shake);
   light.visible=v.hint===i||land>.08
  });
  // The throw follows a parabola to the lip center. Highlights sweep
  // along the route and disappear as the box drops through the opening.
  function flight(obj,a,scale){
   const to=(last+.5)*w/3;
   obj.position.set(x+(to-x)*a,y+(bottom+.7*d-y)*a+.21*h*4*a*(1-a),depth+(.27-.12*a)*w);
   obj.scale.setScalar(scale)
  }
  dispatch.forEach((g,i)=>{
   g.visible=hit&&i===last;
   if(!g.visible)return;
   const a=Math.min(1,f/.88);
   flight(g,a,size*(.66-.35*a)*Math.min(1,4*(1-f)));
   g.rotation.set(.16+.16*a,-.225+.91*a,-.064+.64*sin(a*PI)*(i-1.57))
  });
  sparks.forEach((o,i)=>{
   o.visible=hit&&f>.04*(i+1);
   if(o.visible)flight(o,Math.max(0,f/.88-.055*(i+1)),size*.037*(1-i/6)*pop)
  })
 }
}

// The gate numerals stay native text so they are crisp on low-power displays.
// Their doors, checkpoint lights, drop shadows and posts live in the scene.
function trackGates(set){
 const stage=group(set),{rounded}=mailMolds();
 const back=toyMold(rounded(.835,.762,.106),.106,.043,.042);
 const face=toyMold(rounded(.647,.599,.102),.079,.035,.027);
 const doors=Array.from({length:9},()=>{
  const g=group(stage),frame=group(g);
  mesh(frame,back,0x0c2259,0,-.039,-.071);
  mesh(frame,back,0x6eaade,0,.007,0);
  for(const side of [-1,1]){
   for(let j=0;j<5;j++)box(frame,j%2?milk:0x172340,side*.409,.224-j*.116,.095,.069,.114,.043);
   oval(frame,0x13376c,side*.4,.35,.102,.032)
  }
  fuse(frame,'gate.frame');
  const plate=mesh(g,face,0x1469e6,0,-.024,.149);
  const lamp=oval(g,0x9affeb,0,.356,.124,.129,.041,.038);
  return {g,plate,lamp}
 });
 return (v,w,d,top)=>{
  stage.visible=v.game===14;
  if(!stage.visible)return;
  const {age,last,miss}=v;
  doors.forEach(({g,plate,lamp},i)=>{
   const ok=v.clearedGates&(1<<i),open=v.hint===i,hit=age<250&&last===i;
   const f=hit?sin(age*PI/250):0,bad=hit&&miss===i;
   g.position.set((i%3+.5)*w/3,top-(Math.floor(i/3)+.5)*d/3,.18*w);
   g.scale.set(w*.329,d*.319,Math.min(w,d)/3);
   g.rotation.set(.114,0,bad?f*.083*sin(age*.084):0);
   plate.position.z=(ok?.084:.149)-f*.041;
   plate.material=mat(ok?0x173567:open?0xffba05:bad?0xfe2867:0x0877dd,1);
   lamp.material=mat(ok?0x40ffb3:open?0xfffb68:bad?0xff183f:0xd5edff,-1)
  })
 }
}

// White, chamfered icebergs catch the character shadows. The penguin
// points its body toward the camera before breaking into a dance.
function iceRink(ice){
 const {rounded}=mailMolds();
 const slab=toyMold(rounded(.761,.54,.134),.092,.023,.025).rotateX(-PI/2);
 return Array.from({length:9},()=>{
  const tile=group(ice);
  mesh(tile,slab,0x1471b1,0,-.118,0);
  mesh(tile,slab,0x74d8ec,0,-.052,0,.993,1,.995);
  mesh(tile,slab,0xf1ffff,0,.018,0);
  box(tile,0xd2f3fa,.164,-.021,.289,.121,.043,.011);
  box(tile,0xa8e5ff,-.184,-.009,.288,.067,.057,.014);
  fuse(tile,'ice.cap');
  shadow(tile,.68,.455).position.y=.099;
  const g=put(ice,toyModel('penguin'));
  return {g,tile}
 })
}

// The runner and platform are projected in the same world as the hurdle
// position. A successful jump keeps the original takeoff window.
function raceCourse(run){
 const bay=group(run),track=group(run);
 const deck=group(bay),tool=put(bay,toyModel('gavel'));
 const dust=Array.from({length:6},(_,i)=>oval(run,i%2?milk:0xffda53,0,0,0));
 const groundShade=mesh(run,plane,shadowMat,0,0,0),coneShade=mesh(track,plane,shadowMat,0,0,0);
 for(let s of [-1,1]){
  const edge=group(deck,.5+s*.4265,.411,0);
  box(edge,0xb05a28,0,-.029,0,.147,.101,.116);
  box(edge,0xffac54,0,.008,0,.149,.048,.122);
  box(edge,0x8ff63b,0,.036,0,.156,.021,.132);
  for(let k=-1;k<=1;k++){
   oval(edge,0x39ad52,.046*k,.021,.052,.022,.018,.021);
   oval(edge,0x6eef53,.046*k,.036,.054,.023,.019,.021)
  }
  fuse(edge,'bay.pier')
 }
 const surface=group(track);
 box(surface,0xb13755,.5,.397,-.021,1,.09,.09);
 box(surface,0xf57650,.5,.427,-.02,1,.022,.148);
 for(let i=0;i<2;i++)box(surface,milk,.5,.426+i*.024,.052,1,.006,.005);
 fuse(surface,'track.surface');
 const stripes=Array.from({length:11},()=>box(track,0xffebbc,0,.389,.054,.043,.008,.009));
 const cue=box(track,0xffe321,0,.427,.059);
 const fence=group(track);
 for(let i=0;i<7;i++){
  box(fence,0x2686a6,i/6,.495,-.16,.014,.092,.019);
  oval(fence,0xff9000,i/6,.541,-.16,.011)
 }
 for(const y of [.476,.523])box(fence,milk,.5,y,-.16,1,.012,.018);
 fuse(fence,'track.fence');
 return (v,w,h,x,jump,size,p)=>{
  const build=v.game===15,age=v.age,t=v.t;
  bay.visible=build;track.visible=!build;
  groundShade.position.set(w*x,h*.449,size*.098);
  groundShade.scale.set(size*(.31-.102*jump),size*(.051-.019*jump),1);
  const f=Math.min(1,age/(build?165:245)),bounce=sin(f*PI);
  if(build){
   deck.scale.set(w,h,size);
   // Each press drives one stroke, including the first tap after GO.
   const side=v.phase>.73?-1:1,hand=p.arms[side>0?1:0];
   hand.rotation.z=side*(.54-1.48*bounce);hand.rotation.y=-side;
   tool.scale.setScalar(size*.16);
   tool.rotation.set(0,.17,side*(.1-1.38*bounce));
   tool.position.set(w*x+side*size*.154,h*.45+size*(.123-.08*bounce),size*.38)
  }else{
   const width=PartyCore.taps.jumpWindow*.00065;
   surface.scale.set(w,h,size);fence.scale.set(w,h,size);
   const cx=w*(.23+v.phase*.65);
   coneShade.position.set(cx,.445*h,.062*size);coneShade.scale.set(.236*size,.041*size,1);
   stripes.forEach((o,i)=>{
    o.position.x=w*(i*.1-(t*.65)%.1+.03);o.position.y=h*.39;o.position.z=size*.054;
    o.scale.set(w*.055,h*.009,size*.009)
   });
   cue.position.set(w*(.23+width*.5),.406*h,.067*size);
   cue.scale.set(w*width,.076*h,.004*size);
   cue.material=mat(v.go?0xffdb07:v.trip?0xcf2251:0xc24943,v.go?-1:0)
  }
  const plume=build?bounce:v.trip?Math.abs(sin(14*t)):jump<.1?.45:0;
  dust.forEach((o,i)=>{
   o.visible=plume>.05;
   if(!o.visible)return;
   const a=i*PI/6;
   o.position.set(w*x+size*(build?.138+.065*cos(a)*plume:-.104-.018*i),h*.45+size*(.021+.105*plume*sin(a)),size*.23);
   o.scale.setScalar(plume*size*.018)
  })
 }
}

function performersStage(scene){
 const set=group(scene),actors=new Map(),podium=group(set),music=group(set),gates=group(set);
 const pad=mesh(podium,cyl,0x6438bf,0,-.12,0,1,.22,1);
 mesh(podium,cyl,0xffb521,0,-.03,0,1.015,.07,1.015);
 const floor=mesh(podium,cyl,0xffefbb,0,.02,0,.98,.07,.98);
 ring(podium,milk,0,.06,0,.83,.019);
 const colors=[0xffa309,0xff3977,0x3885ff,0x00cf97];
 const drums=colors.map((color,i)=>{
  const g=group(music),shell=group(g);
  mesh(shell,cyl,color,0,0,0,.95,1,.95,1);
  for(const y of [-.46,.43])mesh(shell,cyl,0x46134f,0,y,0,.976,.125,.976);
  mesh(shell,cyl,color,0,.57,0,1,.16,1,1);
  for(let j=0;j<9;j++){
   const a=2*PI*j/9;
   oval(shell,milk,.942*sin(a),-.425,.942*cos(a),.055)
  }
  for(const side of [-1,1]){
   mesh(shell,cyl,0xffce44,side*.74,0,.62,.055,.87,.055,1);
   oval(shell,milk,side*.74,.29,.62,.082)
  }
  fuse(shell,'festivalDrum'+i);
  const face=mesh(shell,cyl,0xffecbe,0,.66,0,.84,.04,.84);
  const rim=ring(shell,milk,0,.68,0,.94,.048);
  const glow=ring(g,0xffec56,0,.83,0,1.05,.072);
  return {g,shell,face,rim,glow}
 });
 // Each drum has a matching marquee. All four fly up together between
 // patterns, so the lights carry no sequence information during recall.
 const rigs=colors.map((c,i)=>{
  const g=group(music),head=group(g);
  box(head,0x351951,0,0,0,1.25,.83,.69);
  for(const sign of [-1,1])box(head,0x6547a2,sign*.57,0,.35,.099,.91,.089);
  for(let j=0;j<3;j++)oval(head,c,(j-1)*.36,0,.34,.145,.191,.072);
  fuse(head,'riffLamp'+i);
  const bulb=box(g,mat(c,-1),0,-.41,.212,1.08,.118,.23);
  const beam=mesh(g,new T.CylinderGeometry(.32,1.07,1,12,1,true),new T.MeshBasicMaterial({
   color:c,transparent:true,opacity:.091,depthWrite:false,blending:T.AdditiveBlending
  }),0,-2.17,-.04,1,3.56,1);
  return {g,bulb,beam}
 });
 const wings=[-1,1].map(()=>{
  const g=group(set);
  mesh(g,cyl,0x6e31c2,0,-.16,0,1.29,.29,1);
  mesh(g,cyl,0xffc029,0,-.04,0,1.32,.105,1.05);
  mesh(g,cyl,0xffeeae,0,.01,0,1.2,.08,.91);
  g.rotation.x=.21;
  return g
 });
 const sticks=[-1,1].map(sign=>{
  const g=group(set),rod=mesh(g,cyl,0xffbb61,0,0,0),tip=group(g);
  oval(tip,0xff276c,0,0,0,1,1,1,1);oval(tip,milk,-.31,.4,.81,.21,.14,.06);
  ring(tip,0xffdf2e,0,0,0,1,.075).rotation.x=.74;
  fuse(tip,'drumStick');
  const hammer=group(g);
  put(hammer,toyModel('whacker'),0,-.4,0);
  return {g,sign,rod,tip,hammer}
 });
 let sort,checkpoints;
 const laneLights=[];
 for(const sign of [-1,1]){
  mesh(gates,cyl,0x5f3eab,sign*1.63,1.1,-.4,.09,2.3,.09);
  oval(gates,0xffba13,sign*1.63,2.25,-.4,.18);
  for(let i=0;i<9;i++)box(gates,(i+(sign>0))%2?milk:0x381555,sign*(1.64+.16*(i%3)),2-.16*Math.floor(i/3),-.4,.163,.163,.08)
 }
 for(let i=0;i<9;i++)laneLights.push(oval(gates,milk,(i-4)*.32,.01,1,.117));
 const confetti=Array.from({length:12},(_,i)=>mesh(set,new T.OctahedronGeometry(1),[0xffdc00,milk,pink,0x55faff][i%4],0,0,0));
 const axis=new V(0,1,0),hand=new V(),delta=new V();
 function player(k){
  if(!actors.has(k))actors.set(k,puppet(set,k,false));
  const p=actors.get(k);p.root.visible=true;return p
 }
 function pose(v,w,h,bottom,top){
  const {game,t,seat,pos,miss,last,age,done,lit,show,hideKeys}=v;
  const song=game===28,mole=game===27,post=game===11,race=game===14;
  set.visible=!v.roster&&!v.booths&&(song||mole||post||race||game===21);
  if(!set.visible)return;
  for(const p of actors.values())p.root.visible=false;
  const base=hideKeys?.24*h:song?top+.065*h:post?top+.012*h:top+.035*h;
  const u=Math.min(w*(song?.227:post?.196:.182),(h-base)/(song?3.52:3.21));
  const elapsed=Math.max(0,song&&show?(v.beatAge??0):age);
  const key=hideKeys?-1:song&&show?lit:last??-1;
  const play=key>=0&&elapsed<330,good=miss<0||show,beat=play?sin(PI*Math.min(1,elapsed/330)):0;
  const strike=play?Math.min(1,elapsed/63)*Math.min(1,(330-elapsed)/230):0;
  const bounce=good?beat:0,side=song?key<2?-1:1:(key%3-1);
  const x=w/2+u*(good?.29*side*beat:play?.13*sin(elapsed*.057):0);
  const hop=u*bounce*(race?.34:song?.12:.24);
  const p=player(seat);
  podium.position.set(w/2,base,0);podium.scale.set(u*1.87,u*.96,u*.97);podium.rotation.x=.24;
  floor.material=mat(song?0xdbb5ff:mole?0xb2fd65:game===21?0x9bf5ff:0xffdfa2);
  pad.material=mat(mole?0x4eab4c:0x6438bf);
  gates.visible=race;
  gates.position.set(w*.5,base,u*.2);gates.scale.setScalar(u);
  if(race)laneLights.forEach((o,i)=>o.material=mat(i<(pos%9||(+!!pos)*9)?0xffdf00:0xb29af4,-1));
  p.root.scale.setScalar(u);p.root.position.set(x,base+hop,.85*u);p.shade.visible=false;
  p.root.rotation.set(.07+.16*strike,side*.53*beat,good?-.16*side*beat:.22*beat);
  p.animate(t,done?'dance':!good&&play?'bonk':game===21&&play?'dance':play?'laugh':'',!good&&play?1-elapsed/330:0,race);
  if(race)for(const [j,f] of p.feet.entries())f.rotation.x=.74*sin(t*16+j*PI);
  if(post||song||mole)for(const [i,a] of p.arms.entries()){
   const sign=i?1:-1;
   a.rotation.z=sign*((post?-.59:.44)+.16*sin(5*t)-.93*strike*(sign===side||mole));
   a.rotation.y=-sign*(post?1.38:.72);
  }
  // A phone shows the other two highest-scoring players in the wings.
  // Their cheers follow their own successful inputs, never the local sequence.
  for(const g of wings)g.visible=false;
  for(const [i,f] of (post?[]:v.friends||[]).entries()){
   const a=player(f.seat),sign=i?1:-1;
   const size=Math.min(u*.54,w*.088),react=f.miss<0&&f.age>=0&&f.age<390;
   const g=wings[i];g.visible=true;
   g.position.set(w*(.5+sign*.369),base+(song?1.47:mole?1.12:.67)*u,-u);
   g.scale.setScalar(size);
   a.root.position.copy(g.position);
   if(react)a.root.position.y+=.42*size*sin(f.age/390*PI);
   a.root.rotation.y=-sign*.38;a.root.scale.setScalar(size);
   a.animate(t,f.done||react?'dance':'')
  }
  music.visible=song&&!hideKeys;
  const d=top-bottom,mid=bottom+d*.483;
  if(music.visible)drums.forEach(({g,shell,face,rim,glow},i)=>{
   const on=i===lit,hit=key===i?strike:0;
   g.position.set((i+.5)*w/4,mid-d*.053*hit,u*2.25);
   g.scale.set(.118*w,.49*d,.118*w);g.rotation.x=.43;
   shell.scale.y=1-.12*hit;
   face.material=mat(on?0xffff64:0xfff1d2,on?-1:0);rim.material=mat(on?0xffed22:milk,-1);
   glow.visible=on;glow.scale.setScalar(1.015+.048*sin(15*t));
  });
  if(music.visible)rigs.forEach(({g,bulb,beam},i)=>{
   const loud=lit===i,size=Math.min(.115*u,.036*w);
   g.position.set((i+.5)*w/4,h-size*.72,-2.7*u);
   g.rotation.z=(1.5-i)*.137;
   g.scale.setScalar(size);beam.scale.y=(h-base)*.91/size;beam.position.y=-beam.scale.y*.5;
   bulb.material=mat(loud?0xffed83:colors[i],-1);beam.material.opacity=loud?.36:.088
  });
  sticks.forEach(({g,sign,rod,tip,hammer},i)=>{
   g.visible=music.visible||mole&&sign>0;
   if(!g.visible)return;
   hand.set(sign*.52,0,.04);p.arms[i].localToWorld(hand);
   const impact=(mole||side===sign)?strike:0;
   const tx=mole?(key%3+.5)*w/3:(key+.5)*w/4;
   const ty=mole?top-(Math.floor(key/3)+.5)*d/3:mid+d*.36;
   const thickness=(mole?.087:.057)*u;
   const px=x+sign*(mole?1.28:1.44)*u,py=base+(mole?1.89:1.47)*u+.08*u*sin(t*5+i);
   tip.position.set(px+(tx-px)*impact,py+(ty-py)*impact,u*(1.96+impact*1.1));
   tip.scale.setScalar(.235*u);tip.visible=!mole;
   hammer.visible=mole;
   if(mole){
    hammer.position.copy(tip.position);
    hammer.position.y+=impact*u*.22;
    hammer.scale.setScalar(u*1.19);
    hammer.rotation.set(-.14,.13,-.45+.76*impact)
   }
   delta.subVectors(tip.position,hand);rod.position.lerpVectors(hand,tip.position,.5);
   rod.scale.set(thickness,delta.length(),thickness);rod.quaternion.setFromUnitVectors(axis,delta.normalize());
  });
  podium.visible=!post;
  if(post)sort??=sortingCounter(set);
  if(race)checkpoints??=trackGates(set);
  sort?.(v,w,h,top,bottom,p);
  checkpoints?.(v,w,d,top);
  const cx=song?(key+.5)*w/4:post?(key+.5)*w/3:race?x:(key%3+.5)*w/3;
  const cy=song?mid+.36*d:post?bottom+.72*d:race?base+.75*u:top-(Math.floor(key/3)+.5)*d/3;
  confetti.forEach((o,i)=>{
   o.visible=play&&good;
   if(!o.visible)return;
   const theta=i*PI/6,r=u*(.22+elapsed/330*(i%2?.84:1.14));
   o.position.set(cx+r*cos(theta),cy+r*sin(theta)+u*.33*beat,3.6*u);
   o.rotation.set(t*10,theta,t*5+theta);o.scale.set(.064*u*beat,.14*u*beat,.06*u*beat);
  })
 }
 return pose
}

// Shared orthographic TV camera. Every booth has its own puppet, target and mallet.
function moleGallery(scene,mole){
 // toyModel aligns the cabinet's lowest vertex to zero. Match each
 // row to its projected hole after that translation and the tilt.
 const holeY=row=>-.69-row*.362;
 const root=group(scene),stations=new Map(),up=new V(0,1,0),hand=new V(),delta=new V();
 function station(seat){
  const g=group(root),p=puppet(g,seat,false);
  p.shade.visible=false;
  put(g,toyModel('moleCounter'),0,-2.01,1.28);
  mesh(g,plane,shadowMat,0,-1.54,-1.55,5.38,1.53,1);
  const bulbs=group(g);
  for(const side of [-1,1])for(let j=0;j<3;j++){
   oval(bulbs,j===1?0xffc710:0xfffedd,side*(1.97-.063*j),-.45+j*.20,2.31,.067)
  }
  fuse(bulbs,'fairLights');
  const target=put(g,mole.clone()),rod=mesh(g,cyl,0xffc952,0,0,0);
  const tip=group(g);put(tip,toyModel('whacker'),0,-.4,0);
  const sparks=Array.from({length:5},()=>put(g,toyModel('bonkStar')));
  tip.scale.setScalar(1.27);
  return {g,p,target,rod,tip,sparks,bonus:target.getObjectByName('bonus')}
 }
 function show(v){
  root.visible=!!v.booths;
  if(!root.visible)return;
  for(const s of stations.values())s.g.visible=false;
  const t=v.t;
  for(const b of v.booths){
   if(b.left)continue;
   if(!stations.has(b.seat))stations.set(b.seat,station(b.seat));
   const {g,p,target,rod,tip,sparks,bonus}=stations.get(b.seat);
   g.visible=true;g.position.set(b.x,b.y,0);g.scale.setScalar(b.unit);
   const a=b.age,move=a<1,lane=move?b.key%3-1:0,row=move?Math.floor(b.key/3)-1:0;
   const x=lane*(row?1.32:1.54),y=holeY(row);
   const strike=move?Math.min(1,a/.25)*Math.max(0,1-((Math.max(0,a-.38))/.62)**1.55):0;
   const bounce=move?sin(PI*a):0,won=move&&b.hit;
   const sign=b.seat%2?-1:1,phase=t*4+b.seat;
   p.root.position.set(lane*.34*strike,-.35+(won?.17:0)*bounce,0);
   p.root.scale.setScalar(.965);p.root.rotation.set(.095+.24*strike,lane*.39*strike,-lane*.17*bounce);
   p.animate(t,v.over&&!move?'dance':won?'laugh':move?'bonk':'',move&&!won?1-a:0);
   p.rig.scale.y*=1-.14*strike;
   const arm=p.arms[sign>0?1:0];
   arm.rotation.set(0,-sign*(.59+.61*strike),sign*(.51+.14*sin(phase)-1.12*strike));
   // Convert the moving palm to booth coordinates before connecting the handle.
   hand.set(sign*.52,0,.05);arm.localToWorld(hand);g.worldToLocal(hand);
   const homeX=sign*(1.64+.08*sin(phase)),homeY=1.22+.12*cos(phase);
   tip.position.set(homeX+(x-homeX)*strike,homeY+(y+.27-homeY)*strike,1.35+3.6*strike);
   tip.rotation.z=sign*(-.47+strike*.74);
   delta.subVectors(tip.position,hand);rod.position.lerpVectors(hand,tip.position,.5);
   rod.scale.set(.086,delta.length(),.086);rod.quaternion.setFromUnitVectors(up,delta.normalize());
   target.visible=b.active>=0;
   if(target.visible){
    const r=Math.floor(b.active/3)-1;
    const squash=won&&a<.38?1-.88*strike:won?Math.min(1,(a-.38)*5):1;
    target.position.set((b.active%3-1)*(r?1.32:1.54),holeY(r)+.038*sin(phase*2),3.76);
    bonus.visible=!!v.gold;
    target.rotation.z=.1*sin(phase);target.scale.set(1.47,1.47*Math.max(.05,squash),1.47)
   }
   for(const [i,o] of sparks.entries()){
    o.visible=won&&a>=.23;
    if(!o.visible)continue;
    const f=(a-.23)/.77,theta=.12+i*.72;
    o.position.set(x+cos(theta)*(.25+.85*f),y+.19+sin(theta)*1.02*f,5.45);
    o.scale.setScalar(1.1*(1-f));o.rotation.z=theta+f*4
   }
  }
 }
 return show
}

// Players are shown in fixed slots during recall. Drum motions and glass
// distance are public, but neither the key nor the safe lane is revealed.
function contestStage(scene){
 const stage=group(scene),cast=new Map();
 const stillGlass=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function create(seat){
  const g=group(stage),p=puppet(g,seat,false);
  p.shade.visible=false;
  const drum=group(g,0,.07,1.42);
  const shell=mesh(drum,cyl,0xfe3477,0,0,0,1.02,.75,.72);
  for(const y of [-.35,.35])mesh(drum,cyl,0xffbc27,0,y,0,1.09,.14,.81);
  mesh(drum,cyl,0xffefd4,0,.47,0,1.03,.13,.76);
  const sticks=[-1,1].map(side=>{
   const rod=group(drum,side*.97,.76,.21);
   mesh(rod,cyl,0xffd688,0,.35,0,.068,.74,.068);
   oval(rod,0xff2d68,0,.78,0,.204);
   mesh(rod,cyl,0x6c2387,0,.08,0,.083,.275,.083);
   fuse(rod,'tvBeatStick');
   return rod
  });
  for(const k of [-1,1]){
   mesh(drum,cyl,0xffdb76,k*.716,0,.541,.052,.61,.052);
   oval(drum,milk,k*.716,.23,.549,.09)
  }
  fuse(drum,'tvBandShell',shell);
  const base=mesh(g,cyl,0x74f5fc,0,-.09,0,1.42,.19,1);
  base.rotation.x=.27;
  return {g,p,drum,shell,sticks,base,tools:group(g)}
 }
 return v=>{
  stage.visible=!!v.roster&&!v.causeway;
  if(!stage.visible)return;
  for(const a of cast.values())a.g.visible=false;
  for(const b of v.roster){
   if(b.away)continue;
   if(!cast.has(b.seat))cast.set(b.seat,create(b.seat));
   const {g,p,drum,shell,sticks,base,tools}=cast.get(b.seat);
   const unit=Math.min(b.size*.261,b.width*(v.drums?.116:.071));
   const beat=Math.min(1,b.age/310),bounce=Math.max(0,sin(beat*PI));
   const fall=!b.good&&v.glass&&!stillGlass?sin(Math.min(1,b.age/PartyCore.taps.retryMs)*PI):0;
   const t=v.t,x=b.x-(v.drums?0:b.good&&b.pos?unit*.55*(1-beat):0);
   g.visible=true;g.position.set(x,b.y-unit*.94,0);g.scale.setScalar(unit);
   p.root.scale.setScalar(1-fall*.93);
   p.root.position.y=b.good?bounce*.3:-fall*.98;
   p.root.rotation.set(.04,v.drums||b.done?0:.63,fall*4);
   p.animate(t,b.done?'dance':!b.good&&bounce?'bonk':bounce?'laugh':'',!b.good?1-beat:0,!!v.glass);
   tools.visible=v.game===15||v.game===11;
   if(tools.visible){
    const build=v.game===15,side=b.team?-1:1;
    p.root.rotation.y=side*.23;
    const kind=v.cargo?'snatch':v.game;
    if(tools.userData.kind!==kind){
     tools.clear();tools.userData.kind=kind;
     if(build)put(tools,toyModel('gavel'));
     else if(v.cargo){
      const depot=group(tools);
      mailMolds().carton(group(depot),-1);
      mailMolds().carton(group(depot),2);
      const bag=group(depot);
      oval(bag,0xab49ff,0,-.04,0,.5,.46,.44);
      oval(bag,0xcb74ff,0,.41,0,.26,.16,.23);
      oval(bag,0xffdf47,0,.283,0,.256,.078,.23);
      oval(bag,0x371767,0,.02,.41,.36,.136,.07);
      for(const k of [-1,1])oval(bag,milk,k*.155,.045,.468,.066,.063,.034);
      fuse(bag,'tv.parcel.heist');
     }else {
      const depot=group(tools);
      for(const i of [0,1,2,-1])mailMolds().carton(group(depot),i);
      // Matching sorting chutes on both sides of the TV. Taps on a
      // player's phone send the parcel into their team's counter.
      const shelf=group(tools);
      box(shelf,0x146f87,0,.074,.78,2.69,.21,.9);
      box(shelf,0xffbf68,0,.188,.78,2.77,.102,.94);
      const {shell,lip,mark,paint,ink}=mailMolds();
      for(let i=0;i<3;i++){
       const bin=group(shelf,(i-1)*.83,-.032,1.48);
       mesh(bin,shell,paint[i],0,0,0);
       mesh(bin,lip,paint[i],0,.297,0);
       box(bin,ink[i],0,.17,0,.87,.026,.69);mark(bin,i,0,.409,.935);
       fuse(bin,'tv.bin'+i);
       bin.rotation.x=.36;bin.scale.setScalar(.788)
      }
     }
    }
    const tool=tools.children[0];tool.visible=true;
    // The hammer recoils after striking. The parcel toss follows gravity.
    const hit=b.good&&!b.done?bounce:0;
    const tap=build?Math.min(1,b.age/58,Math.max(0,(188-b.age)/130)):0;
    if(build){
     const hand=p.arms[b.team?0:1];
     hand.rotation.z=side*(.2-.66*tap);hand.rotation.y=-side*1.24;
     tool.position.set(side*(.85+.11*tap),.76-.46*tap,.96);
     tool.rotation.z=side*(.29+.06*sin(7*t)-1.67*tap);
     tool.scale.setScalar(1.13);
     p.root.rotation.z=-.11*side*tap
    }else if(v.cargo){
     // Pull a stolen bag from the other side of the stage. A blast
     // throws the parcel out of the player's hands before they recover.
     const flying=b.last!=null&&b.age<310,drop=flying?1-beat:0;
     const model=b.loot==='raid'?2:b.loot==='gold'?1:0;
     tool.children.forEach((o,i)=>o.visible=i===model);
     tool.visible=b.good||flying;
     tool.position.set(side*(.72+drop*(model===2?2.3:.76)),.69+bounce*(b.good?.89:1.8),1.2);
     tool.rotation.set(.22,-.18*side,side*bounce*(b.good?.49:2.15));
     tool.scale.setScalar(.95*(b.good?1:flying?drop:0));
     p.root.rotation.z=-side*.24*bounce;
     for(const [i,arm] of p.arms.entries()){
      const sign=i?1:-1;
      arm.rotation.y=-sign*1.64;arm.rotation.z=sign*(-.74+1.3*bounce)
     }
    }else{
     // Only show a stamp after a successful match. Waiting players
     // have a sealed box, so the TV never suggests a wrong next answer.
     const flying=b.good&&b.last!=null&&b.age<300;
     const slot=flying?b.last:3,a=flying?b.age/300:0;
     tool.children.forEach((o,i)=>o.visible=i===slot);
     tool.position.set(side*.94*(1-a)+(slot-1)*.83*a,.676-.57*a+1.05*hit,1.42);
     tool.scale.setScalar(.846-.38*a);
     tool.rotation.set(.16,.19*side,-side*.61*hit);
     for(const [idx,arm] of p.arms.entries()){
      const sign=idx?1:-1;
      arm.rotation.y=-sign*1.63;arm.rotation.z=sign*(-.77+1.41*hit)
     }
    }
   }
   base.visible=!v.drums;base.material=mat(b.done?0xffd932:v.glass?0x6ee9ff:0xffb83d);
   drum.visible=v.drums;
   if(!v.drums)continue;
   shell.material=mat(b.good&&bounce>.5?0xffd933:b.team?0x3189ff:0xff3279);
   drum.scale.y=1-.16*bounce;
   drum.scale.x=1+.075*bounce;
   drum.rotation.x=.29;
   sticks.forEach((stick,j)=>{
    const sign=j?1:-1;
    stick.rotation.z=sign*(.38+((b.pos%2===j)?1.71*bounce:.15*sin(t*6)));
    p.arms[j].rotation.z=sign*(.28-.57*bounce);p.arms[j].rotation.y=-sign*1.23
   })
  }
 }
}

// A fixed vanishing point keeps the touch grid stable while glass breaks.
// During recall the public runway receives distances only, never a choice.
function cloudCrossing(scene){
 const stage=group(scene),actors=new Map(),panes=[],stamp=new T.Object3D();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const rim=new T.Shape();
 rim.moveTo(-.38,-.34);rim.lineTo(.38,-.34);rim.quadraticCurveTo(.438,-.34,.438,-.275);
 rim.lineTo(.438,.275);rim.quadraticCurveTo(.438,.34,.38,.34);
 rim.lineTo(-.38,.34);rim.quadraticCurveTo(-.438,.34,-.438,.275);
 rim.lineTo(-.438,-.275);rim.quadraticCurveTo(-.438,-.34,-.38,-.34);
 const glass=toyMold(rim,.19,.031,.035,1,2);
 const max=12*(PartyCore.taps.maxRows+1);
 // Bake thick, lit edges and reflective cuts into each material variant.
 // All panes on the 12-player runway use at most five calls.
 for(const [i,[edge,core,gleam]] of [
  [0x6edcff,0x2677c4,0x57b9fc],[0xa6ecff,0x2aa6db,0x8bdfff],
  [0xffb224,0xffdc2e,0xffff86],[0xed5272,0xf5255b,0xff9492],
  [0x13caba,0x4af6ca,0xcaffea]
 ].entries()){
  const model=new T.Group();
  mesh(model,glass,edge,0,0,0);
  mesh(model,glass,core,0,.012,.093,.926,.883,.43);
  box(model,gleam,.231,0,.156,.107,.559,.012).rotation.z=-.41;
  box(model,gleam,.105,0,.156,.034,.559,.012).rotation.z=-.41;
  box(model,milk,-.213,.271,.167,.258,.028,.014);
  box(model,milk,-.035,.271,.167,.034,.028,.014);
  box(model,edge,0,-.278,.162,.735,.019,.012);
  fuse(model,'cloudPane'+i);
  const batch=new T.InstancedMesh(model.children[0].geometry,skinFinish,max);
  batch.frustumCulled=false;stage.add(batch);panes.push(batch)
 }
 function tile(index,x,y,sx,sy,crack){
  const set=panes[index];
  stamp.position.set(x,y,0);stamp.scale.set(sx,sy,sy);
  stamp.rotation.set(.43,0,crack||0);stamp.updateMatrix();
  set.setMatrixAt(set.count++,stamp.matrix)
 }
 const flags=[-1,1].map(sign=>{
  const g=group(stage);
  mesh(g,cyl,0xffb126,0,0,0,.047,1.12,.047);
  oval(g,0xffc12e,0,.565,0,.102);
  for(let i=0;i<12;i++)box(g,(i+Math.floor(i/4))%2?0x311c65:milk,sign*(.12+.147*(i%4)),.38-.15*Math.floor(i/4),0,.148,.151,.037);
  fuse(g,'raceFlag'+sign);return g
 });
 const cables=[-1,1].map(()=>{
  const carrier=group(stage);
  mesh(carrier,cyl,0x183980,0,0,0,1,1,1);
  mesh(carrier,cyl,0x52a5e6,0,0,.31,.76,1,.76);
  for(let i=0;i<=6;i++)mesh(carrier,cyl,i%2?0xffae25:milk,0,i/6-.5,0,1.52,.022,1.52);
  fuse(carrier,'skyRail');return carrier
 });
 const banks=Array.from({length:4},()=>{
  const g=group(stage);
  for(let i=0;i<5;i++)oval(g,i===1?0xc6ddff:0xf4fdff,(i-2)*.33,.13*sin(i*2),i*.12,.41,.27+.11*(i%2),.35);
  fuse(g,'raceCloud');return g
 });
 function actor(seat){
  const g=group(stage),p=puppet(g,seat,false);
  p.shade.visible=false;
  const shade=mesh(g,plane,shadowMat,0,0,0);
  const split=group(g);
  // Branches propagate out from one foot. A dark, wider cut under each
  // white edge keeps it visible even on a bright TV, all in one mesh.
  function cut(x,y,u,v,thickness){
   const dx=u-x,dy=v-y,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
   box(split,0x530f54,(x+u)/2,(y+v)/2,0,d+.012,thickness*2,.012).rotation.z=angle;
   box(split,milk,(x+u)/2,(y+v)/2,.013,d+.004,thickness,.012).rotation.z=angle
  }
  for(let i=0;i<7;i++){
   const a=PI*2*i/7+.09,side=i%2?-1:1;
   const x=.218*cos(a),y=.135*sin(a),k=a+.43*side;
   cut(-.044,.01,x,y,.023);
   cut(x,y,.428*cos(k),.307*sin(k),.019);
   cut(x,y,.32*cos(a-.29*side),.23*sin(a-.29*side),.012)
  }
  fuse(split,'cloudCracks');split.name='glass.fracture';
  return {g,p,shade,split}
 }
 return (v,w,h)=>{
  const tv=v.causeway;
  stage.visible=v.game===29&&(!v.roster||!!tv);
  if(!stage.visible)return;
  const n=tv?tv.steps:v.path.length,t=v.t,m=tv?v.roster.length:3;
  const road=tv?tv.span:w*.947,depth=tv?h*.705/(n+1):h/(n+2),start=tv?h*.142:0;
  const step=row=>road*(1-(tv?.12:.28)*row/n)/m;
  const cx=(i,r)=>w/2+(i-(m-1)/2)*step(r);
  const cy=r=>start+depth*(r+.5);
  for(const a of actors.values())a.g.visible=false;
  for(const batch of panes)batch.count=0;
  for(const [i,o] of banks.entries()){
   const size=Math.min(.231*w,.21*h),dir=i%2?1:-1;
   o.position.set(w*.5+dir*w*(.39+(reduced?0:.081*sin(t*.4+i))),h*(.17+i*.218),-h*.63);
   o.scale.setScalar(size*(i<2?.83:.57))
  }
  for(const [i,o] of flags.entries()){
   const size=Math.min(depth*.89,w*(tv?.062:.091));
   o.position.set(w*.5+(i?1:-1)*(step(n)*m*.5+size*.042),cy(n)-size*.096,.24*depth);
   o.scale.setScalar(size);
   const dir=i?1:-1,rail=cables[i],dx=dir*(step(n)-step(0))*m*.5,dy=cy(n)-cy(0);
   const radius=Math.min(w*.007,depth*.083);
   rail.position.set(w*.5+dir*(step(0)+step(n))*m*.25,(cy(n)+cy(0))/2,-depth*.43);
   rail.scale.set(radius,Math.hypot(dx,dy),radius);rail.rotation.z=-Math.atan2(dx,dy)
  }
  function run(runner,lane){
   const {seat,pos,age,done}=runner;
   const miss=tv?!runner.good:runner.miss>=0;
   const failed=miss&&age<PartyCore.taps.retryMs;
   // Race the jump to a bad pane, hang for a beat, then tumble. The
   // whole performance fits inside the existing 620 ms retry window.
   const u=reduced?1:Math.min(1,age/(failed?105:174)),hop=u<1&&(failed||!miss&&pos>0);
   const drop=failed&&!reduced?Math.min(1,Math.max(0,(age-242)/237)):0;
   const recover=failed&&age>=479,returning=recover?(age-479)/(PartyCore.taps.retryMs-479):0;
   const falling=failed&&!recover&&!reduced;
   const goal=tv?lane:falling?runner.miss:v.path[pos-1]??1;
   const from=tv?lane:v.path[pos-(failed?1:2)]??1;
   const row=pos+(falling?u:hop?u-1:0);
   const col=hop?from+(goal-from)*u:goal;
   const x=cx(col,row),y=cy(row),jump=hop&&!reduced?sin(PI*u):0;
   const unit=tv?Math.min(step(row)*.306,h*.054):Math.min(step(row)*.397,depth*.486);
   if(!actors.has(seat))actors.set(seat,actor(seat));
   const {g,p,shade,split}=actors.get(seat);
   g.visible=true;
   const size=reduced?1:recover?Math.max(.015,returning+.245*sin(PI*returning)):Math.max(.012,1-drop*drop);
   const sink=falling?drop*drop*depth*1.49:0;
   const side=seat%2?-1:1,flail=falling&&!hop?sin(age*.043):0;
   const spin=falling?side*(.103*flail+drop*drop*5.23):0;
   // Rotate about the belly, not the feet. The falling body drops behind
   // the lower pane, then pops back up on the last safe landing.
   const center=unit*size;
   p.root.position.set(x+center*sin(spin),y-unit*.62+unit*.8*jump-sink+center*(1-cos(spin)),depth*.52-.8*sink+center);
   p.root.scale.setScalar(unit*size);
   p.root.rotation.set(.075,done?.18*sin(t*7):jump*.39*(goal-from),spin);
   p.animate(t,done?'dance':falling?'bonk':jump?'laugh':'',falling?1-drop:0,hop);
   if(falling&&!hop)for(const [j,arm] of p.arms.entries()){
    arm.rotation.z=(j?1:-1)*1.09+.57*flail;
    arm.rotation.y=(j?-1:1)*.36;
    p.feet[j].rotation.x=(j?1:-1)*flail*1.38
   }
   if(hop&&!failed)for(const [j,arm] of p.arms.entries())arm.rotation.z=(j?1:-1)*(.86*jump-.22);
   shade.position.set(x,y-unit*.56,depth*.39);shade.scale.set(2.6*unit,.82*unit,1);
   shade.visible=!falling||hop;
   split.visible=failed&&age<174;
   if(split.visible){
    const growth=reduced?1:Math.min(1,.24+age/151);
    split.position.set(cx(tv?lane:runner.miss,pos+1),cy(pos+1),depth*.36);
    split.scale.set(step(pos+1)*growth,depth*growth,depth)
   }
  }
  if(tv){
   for(const [i,b] of v.roster.entries()){
    if(b.away)continue;
    for(let j=0;j<=n;j++){
     const miss=!b.good&&b.age<PartyCore.taps.retryMs&&j===b.pos+1;
     if(miss&&b.age>=174&&b.age<479)continue;
     tile(miss?3:j<=b.pos?b.done?2:4:0,cx(i,j),cy(j),step(j),depth,0)
    }
    run(b,i)
   }
  }else{
   tile(4,w/2,cy(0),step(0),depth);
   for(let r=0;r<n;r++)for(let i=0;i<3;i++){
    const bad=r===v.pos&&i===v.miss&&v.age<174;
    if(!bad&&((v.cracks?.[r]&(1<<i))||(r===v.pos&&i===v.miss)))continue;
    const on=(v.show||r<v.pos)&&v.path[r]===i;
    const active=!v.show&&!v.ready&&r===v.pos;
    const k=bad?3:on?2:active&&v.trail&&v.path[r]===i?4:active?1:0;
    tile(k,cx(i,r+1),cy(r+1),step(r+1),depth,bad&&!reduced?.084*sin(v.age*.08):0)
   }
   run(v)
  }
  for(const batch of panes){
   batch.visible=batch.count>0;
   if(batch.visible)batch.instanceMatrix.needsUpdate=true
  }
 }
}

// Use the same renderer as the plaza. The camera maps one unit to one board pixel.
function tapStage(renderer,canvas){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,6000);
 cam.position.z=3000;
 scene.add(new T.HemisphereLight(0xfffaff,0xd3a3ec,1.45));
 put(scene,new T.DirectionalLight(0xfff1cc,1.72),-4,6,5);
 put(scene,new T.DirectionalLight(0xff90d9,2.8),2,3,-4);
 const performers=performersStage(scene),garden=group(scene);
 let crossing;
 const ice=group(scene),run=group(scene),racers=new Map(),flock=[],cone=put(run,toyModel('cone'));
 const holes=[];
 for(let i=0;i<9;i++){
  const h=group(garden);holes.push(h);
  oval(h,0x774027,0,-.045,-.07,.44,.209,.09);
  oval(h,0xd57b39,0,0,0,.439,.207,.07);
  oval(h,0x351533,0,.01,.045,.38,.146,.05);
  for(let d of [-1,1]){
   oval(h,0x2f9537,.33*d,.093,.055,.04,.104,.04).rotation.z=-.4*d;
   oval(h,0xadf545,.389*d,.061,.08,.033,.088,.036).rotation.z=-.81*d
  }
 }
 const mole=group(garden);
 const cocoa=0x834438;
 oval(mole,cocoa,0,.12,.19,.32,.322,.26);
 for(let d of [-1,1]){
  oval(mole,cocoa,d*.23,.32,.16,.101,.094,.062);
  oval(mole,0xffab84,d*.23,.32,.197,.071,.061,.044);
  oval(mole,dark,d*.139,.182,.41,.036,.049,.022,1);
  oval(mole,milk,d*.139-.007,.2,.432,.011);
  oval(mole,pink,d*.204,.117,.385,.049,.025,.014);
  oval(mole,0xffdf9d,d*.232,-.043,.367,.088,.063,.077);
  oval(mole,milk,d*.031,.003,.477,.027,.049,.015)
 }
 oval(mole,0xffdf9d,0,.072,.43,.139,.081,.049);
 oval(mole,0xff4e77,0,.106,.477,.073,.048,.043,1);
 // Static scenery stays behind the target. The large moving crown is the
 // signal to hit for a bonus, and is shown in every TV booth as well.
 const fence=group(garden);
 for(let i=-5;i<=5;i++){
  const x=i*.087;
  box(fence,0xce733b,x,.002,0,.071,.113,.032);
  box(fence,0xffc573,x,.038,.014,.071,.055,.029);
 }
 box(fence,0xffd394,0,.015,.028,.98,.031,.016);
 for(let i=0;i<4;i++){
  const x=[-.446,-.352,.352,.446][i];
  for(let k=0;k<3;k++){
   oval(fence,k===1?0x31ac4d:0xb4ec31,x+.02*(k-1),.005,.045,.024,.066,.021).rotation.z=(1-k)*.57
  }
  for(let k=0;k<5;k++)oval(fence,i%2?milk:0xff69a7,x+.024*sin(2*k*PI/5),.053+.024*cos(2*k*PI/5),.066,.017,.017,.009);
  oval(fence,0xffab12,x,.053,.08,.017)
 }
 fuse(fence,'moleFence');
 fuse(mole,'mole');
 const crown=group(mole,0,.41,.28);
 mesh(crown,cyl,0xffbe0b,0,0,0,.149,.079,.13);
 for(let i=-1;i<=1;i++){
  box(crown,0xffd218,i*.089,.046,.017,.088,.114,.091).rotation.z=.785;
  oval(crown,milk,i*.089,.118,.049,.024)
 }
 oval(crown,0x00fdea,0,.014,.13,.043);
 fuse(crown,'moleCrown');crown.name='bonus';
 for(const h of holes)fuse(h,'burrow');
 const contest=contestStage(scene),gallery=moleGallery(scene,mole);
 const depth=globalThis.PartyTapArt?.create(scene,arenaTools);
 let W,H;
 return function render(v){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(W!==w||H!==h||canvas.width!==Math.floor(w*renderer.getPixelRatio())){
   W=w;H=h;renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1300000/(w*h))));renderer.setSize(w,h,false);
   Object.assign(cam,{left:0,right:w,top:h,bottom:0});cam.updateProjectionMatrix()
  }
  const {game,t,active,lit,path,pos,age,miss,done,show,seat}=v;
  gallery(v);contest(v);
  if(game===29)crossing??=cloudCrossing(scene);
  crossing?.(v,w,h);
  depth?.(v,w,h,canvas.parentElement?.id==='raceSet'?canvas.previousElementSibling:null);
  if(v.booths||v.roster){
   garden.visible=ice.visible=run.visible=false;
   performers(v,w,h,0,0);
   renderer.render(scene,cam);return
  }
  const board=canvas.parentElement?.id==='raceSet'?canvas.previousElementSibling:null;
  const d=board?.offsetHeight||h*.48,top=board?h-board.offsetTop:d;
  performers(v,w,h,top-d,top);
  garden.visible=game===27;
  if(game===21){
   if(!flock.length)flock.push(...iceRink(ice));
   flock.forEach(({g:o,tile},i)=>{
    const move=i===active?1:0,size=Math.min(w,d)/3;
    const x=(i%3+.5)*w/3,y=top-(.746+Math.floor(i/3))*d/3;
    tile.scale.set(w/3,size,d/3);
    tile.rotation.x=.39;tile.position.set(x,y-.11*size,-.248*size);
    o.scale.setScalar(size*.923);
    o.position.set(x,y+move*size*(.167*Math.abs(sin(8*t))-.02),.075*size);
    o.rotation.set(.39,move*.62*sin(10*t),move*.41*sin(13*t))
   })
  }
  ice.visible=game===21;run.visible=game===15||game===26;
  if(run.visible){
   const build=game===15,u=Math.min(1,age/810),jump=build?0:sin(u*PI),size=Math.min(w,h);
   const x=build?.16+.68*v.phase:.23;
   run.userData.course??=raceCourse(run);
   for(const m of racers.values())m.root.visible=false;
   if(!racers.has(seat))racers.set(seat,puppet(run,seat,false));
   const p=racers.get(seat);p.root.visible=true;p.shade.visible=false;
   p.root.position.set(w*x,h*(.45+.154*jump+.018*(build?Math.max(0,1-age/150):0)),size*.2);
   p.root.scale.setScalar(size*(build?.135:.143));
   p.root.rotation.y=done?0:.7;p.animate(t,done?'dance':miss>=0&&age<440?'bonk':jump>.07?'laugh':'',Math.max(0,1-age/440),true);
   for(const [j,leg] of p.feet.entries())leg.rotation.x=sin(17*t+PI*j)*.75;
   run.userData.course(v,w,h,x,jump,size,p);
   cone.visible=!build;cone.scale.setScalar(size*.239);cone.rotation.x=.16;
   cone.position.set(w*(.23+v.phase*.65),h*.45,size*.166);
  }
  if(garden.visible){
   const size=Math.min(w,d)/3;
   fence.position.set(w/2,top,-w*.35);fence.scale.setScalar(w);
   crown.visible=!!v.gold;
   holes.forEach((g,i)=>{
    g.position.set((i%3+.5)*w/3,top-(.5+Math.floor(i/3))*d/3-size*.11,0);
    g.scale.setScalar(size)
   });
   mole.visible=active>=0;
   if(mole.visible){
    mole.position.copy(holes[active].position);
    const jump=miss<0?Math.min(1,age/120):1;
    mole.position.y+=size*(.023*sin(t*6)-.045*(1-jump));
    mole.scale.set(size,size*(.7+.3*jump+.15*sin(jump*PI)),size);
    mole.rotation.z=.09*sin(4*t)+.076*sin(t*12);
    mole.rotation.y=.31*sin(t*5);
    if(miss>=0&&age<470){
     const laugh=sin(age*.00668);
     mole.position.y+=.052*size* Math.abs(sin(age*.027))*laugh;
     mole.rotation.z+=.36*laugh*sin(age*.026)
    }
   }
  }
  renderer.render(scene,cam)
 }
}

// A translucent pool with a thick danger rim. Keep all markings proportional
// to the simulation edge as the board shrinks between launches.
function bubblePool(floor){
 const c=document.createElement('canvas');c.width=c.height=640;
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(245,170,15,320,320,320);
 grad.addColorStop(0,'#75f1ee');grad.addColorStop(.55,'#2dc7df');
 grad.addColorStop(.89,'#2078cd');grad.addColorStop(1,'#424ab3');
 ctx.fillStyle=grad;ctx.fillRect(0,0,640,640);
 ctx.lineCap='round';
 for(let j=0;j<92;j++){
  const a=2.4*j,r=27*Math.sqrt(j),x=320+r*cos(a),y=320+r*sin(a),size=4+10*(j%7)/7;
  ctx.strokeStyle='#c7fcff62';ctx.lineWidth=1.9;ctx.beginPath();
  ctx.arc(x,y,size,0,PI*2);ctx.stroke();
  ctx.strokeStyle='#ffffff90';ctx.lineWidth=2.8;ctx.beginPath();
  ctx.arc(x,y,size*.75,PI*1.1,PI*1.45);ctx.stroke()
 }
 for(let j=0;j<44;j++){
  ctx.beginPath();ctx.arc(320,320,304,2*PI*j/44,2*PI*(j+.75)/44);
  ctx.lineWidth=19;ctx.strokeStyle=j%2?'#ff678b':'#fff5cf';ctx.stroke()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 mesh(floor,new T.CircleGeometry(4.97,80),new T.MeshBasicMaterial({map}),0,.014,0).rotation.x=-PI/2
}

// Live arenas retain seat numbers after a departure. Hide that seat's
// model, props, label and shadow together. A Bubble Bump replay is the
// exception because the room still simulates a computer-controlled bubble.
function actorVisible(person,body,game){
 return !!person&&!body?.out&&(!(person.left||body?.left)||(game===1&&!!body))
}
// Each effect style uses one batch shared by the whole room.
// Derive hit bursts from the shared score timers, never from input prediction.
// Depth cues sit on the playing surface. Leave the HUD to the controller.
// The same mesh handles every direction marker, even with twelve drivers.
function stageSignals(parent,reduced,{place,shade,glow,wave,toy}){
 const shape=new T.Shape();
 shape.moveTo(-.24,-.16);
 for(const [x,z] of [[0,.005],[.24,-.16],[.24,.014],[0,.19],[-.24,.014]])shape.lineTo(x,z);
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false});
 geo.rotateX(PI/2);
 const marks=put(parent,new T.InstancedMesh(geo,mat(0xffffff,-1),64));
 marks.frustumCulled=false;
 const ink=new T.Color();
 const arrow=(x,z,angle,c,scale=1,y=.083)=>{
  if(marks.count>=64)return;
  marks.setColorAt(marks.count,ink.setHex(0x3c194e));
  place(marks,x,y,z,scale*1.22,1,scale*1.22,0,angle,0);
  marks.setColorAt(marks.count,ink.setHex(c));
  place(marks,x,y+.024,z,scale,.65,scale,0,angle,0)
 };
 // A serve advances the order immediately. Pin the flight to the old
 // destination, so the drink never appears to fly across the whole room.
 const flights=[];
 function delivery(w,g,p,i,now){
  const start=(g===0?p.bankedAt:p.flashUntil-.75);
  if(!(start<=now&&now<start+.47))return;
  if(g===4&&!p.flash?.startsWith('Delivered')||g===5&&!p.flash?.startsWith('Served'))return;
  let toss=flights[i];
  if(!toss||toss.born!==w.born||toss.g!==g||toss.start!==start){
   const goal=g===0?{x:p.x,z:-2.97}:g===5?w.items[(p.table<3?3:0)+(p.table+2)%3]:
    w.items.filter(q=>q.kind==='bell').reduce((a,b)=>!a||Math.abs(p.z-b.z)<Math.abs(p.z-a.z)?b:a,null);
   if(!goal)return;
   const type=g===4?'bag':g===0?'coin':w.sides?.[i]?'blueFizz':'drink';
   toss=flights[i]={g,start,born:w.born,type,x:p.x,z:p.z,ex:goal.x,ez:goal.z}
  }
  const u=(now-start)/.47,x=toss.x+(toss.ex-toss.x)*u,z=toss.z+(toss.ez-toss.z)*u;
  const h=(g===4?1.13:.73)*(1-u)+.52*u+.81*sin(u*PI);
  const size=Math.min(.89,(1-u)*3.5);
  if(g===0){
   // Three coins for the three-item payout, all fanning out from the
   // immutable impact point instead of flying across the play area.
   const arc=sin(u*PI);
   for(let j=-1;j<=1;j++)toy(toss.type,toss.x+j*(.16+u*.88),
     toss.z+(j===0?-.38:.08)*u,.77*size,.56+arc*(j===0?1.63:1.22),2*PI*u+j*.28);
   return
  }
  toy(toss.type,x,z,size,h,0);
  shade(x,z,.77*size,.58*size,.063)
 }
 let warning,beam;
 const wash=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity,side:T.DoubleSide});
 return (t,opts)=>{
  const {world:w,game:g,me,arenaState:data}=opts;
  marks.count=0;
  if(warning)warning.visible=false;
  if(beam)beam.visible=false;
  if(w&&data&&w.g>=0&&g<14){
   const now=w.t+Math.max(0,Math.min(.25,((opts.now??w.at)-w.at)/1000));
   if(!reduced&&toy&&(g===0||g===4||g===5))for(let i=0;i<w.b.length;i++){
    const p=w.b[i];
    if(!p.left&&!p.out)delivery(w,g,p,i,now)
   }
   if(g===0){
    // Show progress next to the driver. A restored pre-update cart can
    // already contain three items before its first simulation tick.
    for(const [i,p] of w.b.entries())if(!p.left&&(me<0||i===me)){
     const paid=now-p.bankedAt<.58;
     for(let j=0;j<3;j++){
      const x=p.x+.239*(j-1),z=p.z+.66;
      glow(0x341846,x,.152,z,.123,.055,.115);
      glow(paid?0x67ffbe:j<p.bag?0xffda28:0x9891bb,x,.188,z,.091,.053,.087)
     }
     if(p.bag>=3)arrow(p.x,p.z+.62,0,0xffee55,.92)
    }
   }else if(g===3){
    // Show the exact arc the blade will cover in the next half-second.
    // Follow the predicted blade rather than accumulating a local angle.
    if(!warning){
     const wedge=new T.RingGeometry(.34,3.77,52,1,0,.84);
     wedge.rotateX(PI/2);
     warning=mesh(parent,wedge,wash(0xe72846,.32),0,.078,0)
    }
    const a=w.sweep||0,lead=PartyCore.pizzaAngle(now+.53)-a;
    warning.visible=lead>.02;
    if(warning.visible){
     warning.rotation.y=-a;
     warning.geometry.setDrawRange(0,6*Math.min(52,Math.ceil(52*lead/.84)));
     for(let j=0;j<6;j++){
      const d=.77+.54*j;
      glow(0xfffcba,d*cos(a+lead),.091,d*sin(a+lead),.158,.013,.032,-a-lead)
     }
    }
   }else if(g===4){
    if(!w.sides&&w.items[6]){
     const m=w.items[6];
     shade(m.x,m.z,1.54,1.04);
     wave(0xff345c,m.x,.074,m.z,PartyCore.brawlRadius.monster);
     for(let j=1;j<=6;j++){
      const next=PartyCore.monsterAt(w.t+.132*j);
      glow(j%2?0xff2846:0xffed7b,next.x,.099,next.z,.126-.009*j,.036,.126-.009*j)
     }
    }
    if(!reduced&&toy)for(const [i,p] of w.b.entries()){
     const k=(now-p.stolenAt)/.42;
     if(!(k>=0&&k<1)||p.left)continue;
     const m=w.sides?w.b[w.lead]:w.items[6];
     if(m)toy('bag',p.x+(m.x-p.x)*k,p.z+(m.z-p.z)*k,.98-.65*k,1.09+.6*sin(PI*k),PI*k)
    }
    // One-way traffic from luggage to service bells. Keep clear of
    // the manager's catch circle and the returning porters.
    for(const z of [-2.65,0,2.65]){
     const p=reduced?0:.11*sin(t*5);
     arrow(-3.06+p,z,PI/2,0x72ffff,1.06);
     arrow(3.09+p,z,PI/2,0xffed54,1.06)
    }
   }else if(g===5){
    // Stack an order light by each requested bell. On the TV their
    // color identifies which side is heading there, including a split.
    const orders=new Map();
    for(let i=0;i<w.b.length;i++){
     const p=w.b[i],target=w.items[p.table];
     if(!target||p.left||p.out||!p.bag||me>=0&&me!==i)continue;
     const n=orders.get(p.table)||0;
     orders.set(p.table,n+1);
     const x=target.x-Math.sign(target.x)*.92;
     glow(teamPaint(w,i)??inks[i],x,.19+n*.16,target.z,.119,.074,.112);
     if(!n)arrow(x,target.z,Math.sign(target.x)*PI/2,0xffed54,.85)
    }
   }else if(g===7&&w.items[0]&&w.shot!==7){
    // Shear a light cone from the rail camera's actual lens into the
    // 1.75-unit scoring circle. Keep the base flat on the carpet.
    if(!beam){
     const cone=new T.CylinderGeometry(.088,1.75,1,40,1,true);
     cone.translate(0,.5,0);
     beam=mesh(parent,cone,wash(0xffed89,.083));
     beam.matrixAutoUpdate=false;beam.frustumCulled=false
    }
    const {x,z}=w.items[0],left=w.flash-now,u=Math.max(0,Math.min(1,left/1.24));
    beam.visible=true;
    beam.matrix.set(1,0,0,x, 0,1.38,0,.063, 0,-3.61-z,1,z, 0,0,0,1);
    beam.matrixWorldNeedsUpdate=true;
    beam.material.opacity=.062+.072*(1-u);
    if(u<1)wave(0xfffbcb,x,.105,z,.19+1.54*u)
   }else if(g===10&&w.lock){
    const f=w.items[0],a=w.lock,dx=a.x-f.x,dz=a.z-f.z,dist=Math.hypot(dx,dz);
    if(dist>1){
     // The old dotted centerline under-represented the vacuum's width.
     // Point a pair of moving edge markers along the incoming charge.
     const yaw=Math.atan2(dx,dz),u=now<a.launch?(now-a.start)/(a.launch-a.start):1;
     const walk=reduced?1:Math.min(1,Math.max(0,u)),range=.57+(dist-.7)*walk;
     for(const j of [-1,1])arrow(f.x+(dx*range+dz*.86*j)/dist,f.z+(dz*range-dx*.86*j)/dist,
      yaw,now<a.launch?0xffde45:0xff355f,1.04)
    }
   }else if(g===13){
    const gates=PartyCore.raceGates(w);
    // A raised double arrow immediately beyond each active gate
    // turns toward the next gate. It remains legible at a hairpin.
    const used=new Set();
    for(let i=0;i<w.b.length;i++){
     const p=w.b[i],j=p.next;
     if(p.left||p.out||p.finishMs!=null||p.toStripe||me>=0&&i!==me||used.has(j)||!gates[j])continue;
     used.add(j);
     const a=gates[j],b=gates[(j+1)%gates.length],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
     if(d<.9)continue;
     for(let k=0;k<2;k++){
      const u=(.5+k*.31+(reduced?0:.11*sin(t*5)))/d;
      arrow(a.x+dx*u,a.z+dz*u,Math.atan2(dx,dz),k?0xffdf21:0xffffff,.88,.088)
     }
    }
   }
  }
  marks.visible=!!marks.count;
  if(marks.visible){marks.instanceMatrix.needsUpdate=true;marks.instanceColor.needsUpdate=true}
 }
}
function actionEffects(parent,reduced,toy){
 const pose=new T.Object3D(),color=new T.Color();
 const puffs=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat(0xffffff,-1),216);
 const shades=new T.InstancedMesh(plane,shadowMat,72);
 const dazzles=new T.InstancedMesh(toyModel('bonkStar').children[0].geometry,mat(0xffffff,-1),96);
 const waves=new T.InstancedMesh(new T.TorusGeometry(1,.035,5,32),mat(0xffffff,-1),32);
 const pools=[puffs,shades,dazzles,waves];
 for(const batch of pools){batch.frustumCulled=false;parent.add(batch)}
 function place(batch,x,y,z,w,h,d,rx,ry,rz){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.set(w,h,d);pose.updateMatrix();
  batch.setMatrixAt(batch.count++,pose.matrix)
 }
 function glow(c,x,y,z,w,h=w,d=w,yaw=0,roll=0){
  if(puffs.count>=216||w<.004)return;
  puffs.setColorAt(puffs.count,color.setHex(c));
  place(puffs,x,y,z,w,h,d,0,yaw,roll)
 }
 function twinkle(c,x,y,z,size,roll){
  if(dazzles.count>=96||size<.015)return;
  dazzles.setColorAt(dazzles.count,color.setHex(c));
  place(dazzles,x,y,z,size,size,size,-.86,0,roll)
 }
 function wave(c,x,y,z,r){
  if(waves.count>=32||r<=.012)return;
  waves.setColorAt(waves.count,color.setHex(c));
  place(waves,x,y,z,r,r,r,PI/2,0,0)
 }
 function shade(x,z,w,h,y=.018){
  if(shades.count<72)place(shades,x,y,z,w,h,1,-PI/2,0,0)
 }
 const signals=stageSignals(parent,reduced,{place,shade,glow,wave,toy});
 return function effects(t,opts){
  const {world:w,arenaState:data}=opts,g=opts.game,clock=w?.t||0;
  puffs.count=shades.count=dazzles.count=waves.count=0;
  if(reduced)t=0;
  signals(t,opts);
  if(data&&w?.g!==-1){
   if(g===8&&w?.claw){
    // A shadow of each prong moves with its joint, opening wide while
    // aiming, closing exactly at the end of the shared drop.
    const p=data.b[w.lead],c=w.claw;
    if(p&&!p.left){
     const left=c.end-((opts.now??w.at)-w.born),drop=c.phase==='drop'?
      Math.min(1,Math.max(0,1-left/PartyCore.clawTiming.drop)):0;
     const progress=c.phase==='result'?Math.min(1,Math.max(0,1-left/PartyCore.clawTiming.result)):0;
     const lift=Math.min(1,progress*4,Math.max(0,(.72-progress)*4));
     const k=c.phase==='result'?Math.max(0,1-lift-.4*progress):drop*drop;
     const rad=.95-.48*k;
     shade(p.x,p.z,1.14+.54*k,1.06+.54*k,.054);
     for(let j=0;j<3;j++){
      const a=2*PI*j/3+PI/6+.14*sin(t*3),x=p.x+rad*cos(a),z=p.z-rad*sin(a);
      shade(x,z,.69+.18*k,.65+.18*k,.057);
      glow(k>.67?0xff285f:0xffd341,x,.071,z,.084,.031,.084)
     }
     if(progress>0&&progress<.24&&!c.skipped)wave(c.caught>=0?0xffde44:0x9effff,p.x,.097,p.z,
       c.radius*(.65+progress*1.43))
    }
   }
   if(w)for(const a of w.items){
    if(a.readyAt>clock)continue;
    if(g===9){
     const rock=a.kind==='rock',impact=rock?w.rocksAt:w.meteorAt;
     const dt=impact-(w.visualT??clock);
     const h=Math.sqrt(Math.max(0,Math.min(1,dt/Math.max(.001,impact-w.skyStart))));
     const color=rock?0xff3b7d:0xffdc34;
     if(dt>0){
      // The mesh is .25 + 1.61*h units above the pad, its cast grows
      // darker as it falls. A trail and contact ring mark the exact site.
      const r=(rock?1.39:1.43)-.72*h;
      shade(a.x,a.z,r,r,.079);
      if(h<.58)shade(a.x,a.z,r*.74,r*.74,.082);
      if(!reduced&&h>.08)for(let j=0;j<3;j++){
       const k=1-j*.29;
       glow(color,a.x,.69+1.61*h+.183*j,a.z,.074*k,.116*k,.074*k)
      }
     }else if(dt>-.37&&!reduced){
      const f=-dt/.37;
      wave(color,a.x,.084,a.z,(rock?PartyCore.rockRange:PartyCore.catchRange)*Math.sqrt(f));
      for(let j=0;j<5;j++){
       const a0=2*PI*j/5,r=.18+.76*f;
       twinkle(j%2?color:0xfffac8,a.x+r*cos(a0),.19+.46*sin(PI*f),a.z+r*sin(a0),
        (.79-.48*f)*(1-f),a0)
      }
     }
     continue
    }
    if(g===7)continue;
    const r=(a.size||1)*.99;
    shade(a.x,a.z,r,r*.81,g===3?.09:.016);
    if(a.kind==='roomba'){
     // Dust rolls toward the moving vacuum's leading edge.
     const angle=Math.atan2(a.dx||0,a.dz||0);
     if(w.lock){
      // A fixed target and dashed warning visibly turn into a solid charge.
      const q=w.lock,run=clock>=q.launch,dx=q.x-a.x,dz=q.z-a.z;
      const steps=Math.ceil(Math.hypot(dx,dz)/.38);
      const warning=run?0xff235c:0xff8422;
      for(let j=1;j<steps;j++){
       const x=a.x+j*dx/steps,z=a.z+j*dz/steps;
       glow(warning,x,.077,z,.097,.027,run?.26:.174,angle);
       glow(0xffffbd,x,.098,z,.043,.012,run?.21:.12,angle)
      }
      wave(warning,q.x,.064,q.z,.79);
      wave(0xffface,q.x,.071,q.z,run?.66:.66-.38*(clock-q.start)/(q.launch-q.start));
      for(const sign of [-1,1])glow(warning,q.x,.077,q.z,.071,.033,.36,sign*.79)
     }
     for(let j=0;j<6;j++){
      const u=(t*1.9+j/6)%1,b=angle+.5*sin(j*8),dist=.67+.78*(1-u);
      glow(0xffedbf,a.x+dist*sin(b),.12,a.z+dist*cos(b),.087*sin(u*PI))
     }
    }
    if(g===10&&a.kind==='roomba'&&w.bonkUntil>clock){
     const f=Math.min(1,(w.bonkUntil-clock)*2);
     for(let i=0;i<3;i++){
      const b=t*4+i*2*PI/3;
      twinkle(0xffdb34,a.x+.72*cos(b),.78,a.z+.72*sin(b),.92*f,b)
     }
    }
    if(a.kind==='star'||a.kind==='coin'){
     const r=.073+.052*cos(t*5+a.z);
     glow(0xfffecc,a.x+.31,.39,a.z-.26,r,.045,.034);
     glow(0xfffecc,a.x+.31,.39,a.z-.26,.033,.05,r)
    }
   }
   // The contact stays on the field while the player flies away. Reuse
   // the instanced stars and rings, including in a twelve-player scrum.
   if(w?.fx&&!reduced)for(const e of w.fx){
    if(e.kind!=='bump')continue;
    const u=((opts.now??w.at)-e.at)/480;
    if(u<0||u>=1)continue;
    const a=Math.atan2(e.dz,e.dx),r=.35+.75*Math.sqrt(u);
    wave(0xfff49b,e.x,.21,e.z,r*.82);
    for(let j=0;j<5;j++){
     const theta=a+2*PI*j/5,sz=(1-u)*(j===0?1.66:1.12);
     twinkle(j===0?0xffffff:j%2?0xffbb0b:0xff6193,e.x+r*cos(theta),
      .6+.66*sin(PI*u),e.z+r*sin(theta),sz,theta+u*3)
    }
   }
   for(let i=0;i<data.b.length;i++){
    const q=data.b[i],{x,z}=q;
    // Vertical scenes draw their own ground contact at each platform's height.
    if(PartyCore.festival.games[g]?.scenePose||!actorVisible(opts.people[i],q,g)||g===8&&i===w.lead)continue;
    const classicJump=q.air&&(g===3||g===6||g===10);
    const height=classicJump?sin(PI*Math.min(1,q.air/(g===6?.55:.8))):0;
    const r=classicJump?1.28-.41*height:q.air?1.04:g===13||g===0||g===1?1.59:1.25;
    const surface=g>=30&&g<=33?.148:g>=34?.086:g===3?.077:.022;
    shade(x+.044,z+.058,r*1.16,r*.94,surface);
    if(!q.air)shade(x,z,r*.83,r*.58,surface+.002);
    if(g===1){
     // Wake length depends on the replay's actual velocity. The V wakes
     // and rim hazard are never drawn during private aiming.
     const speed=Math.hypot(q.vx||0,q.vz||0);
     if(opts.phase==='run'&&speed>.015){
      const a=Math.atan2(q.vx,q.vz),length=Math.min(1.15,speed*6);
      if(!reduced)for(let j=0;j<3;j++)for(const side of [-1,1]){
       const r=.33+length*(j+1)*.28,s=side*(.308+r*.22);
       glow(j===0?0xf7ffff:0x96edff,x-r*sin(a)+s*cos(a),.057,z-r*cos(a)-s*sin(a),
        .052-j*.013,.026,.15*length,a-.25*side)
      }
      if(Math.hypot(x,z)>data.edge-.94&&(x*q.vx+z*q.vz)>0)
       wave(0xff4b73,x,.123,z,.655)
     }
     // Soap highlights follow the bubble, leaving the mascot's face clear.
     glow(0xf9ffff,x-.34,1.09,z-.18,.135,.064,.069,0,.56);
     glow(0xd4feff,x-.469,.942,z-.126,.05);
     glow(0xffcaef,x+.454,.927,z+.33,.057);
    }
    const team=teamPaint(w,i);
    if((g===4||team!=null)&&(q.guard>0||q.steady>0)){
     for(let j=0;j<5;j++){
      const a=t*4.5+PI*j*.4;
      glow(j%2?(team??0x50fffd):0xffffe4,x+.69*cos(a),.48+.1*cos(2*a),z+.69*sin(a),.071)
     }
    }
    if(g===0){
     // Sparks originate at the contacting bumper, fireworks at the third pickup.
     const impact=clock-q.bumpAt,bank=clock-q.bankedAt;
     if(impact>=0&&impact<.33&&!reduced){
      const k=impact/.33;
      twinkle(0xfff480,x-.52*q.bumpX,.62+.29*k,z-.52*q.bumpZ,1.17*(1-k),k*1.62)
     }
     if(bank>=0&&bank<.61){
      const u=bank/.61;
      for(let j=-2;j<=2;j++)
       twinkle(j%2?0xfff2a7:0xffba05,x+j*(.13+.36*u),.37+.9*sin(PI*u),z,.8*(1-u),u*5+j)
     }
    }
    if(q.guardUntil>clock&&q.shoveAt!=null){
     const life=Math.min(1,(q.guardUntil-clock)*4);
     wave(0x87fffe,x,surface+.056,z,.58+.085*life);
     for(let j=0;j<3;j++){
      const a=t*4+j*PI*2/3;
      glow(0xf1ffff,x+.65*cos(a),surface+.21,z+.65*sin(a),.076*life)
     }
    }
    if(g===6){
     if(q.brace>clock)wave(0x9dfdff,x,.126,z,.594);
     // A visible ground contact follows the squeaker from its tall
     // ready pose through the low spin. A ring marks only a real hit.
     const hammer=opts.mallets?.[i]?.mallet;
     if(hammer?.visible){
      const {x:dx,z:dz,h}=hammer.userData.cast;
      const size=Math.max(.42,1.13-.33*h);
      shade(x+dx,z+dz,size*1.14,size,.084);
      if(q.struck&&clock-q.swingAt<.31&&!reduced){
       const f=Math.min(1,Math.max(0,(clock-q.swingAt)/.31));
       wave(0xffffd2,x+dx,.104,z+dz,.31+f*.39)
      }
     }
    }
    if(g===9&&q.chompUntil>clock){
     const reach=PartyCore.chompRange,left=q.chompUntil-clock;
     wave(0x49fff4,x,.111,z,reach);
     if(!reduced)for(let j=0;j<9;j++){
      const a=j*2*PI/9+t,r=reach*(.83+.18*sin(13*left));
      glow(0xfffbdf,x+r*cos(a),.132,z+r*sin(a),.086,.104,.08)
     }
    }
    // Star catches, served drinks and stolen bags can all be spotted
    // from the couch. Use the existing three instanced effect batches.
    if(g===9&&q.flash==='+2'&&q.flashUntil>clock&&!reduced){
     const u=Math.max(0,Math.min(1,1-(q.flashUntil-clock)/.75));
     for(let k=0;k<4;k++){
      const a=k*PI/2+u*2.75;
      twinkle(k%2?0xffed50:0xfff7cc,x+.65*cos(a),.7+1.23*u,z+.47*sin(a),.86*(1-u),a)
     }
    }
    if(g===4&&q.bag&&!q.guard){
     wave(0xffd94a,x,.045,z,.59);
     if(!reduced)glow(0xffe764,x+.49*cos(t*5),.19,z+.49*sin(t*5),.093)
    }
    if((g===4||g===5)&&q.flashUntil>clock&&/^(Delivered|Served)/.test(q.flash)){
     const u=Math.min(1,Math.max(0,1-(q.flashUntil-clock)/.75));
     wave(0xffec74,x,.049,z,.64+(reduced?0:u*.57));
     if(!reduced)for(let k=-1;k<=1;k++)twinkle(k===0?0xffea2b:0xfffbdb,
       x+k*(.28+.59*u),.5+Math.sin(u*PI)*(k===0?1.52:1.18),z,1-u,u*4*k)
    }
    if(g===13&&q.slow){
     for(let j=0;j<3;j++){
      const a=t*8+j*PI*2/3;
      glow(0xffdf39,x+.46*cos(a),1.01,z+.21*sin(a),.109,.071,.103)
     }
    }
    if(g===5&&q.bag){
     const tint=q.boost?0x54ff91:0xffc848;
     wave(tint,x,.044,z,.65)
    }
    if(g===1&&q.combo>=2){
     const c=q.combo>=3?0xff7cca:0xffe82a;
     wave(c,x,.12,z,.732);
     for(let j=0;j<3;j++){
      const a=t*3+j*2*PI/3;
      twinkle(c,x+.76*sin(a),.56,z+.76*cos(a),.69,a)
     }
    }
    if((q.boost||g===13&&(q.draft||q.turbo))&&!reduced){
     const speed=Math.hypot(q.vx,q.vz),angle=Math.atan2(q.vx,q.vz);
     const draft=g===13&&q.draft&&!q.boost;
     if(g===13&&q.turbo)for(let j=0;j<4;j++){
      const u=(t*3+j*.25)%1,r=.68+1.05*u,a=angle+(j%2?1:-1)*.32;
      twinkle(j%2?0xfff036:0xff8cf9,x-r*sin(a),.21,z-r*cos(a),1-u,t*8)
     }
     if(speed>.35)for(let j=0;j<4;j++){
      const side=(j%2?1:-1)*(.23+.065*j),dist=.56+((t*2.6+j*.265)%1)*.78;
      glow(draft?0x54f8ff:j%3?0xfffae0:0xff9e24,x+side*cos(angle)-dist*sin(angle),.2,
       z-side*sin(angle)-dist*cos(angle),draft?.039:.066,.056,draft?.36:.25,angle)
     }
    }
    if((g===3||g===10)&&q.air&&PartyCore.chargedLanding(w,q)){
     // Anchor the gold landing circle to the feet, not the airborne head.
     // Keep the hit radius fixed while the inside dots converge.
     const radius=PartyCore.landingRadius;
     wave(0xffd32b,x,surface+.038,z,radius);
     if(!reduced)for(let j=0;j<6;j++){
      const a=j*PI/3,r=radius*(1-.36*Math.min(1,q.air/.6));
      glow(0xfffcdd,x+r*cos(a),surface+.078,z+r*sin(a),.066)
     }
    }
    if(q.safe>clock&&(g===3||g===9||g===10))for(let j=0;j<6;j++){
     const a=t*4+PI*j/3;
     glow(0xc5ffff,x+.55*cos(a),.35,z+.55*sin(a),.065)
    }
    if(reduced)continue;
    const elapsed=Math.max(0,((g===6?opts.now:w?.at)-(q.stamp??-Infinity))/1000);
    if((g===3||g===10)&&clock>=q.landAt&&clock-q.landAt<.39){
     const k=(clock-q.landAt)/.39,r=PartyCore.landingRadius*Math.sqrt(k);
     // Match the landing shockwave to the jumper's seat. The hazard
     // remains scarlet, even if the jumper and blade land together.
     const paint=g===3?inks[i]:0xfff1b5;
     wave(paint,x,.196,z,r);
     if(g===3&&k<.85)wave(0xfff7df,x,.178,z,.89*r);
     for(let n=0;n<9;n++){
      const a=n*PI*2/9;
      glow(n%2?(g===3?paint:0xff8b1b):0xffed78,x+r*cos(a),.25+.33*sin(k*PI),z+r*sin(a),.12*(1-k),.14*(1-k),.09)
     }
    }
    if(g===7&&q.pose&&elapsed<.41){
     const k=elapsed/.41,r=1.45*Math.sqrt(k);
     for(let n=0;n<6;n++){
      const a=n*PI/3;
      twinkle(n%2?0xff95cf:0xffffa8,x+r*cos(a),.37+.42*sin(k*PI),z+r*sin(a),1-k,a)
     }
    }
    if(g===4&&team!=null&&i===w.lead&&q.boost&&elapsed<.49){
     wave(0xffff9c,x,.084,z,PartyCore.bellReach(w)*Math.sqrt(elapsed/.49))
    }
    if(g===6&&q.wait>.11&&elapsed<.32)wave(0xffd8e4,x,.092,z,PartyCore.brawlRadius.hammer*Math.sqrt(elapsed/.32));
    const hit=q.hit||0,age=clock+.75-q.flashUntil;
    const reward=q.flash?.includes('+')&&age>=0&&age<.51;
    if(reward||hit>.05){
     const u=reward?age/.51:1-hit,spill=g===5&&!reward;
     for(let j=0;j<7;j++){
      const a=j*2*PI/7+i+.4*u,r=.38+.51*u,s=(.096+j%2*.04)*sin(PI*Math.sqrt(u));
      const c=reward?(j%2?0xffdd1c:0xfff9ce):spill?(j%2?0x1cbaff:0x70f9ff):j%2?0xff6a38:0xfff0c4;
      glow(c,x+r*cos(a),.4+sin(PI*u)*(.69+.26*cos(j)),z+r*sin(a),s,s*1.28,s*.77,0,-a)
     }
    }
    if(g===4||g===6||g===5&&team!=null){
     if(elapsed>=0&&elapsed<.34&&q.wait&&!(team!=null&&g===4&&i===w.lead)){
      const reach=team!=null?(g===4?PartyCore.brawlRadius.ding:PartyCore.brawlRadius.steady):g===4?1.8:PartyCore.brawlRadius.hammer;
      const u=elapsed/.34,r=reach*Math.sqrt(u);
      for(let j=0;j<12;j++){
       const a=j*PI/6+.2*u;
       const spray=g===5;
       glow(spray?(j%2?team:0xffffff):g===4?0xfffcba:0xffbdeb,x+r*cos(a),
        .22+(spray?.27*sin(PI*u):0),z+r*sin(a),(spray?.115:.067)*(1-u),spray?.091:.045,.137,-a)
      }
     }
    }
   }
  }
  for(const batch of pools){
   batch.visible=batch.count>0;
   if(batch.visible){batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true}
  }
 }
}

// Bleachers appear only in unused widescreen margins. The jelly spectators
// share two draw calls and cheer in a wave when someone scores.
function grandstand(scene,mini){
 const stage=group(scene),terraces=[];
 const palette=[0xffc637,0xfa5079,0x53e8db,0x9ca0ff,0xf88ce3];
 const fan=toyModel('fan').children[0],hand=new T.SphereGeometry(1,6,4);
 const bodies=new T.InstancedMesh(fan.geometry,fan.material,24);
 const paws=new T.InstancedMesh(hand,mat(0xffffff,1),48);
 stage.add(bodies,paws);
 const matrix=new T.Object3D(),color=new T.Color();
 for(const batch of [bodies,paws])batch.frustumCulled=false;
 // Two aisles on each side leave a clear view of the rails, including the
 // hazard tracks that reach all the way to the back of the playfield.
 for(const sign of [-1,1]){
  const bank=group(stage);
  for(let row=0;row<2;row++){
   const x=sign*row*1.02;
   const s=group(bank,x,.38*row-.46,0);
   terraces.push({sign,row,bank,s});
   const rails=group(s);
   for(const [y,r,h,c] of [[-.25,.47,.29,0x431775],[-.09,.471,.05,sign>0?0x20d9ff:0xff5399],[-.031,.46,.076,0x6639a8]]){
    box(rails,c,0,y,0,r*2,h,5.58);
    for(const side of [-1,1])mesh(rails,cyl,c,0,y,side*2.79,r,h,r)
   }
   for(let i=-5;i<=5;i++)oval(rails,mat(0xffed9e,-1),-sign*.446,-.15,i*.524,.045,.049,.055);
   batchParts(rails)
  }
 }
 let score=null,cheer=-10,prior;
 const stamp=(batch,x,y,z,sx,sy,sz,tilt,lean,roll,c)=>{
  const n=batch.count++;
  matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);
  matrix.rotation.set(tilt,lean,roll,'YXZ');matrix.updateMatrix();
  batch.setMatrixAt(n,matrix.matrix);batch.setColorAt(n,color.setHex(c))
 };
 return (t,available,data,kind)=>{
  stage.visible=!!data&&available>=1.48;
  if(!stage.visible)return;
  if(mini)t=0;
  const rows=available>=2.61?2:1;
  let sum=0;
  for(const p of data.b)sum+=kind===13?p.laps||0:p.score||0;
  if(prior===kind&&sum>score&&t-cheer>.98)cheer=t;
  prior=kind;score=sum;
  const offset=5.53+Math.min(1.53,(available-(rows-1))* .44);
  bodies.count=paws.count=0;
  for(const {bank,s,row,sign} of terraces){
   s.visible=row<rows;
   if(!s.visible)continue;
   bank.position.x=sign*offset;
   for(let j=0;j<6;j++){
    const k=(j+row*2+(sign>0?1:0))%5;
    const a=(t-cheer)-j*.087-row*.055;
    const wave=a>0&&a<.62?sin(a*PI/.62):0;
    const pulse=sin(t*4.2+1.23*j+row);
    const x=bank.position.x+s.position.x,y=s.position.y+.055+.28*wave+.022*pulse;
    const z=(j-2.5)*1.02+(row?.12:-.12);
    const yaw=-sign*.57;
    stamp(bodies,x,y,z,.91-.04*wave,.92+.13*wave+.046*pulse,.91,-.72,yaw,.074*pulse,palette[k]);
    for(const side of [-1,1]){
     const r=side*(.31+.03*wave);
     stamp(paws,x+r*cos(yaw),y+.39+.22*wave+.061*side*pulse,z-r*sin(yaw)-.19*wave,
      .091,.126,.096,-.58,0,side*.68,palette[k])
    }
   }
  }
  for(const batch of [bodies,paws])batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
 }
}

// The lobby pedestal and the winner's stage share a chase of marquee bulbs.
function footlights(lounge){
 const lamps=new T.InstancedMesh(sphere,mat(0xffffff,-1),64);
 lamps.frustumCulled=false;lounge.add(lamps);
 const pose=new T.Object3D(),paint=new T.Color();
 return (disc,t,finish)=>{
  for(let i=0;i<64;i++){
   const a=i*PI/32,pulse=Math.floor(t*(finish?14:6)+i)%8;
   pose.position.set(5.137*disc.scale.x*sin(a),disc.position.y-.411,5.137*disc.scale.z*cos(a));
   const size=pulse===0?.079:.054;
   pose.scale.setScalar(size);pose.updateMatrix();
   lamps.setMatrixAt(i,pose.matrix);
   lamps.setColorAt(i,paint.setHex(pulse<2?0xffffff:finish?0xffd34d:i%2?0x7afaff:0xff87cc))
  }
  lamps.instanceMatrix.needsUpdate=lamps.instanceColor.needsUpdate=true
 }
}

function create(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),ortho=new T.OrthographicCamera(-5,5,3,-3,.1,90);
 const lens=new T.PerspectiveCamera(30,1,.1,100);
 let cam=ortho,distance=22;
 scene.add(new T.HemisphereLight(0xfff3ff,0xffceea,1.28));
 for(let [color,intensity,x,y,z] of [[0xffefd2,1.97,-4,7,4],[0x93eaff,.79,4,2,2],[0xff91dd,3.66,1,3,-3]]){
  put(scene,new T.DirectionalLight(color,intensity),x,y,z)
 }
 const lounge=group(scene),arena=group(scene);
 const studio=globalThis.PartyStudio?.create(scene,arenaTools);
 function podium(g,r){
  mesh(g,cyl,0x500f99,0,-.34,0,r,.64,r,1);
  mesh(g,cyl,0x1fbab7,0,-.072,0,r,.139,r,1);
  ring(g,mat(0xe1ffff,-1),0,-.016,0,r,.035);
  ring(g,mat(0xff45bf,-1),0,-.205,0,r,.102);
  ring(g,mat(0xffedff,-1),0,-.199,0,r+.094,.023);
  ring(g,0x9efcff,0,.001,0,r*.91,.018);
 }
 const disc=group(lounge);podium(disc,5.14);
 const tiers=[group(lounge),group(lounge)];tiers.forEach(b=>podium(b,2.57));
 const ringFloor=group(arena);podium(ringFloor,5);
 const store=group(arena);box(store,0x1186ad,0,-.29,0,10.65,.55,8.25,1);
 for(let x=-5;x<=5;x++)for(let z=-4;z<=4;z++)box(store,(x+z)%2?0x1ea8ba:0x24b4c3,x*.95,-.04,z*.904,.937,.08,.89);
 for(let j of [-1,1]){
  box(store,0xfc168d,5.25*j,.14,0,.18,.35,8.39,1);
  box(store,0xff6ac9,0,.14,4.11*j,10.67,.35,.16,1);
  box(store,milk,5.25*j,.33,0,.084,.025,8.2);box(store,milk,0,.33,4.11*j,10.49,.025,.078);
 }
 const prizes=[];
 for(let n=0;n<13;n++){
  const p=group(store);prizes.push(p);shadow(p,.79,.55);
  const apple=group(p);oval(apple,0xec164d,0,0,0,.22,.213,.22,1);oval(apple,0x59b913,.08,.245,0,.127,.056,.066).rotation.z=.53;
  const gold=group(p);mesh(gold,cyl,0xffba08,0,0,0,.254,.15,.254,1).rotation.x=PI/2;ring(gold,0xfffc70,0,0,.079,.202,.032,false);box(gold,milk,0,0,.09,.056,.24,.024);
 }
 const plaza=buildPlaza(scene),sets=buildArena(scene),toys=group(scene);
 let machine;
 const shelf=new Map();
 const toy=(k,x,z,m=1,y=0,turn=0)=>{
  if(!shelf.has(k))shelf.set(k,[]);
  const list=shelf.get(k);let model=list.find(o=>!o.visible);
  if(!model){model=toyModel(k);toys.add(model);list.push(model)}
  model.visible=true;model.position.set(x,y,z);model.scale.setScalar(m);model.rotation.y=turn;return model
 };
 const karts=[];
 const pool=Array.from({length:12},(_,i)=>{
  const base=group(scene),avatar=group(base),vehicle=cart(base,i),cast=shadow(base,1.42,1.11);
  const ball=oval(base,new T.MeshPhongMaterial({color:inks[i],transparent:true,opacity:.24,depthWrite:false,specular:0xffffff,shininess:34}),0,.586,0,.645);
  const halo=ring(base,mat(inks[i],-1),0,.035,0,.571,.048);
  const point=mesh(base,new T.ConeGeometry(.155,.325,6),mat(inks[i],-1),0,1.84,0);point.rotation.z=PI;
  return {base,avatar,vehicle,ball,point,halo,cast,models:{}}
 });
 const tokens=Array.from({length:12},(_,i)=>{const b=document.createElement('span');b.className='tag';b.style.borderColor='#'+inks[i].toString(16).padStart(6,'0');document.querySelector('#labels').append(b);return b});
 const zz=document.createElement('span');zz.className='zz';zz.textContent='z Z';document.querySelector('#labels').append(zz);
 let tier=0,slow=0,frames=0,previousFrame=0,stalls=0;
 let shot=-1,seats=0,preview=false,controller=false,dense=false,pitch=1.033,game=false,closeStage=false,pizza=false,festival=false,unit=1,w=0,h=0,portrait=false,cast=[],viewH,viewW;
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
  portrait=w/h<.89;
  const budget=game?[1400000,970000,680000,360000][tier]:1540000;
  renderer.setPixelRatio(Math.min(game?[1.8,1.45,1.15,1][tier]:1.8,devicePixelRatio,Math.sqrt(budget/(w*h))));
  renderer.setSize(w,h,false);
  viewH=closeStage?Math.max(7.99,10.77*h/w):festival?Math.max(8.72,10.65*h/w):pizza?Math.max(8.6,8.98*h/w):game?Math.max(9.9,10.65*h/w):portrait?Math.max(8,5.31*h/w):Math.max(5.8,9.76*h/w);
  // Show the tops of the flags and a strip of sky beyond every edge.
  const inPlaza=game&&shot===-1;
  if(inPlaza)viewH=Math.max(10.6,11.55*h/w);
  viewW=viewH*w/h;
  cam=ortho;distance=22;
  Object.assign(cam,{left:-viewW/2,right:viewW/2,top:viewH/2,bottom:-viewH/2});
  let a=closeStage?.863:festival&&w>1.25*h?.975:game?1.033:portrait?.225:.195;
  let y=closeStage?.393:inPlaza?.90:game?0:portrait?1.36:1.06;
  if(game&&shot>=0&&globalThis.PartyDirector){
   const split=shot===44&&controller&&matchMedia('(min-aspect-ratio:1001/1000)').matches;
   const f=PartyDirector.frame(shot,w,h,controller,preview,dense,split,seats,true,mini);
   a=f.pitch;y=f.lift;
   viewH=f.height;viewW=viewH*w/h;
   if(shot===48||shot===50){
    // Give side-by-side lanes the full width on TV. Keep portrait players
    // at their natural aspect so arrows stay under the joystick direction.
    if(w/h>1.36)viewW/=Math.min(1.32,viewW/10.95);
   }
   if(f.perspective){
    cam=lens;distance=f.distance;
    cam.fov=360/PI*Math.atan(viewH/(2*distance));
    cam.setViewOffset(w,h,0,(.5-f.center)*h,w,h)
   }else Object.assign(cam,{left:-viewW/2,right:viewW/2,top:viewH*f.center,bottom:viewH*(f.center-1)})
  }
  pitch=a;
  cam.zoom=1;cam.position.set(0,y+distance*sin(a),distance*cos(a));cam.lookAt(0,y,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  unit=w/viewW;
 }
 const xyz=new V();
 // Keep names on the board. If two actors cross, stagger the second label
 // below the first. No synchronous DOM measurements during the frame.
 const placed=[];
 function label(el,obj,offset=0,avoid=false,cookieSeat){
  obj.getWorldPosition(xyz);xyz.y+=offset;xyz.project(cam);
  let x=(xyz.x+1)*w/2,y=(1-xyz.y)*h/2;
  const font=Math.max(13,Math.min(22,w*.0117)),step=font+12;
  const half=Math.min(w*.126,9+el.textContent.length*font*.32);
  x=Math.min(w-half,Math.max(half,x));
  y=Math.min(h-step*.52,Math.max(step*.52,y));
  if(avoid){
   const clear=py=>py>step*.48&&py<h-step*.48&&!placed.some(b=>Math.abs(b.x-x)<b.half+half+3&&Math.abs(b.y-py)<step*.93);
   if(!clear(y)){
    // Limit separation so a tag stays associated with its character.
    if(clear(y+step))y+=step;
    else if(clear(y-step*.94))y-=step*.94;
    else{
     const x0=x,y0=y;
     const offset=Math.min(half*2+4,w*.15);
     for(const [dx,dy] of [[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1],[0,2],[0,-2]]){
      x=Math.max(half,Math.min(w-half,x0+dx*offset));
      if(clear(y0+dy*step)){y=y0+dy*step;break}
      x=x0
     }
    }
   }
   placed.push({x,y,half,cookieSeat})
  }
  el.style.transform='translate(-50%,-50%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
 }
 const mini=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lights=footlights(lounge);
 let pan;
 function plazaShot(gap,wld,opts,me){
  const p=opts.arenaState.b[me];
  const target=PartyDirector.island(w,h,p,me<0||opts.screenOn,opts.voting,wld.parade,mini);
  if(!pan||gap>.45||mini||wld.parade?.locked)pan=target;
  else{
   const follow=1-Math.exp(-Math.max(0,gap)*(opts.voting||wld.parade?8:4.9));
   for(const key in target)pan[key]+=(target[key]-pan[key])*follow
  }
  cam=lens;
  pitch=pan.pitch;distance=pan.distance;
  viewH=pan.height;viewW=viewH*w/h;unit=w/viewW;
  if(cam.view?.enabled)cam.clearViewOffset();
  cam.aspect=w/h;cam.zoom=1;cam.fov=360/PI*Math.atan(viewH/(2*distance));
  cam.position.set(pan.x,pan.y+distance*sin(pitch),pan.z+distance*cos(pitch));
  cam.lookAt(pan.x,pan.y,pan.z);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 let effects,cheerSquad,spot,spotting=false;
 function frame(t,opts){
  // Each registered Spotlight view shares this WebGL context.
  if(globalThis.Spot?.handles(opts.world?.g)){
   spot??=Spot.create(renderer,canvas,{T,puppet,inks,tokens,arenaTools,toyModel,buildArena,crane,kart,cart,mallet,animateCart,animateMallet,actionEffects});
   spotting=true;zz.hidden=true;placed.length=0;spot.frame(t,opts);return
  }
  if(spotting){spotting=false;spot.leave();resize()}
  for(const car of karts)if(car)car.visible=false;
  const {people,arenaState:data,me,focus,phase}=opts;
  // Lower the 3D pixel cost only after sustained missed frames. Controls
  // and text stay at native resolution; a single loading stall is ignored.
  const pizzaView=opts.world?.g===3,arenaView=!!opts.world?.play;
  const brawl=opts.world?.g===0||opts.world?.g===6;
  let resizeNeeded=brawl!==closeStage||arenaView!==festival||pizzaView!==pizza||!!data!==game||canvas.clientWidth!==w||canvas.clientHeight!==h;
  const next=data?(opts.world?.g??opts.game):-1;
  if(duel?.visible){duel.visible=false;resizeNeeded=true}
  const cameraSeats=opts.rehearsalSeats??people.length;
  const crowded=opts.crowded??cameraSeats>7;
  if(shot!==next||preview!==!!opts.preview||controller!==(me>=0)||seats!==cameraSeats||dense!==crowded){
   shot=next;seats=cameraSeats;preview=!!opts.preview;controller=me>=0;dense=crowded;resizeNeeded=true
  }
  const gap=t-previousFrame;previousFrame=t;
  // Sustained severe stalls used to fall outside the sampling range.
  // Keep the HUD and touch geometry at native size on slow TV browsers.
  stalls=data&&game&&gap>.08?stalls+1:0;
  if(stalls>=5&&tier<3){tier=Math.min(3,tier+2);resizeNeeded=true;stalls=0}
  if(data&&game&&gap>0&&gap<.15){
   frames++;if(gap>.025)slow++;
   if(frames===60){
    if(slow>=20&&tier<2){tier++;resizeNeeded=true}
    slow=frames=0
   }
  }
  if(!data)tier=slow=frames=0;
  if(resizeNeeded){closeStage=brawl;game=!!data;pizza=pizzaView;festival=arenaView;resize()}
  if(!w||!h)return;
  const n=people.length,cols=portrait?(n>8?4:n>4?3:2):n>8?6:n>5?4:Math.max(n,1),rows=Math.ceil(n/cols);
  const scale=game?1:portrait?Math.min(1.04,2.04/cols,2.13/rows,viewH*.213/rows*2):Math.min(1.02,4.16/cols,1.22/rows);
  const wld=opts.world,kind=wld?.g;
  const plazaOn=kind===-1;
  if(resizeNeeded)pan=null;
  if(plazaOn&&globalThis.PartyDirector?.island)plazaShot(gap,wld,opts,me);
  else pan=null;
  if((kind===48||kind===50||kind===41)&&portrait&&me>=0&&!preview){
   // Follow the lane center, never a bouncing character or an opponent.
   // Keep the horizon parallel and the touch directions consistent.
   cam.position.x=globalThis.PartyDirector?.laneCenter?.(wld,me,viewW)??0;
   cam.updateMatrixWorld()
  }
  if(kind>=52&&kind<=61&&globalThis.PartyDirector?.follow){
   cam.position.x=portrait&&me>=0&&!preview?PartyDirector.follow(wld,me,viewW):0;
   cam.updateMatrixWorld()
  }
  const grab=kind===8&&actorVisible(people[wld.lead],data.b[wld.lead],kind)&&wld.claw;
  if(grab&&!machine)machine=crane(scene);
  if(machine)machine.root.visible=!!grab;
  let lift=0,reach=0;
  if(grab){
   const claw=data.b[wld.lead],left=Math.max(0,grab.end-(opts.now-wld.born));
   const drop=grab.phase==='drop'?Math.max(0,1-left/PartyCore.clawTiming.drop):0;
   const progress=grab.phase==='result'?Math.max(0,1-left/PartyCore.clawTiming.result):0;
   lift=Math.max(0,Math.min(1,progress*4,(.72-progress)*4));
   reach=Math.max(0,Math.min(1,progress*7,(.72-progress)*7));
   const fakeAge=(opts.now-wld.born)*.001-grab.feintAt;
   const fake=grab.phase==='aim'&&fakeAge>0&&fakeAge<.6?Math.sin(Math.PI*fakeAge/.6):0;
   const height=grab.phase==='result'?1.21+lift*1.72+Math.min(2.11,Math.max(0,progress-.65)*12):
     3.32-2.11*drop*drop-.94*fake+.07*sin(t*4);
   machine.pose(claw.x,claw.z,height,grab.phase==='result'?Math.min(1,Math.max(0,(.72-progress)*5)):drop*.68,t)
  }
  // Later ballots can follow a game directly, with no lobby frame
  // between them. Reset the doors and their tally burst on departure.
  if(!plazaOn&&plaza.root.visible)plaza.animate(t,false);
  arena.visible=game&&!wld;lounge.visible=!game;plaza.root.visible=plazaOn;sets.root.visible=!!wld&&kind!==-1;
  for(const list of shelf.values())for(const o of list)o.visible=false;
  if(plazaOn)plaza.animate(t,!!opts.voting,opts.votes,wld.fx.map(e=>{
   const body=data.b[e.by],follow=body&&(e.kind==='dance'||e.kind==='punch');
   return {...e,x:follow?body.x:e.x,z:follow?body.z:e.z,age:(opts.now-e.at)*.001}
  }).filter(e=>e.age>=0&&e.age<1),data.b,wld.parade);
  if(sets.root.visible){
   sets.show(kind,t,wld,me);
   for(const a of wld.items)if(!(a.readyAt>wld.t)||a.spillAt!=null){
    if(globalThis.PartyScenery&&(kind===10&&a.kind==='roomba'||kind===9||kind===7||kind===5||kind===4&&a.kind!=='cartwheel'))continue;
    const turn=a.kind==='coin'?t*3:a.kind==='roomba'?Math.atan2(a.dx||0,a.dz||0):0;
    const o=toy(kind===6?'prizeStar':a.kind,a.x,a.z,(a.size||1)*(kind===6?.904:1),(kind===3?.28:kind===6?.258:.073)+.046*sin(t*4+a.x),turn);
    if(a.kind==='cartwheel'){
     const bite=wld.b.some(p=>wld.t-p.stolenAt<.36);
     o.position.y=.59+(mini?0:.082*Math.abs(sin(t*9)));
     o.rotation.z=mini?0:.091*sin(t*9);
     if(bite&&!mini)o.scale.multiplyScalar(1.14)
    }
    if(a.kind==='sock')o.rotation.z=0;
    if(a.spillAt!=null&&!mini){
     const f=Math.min(1,((wld.visualT??wld.t)-a.spillAt)/(a.readyAt-a.spillAt));
     o.position.x+=((a.fromX??wld.items[0].x)-a.x)*(1-f);
     o.position.z+=((a.fromZ??wld.items[0].z)-a.z)*(1-f);
     const flip=a.dropped&&a.x<a.fromX?-1:1;
     o.position.y+=1.38*sin(PI*f);
     o.rotation.z=flip*PI*2*f;
     if(a.dropped){
      // Tumble about both axes, returning to a level pickup exactly
      // when the server opens the catch window.
      o.rotation.y=flip*.76*sin(PI*2*f);o.scale.multiplyScalar(1+.30*sin(PI*f))
     }
    }
    if(a.kind==='roomba')o.rotation.x=wld.lock&&wld.t<wld.lock.launch&&!mini?-.095*Math.abs(sin(t*23)):0
   }
  }
  const spacing=2.25*scale;
  const depth=portrait?2.42*scale:2.5*scale;
  const floor=portrait?1.3-(rows-1)*depth*.5-scale:1.02-(rows-1)*depth*.5-scale;
  disc.position.y=floor;disc.scale.set(portrait?.545:1,1,portrait?.62:.91);
  if(lounge.visible)lights(disc,mini?0:t,phase==='done'||phase==='break');
  const space=kind===-1&&!globalThis.PartyDirector?.island?viewW/2-5.47:0;
  if(game&&space>=1.48)cheerSquad??=grandstand(scene,mini);
  if(cheerSquad)cheerSquad(t,space,data,kind);
  tiers.forEach((b,j)=>{b.visible=rows>j+1;b.position.set(0,floor+(j+1)*depth-.047,-(j+1)*1.48);b.scale.set(portrait?1.04:2.05,.31,.33)});
  if(game&&!wld){
   ringFloor.visible=!!opts.game;store.visible=!opts.game;
   if(opts.game===1&&!ringFloor.userData.pool){
    bubblePool(ringFloor);ringFloor.userData.pool=true;
    ringFloor.userData.cues=globalThis.PartySets?.(ringFloor,1,arenaTools)
   }
   ringFloor.scale.set(data.edge/5,1,data.edge/5);
   if(opts.game===1)ringFloor.userData.cues?.(data,t,me);
   if(opts.game===1)globalThis.PartyBubble?.art(ringFloor,arenaTools,data,t);
   prizes.forEach((p,j)=>{
    const f=data.f[j];p.visible=!!f;if(!f)return;
    p.position.set(f.x,0,f.z);
    p.children[1].visible=f.worth===1;p.children[2].visible=f.worth===3;
    const b=p.children[f.worth===1?1:2];b.position.y=.37+.092*sin(t*4+j);b.rotation.y=f.worth===1?t*2:.51*sin(t*5+j);b.rotation.x=-.55
   })
  }
  if(!zz.hidden)zz.hidden=true;
  placed.length=0;
  let cycle=t%9,attract=!game&&n===4&&opts.showcase&&!mini;
  for(let i=0;i<pool.length;i++){
   const {base,avatar,models,vehicle,ball,point,halo}=pool[i],el=tokens[i],p=people[i];
   const body=data?.b[i];base.visible=actorVisible(p,body,opts.game);
   // A side view uses a vertical playing surface. Its on-screen depth
   // orders the puppets only. Never feed view coordinates into simulation.
   const view=base.visible&&wld?.play?PartyCore.festival.games[kind]?.scenePose?.(wld,body,i,me):null;
   if(view?.hidden)base.visible=false;
   // Let the costumes identify rivals on a crowded phone. Keep the player's
   // marker and important signals (bag, boss, steal, spill) above the arena.
   const localRace=game&&me>=0&&!plazaOn;
   // The photo print and private feedback already show the result. Keep the
   // other eleven labels away from the next target on a small screen.
   // The manager wears a cap and each bag is visible in the scene.
   // Repeating every delivery and shield can hide the local runner.
   const hotelCrowd=kind===4&&localRace&&n>6&&i!==me;
   const photoCrowd=kind===7&&i!==me&&(me>=0||body?.tag==='Missed!');
   const falling=plazaOn&&body?.fall>0,landing=plazaOn&&body?.shield>0;
   const hide=kind===48||localRace&&portrait&&i!==me&&(kind===50||kind===41)&&Math.abs((body?.x??0)-cam.position.x)>viewW*.42||view&&(kind===46||view.grouped||localRace&&i!==me||kind===47&&!!body.tripped)||plazaOn&&!!body?.pull||kind===44||falling||kind===13&&!!globalThis.PartyKarts||photoCrowd||hotelCrowd||!base.visible||!opts.labels||
    localRace&&i!==me&&(!body?.tag||n>6&&kind!==4&&kind!==5&&kind!==24)||kind===21||(kind===8&&i===wld.lead);
   if(el.hidden!==hide)el.hidden=hide;
   if(!base.visible)continue;
   const k=p.char;
   if(!models[k]){
    // Each costume has a single owner in a full room. Reuse it after a swap.
    const prev=pool.find(a=>a.models[k]&&a!==pool[i]&&people[pool.indexOf(a)]?.char!==k);
    if(prev){models[k]=prev.models[k];delete prev.models[k];avatar.add(models[k].root)}
    else models[k]=puppet(avatar,k,i<4)
   }
   const m=models[k];Object.values(models).forEach(v=>v.root.visible=m===v);
   const pos=attract&&portrait?[0,2,3,1][i]:i;const row=Math.floor(pos/cols),count=Math.min(n-row*cols,cols);
   let x=(pos%cols-(count-1)/2)*spacing,y=floor+(rows-1-row)*depth,z=-(rows-1-row)*1.48;
   let mood='',amount=0;
   if(attract){
    if(i===1&&cycle<4.5){mood='poke';amount=Math.min(1,cycle*3,.75+.25*sin(t*6));x+=amount*.115}
    if(i===2&&cycle<4.5){mood='sleep';zz.hidden=false}
    if((i===0||i===2)&&cycle>=4.5&&cycle<5.37){mood='jump';amount=(cycle-4.5)/.87}
    if(i===3||i===1&&cycle>4.6)mood='laugh'
   }else if(!game&&i===3)mood='laugh';
   const elapsed=opts.now-(p.stamp||0);
   if(elapsed>=0&&elapsed<1420&&!mini){mood=['','jump','spin','dance'][p.emote];amount=elapsed/1420}
   if(!mini&&phase==='done'&&opts.winners?.includes(i)){
    const encore=(t+i*.16)%3.8;
    mood=encore<.76?'jump':'dance';amount=encore/.76
   }
   if(phase==='reveal'&&p.earned>0)mood='laugh';
   if(wld&&body){
    if(plazaOn){
     const age=k=>opts.now-(body.moves?.[k]??(body.action===k?body.stamp:-Infinity));
     const active=(k,d)=>age(k)>=0&&age(k)<d;
     if(active('punch',365)){mood='poke';amount=sin(PI*age('punch')/365)}
     else if(active('dance',1000))mood='dance';
     else if(active('fart',700))mood='laugh'
    }
    if(body.pose)mood=kind===7?'pose':'dance';
    if(kind===8&&grab&&i!==wld.lead&&grab.phase==='aim'){
     if(body.started===false)mood='sleep';
     else if(!mini&&wld.t-body.awakeAt<.53)mood='dance'
    }
    if(kind===9&&body.chompUntil>wld.t&&!mini){
     mood='poke';amount=Math.abs(sin(PI*(body.chompUntil-wld.t)/.36))
    }
    if(wld.play){
     const since=(opts.now-(body.stamp??0))*.001;
     if(body.dizzy||body.squash){mood='spin';amount=Math.min(1,(body.dizzy||body.squash)*1.7)}
     else if(kind===31&&body.pose)mood='dance';
     else if(body.flashUntil>wld.t&&body.flash?.includes('+'))mood='laugh';
     else if(!body.air&&since>=0&&since<.32&&!body.pose){mood='poke';amount=sin(PI*since/.32)}
    }
   }
   if(!mini&&body&&!body.out){
    if(falling){mood='bonk';amount=.95}
    else if(body.hit>.07&&!body.dizzy){mood='bonk';amount=body.hit}
    else if(!mood&&wld&&body.flashUntil>wld.t&&body.flash?.includes('+'))mood='laugh';
    else if(!mood&&body.combo>=2)mood='dance';
    if(grab&&grab.caught===i&&lift>0){mood='bonk';amount=.8*lift}
   }
   m.animate(mini?1.24:t+i*.21,mood,amount,!mini&&!!wld&&kind!==13&&kind!==0&&Math.hypot(body.vx,body.vz)>.12);
   if(game&&kind===6&&!pool[i].mallet)pool[i].mallet=mallet(base,i);
   if(pool[i].mallet)pool[i].mallet.visible=game&&kind===6;
   if(kind===13){
    // Practice puts the driver in seat zero. Keep their actual paint
    // and exchange the other seat's kart so every color stays unique.
    const seat=opts.practiceSeat??0,slot=i===0?seat:i===seat?0:i;
    const car=karts[slot]??=kart(base,slot);
    if(car.parent!==base)base.add(car);
    pool[i].kart=car;
    car.visible=true
   }
   const team=teamPaint(wld,i),boss=kind===4&&team!=null&&wld.lead===i;
   const protectedNow=(team!=null||kind===4)&&(kind===5?body.steady>0:body.guard>0);
   const ink=team??inks[i];
   if(pool[i].paint!==ink){
    pool[i].paint=ink;point.material=halo.material=mat(ink,-1);
    el.style.borderColor='#'+ink.toString(16).padStart(6,'0')
   }
   if(pool[i].team!==team){
    pool[i].team=team;
    el.style.background=team==null?'':boss?'#8c0f32':kind===4?'#03585d':wld.sides[i]?'#064f9b':'#a80c55'
   }
   vehicle.visible=game&&kind===0;
   ball.visible=game&&(opts.game===1||protectedNow||landing);
   halo.visible=game&&kind!==44&&kind!==13&&(i===me||team!=null||plazaOn||opts.game===1)&&kind!==21&&!(kind===8&&i===wld.lead);
   halo.position.y=kind===42?.285:kind>=30&&kind<=33?.17:kind>=34?.094:.035;
   halo.scale.setScalar(boss?1.25:kind===0?1.21:team!=null?1.06:1);
   point.visible=game&&i===me&&kind!==44&&kind!==13&&kind!==0&&kind!==6&&kind!==38;
   m.shade.visible=!game;if(m.fuzz)m.fuzz.visible=!game&&n<=6;
   avatar.visible=true;avatar.rotation.set(0,0,0,'XYZ');avatar.position.set(0,0,0);
   if(ball.visible){
    const hit=mini?0:body.hit||0;
    const speed=opts.game===1&&!mini&&phase==='run'?Math.min(1,Math.hypot(body.vx||0,body.vz||0)*5):0;
    ball.position.y=.586;
    ball.rotation.y=speed?Math.atan2(body.vx,body.vz):0;
    ball.scale.set(.645+hit*.094-speed*.034,.645-.13*hit-speed*.043,.645+hit*.051+speed*.116)
   }
   if(game){
    x=view?.x??body.x;y=view?.y??0;z=view?.z??body.z;
    if(view)halo.visible=point.visible=false;
    avatar.scale.setScalar(opts.game?.48:.506);avatar.position.y=opts.game?.046:.344;
    avatar.rotation.x=-.56;avatar.rotation.z=(body.hit||0)*.48;
    vehicle.rotation.y=Math.atan2(body.vx||0,Math.abs(body.vz||0)+.082);
    point.position.y=(boss?2.98:kind===4&&body.bag?2.63:1.82)+(mini?0:.12*sin(t*7));
    if(wld){
     const moving=Math.hypot(body.vx,body.vz)>.12;
     const yaw=view?(view.yaw??(kind===49&&wld.play.mode==='race'&&!body.arrived?
      (body.vx<-.075?-1:1)*.93:0)):heading(pool[i],body,kind,k,wld.born,t);
     let size=plazaOn?(n>8?.474:n>4?.507:.533):kind===13?(i===me?.41:n>7?.305:.356):n>8?.401:n>5?.437:.476;
     if(boss){
      // The manager drives the same bag monster as the solo patrol.
      avatar.visible=false;
      const hop=mini?0:.06*Math.abs(sin(t*10));
      const monster=toy('cartwheel',x,z,body.boost?1.43:1.29,.59+hop);
      monster.rotation.z=mini?0:.084*sin(t*10);
      toy('managerCap',x,z-.49,1,1.14+hop)
     }
     if(wld.play){
      size=(n>8?.37:n>5?.42:.464)*(body.giant||1);
      const leader=wld.sides&&i===wld.lead&&PartyCore.teams.bosses.includes(kind);
      halo.scale.setScalar((leader?1.2:1)*(body.giant||1));
      point.position.y=1.9*(body.giant||1)+(mini?0:.1*sin(t*7))
     }
     if(kind>=52&&kind<=61&&!view)size*=n>8?1.07:i===me?1.21:1.145;
     if(kind===6)size=n>8?.385:.446;
     if(kind===26&&body.large)size*=1.27;
     const h=body.air?(plazaOn?1.15*sin(PI*Math.min(1,body.air/.7)):.66*sin(PI*Math.min(1,body.air/(kind===6?.55:.8)))):0;
     avatar.scale.setScalar(size);
     if(wld.play&&body.squash){
      const squash=Math.min(1,body.squash*5);
      avatar.scale.set(size*(1+.41*squash),size*(1-.75*squash),size*(1+.25*squash))
     }
     avatar.position.y=h+(kind===0||kind===13?.37:kind>=30&&kind<=33?.109:kind>=34?.026:0);
     // Tilt toward the camera less on side views so feet stay on the floor.
     avatar.rotation.set(-Math.min(.54,pitch*.53)*Math.max(0,cos(yaw)),yaw,(body.hit||0)*.48,'YXZ');
     if(kind===39&&!mini&&body.diveAt!=null){
      const s=(wld.visualT??wld.t)-body.diveAt;
      // Stretch the actual mascot toward the landing, then recover on
      // the return. A missed dive still plays the full follow-through.
      if(s>=0&&s<.42){
       const f=sin(PI*s/.42);
       avatar.rotation.y=body.diveYaw;
       avatar.rotation.x+=f*1.22;
       avatar.position.y+=.23*f;
       m.arms.forEach((arm,j)=>{
        const side=j?1:-1;
        arm.rotation.y+=(side*(-1.46)-arm.rotation.y)*f;
        arm.rotation.z+=(side*.81-arm.rotation.z)*f
       })
      }
     }
     if(kind===31&&body.pose&&mood==='dance'&&!mini){
      // Kick and point on alternate beats. The whole room shares a clock,
      // while neighboring seats mirror the choreography.
      const beat=((wld.visualT??wld.t)-(wld.play.drop??wld.play.end))*PI*2.5;
      const step=cos(beat)*(i%2?1:-1);
      avatar.rotation.y+=.56*step;
      avatar.position.y+=.16*step*step;
      const sync=(wld.visualT??wld.t)-(body.syncAt??-10);
      if(!mini&&sync>=0&&sync<.48){
       const lift=sin(PI*sync/.48);avatar.position.y+=.33*lift;avatar.rotation.z+=.32*lift
      }
      m.arms.forEach((arm,j)=>{
       const side=j?1:-1;
       arm.rotation.z=.69*side+.94*step;
       m.feet[j].rotation.x-=.96*Math.max(0,side*step)
      })
     }
     if(kind>=40){
      // All offsets are relative to the ground. Preserve the underlying
      // walk cycle and stretch on the animated model inside this pivot.
      const height=PartyCore.festival.games[kind].height?.(wld,body)??0;
      if(view){
       avatar.position.y=0;
       avatar.scale.multiplyScalar(view.scale/size)
      }else{
       avatar.position.y+=height+(body.stageY||0);
       avatar.scale.multiplyScalar(body.stageScale??1)
      }
      avatar.rotation.x+=body.stagePitch||0;
      avatar.rotation.z+=body.stageRoll||0;
      PartyCore.festival.games[kind].pose?.(wld,body,i,avatar,m,mini)
     }
     if(!mini&&body.shoveUntil!=null&&!body.air){
      const u=Math.max(0,Math.min(1,((opts.now-wld.born)*.001-body.shoveAt)/.25));
      const lift=sin(PI*u);
      avatar.position.y+=lift*.35;
      avatar.rotation.z-=lift*(body.shoveX<0?-1:1)*.84
     }
     // Squash on impact, spring back at the end of a real shove.
     // Keep heading, hitboxes and joystick control independent of the gag.
     if(!mini&&!plazaOn&&kind!==13&&body.shoveAt!=null&&!body.squash){
      const age=(opts.now-wld.born)*.001-body.shoveAt;
      if(age>=0&&age<.49){
       const phase=age/.49;
       const flex=.27*Math.cos(phase*PI*4)*(1-phase);
       avatar.scale.x*=1+flex*.65;avatar.scale.z*=1+flex*.65;
       avatar.scale.y*=1-flex;
       avatar.rotation.z+=.27*sin(phase*PI*3)*(1-phase)*(i%2?1:-1)
      }
     }
     // The body and feet keep their true heading. Let the thin costumes
     // turn their face slightly toward the crowd when seen in profile.
     if(k===6||k===16||k===8){
      m.head.rotation.y-=sin(yaw)*.43;
      m.head.rotation.x-=Math.abs(sin(yaw))*.18
     }
     if(kind===0){
      const ride=animateCart(vehicle,body,t,yaw,mini,n);
      avatar.position.set(-.15*sin(yaw),h+ride,-.15*cos(yaw));
     }
     if(plazaOn&&body.air)point.position.y+=h;
     if(body.bridge){avatar.scale.x*=2.88;avatar.scale.y*=.7}
     if(body.trap)avatar.rotation.z=t*5;
     if(body.dizzy)avatar.rotation.y=t*9;
     // Running leans into turns. Recover from a jump on first contact,
     // even when two network snapshots skip over the last airborne frame.
     const stance=pool[i];
     if(stance.round!==wld.born||stance.role!==kind){
      stance.round=wld.born;stance.role=kind;stance.lastYaw=yaw;
      stance.bank=0;stance.touch=-1;stance.airborne=false
     }
     if(!mini&&!view&&kind!==0&&kind!==13&&!body.trap&&!body.dizzy&&!body.squash){
      const turn=sin(yaw-stance.lastYaw),force=Math.min(1,Math.hypot(body.vx||0,body.vz||0)/3);
      stance.bank+=(turn*force-stance.bank)*(1-Math.exp(-Math.min(.09,gap)*16));
      stance.lastYaw=yaw;
      avatar.rotation.z-=Math.max(-.21,Math.min(.21,stance.bank*.82));
      avatar.rotation.x+=.093*force;
      if(stance.airborne&&!body.air)stance.touch=t;
      stance.airborne=!!body.air;
      const age=t-stance.touch;
      const squeeze=age<.24?.16*sin(PI*age/.24):-.056*h;
      avatar.scale.y*=1-squeeze;
      avatar.scale.x*=1+squeeze*.47;avatar.scale.z*=1+squeeze*.47;
      if(h>0){
       m.arms[0].rotation.z-=.82*h;m.arms[1].rotation.z+=.82*h;
       m.feet[0].rotation.x-=.68*h;m.feet[1].rotation.x+=.55*h
      }
     }
     if(!mini&&moving&&kind!==0&&kind!==13&&!body.air){
      m.feet.forEach((foot,j)=>{foot.rotation.x=sin(15*t+j*PI)*.73;foot.position.y+=.16*Math.max(0,sin(t*15+j*PI))});
      avatar.position.y+=.063*Math.abs(sin(t*15))
     }
     vehicle.position.y=h;
     if(kind===13){
      const k=pool[i].kart;
      k.rotation.y=yaw;
      k.rotation.z=mini||!body.slow?0:.17*sin(t*38);
      // The starting grid has .86 between rows. Keep drivers upright
      // and shorten the body so one bumper doesn't cover the next seat.
      const scale=i===me?.90:n>7?.66:.78;
      k.scale.set(scale,scale,i===me?.84:n>3?.60:.74);
      avatar.position.y=h+.438*scale;
      k.userData.jet.visible=!!(body.boost||body.turbo)&&moving;
      k.userData.jet.scale.z=1+(body.turbo?.35:0)+(mini?0:.1*sin(36*t))
     }
     if(grab&&i===wld.lead){avatar.visible=false;point.visible=false}
     if(grab&&!mini&&i!==wld.lead&&grab.phase==='aim'){
      const wake=(wld.visualT??wld.t)-body.awakeAt;
      if(wake>=0&&wake<.53){
       const u=wake/.53;
       avatar.position.y+=.48*sin(PI*u);
       avatar.rotation.z+=.28*sin(4*PI*u)*(1-u)
      }
     }
     if(grab&&i===grab.caught){
      const claw=data.b[wld.lead];
      x+=(claw.x-x)*reach;z+=(claw.z-z)*reach;
      avatar.position.y+=lift*1.72;avatar.rotation.z=.28*sin(t*14)*lift;
      point.position.y+=lift*1.72
     }

     if(kind===21){toy('penguin',x,z,1,.09);avatar.visible=false}
     if(kind===24&&i===wld.carrier)toy('hot',x,z,1.15,1.12);
     if(kind===4&&body.bag)toy('bag',x,z-.22,team!=null?.97:.72,1.06);
     if(kind===5&&body.bag){
      const cup=toy(wld.sides?.[i]?'blueFizz':'drink',x+.36,z+.12,.94,.41);
      cup.rotation.z=mini?0:(body.boost?.2:.06)*sin(t*11);
     }
     if(kind===6)animateMallet(pool[i].mallet,body,t,opts.now,yaw,mini,n,i===me);
     if(kind===3&&body.sticky)toy('glue',x,z,.82,.8);
     if(falling){
      // Tumble around the mascot’s belly. The horizontal flight stays
      // with the room physics while gravity pulls it under the lip.
      const age=Math.max(0,1.2-body.fall),u=Math.min(1,age/.83);
      const tilt=mini?0:u*PI*2.65*(x<0?1:-1);
      const shrink=Math.max(.001,1-u*u);
      const lift=mini?0:3.8*age-9*age*age;
      avatar.visible=u<1;halo.visible=point.visible=false;
      avatar.rotation.set(-.47,0,tilt);
      avatar.scale.multiplyScalar(shrink);
      avatar.position.set(.5*shrink*sin(tilt),lift+.5*shrink*(1-cos(tilt)),0)
     }else if(landing){
      const age=Math.max(0,1.8-body.shield),u=Math.min(1,age/.29);
      const lift=mini?0:3.1*(1-u*u);
      const squash=mini?0:Math.max(0,sin(PI*Math.min(1,(age-.29)/.16)));
      avatar.position.y+=lift;
      avatar.scale.set(size*(1+.21*squash),size*(1-.25*squash),size);
      point.position.y+=lift;
      ball.position.y+=lift+h;
      ball.scale.setScalar(.766+(mini?0:.027*sin(t*10)));
      halo.scale.setScalar(1.24)
     }else if(!mini&&plazaOn&&p.arrived&&opts.now-p.arrived<520){
      const landing=Math.max(0,(opts.now-p.arrived)/520);
      const stretch=.105*sin(PI*landing*2);
      avatar.position.y+=1.4*(1-landing)**3;
      avatar.scale.y*=1+stretch;avatar.scale.x*=1-.5*stretch
     }
    }
   }else{
    avatar.scale.setScalar(scale*(focus===i?1.06:1));
    avatar.rotation.y=-x*.054;
    if(!mini&&phase==='lobby'&&p.arrived&&opts.now-p.arrived<660)y+=Math.pow(1-(opts.now-p.arrived)/660,2)*6;
   }
   const cast=pool[i].cast;
   cast.visible=plazaOn&&!falling&&!body.pull;
   if(plazaOn){
    y+=hill(x,z);
    const slope=-(hill(x,z+.035)-hill(x,z-.035))/.07;
    halo.rotation.set(PI/2+slope,0,0);
    halo.rotation.order='ZXY';
    halo.rotation.z=(hill(x+.035,z)-hill(x-.035,z))/.07;
    halo.position.y=.064;
    cast.rotation.set(-PI/2+slope,0,halo.rotation.z,'ZXY');
    cast.position.y=.036;
    const reach=Math.min(1,Math.max(0,avatar.position.y));
    cast.scale.set(1.52-.56*reach,1.29-.48*reach,1);
   }else halo.rotation.set(PI/2,0,0,'XYZ');
   if(plazaOn&&body?.pull){
    const {height,scale,lean}=body.pull;
    avatar.scale.multiplyScalar(scale);avatar.position.y+=height;
    avatar.rotation.z=lean;point.visible=halo.visible=false;
    if(scale<.012)base.visible=false
   }
   base.position.set(x,y,z);
   if(!zz.hidden&&i===2){if(portrait)zz.hidden=true;else label(zz,base,2.5)}
   if(!hide){
    const you=game&&i===me;
    el.classList.toggle('localPlayer',you);
    const cargo=kind===0&&body?.bag>0&&body.tag?.startsWith('Cart ');
    const broadcast=me<0&&game&&kind!==21;
    const name=(p.name||'').slice(0,9);
    const limit=plazaOn&&n>6?(me<0?8:5):9;
    const duplicate=(broadcast||plazaOn)&&people.some((other,j)=>j!==i&&!other.left&&other.name?.slice(0,limit)===name.slice(0,limit));
    const id='P'+(i+1);
    const playerName=p.left?'CPU #'+(i+1):broadcast&&n>6&&!plazaOn?id:plazaOn&&n>6?(duplicate?id:name.slice(0,limit)||id):broadcast&&n<=6&&!plazaOn?id+' '+name:duplicate?name.slice(0,6)+' #'+(i+1):name||id;
    // A check floating above one player can cover another player's
    // number below it. Move both together when the room fills up.
    const cookie=broadcast&&kind===40&&n>6&&!!wld.play;
    const safe=cookie&&PartyCore.festival.games[40].safe(wld,body);
    el.classList.toggle('cookieIn',safe);
    el.classList.toggle('cookieOut',cookie&&!safe);
    const txt=cookie?id+(safe?' ✓':' ×'):game&&kind===41?(you?'YOU':id):view?(you?'YOU':kind===47&&n<=5?id+' '+name.slice(0,6):id):boss?(broadcast&&n>6?id:(you?'YOU':playerName)+' · Manager'):kind===0&&wld.t-body.bankedAt<.58?(you?'YOU':playerName)+(n>6?' +3':' · Bonus +3'):cargo?(broadcast?playerName+' · ':you?'YOU · ':'')+(body.bag>=3?'🛒 full':'🛒'+body.bag+'/3'):
     broadcast?playerName+(body?.tag&&n<=5&&body.tag.length<=7?' · '+body.tag:''):
     you?'YOU'+(body.tag?' · '+body.tag:''):
     !game||plazaOn?(i===me?'★ ':'')+(plazaOn&&n>6?(duplicate?id:name.slice(0,limit)):p.name):
     body?.tag||id;
    el.classList.toggle('brawlTag',closeStage&&!!body?.tag);
    el.classList.toggle('index',game&&!plazaOn&&!body?.tag);el.classList.toggle('miniTag',game&&(plazaOn||!!body?.tag));
    if(el.textContent!==txt)el.textContent=txt;
    // Rope labels sit on the apron, away from both the arc and the
    // timing bar. In Summit, keep the landing edge visible underfoot.
    const offset=view?(kind===47?-.37-view.y:2.26*view.scale+Math.max(.13,12/unit)):
     kind===41?(body.stageY||0)+(n>8?1.12:1.49)+Math.max(.12,10/unit):
     kind===43?-Math.min(.42,17/unit):game?plazaOn?-.49:-1.12:-.11;
    label(el,base,offset,(me<0||plazaOn||kind===4||kind===5)&&game&&kind!==41,cookie?i:undefined);
   }
  }
  studio?.frame(t,opts,{disc,tiers,lounge,viewW,viewH,floor,cols,scale,rows,depth,mini,cam,pool});
  if(game&&!plazaOn)effects??=actionEffects(scene,mini,toy);
  if(effects)effects(t,kind===6?{...opts,mallets:pool}:opts);
  if(preview&&!mini&&!opts.rehearsalSeats&&!PartyCore.festival.games[kind]?.scenePose){
   // Keep the vertical stage and its HUD locked together through rehearsal.
   const pan=.115*sin(t*.75),arm=distance*cos(pitch);
   cam.position.x=arm*sin(pan);cam.position.z=arm*cos(pan);
   cam.lookAt(0,cam.position.y-distance*sin(pitch),0);
   cam.zoom=.96+.04*sin(t*1.1);cam.updateProjectionMatrix()
  }else if(cam.zoom!==1){cam.zoom=1;cam.updateProjectionMatrix()}
  renderer.render(scene,cam);
 }
 let portraits;
 function headshots(){
  if(portraits)return portraits;
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-7,7,5.6,-5.6,.1,60);
  for(const light of scene.children.filter(o=>o.isLight))stage.add(light.clone());
  camera.position.set(0,0,22);camera.lookAt(0,0,0);
  renderer.setPixelRatio(1);renderer.setSize(560,448,false);
  const restore=[];
  for(let i=0;i<coats.length;i++){
   const a=pool[i%pool.length],m=a.models[i]??=puppet(a.avatar,i,i<4);
   const prev=m.root.visible;m.root.visible=true;
   const anchor=group(stage,(i%5-2)*2.8,(1.5-Math.floor(i/5))*2.8-1.22,0);
   anchor.add(m.root);
   // Keep every character fully inside its own atlas tile, including ears and antennae.
   anchor.scale.setScalar([4,12,14,19].includes(i)?.894:.977);
   m.animate(1.4+(i%4)*.17,[3,10,17].includes(i)?'laugh':[1,8].includes(i)?'pose':'');
   m.shade.visible=false;
   restore.push(()=>{a.avatar.add(m.root);m.root.visible=prev})
  }
  renderer.render(stage,camera);portraits=canvas.toDataURL('image/png');
  restore.forEach(fn=>fn());resize();renderer.render(scene,cam);return portraits;
 }
 let tapRender;
 function race(v){
  if(!v){resize();return}
  tapRender??=tapStage(renderer,canvas);tapRender(v)
 }
 let track;
 function cones(v){
  if(!v){resize();return}
  track??=globalThis.PartyConeArt.create(renderer,canvas,{...arenaTools,puppet});
  track(v)
 }
 let duel;
 function match(s,root,ms){
  if(!globalThis.PartyDuels)return;
  duel??=PartyDuels.create(renderer,canvas,{...arenaTools,puppet,inks,toyModel});
  duel.visible=true;duel.frame(s,root,ms)
 }
 return {match,race,get labels(){return spotting?spot.labels:placed},cones:globalThis.PartyConeArt&&cones,headshots,frame,inks,get spot(){return spot},info:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),get tilt(){return spotting?spot.tilt:sin(pitch)},project(x,z,y=.14){if(spotting)return spot.project(x,z,y);xyz.set(x,y,z).project(cam);return [(xyz.x+1)*w/2,(1-xyz.y)*h/2,cam===lens?unit*cam.zoom*distance/(distance-z*cos(pitch)-(y-cam.position.y+distance*sin(pitch))*sin(pitch)):unit]}}
}
window.PartyArt={create,inks,colors:coats,heading,actorVisible}
})();
// Some embedded TV browsers cannot create a WebGL context. Keep those rooms playable.
function PartyFallback(world){
 const canvas=document.createElement('canvas');canvas.id='fallback';world.insertBefore(canvas,world.firstChild);
 const c=canvas.getContext('2d');let w,h,u,lift=0,opened;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let shot,laneX=0;
 function project(x,z,y=.14){
  if(shot)return [w/2+(x-laneX)*u,h*shot.center+u*(z*Math.sin(shot.pitch)+(shot.lift-y)*Math.cos(shot.pitch)),u];
  return [w/2+(x-laneX)*u,h/2+z*u*.86+lift,u]
 }
 function luggage(x,y,manager=false){
  c.save();c.translate(x,y-.29*u);c.scale(u,u);
  const circle=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()};
  const ink='#271238';
  c.lineWidth=.092;c.strokeStyle=ink;c.strokeRect(-.17,-.63,.34,.23);
  c.fillStyle=ink;c.fillRect(-.7,-.47,1.4,.92);
  c.fillStyle='#fb2247';c.fillRect(-.651,-.416,1.302,.813);
  for(const s of [-1,1]){
   circle(.45*s,.46,.117,ink);
   c.fillStyle='#ffcc22';c.fillRect(.498*s-.045,-.44,.09,.852);
   c.beginPath();c.moveTo(s*.4,-.43);c.lineTo(s*.65,-.66);c.lineTo(s*.62,-.43);c.fill();
   circle(.24*s,-.218,.234,ink);circle(.24*s,-.218,.205,'#fffae5');
   circle(.173*s,-.212+s*.047,.091,ink)
  }
  c.beginPath();c.ellipse(0,.155,.431,.191,0,0,Math.PI*2);c.fillStyle=ink;c.fill();
  circle(.076,.32,.088,'#fa4496');
  c.fillStyle='white';
  for(const s of [-1,1]){
   c.beginPath();c.moveTo(.147*s,.068);c.lineTo(.285*s,.068);c.lineTo(.19*s,.222);c.fill()
  }
  if(manager){
   c.fillStyle=ink;c.fillRect(-.362,-.564,.724,.072);
   c.fillStyle='#fc2850';c.fillRect(-.302,-.821,.604,.26);
   c.fillStyle='#ffde27';c.fillRect(-.302,-.648,.604,.075);circle(0,-.73,.083,'#ffde27')
  }
  c.restore()
 }
 function keep(i,open,time){
  const gate=PartyCore.gate(i),[x,y]=project(gate.x,gate.z);
  const color=['#ff388d','#ffab18','#8155ff'][i];
  const f=!open?0:reduced?1:Math.min(1,Math.max(0,(time-opened-.06*i)/.45));
  c.save();c.translate(x,y);c.scale(u,u);
  if(open){
   c.strokeStyle='#fffbd4';c.lineWidth=.09;
   c.beginPath();c.ellipse(0,0,1.07,.92,0,0,Math.PI*2);c.stroke();
   c.strokeStyle=color;c.lineWidth=.075;
   c.beginPath();c.ellipse(0,0,.96,.81,0,0,Math.PI*2);c.stroke()
  }
  c.translate(0,-.97);
  c.fillStyle='#ffedcc';c.fillRect(-1.35,-1.23,2.7,1.23);
  for(let j=-2;j<=2;j++)c.fillRect(j*.39-.12,-1.43,.24,.22);
  c.fillStyle=color;c.fillRect(-1.43,-.15,2.86,.15);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   c.fillStyle='#df8b0a';c.fillRect(1.14,-2.14,.06,.92);
   c.fillStyle=color;c.fillRect(.793,-2.14,.387,.213);
   c.beginPath();c.moveTo(.69,-1.15);c.lineTo(1.17,-1.95);c.lineTo(1.65,-1.15);c.closePath();c.fill();
   c.fillStyle='#311555';c.fillRect(1.081,-.88,.169,.386);c.restore()
  }
  c.beginPath();c.moveTo(-.677,0);c.lineTo(-.677,-.54);c.arc(0,-.54,.677,Math.PI,0);c.lineTo(.677,0);c.closePath();
  c.strokeStyle='#713253';c.lineWidth=.145;c.stroke();
  c.strokeStyle='#ffe674';c.lineWidth=.069;c.stroke();
  c.clip();c.fillStyle=open?'#baffff':'#381637';c.fill();
  if(open){
   c.fillStyle=color;c.font='bold .72px system-ui';c.fillText(['♥','★','ϟ'][i],0,-.505)
  }
  for(const side of [-1,1]){
   const d=side*(1-f);
   c.fillStyle='#9e3c28';c.fillRect(.674*side,0,-.65*d,-1.24);
   c.fillStyle='#ffca34';c.beginPath();c.arc(.674*side-.514*d,-.495,.077*(1-f),0,2*Math.PI);c.fill()
  }
  c.restore()
 }
 function shadow(x,y,r){
  c.save();c.fillStyle='#1c0e5066';c.beginPath();c.ellipse(x,y,r,.57*r,0,0,2*Math.PI);c.fill();c.restore()
 }
 function arrow(x,z,dx,dz,color){
  const [a,b]=project(x,z);
  c.save();c.translate(a,b);c.rotate(Math.atan2(dz*.86,dx));c.scale(u,u);
  c.beginPath();c.moveTo(-.09,-.17);c.lineTo(.093,0);c.lineTo(-.09,.17);
  c.strokeStyle='#260b4d';c.lineWidth=.17;c.stroke();
  c.strokeStyle=color;c.lineWidth=.08;c.stroke();c.restore()
 }
 function spot(x,y,r,color,text){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke();
  c.font='bold '+r*1.13+'px system-ui';c.fillStyle='#fff';c.fillText(text,x,y);
 }
 return {project,frame(t,{people,arenaState:d,game,me,world:live,now,voting,preview=false}){
  // Avoid replacing the entire TV backing store on every frame. Read
  // both layout dimensions before changing either canvas dimension.
  w=world.clientWidth;h=world.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h
  }else c.clearRect(0,0,w,h);
  c.beginPath();c.save();
  const plaza=live?.g===-1;
  u=plaza?Math.min(w/11.55,h/10.6):Math.min(w/10.65,h/9.9);
  lift=plaza?.46*u:0;
  const venue=live?.play?PartyCore.festival.games[game]:null;
  shot=venue?.scenePose&&globalThis.PartyDirector?.frame(game,w,h,me>=0,preview,people.length>7,false,people.length);
  if(shot)u=h/shot.height;
  const spotlight=game>=52&&game<=61&&!!live?.play;
  laneX=0;
  if(spotlight&&globalThis.PartyDirector?.closeFrame){
   const f=PartyDirector.closeFrame(game,w,h,me>=0,preview,people.length>7,people.length,true,!shot,reduced);
   if(shot)shot=f;
   u=h/f.height;
   if(me>=0&&!preview&&w/h<.89)laneX=PartyDirector.follow(live,me,w/u);
   if(!shot)lift=h*(f.center-.5)
  }else if(spotlight&&!shot)u=Math.min(w/10.74,h/7.91);
  if((game===41||game===48||game===50)&&live?.play&&me>=0&&!preview&&w/h<.89&&globalThis.PartyDirector?.laneCenter){
   // The flat renderer draws each course at a fixed .86 depth. Preserve
   // that scale and reserve room for the same instruction cards as WebGL.
   const center=game===50?.465:.44;
   u=Math.min(w/5.55,h*(game===50?.050:.056));
   lift=(center-.5)*h;
   laneX=PartyDirector.laneCenter(live,me,w/u)
  }
  if(!plaza||(!voting&&!live?.parade?.locked))opened=undefined;else opened??=t;
  c.textAlign='center';c.textBaseline='middle';
  if(d){
   if(game===1){c.save();c.scale(1,.86);spot(w/2,h/.86/2,d.edge*u,'#26618f','');c.restore()}
   else if(plaza){
    c.fillStyle='#14a1be';c.fillRect(w/2-5.28*u,h/2+lift-3.52*u,10.56*u,7.04*u);
    c.strokeStyle='#ffddf1';c.lineWidth=.093*u;c.strokeRect(w/2-5.23*u,h/2+lift-3.47*u,10.46*u,6.94*u);
    for(let i=0;i<3;i++)keep(i,live.parade?live.parade.locked&&live.parade.door===i:voting&&i<live.gateCount,t)
   }else if(!shot&&spotlight){
    // A raised plinth anchors the field in the scenery.
    for(const [offset,fill] of [[.21,'#160d45a8'],[.11,'#331e60'],[.035,'#fdf7cd'],[0,'#23528f']]){
     c.fillStyle=fill;c.fillRect(w/2-(5.19+laneX)*u,h/2+lift+(-3.42+offset)*u,10.38*u,6.84*u)
    }
   }else if(!shot){c.fillStyle='#23528f';c.fillRect(w/2-5.2*u,h/2-3.52*u,10.4*u,7.04*u)}
   if(live){
    if(live.play){c.save();PartyCore.festival.games[game].fallback(c,live,project,me);c.restore()}
    if(game===13){
     const track=PartyCore.raceGates(live);
     c.save();c.lineJoin='round';c.beginPath();
     track.forEach((q,i)=>{const [x,y]=project(q.x,q.z);if(i)c.lineTo(x,y);else c.moveTo(x,y)});
     c.closePath();
     for(const [width,color] of [[1.95,'#f6edff'],[1.78,'#443878'],[.052,'#dad9ff']]){
      if(width<1)c.setLineDash([u*.22,u*.28]);
      c.lineWidth=u*width;c.strokeStyle=color;c.stroke()
     }
     c.restore();
     for(let col=0;col<3;col++)for(let row=0;row<10;row++){
      const [x,y]=project(PartyCore.kartRace.stripeX-.27+.18*col,-3.44+.18*row);
      c.fillStyle=(col+row)%2?'#fff':'#18122f';c.fillRect(x,y,.18*u+.4,.18*u+.4)
     }
     const seen=new Set();
     live.b.forEach((p,i)=>{
      if(p.left||p.out||p.finishMs!=null||me>=0&&i!==me||seen.has(p.next))return;
      seen.add(p.next);
      const a=track[p.next],b=track[(p.next+1)%track.length];
      if(a&&b)arrow(a.x*.68+b.x*.32,a.z*.68+b.z*.32,b.x-a.x,b.z-a.z,'#ffdd18')
     })
    }
    if(game===4)for(const z of [-2.65,0,2.65]){
     arrow(-3.06,z,1,0,'#72ffff');arrow(3.09,z,1,0,'#ffed54')
    }
    if(game===5)live.b.forEach((p,i)=>{
     if(p.left||!p.bag||me>=0&&i!==me)return;
     const f=live.items[p.table];
     if(f)arrow(f.x-.9*Math.sign(f.x),f.z,f.x,0,'#ffe669')
    });
    if(game===7&&live.items[0]&&live.shot!==7){
     const a=live.items[0],[x,y]=project(a.x,a.z),rail=project(a.x,-4.55)[1],left=live.flash-live.t;
     c.save();c.fillStyle=left<1.24?'#fff36655':'#fff59136';c.beginPath();c.moveTo(x,rail);
     c.lineTo(x-1.75*u,y);c.lineTo(x+1.75*u,y);c.closePath();c.fill();
     c.beginPath();c.ellipse(x,y,1.75*u,1.5*u,0,0,2*Math.PI);c.fill();
     c.font='bold '+(.77*u)+'px system-ui';c.fillText('📷',x,rail);c.restore()
    }
    if(game===0){
     const [x,y]=project(-5.18,-4.05),bottom=project(0,PartyCore.brawlRadius.checkout)[1];
     c.fillStyle='#ffba12';c.fillRect(x,y,u*10.36,bottom-y);
     for(const p of live.b)if(!p.left&&live.t-p.bankedAt<.5&&!reduced){
      const k=(live.t-p.bankedAt)/.5;
      const [cx,cy]=project(p.x,p.z+(-3.18-p.z)*k);
      c.font='bold '+.61*u+'px system-ui';c.fillText('🪙',cx,cy)
     }
    }
    const icons={apple:'🍎',coin:'🪙',banana:'🍌',bell:'🔔',pizza:'🍕',bag:'🧳',drink:'🥤',glue:'🧴',ruler:'📏',balloon:'🎈',hammer:'🔨',camera:'📷',plush:'🧸',battery:'🔋',roomba:'🤖',sock:'🧦',cloud:'🌧',box:'📦',penguin:'🐧',star:'⭐',parcel:'📦',cone:'🚧'};
    if(game===9){
     const circle=(p,r,color)=>{
      const [x,y]=project(p.x,p.z);
      c.beginPath();c.ellipse(x,y,r*u,.86*r*u,0,0,2*Math.PI);
      c.strokeStyle=color;c.lineWidth=.083*u;c.stroke()
     };
     c.save();
     for(const a of live.items){
      const bad=a.kind==='rock',left=(bad?live.rocksAt:live.meteorAt)-live.t;
      if(left<=0)continue;
      const [x,y]=project(a.x,a.z),r=bad?PartyCore.rockRange:PartyCore.catchRange;
      c.fillStyle=bad?'#ff2987':'#ffe943';circle(a,r,c.fillStyle);
      const f=Math.sqrt(Math.min(1,left/Math.max(.001,(bad?live.rocksAt:live.meteorAt)-live.skyStart)));
      shadow(x,y,u*(.71-.39*f));c.fillStyle=bad?'#ff5170':'#ffde32';
      c.font='900 '+.79*u+'px system-ui';c.fillText(bad?'✖':'★',x,y-(.19+.91*f)*u)
     }
     for(const p of live.b)if(p.chompUntil>live.t)circle(p,PartyCore.chompRange,'#4dffff');
     c.restore()
    }
    if(game===10&&live.lock){
     const q=live.lock,a=live.items[0],[sx,sz]=project(a.x,a.z),[ex,ez]=project(q.x,q.z);
     c.save();c.beginPath();c.moveTo(sx,sz);c.lineTo(ex,ez);
     if(live.t<q.launch)c.setLineDash([.19*u,.17*u]);
     c.lineWidth=.12*u;c.strokeStyle=live.t<q.launch?'#ffda55':'#ff2453';c.stroke();
     c.setLineDash([]);c.beginPath();c.arc(ex,ez,.71*u,0,Math.PI*2);c.stroke();c.restore()
    }
    if(game===3){
     c.save();c.translate(w/2,h/2);c.scale(1,.86);
     for(let i=0;i<10;i++){c.beginPath();c.moveTo(0,0);c.arc(0,0,4*u,i*Math.PI/5,(i+1)*Math.PI/5);c.fillStyle=i%2?'#ffbd35':'#ff9839';c.fill()}
     const a=live.sweep||0;
     c.rotate(a);c.fillStyle='#ec214f80';c.beginPath();c.moveTo(0,0);
     c.arc(0,0,3.8*u,0,Math.max(0,PartyCore.pizzaAngle(live.t+.53)-a));c.fill();
     c.fillStyle='#863441';c.fillRect(0,-.15*u,3.8*u,.43*u);
     c.fillStyle='#f5194a';c.fillRect(0,-.16*u,3.8*u,.32*u);
     c.fillStyle='#fffbdc';for(let n=0;n<6;n++)c.fillRect((.5+n*.53)*u,-.15*u,.11*u,.27*u);
     c.restore()
    }
    if(game===15)for(const x of [-4.4,-1.5,1.5,4.4])for(const z of [-1.8,1.8])spot(...project(x,z).slice(0,2),u*.96,'#23ae91','');
    if(game!==9)for(const a of live.items){
     if(!reduced&&a.readyAt>live.t&&a.spillAt!=null&&a.fromX!=null){
      const f=Math.min(1,((live.visualT??live.t)-a.spillAt)/(a.readyAt-a.spillAt));
      const [x,y]=project(a.fromX+(a.x-a.fromX)*f,a.fromZ+(a.z-a.fromZ)*f);
      c.font='bold '+(.75*u)+'px system-ui';c.fillText(icons.sock,x,y-u*Math.sin(Math.PI*f));
      continue
     }
     if(a.readyAt>live.t||a.kind==='camera'&&game===7)continue;
     const [x,y]=project(a.x,a.z);
     if(game===4&&a.kind==='cartwheel'){
      c.save();shadow(x,y+.16*u,.71*u);
      const r=u*PartyCore.brawlRadius.monster;
      c.beginPath();c.ellipse(x,y,r,.86*r,0,0,Math.PI*2);
      c.strokeStyle='#ff2456';c.lineWidth=.085*u;c.stroke();
      for(let j=1;j<=6;j++){
       const next=PartyCore.monsterAt(live.t+.132*j),[nx,ny]=project(next.x,next.z);
       c.beginPath();c.arc(nx,ny,u*(.126-.009*j),0,Math.PI*2);
       c.fillStyle=j%2?'#ff183a':'#fff085';c.fill()
      }
      luggage(x,y);c.restore();continue
     }
     if(!live.play)shadow(x,y+.17*u,.39*u);
     c.font='bold '+(.75*u)+'px system-ui';c.fillText(icons[a.kind]||'●',x,y)
    }
   }
   d.f.forEach(f=>{const [x,y]=project(f.x,f.z);spot(x,y,.3*u,f.worth===3?'#ffbb00':'#ff1166',f.worth)});
  }
  const cols=w>h?Math.min(6,people.length):people.length>6?3:2,rows=Math.ceil(people.length/cols);
  const poses=venue?.scenePose&&people.map((p,i)=>PartyArt.actorVisible(p,d.b[i],game)?venue.scenePose(live,d.b[i],i,me):null);
  const order=poses||spotlight?people.map((_,i)=>i):people;
  if(spotlight&&!poses){
   const priority=i=>i===me?2:game===54&&live.play.owner===i?1:0;
   order.sort((a,b)=>priority(a)-priority(b)||(d.b[a]?.z||0)-(d.b[b]?.z||0))
  }
  const tags=[];
  if(poses)order.sort((a,b)=>(poses[a]?.z??0)-(poses[b]?.z??0));
  order.forEach((entry,index)=>{
   const i=poses||spotlight?entry:index,p=people[i],b=d?.b[i],view=poses?.[i];
   if(!PartyArt.actorVisible(p,b,game)||view?.hidden)return;
   let r=b?.57*u:Math.min(w/(cols*2.4),h/(rows*3.8));
   let [x,y]=b?project(b.x,b.z):[(i%cols+.5)*w/cols,h/2+(Math.floor(i/cols)-(rows-1)/2)*2.55*r+Math.sin(t*4+i)*r*.09];
   if(game===8&&live&&i===live.lead){
    const k=live.claw?.phase==='aim'?0:live.claw?.phase==='drop'?
     Math.max(0,Math.min(1,1-(live.claw.end-(now-live.born))/PartyCore.clawTiming.drop)):1;
    shadow(x,y,(.54+k*.4)*u);const drawY=y-(1.37-k*k*1.12)*u;
    c.fillStyle='#271c58';c.fillRect(x-.055*u,drawY-1.26*u,.11*u,1.26*u);
    c.font='bold '+(.98*u)+'px system-ui';c.fillText('🧲',x,drawY);return
   }
   if(game===21){c.font='bold '+(.75*u)+'px system-ui';c.fillText('🐧',x,y);return}
   const team=live?.sides?.[i],boss=game===4&&team!=null&&i===live.lead;
   const color=team!=null&&game===4?(boss?'#e72850':'#12c5a1'):team!=null&&(game===5||live?.play)?(team?'#00bfff':'#ff2177'):
     '#'+PartyArt.inks[i].toString(16).padStart(6,'0');
   if(boss)r*=1.2;else if(live?.play)r*=.8*(b.giant||1);
   if(b&&game>=0&&game<=13&&!plaza&&!live?.play){
    const height=b.air?Math.sin(Math.PI*Math.min(1,b.air/(game===6?.55:.8))):0;
    shadow(x,y+.38*r,(1.04-.37*height)*r);y-=(.19+.58*height)*u;
    if(game===1&&!reduced&&Math.hypot(b.vx,b.vz)>.014&&d.tick>0){
     const len=Math.hypot(b.vx,b.vz);
     for(let j=1;j<=3;j++){
      const m=.49+j*Math.min(.28,len*1.35);
      c.fillStyle='#96eeff';c.beginPath();c.arc(x-u*m*b.vx/len,y-.86*u*m*b.vz/len,(.14-.029*j)*u,0,Math.PI*2);c.fill()
     }
    }
   }
   if(view){
    [x,y]=project(view.x,view.z,view.y);
    r=u*view.scale;y-=.95*r
   }else if(game>=40&&b&&live?.play){
    y-=((PartyCore.festival.games[game].height?.(live,b)??0)+(b.stageY||0))*.62*u;
    r*=b.stageScale??1
   }
   if(plaza&&b.pull){
    if(b.pull.scale>.012)spot(x,y-u*b.pull.height,r*b.pull.scale,color,PartyCore.icons[p.char]);
    return
   }
   if(plaza&&b.fall){
    const age=Math.max(0,1.2-b.fall);
    if(age<.83)spot(x,y+(reduced?0:age*(4*age-1.7))*u,r*(1-age/.83),color,PartyCore.icons[p.char]);
    return
   }
   if(game===31&&live?.play&&b.pose&&!reduced){
    const step=Math.cos(((live.visualT??live.t)-(live.play.drop??live.play.end))*Math.PI*2.5)*(i%2?1:-1);
    c.save();c.translate(x,y-.2*u*step*step);c.rotate(.36*step);
    spot(0,0,r,color,PartyCore.icons[p.char]);c.restore()
   }else if(game>=40&&live?.play){
    if(spotlight){
     if(!view){
      r*=people.length>7?.93:i===me?1.16:1.055;
      shadow(x,y+.8*r,.93*r)
     }
     // Heavy impact poses squash the feet but keep the face recognizable.
     if(i===me){c.beginPath();c.arc(x,y,1.13*r,0,Math.PI*2);c.lineWidth=Math.max(2,.14*r);c.strokeStyle='#ffe741';c.stroke()}
    }
    c.save();c.translate(x,y);c.rotate(-(b.stageRoll||0));
    c.scale(1,Math.max(spotlight?.8:.24,1-(b.squash||0)*4));
    if(spotlight&&globalThis.PartyMascots)PartyMascots.draw(c,p.char,r,color,i===me,t,b,reduced);
    else spot(0,0,r,color,PartyCore.icons[p.char]);
    c.restore()
   }else if(boss)luggage(x,y,true);else spot(x,y,r,color,PartyCore.icons[p.char]);
   if(live&&b&&(game===0||game===6)){
    const a=game===6?Math.max(0,1-(now-(b.stamp??-Infinity))/420):0;
    c.save();c.translate(x,y);
    if(game===6&&a>0)c.rotate(a*Math.PI*2);
    c.font='bold '+(.79*u)+'px system-ui';
    c.fillText(game===6?'🔨':'🛒',game===6?.749*u:0,game===6?-.23*u:.346*u);c.restore()
   }
   if(game===5&&b?.bag){
    c.font='bold '+(.52*u)+'px system-ui';c.fillText('🥤',x+.38*u,y+.19*u)
   }
   if(game===0&&b&&live&&(me<0||me===i)){
    c.save();
    for(let j=0;j<3;j++){
     c.beginPath();c.arc(x+u*.24*(j-1),y+.57*u,.093*u,0,2*Math.PI);
     c.fillStyle=live.t-b.bankedAt<.58?'#67ffbe':j<b.bag?'#ffda28':'#9891bb';
     c.lineWidth=.04*u;c.strokeStyle='#341846';c.fill();c.stroke()
    }
    c.restore()
   }
   if(game===4&&b?.bag||game===13&&b?.draft){
    c.font='bold '+(.46*u)+'px system-ui';
    c.fillText(game===4?'🧳':'💨',x,y-.96*r)
   }
   if(plaza&&b?.shield||(game===4||team!=null)&&(b?.guard||b?.steady)){
    c.strokeStyle='#ceffff';c.lineWidth=3;c.beginPath();c.arc(x,y,r*1.19,0,Math.PI*2);c.stroke()
   }
   c.font='900 14px system-ui';c.lineWidth=4;c.strokeStyle='#2c064e';
   const localRace=me>=0&&b&&(live?.play||game===7||game===0||game===4||game===5||game===13);
   if(game===44||game===48||game===13&&globalThis.PartyKarts)return;
   if(game===41){
    if(me>=0&&me!==i)return;
    const id=i===me?'YOU':'P'+(i+1);
    c.font='900 '+Math.max(10,Math.min(19,u*.3))+'px system-ui';
    c.fillStyle=i===me?'#ffe957':'#fff';
    c.strokeText(id,x,y-r-11);c.fillText(id,x,y-r-11);return
   }
   if(view){
    if(game===46||view.grouped||me>=0&&i!==me||game===47&&b.tripped)return;
    const label=i===me?'YOU':'P'+(i+1),height=game===47?project(view.x,0,-.37)[1]:y-r-10;
    c.font='900 '+Math.max(11,Math.min(20,u*.24))+'px system-ui';c.fillStyle=i===me?'#ffe957':'#fff';
    c.strokeText(label,x,height);c.fillText(label,x,height);return
   }
   if(localRace&&i!==me&&(!b.tag||game===7||people.length>6&&game!==5)||game===7&&i!==me&&b?.tag==='Missed!')return;
   // Keep the player number visible on the crowded fallback stage,
   // even when the last character drawn had a dark fill.
   if(game>=46)c.fillStyle=i===me?'#ffec67':'#fff';
   const text=(game>=46||game===4)&&me<0&&people.length>6?'P'+(i+1):boss?(me===i?'YOU':p.name)+' · Manager':
    game===0&&b&&live&&live.t-b.bankedAt<.58?(me===i?'YOU':p.name)+' · Bonus +3':
    game===0&&b?.bag>0&&b.tag?.startsWith('Cart ')?
    (me<0?p.name+' · ':i===me?'YOU · ':'')+(b.bag>=3?'🛒 full':'🛒'+b.bag+'/3'):
    me<0&&b?(p.left?'CPU #'+(i+1):(p.name||'P'+(i+1)).slice(0,9)):
    b&&game>=0&&i===me?'YOU'+(b.tag?' · '+b.tag:''):(i===me?'★ ':'')+(b?b.tag||i+1:p.name);
   if(spotlight){
    if(me<0||i===me)tags.push({x,y,r,i,text:i===me?'YOU':text,color});
   }else{c.strokeText(text,x,y+r+7);c.fillText(text,x,y+r+7)}
  });
  // Label the local character last. Compact badges leave room for nearby
  // players and move above a head if there is already a badge below it.
  const placed=[];
  for(const {x,y,r,i,text,color} of tags){
   const fs=Math.min(21,Math.max(11,u*(people.length>6?.254:.31)));
   c.font='900 '+fs+'px system-ui';c.lineJoin='round';
   const tw=Math.min(fs*6,fs*(text.length*.62+.4)),left=Math.max(tw/2+1,Math.min(w-tw/2-1,x));
   // Prefer directly below, then above, then a short offset to the side.
   // Avoid covering another face in a pack or hiding an earlier number.
   const rr=r+fs*.63;
   let cost=Infinity,xx=left,yy=y+rr;
   for(const [dx,dy] of [[0,rr],[0,-rr],[-rr,rr*.7],[rr,rr*.7],[0,rr+fs*1.2],[0,-rr-fs*1.2]]){
    const cx=Math.max(tw/2+1,Math.min(w-tw/2-1,left+dx)),cy=Math.max(fs*.6,Math.min(h-fs*.6,y+dy));
    let penalty=placed.some(p=>Math.abs(cx-p.x)<(tw+p.w)*.5&&Math.abs(cy-p.y)<fs*1.15)?4:0;
    for(const p of tags)if(Math.abs(cx-p.x)<tw*.5+p.r*.72&&Math.abs(cy-p.y)<p.r*.8+fs*.44)penalty++;
    if(penalty<cost){cost=penalty;xx=cx;yy=cy}
    if(!cost)break
   }
   placed.push({x:xx,y:yy,w:tw});
   if(Math.abs(xx-x)>.1||Math.abs(yy-y)>rr+1){
    c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(x+(xx-x)*.68,y+(yy-y)*.68);c.lineTo(xx,yy);c.stroke()
   }
   c.strokeStyle='#200c44';c.lineWidth=Math.max(3.5,fs*.29);c.fillStyle=i===me?'#fff371':'#fff';
   c.strokeText(text,xx,yy,tw);c.fillText(text,xx,yy,tw)
  }
  venue?.foreground?.(c,live,project,me);
  c.restore()
 }}
}
