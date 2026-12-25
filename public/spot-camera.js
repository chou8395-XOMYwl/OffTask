// Spotlight engine, part 2 of 6: the camera rig.
// Rules that keep a moving camera playable on a touch stick:
//  - it never yaws, so up on the stick is always up on the screen;
//  - the local player can never leave the safe area, whatever a shot asks;
//  - shake is short, noise based and rolls the lens rather than the floor;
//  - reduced motion gets one still frame that contains the whole arena.
(()=>{
 const S=globalThis.Spot,{clamp,Spring,noise,ease}=S,{sin,cos,tan,max,min,abs,PI}=Math,RAD=PI/180;
 const FOV=31;
 // Screen area not covered by the score ribbon or by thumbs, in 0..1.
 function safeArea(w,h,phone,preview,buttons){
  if(preview)return {top:.05,bottom:.06,side:.02};
  const tall=w/h<=1;
  if(tall)return {top:max(.165,92/h),bottom:phone?.335:.13,side:.025};
  return {top:h<=440?.22:.138,bottom:phone?(buttons?max(.245,52/h+.16):.12):.1,side:.02}
 }
 function create(T){
  const cam=new T.PerspectiveCamera(FOV,1,.5,140);
  const x=new Spring(0,1.7,1),y=new Spring(.4,1.7,1),z=new Spring(0,1.7,1);
  const dist=new Spring(20,1.45,1),pitch=new Spring(50*RAD,1.3,1);
  const push=new Spring(0,4.4,.42),roll=new Spring(0,2.6,.5);
  const kx=new Spring(0,6.2,.38),ky=new Spring(0,6.2,.38);
  let trauma=0,clock=0,first=true,w=1,h=1,safe=safeArea(1,1),hero=null,lead={x:0,z:0},intro=0;
  const state={dist:20,pitch:50*RAD,x:0,y:.4,z:0,unit:50,trauma:0,span:10};
  // Smallest distance that shows every point, with the target slid along
  // the view's vertical so the safe rectangle is used top and bottom.
  function fit(points,tilt,cx,span){
   const s=sin(tilt),c=cos(tilt),tv=tan(FOV*RAD/2),th=tv*w/h;
   const hv=1-safe.top-safe.bottom,hw=1-2*safe.side;
   let slide=0,d=6;
   for(let k=0;k<7;k++){
    let up=0,down=0;d=6;
    for(const p of points){
     const px=p.x-cx,py=(p.y||0)-.4,pz=p.z-slide;
     const u=py*c-pz*s,f=-py*s-pz*c;
     // Points beyond the followed window are allowed to leave sideways.
     const reach=min(abs(px),span/2);
     d=max(d,reach/(th*hw)-f,abs(u)/(tv*hv)-f);
     const need=abs(u)/(tv*hv)-f;
     if(u>0)up=max(up,need);else down=max(down,need)
    }
    if(abs(up-down)<.02)break;
    slide+=(down-up)*tv*hv/(2.2*s+.35)
   }
   return {d,z:slide}
  }
  function resize(width,height,phone,preview,buttons){
   w=width;h=height;safe=safeArea(w,h,phone,preview,buttons);
   cam.aspect=w/h;first=true
  }
  // shot: {points, tilt, span, x, z, zoom, roll, lead}
  function update(dt,shot,me,still){
   clock+=dt;
   const tilt=clamp(shot.tilt??50,3,80)*RAD,span=shot.span??99;
   let cx=shot.x??0;
   const f=fit(shot.points,tilt,cx,span);
   let d=f.d/(still?1:shot.zoom??1),cz=f.z+(still?0:shot.z??0),cy=.4+(shot.y??0);
   if(hero&&!still){
    hero.left-=dt;
    const k=ease.inOut(clamp(min(hero.left/.32,(hero.len-hero.left)/.22)))*hero.amount;
    cx+=(hero.x-cx)*k;cz+=(hero.z-cz)*k*.8;d*=1-.42*k;
    if(hero.left<=0)hero=null
   }
   // A short look-ahead in the running direction, never a yaw.
   const L=shot.lead??.2;
   lead.x+=((me?clamp(me.vx||0,-6,6)*L:0)-lead.x)*(1-Math.exp(-dt*3.2));
   lead.z+=((me?clamp(me.vz||0,-6,6)*L*.6:0)-lead.z)*(1-Math.exp(-dt*3.2));
   if(!still){cx+=lead.x;cz+=lead.z*.5}
   if(first||still){
    x.set(cx);y.set(cy);z.set(cz);dist.set(d);pitch.set(tilt);first=false;
    if(still){trauma=0;push.set(0);roll.set(0);kx.set(0);ky.set(0)}
   }
   x.step(dt,cx);y.step(dt,cy);z.step(dt,cz);dist.step(dt,d);pitch.step(dt,tilt);
   push.step(dt,0);kx.step(dt,0);ky.step(dt,0);roll.step(dt,still?0:(shot.roll??0)*RAD);
   intro=max(0,intro-dt);
   trauma=max(0,trauma-dt*1.75);
   const D=dist.x*(1-clamp(push.x,-.2,.3))*(1+(still||shot.steady?0:.24*ease.in(intro/.9))),a=pitch.x;
   const tv=tan(FOV*RAD/2),th=tv*w/h;
   let X=x.x;
   if(me&&!still){
    // Hard guard. The springs may lag a dash, the player may not be lost.
    // On compact landscape phones the steering pad and skill button
    // sit inside the picture. Keep the player between the two thumbs.
    const inset=shot.thumbGuard&&w>h&&w<=640?.27:safe.side;
    const depth=D-(me.z-z.x)*cos(a),half=max(.4,depth*th*(1-2*inset)-.62);
    X=clamp(X,me.x-half,me.x+half)
   }
   const q=trauma*trauma,amp=q*D*.0135;
   const sx=noise(clock*21,1)*amp+kx.x,sy=noise(clock*19,2)*amp+ky.x;
   const tx=X+sx,ty=y.x,tz=z.x+sy;
   cam.position.set(tx,ty+D*sin(a),tz+D*cos(a));
   cam.up.set(0,1,0);cam.lookAt(tx,ty,tz);
   cam.rotateZ(roll.x+noise(clock*17,3)*q*.021);
   // Move the optical centre, not the horizon, onto the safe rectangle.
   cam.setViewOffset(w,h,0,-(safe.top-safe.bottom)*h/2,w,h);
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   Object.assign(state,{dist:D,pitch:a,x:tx,y:ty,z:tz,unit:h/(2*D*tv),trauma,span:2*D*th})
  }
  const v=new T.Vector3();
  function project(px,pz,py=.14){
   v.set(px,py,pz).applyMatrix4(cam.matrixWorldInverse);
   const depth=max(.1,-v.z);
   v.applyMatrix4(cam.projectionMatrix);
   return [(v.x+1)*w/2,(1-v.y)*h/2,h/(2*depth*tan(FOV*RAD/2))]
  }
  return {
   cam,state,resize,update,project,
   get safe(){return safe},
   reset(){first=true;trauma=0;hero=null;lead={x:0,z:0};push.set(0);roll.set(0);kx.set(0);ky.set(0);intro=.9},
   // 0..1. Adds up, then falls away in about half a second.
   shake(n){trauma=min(1,trauma+n)},
   // Shove the lens along a floor direction. Good for a hit's direction.
   kick(dx,dz,n=.2){kx.kick(dx*n*30);ky.kick(dz*n*30)},
   // Positive pushes in, negative breathes out.
   punch(n=.06){push.kick(n*32)},
   tip(deg){roll.kick(deg*RAD*14)},
   // Brief close-up on a result. Never use it while input still matters.
   hero(px,pz,secs=1,amount=1){hero={x:px,z:pz,left:secs,len:secs,amount}}
  }
 }
 S.camera={create,safeArea,FOV}
})();
