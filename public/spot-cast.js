// Spotlight engine, part 5 of 6: actors. The twenty mascots keep their
// models. Weight, lean, stretch, footwork and recoil are layered on here.
(()=>{
 const S=globalThis.Spot,{Spring,clamp,damp,turn,ease,lerp,rnd}=S,{sin,cos,abs,max,min,hypot,atan2,PI}=Math;
 function create(T,scene,kit,juice,{puppet,inks}){
  const root=kit.group(scene),seats=[];
  const blobs=kit.batch(root,'plane',16,{kind:'glow'});
  blobs.mesh.material=new T.MeshBasicMaterial({map:kit.soft,color:0xffffff,transparent:true,opacity:.42,depthWrite:false});blobs.mesh.renderOrder=1;
  // Own-player marker: a floor ring and a bobbing pointer.
  const halo=new T.Mesh(new T.RingGeometry(.78,1,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:S.ink.mint,transparent:true,opacity:.95,depthWrite:false}));
  halo.renderOrder=2;root.add(halo);
  const back=new T.Mesh(new T.RingGeometry(.7,1.09,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:S.ink.night,transparent:true,opacity:.5,depthWrite:false}));
  back.renderOrder=1;root.add(back);
  const arrow=new T.Mesh(new T.ConeGeometry(.15,.27,4).rotateX(PI),new T.MeshBasicMaterial({color:S.ink.mint}));root.add(arrow);
  // A dark shell keeps the pointer visible against mint and pale scenery.
  const shell=new T.Mesh(arrow.geometry,new T.MeshBasicMaterial({color:S.ink.night,side:T.BackSide}));shell.scale.setScalar(1.45);arrow.add(shell);
  function seat(i){
   if(seats[i])return seats[i];
   const base=kit.group(root),lean=kit.group(base),body=kit.group(lean);
   body.rotation.order='YXZ';
   return seats[i]={i,base,lean,body,models:{},model:null,yaw:0,x:0,z:0,ox:0,oz:0,hx:0,hz:0,held:false,step:0,air:false,
    squash:new Spring(0,5.2,.34),bankX:new Spring(0,4.2,.42),bankZ:new Spring(0,4.2,.42),hop:new Spring(0,4.6,.5),ink:inks?.[i]??0xffffff}
  }
  function costume(a,k){
   if(a.model?.k===k)return a.model;
   for(const m of Object.values(a.models))m.root.visible=false;
   // A costume has one owner. Take it back from a seat that swapped.
   for(const o of seats)if(o&&o!==a&&o.models[k]&&o.model?.k!==k){a.models[k]=o.models[k];delete o.models[k];break}
   const m=a.models[k]??=puppet(a.body,k,false);
   if(m.root.parent!==a.body)a.body.add(m.root);
   m.root.visible=true;m.shade.visible=false;if(m.fuzz)m.fuzz.visible=false;
   m.root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=o.parent===m.head||o.parent===m.rig;o.receiveShadow=false}});
   return a.model=m
  }
  function reset(){for(const a of seats)if(a){a.fresh=true;a.ox=a.oz=0;a.held=false;for(const s of [a.squash,a.bankX,a.bankZ,a.hop])s.set(0)}}
  const sizeFor=n=>n>8?.41:n>5?.47:.525;
  // One pass over every seat. `view.pose` runs last and may override.
  function update(w,ctx,view){
   const {t,dt,me,people,still}=ctx,def=globalThis.PartyCore.festival.games[w.g]||view,n=w.b.length;
   blobs.begin();halo.visible=back.visible=arrow.visible=false;
   for(let i=0;i<max(seats.length,n);i++){
    const p=w.b[i],person=people[i];
    if(!p||!person||p.left||p.out||person.left){if(seats[i])seats[i].base.visible=false;continue}
    const a=seat(i),m=costume(a,person.char),fresh=a.fresh!==false;a.fresh=false;
    a.base.visible=true;a.body.visible=true;
    const place=def.scenePose?.(w,p,i,me)||null;
    if(place?.hidden){a.base.visible=false;continue}
    const X=place?.x??p.x,Z=place?.z??p.z,Y=(place?.y??0)+(place?0:(def.height?.(w,p)??0)+(p.stageY||0)),size=(place?.scale??sizeFor(n)*(i===me?1.05:1));
    // Hit-stop holds the drawn body at the contact point. The difference is
    // paid back over about 90 ms, so the drawn and true positions reunite.
    if(juice.frozen(i)&&!fresh){if(!a.held){a.held=true;a.hx=a.x;a.hz=a.z}a.ox=a.hx-X;a.oz=a.hz-Z}
    else{a.held=false;a.ox=damp(a.ox,0,26,ctx.gap??dt);a.oz=damp(a.oz,0,26,ctx.gap??dt)}
    if(hypot(a.ox,a.oz)>2.6)a.ox=a.oz=0;
    a.x=X+a.ox;a.z=Z+a.oz;a.y=Y;a.size=size;
    const vx=place?0:p.vx||0,vz=place?0:p.vz||0,speed=hypot(vx,vz),run=speed>.35&&!p.dizzy;
    // Face travel, but keep a cheek towards the lens so faces stay readable.
    const goal=place?place.yaw??0:run?atan2(p.dx||vx,p.dz||vz)*.8:a.yaw*.0+clamp(turn(0,a.yaw),-.7,.7)*.5;
    a.yaw=fresh?goal:a.yaw+turn(a.yaw,goal)*(1-Math.exp(-dt*(run?17:6)));
    const shoved=p.shoveUntil!=null&&t-p.shoveAt<.34,age=shoved?t-p.shoveAt:9;
    const since=(ctx.now-(p.stamp??-1e9))/1000,spinning=p.dizzy>0;
    let mood='',amount=0;
    if(shoved||p.hit>.1){mood='bonk';amount=shoved?1-age/.34:p.hit}
    else if(p.flashUntil>w.t&&p.flash?.includes('+'))mood='laugh';
    else if(since>=0&&since<.3&&!place){mood='poke';amount=sin(PI*since/.3)}
    m.animate(still?1.2:t+i*.21,mood,still?0:amount,!still&&run);
    a.body.position.set(0,0,0);a.body.scale.setScalar(size);a.body.rotation.set(-.13*max(0,cos(a.yaw)),a.yaw,0);
    a.lean.position.set(0,0,0);a.lean.rotation.set(0,0,0);a.lean.scale.set(1,1,1);
    if(!still){
     // Bodies tip into acceleration and rock back when they stop.
     a.bankZ.step(dt,clamp(-vx*.05,-.34,.34));a.bankX.step(dt,clamp(vz*.045,-.3,.3));a.squash.step(dt,0);a.hop.step(dt,0);
     a.lean.rotation.z=a.bankZ.x;a.lean.rotation.x=a.bankX.x;
     const q=clamp(a.squash.x,-.45,.5);
     a.lean.scale.set(1+q*.55,1-q,1+q*.55);
     if(run&&!shoved){
      const cadence=9+speed*1.15;a.step+=dt*cadence;
      m.feet.forEach((f,j)=>{const s=sin(a.step+j*PI);f.rotation.x=s*.85;f.position.y+=.2*max(0,s);f.position.z+=.12*cos(a.step+j*PI)});
      a.lean.position.y+=abs(sin(a.step))*.07*size*2;
      if(speed>5&&Math.floor(a.step/PI)!==a.foot){a.foot=Math.floor(a.step/PI);juice.dust(a.x,a.z,2,ctx.dust,vx/speed,vz/speed)}
     }
     if(shoved){a.lean.position.y+=.34*sin(PI*clamp(age/.27));a.lean.rotation.z-=Math.sign(p.shoveX||1)*.62*sin(PI*clamp(age/.3));a.lean.rotation.x+=Math.sign(p.shoveZ||0)*.4*sin(PI*clamp(age/.3))}
     if(spinning)a.body.rotation.y+=t*11;
     a.lean.position.y+=max(0,a.hop.x)
    }
    a.lean.rotation.x+=p.stagePitch||0;a.lean.rotation.z+=p.stageRoll||0;if(p.stageScale)a.lean.scale.multiplyScalar(p.stageScale);
    view.pose?.(w,p,i,a,ctx);
    a.base.position.set(a.x,a.y,a.z);a.base.scale.setScalar(1);
    if(i===me&&!place&&view.front!==0){
     // Slide my body along its own line of sight. It covers the same pixels,
     // but wins the overlap, so a scrum can never swallow the local player.
     const eye=ctx.cam.cam.position,D=eye.distanceTo(a.base.position),d=view.front??.9;
     a.base.position.lerp(eye,d/D);a.base.scale.setScalar(1-d/D)
    }
    if(view.shadows!==false&&!place){
     const h=clamp(a.y+a.lean.position.y,0,2),r=size*(1.7-.45*h);
     blobs.put(0x160a33,a.x,(view.floor?.(a.x,a.z,w)??0)+.03,a.z,r*2.1,1,r*1.6)
    }
    if(i===me&&view.marker!==false){
     const y=(place?a.y:(view.floor?.(a.x,a.z,w)??0))+.045,r=size*(1.32+(still?0:.05*sin(t*5)));
     halo.visible=back.visible=!place;arrow.visible=!(ctx.arrowHide>0);
     halo.position.set(a.x,y,a.z);halo.scale.set(r,1,r*.82);back.position.set(a.x,y-.006,a.z);back.scale.copy(halo.scale);
     arrow.position.set(a.x,a.y+a.lean.position.y+size*(place?2.9:2.75)+(view.arrow?.(w,ctx)||0)+(still?0:.07*sin(t*6)),a.z);arrow.rotation.y=still?0:t*2.4
    }
   }
   blobs.end()
  }
  return {root,seats,seat,update,reset,sizeFor,
   // Springs a view can poke. n>0 squashes, n<0 stretches.
   squash(i,n=.3){seat(i).squash.kick(n*30)},
   hop(i,n=.3){seat(i).hop.kick(n*28)},
   lean(i,dx,dz,n=.3){const a=seat(i);a.bankZ.kick(-dx*n*26);a.bankX.kick(dz*n*26)}}
 }
 S.cast={create}
})();
