// The phone follows a single driver. The shared display uses the same
// permanent racing numbers all the way to the checkered line.
(()=>{
 const dark='#1d103e',aqua='#48ffed',white='#fff';
 const color=i=>'#'+(globalThis.PartyArt?.inks?.[i]??0x48ffed).toString(16).padStart(6,'0');
 const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
 function line(c,x,y,xx,yy,color,width){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 function plate(c,x,y,w,h,r){
  const a=x-w/2,b=y-h/2,e=a+w,f=b+h;
  c.beginPath();c.moveTo(a+r,b);c.lineTo(e-r,b);c.quadraticCurveTo(e,b,e,b+r);
  c.lineTo(e,f-r);c.quadraticCurveTo(e,f,e-r,f);c.lineTo(a+r,f);c.quadraticCurveTo(a,f,a,f-r);
  c.lineTo(a,b+r);c.quadraticCurveTo(a,b,a+r,b);c.closePath()
 }
 function stroke(c,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 const gold='#ffdf32';
 function choice(w,p){
  if(!w||!p||!p.started||p.left)return 'idle';
  if(p.finishMs!=null)return 'finish';
  if(p.wait>.05)return 'cooling';
  if(p.toStripe&&p.laps===3)return 'sprint';
  return globalThis.PartyCore.boostZone(w,p)?'gold':'safe'
 }
 // Gate corrections on the return trip must not replay the same alert.
 const alerts=new Set();
 let raceStart;
 function signal(w,i){
  const p=w.b[i];
  if(choice(w,p)!=='gold')return false;
  if(raceStart!==w.born){raceStart=w.born;alerts.clear()}
  const key=i+'-'+p.laps+'-'+p.next;
  if(alerts.has(key))return false;
  alerts.add(key);return true
 }
 // Two tire streaks stretch with the kart's real velocity. Project both
 // ends so the same cue reads on the angled track and the flat fallback.
 function streaks(c,p,project){
  if(!p.started||p.finishMs!=null||p.left||p.out)return;
  const speed=Math.hypot(p.vx,p.vz);
  if(p.draft&&speed>1&&!p.slow){
   const dx=p.vx/speed,dz=p.vz/speed;
   // Two forward chevrons show a slipstream on a monochrome display.
   for(const d of [.53,.78]){
    const x=p.x-dx*d,z=p.z-dz*d;
    const [a,b,u]=project(x,z,.09);
    for(const k of [-1,1]){
     const [e,f]=project(x-dx*.2-k*dz*.23,z-dz*.2+k*dx*.23,.09);
     line(c,a,b,e,f,dark,Math.max(4,u*.145));
     line(c,a,b,e,f,aqua,Math.max(2,u*.085))
    }
   }
  }
  if(!(speed>4.22))return;
  const dx=p.vx/speed,dz=p.vz/speed,distance=clamp((speed-4)*.23,.22,.94);
  const hue=p.turbo>0||p.boost&&p.timedGate>=0?gold:aqua;
  for(const side of [-.23,.23]){
   const x=p.x-dz*side-dx*.4,z=p.z+dx*side-dz*.4;
   const [a,b,u]=project(x,z,.09),[e,f]=project(x-dx*distance,z-dz*distance,.09);
   line(c,a,b,e,f,dark,Math.max(3,u*.12));
   line(c,a,b,e,f,hue,Math.max(2,u*.079));
   line(c,a,b,a+(e-a)*.58,b+(f-b)*.58,white,Math.max(1,u*.033))
  }
 }
 const phones=new WeakMap();
 // Location is projected from the interpolated body, in the very same
 // frame as the kart. Never follow an old server position or a score label.
 function badge(s,i){return globalThis.PartyCore?.icons?.[s?.people?.[i]?.char]}
 function passing(s){
  const w=s?.world,e=w?.pass;
  return e&&w.t-e.at>=0&&w.t-e.at<.94?e:null
 }
 function local(c,W,H,p,num,project,flat,s){
  const [x,py,u]=project(p.x,p.z,.43),y=py-(flat?0:.035*u);
  const r=Math.max(16,u*(flat?.66:.63));
  const size=clamp(u*.44,14,22),h=size*1.65,w=size*(num>9?5.35:4.7);
  const cx=clamp(x,w/2+5,W-w/2-5);
  const ceiling=flat?3:W/H>1.39&&W>=850?.086*H:Math.max(86,H*.118);
  // Keep the label on the same side around the top bend. A small
  // correction to a remote driver's position shouldn't flip it twice.
  const prev=phones.get(c),same=prev&&prev.num===num&&prev.W===W&&prev.H===H;
  const below=y-r-h-13<ceiling+(same&&prev.below?size:0),dir=below?1:-1;
  phones.set(c,{num,W,H,below});
  const cy=clamp(y+dir*(r+h/2+size*.86),h/2+4,H-h/2-4);
  const end=y+dir*(r-1);
  c.save();c.lineJoin='round';c.lineCap='round';
  streaks(c,p,project);
  const hue=choice(s?.world,p)==='gold'?gold:aqua;
  // White keyline and dark rim remain legible against a lit gold gate.
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  stroke(c,dark,8);stroke(c,white,5);stroke(c,hue,hue===gold?4:3);
  // The recharge bar follows the nameplate and never covers the track.
  const base=cy-dir*(h/2-3),tip=clamp(x,cx-w/2+10,cx+w/2-10);
  c.beginPath();c.moveTo(tip-9,base);c.lineTo(x,end);c.lineTo(tip+9,base);
  stroke(c,dark,5);c.fillStyle=hue;c.fill();
  plate(c,cx,cy,w,h,h*.44);stroke(c,dark,6);stroke(c,white,3);c.fillStyle=hue;c.fill();
  if(p.wait>0&&p.finishMs==null){
   const edge=cy+dir*h*.46,x0=cx-w*.32;
   line(c,x0,edge,cx+w*.32,edge,dark,6);
   line(c,x0,edge,x0+w*.64*clamp(1-p.wait/2.5,0,1),edge,p.turbo?gold:p.draft?aqua:white,3)
  }
  c.font='1000 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  const face=s?.world?.t<1.65&&badge(s,s.me),pass=passing(s);
  const place=pass&&pass.by===s?.me?'↑'+pass.place:pass&&pass.over===s?.me?'↓'+(pass.place+1):'';
  c.fillStyle=dark;c.fillText((face?face+' ':'')+'YOU #'+num+(place?' '+place:''),cx,cy+.5,w-8);
  c.restore()
 }
 // Fit short number plates around the pack. Favor a stable position above
 // the rider, with a short leader line to the correct kart when crowded.
 function tvLayout(W,H,drivers,project,flat=false,previous=[]){
  const font=clamp(Math.min(W/70,H/37),12,25),h=Math.round(font*1.44);
  const top=flat?3:H*(W/H>=1.4&&W>=850?.10:.17),bottom=flat?H-3:H*.883;
  const slots=[];
  const pts=drivers.map((b,i)=>{
   if(b.out||b.left)return null;
   const [x,y,u]=project(b.x,b.z,.4);
   return {x,y,u,i}
  });
  for(const p of pts){
   if(!p)continue;
   const {x,y,u,i}=p,half=font*1.22;
   const last=previous.find(t=>t.i===i);
   let best=Infinity,tag;
   const radius=Math.max(u*.47,h*.72);
   for(const dy of [-1,1,-2,2,-3,3]){
    for(const dx of [0,-1,1,-2,2]){
     const a=clamp(x+dx*(2*half+3),half+3,W-half-3);
     const b=clamp(y+Math.sign(dy)*(radius+h*.49+(Math.abs(dy)-1)*(h+4)),top+h/2,bottom-h/2);
     let cost=dx*dx*5+(Math.abs(dy)-1)*6+(dy>0?1:0);
     // Keep the same side while cars jostle. A brief pass near another
     // rider should not send the tag back and forth across its own kart.
     if(last){
      if(last.dy!==dy)cost+=Math.sign(last.dy)===Math.sign(dy)?4:11;
      if(last.dx!==dx)cost+=4;
     }
     for(const q of slots)if(Math.abs(q.a-a)<half*2+2&&Math.abs(q.b-b)<h+2)cost+=100;
     for(const q of pts)if(q&&Math.abs(q.x-a)<half+radius*.58&&Math.abs(q.y-b)<.6*radius+h*.5)cost+=q===p?34:9;
     if(cost<best){best=cost;tag={x,y,a,b,i,half,h,font,dx,dy}}
     if(!best)break
    }
    if(!best)break
   }
   slots.push(tag)
  }
  return slots
 }
 const displays=new WeakMap();
 function tv(c,W,H,drivers,project,flat,race,s){
  const prev=displays.get(c);
  const same=prev&&prev.race===race&&prev.W===W&&prev.H===H;
  const slots=tvLayout(W,H,drivers,project,flat,same?prev.slots:[]);
  displays.set(c,{W,H,race,slots});
  c.save();c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
  for(const p of drivers)streaks(c,p,project);
  for(const {x,y,a,b,font} of slots){
   const d=Math.hypot(x-a,y-b)||1,f=Math.min(.6,font*.75/d);
   const px=x+(a-x)*f,py=y+(b-y)*f;
   line(c,a,b,px,py,dark,4);line(c,a,b,px,py,white,2)
  }
  const pass=passing(s);
  for(const {i,a,b,half,h,font} of slots){
   const hot=choice(s?.world,drivers[i])==='gold';
   plate(c,a,b,half*2,h,h*.4);stroke(c,dark,hot?6:4);stroke(c,hot?gold:white,hot?4:2);c.fillStyle=dark;c.fill();
   const face=s?.world?.t<1.65&&badge(s,i);
   const change=pass?.by===i?'↑'+pass.place:pass?.over===i?'↓'+(pass.place+1):'';
   if(face||change){
    c.font='1000 '+font*(face?.84:.85)+'px system-ui';
    c.fillStyle=pass?.by===i?aqua:'#ffaaa2';
    c.fillText(face||change,a-half*.57,b+.4,font)
   }else{
    c.fillStyle=color(i);c.beginPath();c.arc(a-half*.67,b,font*.21,0,2*Math.PI);c.fill()
   }
   c.font='900 '+font+'px system-ui';c.fillStyle=white;
   c.fillText('#'+(i+1),a+font*((face||change) ? .51 : .24),b+.6,half*(face||change?1:1.36))
  }
  c.restore()
 }
 globalThis.PartyKarts={local,tv,tvLayout,color,choice,signal}
})();
