// Nine open arenas. Keep the scenery and scoring coordinates shared with the
// canvas fallback, but frame these as distinct, reactive Spotlight stages.
(()=>{
 const S=globalThis.Spot,C=globalThis.PartyCore;if(!S||!C)return;
 const {min,max,sin,cos,PI,hypot,atan2}=Math,{ink,clamp,lerp}=S;
 // pitch (TV), mobile span, arena extent, sky, bounce light, trim
 const stages={
  0:[49,7.35,5.3,3.85,0x16a1bf,0x65ded0,0xfff29c,0xff8b33],
  3:[55,7.95,3.95,3.91,0xf04f57,0xffb469,0xffe357,0xe54929],
  4:[48,7.55,5.25,3.94,0x423464,0xbd63a0,0xf4a578,0xffba36],
  5:[51,7.6,5.34,3.84,0x5065ed,0x55dbef,0xffc7d5,0xff6189],
  6:[48,7.2,5.22,3.92,0x151345,0x484aca,0xfd56bd,0x89edff],
  7:[46,7.8,5.17,3.89,0x5d1e92,0xd12a86,0xff9581,0xffea8a],
  8:[56,8.25,5.25,3.95,0x301877,0x6363f3,0x44ebf1,0xf282ff],
  10:[51,7.55,5.26,3.83,0x307ab3,0x88eef1,0xd6ffcf,0xff6c58],
  13:[57,8.6,5.18,3.86,0x258be9,0x5bdef3,0x91e65f,0xffc53e]
 };
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const closest=(p,list,test=()=>true)=>{let best=null,d=Infinity;for(const q of list)if(q!==p&&test(q)&&dist(p,q)<d){best=q;d=dist(p,q)}return best};
 function focus(w,i){
  const p=w.b[i],g=w.g;if(!p)return;
  if(g===5)return w.items[p.table];
  if(g===4)return w.sides&&w.lead===i?closest(p,w.b,q=>q.bag&&!q.left):closest(p,w.items,q=>q.kind===(p.bag?'bell':'bag'));
  if(g===7||g===10&&C.vacuumWarning(w,p))return w.items[0];
  if(g===8)return i===w.lead?closest(p,w.b,q=>!q.left):w.b[w.lead];
  if(g===13)return p.finishMs==null?C.raceGates(w)[p.next]:null;
  if(g===6){const target=closest(p,w.b,q=>!q.left&&!q.air&&!(q.brace>w.t));if(target&&dist(p,target)<2.35)return target}
  return closest(p,w.items,q=>q.kind!=='roomba'&&!(q.readyAt>w.t))
 }
 // Share one pool of animated props, stage geometry and floor decals across
 // these arenas. The scene is attached only to the active view.
 function stage(root,kit,ctx,g){
  const tools=ctx.tools;
  if(!ctx.boardwalk){
   const group=kit.group(root),back=tools.buildArena(group),pool=new Map();
   // A dozen carts can all cash out on one tick. Draw each kind of
   // collectible once, including particles that use the same toy model.
   const T=ctx.T,batches=new Map();
   function toy(id,x,z,size=1,y=0,turn=0){
    if(!pool.has(id)){
     pool.set(id,[]);
     const model=tools.toyModel(id),part=model.children[0];
     const mesh=new T.InstancedMesh(part.geometry,part.material,64);
     mesh.name=id;mesh.frustumCulled=false;mesh.count=0;
     group.add(mesh);batches.set(id,mesh)
    }
    const list=pool.get(id),mesh=batches.get(id);
    const m=list[mesh.count]??=new T.Object3D();
    mesh.count++;
    m.position.set(x,y,z);m.scale.setScalar(size);m.rotation.set(0,turn,0);return m
   }
   function flush(){
    for(const [id,mesh] of batches){
     mesh.visible=mesh.count>0;
     if(!mesh.visible)continue;
     const list=pool.get(id);
     for(let i=0;i<mesh.count;i++){
      const model=list[i];model.updateMatrix();mesh.setMatrixAt(i,model.matrix)
     }
     mesh.instanceMatrix.needsUpdate=true
    }
   }
   ctx.boardwalk={group,back,batches,toy,flush,effects:tools.actionEffects(group,ctx.still,toy)}
  }
  const trim=stages[g][7],bulbs=kit.batch(root,'bead',56,{kind:'glow'}),posts=kit.batch(root,'box',66);
  // Twin tiers of lightboxes set into the distant wall. Leave the entire
  // front edge open. Their colour follows confirmed deliveries and combos.
  posts.begin();
  for(const d of [-1,1])for(let j=0;j<11;j++){
   const x=d*(6.3+j%2*.21),z=j*.9-5.1;
   posts.put(j%2?stages[g][5]:stages[g][4],x,-1.55,z,1.18,2.6,.84);
   posts.put(j%2?trim:ink.cream,x,-.23,z,1.2,.065,.87)
  }
  posts.end();
  return {root,bulbs,trim,rig:[],machine:g===8?tools.crane(root):null,team:kit.batch(root,'ring',16,{kind:'glow'})}
 }
 const flight=(c,w)=>c.phase==='result'?clamp(1-(c.end-w.t*1000)/C.clawTiming.result):0;
 const pulley=f=>clamp(min(f*4,(.72-f)*4));
 function props(w,ctx,g,set){
  const {boardwalk:b,tools,cast,me,still}=ctx,{batches,toy,back,effects,group}=b,t=still?0:ctx.time;
  if(group.parent!==set.root)set.root.add(group);
  for(const mesh of batches.values())mesh.count=0;
  back.show(g,t,w,me);
  const n=w.b.length;
  if(g===8){
   const p=w.b[w.lead],c=w.claw,f=flight(c,w),lift=pulley(f);
   const drop=c.phase==='drop'?clamp(1-(c.end-w.t*1000)/C.clawTiming.drop):0;
   const feint=w.t-c.feintAt,fake=!still&&c.phase==='aim'&&feint>0&&feint<.6?sin(PI*feint/.6):0;
   set.machine.root.visible=!p.left;
   set.machine.pose(p.x,p.z,c.phase==='result'?1.21+lift*1.72+max(0,f-.65)*12:3.32-2.11*drop*drop-.94*fake+.06*sin(t*4),c.phase==='result'?clamp((.72-f)*5):drop*.68,t)
  }
  for(const q of w.items){
   if(q.readyAt>w.t&&q.spillAt==null)continue;
   if(globalThis.PartyScenery&&(g===10&&q.kind==='roomba'||g===7||g===5||g===4&&q.kind!=='cartwheel'))continue;
   const o=toy(g===6?'prizeStar':q.kind,q.x,q.z,(q.size||1)*(g===6?.904:1),(g===3||g===6?.27:.08)+(still?0:.06*sin(t*4+q.x)),q.kind==='coin'?t*3:0);
   if(q.kind==='cartwheel'){o.position.y=.59+.082*Math.abs(sin(t*9));o.rotation.z=.09*sin(t*9)}
   if(q.spillAt!=null&&!still){
    const u=clamp((ctx.t-q.spillAt)/max(.01,q.readyAt-q.spillAt));
    o.position.x=lerp(q.fromX??w.items[0].x,q.x,u);o.position.z=lerp(q.fromZ??w.items[0].z,q.z,u);
    o.position.y+=1.38*sin(PI*u);o.rotation.z=(q.dropped&&q.x<q.fromX?-1:1)*u*PI*2
   }
  }
  for(const r of set.rig)if(r)r.root.visible=false;
  set.team.begin();
  for(let i=0;i<n;i++){
   const p=w.b[i],a=cast.seats[i];if(p.left||!a)continue;
   const {x,z}=a;
   if(w.sides)set.team.put(g===4?(i===w.lead?ink.coral:ink.mint):w.sides[i]?0x4b99ff:0xff336c,x,.064,z,.52,.6,.52);
   if(g===4&&w.sides&&i===w.lead){
    const y=.59+.06*Math.abs(sin(t*10));toy('cartwheel',x,z,p.boost?1.43:1.29,y).rotation.z=.084*sin(t*10);toy('managerCap',x,z-.49,1,y+.55)
   }else if(g===4&&p.bag)toy('bag',x,z-.22,.84,1.08);
   if(g===5&&p.bag)toy(w.sides?.[i]?'blueFizz':'drink',x+.36,z+.12,.94,.41).rotation.z=(p.boost?.2:.06)*sin(t*11);
   if(g===3&&p.sticky)toy('glue',x,z,.82,.8);
   if(g===0||g===6||g===13){
    const seat=ctx.practiceSeat??0,k=g===13?(i===0?seat:i===seat?0:i):i;
    const r=set.rig[k]??={root:(g===0?tools.cart:g===6?tools.mallet:tools.kart)(set.root,k)};
    const m=r.root;m.visible=true;m.position.set(x,0,z);
    if(g===6){r.mallet=m;tools.animateMallet(m,p,t,ctx.now,a.yaw,still,n,i===me)}
    else if(g===0)tools.animateCart(m,p,t,a.body.rotation.y,still,n);
    else{
     const sc=i===me?.9:n>7?.66:.78;
     m.rotation.y=PI/2-p.theta;m.rotation.z=p.slow?.17*sin(t*38):0;
     m.scale.set(sc,sc,i===me?.84:n>3?.60:.74);
     const jet=m.userData.jet;jet.visible=!!(p.boost||p.turbo)&&!p.finishMs;jet.scale.z=1+(p.turbo?.35:0)+.1*sin(36*t)
    }
   }
   if(!still&&ctx.quality<2&&(p.boost||p.turbo)&&hypot(p.vx,p.vz)>2.2)ctx.fx.trail(i,x,.2,z,p.turbo?ink.gold:a.ink,.21,.19)
  }
  set.team.end();
  const glint=ctx.memo('applause',()=>({at:-8})),bright=ctx.time-glint.at<.58;
  set.bulbs.begin();
  for(const d of [-1,1])for(let j=0;j<22;j++){
   const shine=bright||j%6===Math.floor(t*5)%6;
   set.bulbs.put(shine?ink.cream:set.trim,d*(6.1+j%3*.08),-.09,j*.45-5.16,shine?.102:.069)
  }
  set.bulbs.end();
  effects(t,{world:w,game:g,phase:'action',arenaState:w,people:ctx.people,me,now:ctx.now,mallets:set.rig});b.flush()
 }
 function move(w,p,i,a,ctx){
  const {g}=w,n=w.b.length,me=ctx.me===i,still=ctx.still;
  if(g===0||g===13){
   a.body.rotation.y=g===13?PI/2-p.theta:hypot(p.vx,p.vz)>.24?atan2(p.vx,p.vz):atan2(p.dx||0,p.dz||0);
   const size=(g===13?.35:.38)*(me?1.1:n>7?.85:1);
   a.body.scale.setScalar(size);a.size=size;
   a.lean.position.set(g===0?-.13*sin(a.body.rotation.y):0,g===0?.38:.438*(me?.9:n>7?.66:.78),g===0?-.13*cos(a.body.rotation.y):0);
   if(!still){a.lean.rotation.x=p.boost?.31:p.slow?-.22:0;a.lean.rotation.z*=.5}
  }
  if(g===8){
   if(i===w.lead)a.body.visible=false;
   if(w.claw.caught===i){
    const k=flight(w.claw,w),lift=pulley(k),claw=w.b[w.lead],f=clamp(min(7*k,(.72-k)*7));
    a.x=lerp(a.x,claw.x,f);a.z=lerp(a.z,claw.z,f);a.y+=1.72*lift;
    if(!still)a.lean.rotation.z+=.28*sin(ctx.time*14)*lift
   }
  }
  if(g===4&&w.sides&&i===w.lead)a.body.visible=false;
  if(g===7&&p.pose){
   a.body.rotation.y=.08*(i%3-1);a.model.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(1.86+.13*(i%3)));
   a.lean.rotation.z=still?0:.24*(i%2?1:-1)
  }
  if(p.air&&(g===3||g===6||g===10)){
   const u=clamp(1-p.air/(g===6?.55:.78)),fold=sin(PI*u);a.y+=.72*fold;
   if(!still){
    a.lean.rotation.x-=.26*fold;
    a.model.feet.forEach((foot,j)=>foot.rotation.x+=fold*(j?.84:-.81));
    if(g!==6&&C.chargedLanding(w,p))a.model.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*fold*1.4)
   }
  }
 }
 function cue(w,ctx){
  const {g,b}=w,me=ctx.me,fx=ctx.fx;
  for(const [i,p] of b.entries()){
   if(p.left)continue;
   const own=me===i,{x,z}=p;
   if(ctx.edge('lift'+i,p.landAt)&&ctx.fresh(p.landAt)){
    const charged=C.chargedLanding(w,p);
    ctx.cast.squash(i,.31);fx.ring({x,z,r:C.landingRadius,color:charged?ink.gold:ink.cream,width:.14,life:.35});
    if(charged)fx.burst({x,z,y:.12,color:[ink.gold,ink.cream],n:9,speed:2.8,up:3,shape:'shard'})
   }
   if(ctx.edge('dash'+i,!!p.boost)&&p.boost){
    ctx.cast.lean(i,p.dx||0,p.dz||0,.24);fx.ring({x,z,color:own?ink.mint:ink.cream,r:.85,life:.24});
    if(own&&!ctx.still)ctx.cam.punch(.022)
   }
   if(ctx.edge('bag'+i,p.bag)&&p.bag&&(g===0||g===4)){
    fx.glow({x,z,y:.55,color:ink.gold});ctx.cast.hop(i,.16)
   }
   if(ctx.edge('lost'+i,p.stolenAt)&&ctx.fresh(p.stolenAt)&&g===4)ctx.hit(x,z,1,0,{seats:[i],color:ink.coral,power:.76});
   if(g===13){
    if(ctx.edge('turbo'+i,!!p.turbo)&&p.turbo)fx.burst({x,z,color:[ink.mint,ink.gold],n:14,speed:2.7,up:2});
    if(ctx.edge('lap'+i,p.laps)&&p.laps>0&&(own||me<0)){
     fx.pop({x,z,y:1.25,text:p.finishMs!=null?C.kartRace.time(p.score):'LAP '+(p.laps+1),color:ink.gold,size:.47})
    }
   }
   if(ctx.edge('power'+i,p.rallyAt)&&ctx.fresh(p.rallyAt,.36)&&(own||me<0)){
    fx.ring({x,z,r:1.17,color:ink.mint,life:.29});
    if(own)fx.pop({x,z,y:1.9,text:p.wait>.1?'REFILL!':'READY!',color:ink.mint,size:.42})
   }
  }
  if(g===7&&ctx.edge('print',w.photo?.at)&&w.photo?.at&&ctx.now-w.photo.at<460){
   const q=w.photo;fx.flash(ink.cream,.22,.14);fx.burst({x:q.x,z:q.z,y:1.16,color:[ink.gold,ink.cream,ink.mint],shape:'strip',n:19});
   if(q.center>=0)ctx.cast.hop(q.center,.46)
  }
  if(g===8&&ctx.edge('claw',w.claw.phase)&&w.claw.phase==='result'){
   const boss=b[w.lead],victim=w.claw.caught;
   fx.ring({x:boss.x,z:boss.z,r:w.claw.radius,color:victim>=0?ink.gold:ink.coral});
   if(victim>=0)ctx.hit(boss.x,boss.z,0,1,{seats:[w.lead,victim],color:ink.gold,power:.83,stop:.035})
  }
 }
 for(const [key,[tilt,span,x,z,top,mid,low,trim]] of Object.entries(stages)){
  const g=+key;
  S.add(g,{
   look:{sky:[top,mid,low],horizon:.64,sun:[.71,.78,.24],glow:trim,rim:trim,rimPower:1.13,ambient:1.23,power:2.04},
   bounds:{x,z,top:g===8?3.4:1.55},tilt,span,tight:g===3||g===13?0:.21,
   names:g!==13,front:g===0||g===13?0:.86,shadows:false,dust:low,vignette:.11,
   build:(root,kit,ctx)=>stage(root,kit,ctx,g),draw:(w,ctx,set)=>props(w,ctx,g,set),pose:move,watch:cue,
   holder:w=>g===8||g===4&&w.sides?w.lead:-1,
   camera(w,ctx){
    // Centre the real decision point on TV. Keep the portrait player's
    // target just ahead without turning the axes as the player changes lanes.
    const q=focus(w,ctx.me),p=w.b[ctx.me],include=g===7?[w.items[0]]:g===8?[w.b[w.lead]]:g===4||g===5?w.items.slice(0,6):[];
    const s={include,lead:g===13?.14:g===3||g===8?.055:.104};
    if(p&&q&&ctx.tall&&!ctx.still&&!ctx.preview){
     const d=dist(p,q);
     s.span=g===3?span:clamp(span+(d-3)*.28,span-.32,span+1.18);
     s.bias=clamp((q.x-p.x)*.21,-.69,.69)
    }
    if(g===7&&w.flash>w.t&&w.flash-w.t<1.18)s.zoom=1+.026*clamp(1.18-(w.flash-w.t));
    return s
   },
   arrow:()=>g===0?.29:g===8?.08:g===4?.23:0,
   press(w,ctx,e){
    const p=w.b[ctx.me];if(!p)return false;
    const [dx,dz]=e.axis||[p.dx,p.dz];
    ctx.cast.squash(ctx.me,g===3||g===10?.31:-.17);
    if(g===0||g===5||g===8||g===13)ctx.cast.lean(ctx.me,dx,dz,.28);
    ctx.fx.ring({x:p.x,z:p.z,r:g===6?C.brawlRadius.hammer:.73,width:.16,color:ink.mint,life:.23});
    return false
   },
   scored(w,p,i,gain,ctx){
    if(g===13)return false;
    ctx.memo('applause',()=>({at:-8})).at=ctx.time;
    if(ctx.me===i||ctx.me<0&&gain>1)ctx.fx.burst({x:p.x,z:p.z,y:.67,color:[ink.gold,trim,ink.cream],n:gain>1?11:5,shape:g===7?'strip':'shard',size:.075,speed:1.47,up:2.5});
    if(w.sides&&g===4&&i!==w.lead&&!(p.flashUntil>w.t&&p.flash?.includes('Delivered')))return false;
    if(ctx.me<0&&w.b.length>6&&g===7&&w.photo?.center!==i)return false;
    return {text:(g===0&&gain>=4?'CASH! ':g===6&&p.struck?'POW! ':g===3&&gain>=3?'CLEAN! ':'')+'+'+gain,color:gain>1?ink.gold:ink.cream}
   }
  })
 }
 S.boardwalkFocus=focus
})();
