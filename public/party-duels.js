// Draw on the existing WebGL context above the native, accessible tap zones.
// Duels use a screen-aligned orthographic camera. Keep authoritative role,
// pick, hit, and reveal decisions in the three mode controllers.
(()=>{
 function create(renderer,canvas,A){
  const {T,group,put,oval,box,cyl,mesh,puppet,ring,fuse,toyModel,shadow,mat}=A;
  const {sin,cos,PI,min,max}=Math;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,1,6000);
  cam.position.z=3000;
  scene.add(new T.HemisphereLight(0xfff8f0,0xffccdf,1.78));
  put(scene,new T.DirectionalLight(0xfff3dd,1.95),-5,7,4);
  put(scene,new T.DirectionalLight(0x9fedff,2),2,3,-3);
  const inks=[0xff4f81,0xffae13,0x9f61ee,0x26ceab,0xf33761,0x2eafff,0xfc762e,0xef61c9,0x67c734];
  let current,W,H,left,top,game,panels=[],view,groupKey,source;
  const bank=new Map(),used=[],birds=[],rollers=[],splats=[];
  function model(k){
   if(!bank.has(k))bank.set(k,[]);
   const list=bank.get(k);
   let obj=list.find(p=>!p.root.visible);
   if(!obj){
    obj=puppet(scene,k,false);obj.shade.visible=false;list.push(obj)
   }
   used.push(obj);obj.root.visible=true;return obj
  }
  const rect=el=>{
   const a=el.getBoundingClientRect();
   return {x:a.left-left,y:H-(a.top-top),w:a.width,h:a.height,el}
  };
  function measure(s,root){
   const r=canvas.getBoundingClientRect(),w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return false;
   // A turn change can replace the whole stage with identically sized cells.
   const key=[w,h,s.game,s.turn,s.people.length,root.clientHeight,root.clientWidth,globalThis.document?.body?.classList?.contains?.('tvController')].join('-');
   if(key===groupKey&&panels[0]?.w>0&&panels[0]?.el.isConnected&&current===root.firstElementChild&&source===root)return true;
   groupKey=key;source=root;current=root.firstElementChild;
   W=w;H=h;left=r.left;top=r.top;game=s.game;
   Object.assign(cam,{left:0,right:w,bottom:0,top:h});cam.updateProjectionMatrix();
   renderer.setPixelRatio(min(1.6,devicePixelRatio,Math.sqrt(1190000/(w*h))));
   renderer.setSize(w,h,false);
   panels=Array.from(root.querySelectorAll(game===14?'.turfTile':game===21?'.pbBird':'.dbLane'),rect);
   if(game===26)view=rect(root.querySelector('.dbStand'));
   return panels.length>0&&panels[0].w>0
  }
  function performer(p,k,t,x,y,u,angle=0,mood='',amount=0,squash=1,roll=0){
   const a=model(k);
   a.animate(t,mood,amount,false);
   a.root.position.set(x,y,0);a.root.scale.set(u,u*squash,u);
   a.root.rotation.set(.07,angle,roll,'YXZ')
  }
  // All motion is in board pixels. Keep a reusable set per prop so long
  // parties and camera-size changes don't allocate new geometry every frame.
  const props=new Map(),unit=f=>max(0,min(1,f));
  function prop(type,build){
   let pool=props.get(type);
   if(!pool){pool=[];props.set(type,pool)}
   let o=pool.find(x=>!x.visible);
   if(!o){o=build();o.name=type;pool.push(o)}
   o.visible=true;return o
  }
  function contact(x,y,width,height,z){
   const a=prop('contact',()=>shadow(scene,1,1));
   a.rotation.x=0;a.position.set(x,y,z);a.scale.set(width,height,1)
  }
  // A pale incoming token only becomes a gold bonus at the server's
  // opening time. Its shadow grows to the footprint of the active star.
  function bonusStar(active){
   const g=group(scene),shape=new T.Shape();
   for(let i=0;i<10;i++){
    const a=i*PI/5,r=i%2?.51:.92;
    shape[i?'lineTo':'moveTo'](r*sin(a),r*cos(a))
   }
   shape.closePath();
   const rim=active?0xff820a:0x5e4799,face=active?0xffdf1f:0xe1ddff;
   const geo=new T.ExtrudeGeometry(shape,{depth:.14,bevelThickness:.076,bevelSize:.052,bevelSegments:2});
   mesh(g,geo,rim,0,0,-.15,1.02,1.02,1);
   mesh(g,geo,face,0,0,.029,.9,.9,.67,1);
   if(active){
    for(const x of [-.17,.17]){
     oval(g,0x602351,x,.032,.189,.052,.11,.036);
     oval(g,0xfffaf4,x-.011,.079,.219,.018)
    }
    oval(g,0xfffee4,-.05,.52,.18,.047,.136,.026).rotation.z=-.29
   }
   fuse(g,'duelBonus'+Number(active));return g
  }
  function bonus(p,t,wait){
   const active=wait<=0,v=unit(1-wait/510);
   if(!active&&(reduced||v<=0))return;
   const w=min(p.w,p.h),x=p.x+p.w*.5,y=p.y-p.h*.69,landing=v*v;
   const glint=prop(active?'goldStar':'incomingStar',()=>bonusStar(active));
   const size=w*(active?.36:.105+.122*landing);
   contact(x,y,w*(.2+.59*landing),w*(.07+.125*landing),-w*.46);
   glint.position.set(x,y+w*(.535-.31*landing+(active&&!reduced?.028*sin(-wait*.006):0)),w*.49);
   glint.scale.setScalar(size);
   glint.rotation.set(-.18,reduced?-.17:.39*sin(4*t),reduced?0:.13*cos(4*t)-.4*(1-v))
  }
  function paintBridge(s,ms){
   // When a bonus splashes a second tile, follow the *actual* server
   // target. The curved lob crosses the gap above its moving floor shadow.
   const b=s.duel.burst;if(!b||b.extra<0||reduced)return;
   const v=(ms-b.at)/360;if(v<0||v>=1)return;
   const a=panels[b.key],p=panels[b.extra];
   if(!p||!a||s.duel.tiles[b.extra]!==b.seat)return;
   const w=min(p.w,p.h),h=4*v*(1-v),side=s.sides[b.seat];
   const x=a.x+a.w*.5+v*(p.x-a.x),y=a.y-a.h*.52+v*(p.y-a.y);
   contact(x,y,w*(.31-.13*h),w*.092,w*.36);
   const ball=prop('paintOrb'+side,()=>{
    const o=group(scene);
    oval(o,side?0x13caff:0xff1c68,0,0,0,.24,.24,.24,1);
    oval(o,0xffffff,-.078,.1,.197,.048,.055,.023);
    fuse(o,'duelOrb'+side);return o
   });
   ball.position.set(x,y+w*h*.43,w*.62);ball.scale.setScalar(w*(.39+.16*h))
  }
  // A single molded fan per reaction. Gold flares mark a public win,
  // coral ones a collision. Nothing is drawn over the center of a face.
  function flare(x,y,z,size,bonk=false){
   const key=bonk?'collision':'cheer';
   const rays=prop(key,()=>{
    const g=group(scene);
    for(const side of [-1,1]){
     for(let i=0;i<3;i++){
      const a=side*(.73+i*.48),r=i===1?1.33:1.14;
      const c=i===1?0xfff9de:bonk?0xff335a:0xffc314;
      oval(g,c,r*sin(a),r*cos(a),0,.081,i===1?.31:.214,.085,1).rotation.z=-a
     }
    }
    fuse(g,'duel'+key);return g
   });
   rays.position.set(x,y,z);rays.scale.setScalar(size)
  }
  function paint(side){
   const drop=group(scene),color=side?0x11ccff:0xff247c;
   for(let j=0;j<6;j++){
    const theta=j*PI/3+.18;
    oval(drop,j%3===0?0xfff8de:color,sin(theta),.73*cos(theta),0,.10,.20,.12,1).rotation.z=-theta
   }
   fuse(drop,'turfPaint'+side);return drop
  }
  function turf(s,ms,t){
   panels.forEach((p,i)=>{
    const seat=s.duel.tiles[i],player=s.people[seat];
    const active=p.el.classList.contains('turfStar');
    const star=s.duel.mode==='paint'&&s.duel.stars?.find(a=>a.key===i);
    if(active||star)bonus(p,t,star?star.at-ms:0);
    if(!player||active)return;
    const winner=p.el.classList.contains('turfWon');
    const splash=!reduced&&p.el.classList.contains('turfWet');
    const u=.275*min(p.h,p.w),x=p.x+p.w/2,y=p.y-p.h*.73;
    const dry=s.duel.dryAt?.[i]??0;
    if(splash&&p.dry!==dry){p.dry=dry;p.hit=ms}
    const dt=splash?max(0,(ms-p.hit)/Math.max(1,dry-p.hit)):1;
    const wave=winner&&!reduced?max(0,(ms-s.since-90*(i%3))/480):1;
    const hop=dt<1||wave<1?sin(PI*min(dt,wave)):0;
    contact(x,y,u*(2.57-.62*hop),u*.45,-u*1.12);
    performer(p,player.char,t+i*.4,x,y+hop*u*.3,u,.19*sin(i+t),winner?'dance':hop?'laugh':'',0,1-hop*.13);
    if(winner)flare(x,y+u*(1.25+.21*hop),u*1.28,u*(.92+.20*hop));
    if(!splash)return;
    const side=s.sides[seat],drop=splats[2*i+side]??=paint(side);
    drop.visible=true;
    drop.position.set(x,y+u*(.74+sin(PI*dt)*.11),u*1.25);
    drop.scale.setScalar(u*(.65+1.03*Math.sqrt(dt)));
    drop.rotation.z=dt*.33+i*.75
   });
   paintBridge(s,ms)
  }
  function bird(i){
   const pivot=group(scene),body=group(pivot,0,.316,0);
   const b=put(body,toyModel('penguin'));
   b.position.y=-.323;b.rotation.x=.11;
   for(const j of [-1,1]){
    oval(body,0x222755,j*.238,-.042,0,.065,.137,.057).rotation.z=j*.55;
    oval(body,0xff8b98,j*.15,.063,.217,.036,.015,.012)
   }
   // Pull the scarf forward over the white belly. Its color gives
   // teammates a second way to call out a bird across the room.
   const scarf=ring(body,inks[i],0,-.042,.06,.247,.038);scarf.scale.z=1.04;
   oval(body,inks[i],.137,-.129,.268,.041,.11,.032).rotation.z=.31;
   oval(body,0xfff9dc,.157,-.173,.288,.04,.015,.014).rotation.z=.31;
   fuse(body,'duelScarf'+i)
   return pivot
  }
  function ice(){
   const g=group(scene),slab=group(g);
   const chunk=new T.CylinderGeometry(1,1,1,10);
   mesh(slab,chunk,0x2661cd,0,-.071,0,.36,.106,.316);
   mesh(slab,chunk,0x75edff,0,-.034,0,.391,.084,.327,1);
   mesh(slab,chunk,0xe4fbff,0,.014,0,.4,.055,.34,1);
   mesh(slab,cyl,0xb7ecff,0,.045,0,.29,.009,.256);
   fuse(slab,'duelIce');slab.rotation.x=.37;
   return g
  }
  function baitFish(){
   const g=group(scene);
   oval(g,0xff5714,0,0,0,.216,.131,.136,1);
   for(const j of [-1,1]){
    oval(g,0xffa414,.238,.047*j,0,.089,.058,.044).rotation.z=j*.66;
    oval(g,0xffebbf,.033+.058*j,0,.024,.022,.129,.123).rotation.z=-.18
   }
   oval(g,0xfffaf1,-.135,.018,.101,.047);
   oval(g,0x25143e,-.146,.018,.137,.029);
   fuse(g,'duelFish');return g
  }
  function foam(){
   const spray=group(scene);
   for(let i=0;i<7;i++){
    const a=2*PI*i/7;
    oval(spray,i%2?0xffffff:0x4ee6ff,.26*sin(a),.056*cos(a)+.063*(i%3),0,.025,.043,.026,1).rotation.z=-.54*sin(a)
   }
   fuse(spray,'duelFoam');return spray
  }
  function lure(p,age,u){
   if(age<0||age>760)return;
   // The decoy is deliberately a straight vertical splash, never a
   // sideways beat. Its trajectory must not add a second wiggle.
   const fall=reduced?1:unit(age/228),tail=reduced?0:unit((age-228)/532);
   const lift=sin(tail*PI)*.145,fade=unit((1-tail)*3);
   const x=p.x+p.w*.768,y=p.y-p.h*.793;
   const fish=prop('baitFish',baitFish);
   fish.position.set(x,y+u*(.142+.565*(1-fall*fall)+lift),u*.65);
   fish.scale.setScalar(.67*u*fade);fish.rotation.z=.05-(1-fall)*.85+tail*.64;
   contact(x,y,u*(.135+.223*fall)*fade,u*.094*fade,-u*.57);
   if(age<228||tail>=.73||reduced)return;
   const splash=prop('splash',foam);
   splash.position.set(x,y+u*.163*sin(PI*tail/.73),u*.7);
   splash.scale.setScalar(u*(.24+.71*tail))
  }
  function flock(s,ms,t){
   panels.forEach((p,i)=>{
    const tile=min(p.w,p.h),u=tile*1.034,x=p.x+.5*p.w;
    // The floe dips under a landing. The yellow contact ring lasts
    // for one pulse per actual beat, including on reduced motion.
    if(p.start==null)p.start=Number(p.el.dataset.start);
    const pace=globalThis.PartyCore.hide.pace(s.leg);
    const replay=s.duel.stage==='show';
    const beats=replay?(s.duel.key===i?2:s.duel.decoy===i?1:0):(s.duel.beats?.[i]||0);
    const n=(ms-(replay?s.since+300:p.start))/pace,dance=n>=0&&n<beats;
    const wiggle=dance&&!reduced?sin(2*PI*n):0,hop=dance&&!reduced?sin(PI*(n%1)):0;
    const bait=s.duel.bait,age=bait?.key===i||bait?.twin===i?ms-bait.at:-1;
    const bump=!reduced&&age>228&&age<650?sin(PI*(age-228)/422):0;
    const y=p.y-p.h*.782+u*(.011*hop-.014*bump);
    const floe=prop('ice',ice);floe.position.set(x,y-u*.032,-u*1.12);
    floe.scale.setScalar(tile);floe.rotation.z=.05*wiggle;
    contact(x,y,u*(.706-.14*hop-.17*bump),u*(.151-.033*hop),-u*.58);
    if(dance&&n%1<.77){
     const halo=prop('beat',()=>ring(scene,mat(0xffea48,-1),0,0,0,1,.055,false));
     const w=u*(.342+.039*hop);
     halo.position.set(x,y,-u*.53);halo.scale.set(w,.36*w,w);
     // Split the silhouette from its neighbours in the nine-bird grid.
     // Both accents switch off with the same beat as the contact ring.
     flare(x,y+u*(.34+.04*hop),u*.49,u*(.251+.024*hop))
    }
    if(p.el.classList.contains('pbHit')){
     const enter=reduced?1:unit((ms-s.since)/360),rise=sin(enter*PI);
     const k=tile*.266*(.33+.67*enter+.23*rise);
     performer(p,s.people[s.lead].char,t,x,y+(rise*.28+hop*.15)*k,k,.9*(1-enter)+wiggle*.28,
       s.duel.found?'bonk':'laugh',.7*(1-enter),1,-.12*rise+.36*wiggle);
     return
    }
    const a=birds[i]??=bird(i);a.visible=true;
    a.position.set(x,y+u*(hop*.052+bump*.08),0);
    a.scale.setScalar(u);a.rotation.z=wiggle*.39;a.rotation.y=.28*wiggle;
    a.scale.y*=1+.072*hop;
    if(reduced&&dance&&n%1<.58)a.scale.x*=1.25;
    if(s.duel.stage==='seek'&&age>=0)lure(p,age,u)
   })
  }
  function candy(high){
   const c=group(scene),axis=group(c);
   const col=high?0x038dff:0xff1e5c;
   for(let i=0;i<7;i++)mesh(axis,cyl,i%2?0xfffbea:col,0,(i-3)*.212,0,.48,.216,.48,1);
   for(const i of [-1,1]){
    ring(axis,col,0,i*.76,0,.386,.088);
    mesh(axis,cyl,0xfffdcf,0,i*.775,0,.36,.045,.36);
    for(let k=0;k<3;k++){
     const a=k*PI*2/3;
     oval(axis,col,.21*cos(a),i*.804,.21*sin(a),.13,.017,.068).rotation.y=-a
    }
   }
   fuse(axis,'candy'+Number(high));
   // Spin about the cylinder's local axle before tipping it sideways.
   // With the default XYZ order the whole rod tumbles end over end.
   axis.rotation.set(.12,0,PI/2,'XZY');
   c.name=high?'flying':'rolling';c.rotation.y=1.075;return c
  }
  function lifeRing(){
   const g=group(scene);
   ring(g,0xff9e1d,0,0,0,1.06,.19);
   for(let k=0;k<4;k++){
    const theta=PI*(.25+k*.5);
    oval(g,0xfff9e3,1.045*cos(theta),0,1.045*sin(theta),.215,.206,.38).rotation.y=-theta
   }
   fuse(g,'bumperRescue');g.rotation.x=.25;return g
  }
  function platform(){
   const g=group(scene);
   // A striped, beveled candy pier. Build it looking down the lane,
   // then tilt the entire solid so the running surface is visible.
   box(g,0x66188a,0,-.34,0,.96,.32,.97);
   box(g,0xe72d75,0,-.206,0,.985,.225,1.02);
   box(g,0xff9239,0,-.075,0,1,.19,1.04);
   box(g,0xffec9d,0,.022,0,.997,.084,1.025);
   for(let j=0;j<11;j++){
    box(g,0xfff3df,.0875*(j-5),-.215,.52,.046,.178,.028);
    box(g,0xffae2a,.0875*(j-5),.069,-.385,.04,.018,.083)
   }
   fuse(g,'duelPier');g.rotation.x=.44;return g
  }
  function tracer(){
   const g=group(scene);
   for(const i of [-1,0,1])
    box(g,0xffe373,.112*i,.236*i,0,1-.13*i,.082,.035);
   fuse(g,'duelTrail');return g
  }
  function dodge(s,ms,t){
   const lead=s.people[s.lead],firing=s.duel.stage==='dodge',show=s.duel.stage==='result';
   const high=!!s.duel.kind,age=max(0,ms-s.since),progress=unit(age/max(1,s.until-s.since));
   const windup=reduced||show||firing?0:unit(progress*1.75),toss=!reduced&&firing?sin(PI*unit(age/360)):0;
   const boss=min(view.w,view.h)*.305,bx=view.x+view.w*.5,by=view.y-view.h*.84;
   contact(bx,by,boss*2.55,boss*.52,-boss*1.14);
   performer(view,lead.char,t,bx+boss*(.13*windup-.18*toss),by,boss,-.6,firing?'poke':'',toss,1-.12*windup+.08*toss,-.16*windup+.21*toss);
   // A roller reaches the takeoff line exactly at the server deadline.
   // Hidden moves are revealed only on the result, so let it cross the
   // runner's feet a beat later and then roll cleanly out of the lane.
   const pass=show?unit(age/420):0;
   panels.forEach((p,i)=>{
    const k=Number(p.el.dataset.runner),a=p.el.classList;
    const hit=a.contains('dbBonk'),duck=a.contains('dbDown'),jump=a.contains('dbUp'),saved=a.contains('dbLifeline');
    const u=min(p.h*.171,p.w*.198),ground=p.y-p.h*.667,x=p.x+p.w*.36;
    const deck=prop('pier',platform);
    deck.position.set(p.x+p.w*.5,ground-u*.07,-u*2.24);deck.scale.set(.94*p.w,.91*u,.96*u);
    // The TV never sees the runner's actual choice during the reaction
    // window. A ready stance reveals participation, not the answer.
    // A first-wave decision can arrive two seconds before the roller.
    // Acknowledge a jump immediately with a crouch, then spring from
    // the deck just before contact. Remote taps and reconnects use the
    // same room deadline. No opponent's move is visible before impact.
    const localJump=firing&&jump&&k===s.me&&!reduced;
    const load=localJump?unit((s.until-ms)/295):0;
    const pre=localJump?.205*load:!reduced&&firing&&a.contains('dbReady')&&!jump&&!duck?.118:0;
    const rises=show&&k!==s.me&&!reduced?unit(age/119):1;
    const relax=show?1-unit((age-197)/328):1;
    const pose=reduced?Number(age<405||!show):sin(PI*.5*rises)*relax;
    const bounce=show&&!reduced?sin(PI*unit((age-113)/473)):0;
    const lift=saved?.15+.88*bounce:jump?1.155*pose*(1-load*load):(hit?.53:.35)*bounce;
    const y=ground+lift*u;
    contact(x,ground,(2.5-.88*lift)*u,(.48-.14*lift)*u,-u*1.33);
    performer(p,s.people[k].char,t+i*.12,x-(hit?.32*bounce*u:0),y,u,.42,hit?'bonk':show?'laugh':'',
      hit?.83*relax:0,duck?1-.55*pose:1-pre,hit?bounce*1.18:saved?-.18*bounce:0);
    if(show&&(hit||saved||jump||duck)&&age<440){
     const r=reduced?.91:.67+.37*sin(PI*age/440);
     flare(x-(hit?.32*bounce*u:0),y+u*(duck?.61:1.21),u*1.65,r*u,hit&&!saved)
    }
    if(saved){
     const float=prop('lifeline',lifeRing);
     float.position.set(x,y+u*.42,0);float.scale.setScalar(u);
     float.rotation.z=.09*bounce
    }
    if(!show&&!firing||pass>=1)return;
    const index=2*i+Number(high),rod=rollers[index]??=candy(high);
    const start=p.x+min(p.w*.895,p.w-.91*u),end=x+u*.75;
    const rx=show?end-(end-p.x)*pass:start-(start-end)*progress;
    const rush=s.duel.charged?1:0;
    const hover=high&&!reduced?.061*sin(age*.012):0;
    const size=u*(1-unit((pass-.6)/.4));
    const cy=ground+u*(high?1.64+hover:.492);
    // A blue roller flies high above a soft moving footprint. The low
    // roller stays planted and rotates by the distance it traveled.
    contact(rx,ground,(high?1.42:2.4)*size,(high?.31:.46)*size,u*1.12);
    if(firing){
     // A bracket at the deadline, projected onto the same height as
     // the roller. Stay in the lane even when there are eleven runners.
     const gate=prop(high?'highGate':'lowGate',()=>{
      const g=group(scene);
      for(const side of [-1,1]){
       box(g,0xfff9de,0,side*.57,0,.48,.145,.05);
       box(g,high?0x1772ff:0xd31b63,-.18,side*.48,.036,.13,.31,.07)
      }
      fuse(g,high?'duelHighGate':'duelLowGate');return g
     });
     gate.position.set(end,ground+u*(high?1.64:.492),u*1.02);
     gate.scale.setScalar(u)
    }
    if(high){
     const guide=prop('heightDots',()=>{
      const g=group(scene);
      for(let j=0;j<3;j++)oval(g,0x98f6ff,0,.26+j*.26,0,.069);
      fuse(g,'duelDots');return g
     });
     guide.position.set(rx,ground,1.29*u);guide.scale.setScalar(size)
    }
    if(rush&&!reduced&&(firing&&progress>.25||show)){
     const tail=prop('chargedTrail',tracer);
     tail.position.set(rx+.86*size,cy,u*1.3);tail.scale.set(.59*size,size,size)
    }
    rod.visible=true;
    rod.position.set(rx,cy,u*1.83);
    rod.scale.setScalar(size);
    rod.children[0].rotation.y=reduced?0:(start-rx)/(.48*u)+rush*2*progress;
   })
  }
  function frame(s,root,ms){
   if(!measure(s,root))return;
   for(const a of used)a.root.visible=false;
   used.length=0;
   for(const items of [birds,rollers,splats])for(const a of items)if(a)a.visible=false;
   for(const pool of props.values())for(const o of pool)o.visible=false;
   const t=reduced?0:ms*.001;
   if(game===14)turf(s,ms,t);
   else if(game===21)flock(s,ms,t);
   else if(game===26)dodge(s,ms,t);
   renderer.render(scene,cam);root.classList.add('duel3D')
  }
  return {frame}
 }
 globalThis.PartyDuels={create}
})();
