// Four bouts with up to six simultaneous fights and one title ring.
// Keep punches, defensive timing and the placement bouts on the room clock.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{sin,cos,PI,min,max,floor,ceil,abs}=Math;
 const bell=8500,rounds=4,seconds=bell*rounds/1000,grace=250;
 // A physical strike takes 125 ms. The room can settle three overlapping
 // jabs while both local gloves keep responding to new taps.
 const target=16,cadence=125,reach=125,guardLength=340,guardRecovery=640;
 const tick=w=>Math.round(1000*w.t),display=w=>Math.round(1000*(w.visualT??w.t));
 const unit=x=>F.clamp(x,0,1),still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 // One vacant corner is a real training opponent, never a bye. Fix the
 // pivot to a human, then rotate through the other seats (including the bag).
 function lineup(w,round){
  const order=w.b.flatMap((p,i)=>p.left?[]:[i]);
  if(order.length%2)order.push(-1);
  if(round===rounds){
   const rank=i=>i<0?-1:w.b[i].score;
   return order.sort((i,j)=>rank(j)-rank(i)||
    (w.b[j]?.wins||0)-(w.b[i]?.wins||0)||
    F.rand(w.play.draw+i)-F.rand(w.play.draw+j))
  }
  if(order.length>2)for(let j=1;j<round;j++)order.splice(1,0,order.pop());
  const list=[];
  for(let j=0;j<order.length/2;j++)list.push(order[j],order[order.length-1-j]);
  return list
 }
 // The final fills the top of the arena. No other player sits out:
 // all placement matches continue on the same clock below it.
 function layout(n,k,title){
  const featured=title&&n>1;
  const cols=n<=2?1:2,rows=ceil(n/cols);
  let z,row,col,count,h=7.88/rows;
  if(featured&&k===0){
   h=n<=4?4.06:2.99;
   z=-3.94+h/2;col=0;count=1
  }else if(featured){
   const top=n<=4?4.06:2.99,line=n<=4?n-1:ceil((n-1)/2);
   h=(7.88-top)/(n<=4?1:2);
   row=floor((k-1)/line);col=(k-1)%line;count=min(line,n-1-row*line);
   z=-3.94+top+(row+.5)*h
  }else{
   row=floor(k/cols);col=k%cols;count=min(cols,n-row*cols);
   z=(row-(rows-1)/2)*h
  }
  const width=10.05/count,scale=min(1.66,width*.212,h*.42);
  return {x:width*(col-(count-1)/2),z,width:width-.23,depth:h-.21,scale}
 }
 function set(p,k,red,foe,d){
  Object.assign(p,{ring:k,red,foe,hits:0,arm:0,land:0,wind:0,guard:0,counter:0,parries:[],lock:0,
   ko:0,victory:0,spark:0,power:false,raised:0,load:false,celebrate:0,gesture:0,wait:0,hit:0,flashUntil:0,tag:'',stamp:0,nextJab:0,
   flurry:0,damage:0,chainHits:0,handAt:-1000,burst:[],brace:-1000,ouch:0,
   blocked:false,forceTaken:0,
   base:d.x+(red?-1:1)*.97*d.scale,z:d.z,giant:d.scale,dx:red?.84:-.84,dz:.52});
  p.x=p.base
 }
 function bag(r,k,red,i,hits=0){
  const b=r.bag={score:0,wins:0};
  set(b,k,red,i,r);
  b.hits=hits;
  return b
 }
 function start(w,round){
  const a=w.play,start=tick(w),order=lineup(w,round);
  Object.assign(a,{round,start,go:start+(round===1?150:900),end:start+7250,next:start+bell,rings:[],spotlight:-1,result:false});
  for(let k=0;k<order.length/2;k++){
   const red=order[k*2],blue=order[k*2+1],final=round===rounds;
   const r={red,blue,...layout(order.length/2,k,final),title:final&&k===0&&blue!==-1,done:0,winner:0};
   a.rings.push(r);
   if(red<0)bag(r,k,true,blue);else set(w.b[red],k,true,blue,r);
   if(blue<0)bag(r,k,false,red);else set(w.b[blue],k,false,red,r)
  }
 }
 function init(w){
  w.play.draw=F.rand(w.seed+13)*619;
  for(const p of w.b)p.wins=0;
  start(w,1)
 }
 const fighter=(w,r,red)=>w.b[red?r.red:r.blue]||r.bag;
 const opponent=(w,p)=>w.b[p.foe]||w.play.rings[p.ring]?.bag;
 const side=p=>p.red?1:-1;
 // Each accepted stroke owns a bounded, time-stamped entry. Use new arrays
 // so a predicted tap on a shallow copy cannot change the room's queue.
 function command(w,p,hand,pressed,held=false){
  const a=w.play,r=a.rings[p.ring],now=tick(w);
  if(!r||p.left||pressed<(a.start??a.go-500)||pressed<a.go-200)return;
  if(r.done){
   if(!held&&pressed>=r.done+650&&pressed+200<a.next&&now-p.celebrate>=550){
    p.celebrate=now;p.gesture=hand;
    F.say(w,p,['Woo!','Bravo!','Boogie!'][hand+1],.56)
   }
   return
  }
  let time=max(a.go,min(now+49,max(now-grace,Math.round(pressed))));
  if(time>=a.end)return;
  if(!hand){
   // Cover an incoming flurry even while throwing a jab. The glove
   // cannot attack from behind the guard until the shield goes down.
   if(time-p.brace<guardRecovery||time<p.wind)return;
   p.brace=time;p.guard=time+guardLength;p.lock=p.guard;p.chainHits=0;p.flurry=0;
   p.power=false;p.land=0;p.load=false;
   return
  }
  // A quick reply to a confirmed parry may be tapped during the
  // glove recovery. Start exactly on guard exit, with no extra strike.
  // Blind mashing behind a shield never earns this brief buffer.
  if(time<p.guard){
   const parried=p.parries?.some(([from,to])=>from<=time&&from>p.handAt&&to>p.guard);
   if(held||p.guard-time>95||!parried)return;
   time=p.guard
  }
  if(held){
   // Holding after a jab throws one extra uppercut. A late timer from
   // the other hand, previous bout or cancelled press has no effect.
   const age=pressed-p.raised;
   if(age<240||age>525||p.arm!==hand||!p.raised||time+300>a.end||p.guard>p.raised)return
  }else{
   // Allow a short burst without a catch-up queue. For example, a
   // 120 ms tap rhythm should not drop every second tap at a 125 ms cap.
   const allow=p.lock===p.guard||p.lock-p.wind>=300?0:90;
   if(time-p.handAt<65||time<p.lock-allow||time+reach>a.end)return
  }
  // Several punches can hit one guard. A newly confirmed block must
  // not mask a counter already available when a delayed punch was tapped.
  const counter=p.parries?.length?
   p.parries.some(([start,end])=>start>p.handAt&&time>=start&&time<end):p.counter>time;
  p.chainHits=!held&&!counter&&hand!==p.arm&&time-p.handAt<480?p.chainHits+1:1;
  p.flurry=time-p.handAt<480?p.flurry+1:1;
  const smash=p.chainHits%3===0;
  const damage=counter?4:held?3:smash?2:1;
  p.handAt=p.wind=time;p.arm=hand;p.raised=held?0:pressed;
  if(!p.parries?.length||p.parries.at(-1)[0]<=time)p.counter=0;
  p.power=damage>1;p.land=time+(held?300:reach);
  p.lock=held?time+420:max(time,p.lock)+cadence;
  p.burst=[...(p.burst||[]),[p.land,damage]];
 }
 // Only the fighter's uncommitted commands can change. A checkpoint
 // may still contain an earlier jab that has settled since it was taken.
 // Keep points, reactions and awarded blocks on the live room clock.
 const tapReplay={
  active:(w,p)=>!w.play.rings[p.ring]?.done,
  fields:['arm','land','wind','guard','brace','lock','raised','load','power',
   'handAt','chainHits','flurry','counter','burst'],
  restore(w,p,saved){
   const now=tick(w);
   saved.burst=(saved.burst||[]).filter(([at])=>at+grace>now);
   if(saved.land<=now)saved.land=0;
   saved.counter=max(saved.counter,p.counter)
  }
 };
 function skill(w,p,i,pressed){
  p.wait=0;p.dx=.84*side(p);p.dz=.52;
  const hand=p.mz<-.5?0:p.mx<-.5?-1:1;
  command(w,p,hand,Number.isFinite(pressed)?pressed:tick(w),p.mz>.5)
 }
 // A direct peer preview may swivel this glove, never award a point
 // or change the rival's state. The next room snapshot replaces the pose.
 function previewFist(w,p,vector,at){
  if(!p||p.left||!vector||!Number.isFinite(at)||w.play.rings[p.ring]?.done)return;
  const hand=vector[1]<-.5?0:vector[0]<-.5?-1:1;
  const copy={...p};
  command({...w,t:max(w.t,at/1000)},copy,hand,at,vector[1]>.5);
  for(const key of ['arm','land','guard','power','wind','chainHits','flurry','lock','handAt'])p[key]=copy[key]
 }
 // Practice partners throw short bursts with a readable pause. They
 // respond to longer attacks more often and can never block after contact.
 function strategy(w,p,i){
  const a=w.play,r=a.rings[p.ring],t=tick(w);
  if(!r||r.done||t<a.go||t>=a.end)return;
  const q=opponent(w,p);
  if(!q||q.left||t<p.guard)return;
  const k=a.draw+i*151+89*a.round,seed=k+p.handAt*5;
  if(t>=p.lock&&p.counter>t)return {hand:-p.arm||1};
  if(q.land>t&&q.land-t<=190&&t-p.brace>=1150&&F.rand(k+q.wind*7)<(q.power?.13:.032))
   return {hand:0};
  if(t<a.go+140+F.rand(k)*250||t<max(p.nextJab,p.lock))return;
  if(p.load){
   p.load=false;
   if(t-p.raised<=450&&p.raised)return {hand:p.arm,held:true}
  }
  const hand=p.arm?-p.arm:F.rand(k)<.5?-1:1;
  p.load=F.rand(seed+131)<.08;
  p.nextJab=t+(p.load?300:p.flurry>=4?520:150+floor(4*F.rand(seed+67))*50);
  return {hand}
 }
 function bot(w,p,i){
  const pick=strategy(w,p,i);
  if(pick)return [pick.hand,!pick.hand?-1:pick.held?1:0,true]
 }
 function before(w){
  const a=w.play,t=tick(w);
  if(t>=a.next){
   if(a.round===rounds){a.finished=true;return}
   start(w,a.round+1)
  }
  for(let k=0;k<a.rings.length;k++){
   const r=a.rings[k];
   if(r.done)continue;
   // Keep a leaver's rival in the same corner at the same score. Never
   // reassign a live punch to another player or hand out a free knockout.
   for(const red of [true,false]){
    const j=red?r.red:r.blue,other=red?r.blue:r.red;
    if(j<0||!w.b[j]?.left)continue;
    if(other<0||w.b[other]?.left){r.done=t;break}
    bag(r,k,red,other,w.b[j].hits);
    w.b[other].foe=-1;
    if(red)r.red=-1;else r.blue=-1
   }
   if(r.bag&&!r.done){
    const pick=strategy(w,r.bag,18+k);
    if(pick)command(w,r.bag,pick.hand,t,pick.held)
   }
  }
 }
 function resolve(w,p,q,t){
  const [impact,force]=p.burst[0];p.burst=p.burst.slice(1);
  p.spark=t;
  p.blocked=impact>q.brace&&impact<=q.guard;
  if(p.blocked){
   q.counter=impact+720;q.flurry=0;
   q.parries=[...(q.parries||[]).filter(([,end])=>end>t-grace),[t,q.counter]];
   F.say(w,q,'Counter!',.47);F.say(w,p,'Blocked!',.26);
   return
  }
  const damage=p.damage=min(target-p.hits,force);
  p.hits+=damage;p.score+=damage;
  q.hit=.58;q.ouch=t;q.forceTaken=force;
  F.say(w,p,damage===4?'Counter +4!':damage===3?'Hook +3!':damage===2?'Combo +2!':'+1',.31)
 }
 function exchange(w,r,l,b,t){
  // Delay the score only. The visible glove travels on the original
  // press clock. An on-time guard can still arrive 250 ms after impact.
  for(const p of [l,b]){
   p.burst??=[];
   if(p.land&&p.land<=t)p.land=0
  }
  while(l.burst.length||b.burst.length){
   const lAt=l.burst[0]?.[0]??Infinity,bAt=b.burst[0]?.[0]??Infinity;
   const impact=min(lAt,bAt);
   if(impact+grace>t)break;
   if(lAt===impact)resolve(w,l,b,t);
   if(bAt===impact)resolve(w,b,l,t);
   if(l.hits>=target||b.hits>=target)break
  }
  if(l.hits>=target||b.hits>=target||t>=w.play.end+grace)settle(w,r,l,b,t)
 }
 function settle(w,r,l,b,t){
  r.done=t;l.land=b.land=l.guard=b.guard=0;l.burst=[];b.burst=[];
  if(l.hits===b.hits){
   for(const p of [l,b]){
    if(p.hits===target)p.ko=t;
    F.say(w,p,'Draw!',.88)
   }
   return
  }
  const [winner,loser]=l.hits>b.hits?[l,b]:[b,l];
  const bonus=r.title?8:4;
  r.winner=side(winner);winner.victory=t;winner.wins++;winner.score+=bonus;
  if(winner.hits===target)loser.ko=t;
  F.say(w,winner,(r.title?'Belt +':'Win +')+bonus,.97);
  F.say(w,loser,loser.ko?'POP!':'Bell!',.88)
 }
 const dance=(p,t)=>p.celebrate?sin(PI*unit((t-p.celebrate)/620)):0;
 function body(p,r,t,reduce){
  const strength=unit(((p.forceTaken||1)-1)/3);
  const recoil=p.ouch?unit(1-(t-p.ouch)/(175+strength*78))*(1+.65*strength):0;
  const jabbing=p.arm&&p.wind<=t&&!r.done?unit(1-abs(t-p.wind-(p.power&&p.lock-p.wind>300?275:82))/85):0;
  const popBack=reduce?0:pop(p,t),drive=p.power?.25:.165;
  p.dx=side(p)*.84;p.dz=.52;
  p.x=p.base+(reduce?0:side(p)*r.scale*(drive*jabbing-.146*recoil-.34*popBack));
  const vibe=reduce?0:dance(p,t);
  p.stageY=.07+.225*popBack+(p.gesture<0?.30:.08)*vibe;
  p.stagePitch=reduce?0:recoil*-.235+jabbing*.24;
  p.stageRoll=reduce?0:p.gesture===1&&vibe>.01?.34*vibe*sin((t-p.celebrate)*.016):p.ko?side(p)*(.14+.48*popBack):0
 }
 function preview(w,reduce){
  const now=display(w);
  for(const p of w.b)if(!p.left&&w.play.rings[p.ring])body(p,w.play.rings[p.ring],now,reduce)
 }
 function step(w){
  const a=w.play,t=tick(w);
  let all=true;
  for(const r of a.rings){
   if(r.red<0&&r.blue<0)continue;
   const l=fighter(w,r,true),b=fighter(w,r,false);
   if(!r.done){
    exchange(w,r,l,b,t);
    if(!r.done)all=false
   }
   body(l,r,t,false);body(b,r,t,false)
  }
  a.result=all;
  // Cut to a close, active bout after the first knockout. The room locks
  // this choice until that bout ends, so a jab never flips the camera.
  const featured=a.rings[a.spotlight];
  if(!all&&(!featured||featured.done&&t>=featured.done+650)&&a.rings.some(r=>r.done&&t>=r.done+650)){
   let best=-Infinity;
   for(const [k,r] of a.rings.entries()){
    if(r.done)continue;
    const one=fighter(w,r,true).hits,two=fighter(w,r,false).hits;
    const drama=(r.title?100:0)+2*min(one,two)-abs(one-two);
    if(drama>best){a.spotlight=k;best=drama}
   }
  }
  // Move together, including the placement fights. An early knockout
  // only speeds up the next bell when every ring is finished.
  if(all)a.next=min(a.next,t+1000)
 }
 // Stay for the knockout, then follow an active ring until the next
 // countdown. All spectators get the same spotlight, even on rejoin.
 function watched(w,i){
  const own=w.b[i]?.ring,end=w.play.rings[own]?.done;
  if(!end||display(w)<end+650)return own;
  const k=w.play.spotlight,r=w.play.rings[k];
  if(r&&(!r.done||display(w)<r.done+650))return k;
  const live=w.play.rings.findIndex(r=>!r.done);
  return live<0?own:live
 }
 function crowd(w,t){
  let latest=-1;
  for(const [i,p] of w.b.entries())
   if(!p.left&&p.celebrate&&t>=p.celebrate&&t-p.celebrate<600&&p.celebrate>(w.b[latest]?.celebrate||0))latest=i;
  return latest
 }
 const combo=(q,t)=>q?.chainHits%3===2&&t-q.handAt<480;
 const ringId=p=>String.fromCharCode(65+p.ring);
 const rival=p=>p.foe<0?'CPU':'P'+(p.foe+1);
 function corner(w,i){
  const p=w.b[i];
  return !p||p.left?'':'Ring '+ringId(p)+' · P'+(i+1)+' vs '+rival(p)
 }
 const count=(a,t)=>min(3,max(1,ceil(3*(a.go-t)/(a.go-a.start))));
 function hint(w,i){
  const a=w.play,p=w.b[i],t=display(w);
  if((!p||p.left)&&a.spotlight>=0&&!a.rings[a.spotlight].done)return 'Watch ring '+String.fromCharCode(65+a.spotlight)+'!';
  if(!p||p.left)return a.round===rounds?'Gold ring wins a +8 belt bonus!':'Tap fast! Alternate fists for combos.';
  const r=a.rings[p.ring],q=opponent(w,p);
  if(!r||!q)return 'Next bout soon!';
  const score=ringId(p)+' · '+p.hits+'–'+q.hits+' · ';
  if(r.done&&watched(w,i)!==p.ring){
   const featured=watched(w,i),match=a.rings[featured];
   return (match.done?'Ring ':'Live ring ')+String.fromCharCode(65+featured)+' · '+fighter(w,match,true).hits+'–'+fighter(w,match,false).hits+(match.done?' · Bell!':' · Cheer!')
  }
  if(r.done)return score+(r.winner===0?'Draw!':r.winner===side(p)?r.title?'You won the belt!':'You win!':p.ko?'Popped!':'Bout over');
  if(t<a.go)return corner(w,i);
  if(t>=a.end)return score+'Bell!';
  if(t<p.guard)return p.counter>p.guard&&p.guard-t<=95?'Counter! Tap either fist!':score+'Guard up!';
  if(t<p.counter)return 'Punch now for +4!';
  if(combo(q,t)&&t-p.brace>=guardRecovery)return 'Combo coming! Block!';
  if(q.land>t&&q.power&&t-p.brace>=guardRecovery)return 'Block the big punch!';
  if(p.flurry>=3&&t-p.handAt<525)return score+p.flurry+' punch flurry!';
  return score+'Tap fast! Switch fists for combos.'
 }
 function labels(w,i){
  const p=w.b[i],a=w.play,t=display(w);
  if(p&&!p.left&&a.rings[p.ring]?.done&&t>=a.rings[p.ring].done+650&&t+200<a.next)return ['Cheer','Clap','Dance'];
  if(!p||p.left||a.rings[p.ring]?.done||t>=a.end)return ['Left','Block','Right'];
  if(t<p.guard)return p.counter>p.guard&&p.guard-t<=95?['Hit!','Guard!','Hit!']:['Left','Guard!','Right'];
  if(t<p.counter)return ['Hit!','Block','Hit!'];
  const q=opponent(w,p);
  const guard=t-p.brace>=guardRecovery&&(combo(q,t)||q?.land>t||q?.flurry>=3&&t-q.handAt<320);
  const alt=combo(p,t)?p.arm:0;
  return [alt>0?'Left +2':'Left',guard?'Block!':'Block',alt<0?'Right +2':'Right']
 }
 function banner(w){
  const a=w.play,t=display(w),title=a.round===rounds?'Finals':'Bout '+a.round+'/3';
  if(t<a.go&&a.round!==1)return title+' · '+count(a,t);
  if(t<a.go+420)return title+' · FIGHT!';
  if(a.result||t>=a.end)return title+(a.round<rounds?' · Switching rivals!':' · Time!');
  const between=a.rings.some(r=>r.done&&t>=r.done+650);
  const spotlight=between&&a.spotlight>=0&&!a.rings[a.spotlight].done;
  return title+' · '+ceil((a.end-t)/1000)+'s · '+(spotlight?'Live ring '+String.fromCharCode(65+a.spotlight):between?'Cheer the live rings!':'First to '+target)
 }
 F.add(46,{
  title:'Pocket Boxers',kind:'solo',action:'Punch',seconds,controls:['Left','Block','Right'],
  short:'Tap fast to land 16 hits! Alternate fists for combos. Block and hit back for +4.',
  lesson:()=>({label:'Rotating rivals',goal:'Tap fast! First to 16 pops their rival.',
   how:'Mash either fist. Alternate for combos or hold for a hook. Block, then punch back!',
   points:'Hit +1. Win +4. The last bout awards a +8 belt in the gold ring.'}),
  deadline:w=>w.born+w.play.next+(rounds-w.play.round)*bell,
  init,before,step,skill,tapReplay,bot,speed:()=>0,hint,banner,labels,corner,previewFist,preview,pose,scenePose,art,hud,fallback,foreground
 });
 // Each hook draws its shoulder back, extends into the other corner, then
 // retracts along the same curve. KO heads ride a short damped spring.
 function pop(p,t){
  if(!p.ko)return 0;
  const u=unit((t-p.ko)/890);
  return sin(PI*u)*(1.22-.5*u)+.15*sin(PI*u*4)**2
 }
 function move(p,t,hand,reduce){
  const vibe=reduce?0:dance(p,t);
  if(vibe>.001){
   if(!p.gesture)return {x:.54,y:.64,z:hand*(.30-.25*abs(sin((t-p.celebrate)*.016)))};
   return {x:.41,y:.53+vibe*(p.gesture<0?.79:.35+hand*.32),z:hand*(.31+.27*vibe)}
  }
  if(p.victory){
   const arc=reduce?1:unit((t-p.victory)/270);
   return {x:.34,y:.52+.69*arc,z:hand*(.28+.29*arc)}
  }
  const active=p.arm===hand&&t>=p.wind&&!p.ko&&!p.victory;
  const elapsed=t-p.wind,heaving=p.power&&p.lock-p.wind>300;
  const near=elapsed-(heaving?275:85);
  const extend=reduce||!active?0:unit(1-abs(near)/(heaving?147:93));
  const draw=active&&heaving&&near< -128,heavy=active&&p.power&&near<94;
  return {x:.42+(draw?-.16:.81*extend),y:.5+(draw?.12:.14*extend),z:hand*.28,
   draw,heavy,lit:draw||heavy&&near<0}
 }
 function pose(w,p,i,avatar,m,reduce){
  const t=display(w);
  if(reduce)return;
  if(p.ko){
   const spring=pop(p,t);
   m.head.position.y=1+spring*.65;
   m.head.rotation.z+=side(p)*spring*.42*sin((t-p.ko)*.012)
  }
  else if(!p.victory)avatar.position.y+=.033*abs(sin(.009*t+side(p)));
  if(p.ouch&&!p.ko&&t>=p.ouch&&t-p.ouch<210){
   const u=(t-p.ouch)/210,shock=sin(PI*u)*(1-u)*(.14+.055*(p.forceTaken||1));
   avatar.scale.x*=1+shock*.59;avatar.scale.y*=1-shock*.54;
   m.rig.rotation.z+=side(p)*shock
  }
  if(p.guard>t)m.rig.rotation.x=.28;
  // Heavier blows transfer weight to the front foot and then rebound.
  if(p.power&&!p.ko&&!p.victory&&p.wind<=t){
   const peak=p.lock-p.wind>300?300:reach;
   const pull=unit((t-p.wind)/peak),snap=unit((t-p.wind-peak)/155);
   const squash=.12*sin(pull*PI)-.14*sin(snap*PI);
   avatar.scale.y*=1-squash;avatar.scale.x*=1+.55*squash
  }
  if(p.land&&t>=p.wind){
   const drive=unit((t-p.land+120)/105);
   m.rig.rotation.y=p.arm*(.26-.52*drive)*(p.power?1.2:1);
   m.rig.rotation.z=-.08*p.arm
  }
 }
 // A camera shot has no authority over an opponent, a score or a ring
 // assignment. Remote players see their own ring. The TV fills a wall
 // with one uninterrupted ringside shot of every simultaneous bout.
 const deep=0x161033,blue=0x06baff,red=0xff2454,lemon=0xffda39,cream=0xfff9ed,mint=0x54ffca;
 const colors=[0x6ff9ff,0xff92c1,0x9affa3,0xffab79,0xe2acff,0xffdf74];
 const css=c=>'#'+c.toString(16).padStart(6,'0');
 function stage(w,k,me){
  const own=watched(w,me);
  if(own!=null&&own!==k)return;
  const n=own==null?w.play.rings.length:1,idx=n===1?0:k;
  const cols=n<=3?n:n===4?2:3,rows=ceil(n/cols);
  const row=floor(idx/cols),count=min(cols,n-row*cols),span=10.46/cols;
  const portrait=me>=0&&globalThis.innerWidth<globalThis.innerHeight*.74;
  const width=span-.098,h=rows>1?2.30:cols===3?3.06:cols===2?3.8:portrait?6.92:4.69;
  const s=min(width*.254,h*.493),center=portrait?0:.058+(rows===1?0:row===0?1.202:-1.202);
  return {x:(idx%cols-(count-1)/2)*span,y:center-.5*h+.346*s,z:0,s,width,top:center+.5*h}
 }
 function place(p,r,d){
  const s=d.s;
  // Authoritative recoil is expressed in the original ring's scale.
  // Convert it only once for both the costumed body and its gloves.
  return {x:d.x+(p.x-r.x)*s/r.scale*.927,y:d.y+max(0,(p.stageY||.07)-.07)*s*.55,
   z:0,scale:s*.497,yaw:side(p)*1.012,hidden:false}
 }
 function scenePose(w,p,i,me){
  const d=stage(w,p.ring,me),r=w.play.rings[p.ring];
  return d&&r&&!p.left?place(p,r,d):{x:0,y:0,z:0,scale:0,hidden:true}
 }
 // Keep the two fists at different heights and depths on screen.
 // The rear glove arcs over the near one on its way into the guard.
 function glove(p,t,hand,reduce){
  const m=move(p,t,hand,reduce),front=hand===side(p);
  const jab=unit((m.x-.44)/.85);
  m.x+=(front?.03:.26)*(1-jab);
  m.y+=(front?-.042:.098)*(1-jab)+jab*(.18+.14*(1-jab));
  m.z=front?.41:-.235;
  if(m.draw){
   m.x=front?.43:.63;
   m.y=front?.48:.82;
   if(m.heavy)m.y+=.055
  }
  if(p.guard>t){m.x=front?.54:.62;m.y=front?.54:.855}
  if(p.ko)m.y-=.24;
  m.size=(m.heavy?.285:m.draw?.238:.207)*(1+.22*jab);
  if(p.ko&&!reduce){
   const flail=pop(p,t);
   m.y+=flail*(front?.42:.74);
   m.x-=flail*(front?.42:.25)
  }
  m.color=m.lit?lemon:m.heavy?0xff7716:p.red?red:blue;
  return m
 }
 // The upper terrace is visible on the tall cards. Keep its colors
 // dimmer than gloves and score cards, even during an arena wave.
 const fans=[0xac769f,0x7e79c6,0xb6927c,0x7d62b4,0x5995ba,0x5886c4];
 function terrace(t,j,k,wave,roar,reduce){
  const pulse=reduce?0:sin(.007*t+j*1.26+k*1.54);
  const cheer=roar*max(0,1-abs((j+.5)/10-wave)*3);
  return .036*pulse+.087*cheer
 }
 // Brief white contact at the physical impact, independent of the
 // later yellow hit or green block. A peer preview may draw this glint
 // without writing to the authoritative burst queue or the rival.
 function contact(p,t){
  let latest=p.land<=t?p.land:0;
  for(const [at] of p.burst||[])if(at<=t)latest=max(latest,at);
  return latest?unit(1-(t-latest)/136):0
 }
 function art(root,A){
  const {T,mat,cyl}=A,reduce=still();
  // One instanced batch per material/shape. Render a six-ring card
  // with exactly as many draw calls as a solo fight.
  const o=new T.Object3D(),color=new T.Color(),parts=[];
  const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,13,8);
  function layer(name,geometry,unlit,cap){
   const mesh=new T.InstancedMesh(geometry,mat(0xffffff,unlit?-1:1),cap);
   mesh.name='boxing.'+name;mesh.count=0;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(mesh);parts.push(mesh);
   return (c,x,y,z,sx,sy,sz,roll=0)=>{
    if(mesh.count>=cap||sx<=0||sy<=0||sz<=0)return;
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,0,roll);o.updateMatrix();
    mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,color.setHex(c))
   }
  }
  const block=layer('ring',cube,false,276),light=layer('lights',cube,true,1680),
   dot=layer('gloves',orb,false,230),post=layer('poles',cyl,false,152);
  function fighterArt(r,d,p,t,training){
   const dir=side(p),s=d.s,{x,y,z}=place(p,r,d);
   const blast=reduce?0:pop(p,t);
   post(0x1b1b67,x,d.y+.011*s,z,.51*s,.007*s,.343*s);
   if(training){
    post(deep,x,y+.04*s,z,.39*s,.08*s,.32*s);
    post(lemon,x,y+.28*s,z,.105*s,.45*s,.105*s);
    const b=y+(.68+blast*.31)*s;
    post(0xff780f,x,b,z,.342*s,.71*s,.342*s);
    dot(cream,x,b+.35*s,z,.34*s,.098*s,.342*s);
    post(deep,x,b-.23*s,z,.344*s,.086*s,.344*s);
    for(const dx of [-1,1])dot(deep,x+(.12*dx+.04*dir)*s,b+.11*s,z+.321*s,.046*s,.063*s,.043*s)
   }
   if(blast>.02){
    post(lemon,x,y+(.29+.26*blast)*s,z,.082*s,.69*s*blast,.082*s);
    for(let j=0;j<4;j++){
     const angle=j*PI/2+.011*(t-p.ko),radius=.51*s;
     const a=x+cos(angle)*radius,b=y+(1.01+.26*blast)*s,h=z+sin(angle)*radius;
     light(lemon,a,b,h,.22*s,.045*s,.07*s,.43);
     light(cream,a,b,h,.045*s,.22*s,.068*s,.43);
     post(cream,x,y+(.32+.10*j*blast)*s,z,.13*s,.038*s,.13*s)
    }
   }
   if(t<p.guard){
    light(mint,x+dir*.873*s,y+.67*s,z,.052*s,.68*s,.17*s);
    for(const a of [-1,1])light(cream,x+dir*.827*s,y+(.675+a*.402)*s,z,.05*s,.166*s,.13*s,dir*a*.60)
   }
   for(const hand of [-1,1]){
    const m=glove(p,t,hand,reduce),gx=x+dir*m.x*s,gy=y+m.y*s,gz=z+m.z*s;
    const a=m.size*s,dx=m.x-.137,dy=m.y-.367,angle=dir*Math.atan2(dy,dx);
    // A charged glove draws its energy inward. The trail only starts
    // when the arm actually extends, never while the guard is still up.
    if(m.heavy&&m.draw){
     const draw=reduce?.6:unit((t-p.wind)/145);
     for(let j=-1;j<=1;j++){
      const a=j*.77;
      const radius=(.39+.13*(1-draw))*s;
      light(m.lit?lemon:0xff881a,gx-dir*cos(a)*radius,gy+sin(a)*radius,
       gz+.15*s,.18*s,.059*s,.042*s,-dir*a)
     }
    }
    if(!reduce&&p.land&&p.arm===hand&&m.x>.85&&t<p.land+140){
     const v=unit((m.x-.85)/.48);
     for(const sign of [-1,1]){
      const trail=(sign<0?.47:.32)*v*s;
      light(m.heavy?lemon:cream,gx-dir*(a+trail*.5),gy+sign*a*.67,
       gz+.12*s,trail,.045*s,.037*s,dir*.13)
     }
    }
    const length=Math.hypot(dx,dy)*s;
    block(deep,gx-dir*dx*.5*s,gy-dy*.5*s,gz,length,.117*s,.113*s,angle);
    block(cream,gx-dir*dx*.5*s,gy-dy*.5*s,gz+.01*s,length,.072*s,.122*s,angle);
    block(deep,gx-dir*.76*a,gy-.21*a,gz,.96*a,1.24*a,1.39*a,angle);
    light(cream,gx-dir*.80*a,gy-.21*a,gz,.32*a,1.26*a,1.42*a,angle);
    dot(m.color,gx,gy,gz,a*1.06,a,.95*a);
    dot(m.color,gx-dir*.39*a,gy-.61*a,gz+.20*a,.66*a,.52*a,.72*a);
    dot(cream,gx-dir*.12*a,gy+.50*a,gz+.786*a,.29*a,.13*a,.12*a)
   }
   const glint=reduce?0:contact(p,t);
   if(glint){
    const size=.36*s*glint;
    for(const angle of [-.65,.65])light(cream,d.x+dir*.36*s,y+.70*s,z+.55*s,
     size,.065*s,.055*s,angle)
   }
   if(p.spark&&t>=p.spark&&t-p.spark<174&&!reduce){
    const age=unit((t-p.spark)/174);
    // Deflect its sparks towards the attacker instead of
    // showing the same forward hit burst used on a clean strike.
    const blocked=p.blocked;
    const center=d.x+dir*s*(blocked?.12:.47);
    for(let j=0;j<9;j++){
     const a=blocked?PI*(.56+.11*j):j*2*PI/9;
     const r=(.14+(.37+(j%2)*.14)*(1-(1-age)**2))*s;
     const bright=blocked?mint:p.damage>1?0xff9232:lemon;
     light(j%2?cream:bright,center+dir*r*cos(a),y+.72*s+r*sin(a),z+.56*s,
      (p.power?.32:.228)*s*(1-age),.054*s,.06*s,dir*a)
    }
   }
  }
  return (w,_,me)=>{
   const t=display(w),cheer=crowd(w,t);
   for(const m of parts)m.count=0;
   for(const [k,r] of w.play.rings.entries()){
    const d=stage(w,k,me);
    if(!d)continue;
    const {x,y,s,width:b,top}=d,edge=b/2,accent=r.title?lemon:colors[k];
    const back=-1.43*s;
    const hit=max(fighter(w,r,true)?.spark||0,fighter(w,r,false)?.spark||0,w.b[cheer]?.celebrate||0);
    const wave=reduce||!hit?0:unit((t-hit)/470);
    const roar=sin(PI*wave);
    // The back wall, the marquee lamps, and three tiered rows of
    // spectators live behind the ropes. At five degrees the back wall
    // projects higher than the mat, so lower its top by its depth.
    const crest=top+back*.087,depth=crest-y;
    light(deep,x,y+depth/2,back,b,depth,.03*s);
    light(r.title?0x551974:0x29225d,x,y+depth*.43,back+.03*s,b*.98,depth*.82,.025*s);
    const tall=depth>1.86*s,tier=(depth-(tall?1.03:.63)*s)/3;
    for(let row=0;row<3;row++){
     const yy=y+tier*(row+.5),zz=back+.045*s;
     light(row===0?0x141342:row===1?0x292264:0x423088,x,yy,zz,b-.14*s,tier-.014*s,.026*s);
     const seats=16;
     for(let j=0;j<seats;j++){
      const px=x+b*.936*((j+.5)/seats-.5),seed=(k*7+j*37+row*17)%31;
      const glow=seed<5;
      const hop=roar*max(0,1-abs((j+.5)/seats-wave)*3);
      if(glow&&hop>.25)light(cream,px,yy+(.13+.046*hop)*s,zz+.053*s,.071*s,.071*s,.029*s,.74);
      light(glow?(seed%2?0xffbf76:0x79d6ff):seed<14?0x6362af:0x393087,
       px,yy+(.02+.091*hop)*s+(glow&&!reduce?.019*s*sin(.008*t+j):0),zz+.025*s,.074*s,.077*s,.035*s,seed*.41)
     }
    }
    if(tall){
     const roof=crest-.54*s,zz=back+.116*s;
     light(deep,x,roof,zz,b*.70,.161*s,.035*s);
     for(let j=-6;j<=6;j++){
      const hot=reduce?j%3===0:cos(j*1.20-.005*t+k)>.68;
      const ink=r.title?lemon:j<0?0xff6385:j>0?0x5dd8ff:accent;
      light(hot?cream:ink,x+j*.049*b,roof,zz+.037*s,.122*s,.072*s,.023*s)
     }
     // A bank of cheering toy fans, sharing the existing sphere and
     // light batches. The rail hides their bases as they bob and jump.
     for(let j=0;j<10;j++){
      const px=x+(j-4.5)*.092*b,hop=terrace(t,j,k,wave,roar,reduce);
      const yy=roof+(-.353+hop)*s,scarf=j<5?0xb83974:0x276db9;
      light(scarf,px,yy-.185*s,zz,.238*s,.257*s,.075*s);
      dot(fans[(j*5+k)%6],px,yy,zz+.054*s,.151*s,.146*s,.091*s);
      for(const a of [-1,1]){
       light(deep,px+a*.051*s,yy+.009*s,zz+.152*s,.032*s,.063*s,.019*s);
       light(scarf,px+.158*a*s,yy+(-.104+hop)*s,zz+.034*s,.061*s,.171*s,.062*s,-a*.46)
      }
     }
     light(deep,x,roof-.595*s,zz+.185*s,b-.123*s,.095*s,.028*s);
     light(r.title?0xc68853:0x755ebf,x,roof-.55*s,zz+.187*s,b-.123*s,.028*s,.036*s)
    }
    // Corner lights and a stack of padded turnbuckles carried by each post.
    for(const a of [-1,1]){
     const color=a<0?red:blue,px=x+a*(edge-.197*s);
     const truss=crest-.47*s;
     light(0x130c39,px-a*.182*s,truss,back+.11*s,.63*s,.27*s,.12*s,a*.17);
     for(let j=-1;j<=1;j++){
      const xx=px-a*.182*s+.172*j*s,yy=truss+.03*a*j*s;
      light(color,xx,yy,back+.19*s,.149*s,.15*s,.04*s,a*.17);
      light(cream,xx,yy,back+.22*s,.102*s,.101*s,.04*s,a*.17)
     }
     const sideZ=-.87*s;
     post(deep,px,y+.526*s,sideZ,.102*s,1.09*s,.102*s);
     dot(cream,px,y+1.055*s,sideZ,.112*s,.075*s,.112*s);
     for(let j=0;j<3;j++){
      const yy=y+(.225+.309*j)*s;
      block(color,px,yy,sideZ+.068*s,.272*s,.232*s,.235*s);
      light(cream,px,yy,sideZ+.19*s,.14*s,.037*s,.018*s)
     }
     // Front corner footings stop below the knees. A raised cable in
     // front would obscure a low hook, especially in the dense layout.
     post(deep,px,y+.17*s,.80*s,.103*s,.342*s,.103*s);
     post(color,px,y+.24*s,.80*s,.121*s,.212*s,.121*s);
     dot(cream,px,y+.334*s,.80*s,.121*s,.045*s,.121*s);
     light(color,px,y+.099*s,0,.057*s,.054*s,1.62*s)
    }
    for(let j=0;j<3;j++){
     const yy=y+(.224+.31*j)*s;
     const sag=s*(.057+.039*roar*sin(wave*PI*4+j));
     const half=(b-.44*s)/2;
     for(const side of [-1,1]){
      const roll=side*Math.atan2(sag,half),px=x+side*.5*half;
      light(deep,px,yy-sag*.5,-.879*s,half+.013*s,.058*s,.054*s,roll);
      light([0x269dff,cream,0xff3a6c][j],px,yy+.009*s-sag*.5,-.85*s,half+.013*s,.033*s,.047*s,roll)
     }
    }
    // Broad lit central canvas, dark apron and marquee strip.
    block(deep,x,y-.119*s,0,b,.232*s,1.87*s);
    light(accent,x,y-.028*s,0,b+.016*s,.047*s,1.893*s);
    light(r.title?0x9d40df:0x3273dd,x,y,0,b-.13*s,.016*s,1.75*s);
    post(r.title?0x75289c:0x1953bd,x,y+.01*s,0,.683*s,.005*s,.682*s);
    post(r.title?0xce7fff:0x529eff,x,y+.014*s,0,.562*s,.005*s,.565*s);
    light(accent,x,y-.224*s,.94*s,b-.03*s,.023*s,.04*s);
    for(const dir of [-1,1]){
     const c=dir===-1?red:blue;
     light(c,x+dir*.28*b,y-.139*s,.95*s,.425*b,.135*s,.043*s);
     for(let j=0;j<3;j++){
      const px=x+dir*(.127*b+j*.131*s);
      light(cream,px,y-.139*s,.978*s,.056*s,.127*s,.026*s,-dir*.37)
     }
    }
    light(accent,x,y-.139*s,.95*s,.109*b,.131*s,.042*s);
    for(const redSide of [true,false]){
     const p=fighter(w,r,redSide);if(!p||p.left)continue;
     fighterArt(r,d,p,t,p===r.bag)
    }
   }
   for(const m of parts){
    m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 // The two corner cards keep their names and two damage meters
 // visible through the entire bout. A prompt replaces only the lower
 // apron number. A defending player can still find their ring quickly.
 function hud(w,me,{ctx:c,project,people=[]}){
  c.save();c.textAlign='center';c.textBaseline='middle';
  const t=display(w);
  function rect(x,y,b,h,color,r=0){
   c.fillStyle=css(color);
   if(!r||!c.roundRect)c.fillRect(x-b/2,y-h/2,b,h);
   else{c.beginPath();c.roundRect(x-b/2,y-h/2,b,h,r);c.fill()}
  }
  function label(text,x,y,b,font,color){
   c.fillStyle=css(color);c.font='1000 '+font+'px system-ui';c.fillText(text,x,y,b)
  }
  const cheer=crowd(w,t);
  for(const [idx,r] of w.play.rings.entries()){
   const d=stage(w,idx,me);
   if(!d)continue;
   const [x,top,u]=project(d.x,0,d.top),b=d.width*u,s=d.s*u;
   const apron=project(d.x,.955*d.s,d.y-.131*d.s)[1];
   const h=max(14,min(b*.096,max(s*.297,19))),y=top+h*.50;
   const featured=me<0&&idx===w.play.spotlight&&!r.done;
   const watching=featured||me>=0&&w.b[me]?.ring!==idx;
   const center=b*(watching?.204:r.done?.166:.112),width=(b-center)*.5-.08*h;
   const mine=me>=0,accent=r.title?lemon:mine?cream:colors[idx];
   const badge=r.done?r.winner===0?'DRAW':r.title?'BELT':fighter(w,r,r.winner<0)?.ko?'KO!':'WIN':
    (watching?'LIVE ':r.title?'★':'')+String.fromCharCode(65+idx);
   const knockout=r.done&&t>=r.done&&t-r.done<530&&[r.red,r.blue].some(i=>w.b[i]?.ko===r.done);
   const change=unit(1-abs(t-w.play.go)/590);
   const calling=!r.done&&w.play.round>1&&t<w.play.go;
   const flash=!r.done&&t>=w.play.go&&t<w.play.go+340;
   const feature=featured||r.title&&w.play.rings.every(row=>row===r||!!row.done);
   const meter=max(4,h*.25);
   if(feature){
    rect(x,y-h*.49,b,.10*h,lemon);
    for(const edge of [-1,1])rect(x+edge*b*.496,(top+apron)*.5,.008*b,apron-top,lemon)
   }
   rect(x,y+meter*.52,b,h+meter+2,deep,h*.19);
   rect(x,y+meter*.45,center,h+meter,change>.25?lemon:accent,h*.11);
   label(badge,x,y+meter*.43,center*.92,h*(still()?.78:.77+change*.16),deep);
   if(cheer>=0&&!r.done&&(me>=0||featured)){
    const width=.218*b,height=max(12,h*.78);
    rect(x,apron,width,height,mint,.16*height);
    label('P'+(cheer+1)+' '+['WOO!','CLAP!','DANCE!'][w.b[cheer].gesture+1],x,apron,width*.94,height*.79,deep)
   }
   if(knockout){
    const age=(t-r.done)/530;
    const burst=still()?1:1+.34*sin(PI*min(1,age*3))-.13*age;
    const bh=h*1.16*burst,bw=bh*(r.winner?2.14:3.47);
    const cy=top+h+meter+.71*bh;
    rect(x,cy,bw+.16*bh,bh+.16*bh,deep,.21*bh);
    rect(x,cy,bw,bh,lemon,.19*bh);
    label(r.winner?'KO!':'2× KO!',x,cy,bw*.88,bh*.83,deep)
   }
   if(calling||flash){
    const slogan=calling?String(count(w.play,t)):'FIGHT!';
    const bh=max(h*1.09,s*.41),bw=bh*(calling?1.24:3.18);
    const cy=(top+apron+meter+h)*.50;
    rect(x,cy,bw+.13*bh,bh+.13*bh,deep,.22*bh);
    rect(x,cy,bw,bh,calling?cream:lemon,.19*bh);
    label(slogan,x,cy,bw*.93,bh*.78,deep)
   }
   for(const redSide of [true,false]){
    const p=fighter(w,r,redSide);if(!p||p.left)continue;
    const i=redSide?r.red:r.blue,dir=side(p),px=x-dir*(center+width)*.5,foe=opponent(w,p);
    const counter=!r.done&&p.counter>t&&t>=p.guard;
    const defend=!r.done&&t-p.brace>=guardRecovery&&(combo(foe,t)||foe?.power&&foe.land>t||foe?.flurry>=3&&t-foe.handAt<320);
    const base=redSide?0xff7097:0x64eaff;
    const win=r.done&&r.winner===dir;
    const ink=counter?mint:win?lemon:base;
    const id=i<0?'CPU':i===me?'YOU':'P'+(i+1);
    const name=people[i]?.name?.slice(0,width>165?11:7);
    const text=width>89&&name&&name!==id&&i!==me?id+' '+name:id;
    const strip=min(width*.23,h*1.34),area=width-strip;
    rect(px,y,width*.982,h*.9,ink,h*.12);
    rect(px+dir*(area*.5-.032*h),y,strip,h*.78,deep,h*.093);
    label(text,px-dir*strip*.49,y+.008*h,area*.92,h*.665,deep);
    label(String(p.hits),px+dir*(area*.5-.032*h),y+.008*h,strip*.91,h*.63,lemon);
    const progress=unit(p.hits/target),bar=width*.967;
    rect(px,y+.5*h+meter*.5,bar,meter*.81,0x3f3668,meter*.16);
    if(progress)rect(px-dir*(1-progress)*bar*.5,y+.5*h+meter*.5,bar*progress,meter*.81,
      target-p.hits<=3?lemon:base,meter*.16);
    for(let j=-1;j<2;j++)rect(px+j*bar*.25,y+.5*h+meter*.5,max(1,meter*.18),meter*.83,deep);
    // The counter and alternating-fist windows are also visible to
    // a player watching the shared TV rather than their controller.
    if(!r.done&&t>=w.play.go&&t<w.play.end){
     const reply=counter||p.guard>t&&p.counter>p.guard;
     const power=combo(p,t);
     const guard=p.guard>t;
     if(reply||power||guard){
      const left=unit(reply?(p.counter-t)/470:guard?(p.guard-t)/guardLength:1-(t-p.handAt)/480);
      const rail=width*.88;
      rect(px,y+h*.55+meter*1.48,rail,meter*.49,deep);
      if(left>0)rect(px-dir*rail*(1-left)*.5,y+h*.55+meter*1.48,rail*left,meter*.39,reply?mint:guard?cream:lemon)
     }
    }
    const prompt=win?'WINNER':r.done?p.ko?'POP!':'':counter?'HIT +4!':p.guard>t?'GUARD':defend?combo(foe,t)?'COMBO! BLOCK!':'BLOCK!':
     p.power&&p.land>t&&p.lock-p.wind>300?'HOOK!':p.spark&&t-p.spark<270&&p.blocked?'BLOCKED':
     combo(p,t)?(p.arm>0?'LEFT +2!':'RIGHT +2!'):p.flurry>=3&&t-p.handAt<485?'RUSH ×'+p.flurry:p.flashUntil>w.t&&p.flash?.includes('+')?p.flash:'';
    if(prompt){
     const bx=x-dir*.294*b,bh=max(13,min(s*.219,h*.82)),bw=min(.338*b,bh*5.7);
     rect(bx,apron,bw,bh,prompt==='GUARD'?mint:win||defend?lemon:counter?mint:cream,bh*.17);
     label(prompt,bx,apron,bw*.92,bh*.78,deep)
    }
   }
  }
  c.restore()
 }
 // The flat renderer uses the same side elevation and corner cards.
 // Back ropes sit behind the actor sprites. Gloves pass in front.
 function fallback(c,w,project,me){
  c.save();
  for(const [k,r] of w.play.rings.entries()){
   const d=stage(w,k,me);
   if(!d)continue;
   const [x,y,u]=project(d.x,0,d.y),b=d.width*u,s=d.s*u,top=project(d.x,0,d.top)[1];
   const left=x-b/2,accent=r.title?lemon:colors[k];
   const rect=(ink,x,y,b,h)=>{c.fillStyle=css(ink);c.fillRect(x,y,b,h)};
   rect(deep,left,top,b,y-top+.38*s);
   rect(0x2a225e,left+.022*s,top+.20*s,b-.044*s,y-top-.19*s);
   const tall=y-top>1.98*s,tier=(y-top-(tall?1.15:.75)*s)/3;
   for(let j=0;j<16;j++)for(let a=0;a<3;a++)rect([0x21174c,0x4f3f8a,0x715db2][a],
    x+b*(j-7.5)/17-.051*s,y-(a+.5)*tier,.102*s,.095*s);
   if(tall){
    const t=display(w),reduce=still();
    for(let j=0;j<10;j++){
     const px=x+(j-4.5)*.092*b,yy=top+(.88-terrace(t,j,k,0,0,reduce))*s;
     rect(j<5?0xfd608b:0x5dd8ff,px-.097*s,top+.51*s,.194*s,.07*s);
     rect(fans[(j*5+k)%6],px-.134*s,yy-.125*s,.268*s,.25*s);
     for(const a of [-1,1])rect(deep,px+(a*.055-.016)*s,yy-.041*s,.032*s,.068*s)
    }
    rect(deep,left,top+1.07*s,b,.09*s)
   }
   for(let j=0;j<3;j++)rect([0x3978e3,cream,0xf43864][j],left+.196*s,y-(.386+j*.30)*s,b-.392*s,.034*s);
   rect(accent,left,y-.165*s,b,.332*s);
   rect(r.title?0x9544c2:0x397ce6,left+.056*s,y-.138*s,b-.112*s,.269*s);
   rect(accent,left,y+.36*s,b,.035*s);
   for(const dir of [-1,1]){
    const color=dir<0?red:blue,px=x+dir*(.5*b-.19*s);
    rect(color,x+(dir===-1?-.49:.069)*b,y+.213*s,b*.421,s*.12);
    rect(deep,px-.096*s,y-1.25*s,.192*s,s*1.16);
    for(let j=0;j<3;j++)rect(color,px-.134*s,y-(.45+j*.30)*s,.268*s,.205*s);
    const p=fighter(w,r,dir===-1);
    if(!p||p.left)continue;
    const a=place(p,r,d),[fx,fy]=project(a.x,a.z,a.y);
    c.fillStyle=css(0x1b1b67);c.beginPath();c.ellipse(fx,y,s*.55,s*.086,0,0,2*PI);c.fill();
    if(p===r.bag){
     rect(deep,fx-.13*s,fy-.69*s,s*.26,.69*s);
     rect(0xff8819,fx-.29*s,fy-.99*s,s*.58,.65*s);
     for(const v of [-1,1])rect(deep,fx+(.095*v-.04)*s,fy-.79*s,.08*s,.11*s)
    }
   }
  }
  c.restore()
 }
 function foreground(c,w,project,me){
  c.save();
  const now=display(w),reduce=still();
  const dot=(x,y,r,color)=>{
   c.fillStyle=css(color);c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
  };
  for(const [k,r] of w.play.rings.entries()){
   const d=stage(w,k,me);if(!d)continue;
   for(const redSide of [true,false]){
    const p=fighter(w,r,redSide);if(!p||p.left)continue;
    const a=place(p,r,d),[x,y,u]=project(a.x,a.z,a.y),s=u*d.s,dir=side(p);
    if(p.guard>now){
     c.fillStyle=css(mint);c.fillRect(x+dir*.837*s,y-.932*s,.063*s,.66*s)
    }
    for(const hand of [-dir,dir]){
     const m=glove(p,now,hand,reduce);
     const [gx,gy]=project(a.x+dir*d.s*m.x,d.s*m.z,a.y+d.s*m.y);
     c.beginPath();c.moveTo(x+dir*.29*s,y-.36*s);c.lineTo(gx,gy);
     c.lineWidth=.086*s;c.strokeStyle=css(cream);c.stroke();
     const radius=m.size*s;
     if(m.draw&&m.heavy)for(let j=-1;j<=1;j++)
      dot(gx-dir*.44*s*cos(j*.77),gy+.44*s*sin(j*.77),.043*s,m.lit?lemon:0xff881a);
     dot(gx,gy,radius+.025*s,deep);dot(gx,gy,radius,m.color);
     dot(gx-dir*.035*s,gy-.069*s,.045*s,cream)
    }
    const glint=reduce?0:contact(p,now);
    if(glint){
     const [cx,cy]=project(d.x+dir*.36*d.s,a.z+.55*d.s,a.y+.70*d.s);
     for(const sign of [-1,1]){
      const radius=.15*s*glint;
      c.beginPath();c.moveTo(cx-radius,cy-sign*radius);c.lineTo(cx+radius,cy+sign*radius);
      c.lineWidth=.057*s;c.strokeStyle=css(cream);c.stroke()
     }
    }
    if(p.ko&&!reduce){
     const bounce=pop(p,now);
     if(bounce>0)for(let j=0;j<5;j++){
      const angle=j*.4*PI+.01*(now-p.ko);
      dot(x+.63*s*cos(angle),y-.82*s+.24*s*sin(angle),.074*s*bounce,lemon)
     }
    }
   }
  }
  c.restore()
 }
})();
