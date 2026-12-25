// Spotlight engine: the frame driver. PartyArt hands each registered view here.
// It compares room snapshots to find events, steers the camera, runs the
// actors and effects, and calls the current game's view.
(()=>{
 const S=globalThis.Spot,{clamp,lerp,damp,views}=S,{max,min,floor,hypot,abs}=Math;
 const presses=[];let painted=-1e9;
 function create(renderer,canvas,tools){
  const T=tools.T,scene=new T.Scene();
  const kit=S.stage.create(T,scene),juice=S.juice.create(T,scene,kit),cam=S.camera.create(T);
  const cast=S.cast.create(T,scene,kit,juice,tools),rooms=new Map();
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  juice.still=still;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  let W=0,H=0,sized='',active=null,view=null,room=null,born=null,game=-1,last=0,tier=0,slow=0,crawl=0,count=0,stalls=0;
  const seen=new Map(),fired=new Map(),memory=new Map();
  const ctx={T,kit,arenaTools:tools.arenaTools,toyModel:tools.toyModel,tools,fx:juice,cam,cast,still,scene,dust:0xffffff,
   // edge('key',value): true once each time the value changes. The first
   // sight of a key is silent, so joining late never replays old events.
   edge(key,value){const had=seen.has(key),old=seen.get(key);seen.set(key,value);ctx.before=old;return had&&old!==value},
   // Survives a value that flickers on a slow link: once per key, or once
   // per `every` seconds when given.
   once(key,every=Infinity){const at=fired.get(key);if(at!==undefined&&(every===Infinity||ctx.time-at<every))return false;fired.set(key,ctx.time??0);return true},
   // Did this happen just now, in room seconds? Guards against long polls.
   fresh:(at,within=.7)=>at!=null&&ctx.t-at>=-.12&&ctx.t-at<within,
   // Per-view scratch space, emptied whenever a new round begins.
   memo(key,make){if(!memory.has(key))memory.set(key,make());return memory.get(key)},
   mine:(...ids)=>ctx.me>=0&&ids.includes(ctx.me),
   // Positional sound. On a phone, other people's events are quieter.
   sound(name,{x=0,i,vol=1,...o}={}){
    if(ctx.preview)return false;
    const near=ctx.me<0||i===undefined||[].concat(i).includes(ctx.me);
    return S.audio.play(name,{...o,pan:clamp((x-cam.state.x)/6,-.7,.7),vol:vol*(near?1:.34)*(ctx.me>=0&&ctx.screenOn?.55:1)})
   },
   buzz(kind,...ids){if(!ctx.preview&&ctx.mine(...ids))S.audio.buzz(kind)},
   // A complete contact: stop, burst, shake, sound and touch in one call.
   hit(x,z,dx,dz,{seats=[],power=1,color,sound='smack',pitch=1,stop=.065,y}={}){
    const d=hypot(dx,dz)||1,me=ctx.mine(...seats),k=ctx.me<0?.75:me?1:.3;
    dx/=d;dz/=d;
    juice.hitStop(seats,stop*min(1.6,.7+.4*power));juice.impact(x,z,dx,dz,{power,color,y});
    cam.shake(.34*power*k);cam.kick(dx,dz,.10*power*k);if(me)cam.punch(.035*power);
    ctx.sound(sound,{x,i:seats,vol:.65+.3*power,pitch});ctx.buzz(power>1.2?'heavy':'hit',...seats)
   }};
  function size(phone,preview,buttons){
   const w=canvas.clientWidth,h=canvas.clientHeight,key=[w,h,phone,preview,buttons,tier].join();
   if(key===sized||!w||!h)return;
   sized=key;W=w;H=h;
   const budget=[1700000,1150000,760000,430000][tier];
   renderer.setPixelRatio(min([2,1.5,1.2,1][tier],globalThis.devicePixelRatio||1,Math.sqrt(budget/(w*h))));
   renderer.setSize(w,h,false);cam.resize(w,h,phone,preview,buttons);kit.aspect(w/h);
   const map=[1024,1024,512,512][tier];
   if(kit.key.shadow.mapSize.x!==map){kit.key.shadow.mapSize.set(map,map);kit.key.shadow.map?.dispose();kit.key.shadow.map=null}
   kit.key.castShadow=tier<3;juice.quality=[1,.8,.55,.35][tier]
  }
  function pace(gap,busy){
   // Lower the resolution only after sustained slow frames. Text stays sharp.
   // Large rooms can fall below 10 fps before the normal sample fills.
   // Drop effects quickly after sustained stalls, ignoring tab switches.
   if(!busy||globalThis.document?.hidden||gap<=0){stalls=0;return}
   stalls=gap>.08?stalls+1:0;
   if(stalls>=5&&tier<3){
    tier=min(3,tier+2);count=slow=crawl=stalls=0;return
   }
   if(gap>.3)return;
   // A steady 30 Hz display is fine. Only a struggling one gives up shadows.
   count++;if(gap>.026)slow++;if(gap>.045)crawl++;
   if(count>=75){if(slow>=26&&tier<2||crawl>=26&&tier<3)tier++;count=slow=crawl=0}
  }
  function enter(g,w){
   const switched=g!==game;
   if(switched){
    if(room)room.visible=false;
    game=g;view=views[g];room=rooms.get(g);
    if(!room){
     room=kit.group(scene);rooms.set(g,room);
     room.userData.set=view.build(room,kit,ctx)||{};
    }
    room.visible=true;ctx.set=room.userData.set;ctx.dust=view.dust??0xffffff;
    kit.dress(view.look);juice.vignette(view.vignette??.2)
   }
   if(switched||born!==w.born){
    ctx.arrowHide=0;
    born=w.born;seen.clear();fired.clear();memory.clear();presses.length=0;
    juice.reset();cast.reset();cam.reset();active=null;view.enter?.(w,ctx)
   }
  }
  const box={x:0,z:0};
  function shot(w,me,phone){
   const b=view.bounds||{x:5,z:3.81,top:1.5},tall=W/H<.82,s=view.camera?.(w,ctx)||{};
   const follow=phone&&tall&&!still&&!ctx.preview&&view.follow!==false,span=s.span??(follow?view.span??6.9:99);
   if(!s.points){
    let l=-b.x,r=b.x,n=-b.z,f=b.z;
    // Between 0 (whole arena) and 1 (just the action). Everyone is always
    // inside the box, so a tighter shot can never hide a player.
    const tight=still||follow?0:s.tight??view.tight??.3;
    if(tight>0){
     let L=9,R=-9,N=9,F=-9;
     for(const p of w.b)if(!p.left&&!p.out){L=min(L,p.x);R=max(R,p.x);N=min(N,p.z);F=max(F,p.z)}
     for(const q of s.include||[]){L=min(L,q.x);R=max(R,q.x);N=min(N,q.z);F=max(F,q.z)}
     if(R>=L){l=lerp(l,max(l,L-1.5),tight);r=lerp(r,min(r,R+1.5),tight);n=lerp(n,max(n,N-1.4),tight);f=lerp(f,min(f,F+1.2),tight)}
    }
    s.points=[{x:l,z:n},{x:r,z:n},{x:l,z:f},{x:r,z:f},{x:(l+r)/2,z:n,y:b.top??1.5}];
    if(s.x===undefined)s.x=(l+r)/2
   }
   if(follow&&me){const m=max(0,b.x+.8-span/2);s.x=clamp(me.x+(s.bias??0),-m,m)}
   s.span=span;s.tilt??=typeof view.tilt==='function'?view.tilt(W/H,phone):(view.tilt??50)+(tall?12:0);
   return s
  }
  // Events every game shares: a shove landing and points arriving.
  function common(w){
   for(let i=0;i<w.b.length;i++){
    const p=w.b[i];if(p.left)continue;
    if(ctx.edge('shove'+i,p.shoveAt)&&ctx.fresh(p.shoveAt)&&view.shoved?.(w,p,i,ctx)!==false){
     ctx.hit(p.x,p.z,p.shoveX??0,p.shoveZ??0,{seats:[i,p.shoveBy].filter(k=>k>=0),color:view.hitColor??0xfff3b0});cast.squash(i,.34)
    }
    const score=floor(p.score||0);
    if(ctx.edge('score'+i,score)&&score>ctx.before){
     const gain=score-ctx.before,o=view.scored?view.scored(w,p,i,gain,ctx):{};
     if(o!==false){
      const mine=i===ctx.me,a=cast.seats[i];
      if(ctx.me<0||mine||o?.all)juice.pop({x:a?.x??p.x,y:(a?.y??0)+1.5,z:a?.z??p.z,text:o?.text??'+'+gain,color:o?.color??(gain>1?S.ink.gold:S.ink.white),size:(mine?.62:.46)+min(.2,gain*.04)});
      if(mine)ctx.arrowHide=.6;
      cast.hop(i,.22);if(mine)ctx.sound(o?.sound??(gain>1?'gem':'coin'),{i,pitch:1+min(.5,gain*.04)});else if(ctx.me<0)ctx.sound(o?.sound??'coin',{x:p.x,vol:.55})
     }
    }
   }
  }
  const smooth=[];
  function frame(time,opts){
   const w0=opts.world,g=w0.g,preview=!!opts.preview,me=opts.me??-1,phone=me>=0;
   painted=globalThis.performance?.now()??0;
  const gap=time-last,dt=clamp(gap,0,.05);last=time;
   pace(gap,!preview&&game===g&&born===w0.born);size(phone,preview,!!globalThis.PartyCore.festival.games[g]?.controls);
   if(!W||!H)return;
   enter(g,w0);
   let w=w0;
   Object.assign(ctx,{dt,gap:clamp(gap,0,.3),time,preview,me,phone,W,H,tall:W/H<=1,people:opts.people,now:opts.now??0,screenOn:!!opts.screenOn,quality:tier,practiceSeat:opts.practiceSeat,world:w0});
   if(preview){
    // Rehearsals tick at 20 Hz with no predictor. Ease between their steps.
    ctx.t=ctx.t===undefined||abs(ctx.t-w0.t)>.4||active===null?w0.t:clamp(ctx.t+dt,w0.t-.06,w0.t+.06);
    w={...w0,visualT:ctx.t,b:w0.b.map((p,i)=>{const q=smooth[i]||={};if(active===null||hypot(q.x-p.x,q.z-p.z)>1.6||!(q.x===q.x)){q.x=p.x;q.z=p.z}q.x=damp(q.x,p.x,24,dt);q.z=damp(q.z,p.z,24,dt);return {...p,x:q.x,z:q.z}})}
   }else ctx.t=w0.visualT??w0.t;
   active=w0.born;
   while(presses.length){
    const e=presses.shift(),p=w.b[me];
    if(!p||e.game!==g||preview)continue;
    if(e.ready===false){S.audio.play('tick',{vol:.5,pitch:.6});continue}
    S.audio.buzz('tap');
    if(view.press?.(w,ctx,e)!==false){cast.squash(me,-.3);ctx.sound('whoosh',{i:me,vol:.7})}
   }
   ctx.arrowHide=max(0,(ctx.arrowHide||0)-ctx.gap);
   common(w);view.watch?.(w,ctx);
   const s=shot(w,w.b[me],phone);cam.update(dt,s,phone&&view.follow!==false?w.b[me]:null,still);
   cast.update(w,ctx,view);view.draw(w,ctx,room.userData.set);juice.update(dt,ctx.gap,{x:cam.state.x,half:cam.state.span/2,min:(W<600?17:22)/cam.state.unit});
   names(w,opts,phone);
   if(!api.skip)renderer.render(scene,cam.cam)
  }
  const taken=[];
  function names(w,opts,phone){
   taken.length=0;
   const tags=tools.tokens||[],def=globalThis.PartyCore.festival.games[w.g],n=w.b.length,star=view.holder?.(w)??-1;
   // The seat that matters most is placed first, and nothing sits on its prize.
   if(star>=0&&cast.seats[star]&&!phone){const q=cast.seats[star],[X,Y,u]=cam.project(q.x,q.z,q.y+q.size*2.6);taken.push({x:X,y:Y,half:u*.42,tall:u*.55})}
   const order=tags.map((_,i)=>i);if(star>=0)order.splice(order.indexOf(star),1),order.unshift(star);
   for(const i of order){
    const el=tags[i],a=cast.seats[i],p=w.b[i];
    // A small locator follows the local player, even when a taller toy
    // blocks the 3D pointer. Keep custom lane and targeting views clear.
    const local=phone&&i===opts.me&&w.g<52&&w.g!==13&&globalThis.PartyCore.directional(w.g);
    const show=!!(opts.labels&&(!phone||local)&&p&&!p.left&&!p.out&&a?.base.visible&&view.names!==false&&!def?.scenePose);
    if(el.hidden===show)el.hidden=!show;
    if(!show)continue;
    if(local){
     const [x,y,u]=cam.project(a.x,a.z,a.y+a.lean.position.y+a.size*2.85+(view.arrow?.(w,ctx)||0));
     // Lift the label above the first score pop. The floor ring stays put.
     const Y=clamp(y-16-(ctx.arrowHide>0?min(28,u*.52):0),H*cam.safe.top+12,H*(1-cam.safe.bottom)-14);
     const X=clamp(x,26,W-26);
     if(el.textContent!=='YOU')el.textContent='YOU';
     el.className='tag spotMe';el.style.maxWidth='';
     el.style.transform='translate(-50%,-50%) translate('+Math.round(X)+'px,'+Math.round(Y)+'px)';
     taken.push({x:X,y:Y,half:25});continue
    }
    const name=Array.from(opts.people[i].name||'').slice(0,8).join('');
    const cookie=w.g===40&&n>6,safe=cookie&&def.safe(w,p);
    const text='P'+(i+1)+(cookie?(safe?' ✓':' ×'):n>6?'':' '+name);
    if(el.textContent!==text)el.textContent=text;
    el.className=cookie?'tag index '+(safe?'cookieIn':'cookieOut'):i===star?'tag index holder':'tag index';
    const [x,y]=cam.project(a.x,a.z+.62,a.y*.0+.02);
    // Find the closest gap around a player's feet. Never stack a name
    // through the toolbar. The padding is tied to the display's CSS font.
    const font=clamp(W*.0117,13,22),line=Math.ceil(font*1.52+6);
    // Reserve extra space for wide glyphs. Bound the CSS box by exactly
    // the same budget, including padding, without measuring layout per tick.
    const wide=n<=6?(name.match(/[MW@%\u0080-\uffff]/gu)||[]).length:0;
    const half=Math.ceil(font*(text.length*.37+wide*.19+.59))+4;
    el.style.maxWidth=(2*half-4)+'px';
    const top=H*cam.safe.top+line/2,bottom=H*(1-cam.safe.bottom)-line/2;
    const x0=clamp(x,half+2,W-half-2),y0=clamp(y,top,bottom);
    let X=x0,Y=y0;
    const room=(left,v)=>!taken.some(q=>abs(q.x-left)<q.half+half&&abs(q.y-v)<(q.tall?q.tall+line/2:line));
    if(!room(X,Y)){
     search:for(let r=1;r<=5;r++)for(let dx=0;dx<=r;dx++)for(const dir of [1,-1]){
      if(!dx&&dir<0)continue;
      const px=clamp(x0+dir*dx*(2*half+1),half+2,W-half-2);
      for(const sign of [1,-1]){
       const py=clamp(y0+sign*(r-dx)*(line+1),top,bottom);
       if(room(px,py)){X=px;Y=py;break search}
      }
     }
    }
    taken.push({x:X,y:Y,half,cookieSeat:cookie?i:undefined});
    el.style.transform='translate(-50%,-50%) translate('+Math.round(X)+'px,'+Math.round(Y)+'px)'
   }
  }
  const api={frame,labels:taken,project:cam.project,cam,ctx,kit,cast,fx:juice,scene,skip:false,
   get tilt(){return Math.sin(cam.state.pitch)},leave(){
    sized='';tier=count=slow=crawl=stalls=last=0;
    for(const el of tools.tokens||[]){el.hidden=true;el.className='tag';el.style.maxWidth=''}
   },
   get tier(){return tier},set tier(v){tier=v;sized=''}};
  return api
 }
 S.create=create;
 // Called on the very frame of a press, before any network round trip.
 // A paired pad has no 3D view, so it answers with touch and sound directly.
 S.press=e=>{
  if((globalThis.performance?.now()??0)-painted>160){
   if(e.ready===false)S.audio.play('tick',{vol:.5,pitch:.6});
   else{S.audio.buzz('tap');S.audio.play('whoosh',{vol:.4})}
   return
  }
  if(presses.length<6)presses.push(e)
 };
 // Is the 3D engine really on screen? False for the 2D fallback and paired pads.
 S.live=()=>(globalThis.performance?.now()??0)-painted<500;
 S.handles=g=>Object.hasOwn(views,g)
})();
