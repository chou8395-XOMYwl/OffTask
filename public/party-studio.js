// The desks consume the public roster, lamps and revealed results. Private
// answers, drafts, roles and the sequence of rocket parts stay on the phone.
(()=>{
 const themes={
  // Desk front, canopy, trim, public direction, private input hint.
  2: [0x592050,0xe8423d,0xffbe34,'Send an excuse from your phone','Give us your best excuse…'],
  12:[0x153b60,0x0077a4,0xffb621,'Tap Launch on gold before your engine blows!'],
  16:[0x053f50,0x008474,0xffbe1c,'Write or send a pitch on your phone.','Sell us your terrible idea…'],
  17:[0x1b2661,0x125fca,0xff3a51,'Write a headline or tap a suggestion','Write your headline…'],
  18:[0x102962,0x077cac,0x00dcae,'Draw or stamp your part on your phone'],
  19:[0x45196d,0xb22b91,0xff6393,'Check your secret goal. Reply on your phone.','Write your reply…'],
  20:[0x311860,0x94409e,0xf9ae32,'Make a deal out loud. Choose in secret.'],
  22:[0x4c1f65,0x9f4eaa,0xff9839,'Draw the word on your phone. Keep it secret!'],
  23:[0x074267,0x008ca7,0xffce28,'Guess your friend’s secret pick.']
 };
 const color=n=>'#'+n.toString(16).padStart(6,'0');
 const phases=['write','team','draw','vote','reveal','bet','race'];
 const active=(game,phase)=>!!themes[game]&&phases.includes(phase);
 let use3D=false,resize,boxState=null,sprintState=null;
 // The race data arrives on every poll, while the panel itself is only built
 // on entering the heat. Do not cache a player's secret instructions or pick.
 function sprint(s,time,gold){
  if(s.phase==='race'&&s.me>=0){
   // A short windup gives a phone player time to look down. Gold itself
   // still comes exclusively from the room's scoring window.
   const key=document.getElementById('sprintBoost');
   if(key)key.classList.toggle('arming',!gold&&s.cheers?.[s.me]<3&&
    globalThis.PartyCore.boostGold(time*1000+380))
  }
  if(!boxState?.sprint||!globalThis.PartyTheater)return false;
  const {turn,phase,race,backers,power,perfectBoosts,winner}=s;
  sprintState={turn,phase,race,backers,power,perfectBoosts,winner,winners:s.winners,jumps:s.jumps,time,gold};
  return true
 }
 function style(s,panel){
  if(!active(s.game,s.phase))return;
  sprintState=null;
  const revealed=s.phase==='reveal';
  const scores=revealed?s.sides?.earned||[]:[];
  const winners=new Set();
  if(revealed&&s.jet&&s.builds){
   const best=Math.max(...s.builds.map(b=>b.points));
   for(const b of s.builds)if(best&&b.points===best)winners.add(b.i)
  }
  if(revealed&&s.game!==22){
   const best=Math.max(0,...(s.choices||[]).map(c=>c.count||0));
   for(const entry of s.choices||[])if(best&&entry.count===best)winners.add(entry.author);
   scores.forEach((score,i)=>{if(score>0)winners.add(i)})
  }
  const theme=themes[s.game],body=document.body,main=panel.parentElement;
  body.classList.add('studio');
  main.style.setProperty('--studioInk',color(theme[0]));
  main.style.setProperty('--studioGlow',color(theme[1]));
  main.style.setProperty('--studioEdge',color(theme[2]));
  const waiting=!!panel.querySelector('.crowd');
  const privateControl=s.me>=0&&!s.people[s.me]?.ready&&['write','team','draw'].includes(s.phase);
  if(waiting&&s.me<0&&s.game!==23){
   const title=panel.querySelector('.ballotTitle')?.firstChild;
   if(title?.nodeType===3)title.textContent=theme[3];
  }
  const reply=panel.querySelector('#quip');
  if(reply&&theme[4])reply.placeholder=theme[4];
  const title=panel.querySelector('.ballotTitle');
  if(title?.querySelector('#count'))title.setAttribute('role','status');
  if(waiting)body.classList.add('studioWaiting');
  if(privateControl)body.classList.add('studioInput');
  if(!use3D)return;
  const header=document.getElementById('gameHeader'),bar=document.getElementById('bar');
  const track=s.game===18&&globalThis.PartyTheater&&panel.querySelector('#race');
  // Measure on phase/content changes and rotation, never in the animation loop.
  // Keep every control available before allocating spare space to the set.
  resize?.disconnect();
  const size=()=>{
   if(!body.classList.contains('studio'))return;
   const w=main.clientWidth,h=main.clientHeight;
   if(!w||!h)return;
   body.classList.add('studioSeats');
   body.classList.remove('studioTight');
   const top=Math.max(8,header.offsetTop+header.offsetHeight+11);
   const bottom=Math.min(h-9,bar.offsetTop-7,s.me<0?h-Math.max(52,h*.086):h);
   const room=Math.max(52,bottom-top);
   main.style.setProperty('--studioTop',top+'px');
   main.style.setProperty('--studioLimit',room+'px');
   if(panel.scrollHeight>panel.clientHeight+1)body.classList.add('studioTight');
   // A single 3D surface serves the whole game. Fit it exactly over the
   // race window, leaving the phone pick buttons and boost controls intact.
   // Small scrollable layouts retain their inline 2D course.
   body.classList.remove('studioSprint');
   if(track&&panel.scrollHeight<=panel.clientHeight+1){
    body.classList.remove('studioSeats');
    main.style.setProperty('--studioCenter',(top+room/2)+'px');
    const frame=track.getBoundingClientRect(),origin=main.getBoundingClientRect();
    if(frame.width>=245&&frame.height>=120){
     body.classList.add('studioSprint');
     main.style.setProperty('--sprintTop',(frame.top-origin.top+2)+'px');
     main.style.setProperty('--sprintLeft',(frame.left-origin.left+2)+'px');
     main.style.setProperty('--sprintHeight',(frame.height-4)+'px');
     main.style.setProperty('--sprintWidth',(frame.width-4)+'px');
     boxState={sprint:true};return
    }
   }
   const start=top+panel.offsetHeight+10,height=bottom-start;
   // On short screens, retain the original compact roll call if a row of
   // puppets would be too small for members of the audience to recognize.
   const seats=height>=(waiting?Math.min(170,h*.27):Math.max(94,h*.145));
   body.classList.toggle('studioSeats',seats);
   if(!seats)main.style.setProperty('--studioCenter',(top+room/2)+'px');
   main.style.setProperty('--studioStage',start+'px');
   main.style.setProperty('--studioHeight',Math.max(1,height)+'px');
   boxState={seats,w,h:height,own:privateControl&&w<650,winners,scores,
    tables:s.game===20?s.tables:null,stumped:revealed&&s.sides?.stumped,
    spotlight:s.game===23?s.spotlight:s.game===17?s.subject:null,
    until:s.until,since:s.since};
  };
  size();
  if(typeof ResizeObserver!=='undefined'){
   let pending=false;
   resize=new ResizeObserver(()=>{
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{pending=false;if(resize===observer)size()})
   });
   const observer=resize;
   for(const el of [panel,main,bar,header])resize.observe(el);
   if(track)resize.observe(track)
  }
 }
 function create(scene,A){
  use3D=true;
  const {T,group,mat,box,oval,mesh,ring,fuse}=A;
  const root=group(scene),labels=document.getElementById?.('labels')||document.querySelector('#labels');
  root.visible=false;
  const cream=0xfff6d5,blue=0x1997f3,pink=0xff277c,mint=0x37fcb6,gold=0xffb40c,plum=0x2e194c;
  const pi=Math.PI;
  const coin=new T.CylinderGeometry(.41,.41,.12,24);
  
  // One small animated sculpture for each set. The large bookends and
  // pocket-sized desk ornaments share the same molded geometry.
  function emblem(g){
   const a=new T.Group(),[ink,glow,edge]=themes[g];
   const disc=(c,x,y,z,s=1)=>mesh(a,coin,c,x,y,z,s,s,s).rotation.x=pi/2;
   const stripe=(c,x,y,z,w,h,d,r=0)=>{
    const o=box(a,c,x,y,z,w,h,d);o.rotation.z=r;return o
   };
   if(g===2){
    // Emergency beacon on a striped base.
    oval(a,0xff272e,0,.03,0,.385,.52,.385);
    oval(a,0xffb8a8,-.115,.23,.317,.061,.119,.046).rotation.z=-.31;
    stripe(ink,0,-.344,0,1.02,.236,.81);
    for(let n=-2;n<=2;n++)stripe(gold,n*.195,-.344,.413,.083,.23,.028,-.38);
    for(let d of [-1,1])stripe(edge,d*.49,.294,0,.084,.267,.074,-d*.72)
   }else if(g===12){
    // A rotating factory cog with a recessed axle.
    disc(edge,0,0,0);
    for(let n=0;n<8;n++)stripe(edge,.41*Math.cos(n*pi/4),.41*Math.sin(n*pi/4),0,.26,.198,.14,n*pi/4);
    disc(ink,0,0,.065,.545);disc(cream,0,0,.118,.325)
   }else if(g===16){
    disc(0xec7a0d,0,0,0,1.16);disc(edge,0,0,.052,1.118);
    ring(a,0xfff996,0,0,.113,.397,.025,false);
    for(let d of [-1,1])stripe(0xfff5a2,d*.082,0,.119,.099,.437,.046);
    for(let y of [-.126,0,.126])stripe(0xfff5a2,0,y,.119,.378,.057,.047)
   }else if(g===17){
    // Chunky broadcast microphone with a red on-air cube.
    stripe(ink,0,-.281,0,.192,.61,.19);
    oval(a,plum,0,.207,0,.33,.35,.33);
    for(let j=0;j<3;j++)stripe(0x6e76a5,0,.211+j*.073,.314-j*.017,.3,.028,.04);
    stripe(edge,0,-.107,0,.531,.297,.54);
    stripe(cream,0,-.105,.272,.351,.056,.017)
   }else if(g===18){
    stripe(ink,-.316,0,0,.076,1.02,.06);
    oval(a,edge,-.316,.529,0,.077);
    for(let y=0;y<3;y++)for(let x=0;x<4;x++){
     const z=.087*Math.sin(.7+x*1.5);
     stripe((x+y)%2?cream:ink,-.213+x*.204,.37-y*.197,z,.208,.202,.21)
    }
   }else if(g===19){
    // Text bubble with raised ellipsis.
    stripe(cream,0,.06,0,.66,.714,.32);
    for(let d of [-1,1])oval(a,cream,.33*d,.06,0,.237,.355,.16);
    stripe(cream,-.214,-.269,0,.249,.239,.132,.5);
    for(let n=-1;n<=1;n++)oval(a,glow,n*.231,.066,.163,.083,.083,.049)
   }else if(g===20){
    // Two sides of the same deal.
    disc(gold,0,0,0,1.17);disc(cream,0,0,.032);
    for(let d of [-1,1]){
     stripe(d>0?blue:pink,.132*d,0,.116,.153,.436,.051);
     stripe(d>0?blue:pink,.234*d,.14*d,.118,.226,.106,.056,-.78)
    }
   }else if(g===22){
    // A paint palette and a brush.
    oval(a,0xffce82,0,0,0,.515,.432,.122);
    oval(a,ink,.226,-.091,.095,.091,.113,.045);
    for(let j=0;j<4;j++)oval(a,[pink,0xffe536,0x0dd297,blue][j],.36*Math.cos(j*.786+1),.3*Math.sin(j*.786+1),.115,.089,.083,.045);
    stripe(0x913823,.26,.04,.19,.082,.917,.088,-.61);
    oval(a,glow,.548,.441,.181,.105,.19,.111).rotation.z=-.59
   }else{
    // A stripy beach ball with contrasting seams.
    oval(a,cream,0,0,0,.469);
    for(let j=0;j<3;j++)oval(a,[pink,glow,edge][j],0,0,0,.476,.486,.178).rotation.y=j*pi/3;
    oval(a,cream,0,.461,0,.126,.05,.126)
   }
   fuse(a,'studioProp'+g);return a
  }
  // All twelve desks share a single baked model. Leave the vote lamp
  // independent so it can respond immediately to a server-confirmed entry.
  function desk(g){
   const a=new T.Group(),[ink,glow,edge]=themes[g];
   const plank=(c,y,w,h,d,z=0)=>box(a,c,0,y,z,w,h,d);
   const feet=g===23||g===19;
   if(feet){
    oval(a,glow,0,-.35,.01,1.61,.475,1.269);
    oval(a,cream,0,-.074,.004,1.58,.146,1.21);
    oval(a,edge,0,-.041,.008,1.443,.092,1.063)
   }else{
    plank(ink,-.34,2.91,.657,2.2);
    plank(edge,-.524,2.95,.09,2.24);
    plank(glow,-.143,3.09,.227,2.32);
    plank(cream,-.01,3.01,.055,2.27);
    for(let d of [-1,1])box(a,edge,d*1.389,-.378,1.105,.098,.201,.058)
   }
   if(g===12||g===2){
    for(let i=-7;i<=7;i++)box(a,ink,.19*i,-.143,1.162,.082,.173,.015).rotation.z=-.4
   }
   if(g===18){
    for(let i=-7;i<=7;i++)for(let j=0;j<2;j++)box(a,(i+j)%2?cream:ink,.19*i,-.196+j*.108,1.17,.191,.11,.02)
   }
   if(g===17||g===16){
    for(let d of [-1,1])for(let n=0;n<3;n++){
     const h=.098*(n+1);
     box(a,n===2?edge:0x83efff,d*(1.34-.11*n),-.502+h/2,1.132,.064,h,.034)
    }
   }
   if(g===20){
    for(let d of [-1,1])box(a,d<0?pink:blue,d*.752,-.156,1.163,1.503,.167,.054)
   }
   if(g===22){
    for(let i=-6;i<=6;i++)oval(a,[0xffec42,cream,blue,mint,pink][(6+i)%5],i*.211,-.153,1.16,.077,.094,.041)
   }
   fuse(a,'studioDesk'+g);
   return a
  }
  // Bake each fit count once. All twelve builders share five geometries,
  // so a half-built can and a finished rocket each cost one draw.
  // Match the six pilot tags and the three public negotiating tables.
  const crewPaint=[0xffc13d,0x66f5e1,0xff94c2,0x99baff,0xb7f780,0xf0a4fe];
  const tablePaint=[0xffe37a,0x71f5de,0xffb7d6];
  function junkRockets(){
   const scrap=0x42537c,red=0xff3544,chrome=0x9becff;
   const shell=new T.Group(),models=[];
   const bead=new T.SphereGeometry(1,9,6);
   const stud=(g,...args)=>mesh(g,bead,...args);
   const tin=(c,y,r,h,top=r)=>mesh(shell,new T.CylinderGeometry(top,r,h,14),c,0,y,0);
   const bake=()=>{
    const model=shell.clone();
    fuse(model,'studioJet'+models.length);
    models.push(model.children[0])
   };
   // A battered tin can on a flowerpot exhaust.
   tin(scrap,.118,.242,.22,.167);tin(gold,.044,.266,.075);
   tin(blue,.255,.338,.134);bake();
   for(const d of [-1,1]){
    box(shell,red,d*.364,.347,0,.211,.555,.189).rotation.z=d*.344;
    stud(shell,gold,d*.408,.273,.11,.057)
   }
   tin(cream,.501,.337,.407);tin(gold,.593,.35,.094);bake();
   // An old kettle, two bolts and a fishbowl for a cockpit.
   tin(cream,.878,.337,.461,.319);tin(blue,1.092,.347,.118);
   for(const d of [-1,1])stud(shell,scrap,d*.263,.456,.218,.038);
   bake();
   stud(shell,scrap,0,.829,.299,.267,.252,.098);
   stud(shell,chrome,0,.83,.343,.218,.202,.107);
   for(const d of [-1,1])stud(shell,plum,.088*d,.837,.446,.032,.063,.027);
   stud(shell,cream,-.081,.961,.419,.052,.027,.021).rotation.z=.44;
   bake();
   tin(red,1.34,.35,.421,.086);
   tin(gold,1.157,.367,.068);
   // The crooked antenna is the fourth part.
   box(shell,scrap,.024,1.579,0,.046,.19,.047).rotation.z=-.44;
   stud(shell,gold,.069,1.68,0,.099);bake();
   const flames=new T.Group();
   mesh(flames,new T.CylinderGeometry(.213,.015,.653,9),0xff5424,0,-.309,0);
   mesh(flames,new T.CylinderGeometry(.129,.018,.456,9),0xffef51,0,-.215,.102);
   stud(flames,cream,0,-.081,.189,.067,.153,.04);
   fuse(flames,'studioJetFlame');
   return {models,hull:models[0],flame:flames.children[0]}
  }
  function rocket(plinth,parts){
   const pivot=group(plinth,.997,.14,.369);
   const hull=parts.hull.clone(),flame=parts.flame.clone();
   pivot.add(hull,flame);
   const stripe=box(plinth,cream,0,-.41,1.13,2.32,.113,.056);
   const shade=A.shadow(plinth,1.14,.83);shade.position.set(.997,.035,.369);
   const glow=group(plinth,.997,.07,.369);
   for(let i=0;i<6;i++)oval(glow,cream,.32*Math.sin(i*pi/3),0,.32*Math.cos(i*pi/3),.15,.083,.12);
   fuse(glow,'studioTakeoff');
   const lamps=Array.from({length:4},(_,i)=>box(plinth,cream,-.51+i*.34,-.151,1.176,.24,.124,.046));
   const part=group(plinth,.997,1.62,.37);
   box(part,0x3e3982,0,0,0,.36,.125,.33);
   box(part,0xffcc23,0,.07,0,.24,.12,.228);
   fuse(part,'studioPart');
   // Park the burst on the launch pad, independent of the falling hull.
   const blast=group(plinth,.997,.73,.56);
   for(let j=0;j<8;j++){
    const a=j*pi/4;
    oval(blast,j%2?0xff7021:gold,.39*Math.cos(a),.39*Math.sin(a),.06,.28,.28,.21)
   }
   oval(blast,cream,0,0,.17,.44,.44,.36);
   fuse(blast,'jetBlast');
   const jets=group(plinth,.997,.1,.36);
   for(let i=-2;i<=2;i++){
    const h=i===0?.47:i%2?.33:.21;
    oval(jets,i%2?gold:cream,.155*i,h*.5,0,.053,h,.047).rotation.z=-i*.13
   }
   fuse(jets,'studioPlume');
   return {pivot,hull,flame,jets,models:parts.models,stripe,shade,glow,part,lamps,blast}
  }
  function fit(jet,p,pose,t,now,mini){
   const count=Math.min(4,p.fitted||0);
   if(pose.done!==count){pose.last=pose.done==null?t-2:t;pose.done=count}
   jet.hull.geometry=jet.models[count].geometry;
   jet.stripe.material=mat(crewPaint[(p.crew??0)%crewPaint.length],-1);
   // Use the room timestamp so a late phone joins the same takeoff as
   // the TV. A finished individual waits for the rest of the crew.
   const lit=!!p.ignition&&count===4,age=lit?Math.max(0,(now-p.ignition)*.001):0;
   const rise=lit?(mini?1:Math.min(1,age/.54)):0;
   const pop=mini||!count||lit?0:Math.sin(pi*Math.min(1,(t-pose.last)/.31));
   const bob=mini?0:Math.sin(age*8)*rise;
   const power=(p.flight?.points||4)/4;
   const lift=rise*(2-rise)*.64*power+Math.sin(pi*rise)*.138+.046*bob;
   jet.pivot.position.y=.105+lift+.143*pop;
   if(p.boom&&!pose.boom)pose.burst=t;
   pose.boom=!!p.boom;
   const burst=p.boom&&!mini?Math.min(1,(t-pose.burst)/.75):1;
   jet.blast.visible=burst<1;
   if(jet.blast.visible){
    jet.blast.scale.setScalar(1.38*Math.sin(pi*Math.sqrt(burst)));
    jet.blast.rotation.z=burst
   }
   jet.pivot.rotation.z=p.boom?-1.46*burst:.137*pop+.075*bob;
   // The next piece hangs over its socket. Only a server-confirmed fit
   // lowers it onto the hull. No shape here discloses a private blueprint.
   const settling=mini?1:Math.min(1,(t-pose.last)/.29);
   const socket=[.31,.68,1.15,1.15,1.72][count];
   jet.part.visible=!lit&&(count<4||settling<1);
   jet.part.position.y=socket+.16+.37*Math.abs(2*settling-1)+(mini?0:.04*Math.sin(4*t));
   jet.part.scale.setScalar(settling<.5?1:count<4?(settling-.5)*2:0);
   jet.part.rotation.y=mini?0:t*1.42;
   for(let i=0;i<4;i++)jet.lamps[i].material=mat(p.boom?0xff3f66:i<count?mint:plum,-1);
   jet.shade.scale.x=1.14-.36*rise;
   jet.shade.scale.y=.83-.25*rise;
   jet.glow.visible=lit&&!mini&&age<.69;
   if(jet.glow.visible)jet.glow.scale.set(1+age*.68,1-age/.69,1+age*.69);
   // Use only the public flight timestamp. The pad plume stays below
   // the motor and fades as the rocket settles at its earned height.
   jet.jets.visible=lit&&!mini&&age>0&&age<.75;
   if(jet.jets.visible){
    jet.jets.scale.set(1+age,.68*lift*(1-age/.75),1);
    jet.jets.position.y=.1+.19*lift
   }
   jet.flame.visible=lit;
   if(lit)jet.flame.scale.y=mini?1:.79+.19*Math.sin(age*37)+.15*Math.sin(age*22)
  }
  // An upright submission stamp comes down onto the actual desk. The
  // shadow closes in on its landing point before a sealed check appears.
  // All guests use the same stamp while private answers are being sent.
  const stamps=new Map();
  function seal(g){
   if(stamps.has(g))return stamps.get(g);
   const a=new T.Group(),ink=themes[g][0],edge=themes[g][2];
   const line=(c,x,y,z,w,h,d,r=0)=>box(a,c,x,y,z,w,h,d).rotation.z=r;
   if(g===16||g===20){
    for(const [c,z,r] of [[0xbb590f,0,.39],[gold,.06,.365],[cream,.118,.301]])
     mesh(a,A.cyl,c,0,0,z,r,.095,r).rotation.x=pi/2
   }else if(g===18||g===22){
    line(ink,0,.017,0,.62,.657,.13);
    line(cream,0,.027,.073,.536,.55,.03);
    line(edge,0,-.309,0,.737,.077,.191);
    oval(a,pink,-.208,.239,.112,.04);oval(a,blue,-.1,.239,.112,.04)
   }else if(g===19||g===23){
    line(cream,0,0,0,.487,.541,.103);
    for(const d of [-1,1])oval(a,cream,d*.235,0,0,.144,.268,.065);
    line(cream,.141,-.235,0,.174,.21,.15,-.49)
   }else{
    line(ink,0,0,0,.752,.527,.16);
    line(cream,0,0,.072,.697,.456,.064);
    for(const d of [-1,1])line(edge,d*.17,.14,.121,.372,.048,.03,.443*d)
   }
   line(0x067454,-.087,-.082,.182,.267,.099,.072,-.78);
   line(0x067454,.082,.01,.182,.476,.099,.072,.91);
   fuse(a,'studioSeal'+g);stamps.set(g,a);return a
  }
  function receipt(plinth,g){
   const card=seal(g).clone();plinth.add(card);
   const contact=A.shadow(plinth,.95,.7);contact.position.set(1.111,.067,.517);
   const rays=group(plinth);
   for(const d of [-1,1]){
    box(rays,gold,d*.381,.354,0,.082,.255,.067).rotation.z=-d*.61;
    box(rays,cream,d*.48,.129,0,.052,.171,.051).rotation.z=-d*1.1
   }
   box(rays,cream,0,.532,0,.082,.264,.067);fuse(rays,'studioImpact');
   return {card,contact,rays}
  }
  function respond(desk,ready,won,age,mini){
   const {card,contact,rays}=desk.mark;
   card.visible=contact.visible=ready||won;
   rays.visible=false;
   if(!card.visible)return;
   const f=mini?1:Math.min(1,Math.max(0,age/.37)),h=1-f*f;
   const kick=mini?0:Math.max(0,Math.min(1,(age-.37)/.31));
   const hop=.19*Math.sin(kick*pi);
   card.position.set(1.111,.446+1.26*h+hop,.517);
   card.rotation.z=.28*h-(won?.075:0);
   card.rotation.y=2.35*h;
   card.scale.setScalar(.87+.06*f+hop*.3);
   contact.scale.set(.925-.46*h,.68-.32*h,1);
   if(won||kick>0&&kick<1){
    rays.visible=true;rays.position.copy(card.position);
    rays.scale.setScalar(won?1.04:.84+.155*kick)
   }
  }
  const sets=new Map();
  function stage(g){
   if(sets.has(g))return sets.get(g);
   const shape=emblem(g),pod=desk(g),set=group(root);
   const wings=[-1,1].map(d=>{
    const arm=group(set);
    const badge=shape.clone();arm.add(badge);
    const hoop=ring(arm,themes[g][2],0,0,-.62,.799,.045,false);
    const lights=group(arm,0,0,-.641);
    for(let j=0;j<12;j++)oval(lights,cream,.806*Math.cos(j*pi/6),.806*Math.sin(j*pi/6),.041,.055);
    fuse(lights,'studioBillboardLights');
    return {d,arm,badge,lights,hoop}
   });
   const parts=g===12?junkRockets():null;
   const desks=Array.from({length:12},()=>{
    const plinth=pod.clone();set.add(plinth);
    const light=oval(plinth,cream,1.269,.062,.669,.166,.134,.166);
    const jet=parts?rocket(plinth,parts):null;
    const prop=jet?null:shape.clone();
    if(jet)light.position.x=-1.266;
    else{
     plinth.add(prop);prop.scale.setScalar(.47);
     prop.position.set(-1.213,.207,.71)
    }
    const mark=jet?null:receipt(plinth,g);
    const anchor=A.shadow(plinth,2.02,1.35);
    anchor.position.set(jet?-.409:0,.064,0);
    // A raised gilded fan behind the public guest or a revealed winner.
    // Keep the central opening clear for the character's silhouette.
    const fan=group(plinth,jet?-.409:0,1.04,-.7);
    for(const side of [-1,1]){
     for(let j=0;j<4;j++){
      const a=(.63+j*.35)*side,dx=Math.sin(a),dy=Math.cos(a);
      oval(fan,j%2?cream:gold,1.24*dx,1.24*dy,0,.073,j%2?.184:.245,.068).rotation.z=-a
     }
    }
    fuse(fan,'studioLaurels');
    const band=g===20?box(plinth,cream,0,-.38,1.15,2.33,.105,.062):null;
    return {plinth,light,prop,jet,mark,anchor,fan,band}
   });
   const value={set,wings,desks};
   sets.set(g,value);return value
  }
  const names=Array.from({length:12},()=>{
   const tag=document.createElement('span');
   tag.className='studioName';tag.hidden=true;
   labels.append(tag);return tag
  });
  let live,lastPhase='',poses=[],course;
  function frame(t,opts,v){
   const g=opts.game;
   if(g===18&&boxState?.sprint&&sprintState?.phase===opts.phase&&document.body.classList.contains('studioSprint')){
    root.visible=v.lounge.visible=false;lastPhase='';
    for(const seat of v.pool)seat.base.visible=false;
    course??=globalThis.PartyTheater.create(scene,A);
    course.frame(sprintState,v);
    return
   }
   course?.hide();
   const on=active(g,opts.phase)&&!!boxState?.seats&&document.body.classList.contains('studio');
   root.visible=on;
   if(!on){lastPhase='';return}
   const {pool,viewW,viewH,cam,mini,lounge}=v;
   const {w,h,own}=boxState;
   if(!w||!h)return;
   lounge.visible=false;
   if(live)live.set.visible=false;
   const model=live=stage(g);model.set.visible=true;
   const phase=g+'/'+opts.phase;
   if(phase!==lastPhase){lastPhase=phase;poses=[]}
   const list=opts.people;
   const visible=(p,i)=>!p.left&&(!own||i===opts.me);
   let n=0;for(let i=0;i<list.length;i++)if(visible(list[i],i))n++;
   let C=1,size=0;
   // Maximize character size for the current cast and available rectangle.
   for(let c=1;c<=Math.max(1,n);c++){
    const k=Math.min(w/(3.34*c+.24),h/(3.99*Math.ceil(n/c)+.12));
    if(k>size){C=c;size=k}
   }
   const rows=Math.max(1,Math.ceil(n/C)),unit=size*viewH/h;
   const e=cam.matrixWorld.elements,cos=e[5],sin=e[9],mid=cam.position.y-cam.position.z*sin/cos;
   const width=C*size*3.34;
   const stretch=Math.min(1.17,w/(width+size*.2));
   const rowH=3.99*size;
   const showNames=!own&&size>=17&&h>=103;
   let index=0;
   for(let i=0;i<12;i++){
    const p=list[i],seat=pool[i],desk=model.desks[i],tag=names[i];
    const yes=!!p&&visible(p,i);
    seat.base.visible=desk.plinth.visible=yes;
    tag.hidden=!yes||!showNames;
    if(!yes)continue;
    const col=index%C,r=Math.floor(index/C),many=Math.min(C,n-r*C);
    const x=(col-(many-1)/2)*size*3.34*stretch;
    const y=(r-(rows-1)/2)*rowH+size*.933;
    const z=(r-rows+1)*2.56*unit;
    const posY=mid+(z*sin-y*viewH/h)/cos;
    desk.plinth.position.set(x*viewW/w,posY,z);
    desk.plinth.scale.setScalar(unit);
    const ready=!!p.ready,reader=!!p.reader;
    const pose=poses[i]??={ready,at:-10};
    if(pose.ready!==ready){pose.ready=ready;pose.at=t}
    if(desk.jet)fit(desk.jet,p,pose,t,opts.now,mini);
    const won=boxState.winners.has(i),special=boxState.spotlight===i;
    const table=boxState.tables?.findIndex(row=>row.includes(i))??-1;
    if(desk.band){
     desk.band.visible=table>=0;
     if(desk.band.visible)desk.band.material=mat(tablePaint[table],-1)
    }
    desk.fan.visible=won||special;
    if(desk.fan.visible)desk.fan.scale.setScalar((desk.jet?.79:1)+(mini?0:.036*Math.sin(5*t)));
    const surprise=special&&boxState.stumped;
    const age=won||surprise?(opts.now-boxState.since)*.001:t-pose.at;
    if(desk.mark)respond(desk,ready,won,age,mini);
    const bounce=mini||age<0?0:surprise&&age<1.1?
     1.38*Math.abs(Math.sin(Math.PI*age/.55)):age>.52?0:Math.sin(Math.PI*age/.52);
    seat.base.position.copy(desk.plinth.position);
    if(desk.jet)seat.base.position.x-=.409*unit;
    seat.avatar.scale.setScalar(unit*(desk.jet?.811:.935)*(surprise?1+.12*bounce:1));
    seat.avatar.rotation.y=-.42*x/w;
    seat.avatar.position.y=unit*(.32*bounce);
    desk.anchor.scale.x=(desk.jet?1.62:2.02)-bounce*.46;
    desk.anchor.scale.y=(desk.jet?1.09:1.35)-bounce*.24;
    const motion=mini?0:t*2.6+i*.86;
    const last=!ready&&!mini&&boxState.until-opts.now<4000&&opts.phase!=='reveal';
    desk.light.material=mat(won?gold:ready?mint:reader||special?gold:last?pink:cream,-1);
    desk.light.scale.setScalar((ready?.183:.12)+.045*bounce+(last?.045*(1+Math.sin(t*6)):0));
    if(desk.prop){
     desk.prop.position.y=.24+(mini?0:.037*Math.sin(motion))+.087*bounce;
     desk.prop.rotation.z=.135*Math.sin(motion);
     desk.prop.rotation.y=g===23?motion*.47:.18*Math.sin(motion*.8)
    }
    if(showNames){
     const badge=table>=0?['★ ','◆ ','● '][table]:p.crew!=null?'T'+(p.crew+1)+' · ':'';
     const earned=boxState.scores[i];
     const state=earned!=null?'+'+earned+' ':won?'★ ':reader?'Read · ':ready?'✓ ':'';
     const label=badge+state+(i===opts.me?'You':p.name);
     if(tag.textContent!==label)tag.textContent=label;
     const mode=won||reader||special&&!ready?'studioName reader':ready?'studioName locked':'studioName';
     if(tag.className!==mode)tag.className=mode;
     const style=tag.style;
     if(tag._x!==x||tag._y!==y||tag._size!==size){
      tag._x=x;tag._y=y;tag._size=size;
      style.transform='translate(-50%,-50%) translate('+Math.round(x)+'px,'+Math.round(y+size*.607)+'px)';
      style.fontSize=Math.max(12,Math.min(32,size*(reader?.333:.437)))+'px';
      style.maxWidth=size*3.075+'px'
     }
    }
    index++
   }
   for(const {arm,d,badge,lights} of model.wings){
    const free=(w-width*stretch)/2;
    if(!(arm.visible=free>size*1.79))continue;
    const scale=Math.min(free*.43,h*.263)*viewH/h;
    arm.position.set(d*(w-free)*.5*viewW/w,mid,0);
    arm.scale.setScalar(scale);
    if(!mini){
     lights.rotation.z=t*.28*d;
     badge.rotation.z=g===12?t*d*.68:.14*Math.sin(t*2+d);
     badge.rotation.y=g===23?t*1.2:.21*Math.sin(t*1.54)
    }
   }
  }
  return {frame}
 }
 globalThis.PartyStudio={style,create,sprint}
})();
