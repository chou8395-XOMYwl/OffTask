// Filmed from the front (+Z). Keep the whole playfield, including its near
// edge, free of scenery. Side wings extend into the extra room on wide TVs.
// Reuse a handful of low-poly instanced shapes throughout each set.
(()=>{
 const {PI,sin,cos}=Math,tau=2*PI;
 const games=globalThis.PartyCore.festival.games;
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const ivory=0xfff4d0,grape=0x352454,berry=0xe9517d,leaf=0x43ad60,bark=0xaa5b33;
 let kit;
 function environment(id,root,A){
  const {T,group,mesh,mat,batchParts}=A;
  kit??={block:new T.BoxGeometry(),puff:new T.SphereGeometry(1,10,6),
   drum:new T.CylinderGeometry(1,1,1,14),hat:new T.ConeGeometry(1,1,10)};
  const fixed=group(root),moving=[];
  let layer=fixed;
  const shape=geo=>(c,x,y,z,w,h=w,d=w,yaw=0,roll=0,pitch=0)=>{
   const o=mesh(layer,geo,c,x,y,z,w,h,d);
   o.rotation.set(pitch,yaw,roll,'YXZ');return o
  };
  const box=shape(kit.block),ball=shape(kit.puff),post=shape(kit.drum),cone=shape(kit.hat);
  const flat=c=>mat(c,-1);
  const rng=i=>globalThis.PartyCore.festival.rand(i+id*51);
  function piece(x,y,z,build,update){
   const node=group(root,x,y,z);
   layer=node;build();batchParts(layer);layer=fixed;
   moving.push((w,t)=>update(node,w,t));return node
  }
  // Shore below the deck, with a dark contact band at the foot of the walls.
  function land(ground,under){
   box(flat(ground),0,-.86,0,54,.16,44);
   box(flat(under),.04,-.76,.09,10.65,.02,8.50);
   box(under,0,-.65,0,10.13,.29,7.93)
  }
  function lagoon(ground,tint,deep){
   land(ground,deep);
   for(let j=0;j<104;j++){
    const x=rng(j)*22-11,z=rng(177+j)*17-8;
    if(Math.abs(x)<5.68&&Math.abs(z)<4.57)continue;
    ball(flat(tint),x,-.776,z,.12+.38*rng(300+j),.02,.049);
    if(j%3===1)ball(flat(tint),x+.14,-.776,z+.13,.12,.018,.04)
   }
  }
  function bush(x,y,z,r,pale=0x9bce3d,dark=0x318957){
   ball(dark,x,y,z,r,r*.84,r*.95);
   ball(pale,x-.22*r,y+r*.39,z+.16*r,r*.69,r*.56,r*.68);
   ball(dark,x+.55*r,y+.12*r,z+.15*r,r*.7,r*.66,r*.72)
  }
  function palm(x,y,z,h){
   post(bark,x,y+h*.5,z,.083*h,h,.083*h);
   for(let j=0;j<7;j++){
    const a=j*tau/7,r=h*.28;
    ball(j%2?0x75cf42:0x239960,x+r*sin(a),y+h,z+r*cos(a),.12*h,.061*h,.34*h,a,0,.23)
   }
   for(const i of [-1,1])ball(0x9d4d30,x+i*h*.081,y+.88*h,z+.089*h,.098*h)
  }
  function parasol(x,y,z,s,tint){
   post(ivory,x,y+s*.52,z,.04,s*1.04,.04);
   for(let j=0;j<10;j++){
    const a=tau*j/10;
    ball(j%2?tint:ivory,x+.33*s*sin(a),y+s,z+.33*s*cos(a),.22*s,.128*s,.368*s,a,0,.34)
   }
   ball(0xffb133,x,y+s*1.155,z,.095*s)
  }
  function flag(x,y,z,c){
   const d=-Math.sign(x);
   post(0xe0ba78,x,y+.51,z,.036,1.02,.036);
   ball(0xffdb69,x,y+1.05,z,.079);
   box(c,x+d*.235,y+.79,z,.49,.33,.036);
   box(ivory,x+d*.145,y+.8,z+.026,.067,.333,.024)
  }
  function reed(x,z){
   for(let j=-1;j<=1;j++){
    const h=.46+rng(Math.floor(x*10+z)+j)*.5;
    ball(j?0x7cbf36:0x399f55,x+.16*j,-.62+h*.54,z,.079,h,.081,0,-j*.29)
   }
   post(0x348c43,x,-.09,z,.036,1.3,.036);
   ball(0x995034,x,.61,z,.103,.26,.10)
  }
  // Offset large props enough to leave a clear silhouette for each player.
  if(id===30){
   lagoon(0x298c89,0x49b3a1,0x126c6b);
   for(const sign of [-1,1]){
    for(let j=-4;j<=4;j++){
     const x=sign*(6.6+.49*cos(j*3)),z=j*1.25;
     bush(x,-.61,z,.77+.43*rng(j));if(j%2)reed(5.64*sign,z)
    }
    for(let i=0;i<5;i++)bush(sign*(i+.55)*1.19,-.63,-5.12,.93,0x92cb37,0x378541);
    // Clouds grow heavy with lime rain as the safe-zone clock runs down.
    piece(2.94*sign,.53,-4.36,()=>{
     for(let j=-2;j<=2;j++)ball(j%2?0xd9dbff:0xacb8fc,j*.44,.11*(2-Math.abs(j)),0,.54,.32+.105*(2-Math.abs(j)),.45);
     for(const k of [-1,1]){
      ball(grape,.2*k,.39,.53,.053,.104,.05);
      ball(0x819cce,.33*k,.22,.49,.096,.045,.054)
     }
     ball(grape,0,.199,.485,.058,.073,.053);
     for(let j=-3;j<=3;j++)ball(j%2?0xb5da04:0xa6ea28,j*.34,-.28-.10*(j%2),.061,.11,.19,.11)
    },(node,w,t)=>{
     const f=Math.min(1,Math.max(0,1-(w.play.end-(w.visualT??w.t))));
     node.position.y=.54-.18*f+.062*sin(3*t+sign);
     node.rotation.z=.048*sin(t*(2+f*8));node.rotation.x=-.65
    })
   }
  }
  if(id===31){
   land(0x1a1540,0x160f30);
   for(const d of [-1,1]){
    const light=flat(d===1?0x46d5ee:0xff66bd);
    for(let j=0;j<6;j++){
     const x=d*(5.98+j*1.42);
     box(0x362270,x,-.67,0,1.32,.2,10);
     box(light,x+.5*d,-.558,0,.046,.03,9.94)
    }
    for(const h of [-1,1]){
     // Tower speakers aim inward; their cones face the TV.
     const x=d*6.3,z=h*2.69;
     box(0x572b84,x,.08,z,1.39,1.74,1.12);
     box(0x2a1559,x,.409,z+.43,1.19,1.73,.57,0,0,-.57);
     for(let j=0;j<2;j++){
      const y=.29+j*.71,v=z+1.03-j*.44;
      for(const [c,r,u] of [[light,.484,0],[0x1f1649,.418,.038],[0x754a9d,.263,.07],[light,.177,.104]]){
       ball(c,x,y+u,v+u,r,r,.128,0,0,-.62)
      }
     }
    }
   }
   // The same downbeat as the lights on the floor, even after a rejoin.
   const pose=new T.Object3D(),bars=new T.InstancedMesh(kit.block,flat(0xffffff),18),color=new T.Color();
   bars.frustumCulled=false;root.add(bars);
   let last=-1;
   moving.push((w,t)=>{
    const q=w.play,delta=(w.visualT??w.t)-(q.drop??q.end-.65),cue=delta>=0?1:0;
    for(let j=0;j<18;j++){
     const h=still?1:1+.36*sin(j*1.8+t*6)+.26*Math.cos(delta*Math.PI*5);
     pose.position.set((j<9?-1:1)*(1.37+(j%9)*.422),h*.5-.73,-4.38);
     pose.scale.set(.326,h,.415);pose.updateMatrix();bars.setMatrixAt(j,pose.matrix);
     if(cue!==last)bars.setColorAt(j,color.set(cue?0xffbc42:0x32eedc))
    }
    if(cue!==last){bars.instanceColor.needsUpdate=true;last=cue}
    bars.instanceMatrix.needsUpdate=true
   })
  }
  if(id===32){
   land(0xdd7774,0xb85168);
   for(let i=-11;i<=11;i++)box(flat(0xe9898b),i*1.5,-.768,0,.75,.012,22);
   for(let i=-6;i<=6;i++)box(flat(0xf39496),0,-.757,i*1.5,34,.013,.75);
   for(const sign of [-1,1]){
    // Triple-layer anniversary cake with pearl icing and tiny strawberries.
    const x=6.92*sign,z=-1.6;
    post(0xf9ede6,x,-.62,z,1.54,.28,1.54);
    for(let j=0;j<3;j++){
     const r=1.23-.28*j,y=-.26+.54*j;
     post(0xc27451,x,y,z,r,.56,r);
     post(j===1?0xffbebe:0xf9ecbc,x,y+.21,z,r+.03,.16,r+.03);
     post(0xe94d73,x,y-.061,z,r+.02,.081,r+.02);
     for(let k=0;k<11;k++){
      const a=tau*k/11;
      ball(ivory,x+.977*r*sin(a),y+.19,z+.977*r*cos(a),.157,.181,.16)
     }
    }
    for(let k=-1;k<=1;k++){
     ball(0xef3157,x+.32*k,1.26,z+.16*cos(k*PI),.198,.261,.203);
     ball(leaf,x+.32*k,1.48,z+.16*cos(k*PI),.125,.057,.115)
    }
    for(let j=0;j<3;j++){
     const q=6.2*sign,r=.81+j*.86;
     const c=[0x93e1cf,0xae7add,0xffbf42][j];
     for(let i=-1;i<=1;i++)ball(i?c:ivory,q,-.55+i*.09,r,.429,i?.136:.094,.426)
    }
   }
   for(let j=-7;j<=7;j++){
    const x=j*.732;
    box(j%2?0xff5679:ivory,x,.67,-4.98,.738,.21,1.57,0,0,.24);
    ball(j%2?0xff5679:ivory,x,.427,-4.26,.366,.235,.13)
   }
  }
  if(id===33){
   lagoon(0x1b83ae,0x4fb9d0,0x15669b);
   for(const d of [-1,1]){
    // Picket bridges and reeds at the waterline.
    for(let j=0;j<14;j++){
     const x=d*6.8,z=j*.52-3.32;
     box(j%2?0xda8a53:0xf1af68,x,-.26,z,1.97,.24,.49);
     if(j%4===1){
      post(bark,x+d*.86,-.15,z,.142,1.14,.142);
      post(ivory,x+d*.86,.19,z,.146,.103,.146);
      reed(d*5.57,z)
     }
    }
    for(let j=0;j<5;j++){
     const x=d*(.8+1.13*j);
     reed(x,-5.12);
     ball(0x7f9fae,x,-.58,-4.88,.579,.57,.564)
    }
    for(let j=0;j<8;j++){
     const x=d*(6.8+.98*sin(j*3.2)),z=j*.43+4.46;
     ball(0x46ad64,x,-.746,z,.56,.064,.39)
    }
   }
  }
  if(id===34){
   lagoon(0x2dbbbd,0x8feeda,0x19799c);
   for(const d of [-1,1]){
    const x=7.66*d;
    ball(0xd49058,x,-.76,-.25,2.36,.72,5.28);
    ball(0xffde82,x,-.59,-.25,2.24,.76,5.03);
    palm(x,-.16,-2.81,2.27);
    parasol(d*6.95,.066,1.97,1.43,d<0?berry:0x1384df);
    box(ivory,d*7.23,.218,.42,1.2,.068,1.94,.14);
    for(let j=-2;j<=2;j++)box(0x1bb1cd,d*7.23+j*.049,.263,.42+j*.349,1.19,.051,.162,.14);
    // Recessed back nets are behind the upright posts and the scoring plane.
    for(let j=-6;j<=6;j++)box(0xf0f4ef,5.34*d,.198,j*.249,.033,.58,.032);
    for(let j=0;j<4;j++)box(ivory,5.34*d,j*.18-.06,0,.033,.033,3.03);
    for(const side of [-1,1]){
     box(d<0?berry:0x1277cd,5.12*d,.48,1.55*side,.69,.086,.089);
     post(ivory,5.4*d,.141,1.55*side,.061,.82,.061)
    }
   }
   for(let j=-7;j<=7;j++){
    const x=j*.778;
    box(j%2?0xab6639:0xb77e41,x,-.335,-4.79,.74,.26,1.25);
    if(j%3===0)post(ivory,x,.015,-4.47,.106,.71,.106)
   }
  }
  if(id===35){
   lagoon(0xa352b6,0xd379c0,0x723494);
   for(let j=0;j<44;j++){
    const a=tau*j/44,x=5.16*Math.min(1,Math.max(-1,1.36*sin(a))),z=4*Math.min(1,Math.max(-1,1.4*cos(a)));
    ball(j%3?0xbb66ed:0xe089e2,x,-.219,z,.43,.32,.36)
   }
   for(const d of [-1,1]){
    for(let j=0;j<7;j++){
     const x=d*(6.6+.58*sin(j*3.38)),z=j*1.5-4.73;
     ball(0x84419f,x,-.716,z,.94,.065,.81);
     const h=.64+rng(j)*1.31;
     piece(x,-.72,z,()=>{
      ball(j%2?0xe03e8a:0xd960a9,0,h*.33,0,.854,h*.65,.837);
      ball(0xffb3db,-.32,h*.8,.29,.159,.126,.126);
      for(const i of [-1,1])ball(grape,.172*i,h*.58,.737,.067,.101,.052);
      ball(0x9ad645,0,h,0,.32,.081,.27)
     },(node,w)=>{
      const q=w.play,delta=(w.visualT??w.t)-(q.launch??-3)-.074*j;
      const f=delta>0&&delta<.7&&!still?sin(18*delta)*(.7-delta)*.47:0;
      node.scale.set(1-.54*f,1+f,1-.54*f)
     })
    }
    for(let j=0;j<7;j++)ball(j%2?0xdba2ee:0xd87ed9,d*(.36+.78*j),-.46,-4.56,.55,.48,.5)
   }
  }
  if(id===36){
   lagoon(0x247385,0x37919d,0x155a78);
   const block=0x98ace3;
   for(const d of [-1,1]){
    const x=d*6.44;
    for(const v of [-1,1]){
     const z=v*3.41;
     post(0x697fbd,x,-.19,z,.88,1.21,.88);
     post(block,x,.403,z,.951,.31,.951);
     for(let j=0;j<9;j++){
      const a=tau*j/9;
      box(0xbacedf,x+.821*sin(a),.7,z+.821*cos(a),.32,.34,.36,a)
     }
     cone(0x5638a3,x,.91,z,.779,1.04,.779);
     flag(x,1.31,z,d<0?0xf53674:0x1986ee)
    }
    box(block,x,-.31,0,1.32,.92,5.7);
    for(let j=-4;j<=4;j++)box(0xbacedf,x+.51*d,.296,j*.613,.298,.32,.354);
    const gate=piece(x,.176,0,()=>{
     box(0xac622e,0,0,0,1.62,.09,5.02);
     box(0xdf2c65,0,.054,0,1.41,.038,4.86);
     for(const k of [-1,1])box(0xffc02f,.59*k,.082,0,.047,.012,4.79)
    },(node,w)=>node.visible=w.play.dir===d);
    gate.visible=false
   }
   box(0x859cd3,0,-.27,-4.81,11.65,1.1,.75);
   for(let j=-7;j<=7;j++)box(block,j*.74,.44,-4.83,.378,.35,.59)
  }
  if(id===37){
   land(0x6c52b0,0x513692);
   for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
     const z=i*1.03;
     box(i%2?0xb373bb:0x994c9a,sign*7.5,-.52,z,4.3,.35,.99);
     post(0x573193,sign*6.18,-.195,z,.466,.329,.466);
     ball([0xca427f,0x239cd6,0xdea74f,0x7fa846][(i+4)%4],sign*6.18,.089,z,.425);
     ball(ivory,sign*6.18-.194,.389,z+.152,.099,.062,.073)
    }
    const x=sign*7.83;
    for(let j=-1;j<=1;j++){
     const z=j*2.9;
     post(ivory,x,.368,z,.1,1.55,.1);
     const pop=piece(x,1.22,z,()=>{
      ball(0xf9ddd1,0,0,0,.91,.91,.22);
      for(let k=0;k<23;k++){
       const a=k*.55,r=.12+.029*k;
       ball(j%2?0xd83a72:0x27bcb8,r*sin(a),r*cos(a),.152,.131,.132,.083)
      }
     },(node,w,t)=>node.rotation.z=sign*t*.55);
     pop.rotation.x=-.77
    }
   }
   for(let i=-11;i<=11;i++){
    box(i%2?ivory:0xe85ca6,.467*i,.03,-4.58,.44,.55,.82,0,0,.29)
   }
  }
  if(id===38){
   lagoon(0x22a9b5,0x75d4db,0x076771);
   for(const sign of [-1,1]){
    const x=7.13*sign;
    ball(0xb58843,x,-.721,0,2.21,.673,6.14);
    ball(0x7dbd3b,x,-.596,0,2.142,.75,5.81);
    // Kidney shaped sand traps and scalloped ornamental greens.
    for(const k of [-1,1]){
     ball(0xc09133,x+.42*k,.115,2+.57*k,.819,.134,.989);
     ball(0xffdb8c,x+.42*k,.163,2+.57*k,.76,.112,.88);
     bush(x+.74*k,-.061,-3.18,.81)
    }
    for(let i=-2;i<=2;i++){
     const u=sign*(5.58+.126*cos(i)),z=i*1.65;
     bush(u,-.318,z,.476)
    }
    // Miniature clubhouse, gable roof and striped veranda.
    box(ivory,x,.617,-1.16,1.93,1.22,1.59);
    box(0x385f69,x,.549,-.368,.486,.881,.078);
    for(const i of [-1,1]){
     box(0x4e3050,x+i*.585,.682,-.363,.36,.474,.08);
     box(0x87e4ed,x+i*.585,.68,-.309,.287,.383,.039);
     box(0xd64b38,x+i*.552,1.493,-1.14,1.42,.148,2.02,0,-i*.51)
    }
    for(let j=-3;j<=3;j++)box(j%2?0x2a8f85:ivory,x+.29*j,1.063,-.189,.294,.076,.598,0,0,.28);
    flag(x,1.78,-1.19,berry);
    for(let i=0;i<6;i++){
     const u=sign*(.51+i*.973);
     bush(u,-.491,-4.58,.626,0x80c741,0x358340);
     if(i===0||i===4){
      post(bark,u,-.1,-4.87,.094,.85,.094);
      cone(0x298159,u,.453,-4.87,.541,1,.541);
      cone(0x5db546,u,.853,-4.87,.427,.96,.427)
     }
    }
   }
  }
  if(id===39){
   lagoon(0x2b9ace,0x7bd6d6,0x1858a0);
   for(const d of [-1,1]){
    box(0xf0c195,d*7.22,-.433,0,2.51,.58,14.74);
    for(let j=-6;j<=6;j++)box(j%2?0xeac985:0xe4b96e,d*7.22,-.1,.98*j,2.47,.125,.943);
    for(const k of [-1,1]){
     const x=d*7.22,z=k*2.14;
     box(ivory,x,.053,z,.895,.187,1.48);
     box(ivory,x,.27,z-.94,.895,.145,.813,0,0,.66);
     const ink=d<0?0xf06886:0x22b1ce;
     for(let j=-1;j<=1;j++){
      box(ink,x+.271*j,.156,z,.142,.026,1.483);
      box(ink,x+.271*j,.349,z-.887,.142,.021,.811,0,0,.66)
     }
     parasol(d*6.88,-.081,z-1.08,1.34,ink)
    }
    palm(d*6.63,-.21,3.99,1.89);
    for(let i=0;i<6;i++){
     const x=d*(.68+.861*i);
     ball(i%2?ivory:0xf37959,x,-.563,-4.733,.408,.277,.281)
    }
   }
  }
  batchParts(fixed);
  return (w,t)=>{for(const step of moving)step(w,still?0:t)}
 }
 // Keep this client-only. Simulation, hints, and the canvas fallback have
 // no dependency on a 3D engine and share the same timing as the room.
 for(let id=30;id<=39;id++){
  const game=games[id],create=game.art;
  game.art=(root,A)=>{
   const draw=create(root,A),animate=environment(id,root,A);
   return (w,t,me)=>{draw(w,t,me);animate(w,t)}
  }
 }
})();
