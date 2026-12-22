// Drawn Together • use the public pen strokes as actual 3D toy parts.
// Betting never examines secret speeds or individual picks. The final
// sprint uses the same race clock and lane order as the flat fallback.
(()=>{
 const {PI,min,max,sin,cos}=Math;
 const clip=x=>min(1,max(0,x));
 const colors=[0xf23486,0x1688ff,0x04b78a],pale=[0xffd5ea,0xcbf5ff,0xc1ffdf];
 const white=0xfffbf1,gold=0xffcb22,ink=0x321345;
 function progress(time,speed,fastest,j,end=7){
  const f=clip((time-1)/(end-1));
  return clip(f*(1-(1-speed/fastest)*(.28+.72*f**5))+.045*sin(f*PI)*sin(time*3+j*3))
 }
 function create(scene,A){
  const {T,group,mesh,box,mat,cyl,shadow,oval,fuse}=A;
  const root=group(scene),transform=new T.Object3D();
  root.visible=false;
  const round=new T.SphereGeometry(1,8,5);
  const stem=new T.CylinderGeometry(1,1,1,8,1,true);
  const paper=new T.PlaneGeometry(1,1);
  // Give strokes round caps and a continuous, raised dark rim. Reuse the
  // same buffers for every round, even if all twelve players draw 260 points.
  function sketch(parent,color,id){
   const model=group(parent,0,[22,-7,-31,39][id],0);
   const layer=(geo,c)=>{
    const shape=new T.InstancedMesh(geo,mat(c),260);
    shape.frustumCulled=false;model.add(shape);return shape
   };
   const strokes=[layer(stem,ink),layer(stem,color)],caps=[layer(round,ink),layer(round,color)];
   function add(part,x,y,z,a,w,h,d){
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    transform.rotation.z=a;transform.updateMatrix();part.setMatrixAt(part.count++,transform.matrix)
   }
   function draw(path=[]){
    model.visible=path.length>0;
    let px,py;
    for(let k=0;k<2;k++){
     const w=k?1.73:2.85,z=k?1.74:0,line=strokes[k],end=caps[k];
     line.count=end.count=0;
     for(let n=0;n<path.length&&n<260;n++){
      const v=path[n],x=(v%100-50)*.66,y=(50-Math.floor(v%10000/100))*.421;
      if(n&&v<10000){
       const dx=x-px,dy=y-py,len=Math.hypot(dx,dy);
       if(len>.02)add(line,(px+x)*.5,(py+y)*.5,z,Math.atan2(-dx,dy),w,len,w)
      }
      add(end,x,y,z,0,w,w,w);
      px=x;py=y
     }
     end.instanceMatrix.needsUpdate=line.instanceMatrix.needsUpdate=true
    }
   }
   return {model,draw}
  }
  function badge(parent,id){
   const sign=group(parent,30,-76,1);
   mesh(sign,cyl,ink,0,-4,-2,24,6,24).rotation.x=PI/2;
   mesh(sign,cyl,colors[id],0,0,0,23,6,23).rotation.x=PI/2;
   // Keep the lane number in the geometry so it scales with the TV track.
   const c=document.createElement('canvas');c.width=c.height=96;
   const ctx=c.getContext('2d');
   ctx.font='1000 78px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';
   ctx.fillText(id+1,48,76);
   const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
   mesh(sign,paper,m,0,0,4,40,40,1);return sign
  }
  function lane(j){
   const set=group(root,0,-j*150,0),color=colors[j];
   const road=group(set,0,-115,0);road.rotation.x=.56;
   // The toys rotate on a plinth while players choose their racer. All
   // presenters get the same motion before the starting signal.
   const stand=group(set,0,-108,0);stand.rotation.x=.38;
   for(const [y,r,h,c] of [[-6,52,13,ink],[0,51,8,color],[4,49,3,white],[6,44,2,gold]]){
    mesh(stand,cyl,c,0,y,0,r,h,r)
   }
   fuse(stand,'theaterPlinth'+j);
   const halo=group(set,0,-61,-29);
   for(let n=0;n<14;n++){
    const a=n*PI/7;
    oval(halo,n%2?white:gold,50*cos(a),50*sin(a),0,2.2,2.2,2.2)
   }
   fuse(halo,'theaterHalo');
   // Track geometry is normalized along X. The width is measured again
   // after a rotation, keeping drawings round even on wider TV screens.
   const strip=group(road);
   box(strip,ink,.5,-5,0,1,9,96);
   box(strip,color,.5,-1.7,0,1,7,94);
   box(strip,white,.5,2.1,39,1,1,3);
   box(strip,white,.5,2.1,-39,1,1,3);
   for(let i=0;i<23;i++)box(strip,pale[j],.021+i*.043,2.15,28,.024,1,3.5);
   fuse(strip,'theaterStrip'+j);
   const finish=group(road,0,3,0);
   for(let i=0;i<12;i++)for(let k=0;k<2;k++)
    box(finish,(i+k)%2?ink:white,4+8*k,0,8*i-44,8,1,8);
   fuse(finish,'theaterLine');
   const backdrop=box(set,mat(pale[j],-1),0,-76,-87,1,150,4);
   // Two low banks of candy hills behind the running surface. One
   // molded piece per lane, stretched with the arena, never the racers.
   const hills=group(set,0,-83,-76);
   for(let k=0;k<9;k++){
    const height=25+(k*13+j*17)%34;
    oval(hills,0xfff8de,k/8,0,-3,.099,height,3);
    oval(hills,pale[j],k/8,-9,0,.087,height,3)
   }
   for(let k=0;k<20;k++){
    const x=(k+.5)/20;
    box(hills,k%2?color:white,x,-4,7,.05,14,4);
    box(hills,ink,x,-12,7,.05,3,4)
   }
   fuse(hills,'theaterHills'+j);
   const salute=group(set);
   for(let k=0;k<18;k++){
    const a=k*2*PI/18,r=50+4*(k%3);
    box(salute,k%3===0?gold:k%3===1?white:color,r*cos(a),r*sin(a),0,5,11,3).rotation.z=a+.62
   }
   fuse(salute,'theaterSalute'+j);
   const pad=shadow(road,111,58);pad.position.y=4.3;
   const baseShadow=shadow(stand,111,64);baseShadow.position.y=7.2;
   // Physical beacons across the rail brighten in step with the same
   // gold interval as the phone's Boost button.
   const bank=group(set);
   for(let k=0;k<6;k++){
    const post=group(bank,k*54,-72,-60);
    box(post,ink,0,0,0,5,42,6);
    box(post,white,0,17,0,12,5,8);
    box(post,ink,0,22,0,15,3,11);
    fuse(post,'theaterPost')
   }
   const lamps=group(bank);
   for(let k=0;k<6;k++)oval(lamps,white,k*54,-44,-60,6,8,6);
   fuse(lamps,'theaterBulbs');
   const lights=lamps.children[0];
   const bob=group(set),sled=group(bob,0,-51,0);
   box(sled,ink,0,0,0,77,9,20);
   box(sled,color,0,3,0,77,5,21);
   for(const x of [-34,34])oval(sled,color,x,2,0,7,6,10);
   for(const x of [-24,24])oval(sled,white,x,-1,11,4,1.9,1);
   fuse(sled,'theaterBoard'+j);
   const wheels=[-26,26].map(x=>{
    const tire=group(sled,x,-3,7);
    for(const [z,r,c] of [[0,8.6,ink],[4,6,white],[7,3.6,color]]){
     mesh(tire,cyl,c,0,0,z,r,5,r).rotation.x=PI/2
    }
    box(tire,white,1.5,0,10,4,1,1);
    fuse(tire,'theaterWheel'+j);
    return tire
   });
   const parts=Array.from({length:4},(_,i)=>{
    const part=sketch(bob,globalThis.PartyCore.racerInk(j,i),i);
    part.model.name='sprintPart'+j+'_'+i;
    return part
   });
   const wake=Array.from({length:3},(_,i)=>box(set,mat(gold,-1),0,0,0,18+i*4,3,3));
   const power=Array.from({length:3},(_,i)=>{
    const light=group(set,70+i*29,-9,6);
    box(light,ink,0,0,0,27,12,4);
    const charge=box(light,color,0,0,2,1,8,2);
    const star=box(light,mat(gold,-1),0,0,4,1,8,2);
    return {light,charge,star}
   });
   const sign=badge(set,j);
   // The last stretch has one distinct toy obstacle per lane. Keep
   // geometry pooled across heats just like the sleds and lane signs.
   const hurdle=group(set);
   if(j===0){
    for(const [z,r,c] of [[0,16,ink],[2,13,0xd26b2a],[4,10,0xffd176],[6,6,0x9b4520],[8,3,0xffd176]])
     mesh(hurdle,cyl,c,0,0,z,r,6,r).rotation.x=PI/2
   }else if(j===1){
    box(hurdle,ink,0,0,0,32,32,12);
    box(hurdle,0xff6339,0,0,6,27,27,4);
    for(const d of [-1,1])box(hurdle,0xffcb62,0,0,9,34,5,3).rotation.z=d*PI/4
   }else{
    for(let i=0;i<3;i++)box(hurdle,ink,0,-8+i*8,0,26,4,4).rotation.z=(i%2?1:-1)*.35;
    for(const y of [-13,13]){
     box(hurdle,ink,0,y,0,36,9,9);
     box(hurdle,0xff4756,0,y,4,31,5,4)
    }
   }
   fuse(hurdle,'sprintObstacle'+j);
   // A dart over the actual obstacle cues its lane independently. The
   // inner light turns mint as soon as the first supporter clears it.
   const dart=group(set);dart.name='jumpCue'+j;
   for(const d of [-1,1]){
    box(dart,ink,d*8,0,0,26,13,4).rotation.z=-d*.58;
    box(dart,mat(gold,-1),d*8,0,4,20,7,3).rotation.z=-d*.58
   }
   return {set,dart,bob,parts,strip,finish,backdrop,hills,salute,pad,power,wake,road,stand,halo,bank,lights,wheels,sign,hurdle}
  }
  const lanes=[0,1,2].map(lane);
  let turn;
  function hide(){root.visible=false;turn=null}
  function frame(change,v){
   const {phase,time,turn:id,race,backers,perfectBoosts,power,gold:lit,winner}=change;
   const {cam,viewH,viewW,mini}=v;
   const C=globalThis.PartyCore,ms=time*1000;
   const finishTime=change.jumps?C.sprintFinishMs/1000:7;
   const run=phase==='race',end=run&&time>=finishTime;
   const height=run?max(race.length*150,544*viewH/viewW):max(150,120*race.length*viewH/viewW);
   const width=height*viewW/viewH,unit=viewH/height;
   const fastest=run?max(...race.map(o=>o.speed||1)):1;
   root.visible=true;
   root.quaternion.copy(cam.quaternion);root.position.copy(cam.position);
   root.translateZ(-22);root.translateX(-viewW/2);root.translateY(unit*75*(run?race.length:1));
   root.scale.setScalar(unit);
   lanes.forEach((lane,j)=>{
    const r=race[j];
    if(!(lane.set.visible=!!r))return;
    const {bob,parts,strip,finish,pad,backdrop,wake}=lane;
    if(id!==turn)parts.forEach((part,k)=>part.draw(r.pieces[k]));
    const gate=run&&change.jumps&&C.sprintObstacle(j,ms);
    const win=end&&(change.winners?.includes(j)??(winner===j)),hit=run&&(lit||gate?.lit),active=run&&time>=1&&!end;
    const d=run?progress(time,r.speed,fastest,j,finishTime):.46;
    const x=run?119+d*(width-235):0,cycle=mini?0:time*15+j*3;
    const cleared=gate&&backers[j].some(i=>change.jumps[i]===1);
    const jump=cleared?clip(1-((ms-gate.close)/420)**2):0;
    const leap=mini?0:win?13*Math.abs(sin(8*time)):active?5*Math.abs(sin(cycle))+21*jump:0;
    lane.hurdle.visible=!!gate&&ms>4900&&ms<gate.close+420;
    lane.dart.visible=!!gate?.lit;
    if(lane.hurdle.visible){
     const passed=clip((ms-gate.close)/420);
     const point=x+gate.travel*min(width-x-68,250);
     lane.hurdle.position.set(point,-110-18*passed,23);
     if(lane.dart.visible){
      lane.dart.position.set(max(point,x+52),-75,47);
      lane.dart.children[1].material=lane.dart.children[3].material=mat(cleared?0x15f8a3:gold,-1)
     }
     lane.hurdle.scale.setScalar(1-passed);
     lane.hurdle.rotation.z=mini?0:j===0?gate.distance*PI*2:cleared?0:passed*1.28
    }
    const span=width/race.length;
    lane.set.position.set(run?0:(j+.5)*span,run?-j*150:0,0);
    lane.sign.position.set(run?30:0,run?-76:-123,run?1:68);
    lane.sign.scale.setScalar(run?1:.805);
    lane.road.visible=lane.bank.visible=run;
    lane.stand.visible=lane.halo.visible=!run;
    lane.halo.rotation.z=mini?0:time*.31;
    lane.bank.position.x=width*.5-135;
    lane.lights.material=mat(hit?0xffbb00:win?gold:0x7f698e,-1);
    lane.wheels.forEach(wheel=>wheel.rotation.z=active&&!mini?-time*14:0);
    backdrop.position.x=run?width*.5:0;backdrop.scale.x=run?width:span+.03;
    strip.scale.x=width;
    lane.hills.visible=run;
    lane.hills.scale.x=width;
    lane.salute.visible=win;
    if(win){
     lane.salute.position.set(x,-68,-34);
     lane.salute.rotation.z=mini?0:(time-finishTime)*.85;
     lane.salute.scale.setScalar(mini?1:.62+.36*clip((time-finishTime)*3))
    }
    backdrop.material=mat(win?0xffe384:hit?0xfff5ae:pale[j],-1);
    finish.position.x=width-75;
    bob.position.set(x,run?-72+leap:-54,6);bob.scale.set(.98,run?.825:.79,1);
    bob.rotation.z=active&&!mini?-.069*cos(cycle):0;
    bob.rotation.y=mini?0:active?-.11:.24*sin(time*1.8+j);
    // Snap parts together in the same order as the drawing board.
    // During a jump the parts lean into the takeoff, then rebound.
    parts.forEach(({model},k)=>{
     const mount=mini||run?1:clip((time-.1*k)/.32);
     const squash=mini?0:.09*jump;
     const size=1-.36*(1-mount)**2+.08*sin(PI*mount);
     model.scale.set(size*(1-squash),size*(1+squash),1);
     model.position.x=mini?0:(k%2?-1:1)*12*(1-mount)**2
    });
    parts[2].model.rotation.z=active&&!mini?.26*sin(cycle):0;
    parts[3].model.position.y=39+(active&&!mini?2*cos(cycle):0);
    pad.position.x=x;pad.scale.x=119-leap*1.3;
    const fans=backers?.[j]||[],bonus=fans.reduce((s,i)=>s+(perfectBoosts?.[i]||0),0)/max(1,fans.length);
    lane.power.forEach(({charge,light,star},i)=>{
     if(!(light.visible=run))return;
     charge.scale.x=max(.01,clip((power?.[j]||0)-i)*23);
     star.scale.x=max(.01,clip(bonus-i)*23);
     for(const p of [charge,star])p.position.x=(p.scale.x-23)/2
    });
    wake.forEach((line,i)=>{
     line.visible=active&&!mini;
     line.position.set(x-56-i*4-6*cos(cycle+i),-86-i*8,8);
     line.material=mat(hit?0xffab00:colors[j],-1)
    })
   });
   turn=id
  }
  return {frame,hide}
 }
 globalThis.PartyTheater={create,progress}
})();
