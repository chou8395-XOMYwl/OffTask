// The last splash and the last downbeat are always scored, even if a phone
// sleeps through a cue. Timelines advance on the same 50 ms clock as steering.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{cos,sin,PI,hypot}=Math,TAU=2*PI;
 // Cues shared by the arena games. Project the actual footprint rather than
 // scaling a screen-space ellipse. The far and near edges stay on the floor
 // even when a perspective camera shifts or the phone rotates.
 const arc=Array.from({length:48},(_,k)=>[cos(TAU*k/48-PI/2),sin(TAU*k/48-PI/2)]);
 F.courtCue=function(ctx,project){
  const unit=project(0,0)[2];
  ctx.lineJoin=ctx.lineCap='round';
  function line(x,z,first=false,h=.14){
   const [a,b]=project(x,z,h);if(first)ctx.moveTo(a,b);else ctx.lineTo(a,b)
  }
  function box(x1,z1,x2,z2){
   ctx.beginPath();line(x1,z1,true);line(x2,z1);line(x2,z2);line(x1,z2);ctx.closePath()
  }
  function ring(p,r,f=1){
   ctx.beginPath();
   const n=48*f;
   for(let k=0;k<n;k++)line(p.x+arc[k][0]*r,p.z+arc[k][1]*r,!k);
   if(f===1)ctx.closePath();
   else line(p.x+sin(TAU*f)*r,p.z-cos(TAU*f)*r)
  }
  function stroke(tint,width,edge='#271341',border=.048){
   const px=Math.max(1.5,unit*width);
   if(border>0){
    ctx.lineWidth=px+Math.max(1.8,unit*border);
    ctx.strokeStyle=edge;ctx.stroke()
   }
   ctx.lineWidth=px;ctx.strokeStyle=tint;ctx.stroke()
  }
  return {unit,line,box,ring,stroke}
 };
 // Reserve a sliver of depth for small, moving scoring objects. This keeps
 // the model and its shading intact through a pileup, including self-occlusion
 // and overlap with another ball. No extra render pass or shared material edits.
 F.foregroundProp=function(root){
  const copies=new Map();
  root.traverse(o=>{
   if(!o.isMesh)return;
   const source=o.material;
   if(!copies.has(source)){
    const m=source.clone();
    m.onBeforeCompile=shader=>{
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z = .04 * gl_Position.z - .94 * gl_Position.w;')
    };
    copies.set(source,m)
   }
   o.material=copies.get(source)
  })
 };
 const times=[[4,3.8,3.5,3.15,2.95,2.75,2.55,2.30],
  [3.65,3.25,3,2.8,2.65,2.50,2.25,2.10,1.95]];
 const rain=w=>w.g===30;
 // Strike a pose on the gold beat to bank the whole dance. An early
 // pulse is useful for clearing a space but still needs a safe finish.
 const beatLength=a=>a.round===1?.8:a.round<5?.65:a.round<8?.55:.5;
 const downbeat=a=>a.drop??+(a.end-beatLength(a)).toFixed(2);
 const goldBeat=(a,t)=>!a.result&&t>=downbeat(a)&&t<=a.end;
 const windup=.15;
 const reach=p=>p.locked?2.15:1.8;
 // Subtract an epsilon so exactly 0.8 seconds reads 2 on every device.
 const countdown=left=>Math.max(0,Math.ceil((left-1e-6)/.4));
 function start(w){
  const a=w.play,wet=rain(w),stage=a.round=(a.round||0)+1;
  a.start=w.t;a.result=false;a.span=times[+!wet][stage-1];
  a.end=+(w.t+a.span).toFixed(2);a.next=+(a.end+(wet?.75:.65)).toFixed(2);
  // Each new forecast is fully described by the public room state.
  const rand=i=>F.rand(w.seed+stage*173+i*41);
  if(wet){
   // Every fourth shower the whole room piles under a single wandering flower.
   a.crowd=stage%4===0;
   const n=a.crowd?1:w.b.length>=9?3:2;
   a.radius=a.crowd?1.68+w.b.length*.045:1.68-.045*(stage-1)+(n===3?.06:0);
   a.rx=a.crowd?1.82:3.25;a.rz=a.crowd?1.28:2.24;
   for(const p of w.b){
    p.pose=0;p.lastDryHit=null;p.lunge=null;
    p.dashGoal=p.aimedGold=p.defended=p.lostGold=-1;p.offGold=false
   }
   a.angle=a.flowers?a.phase+PI/n:TAU*rand(0);
   a.drift=stage===1?0:(rand(1)>.5?1:-1)*(.22+.035*stage);
   // Teach the ring first. Then alternate shores, always leaving time
   // for a rescue dash between the last crest and the scoring shower.
   a.flood=stage===1?null:{
    dir:a.flood?-a.flood.dir:cos(a.angle)<0?-1:1,
    start:+(a.start+1-stage*.05).toFixed(2),
    end:+(a.end-1.15+stage*.05).toFixed(2)
   };
   a.flowers=Array.from({length:n},()=>({first:[]}));
   orbit(w)
  }else{
   // Rotate the lit floors, leaving one in each row to start. Keep the
   // old wire layout so a client can rejoin a room during an update.
   a.drop=+(a.end-beatLength(a)).toFixed(2);
   const old=a.types,prior=a.cue??-1;
   a.cue=prior<0?Math.floor(rand(0)*3):(prior+1+Math.floor(rand(1)*2))%3;
   const sign=rand(2)<.5?1:2,shift=Math.floor(rand(3)*3);
   a.types=Array.from({length:9},(_,i)=>(i%3+sign*Math.floor(i/3)+shift)%3);
   if(old)for(let j=0;j<9;j+=3){
    const at=old.indexOf(prior,j);
    if(at>=j&&at<j+3&&a.types[at]===a.cue){
     const next=j+(at+1)%3;
     [a.types[at],a.types[next]]=[a.types[next],a.types[at]]
    }
   }
   // Begin with three ways to score. Narrow the floor to two and then one,
   // leaving a direct path to the last beat from any edge of the floor.
   if(stage>=5){
    const keepRow=rand(4)<.5?0:2;
    const last=stage===9?4:stage===8&&a.types[4]===a.cue?
     (old[3]!==prior?3:5):a.types.indexOf(a.cue,3);
    for(let j=0;j<9;j++)if(a.types[j]===a.cue&&
     (stage>=8?j!==last:Math.floor(j/3)===keepRow))a.types[j]=(a.cue+1+j%2)%3;
    if(stage>=8)a.types[last]=a.cue
   }
   a.spots=a.types.filter(k=>k===a.cue).length;
   // Turn the last two lights into a traveling dance. The eighth beat
   // sweeps vertically, then the same light curves back to center stage.
   // Keep the whole floor usable between beats, even if no one scores.
   if(stage===8){
    a.slide={side:lastSide(a),dir:rand(6)<.5?-1:1}
   }
   if(a.slide)a.light=danceLight(a,w.t);
   for(const p of w.b){
    p.danced=false;p.locked=false;p.pose=0;p.lastTile=null;p.centerGap=null;
    p.pulse=null;p.pulseX=null;p.pulseZ=null
   }
  }
 }
 function lastSide(a){return a.types[3]===a.cue?-1:1}
 function danceLight(a,t){
  const {side,dir}=a.slide;
  // The target moves during the opening of the gold window, then plants
  // for the last .3s. A player's lock is measured at their actual tap.
  const u=F.clamp((t-a.start)/(a.span-.3),0,1),v=u*u*(3-2*u);
  if(a.round===8)return {x:3.14*side,z:dir*(3.8*v-1.9)};
  return {x:3.14*side*(1-v),z:dir*1.9*(1-v)*(1-2.8*v)}
 }
 function phaseAt(a,t){
  const u=F.clamp((t-a.start)/(a.span-.8),0,1);
  // Gradually coast to a stop, giving each shelter a stationary finish.
  return a.angle+a.drift*(a.span-.8)*u*(1-.38*u)
 }
 function orbit(w){
  const a=w.play;
  a.phase=phaseAt(a,w.t);
  a.flowers.forEach((f,i)=>{
   const phi=a.phase+TAU*i/a.flowers.length;
   f.x=(a.rx??3.25)*cos(phi);f.z=(a.rz??2.24)*sin(phi)
  })
 }
 function before(w){
  const a=w.play;
  if(a.result&&w.t>=a.next&&a.round<times[+!rain(w)].length)start(w);
  else if(!a.result&&rain(w))orbit(w);
  else if(!a.result&&a.slide)a.light=danceLight(a,w.t)
 }
 const nearest=(a,p)=>a.flowers.reduce((f,g)=>F.len(p,g)<F.len(p,f)?g:f);
 const crestX=(wave,t)=>wave.dir*4.65*(2*F.clamp((t-wave.start)/(wave.end-wave.start),0,1)-1);
 function sweep(w){
  const a=w.play,wave=a.flood;
  if(!wave||w.t<wave.start||w.t>wave.end)return;
  const x=crestX(wave,w.t);
  for(const p of w.b){
   // Test the entire swept side, even if the player dashed across the
   // crest between ticks. Leaving shelter after it passes stays safe.
   if(p.left||p.out||p.floodSeen===a.round||(p.x-x)*wave.dir>0)continue;
   p.floodSeen=a.round;
   if(p.boost||p.guardUntil>w.t||F.len(p,nearest(a,p))<=a.radius)continue;
   p.floodHit=a.round;
   // Use the arena's normal hit friction. Steering remains live, even
   // during contact, and a Dash arriving during the slide breaks free.
   p.vx=wave.dir*(9+a.round*.5);p.hit=.9;
   F.say(w,p,'Whoosh!',.38)
  }
 }
 const tile=p=>F.clamp(Math.floor((p.z+3.9)/2.6),0,2)*3+F.clamp(Math.floor((p.x+5.1)/3.4),0,2);
 const center=i=>({x:(i%3-1)*3.4,z:(Math.floor(i/3)-1)*2.6});
 const lit=(a,p)=>a.light?
  Math.abs(a.light.x-p.x)<=1.7&&Math.abs(a.light.z-p.z)<=1.3:a.types[tile(p)]===a.cue;
 // A gold ring may extend past a wall. Preserve the incoming direction
 // where possible, glancing along the wall if it would trap the rival.
 function bump(w,p,q,f){
  const a=w.play,wet=rain(w),inside=wet?F.len(f,q)<=a.radius:lit(a,q);
  let distance=wet?Math.max(1.76,a.radius+.18):p.locked?2.28:1.9;
  const aim=wet?Math.atan2(q.z-p.z,q.x-p.x):Math.atan2(q.z-p.pulseZ,q.x-p.pulseX);
  let dir;
  if(inside)for(const shift of [0,.52,-.52,1.04,-1.04,1.54,-1.54]){
   const x=cos(aim+shift),z=sin(aim+shift);
   const end={x:F.clamp(q.x+distance*x,-4.65,4.65),z:F.clamp(q.z+distance*z,-3.4,3.4)};
   if(wet?a.flowers.some(g=>F.len(g,end)<a.radius+.04):lit(a,end))continue;
   dir=[x,z];break
  }
  // A corner tile has two walls. Bounce back across its short side
  // if even a glancing hit would leave the player pinned in the corner.
  if(!wet&&inside&&!dir){
   dir=[0,q.z>0?-1:1];distance=2.22
  }
  if(!wet&&!dir)dir=[cos(aim),sin(aim)];
  if(!C.shove(w,p,q,{distance,dir,guard:.88}))return false;
  if(inside&&q.started){
   if(wet){
    q.lastDryHit=w.t;q.lostGold=a.flowers.indexOf(f);q.offGold=false
   }
   else q.lastTile=w.t
  }
  return true
 }
 // While standing on gold a neutral tap covers one nearby rival sharing
 // that ring. Steering instead requires a real, forward dash collision.
 function rival(w,p,f,holding,counter=false){
  const cover=holding&&F.len(f,p)<=w.play.radius;
  let best,distance=cover?1.86:.98;
  for(const q of w.b){
   if(q===p||q.left||q.out||q.dizzy||q.air||q.guardUntil>w.t)continue;
   // Opposing taps in one simulation tick must block each other, even
   // though the room processes their inputs one at a time.
   if(q.boost&&!(counter&&q.stamp===w.at))continue;
   const d=F.len(p,q);
   if(d>distance)continue;
   if(cover?F.len(f,q)>w.play.radius:(q.x-p.x)*p.vx+(q.z-p.z)*p.vz<0)continue;
   best=q;distance=d
  }
  return best
 }
 // The first shower is a free practice window. After it, the mark on
 // your nearest rival and the scoring clock use this same final beat.
 const bumpTime=(a,t)=>a.round===1||a.end-t<=.9+1e-6;
 const dashRecovery=1.18;
 // After the introductory shower a planted shove winds up at one
 // rival. Pink means a real, returnable shove. Steered dashes still
 // require contact and the first shower keeps its instant bump.
 const warning=.35;
 function incoming(w,p,pressed=false){
  if(p.left||!pressed&&p.wait>0||p.bumpWave===w.play.round||p.shoveUntil>w.t||p.guardUntil>w.t)return;
  const i=w.b.indexOf(p);
  return w.b.find(q=>q.lunge?.to===i&&!q.left&&q.lunge.at+warning>w.t&&
    q.lunge.ring===w.play.flowers.indexOf(nearest(w.play,p))&&F.len(q,p)<=2.12&&
    F.len(p,w.play.flowers[q.lunge.ring])<=w.play.radius)
 }
 function landShove(w,p){
  const l=p.lunge;
  if(!l||w.t-l.at<warning-1e-6)return;
  p.lunge=null;
  const q=w.b[l.to],f=w.play.flowers[l.ring];
  if(!p.left&&q&&!q.left&&!(p.shoveUntil>w.t)&&!q.boost&&F.len(p,q)<=2.12&&
     F.len(p,f)<=w.play.radius&&F.len(q,f)<=w.play.radius&&bump(w,p,q,f))F.say(w,p,'Splash!',.29)
 }
 function target(w,i){
  const a=w.play,p=w.b[i];
  if(!p||p.left||p.out||p.dizzy||p.wait||a.result||p.shoveUntil>w.t)return;
  const f=nearest(a,p);
  if(p.bumpWave!==a.round&&bumpTime(a,w.t)&&F.len(f,p)<=a.radius){
   return incoming(w,p)||(a.round===1||a.end-w.t>=warning+.099?rival(w,p,f,true):undefined)
  }
 }
 function boogie(w,p){
  const a=w.play;
  // A last-second tap can still save the points during a shove until
  // the player's feet actually leave the light. It never stops the slide.
  if(a.result||!lit(a,p)){p.wait=.12;return}
  p.wait=.96;p.danced=true;p.pose=1;
  p.pulse=w.t;p.pulseX=p.x;p.pulseZ=p.z;
  F.fx(w,p,'dance');
  if(goldBeat(a,w.t)){
   // Capture the dancer's position at the lock, before a later hit
   // can move them away. A tied final beat rewards precise placement.
   if(a.round===9&&p.centerGap==null)p.centerGap=F.len(p,a.light||center(tile(p)));
   p.locked=true;
   F.say(w,p,'Locked!',Math.max(.26,a.end-w.t))
  }
  p.guardUntil=Math.max(p.guardUntil||0,w.t+.32)
 }
 // The ring blooms at the dancer's feet. Give other players three ticks
 // to dance in sync or step out. Resolve after every seat, including bots,
 // has acted, so same-tick taps always protect BOTH dancers.
 function soundWave(w,p){
  // A pulse in an older saved room has already hit and has no origin.
  if(p.left||p.pulse==null||p.pulseX==null||p.pulseZ==null||Math.abs(w.t-p.pulse-windup)>1e-6)return;
  for(const q of w.b){
   if(q===p||q.left||hypot(q.x-p.pulseX,q.z-p.pulseZ)>reach(p))continue;
   if(q.pulse!=null&&Math.abs(q.pulse-p.pulse)<=windup+1e-6){
    // Timestamp the pair together so both models kick on one downbeat.
    w.play.syncAt=p.syncAt=q.syncAt=w.t;
    F.say(w,q,q.locked?'Sync! +3':'In sync!',.37);
    F.say(w,p,p.locked?'Sync! +3':'In sync!',.37)
   }else bump(w,p,q)
  }
 }
 // Choose a shelter at press time. A neutral rescue or a dash already
 // on gold cannot win an aiming bonus. Require both aim and arrival, so
 // steering away or sliding past the edge doesn't count.
 function dashGoal(a,p){
  const speed=hypot(p.mx,p.mz);
  if(speed<.1||F.len(p,nearest(a,p))<=a.radius)return -1;
  let best=-1,distance=Infinity;
  a.flowers.forEach((f,i)=>{
   const d=F.len(f,p);
   if(d>=distance||(f.x-p.x)*p.mx+(f.z-p.z)*p.mz<.95*d*speed)return;
   best=i;distance=d
  });
  return best
 }
 function goldPlay(w,p){
  const a=w.play,goal=a.flowers[p.dashGoal],lost=a.flowers[p.lostGold];
  if(p.boost&&goal&&!(p.shoveUntil>w.t)&&F.len(goal,p)<=a.radius*.8){
   p.aimedGold=p.dashGoal;p.dashGoal=-1;
   F.say(w,p,'On target!',.42)
  }
  if(!lost)return;
  if(F.len(lost,p)>a.radius){p.offGold=true;return}
  // Only a deliberate return to the same ring after an actual ejection.
  // A moving flower drifting back over an idle player is not a defense.
  if(p.offGold&&!p.shoveUntil&&p.press>=w.born+Math.round(p.lastDryHit*1000)&&
     w.at-p.press<760&&hypot(p.mx,p.mz)>.1){
   p.defended=p.lostGold;p.lostGold=-1;
   F.say(w,p,'Reclaimed!',.42)
  }
 }
 function goldBonus(a,p,f){
  const i=a.flowers.indexOf(f);
  return Number(p.aimedGold===i)+Number(p.defended===i)
 }
 function resolve(w){
  const a=w.play,wet=rain(w);
  F.separate(w,wet?.75:.7);
  if(a.result)return;
  if(wet)sweep(w);
  // One hit per dash. Two dashes cancel each other. Once the splash
  // lands, stop starting new hits that would animate after scoring.
  if(wet&&w.t<a.end)for(const p of w.b){
   if(p.lunge)landShove(w,p);
   if(!p.boost||p.left||p.bumped||p.shoveUntil>w.t)continue;
   const f=nearest(a,p),holding=p.guideUntil>w.t;
   if(!holding&&hypot(p.vx,p.vz)<2.45)continue;
   const q=rival(w,p,f,holding);
   if(q&&bump(w,p,q,nearest(a,q)))p.bumped=true
  }
  if(wet)for(const p of w.b)if(!p.left&&!p.out&&p.started)goldPlay(w,p);
  if(wet)for(const f of a.flowers){
   // Same-tick arrivals share first place. This avoids seat order deciding
   // the bonus. Claimants still have to be inside THIS flower at splash time.
   if(!f.first.length&&w.t>=a.start+.3)
    w.b.forEach((p,i)=>{if(!p.left&&p.started&&F.len(f,p)<=a.radius)f.first.push(i)})
  }
  if(!wet)for(const p of w.b){
   if(w.t<a.end)soundWave(w,p);
   p.pose=Number(p.locked||p.pulse!=null&&w.t-p.pulse<.6);
   if(p.started&&lit(a,p))p.lastTile=w.t
  }
  if(w.t<a.end)return;
  a.result=true;a.safe=0;
  w.b.forEach((p,i)=>{
   if(p.left)return;
   // A lucky spawn is not a claim. Once a player joins in, staying
   // put is a valid defense for the rest of the game.
   if(!p.started){p.prize=0;return}
   const f=wet&&nearest(a,p);
   const safe=wet?F.len(p,f)<=a.radius:p.locked||lit(a,p);
   // A last-second hit earns a consolation point only if the victim
   // actually held a safe spot. Walking out of shelter earns nothing.
   const saved=!safe&&(wet?p.lastDryHit!=null&&w.t-p.lastDryHit<=.42:
    p.lastTile!=null&&w.t-p.lastTile<=.26);
   p.prize=safe?2+(wet?Number(f.first.includes(i))+goldBonus(a,p,f):Number(p.locked)):saved?1:0;
   if(safe){
    a.safe++;p.score+=p.prize;
    F.say(w,p,'+'+p.prize);p.pose=1
   }else{
    if(saved)p.score+=p.prize;
    F.say(w,p,saved?'Close! +1':wet?'Splat!':'Boing!',.54);
    p.hit=1;p.dizzy=.36;
    if(wet)p.squash=.54;else p.air=.78
   }
  })
  if(!wet&&a.round===9){
   const active=w.b.filter(p=>p.started&&!p.left);
   const top=Math.max(...active.map(p=>p.score));
   const tied=active.filter(p=>p.score===top);
   if(tied.length<2)return;
   const locked=tied.filter(p=>p.locked&&p.centerGap!=null);
   const best=Math.min(...locked.map(p=>p.centerGap));
   const winners=locked.filter(p=>p.centerGap<=best+.025);
   if(winners.length===tied.length)return;
   for(const p of winners){
    p.prize++;p.score++;a.decided=true;F.say(w,p,'Center! +4',.65)
   }
  }
 }
 function bot(w,p,i){
  const a=w.play,wet=rain(w);
  if(a.result||w.t-a.start<.44+.08*i)return [0,0,false];
  const goal=wet?nearest(a,p):a.light||a.types.reduce((best,v,k)=>{
   if(v!==a.cue)return best;
   const c=center(k);
   return !best||F.len(c,p)<F.len(best,p)?c:best
  },null);
  const d=F.len(p,goal);
  // Let the practice crowd sometimes fumble a cue.
  const sleepy=(i*3+a.round*5)%7<2;
  if(sleepy&&a.end-w.t>.15)return [0,0,false];
  // After the first shower, a few bots deliberately contest shared rings
  // with enough time left for a player to tap back in.
  if(wet&&a.round>1){
   if(w.t-p.shoveAt<.42)return [0,0,false];
   const left=a.end-w.t;
   if((i+a.round)%3!==0&&left>.53&&left<.69+((i*3+a.round)%4)*.06&&target(w,i))
    return [0,0,true]
  }
  const use=wet?d>2.6:!p.danced&&!sleepy&&(a.round+i)%4!==0&&lit(a,p)&&
   goldBeat(a,w.t)&&w.t>=downbeat(a)+.1+.05*((i+a.round)%5);
  return [(goal.x-p.x)*1.28,(goal.z-p.z)*1.28,use]
 }
 function hint(w,i){
  const a=w.play,p=w.b[i];
  if(a.result&&a.decided&&(!p||p.prize===4))return p?'Center! +4':'Closest Boogie wins!';
  if(a.result&&p&&!p.started)return rain(w)?'Move or tap Dash to play!':'Move or tap Boogie to play!';
  if(a.result&&p&&rain(w)&&p.prize>=3){
   const bonus=goldBonus(a,p,nearest(a,p));
   if(bonus)return (bonus===2?'Aim + defense':p.defended===a.flowers.indexOf(nearest(a,p))?'Defended!':'On target!')+' +'+p.prize
  }
  if(a.result)return p?(p.prize===1?'Close! +1':p.prize?(rain(w)?'Dry! +':'Groovy! +')+p.prize:rain(w)?'Slimed!':'Lights out!'):
   a.safe+(rain(w)?' stayed dry!':' on the beat!');
  if(!rain(w)){
   const gold=goldBeat(a,w.visualT??w.t);
   if(p?.locked)return 'Locked in! +3';
   if(a.light&&!gold&&(!p||!lit(a,p)))return a.round===8?'Follow the sliding spotlight!':'Follow the light to center!';
   if(!p)return gold?'Boogie! Bump rivals off!':a.round===9?'Center stage! Closest breaks ties':'Run to a spotlight!';
   if(!lit(a,p))return w.t-p.shoveAt<.7?'Bumped! Run back!':a.light?'Get on the moving light!':gold?'Get on gold!':'Run to a spotlight!';
   if(p.wait)return 'Hold the spotlight!';
   if(gold)return a.round===9?'Boogie! Closest breaks ties':'Boogie! Lock +3 and bump!';
   if(w.b.some(q=>q!==p&&!q.left&&q.pulse!=null&&w.t-q.pulse<windup&&
    hypot(p.x-q.pulseX,p.z-q.pulseZ)<=reach(q)))return 'Boogie to block!';
   return downbeat(a)-w.t>1?'Boogie to bump or wait for gold!':'Get ready for gold!'
  }
  const wave=a.flood&&w.t<a.flood.end&&!bumpTime(a,w.t);
  if(!p)return wave?'Dash through the wave or stay on gold!':bumpTime(a,w.t)?'Dash now to bump rivals!':'Hold gold · Wait for the bump cue!';
  const f=nearest(a,p);
  if(F.len(p,f)<=a.radius){
   if(incoming(w,p))return 'Block now! Send it back!';
   if(p.lunge)return 'Hold gold · Shove incoming!';
   if(target(w,i))return hypot(p.mx,p.mz)>.1?'Let go, then Dash to bump!':'Tap Bump to push them out!';
   if(!p.started)return 'Tap Dash to claim this ring!';
   if(p.bumpWave!==a.round&&!bumpTime(a,w.t)&&rival(w,p,f,true))return 'Wait for BUMP!';
   const extra=goldBonus(a,p,f),value=2+Number(f.first.includes(i))+extra;
   if(extra)return (p.defended===a.flowers.indexOf(f)?'Defended!':'On target!')+' Hold for +'+value;
   if(p.bumpWave===a.round)return 'Bump used · Hold your spot!';
   if(wave&&p.floodSeen!==a.round)return 'Stay on gold to block the wave!';
   return f.first.includes(i)?'Stay here for +3!':'Stay in the ring! +2'
  }
  if(w.t-p.shoveAt<.72)return p.lostGold>=0?'Steer back in for +1!':p.wait>.15?'Bumped! Run back in!':'Bumped! Dash back in!';
  if(wave&&p.floodSeen!==a.round)return p.wait?'Get on gold before the wave!':'Dash through the wave to gold!';
  return !p.wait&&dashGoal(a,p)>=0?'Dash now · On target +1!':'Aim Dash at gold for +1!'
 }
 function banner(w){
  const a=w.play,wet=rain(w);
  if(!wet){
   if(a.decided)return 'Final · Center bonus +1!';
   const now=w.visualT??w.t,left=downbeat(a)-now;
   const stage=a.round===9?'Center':a.light?'Slide!':a.spots===1?'One light':'Spotlights';
   const beat=a.result?'Freeze!':left<=0?'BOOGIE!':countdown(left)<=3?countdown(left):'Move!';
   return a.round+'/9 · '+stage+' · '+beat
  }
  const now=w.visualT??w.t;
  const weather=a.flood&&now<a.flood.end?(a.flood.dir===1?'WAVE →':'← WAVE'):a.crowd?'ONE RING!':'RAIN';
  const cue=a.round>1&&bumpTime(a,w.t)&&!a.result?'BUMP!':weather;
  const time=a.result?'Splash!':Math.max(0,a.end-now).toFixed(1)+'s';
  return a.round+'/8 · '+cue+' · '+time
 }
 function weatherHud(w,i,{ctx,project,text}){
  const a=w.play;
  if(a.result){
   if(rain(w))for(const [j,p] of w.b.entries()){
    if(!p.left&&p.prize===1&&(i<0||i===j))text?.(p,'+1',p.z< -2?.99:-1.13,'#fff18a')
   }
   return
  }
  const c=F.courtCue(ctx,project),p=w.b[i],time=w.visualT??w.t;
  if(rain(w)){
   const wave=a.flood;
   if(wave&&time>=wave.start&&time<=wave.end){
    // A clean white crest cuts across the splashes and feet on the beach.
    const x=crestX(wave,time);
    ctx.beginPath();c.line(x,-3.69,true);c.line(x,3.69);
    c.stroke('#e6fff9',.056,'#1465aa',.072)
   }
   // The arc drains on the same clock used to settle the shove.
   // TV sees the whole challenge. A phone sees only its own duel.
   for(const from of w.b){
    const l=from.lunge,to=l&&w.b[l.to];
    if(!l||!to||to.left||from.left||i>=0&&p!==from&&p!==to)continue;
    const f=F.clamp((time-l.at)/warning,0,1);
    ctx.beginPath();c.line(from.x,from.z,true,.27);c.line(to.x,to.z,false,.27);
    c.stroke('#ff5784',.098);
    c.ring(to,.67,1-f);c.stroke('#fff7ac',.107,'#db1559',.11);
    if(p===to&&incoming(w,to))text?.(to,'BLOCK!',to.z< -2?1:-1.06,'#ffed76')
   }
   const hot=a.round>1&&bumpTime(a,w.t);
   for(const [index,f] of a.flowers.entries()){
    const theta=phaseAt(a,time)+TAU*index/a.flowers.length;
    const raft={x:(a.rx??3.25)*cos(theta),z:(a.rz??2.24)*sin(theta)};
    const inside=p&&F.len(p,f)<=a.radius;
    c.ring(raft,a.radius);
    c.stroke(inside?'#78ffde':hot?'#ff9b33':'#fff3a2',hot?.072:.046,'#52234dbd');
    // Pin a small gold crown to the claimed flower, not to the avatar.
    // A shared first arrival is still one marker on the same shelter.
    if(f.first?.length){
     const [x,y,u]=project(raft.x,raft.z+(raft.z>0?-1:1)*a.radius*.84,.19);
     const scale=F.clamp(u*.37,8,26);
     ctx.beginPath();
     for(const [j,[dx,dy]] of [[-.75,.41],[-1,-.64],[-.38,-.13],[0,-.95],[.38,-.13],[1,-.64],[.75,.41]].entries()){
      if(!j)ctx.moveTo(x+dx*scale,y+dy*scale);else ctx.lineTo(x+dx*scale,y+dy*scale)
     }
     ctx.closePath();ctx.fillStyle='#ffde24';ctx.fill();c.stroke('#fff39c',.025,'#713159',.067)
    }
    // Show the remaining shelter time on the same ring, even in a pile-up.
    if(a.end-time<1.2){
     c.ring(raft,a.radius,F.clamp((a.end-time)/1.2,0,1));
     c.stroke('#fff',.11,'#a25120',.034)
    }
   }
   return
  }
  for(const body of w.b){
   const age=time-(body.syncAt??-10);
   if(body.left||age<0||age>.48)continue;
   ctx.save();ctx.globalAlpha=1-(age/.48)**2;
   c.ring(body,.49+.86*age);
   c.stroke('#93fff6',.088,'#6321c2',.065);
   ctx.restore()
  }
  const gold=goldBeat(a,w.t),ticks=countdown(downbeat(a)-time);
  for(let j=0;j<9;j++)if(a.types[j]===a.cue){
   const {x,z}=a.slide?danceLight(a,time):center(j);
   c.box(x-1.7,z-1.3,x+1.7,z+1.3);
   c.stroke(gold?'#ffe662':'#96fffd',gold?.094:.048,'#391364df');
   // The four corners flash together on the downbeat. The center remains
   // free for the dancers, including in the final single spotlight.
   if(gold||ticks<=3){
    const size=gold?.56:.12*(4-ticks);
    ctx.beginPath();
    for(const sx of [-1,1])for(const sz of [-1,1]){
     c.line(x+sx*(1.7-size),z+sz*1.3,true);
     c.line(x+sx*1.7,z+sz*1.3);c.line(x+sx*1.7,z+sz*(1.3-size))
    }
    c.stroke('#fff',.123,gold?'#dc7827':'#0e638f')
   }
  }
 }
 const common={kind:'solo',hud:weatherHud,init:start,before,step:resolve,bot,hint,banner};
 F.add(30,{...common,target,title:'Puddle Panic',seconds:31,
  action(w,i){
   const p=w?.b[i];
   if(!p||w.play.result)return 'Dash';
   if(incoming(w,p))return 'Block!';
   if(p.bumpWave===w.play.round&&hypot(p.mx,p.mz)<=.1&&F.len(p,nearest(w.play,p))<=w.play.radius)return 'Used';
   return target(w,i)&&hypot(p.mx,p.mz)<=.1?'Bump!':'Dash'
  },
  short:'Aim Dash at gold. Tap Bump to defend your ring!',
  lesson:()=>({goal:'Stay dry through 8 showers!',
   how:'Dash to gold. Tap Bump to shove. Pink warning? Tap Block to send it back!',
   points:'Hold gold +2. First in, aimed dash and block or comeback each add +1.'}),
  guide(w,p){
   const f=w.play.flowers[p.flower];
   if(!w.play.result&&f)return {x:f.x,z:f.z,stop:w.play.radius*.46}
  },
  skill(w,p){
   if(w.play.result){p.wait=.1;return}
   const a=w.play,f=nearest(a,p),assist=hypot(p.mx,p.mz)<.1;
   // Dash still rescues a late arrival. Once sheltered, a neutral tap
   // without a marked rival misses instead of renewing movement and armor.
   const sheltered=assist&&F.len(f,p)<=a.radius;
   const attack=incoming(w,p,true);
   if(attack){
    const l=attack.lunge;
    p.bumpWave=a.round;p.defended=l.ring;p.wait=attack.wait=.5;
    attack.lunge=null;
    if(l.at===w.t){
     // Same tick is a draw regardless of processing order.
     attack.defended=l.ring;F.say(w,attack,'Blocked!',.39)
    }else if(F.len(attack,f)<=a.radius&&bump(w,p,attack,f)){
     F.say(w,attack,'Reversed!',.44)
    }
    F.say(w,p,l.at===w.t?'Blocked!':'Counter!',.46);F.fx(w,p,'dance');return
   }
   if(sheltered&&a.round>1){
    // One neutral attempt per shower. Only a contested ring can spend
    // it. Early attempts cost a normal dash cooldown, without any boost.
    if(p.bumpWave===a.round){p.wait=.1;return}
    if(rival(w,p,f,true,true)){
     p.bumpWave=a.round;
     if(!bumpTime(a,w.t)){
      p.wait=dashRecovery;F.say(w,p,'Too soon!',.48);return
     }
     const rivalSeat=rival(w,p,f,true);
     if(rivalSeat){
      if(a.end-w.t<warning+.099){p.wait=.35;F.say(w,p,'Hold!',.32);return}
      p.wait=dashRecovery;p.lunge={to:w.b.indexOf(rivalSeat),at:w.t,ring:a.flowers.indexOf(f)};
      p.squash=.19;F.fx(w,p,'punch');return
     }
    }
   }
   if(sheltered&&!rival(w,p,f,true)){
    // Two neutral shoves on the same tick cancel each other. Give both
    // players the same recovery, without interrupting a steered dash.
    const other=rival(w,p,f,true,true),block=other?.guideUntil>w.t;
    if(block){
     other.boost=other.guideUntil=0;other.wait=.5;
     // Counter a real shove during the closing beat. Both seats get the
     // same chance, regardless of the order their packets were processed.
     if(a.end-w.t<=.9+1e-6)p.defended=other.defended=a.flowers.indexOf(f);
     F.say(w,other,'Blocked!',.32)
    }
    p.wait=.5;
    F.say(w,p,block?'Blocked!':'Safe!',.32);
    return
   }
   // After the tutorial shower, a rescue is for reaching shelter.
   // A steered tackle needs contact and works before the bump cue.
   if(p.floodHit===a.round&&p.hit&&!(w.t-p.shoveAt<.36))p.hit=p.vx=0;
   p.dashGoal=dashGoal(a,p);
   p.wait=dashRecovery;p.boost=.36;p.bumped=a.round>1&&assist&&!sheltered;F.fx(w,p,'jump');
   if(assist){
    p.flower=a.flowers.indexOf(f);
    p.guideUntil=Math.min(w.t+.94,a.end)
   }
  },
  art:garden,fallback:gardenFlat
 });
 F.add(31,{...common,title:'Disco Stampede',seconds:30,action:'Boogie',
  short:'Grab a spotlight. Boogie on gold to bump rivals and lock in +3!',
  lesson:()=>({goal:'Own the spotlight!',
   how:'Follow the light. Boogie to bump, dance together to block. Last two lights slide!',
   points:'Hold a light for +2. Boogie on gold to lock in +3. Closest to center breaks final ties.'}),
  beat:w=>countdown(downbeat(w.play)-(w.visualT??w.t)),
  skill:boogie,art:disco,fallback:discoFlat
 });
 // Wide shapes, dark keylines and hot rims remain legible on narrow phones.
 function shape(T,id){
  const p=new T.Shape();
  if(id===0){
   p.moveTo(0,.24);
   p.bezierCurveTo(-.37,.95,-1.23,.23,0,-.57);
   p.bezierCurveTo(1.23,.23,.37,.95,0,.24)
  }else if(id===1){
   for(let j=0;j<10;j++){
    const r=j%2?.30:.6,x=r*sin(j*PI/5),y=r*cos(j*PI/5);
    if(j)p.lineTo(x,y);else p.moveTo(x,y)
   }
  }else{
   p.moveTo(.5,-.18);p.bezierCurveTo(.11,-.28,-.22,.12,.05,.53);
   p.bezierCurveTo(-.61,.48,-.73,-.39,-.11,-.53);
   p.quadraticCurveTo(.34,-.58,.5,-.18)
  }
  p.closePath();
  return new T.ExtrudeGeometry(p,{depth:.012,bevelSize:.025,bevelThickness:.008,bevelSegments:2,curveSegments:12})
 }
 // Keep the surf below the gold rafts. The arrows sit on the contact
 // line, with the same outline on the TV and the canvas renderer.
 function surf(a,t,bead,reduced=false){
  const wave=a.flood;
  if(!wave||a.result||t>wave.end)return;
  const x=crestX(wave,t),d=wave.dir;
  const flash=!reduced&&t<wave.start ? .06*sin(15*t) : 0;
  for(let i=-11;i<=11;i++){
   const z=i*.32,ripple=reduced?0:.045*sin(8*t+i*1.45);
   bead(0x173bc0,x,.035,z,.56+flash,.017,.35);
   bead(0x0da9ff,x+d*.19,.058,z,.33+flash,.011,.32);
   bead(0xe9ffff,x+d*(.43+ripple),.074,z,.125,.008,.23)
  }
  for(let j=-3;j<=3;j++)for(const side of [-1,1])
   bead(0xffffff,x-d*.07,.084,j*1.06+side*.12,.24,.007,.075,d*side*.69)
 }
 function garden(root,A){
  const {T,group,mat,mesh,oval,cyl,ring,arc,batchParts,deck}=A;
  deck(root,0x31bfa6,0x12606a,0x85ef6c);
  const meadow=group(root),gold=mat(0xffda1d,-1),lemon=mat(0xfff7ac,-1);
  const star=shape(T,1),pond=new T.CircleGeometry(1,48);
  // Mint pond, water rings and little floating daisies.
  for(let j=0;j<32;j++){
   const x=(F.rand(50+j)-.5)*9.4,z=(F.rand(9+j)-.5)*7.2;
   oval(meadow,0x26adac,x,.003,z,.23+j%4*.095,.005,.14+j%4*.053);
   oval(meadow,0x92ecd8,x+.12,.009,z+.05,.098,.006,.036)
  }
  for(let j=0;j<14;j++){
   const x=1.46*(j%7-3),z=j<7?-3.69:3.69;
   oval(meadow,0x189271,x,.036,z,.38,.12,.19).rotation.y=j*.67;
   for(let k=0;k<5;k++){
    const a=k*TAU/5;
    oval(meadow,j%3?0xffebfc:0xffb8c5,x+.14*cos(a),.139,z+.14*sin(a),.108,.075,.108)
   }
   oval(meadow,0xffc725,x,.19,z,.11,.075,.11)
  }
  batchParts(meadow);
  const blooms=[0xff4f92,0x9167ff,0xff7135].map((color,index)=>{
   const pivot=group(root),base=group(pivot),arm=group(pivot);
   // Front is left unobstructed. The flower grows on the back of the raft.
   mesh(base,pond,mat(0xffe873,-1),0,.103,0).rotation.x=-PI/2;
   mesh(base,pond,mat(0xffc32f,-1),0,.108,0,.91,.91,1).rotation.x=-PI/2;
   ring(base,mat(0x3c3872,-1),0,.093,0,1,.072);
   ring(base,lemon,0,.147,0,.995,.046);
   const inner=ring(base,gold,0,.119,0,.82,.03);
   // Each gold disk rides a lip of water. Mount the flower at the back
   // of its disk so the entrance stays visible from every phone.
   mesh(base,cyl,0xffb41c,0,.054,0,.937,.092,.937);
   const tip=group(arm);
   arc(tip,0x1f9559,[[0,.025,.02],[-.13,.45,0],[0,.91,.01]],.057);
   oval(tip,0x88ff6c,-.24,.39,0,.21,.079,.12).rotation.z=-.52;
   oval(tip,0xb0f654,.061,.56,0,.19,.083,.11).rotation.z=.4;
   const head=group(tip,0,.94,0);
   head.rotation.x=-1;
   for(let k=0;k<8;k++){
    const phi=k*PI/4;
    const petal=oval(head,k%2?0xfff7ef:color,.346*cos(phi),.346*sin(phi),0,.289,.165,.144,1);
    petal.rotation.z=phi
   }
   oval(head,0xffbd19,0,0,.11,.31,.31,.135,1);
   for(const sign of [-1,1]){
    oval(head,0x331034,.11*sign,.035,.247,.03,.055,.024);
    oval(head,0xff7781,.18*sign,-.032,.232,.043,.022,.02);
   }
   arc(head,0x411438,[[-.073,-.035,.246],[0,-.086,.247],[.073,-.035,.246]],.017);
   const prize=mesh(pivot,star,lemon,0,.142,0,.62,.62,1);
   prize.rotation.x=-PI/2;
   batchParts(head);batchParts(tip);
   return {pivot,base,head,arm,prize,inner,index}
  });
  // A second cue at the target’s feet matches the phone’s chevrons.
  const mark=ring(root,mat(0x6b175f,-1),0,.184,0,.55,.062);
  const rim=ring(root,lemon,0,.204,0,.55,.035);
  const cues=F.stageCues(root,A,30,96);
  const count=88;
  const drop=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat(0xffffff,1),count);
  const node=new T.Object3D(),paint=new T.Color();
  for(let i=0;i<count;i++)drop.setColorAt(i,paint.set(i%2?0x94f432:0xc9ff11));
  drop.frustumCulled=false;root.add(drop);
  return (w,t,me)=>{
   cues.begin();
   const foe=me>=0&&target(w,me);
   mark.visible=rim.visible=!!foe;
   if(foe){
    mark.position.set(foe.x,.184,foe.z);rim.position.set(foe.x,.204,foe.z);
    mark.scale.setScalar(1+.1*sin(11*t));rim.scale.copy(mark.scale)
   }
   const a=w.play,now=w.visualT??w.t,warn=F.clamp(1-(a.end-now),0,1);
   surf(a,now,cues.bead,cues.reduced);
   for(const b of blooms){
    const f=a.flowers[b.index];
    b.pivot.visible=!!f;
    if(!f)continue;
    const theta=phaseAt(a,now)+TAU*b.index/a.flowers.length;
    b.pivot.position.set((a.rx??3.25)*cos(theta),0,(a.rz??2.24)*sin(theta));
    b.base.scale.set(a.radius,1,a.radius);
    // Pin each moving raft to the water. Its rim and the danger marks
    // use the same radius that the room checks when the storm arrives.
    cues.shadow(b.pivot.position.x,.025,b.pivot.position.z+.09,a.radius*1.16);
    b.prize.visible=!f.first.length;
    b.arm.position.z=-a.radius*.85;
    b.head.rotation.z=sin(t*3+b.index)*.24;
    b.arm.rotation.z=sin(t*4+b.index)*.16;
    b.inner.scale.setScalar(.90+.13*sin(t*(5+warn*9)));
    b.inner.material=warn>.58?lemon:gold;
    b.arm.scale.setScalar(a.crowd?1.29:1)
   }
   // Falling drops stretch, then squash into puddles. Keep the gold zones clear.
   const elapsed=now-a.end;
   // Telegraph the shower on the pond before the drops descend. The
   // first drops reach the surface exactly at the scoring instant.
   drop.visible=elapsed>=-.87&&elapsed<.76;
   if(drop.visible){
    for(let j=0;j<count;j++){
     const x=(F.rand(j+11)-.5)*10,z=(F.rand(j+76)-.5)*7.6;
     const u=elapsed-(j%6)*.019,v=F.clamp(1+u/.61,0,1);
     const inside=a.flowers.some(f=>hypot(x-f.x,z-f.z)<a.radius+.12);
     const size=.082+(j%3)*.022;
     const sz=inside||u<-.61?0:size;
     if(!inside&&u<.1){
      const cast=size*(1.54+1.48*v*v)*F.clamp((u+.87)*6,0,1)*F.clamp(1-u*10,0,1);
      cues.shadow(x,.031,z,cast,cast*.86)
     }
     const r=u<0?sz:sz*(2.3+F.clamp(u*18,0,1))*F.clamp((.64-u)*3.4,0,1);
     // The back of the pond is nearest the TV clock. Shorten the
     // high part of the fall there without changing the splash time.
     const height=cues.reduced?1.15:Math.min(3.05,1.89+Math.max(0,z+3.81));
     node.position.set(x,.032+(1-v*v)*height,z);
     node.scale.set(r,u<0?sz*2.2:r*.26,r);
     node.updateMatrix();drop.setMatrixAt(j,node.matrix)
    }
    drop.instanceMatrix.needsUpdate=true
   }
   cues.finish()
  }
 }
 const palette=[0x503281,0x352962,0x32eedc,0xffc42c];
 const waveSize=(p,age,still)=>reach(p)*(still?1:.26+.74*F.clamp(age/windup,0,1));
 function disco(root,A){
  const {T,group,mat,mesh,oval,box,cyl,ring,deck,batchParts}=A;
  deck(root,0x261353,0x6321b4,0xd74cef);
  const hall=group(root);
  // Mirrored little PA stacks with glinting speaker cones.
  for(const side of [-1,1]){
   for(let j=0;j<9;j++){
    const h=.12+F.rand(j+220)*.38;
    box(hall,mat([0xfe76cd,0xb279ff,0x41ecff][j%3],-1),side*(.22+j*.37),h/2,-3.9,.26,h,.22)
   }
   for(const j of [-1,1]){
    const x=side*4.67,z=3.56*j;
    box(hall,0x32205a,x,.31,z,.74,.63,.59,1);
    mesh(hall,cyl,0x131133,x,.65,z,.29,.102,.29);
    ring(hall,mat(side===1?0x57efff:0xff73ae,-1),x,.72,z,.271,.034);
    oval(hall,0xc9ecff,x,.741,z,.14,.07,.14,1)
   }
  }
  batchParts(hall);
  const colors=palette.map(c=>mat(c,-1));
  const ink=mat(0x201444,-1),white=mat(0xffffff,-1),gold=colors[3];
  const candy=mat(0xff76cc,-1),aqua=colors[2];
  const booth=group(root,0,.49,-3.92);
  booth.rotation.x=-.91;
  box(booth,0x180e43,0,0,0,2.06,1.03,.24);
  const lamps=[-1,0,1].map(k=>box(booth,aqua,k*.602,0,.167,.45,.63,.12));
  // Two mirror balls flank the booth. Their drop is the timing cue
  // and stays clear of the playable squares, even on a portrait phone.
  const cues=F.stageCues(root,A,31,16);
  const globes=[-1,1].map(side=>{
   const ball=group(root,side*1.63,1,-3.94);
   const facets=group(ball);
   oval(facets,0x664fff,0,0,0,.315,.315,.315,1);
   for(let j=-1;j<=1;j++)for(let i=0;i<10;i++){
    const angle=TAU*(i+.5*j)/10,r=j?.282:.324;
    const pane=box(facets,[white,candy,aqua,gold][(i+4+j)%4],
     sin(angle)*r,j*.16,cos(angle)*r,.15,.14,.044);
    pane.rotation.order='YXZ';pane.rotation.y=angle;pane.rotation.x=-j*.48
   }
   batchParts(facets);
   const halo=ring(ball,gold,0,0,0,.44,.039,false);
   halo.rotation.x=-.86;
   return {ball,facets,halo}
  });
  // Leave a dark tile underneath the moving light. The active pane and
  // its beam travel together, with no extra render pass or camera swing.
  const under=group(root);
  box(under,ink,0,-.103,0,3.31,.256,2.51);
  const underPad=box(under,colors[0],0,.032,0,3.15,.03,2.35);
  const panels=Array.from({length:9},(_,i)=>{
   const {x,z}=center(i),pane=group(root,x,0,z);
   const edge=box(pane,white,0,-.103,0,3.31,.256,2.51);
   const pad=box(pane,0x661199,0,.032,0,3.15,.03,2.35);
   const trim=group(pane);
   // The edge of the WHOLE square is safe. The inner ring pulses to
   // the beat and the four white corner brackets stay at the boundary.
   const halo=ring(pane,white,0,.097,0,.92,.04);
   halo.scale.x=1.21;
   for(const x of [-1,1])for(const z of [-1,1]){
    box(trim,white,x*1.21,.065,z*.94,.42,.04,.075);
    box(trim,white,x*1.38,.065,z*.815,.075,.04,.32)
   }
   batchParts(trim);
   return {pane,edge,pad,halo,trim}
  });
  // Each launch stays where the dancer tapped, even while they move.
  const pulses=Array.from({length:12},()=>ring(root,white,0,.15,0,1,.045));
  const cone=new T.CylinderGeometry(.38,1.11,3.25,20,1,true);
  const beams=Array.from({length:3},()=>mesh(root,cone,
   new T.MeshBasicMaterial({color:palette[2],opacity:.115,transparent:true,depthWrite:false}),0,0,0,1.28,1,1));
  return w=>{
   const a=w.play,now=w.visualT??w.t,age=now-a.end;
   const left=downbeat(a)-now,beat=countdown(left),golden=left<=0;
   const still=cues.reduced;
   const thump=still||a.result?0:Math.pow(.5+.5*cos(TAU*left/.4),3);
   cues.begin();
   for(const {ball,facets,halo} of globes){
    ball.position.y=still?.89:.6+.56*F.clamp(left/.64,0,1)+.07*thump;
    cues.shadow(ball.position.x,.095,-3.72,.59-.15*ball.position.y,.21);
    facets.rotation.y=still?0:now*3.7;
    halo.visible=golden;halo.scale.setScalar(1+.12*thump)
   }
   for(const [j,lamp] of lamps.entries()){
    lamp.material=golden?gold:j<beat?aqua:colors[1];
    lamp.scale.y=.63+.16*thump
   }
   let beam=0;
   under.visible=!!a.slide;
   for(const [i,{pane,edge,pad,halo,trim}] of panels.entries()){
    const hot=a.types[i]===a.cue;
    const wave=a.result&&!still?sin(PI*F.clamp(age/.65,0,1)):0;
    const rest=center(i),moving=hot&&a.slide;
    const pos=moving?danceLight(a,now):rest;
    if(moving){
     under.position.set(rest.x,0,rest.z);
     underPad.material=colors[i%2]
    }
    pane.position.set(pos.x,(moving?.035:0)+(hot?.11*wave:wave*-.024),pos.z);
    edge.material=hot?white:ink;
    pad.material=hot?golden?gold:aqua:colors[i%2];
    trim.visible=halo.visible=hot;
    if(!hot)continue;
    const size=.9+.1*thump;
    halo.scale.set(1.21*size,size,1);
    halo.material=golden?ink:white;
    const light=beams[beam++];
    light.visible=true;
    light.position.set(pane.position.x,1.68,pane.position.z);
    light.material.color.setHex(palette[golden?3:2]);
    light.material.opacity=.11+.055*thump;
    // Keep the three count-in bulbs visible beyond a crowd's feet.
    for(let j=0;j<3;j++){
     const x=pane.position.x+(j-1)*.44,z=pane.position.z+.97;
     const r=golden?.145:j<beat?.123:.07;
     cues.shadow(x,.082,z,r*1.36);
     cues.bead(golden?0xfffbeb:j<beat?0x382052:0x198d96,x,.148+pane.position.y,z,r,r*(1+thump*.65),r)
    }
   }
   cues.finish();
   for(;beam<beams.length;beam++)beams[beam].visible=false;
   pulses.forEach((ring,i)=>{
    const p=w.b[i],age=p?.pulse!=null?now-p.pulse:1;
    ring.visible=age>=0&&age<.36&&!p.left;
    if(!ring.visible)return;
    ring.material=age<windup?candy:white;
    ring.position.set(p.pulseX??p.x,.175,p.pulseZ??p.z);
    ring.scale.setScalar(waveSize(p,age,still))
   })
  }
 }
 function gardenFlat(ctx,w,project){
  const a=w.play;
  ctx.save();ctx.textAlign='center';
  surf(a,w.visualT??w.t,(color,x,y,z,rx,ry,rz,yaw=0)=>{
   const [px,py,u]=project(x,z);
   ctx.fillStyle='#'+color.toString(16).padStart(6,'0');
   ctx.beginPath();ctx.ellipse(px,py,u*rx,u*rz*.86,-yaw,0,TAU);ctx.fill()
  },true);
  for(const f of a.flowers){
   const [x,y,u]=project(f.x,f.z),r=u*a.radius;
   ctx.beginPath();ctx.ellipse(x,y,r,r*.86,0,0,TAU);
   ctx.fillStyle='#ffd632';ctx.fill();
   ctx.strokeStyle='#fffbe0';ctx.lineWidth=.09*u;ctx.stroke();
   ctx.font='bold '+.78*u+'px system-ui';ctx.fillStyle='#56126e';
   ctx.fillText('🌸',x,y-r*.64);
   if(!f.first.length)ctx.fillText('★',x,y+u*.25)
  }
  ctx.restore()
 }
 function discoFlat(ctx,w,project){
  const a=w.play,now=w.visualT??w.t,left=downbeat(a)-now;
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const beat=countdown(left),gold=left<=0;
  ctx.save();
  // Draw a moving spotlight above the complete, stationary dark floor.
  for(let j=0;j<9+Number(!!a.slide);j++){
   const {x,z}=j===9?danceLight(a,now):center(j),[px,py,u]=project(x,z),hot=a.slide?j===9:a.types[j]===a.cue;
   ctx.fillStyle='#'+palette[hot?gold?3:2:j%2].toString(16);
   ctx.fillRect(px-1.63*u,py-1.06*u,3.26*u,2.12*u);
   ctx.lineWidth=u*.105;ctx.strokeStyle=hot?'white':'#201444';
   ctx.strokeRect(px-1.63*u,py-1.06*u,3.26*u,2.12*u);
   if(!hot)continue;
   ctx.strokeStyle=gold?'#201444':'white';
   ctx.beginPath();ctx.ellipse(px,py,1.1*u,.76*u,0,0,TAU);ctx.stroke();
   for(let i=0;i<3;i++){
    ctx.fillStyle=gold?'white':i<beat?'#382052':'#198d96';
    ctx.beginPath();ctx.arc(px+(i-1)*.44*u,py+.84*u,.13*u,0,TAU);ctx.fill()
   }
  }
  for(const p of w.b){
   const age=now-p.pulse;
   if(p.left||p.pulse==null||age<0||age>=.36)continue;
   const [x,y,u]=project(p.pulseX??p.x,p.pulseZ??p.z),r=u*waveSize(p,age,still);
   ctx.lineWidth=.1*u;ctx.strokeStyle=age<windup?'#ff76cc':'white';
   ctx.beginPath();ctx.ellipse(x,y,r,.86*r,0,0,TAU);ctx.stroke()
  }
  ctx.restore()
 }
})();
