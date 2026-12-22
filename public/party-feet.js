// Two Left Feet • race a friend in a pair of enormous sneakers.
// The room owns steps, even if partners' packets arrive in different frames.
// All times below are integer milliseconds on the simulation clock.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,rand}=F,{sin,cos,PI}=Math;
 const heats=[
  {start:0,end:8000,steps:7,doubles:[1],wet:[4],sync:550},
  {start:9000,end:18000,steps:9,doubles:[2,3],wet:[3,7],sync:450},
  {start:19000,end:30000,steps:11,doubles:[4,5],wet:[3,6,9],sync:400}
 ];
 const clock=w=>w.at-w.born;
 const race=w=>heats[w.play.heat];
 const team=(w,i)=>w.play.pairs[w.b[i]?.pair];
 // A shared sequence per heat. Keep the feet balanced, never ask for
 // three identical taps and mix in more doubles as the track speeds up.
 const patterns=heats.map(({steps,doubles},h)=>{
  const rows=[];
  for(let mask=0;mask<2**steps;mask++){
   const bits=mask.toString(2).padStart(steps,'0');
   if(/000|111/.test(bits))continue;
   if(h===0?!bits.startsWith('010'):/01010|10101/.test(bits))continue;
   const count=(bits.match(/00|11/g)||[]).length;
   if(!doubles.includes(count))continue;
   const row=Array.from(bits,b=>b==='0'?-1:1);
   if(Math.abs(row.reduce((a,b)=>a+b))===1)rows.push(row)
  }
  return rows
 });
 function next(w,d,offset=0){
  const index=d.steps+offset;
  if(index<0||index>=race(w).steps)return 0;
  // Rooms already in progress before the update finish their current heat.
  return w.play.pattern?.[index]??(index%2?1:-1)
 }
 function preview(w,i,offset=1){
  const d=team(w,i);
  return !d||d.done||w.play.pause||!alive(w,i)?0:next(w,d,offset)
 }
 const name=(w,d)=>next(w,d)<0?'LEFT':'RIGHT';
 const wet=(w,d)=>race(w).wet.includes(d.steps+1);
 const alive=(w,i)=>!!w.b[i]&&!w.b[i].left;
 const partner=(w,i)=>{
  const mate=team(w,i)?.seats.find(j=>j!==i&&alive(w,j)&&!w.b[j].covered);
  return mate??-1
 };
 const width=n=>Math.min(3.12,9.72/n);
 const center=(n,k)=>(k-(n-1)*.5)*width(n);
 const scale=n=>Math.min(1.46,width(n)*.59);
 const track=(step,count)=>-2.56+5.19*step/count;
 const secs=ms=>Math.ceil(ms/1000);
 function prompt(w,i,t){
  if(!w?.play||!alive(w,i))return 0;
  t??=clock(w);
  const d=team(w,i);
  if(!d||d.done||w.play.pause||t>=race(w).end||d.open>t||w.b[i].retry>t||w.b[i].tap!=null)return 0;
  return next(w,d)
 }
 function begin(w,h){
  const a=w.play;
  const rows=patterns[h];
  a.pattern=rows[Math.floor(rand(w.seed+293*h+1739)*rows.length)].slice();
  a.heat=h;a.round=h+1;a.result=a.pause=false;a.first=null;
  for(const d of a.pairs){
   Object.assign(d,{open:heats[h].start,steps:0,helperAt:null,stride:null,done:false,won:false,leap:false,slip:false});
   for(const seat of d.seats){
    const p=w.b[seat];
    if(p)Object.assign(p,{tap:null,retry:0,footfall:null,hit:0,pose:0,wait:0,flash:'',flashUntil:0,tag:''})
   }
  }
 }
 function init(w,s){
  const order=w.b.map((_,i)=>i),pairs=w.play.pairs=[];
  w.pairPace=[];
  // Smaller rooms include CPU opponents at the back. Keep two friends
  // together. Rotate partners and the unpaired lane between larger races.
  if(order.length===4&&s?.people.length===4&&s.people.every(p=>!p.bot)){
   // Rotate through all three possible partnerships on successive races.
   const mate=1+(s.shoeRound||0);
   [order[1],order[mate]]=[order[mate],order[1]];
   s.shoeRound=mate%3
  }
  if(order.length===3||order.length>4)for(let j=order.length-1;j>0;j--){
   const r=Math.floor(rand(w.seed+79*j)*(j+1));
   [order[r],order[j]]=[order[j],order[r]]
  }
  for(let i=0;i<order.length;i+=2){
   const lane=pairs.length,seats=[order[i],order[i+1]??-1];
   pairs.push({seats,score:0});
   seats.forEach((id,side)=>{
    if(id>=0)Object.assign(w.b[id],{pair:lane,foot:side,started:false,joined:false})
   })
  }
  begin(w,0);pose(w)
 }
 function skill(w,p,i,pressed=clock(w)){
  // Clamp to the live step. No backdating across a puddle or a retry.
  const t=Math.max(team(w,i).open,p.retry,Math.min(clock(w),pressed)),side=prompt(w,i);
  p.wait=0;
  if(!side||!p.mx)return;
  if(Math.sign(p.mx)!==side){
   // A misstep never erases a friend's correctly queued foot.
   p.footfall={dir:Math.sign(p.mx),at:t,error:true};
   p.retry=t+450;p.hit=.9;
   F.say(w,p,'Oops!',.4);
   return
  }
  joinStep(p,side,t)
 }
 function joinStep(p,side,t){
  p.footfall={dir:side,at:t,error:false};
  p.tap=side;p.tapAt=t;p.joined=true;p.covered=false;
  p.flashUntil=0;p.tag=''
 }
 function latePress(w,p,i,side,pressed){
  const d=team(w,i),end=race(w).end;
  if(d.done||p.tap!=null||pressed<Math.max(d.open,p.retry)||pressed>=end||
     d.stride!=null&&d.stride+600>end)return false;
  p.started=true;
  if(side!==next(w,d)){p.footfall={dir:side,at:pressed,error:true};p.retry=pressed+450;return true}
  joinStep(p,side,pressed);
  resolve(w,d,end);
  return true
 }
 function bot(w,p,i){
  p.computer=true;
  const side=prompt(w,i);
  if(!side)return;
  const d=team(w,i),key=w.seed+71*i+331*d.steps+1103*w.play.heat;
  // Rivals warm up after the opener. Keep the second heat's pace on
  // the longer final pattern so beginners can still race a CPU pair.
  const lag=(i>=2?(w.play.heat?525:575):350)+Math.floor(7*rand(key+130))*50;
  if(clock(w)<d.open+lag)return;
  return [!p.retry&&rand(key+911)<.07?-side:side,0,true]
 }
 function resolve(w,d,t=clock(w)){
  const a=w.play,h=race(w);
  if(d.done||t<d.open)return;
  const runners=d.seats.filter(j=>alive(w,j)).map(j=>w.b[j]);
  const tapped=runners.filter(p=>p.tap!=null);
  if(!tapped.length)return;
  // A computer partner in practice cannot win on a user's behalf.
  if(tapped.length===1&&tapped[0].computer&&runners.some(p=>!p.computer))return;
  const taps=tapped.map(p=>p.tapAt);
  // A well-timed pair can outpace the helper. A missing or idle teammate
  // costs time, never the whole race. A fully idle pair stays on the line.
  const first=Math.min(...taps);
  const solo=runners.length===1||runners.some(p=>p.covered),assist=taps.length<2;
  // Sample once per stride. An extra tick accounts for the helper never
  // missing a cue completely. A returning partner can still beat this tap.
  // The room keeps the history. Clients need only the pending step time.
  if(assist&&solo&&d.helperAt==null){
   const pace=w.pairPace;
   const lag=pace?.[Math.floor(rand(w.seed+61*d.steps+345*a.heat)*pace.length)];
   d.helperAt=lag==null?first+150:d.open+lag+(wet(w,d)&&lag>=h.sync?100:50)
  }
  const auto=solo?d.helperAt:first+900;
  if(assist&&t<auto)return;
  if(d.stride!=null&&t-d.stride<600)return;
  const late=Math.abs((assist?auto:Math.max(...taps))-first)>h.sync;
  const puddle=wet(w,d);
  d.leap=puddle&&!late;d.slip=puddle&&late;
  if(!assist&&late)for(const p of tapped)if(p.tapAt>first&&p.footfall)p.footfall.late=true;
  // Keep only anonymous reaction times from completed human pairs.
  // Exclude idle seats and bots so a helper never trains the next one.
  if(!assist&&w.pairPace&&!runners.some(p=>p.computer)){
   w.pairPace.push(...taps.map(x=>Math.min(1350,x-d.open)));
   if(w.pairPace.length>48)w.pairPace.splice(0,w.pairPace.length-48)
  }
  // Credit both feet on the tick following the later touch. Basing the
  // next opening on receipt would accumulate the same delay on every step.
  const last=assist?Math.max(first+50,auto):Math.max(...taps)+50;
  const stride=Math.min(t,Math.max(d.stride==null?0:d.stride+600,
   50*Math.floor(last/50)));
  d.helperAt=null;
  d.stride=stride;d.steps++;
  d.open=stride+(d.slip?650:250-50*a.heat);
  d.done=d.steps===h.steps;
  if(d.done){
   a.first=Math.min(a.first??stride,stride);
   // If an earlier finisher's packet arrives last, reevaluate the shared
   // 150 ms window without double-awarding or changing past heats.
   for(const other of a.pairs)if(other.done&&other.won&&other.stride>a.first+150){
    other.won=false;other.score-=2;
    for(const j of other.seats)if(alive(w,j)&&w.b[j].joined){
     w.b[j].score=other.score;F.say(w,w.b[j],'Finish!',1.1)
    }
   }
   d.won=stride-a.first<=150
  }
  d.score+=1+(d.won?2:0);
  for(const p of runners){
   // The first missed cue has a long grace period. Auto Pal then
   // covers subsequent steps only until the partner taps again.
   p.covered=p.tap==null;
   p.tap=null;p.retry=0;
   if(p.joined)p.score=d.score;
   if(d.done){p.pose=1;F.say(w,p,d.won?'First! +2':'Finish!',1.1)}
   else if(d.slip){p.hit=.94;F.say(w,p,'Splash!',.6)}
   else if(d.leap)F.say(w,p,'Hop!',.48)
  }
 }
 // Both the shoe meshes and their riders use this same motion curve.
 function stride(w,d,t){
  const h=race(w);
  const u=d.stride===null?1:clamp((t-d.stride)/440,0,1);
  const v=sin(PI*u),side=next(w,d,-1)||-1;
  const z=track(d.steps-1+u*u*(3-2*u),h.steps);
  return {z,v,side,hop:v*(d.leap?.42:d.slip?.04:.08)}
 }
 function pose(w){
  const a=w.play,n=a.pairs.length,s=scale(n),t=clock(w);
  a.pairs.forEach((d,k)=>{
   const f=stride(w,d,t);
   for(const i of d.seats){
    if(!alive(w,i))continue;
    const p=w.b[i],sign=p.foot?1:-1,on=f.side===sign;
    const trip=clamp((p.retry-t)/450,0,1);
    p.x=center(n,k)+sign*.391*s;
    p.z=f.z+f.v*(on?.15:-.11)-.18;
    p.stageY=.27+f.hop+(on?.13*f.v:0);
    p.stageScale=n>=5?.86:n===4?.96:1.07;
    p.stageRoll=sign*(.58*sin(PI*trip)-.08*(p.tap!=null))-.18*f.side*f.v;
    p.stagePitch=f.v*(d.slip?.80:-.18);
    p.vx=p.vz=p.dx=0;p.dz=1
   }
  })
 }
 function before(w){
  const a=w.play,t=clock(w);
  if(a.heat<heats.length-1&&t>=heats[a.heat+1].start)begin(w,a.heat+1)
 }
 function step(w){
  const a=w.play,t=clock(w);
  if(!a.pause){
   for(const d of a.pairs)resolve(w,d);
   if(t>=race(w).end)a.result=a.pause=true
  }
  pose(w)
 }
 function hint(w,i){
  const a=w.play,d=team(w,i),h=race(w),t=clock(w);
  if(a.pause)return a.heat===2?'Finish!':'New pattern · Watch the glow!';
  if(!d)return 'Big arrow now · Small arrow next';
  const p=w.b[i];
  if(d.done)return d.won?'First over the line! +2':'Finished · Cheer them on!';
  if(p.retry>t)return 'Oops! Try '+name(w,d)+' again';
  if(d.slip&&t<d.open)return 'Splash! Tap together to hop';
  if(p.tap!=null)return 'Got it! Waiting for your pal';
  return (wet(w,d)?'Hop! Both tap ':'Both tap ')+name(w,d)+(next(w,d)===next(w,d,-1)?' again!':'')+' · '+d.steps+'/'+h.steps
 }
 function banner(w){
  const a=w.play;
  if(a.pause)return a.heat===2?'Finish!':'Ready for heat '+(a.heat+2)+'?';
  return 'Heat '+(a.heat+1)+'/3 · '+secs(race(w).end-clock(w))+'s'
 }
 function lesson(s){
  const j=s.world?partner(s.world,s.me):s.pairs?.find(pair=>pair.includes(s.me))?.find(i=>i!==s.me);
  return {label:s.me<0||j==null?'Pairs race':j<0||s.people[j]?.left?'With Auto Pal':'With '+s.people[j].name,
   goal:'Race in one pair of shoes!',
   how:'Both tap the lit side. Watch for repeats! Tap together to hop puddles.',
   points:'Each step +1. First pair across +2. Three heats.'}
 }
 F.add(41,{title:'Two Left Feet',kind:'solo',seconds:31,action:'Step',
  short:'Both tap the lit side, even if it repeats. Match your timing to hop puddles!',
  lesson,init,before,step,skill,latePress,prompt,preview,partner,bot,hint,banner,art,fallback,hud,
  inputKey:(w,i)=>w.play.heat*100+(team(w,i)?.steps||0),
  speed:()=>0,ready:(w,p,i)=>!!prompt(w,i)&&Math.abs(p.mx)>.1
 });
 // A candy-coloured athletics meet on the boardwalk. Bake each rigid toy
 // separately so the laces, rubber soles, tongue and gleams move as one.
 const paints=[0x1685ff,0xff407f],stripe=[0x2353aa,0x5d43bb],gold=0xffd332,cream=0xfffbdf,
  ink=0x261955,sky=0x62faff;
 function sneaker(parent,A,side){
  const {group,box,oval,fuse}=A,c=paints[side],sign=side?1:-1;
  const foot=group(parent);
  oval(foot,ink,0,.084,.12,.376,.072,.75);
  oval(foot,cream,0,.134,.122,.371,.108,.748);
  oval(foot,c,0,.194,.107,.352,.154,.722);
  oval(foot,c,0,.235,-.22,.361,.172,.387);
  oval(foot,ink,0,.327,-.246,.302,.085,.286);
  oval(foot,c,0,.234,.452,.346,.171,.364);
  oval(foot,cream,0,.205,.611,.309,.137,.248);
  oval(foot,cream,-.1,.385,.46,.105,.019,.041);
  for(let j=0;j<3;j++){
   const z=.139+j*.103;
   box(foot,cream,0,.37+.015*j,z,.357,.054,.063).rotation.y=sign*(.21-j*.13)
  }
  for(const s of [-1,1]){
   box(foot,gold,s*.32,.218,.095,.04,.133,.223).rotation.x=-.4;
   oval(foot,cream,s*.15,.378,.08,.118,.041,.082).rotation.y=s*.57
  }
  fuse(foot,'feetSneaker'+side);return foot
 }
 // An unmatched player gets a cheerful wind-up bird in the other shoe.
 function pal(parent,A){
  const {group,oval,box,fuse}=A,bird=group(parent);
  oval(bird,gold,0,.235,0,.307,.307,.278);
  oval(bird,cream,0,.17,.141,.21,.2,.135);
  oval(bird,gold,0,.467,0,.301,.26,.297);
  oval(bird,0xff7632,0,.42,.28,.114,.04,.106);
  for(const sign of [-1,1]){
   oval(bird,ink,sign*.114,.5,.251,.034,.057,.034);
   oval(bird,0xff9b70,sign*.191,.432,.219,.063,.033,.035);
   oval(bird,gold,.279*sign,.245,.027,.113,.164,.113).rotation.z=sign*-.61
  }
  oval(bird,0x36ccbf,0,.695,-.058,.221,.125,.203);
  box(bird,0x44ffe2,0,.69,.142,.34,.038,.242);
  fuse(bird,'feetPal');return bird
 }
 function art(root,A){
  const {group,oval,box,mat,fuse,deck}=A;
  deck(root,0x19bda8,0x312870,0xffbd38);
  const board=group(root);
  // Raised ribbon rails with wind socks and checked flags at the line.
  for(const s of [-1,1]){
   box(board,0x134c91,4.98*s,.048,0,.175,.121,7.3);
   for(let j=0;j<11;j++){
    box(board,j%2?gold:cream,s*4.98,.13,-3.28+.656*j,.19,.11,.64);
    const x=s*(4.89-.08*(j%3));
    oval(board,0x37e9c8,x,.043,-3.3+.629*j,.11,.064,.09)
   }
   for(const z of [-3.23,3.23]){
    const x=s*4.925;
    box(board,cream,x,.56,z,.066,1.06,.068);
    oval(board,gold,x,1.117,z,.09,.09,.09);
    for(let j=0;j<8;j++){
     const b=j%4,r=j>>2;
     box(board,z>0?(j+r)%2?ink:cream:r?sky:cream,x+s*(.078+.135*b),.944-.145*r,z+.05*sin(b*1.4),.14,.15,.055)
    }
   }
  }
  fuse(board,'feetStadium');
  const line=group(root);
  box(line,gold,0,.053,3.19,1,.049,.52);
  for(let j=0;j<84;j++){
   const col=j%42,row=j>=42?1:0;
   box(line,(row+j)%2?ink:cream,(col-20.5)/42,.085,3.08+.217*row,.024,.03,.218)
  }
  fuse(line,'feetChecks');
  const dark=mat(ink,-1),light=mat(cream,-1),yellow=mat(gold,-1);
  const cues=F.stageCues(root,A,41,72);
  const rows=Array.from({length:6},(_,k)=>{
   const row=group(root),strip=group(row);
   box(strip,stripe[k%2],0,.027,0,.992,.048,7.53);
   box(strip,k%2?0x714dd3:0x286ed2,0,.048,-.23,.85,.015,6.37);
   for(const x of [-.45,.45]){
    for(let j=0;j<9;j++)box(strip,0xace5ff,x,.062,-2.83+j*.677,.023,.015,.274);
    for(let j=0;j<3;j++)box(strip,0x8dcbff,x*.56,.063,-2.8+j*2.46,.14,.016,.055).rotation.y=x>0?.42:-.42
   }
   box(strip,cream,0,.062,-3.11,.97,.018,.075);
   fuse(strip,'feetStrip'+k%2);
   const curb=[-1,1].map(s=>box(row,light,s,.068,-.12,.064,.053,6.98));
   const pools=Array.from({length:3},()=>{
    const pool=group(row);
    oval(pool,0x112867,0,.081,.026,.423,.055,.326);
    oval(pool,0x18dee8,0,.105,0,.406,.04,.303);
    for(const sign of [-1,1]){
     oval(pool,0x11e5ef,sign*.253,.111,sign*.107,.199,.035,.143);
     oval(pool,0xc2fff6,sign*.219,.148,sign*.142,.106,.013,.027);
     oval(pool,0xf6ffdb,sign*.351,.142,sign*.093,.025,.016,.023);
     oval(pool,0x59fff0,sign*.08,.143,-.17,.078,.015,.036)
    }
    fuse(pool,'feetSplashPad');
    return pool
   });
   const rig=group(row),bar=group(rig);
   box(bar,ink,0,.215,-.22,1.01,.184,.21);
   box(bar,cream,0,.294,-.22,.98,.064,.166);
   box(bar,gold,0,.34,-.21,.23,.062,.2);
   fuse(bar,'feetBuckle');
   const shoes=[0,1].map(j=>{
    const boot=sneaker(rig,A,j);
    // Shared eye-catching cuff and a light above the toe for each foot.
    const lamp=oval(rig,light,0,.146,.68,.29,.033,.17);
    return {boot,lamp}
   });
   const helper=pal(rig,A);
   const cheer=group(row);
   for(let j=0;j<12;j++){
    const p=PI*2*j/12;
    box(cheer,[sky,gold,0xff4e96,cream][j%4],.64*sin(p),.48+.42*cos(p),.47*cos(p),.075,.119,.064).rotation.z=p
   }
   fuse(cheer,'feetConfetti');
   return {row,strip,curb,pools,rig,shoes,helper,cheer}
  });
  return (w,t,me)=>{
   const a=w.play,n=a.pairs.length,s=scale(n),lane=width(n),h=race(w);
   cues.begin();
   line.scale.x=lane*n;
   for(let k=0;k<rows.length;k++){
    const {row,strip,curb,pools,rig,shoes,helper,cheer}=rows[k],d=a.pairs[k];
    row.visible=!!d;
    if(!d)continue;
    row.position.x=center(n,k);strip.scale.x=lane;
    for(let j=0;j<curb.length;j++){
     curb[j].position.x=(j-.5)*(lane-.071);
     curb[j].material=w.b[me]?.pair===k?yellow:dark
    }
    for(let j=0;j<pools.length;j++){
     const pool=pools[j],where=h.wet[j];
     pool.visible=!!where;
     if(!where)continue;
     pool.position.z=track(where-.42,h.steps)+.14;
     pool.scale.set(lane,1,1+.08*sin(t*7+j))
    }
    const f=stride(w,d,1000*(w.visualT??w.t));
    rig.position.set(0,.062+f.hop,f.z);rig.scale.set(s,1,1);
    rig.visible=d.seats.some(i=>alive(w,i));
    helper.visible=false;
    for(let side=0;side<2;side++){
     const {boot,lamp}=shoes[side],sign=side?1:-1;
     const on=f.side===sign,glow=!d.done&&!a.pause&&next(w,d)===sign;
     const x=sign*.391,y=on?.13*f.v:0,z=f.v*(on?.15:-.11);
     boot.position.set(x,y,z);
     if(rig.visible){
      const cast=1-.62*(f.hop+y);
      cues.shadow(row.position.x+x*s,.157,f.z+z+.03,.375*s*cast,.64*cast);
      // Highlight the next puddle, only while it is the pair’s next
      // obstacle. The glowing toe shows which foot to tap next.
      if(glow&&wet(w,d)){
       const dz=track(d.steps+.58,h.steps)+.14;
       for(let k of [-1,1])cues.bead(0xe1ffff,row.position.x+lane*.37*k,.19,dz,
        .049,.049,.18+.068*cos(7*t))
      }
     }
     boot.rotation.set((d.slip?.38:on?-.24:.16)*f.v,sign*(.067+.074*f.v),-.06*f.side*f.v);
     lamp.visible=glow;
     lamp.position.set(x,y+.215,z+.67);
     lamp.material=sin(t*11)>0?yellow:light;
     if(!alive(w,d.seats[side])){
      helper.visible=true;helper.position.set(x,y+.283,z-.18);
      helper.rotation.set(-.47,0,.18*sin(t*7));
      helper.scale.x=1/s
     }
    }
    const age=(w.visualT??w.t)-d.stride/1000;
    // A failed hop throws water off both boots. Save the confetti
    // for a successful leap or finish so the audience can tell them apart.
    if(!cues.reduced&&rig.visible&&d.slip&&age>.07&&age<.65){
     const u=(age-.07)/.58;
     for(let j=0;j<8;j++){
      const sign=j%2?1:-1;
      const x=row.position.x+sign*s*(.42+.33*u);
      cues.bead(j%3?0x83fcff:0xffffff,x,.16+(.51+j*.07)*sin(PI*u),f.z+(j%4-1.5)*.27,
       .064,.071+.09*(1-u),.064)
     }
    }
    cheer.visible=!!(d.done||d.leap)&&age>=0&&age<.91;
    if(cheer.visible){
     cheer.position.set(0,.12+.78*sin(PI*age/.91),f.z+.12);
     cheer.rotation.y=t*3;
     cheer.scale.setScalar(.56+age*.85)
    }
   }
   cues.finish()
  }
 }
 function fallback(ctx,w,project,me){
  const a=w.play,n=a.pairs.length,h=race(w),s=scale(n),lane=width(n);
  ctx.save();
  for(const [k,d] of a.pairs.entries()){
   const x=center(n,k),[left,top,u]=project(x-.5*lane,-3.74),[right,bottom]=project(x+.5*lane,3.74);
   ctx.fillStyle=k%2?'#674ab9':'#2662bb';
   ctx.fillRect(left,top,right-left,bottom-top);
   ctx.lineWidth=2;ctx.strokeStyle=w.b[me]?.pair===k?'#ffed32':'#302155';
   ctx.strokeRect(left,top,right-left,bottom-top);
   for(const step of h.wet){
    const [cx,cy]=project(x,track(step-.42,h.steps)+.15);
    ctx.fillStyle='#48e4eb';ctx.beginPath();ctx.ellipse(cx,cy,.4*lane*u,.23*u,0,0,2*PI);ctx.fill()
   }
   const [,cy]=project(x,3.11);
   for(let j=0;j<16;j++){
    ctx.fillStyle=(j+(j>>3))%2?'#fffbef':'#230f49';
    ctx.fillRect(left+(j%8)*(right-left)/8,cy+(j>>3)*.17*u,(right-left)/8+.5,.17*u+.3)
   }
   const f=stride(w,d,clock(w));
   d.seats.forEach((i,j)=>{
    const sign=j?1:-1,[sx,sy]=project(x+sign*s*.39,f.z+.36);
    ctx.fillStyle=sign<0?'#278eff':'#ff3785';
    ctx.lineWidth=3;ctx.strokeStyle=!d.done&&next(w,d)===sign?'#ffdb2b':'#fffede';
    ctx.beginPath();ctx.ellipse(sx,sy,.343*u*s,.59*u,-.1*sign,0,2*PI);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';
    for(let m=0;m<3;m++)ctx.fillRect(sx-.15*u,sy+u*(.12*m+.073),.3*u,.055*u);
    if(!alive(w,i)){
     ctx.textAlign='center';ctx.font='bold '+(.63*u)+'px system-ui';ctx.fillText('🐥',sx,sy-.22*u)
    }
   })
  }
  ctx.restore()
 }
 // A lane's own signal travels ahead of the runners. It also works without
 // sound and on the TV where there are no phone buttons.
 function hud(w,me,{ctx,project}){
  const a=w.play,n=a.pairs.length,h=race(w);
  function arrow(x,y,dir,r,fill){
   ctx.beginPath();
   ctx.moveTo(x+dir*r,y);ctx.lineTo(x-dir*r*.06,y-r*.72);
   ctx.lineTo(x-dir*r*.06,y-.31*r);ctx.lineTo(x-dir*r,y-.31*r);
   ctx.lineTo(x-dir*r,y+.31*r);ctx.lineTo(x-dir*r*.06,y+.31*r);
   ctx.lineTo(x-dir*r*.06,y+r*.72);ctx.closePath();
   ctx.strokeStyle='#230b4d';ctx.lineWidth=Math.max(2,.30*r);ctx.stroke();
   ctx.fillStyle=fill;ctx.fill()
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  a.pairs.forEach((d,k)=>{
   if(!d.seats.some(i=>alive(w,i)))return;
   const self=w.b[me]?.pair===k;
   const x=center(n,k),[mx,my,u]=project(x,3.66,.05);
   const size=Math.max(11,Math.min(26,u*.34));
   ctx.font='900 '+size+'px system-ui';ctx.lineWidth=size*.29;
   ctx.strokeStyle='#27114a';ctx.fillStyle=self?'#fff047':'#fffefa';
   const steps=d.won?'★ +2':d.done?'✓':d.steps+'/'+h.steps;
   const lane=width(n)*u,stepWidth=lane*.394;
   ctx.strokeText(steps,mx,my,stepWidth);ctx.fillText(steps,mx,my,stepWidth);
   // Both feet have their own ready lamp. Keep each P number fixed
   // so a runner can see which half of the pair is still waiting.
   const cell=Math.min(lane*.245,size*2.3);
   const runners=d.seats.filter(i=>alive(w,i));
   runners.forEach((i,j)=>{
    const p=w.b[i],lit=p.tap!=null||d.done;
    const x=mx+(j?1:-1)*lane*.347,y=my;
    ctx.fillStyle=lit?'#57fac4':i===me?'#ffef65':'#231448';
    if(ctx.roundRect){
     ctx.beginPath();ctx.roundRect(x-cell*.5,y-.49*size,cell,.98*size,.25*size);ctx.fill()
    }else ctx.fillRect(x-cell*.5,y-.49*size,cell,.98*size);
    ctx.font='1000 '+size*.8+'px system-ui';ctx.fillStyle=lit||i===me?'#231448':'#fff';
    ctx.fillText('P'+(i+1),x,y,cell*.91);
    // A toe and heel make each partner's actual input visible apart
    // from the current arrow. Show late steps in amber, misses in red.
    const last=p.footfall;
    if(last&&clock(w)-last.at<740&&!d.done&&!a.pause){
     const r=Math.min(.32*cell,.59*size),cy=y-1.36*size;
     const tint=last.error?'#ff4a6d':last.late?'#ffb22d':'#72ffd6';
     ctx.fillStyle='#1c1544';
     ctx.beginPath();ctx.arc(x,cy,1.06*r,0,Math.PI*2);ctx.fill();
     ctx.fillStyle=tint;
     ctx.beginPath();ctx.ellipse(x+.29*r*last.dir,cy,.48*r,.51*r,0,0,Math.PI*2);ctx.fill();
     ctx.fillRect(x-(last.dir>0?.78:-.28)*r,cy-.32*r,.50*r,.64*r);
     ctx.fillStyle='#fee';
     ctx.font='900 '+Math.max(7,r)+'px system-ui';
     ctx.fillText(last.error?'×':last.late?'!':last.dir<0?'L':'R',x+(j?-1:1)*r*1.74,cy,1.32*r)
    }
   });
   if(d.done||a.pause) return;
   const f=stride(w,d,(w.visualT??w.t)*1000),dir=next(w,d);
   const [px,py]=project(x,Math.min(2.94,f.z+1.08),.16);
   const rr=Math.min(.29*u*scale(n),size*1.15),after=next(w,d,1);
   // A wide, high-contrast current arrow, followed by a smaller preview
   // matching the corresponding shoe. Leave space before the lane divider.
   const pending=runners.find(i=>w.b[i].tap!=null);
   const now=1000*(w.visualT??w.t);
   const pivot=px-(after ? .68*rr : 0);
   if(pending!=null){
    const left=clamp(1-(now-w.b[pending].tapAt)/h.sync,0,1);
    ctx.beginPath();ctx.arc(pivot,py,rr*1.24,-PI*.5,2*PI*left-PI*.5);
    ctx.lineWidth=Math.max(2,rr*.23);ctx.strokeStyle='#5bffbf';ctx.stroke()
   }
   arrow(pivot,py,dir,rr,self?'#fff048':'#fff');
   if(after)arrow(px+1.26*rr,py,after,.62*rr,after<0?'#77e5ff':'#ff89bb')
  });
  ctx.restore()
 }
})();
