// Buddy Breakdown. Every crew gets the same set of bridge locks, waves
// and cannon target. Cues describe roles from each controller's viewpoint.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,rand}=F,{abs,sin,cos,PI,max,min}=Math;
 const seconds=36,goal=2.85;
 const names=['Rose','Sky','Lime','Peach','Lilac','Aqua'];
 const colors=[0xff417b,0x30b8ff,0xb2ee42,0xff9344,0xcc8bff,0x25e7bd];
 const driverFor=(members,stage)=>members[stage===2?members.length-1:0]?.slot;
 const crew=(w,p)=>w.play.pairs[p.pair];
 const live=(w,d)=>d.seats.map(i=>w.b[i]).filter(p=>!p.left);
 const head=(d,p)=>d.driver===p.slot;
 const sign=d=>d.stage%2?1:-1;
 const sideways=n=>n<0?'←':'→';
 const fix=(p,x,z)=>{p.x=x;p.z=z;p.vx=p.vz=0};
 const stride=(d,p)=>d.seats.length===3&&p.slot===1?.51:0;
 const home=(d,p)=>d.x+d.span*(p.slot-(d.seats.length-1)*.5)*2/max(1,d.seats.length-1);
 const unit=n=>clamp(n,0,1);
 const lean=d=>d.side*(d.carry<1/3||d.carry>=2/3?1:-1);
 const stick=(w,p)=>w.at-p.press<760?p.mx:0;
 const wind=(seed,n)=>rand(seed+73*n)<.5?-1:1;
 function begin(w,d,members){
  const stage=d.stage;
  Object.assign(d,{driver:driverFor(members,stage),open:false,at:w.t,
   carry:0,side:wind(w.seed,stage),tilt:0,aim:0,spans:0,attempt:null,turn:null,flight:null,
   called:null,aligned:null,ride:null,together:false,linkAt:null});
  for(const p of members){
   Object.assign(p,{tag:'',docked:false,across:false,signal:null,stageY:.04,stagePitch:0,stageRoll:0,
    wait:0,guideUntil:0,boost:0,pose:0,dx:0,dz:sign(d),mx:0,mz:0,lastMove:null,against:null});
   fix(p,home(d,p),stage===2?2.08+stride(d,p):stage===1?-2.55+stride(d,p):-goal*sign(d))
  }
 }
 function init(w,s){
  const lanes=w.play.pairs=[];
  const seats=w.b.flatMap((_,i)=>s.people[i]?.left?[]:[i]);
  // Keep small groups together when competing against two CPU rivals.
  // Otherwise shuffle once, before the rehearsal. Rejoins keep this grid.
  const humans=seats.filter(i=>!s.people[i].bot),bots=seats.filter(i=>s.people[i].bot);
  const order=humans.concat(bots);
  if(humans.length>=4)for(let i=humans.length-1;i>0;i--){
   const j=Math.floor(rand(w.seed+427*i)*(i+1));
   [order[i],order[j]]=[order[j],order[i]]
  }
  if(humans.length===3&&bots.length>=2)lanes.push({seats:order.splice(0,3)});
  while(order.length)lanes.push({seats:order.splice(0,order.length===3?3:2)});
  const width=min(4.78,9.8/max(1,lanes.length));
  lanes.forEach((d,k)=>{
   Object.assign(d,{stage:0,width,span:width*.226,x:(k-(lanes.length-1)*.5)*width,
    pace:1.73+.44*rand(w.seed+k*57),score:0});
   d.seats.forEach((i,slot)=>{
    const p=w.b[i];
    Object.assign(p,{pair:k,slot,started:false,auto:!!s.people[i]?.bot,
     stageScale:min(d.seats.length===3?.91:1.06,width*(d.seats.length===3?.34:.414))})
   });
   begin(w,d,live(w,d))
  })
 }
 // TV, phones and practice partners all read the same instructions.
 function cue(w,i){
  const p=w.b[i],d=crew(w,p);
  const next=d.turn!=null,stage=d.stage+Number(next);
  const driver=next?driverFor(live(w,d),stage)===p.slot:head(d,p);
  const role=[driver?'Bridge':'Runner','Balance',driver?'Aim':'Gunner','Lock'][stage];
  const tell=(label,tip,x=0,z=0,tap=false)=>({vector:[x,z],label,tip,tap,role,lane:names[p.pair]});
  if(d.finish!=null)return tell('Home','Home in '+d.finish.toFixed(2)+'s!');
  // Show the next assignments during the crossing. No stick or button
  // is requested until begin() has actually reset the crew's controls.
  if(next){
   const side=sideways(wind(w.seed,stage));
   if(stage===1)return tell('Lean '+side,'Next · Lean '+side+' together!');
   if(stage===2)return driver?tell('Aim '+side,'Next · Aim '+side+' for your crew!'):
    tell('Fire soon','Next · Wait for green, then fire!');
   return tell('Pad ↓','Next · Run ↓ to your switch!')
  }
  if(d.flight!=null)return tell('Fly!','Hang on!');
  if(p.across)return tell('Safe','Cheer your crew!');
  if(!d.stage){
   if(head(d,p)){
    if(d.open)return tell('Locked','Bridge up! Call your crew!');
    const dir=d.side*(d.spans?-1:1);
    return tell('Slide '+sideways(dir),'Stick '+sideways(dir)+' to lock bridge '+(1+d.spans)+'/2',dir)
   }
   const atGate=!d.open&&p.z<=(d.spans?-.07:1.30);
   if(atGate)return tell('Hold ↑','Keep holding ↑ while the bridge slides',0,-1);
   return tell('Run ↑',d.open?'Stick ↑ and tap Dash!':'Stick ↑ to reach the bridge!',0,-1,true)
  }
  if(d.stage===1){
   const dir=lean(d);
   return tell('Lean '+sideways(dir),'Stick '+sideways(dir)+' together to level the raft!',dir)
  }
  if(d.stage===2){
   if(head(d,p)&&!d.open)return tell('Aim '+sideways(d.side),'Stick '+sideways(d.side)+' to aim the cannon!',d.side)
   if(!d.open)return tell('Fire soon','Fire when your partner locks on!');
   if(head(d,p)&&d.seats.length>1&&w.t-d.aligned<1.55)return tell('Locked','Tell your crew to fire!');
   return tell('Fire!','Target green! Tap Fire!',0,0,true)
  }
  if(d.open)return d.linkAt!=null&&w.t-d.linkAt<.68?
   tell('Sync ↓','Together! Hold ↓ for turbo!',0,1):tell('Run ↓','Dash down to the flags!',0,1,true);
  if(!p.docked)return tell('Pad ↓','Stick ↓ to your switch!',0,1);
  if(!d.together)return tell('Wait','Wait for all switches to light up!');
  if(p.signal!=null)return tell('Lit!','Call “Pull!” to your crew!');
  return tell('Pull!','Pull together for a speed boost!',0,0,true)
 }
 function skill(w,p){
  const d=crew(w,p);
  p.wait=.19;
  if(!d||d.finish!=null||d.turn!=null)return;
  if(!p.auto)d.lastInput=w.t;
  if(d.stage===2&&d.open&&d.flight==null){
   if(!head(d,p)||w.t-d.aligned>=1.55||d.seats.length===1)p.signal=w.t;
  }else if(d.stage===3&&d.together&&!d.open){
   if(p.signal==null){
    p.signal=w.t;d.attempt??=w.t;
    F.say(w,p,'Lit!',.40)
   }
  }else if((d.stage===0&&!head(d,p)||d.stage===3&&d.open)&&p.mz*sign(d)>.25){
   p.boost=max(p.boost||0,.27);p.wait=.85
  }else if(!d.open&&(d.stage===1||head(d,p)&&d.stage<3)){
   // A well-timed tap quickens a deliberate lean or slide. Unsteered
   // taps are reminders and never move the mechanism automatically.
   const dir=d.stage===1?lean(d):d.side*(d.spans?-1:1);
   if(dir*stick(w,p)>.25){p.boost=.39;p.wait=.93;F.say(w,p,'Boost!',.3)}
   else F.say(w,p,'Stick '+sideways(dir),.4)
  }
 }
 function bot(w,p,i){
  p.auto=true;
  const d=crew(w,p);
  if(!d||d.turn!=null||d.finish!=null||p.across)return;
  const q=cue(w,i),code=d.stage+q.label;
  if(code!==p.cueCode){
   p.cueCode=code;
   const helping=live(w,d).some(a=>!a.auto);
   p.respond=w.t+(helping?.19:.38+.34*rand(w.seed+113*i+31*d.stage+87*d.spans+13*d.carry))
  }
  if(w.t<p.respond)return;
  return [q.vector[0],q.vector[1],q.tap&&!q.vector[1]]
 }
 function speed(w,p){
  const d=crew(w,p);
  if(!d||p.docked||p.across||d.turn!=null||d.finish!=null||d.stage===1||d.stage===2)return 0;
  return p.auto?d.pace:p.boost?4.75:2.8
 }
 function bank(w,d,team,n){
  d.score=max(n,d.score);
  for(const p of team)if(p.started)p.score=d.score
 }
 function across(w,d,team){
  if(d.stage===3){
   d.finish=w.t;
   bank(w,d,team,16+Math.round(20*(seconds-w.t)));
   for(const p of team){
    p.pose=1;p.stageY=.04;p.stagePitch=p.stageRoll=0;
    F.say(w,p,d.finish.toFixed(2)+'s',1.3);F.fx(w,p,'dance')
   }
   return
  }
  d.turn=w.t;bank(w,d,team,4*(d.stage+1));
  for(const p of team){
   p.stageY=.04;p.stageRoll=p.stagePitch=0;
   F.say(w,p,'✓',.42);F.fx(w,p,'dance')
  }
 }
 // A quiet partner can get a tow, but only after a teammate actually
 // steers and waits. Tapping one button cannot move an entire crew.
 const helped=(w,d,p)=>d.called!=null&&w.t-(p.lastMove??d.called)>2.65;
 function run(w,d,p,stop){
  const go=sign(d),x=home(d,p),z=p.z*go;
  if(p.across){fix(p,x,goal*go);return}
  if(helped(w,d,p))p.z+=go*.085;
  if(abs(p.mx)<.23)p.x+=clamp(x-p.x,-.105,.105);
  if(z>=stop){p.z=go*stop;p.vz=0}
  if(stop===goal&&z>goal-.07){p.across=true;fix(p,x,goal*go)}
 }
 function steer(w,d,driver){
  const dir=d.side*(d.spans?-1:1);
  const input=helped(w,d,driver)?dir:stick(w,driver);
  d.aim=clamp(d.aim+input*(d.stage===2?.061:.08)*(driver.boost?1.44:1),-1,1);
  if(dir*d.aim<.8)return;
  d.aim=dir;
  F.say(w,driver,'Locked!',.38);
  if(!d.stage&&d.spans===0)d.spans=1;
  else{d.open=true;d.aligned=w.t}
 }
 function bridge(w,d,team,driver){
  if(d.ride!=null){
   const u=unit((w.t-d.ride)/.62);
   driver.stageY=.08+.86*4*u*(1-u);
   fix(driver,home(d,driver),goal-2*goal*u);
   if(u>=1)across(w,d,team);
   return
  }
  if(!d.open)steer(w,d,driver);
  const crew=team.filter(p=>p!==driver);
  const stop=d.open?goal:d.spans?.09:-1.28;
  // Keep the operator by the two handles. The bridge sections lock
  // independently, so runners may already cross the first half.
  driver.docked=true;
  fix(driver,home(d,driver)+d.aim*.105*d.width,goal);
  for(const p of crew)run(w,d,p,stop);
  if(d.spans)bank(w,d,team,1);
  if(d.open){
   bank(w,d,team,2);
   if(crew.every(p=>p.across)){
    d.ride=w.t;bank(w,d,team,3)
   }
  }
 }
 function raft(w,d,team){
  const dir=lean(d);
  // Once an active teammate has held the correct direction for a
  // full tow interval, a confused partner can't pin the raft forever.
  // Reset on every wave and whenever the teammate lets go.
  const steady=team.some(p=>!p.auto&&stick(w,p)*dir>.49);
  const force=p=>helped(w,d,p)?dir:clamp(stick(w,p)*1.5,-1,1);
  const raw=team.reduce((sum,p)=>sum+force(p),0)/team.length;
  const pinned=steady&&raw*dir<=.19;
  let balance=raw;
  for(const p of team){
   const input=force(p);
   if(pinned&&input*dir<-.16)p.against??=w.t;
   else p.against=null;
   if(p.against!=null&&w.t-p.against>2.65)balance+=(dir-input)/team.length
  }
  // Leaning with the wave tips the entire platform. A partner who
  // leans correctly alone can slow the roll while the others react.
  const error=clamp(balance-dir,-1,1);
  d.tilt+=(error*.26-d.tilt)*.14;
  const leveled=abs(d.tilt)<.115&&balance*dir>.59;
  const burst=team.reduce((n,p)=>n+(p.boost>0?1:0),0)/team.length;
  const rate=leveled?1+.55*burst:balance*dir>.19?.25:0;
  d.carry=unit(d.carry+rate*.05/3.95);
  const z=-2.55+5.1*d.carry;
  for(const p of team){
   const x=home(d,p)+balance*d.width*.065;
   fix(p,x,z+stride(d,p));
   p.stageY=.45-(x-d.x)*sin(d.tilt);p.stageRoll=-d.tilt*.68;p.dx=balance;p.dz=1
  }
  bank(w,d,team,4+Math.floor(d.carry*4));
  if(dir!==lean(d))for(const p of team)p.against=null;
  if(d.carry>=1)across(w,d,team)
 }
 function launch(w,d,team,driver){
  bank(w,d,team,9);
  if(d.flight==null){
   if(!d.open)steer(w,d,driver);
   driver.dx=d.aim;driver.dz=-1;
   if(!d.open)return;
   bank(w,d,team,10);
   if(!team.some(p=>p.signal!=null))return;
   d.flight=w.t;bank(w,d,team,11)
  }
  for(const p of team){
   const u=unit((w.t-d.flight-(head(d,p)?.52:0))/.94);
   const h=4*u*(1-u),z=2.08+stride(d,p);
   p.stageY=.08+1.53*h;p.stageRoll=h*(head(d,p)?-.46:.56);
   const x=home(d,p)+h*d.aim*.127*d.width;
   fix(p,x,z-(z+goal)*u)
  }
  if(w.t-d.flight>=1.46)across(w,d,team)
 }
 const pullWindow=team=>team.length>2?1.38:1.14;
 function finale(w,d,team){
  if(!d.open){
   for(const p of team){
    const dock=-1.25-stride(d,p);
    if(p.z>=dock-.08||helped(w,d,p))p.docked=true;
    if(p.docked){fix(p,home(d,p),dock);p.stageY=.18}
   }
   if(team.some(p=>p.docked))bank(w,d,team,13);
   d.together=team.every(p=>p.docked);
   if(!d.together)return;
   bank(w,d,team,14);
   const window=pullWindow(team);
   for(const p of team)if(p.signal!=null&&w.t-p.signal>window){p.signal=null;F.say(w,p,'Again!',.26)}
   const lit=team.filter(p=>p.signal!=null);
   if(!lit.length||lit.length<team.length&&w.t-d.attempt<3.15)return;
   d.open=true;bank(w,d,team,15);
   // A tight call and response gives the whole crew a running start.
   // A solo tow or an unanswered pull still opens the normal gate.
   if(team.length>1&&lit.length===team.length&&
      max(...lit.map(p=>p.signal))-min(...lit.map(p=>p.signal))<=.48){
    d.linkAt=w.t
   }
   for(const p of team){
    p.docked=false;p.stageY=.04;p.wait=0;
    if(d.linkAt!=null){p.boost=.68;F.say(w,p,'Sync dash ↓',.65)}
    else F.say(w,p,'Run ↓',.44)
   }
  }
  for(const p of team)run(w,d,p,goal);
  if(team.every(p=>p.across))across(w,d,team)
 }
 function race(w,d,team){
  if(d.finish!=null)return;
  if(d.turn!=null){
   if(w.t-d.turn>=.66){d.stage++;begin(w,d,team)}
   return
  }
  const driver=team.find(p=>head(d,p))||team[0];
  d.driver=driver.slot;
  let human=false;
  for(const p of team){
   const margin=min(.22,d.width*.12);
   p.x=clamp(p.x,d.x-d.width*.5+margin,d.x+d.width*.5-margin);
   if(w.at-p.press<760&&Math.hypot(p.mx,p.mz)>.16){
    p.lastMove=w.t;
    if(!p.auto)human=true
   }
  }
  if(human||team.every(p=>p.auto)||d.stage===2&&team.some(p=>p.started&&!p.auto))d.called??=w.t;
  if(d.called==null)return;
  if(d.stage===0)bridge(w,d,team,driver);
  else if(d.stage===1)raft(w,d,team);
  else if(d.stage===2)launch(w,d,team,driver);
  else finale(w,d,team)
 }
 // Bring in-flight rooms onto the revised course before a CPU reads
 // the direction. Keep their scores, partners and completed docks.
 function before(w){
  for(const d of w.play.pairs){
   if(d.side!=null||d.finish!=null||d.turn!=null)continue;
   const team=live(w,d);
   if(team.length)begin(w,d,team)
  }
 }
 function step(w){
  const q=w.play;
  if(q.finished)return;
  let all=true,active=false,home=false;
  for(const d of q.pairs){
   const team=live(w,d);
   if(!team.length)continue;
   race(w,d,team);
   if(d.finish!=null){home=true;continue}
   all=false;
   if(team.some(p=>!p.auto&&w.at-p.press<760&&Math.hypot(p.mx,p.mz)>.13))d.lastInput=w.t;
   if(d.turn!=null||d.ride!=null||d.flight!=null||w.t-(d.lastInput??d.at)<3||team.every(p=>p.auto))active=true
  }
  // A disconnected pair can stay in the room for a rejoin. Only
  // shorten the finish when every remaining human pair is idle.
  if(home&&!all&&!active){
   q.graceEnd??=w.t+3;
   if(w.t>=q.graceEnd)q.finished=true
  }else q.graceEnd=null;
  if(all){
   w.play.end??=w.t;
   if(w.t-w.play.end>=1.25)w.play.finished=true
  }
 }
 function result(score){
  return score>=16?(seconds-(score-16)/20).toFixed(2)+'s':score+' / 16'
 }
 function lesson(s){
  const pairs=s.pairs||s.world?.play?.pairs.map(d=>d.seats),k=pairs?.findIndex(js=>js.includes(s.me));
  const mates=k>=0?pairs[k].filter(i=>i!==s.me&&i>=0&&!s.people[i]?.left).map(i=>s.people[i]?.name?.slice(0,9)):[];
  return {label:mates.length?names[k]+' · '+mates.join(' & '):'Crew race',
   goal:'Race your crew through four docks!',
   how:'Follow your own arrow. Slide the bridge, lean together, swap to aim and fire, then pull together!',
   points:'Pull in sync for a burst of speed. 4 marks per dock. Fastest crew wins!'}
 }
 function action(w,i){
  const p=w?.b[i],d=p&&crew(w,p);
  if(!d)return 'Help';
  const q=cue(w,i);
  if(q.tap&&q.vector[1])return 'Dash';
  if(q.vector[0]&&q.vector[0]*stick(w,p)>.25)return p.boost||p.wait>.1?'Hold '+sideways(q.vector[0]):'Boost';
  if(q.vector[0])return 'Stick '+sideways(q.vector[0]);
  return q.label
 }
 function banner(w){
  if(w.play.graceEnd!=null)return 'Move to keep racing · '+max(0,Math.ceil(w.play.graceEnd-w.t))+'s';
  const lanes=w.play.pairs,done=lanes.filter(d=>d.finish!=null);
  if(done.length){
   const win=done.reduce((a,b)=>a.finish<=b.finish?a:b);
   return names[lanes.indexOf(win)]+' · '+win.finish.toFixed(2)+'s · '+done.length+'/'+lanes.length+' home'
  }
  const best=lanes.reduce((a,d)=>max(a,d.stage),0);
  if(lanes.some(d=>d.stage<best))return 'Follow your arrow · '+best+'/4 cleared';
  return ['1/4 · Slide the bridge','2/4 · Lean together','3/4 · Aim and fire','4/4 · Pull together'][best]
 }
 function hint(w,i){
  const p=w.b[i],d=p&&crew(w,p);
  if(!d)return 'Follow your player number!';
  return names[p.pair]+' · '+cue(w,i).tip
 }
 F.add(50,{title:'Buddy Breakdown',kind:'solo',seconds,
  short:'Slide a bridge, balance a raft and fire a friend across the water!',
  live:n=>n>=16?result(n):n+'/16',
  init,before,step,speed,skill,bot,result,lesson,hint,action,banner,cue,hud,art,fallback});
 const ink=0x201849,water=0x0c99cb,cream=0xfff8da,gold=0xffc31d,red=0xff3958,mint=0x58ffae;
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 // The TV shows all roles. Each player sees only their own instruction.
 function hud(w,me,{ctx:c,project}){
  c.save();c.textAlign='center';c.textBaseline='middle';
  for(const [k,d] of w.play.pairs.entries()){
   if(me>=0&&w.b[me]?.pair!==k)continue;
   const [x,y,u]=project(d.x,-3.75,.61);
   const handoff=d.turn!=null||d.finish==null&&(w.visualT??w.t)-d.at<1.3;
   // Each phone gets exactly one instruction. TV keeps the full set,
   // including a timer for each crew handing off to the next dock.
   const team=d.seats.filter(i=>!w.b[i].left&&(me<0||me===i));
   const width=me<0?(d.width-.08)*u:min((c.canvas?.width||9999)-4,handoff?max(112,3.7*u):min(4*u,max(82,d.width*u)));
   const height=handoff?(me<0?.44:.50):me<0?.39:.36;
   const h=clamp((team.length===3?Math.min(height,.36):height)*u,handoff?17:14,38);
   const center=max(y,(team.length-.5)*h+2);
   for(const [j,i] of team.entries()){
    const q=cue(w,i),a=clamp(x,width*.5+2,(c.canvas?.width||9999)-width*.5-2);
    const b=center-(team.length-j-1)*h;
    const [dx,dz]=q.vector,p=w.b[i],canTap=q.tap&&!dz;
    const alignment=w.at-p.press<760?dx*p.mx+dz*p.mz:0;
    const highlight=handoff&&(me===i||me<0);
    const panel=canTap?mint:highlight?(d.turn!=null?0x73f4fc:gold):alignment<-.25?0x95284a:alignment>.25?0x125461:ink;
    const left=a-width*.5,top=b-h*.48;
    c.fillStyle=hex(panel);
    if(c.roundRect){
     c.beginPath();c.roundRect(left,top,width,h*.96,h*.19);c.fill()
    }else c.fillRect(left,top,width,h*.96);
    c.fillStyle=hex(colors[k]);c.fillRect(left+h*.065,top+h*.1,.12*h,h*.76);
    c.font='900 '+h*(d.turn!=null?.68:.75)+'px system-ui';
    c.fillStyle=canTap||highlight?hex(ink):hex(cream);
    const who=i===me?(d.turn!=null?'NEXT':'YOU'):'P'+(i+1);
    if(d.turn!=null){
     const k=unit(((w.visualT??w.t)-d.turn)/.66);
     c.fillStyle=hex(ink);c.fillRect(left+.23*h,b+.336*h,(width-.39*h)*k,.088*h);
    }
    c.fillText(who+' '+q.label,a+.074*h,b,width-.33*h);
    // A synchronized timer lets the last player see exactly how long
    // a lit switch will stay down. A filled meter is a fresh press.
    if(d.stage===3&&d.together&&!d.open){
     const mates=live(w,d),first=mates.filter(v=>v.signal!=null).map(v=>v.signal);
     const quick=first.length===0?1:unit(1-((w.visualT??w.t)-min(...first))/.48);
     c.fillStyle=hex(gold);c.fillRect(left+.22*h,b-h*.45,(width-.4*h)*quick,h*.084)
    }
    if(p.signal!=null&&d.stage===3&&!d.open){
     const level=unit(1-((w.visualT??w.t)-p.signal)/pullWindow(live(w,d)));
     c.fillStyle=hex(gold);c.fillRect(left+.22*h,b+h*.34,(width-.4*h)*level,h*.099)
    }
   }
  }
  c.restore()
 }
 function course(w,me,t,{box,disk,light,bead,shade,still}){
  const phase=still?0:t*5;
  const chevron=(x,z,go,r,c,y=.117)=>{
   for(const a of [-1,1])light(c,x+a*.119*r,y,z,.346*r,.019,.105*r,go*a*.70)
  };
  const flatArrow=(x,z,dir,r,c,y=.27)=>{
   light(c,x,y,z,r*.52,.05,.09);
   for(const a of [-1,1])light(c,x+.22*r*dir,y,z+a*.102*r,.29*r,.05,.083,dir*a*.73)
  };
  w.play.pairs.forEach((d,k)=>{
   const color=colors[k],team=live(w,d),x=d.x,width=d.width-.083,half=width*.5;
   const scale=min(1.2,width*.54),stage=d.stage,local=me>=0&&w.b[me]?.pair===k;
   const go=sign(d),ready=d.open||d.finish!=null;
   const glow=(sin(phase)+1)*.5;
   const deck=(z,h)=>{
    box(0x203564,x,.026,z,width,.05,h);
    const count=Math.ceil(h/.68),dz=h/count;
    for(let j=0;j<count;j++){
     const c=local?(j%2?0x6264bd:0x6c6dc8):(j%2?0x444792:0x484d9d);
     box(c,x,.06,z+(j-(count-1)*.5)*dz,width-.14,.049,dz-.03)
    }
    for(const side of [-1,1]){
     const wall=x+side*(half-.06);
     box(ink,wall,.081,z,.141,.16,h);
     light(color,wall,.166,z,.093,.04,h);
     if(local)light(0xffffff,wall-side*.082,.1,z,.046,.012,h)
    }
   };
   if(stage!==3){
    deck(-2.76,2);deck(2.76,2);
    for(let j=-1;j<=1;j++)for(let row=0;row<4;row++){
     const px=x+(j*.31+.05*sin(row+phase*.5))*width;
     const pz=-1.38+.81*row+.09*cos(j+phase*.38);
     box(0x58dfed,px,.02,pz,.16*width,.026,.066);
     bead(cream,px+.12,.044,pz+.04,.044)
    }
   }else deck(0,7.54);
   // Four lamps on the start end count the completed crossings.
   for(let j=0;j<4;j++){
    const a=x+(j-1.5)*width*.19;
    disk(ink,a,.109,-3.43*go,.145,.043,.145);
    disk(j<stage||d.finish!=null?mint:j===stage?gold:0x4a487d,a,.143,-3.43*go,.11,.03,.11)
   }
   // Checker stripe and paired wind socks at the finish.
   for(let row=0;row<2;row++)for(let j=0;j<8;j++)
    light((row+j)%2?cream:ink,x+(j-3.5)*(width-.21)/8,.102,go*(2.81+.19*row),(width-.21)/8,.016,.19);
   for(const side of [-1,1]){
    const peg=x+side*(half-.12);
    box(cream,peg,.37,3.15*go,.06,.5,.06);
    bead(gold,peg,.652,3.15*go,.082);
    light(color,peg-side*.14,.5,3.15*go,.28,.24,.06);
    if(d.finish!=null||d.turn!=null)for(let j=0;j<6;j++){
     const a=(j+1)*3.07+k+.33*phase;
     bead(j%2?color:gold,peg-side*width*(.22+.17*cos(a)),.83+.46*sin(a),go*(2.84+.49*cos(a)),.068,.09,.06)
    }
   }
   if(d.finish!=null)return;
   if(stage===0){
    // Two independent sliding spans. The outer brass runners lock to
    // matching marks on shore. Movement is constrained to this lane.
    for(let j=0;j<2;j++){
     const locked=d.open||d.spans>j,active=d.spans===j&&!locked;
     const dir=d.side*(j?-1:1),offset=locked?0:dir*.102*width*(active?1-dir*d.aim:1);
     const z=.91-1.82*j,bx=x-offset,len=width*(locked?.84:.56);
     for(let m=0;m<5;m++){
      const pz=z+(m-2)*.36;
      box(m%2?0x994a39:0xbe6952,bx,.17,pz,len,.145,.34);
      for(const a of [-1,1])disk(cream,bx+a*len*.424,.25,pz,.044,.02,.044)
     }
     const tone=locked?mint:active?gold:red;
     for(const a of [-1,1])light(tone,bx+a*len*.49,.27,z,.067,.066,1.8);
     if(locked)chevron(bx,z,-1,scale,mint,.28);
     else if(active)flatArrow(bx,z,dir,scale*1.11,gold,.32)
    }
    const pilot=team.find(p=>head(d,p));
    if(pilot&&d.ride==null){
     const a=home(d,pilot);
     box(ink,a,.22,2.01,width*.34,.17,.29);
     for(const side of [-1,1]){
      const target=side===d.side*(d.spans?-1:1);
      light(target&&!d.open?gold:ink,a+width*.118*side,.32,2.01,.098,.033,.255)
     }
     light(mint,a+width*.118*d.aim,.35,2.01,.162,.062,.25)
    }
   }else if(stage===1){
    // Roll the raft about its center, including the two buoyant rails.
    const z=-2.55+5.1*d.carry,roll=-d.tilt;
    const plank=(c,offset,dz,sx,sy,sz,h=0)=>{
     box(c,x+offset*cos(roll),.35+offset*sin(roll)+h,z+dz,sx,sy,sz,0,roll)
    };
    for(let j=-2;j<=2;j++)plank(j%2?0xffb746:0xff8533,0,j*.32,width*.84,.138,.308);
    for(const a of [-1,1]){
     plank(ink,a*width*.4,0,.153,.266,1.73);
     plank(color,a*width*.4,0,.165,.11,1.68,.139);
     const px=x+a*width*.4;
     for(let j=0;j<4;j++)bead(cream,px+j*.022,.097,z-.51-.064*j+.08*sin(j+phase),.046,.04,.083)
    }
    const dir=lean(d);
    for(const n of [1,2,3]){
     const mark=-2.55+n*1.7;
     for(const a of [-1,1]){
      const pos=x+a*width*.44;
      disk(ink,pos,.15,mark,.12,.12,.12);
      bead(d.carry>=n/3?mint:gold,pos,.26,mark,.092)
     }
    }
    // Each rider's rail reacts to their own steering immediately,
    // even when a teammate cancels out the movement of the raft.
    for(const p of team){
     const side=stick(w,p)*dir;
     const px=home(d,p),pz=z+(z>1?-.68:.68);
     const y=.49+(px-x)*sin(roll),r=min(.155,width*.071);
     disk(ink,px,y,pz,r+.048,.04,r+.048);
     disk(side>.25?mint:side<-.25?red:gold,px,y+.04,pz,r,.04,r)
    }
    flatArrow(x,z>1?z-1.23:z+1.23,dir,scale*1.36,abs(d.tilt)<.115?mint:gold,.36)
   }else if(stage===2){
    // A barrel tracks the joystick and fires toward the floating target.
    const tx=x+d.side*.267*width,dx=d.aim*.267*width;
    disk(ink,tx,.14,-2.22,.51,.096,.51);
    disk(ready?mint:gold,tx,.203,-2.22,.443,.088,.443);
    disk(cream,tx,.258,-2.22,.30,.04,.30);
    disk(red,tx,.294,-2.22,.195,.043,.195);
    const recoil=d.flight==null||still?0:.22*unit(1-(w.t-d.flight)/.32);
    const rad=Math.atan2(dx,3.95);
    const body=(c,z,h,size,len)=>{
     const offset=(1.86-z-recoil);
     box(c,x+sin(rad)*offset,h,1.86-offset*cos(rad),size,size,len,-rad)
    };
    box(color,x,.27,1.81,width*.68,.314,.55);
    body(ink,1.38,.433,.52,1.18);
    body(ready?mint:gold,.845,.437,.63,.21);
    body(0x332255,.736,.437,.493,.062);
    if(d.flight==null){
     for(let j=0;j<8;j++){
      const a=.32+.082*j;
      bead(ready?mint:cream,x+dx*a,.38+.5*sin(a*PI),1.86-a*4.08,.07)
     }
     if(!d.open)flatArrow(x,-.96,d.side,scale*1.1,gold)
    }else{
     const a=unit((w.t-d.flight)/.39);
     for(let j=0;j<7;j++){
      const arc=j*2*PI/7;
      bead(j%2?gold:cream,x+dx*.32+.54*a*cos(arc),.39+.6*a,.69+.5*a*sin(arc),.18*(1-a)+.01)
     }
    }
   }else{
    // The arm splits in two at the exact instant the lane can pass.
    for(const side of [-1,1]){
     const post=x+side*(half-.158),c=ready?mint:red;
     disk(ink,post,.38,0,.153,.57,.153);
     disk(color,post,.43,0,.157,.32,.157);
     disk(cream,post,.72,0,.16,.092,.16);
     bead(c,post,.807,0,.134,.102,.134);
     if(!ready){
      const len=half-.17;
      box(ink,x+side*half*.51,.383,0,len,.292,.202);
      light(red,x+side*half*.51,.421,0,len,.20,.225);
      for(let j=0;j<3;j++)light(cream,x+side*(.07+len*(j+.5)/3),.453,0,len*.143,.22,.235,-.38)
     }else{
      box(cream,post,.354,go*.36,.134,.176,.725);
      light(mint,post,.43,go*.37,.14,.07,.73)
     }
    }
    const synced=d.linkAt!=null&&w.t-d.linkAt<.68;
    if(synced){
     const k=still?.55:unit((t-d.linkAt)/.68);
     for(let side of [-1,1])for(let j=0;j<5;j++){
      const f=unit((k-j*.055)/.78);
      light(j%2?mint:gold,x+side*(half-.20-j*.027),.178+.28*sin(PI*f),-1.25+4.10*f,.079,.049,.24)
     }
    }
    chevron(x,1.01*go,go,scale,synced?gold:ready?mint:cream);
    chevron(x,1.82*go,go,scale,ready?mint:cream);
    if(!d.open)for(const p of team){
     const px=home(d,p),z=-1.25-stride(d,p),r=min(.43,width*.132);
     disk(ink,px,.12,z,r+.042,.065,r+.042);
     disk(p.signal!=null?mint:d.together?gold:cream,px,.155,z,r,.075,r);
     if(d.together)bead(p.signal!=null?mint:gold,px,.56,z+.55,.135+.042*glow)
    }
   }
   for(const p of team)if(!p.across&&p.stageY<.13)shade(p.x,.104,p.z,.37*p.stageScale,.26*p.stageScale)
  })
 }
 // Instancing keeps the draw count independent of the number of crews.
 function art(root,A){
  const {T,mat,deck}=A,cues=F.stageCues(root,A,50,224);
  deck(root,water,0x24206d,0x51f3fa);
  const part=new T.Object3D(),tint=new T.Color(),batches=[];
  function layer(name,geometry,n,shine){
   const m=new T.InstancedMesh(geometry,mat(0xffffff,shine),n);
   m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   batches.push(m);root.add(m);
   return (c,x,y,z,sx,sy,sz,angle=0,roll=0)=>{
    part.position.set(x,y,z);part.rotation.set(0,angle,roll);part.scale.set(sx,sy,sz);part.updateMatrix();
    m.setMatrixAt(m.count,part.matrix);m.setColorAt(m.count++,tint.setHex(c))
   }
  }
  const cube=new T.BoxGeometry(1,1,1);
  const shapes={box:layer('buddy.docks',cube,440,0),light:layer('buddy.flags',cube,440,-1),
   disk:layer('buddy.switches',new T.CylinderGeometry(1,1,1,16),270,1),
   shade:cues.shadow,bead:cues.bead,still:cues.reduced};
  return (w,t,me)=>{
   cues.begin();
   for(const m of batches)m.count=0;
   course(w,me,w.visualT??w.t,shapes);
   cues.finish();
   for(const m of batches){
    m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 function fallback(ctx,w,project,me){
  const [x,y,u]=project(0,0);
  ctx.save();
  ctx.translate(x,y);ctx.scale(u,u*.86);
  ctx.fillStyle=hex(water);ctx.fillRect(-5.13,-3.98,10.26,7.96);
  function box(c,x,h,z,sx,sy,sz,a,roll){
   ctx.fillStyle=hex(c);
   if(a||roll){
    ctx.save();ctx.translate(x,z-.38*h);ctx.rotate(roll?-.48*roll:-a);
    ctx.fillRect(-sx/2,-sz/2,sx,sz);ctx.restore()
   }else ctx.fillRect(x-sx/2,z-.38*h-sz/2,sx,sz)
  }
  function disk(c,x,h,z,rx,ry=rx,rz=rx){
   ctx.fillStyle=hex(c);ctx.beginPath();ctx.ellipse(x,z-.38*h,rx,rz,0,0,2*PI);ctx.fill()
  }
  course(w,me,w.visualT??w.t,{box,disk,light:box,bead:disk,shade:()=>{},still:true});
  ctx.restore()
 }
})();
