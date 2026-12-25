// Bubble Bump. Everything animated here is taken from the current replay
// frame. Phones and a late-joining TV see the same hits at the same time.
(()=>{
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const TAU=Math.PI*2;
 function makeDuck(parent,{group,oval,ring,shadow,fuse}){
  const base=group(parent),rubber=group(base),head=group(rubber,0,.63,.025);
  const yellow=0xffdf1d,orange=0xff690e,ink=0x39184c;
  shadow(base,1.94,1.94).position.y=.025;
  ring(base,0x44218f,0,.079,0,.502,.118);
  ring(base,0xff2371,0,.16,0,.522,.094);
  ring(base,0xfffcda,0,.222,0,.527,.028);
  fuse(base,'duckBumper');
  oval(rubber,yellow,0,.324,-.063,.452,.293,.486);
  oval(rubber,yellow,0,.487,-.424,.181,.228,.13).rotation.x=-.5;
  for(const side of [-1,1]){
   oval(rubber,0xffb419,side*.399,.393,-.042,.122,.17,.266).rotation.x=.38;
   oval(head,ink,side*.163,.073,.315,.05,.074,.051);
   oval(head,0xffffff,side*.163-.01,.1,.354,.018);
   oval(head,0xff7d51,side*.243,-.028,.256,.066,.04,.033)
  }
  oval(head,yellow,0,0,0,.381,.36,.362);
  oval(head,yellow,-.08,.305,-.004,.084,.143,.09).rotation.z=.43;
  oval(head,orange,0,-.063,.355,.203,.082,.162);
  oval(head,0xff981c,0,-.04,.381,.211,.062,.173);
  for(const side of [-1,1])oval(head,0xbe4326,side*.065,.015,.444,.016);
  fuse(rubber,'duckBody');fuse(head,'duckFace');
  return {base,rubber,head}
 }
 function art(parent,A,d,t){
  let model=parent.userData.bumperDuck;
  if(!d.duck){if(model)model.base.visible=false;return}
  if(!model)model=parent.userData.bumperDuck=makeDuck(parent,A);
  const {base,rubber,head}=model,{x,z,hit}=d.duck;
  // Keep the world-space collision radius the same as the island shrinks.
  const k=5/d.edge;
  base.visible=true;base.position.set(x*k,0,z*k);base.scale.set(k,1,k);
  if(quiet)t=0;
  const age=hit&&!quiet?Math.min(1,(d.tick-hit)/25):1;
  const bounce=Math.sin(age*Math.PI),squash=Math.cos(age*TAU*1.5)*.24*(1-age);
  rubber.scale.set(1+squash,1-squash,1+squash);
  rubber.position.y=.025*Math.sin(t*4)+.28*bounce;
  rubber.rotation.z=.061*Math.sin(t*3)+.32*bounce*Math.cos(age*TAU);
  head.rotation.set(-.8+.091*Math.sin(t*4)+squash,.22*Math.sin(t*2.5),0)
 }
 function flatDuck(c,x,y,u,f){
  c.save();c.translate(x,y);c.scale(u,u);
  function dot(x,y,w,h,color){
   c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill()
  }
  dot(0,.04,.63,.54,'#491687');dot(0,0,.61,.52,'#ff267b');
  dot(0,0,.55,.46,'#fff5c1');
  c.translate(0,-f*.2);
  dot(0,-.15,.49,.46,'#ffb710');dot(0,-.2,.445,.42,'#ffe32a');
  for(const side of [-1,1]){
   dot(.19*side,-.25,.055,.085,'#301144');
   dot(.27*side,-.11,.07,.046,'#ff7d58')
  }
  dot(0,-.065,.211,.094,'#ff6807');
  c.restore()
 }
 // The aimed vector already includes the room's assist. Cast it against
 // today's visible board only. Other players' secret moves can change the hit.
 function forecast(d,i,v){
  const p=d.b[i],power=Math.hypot(...v);
  if(!p||p.out||power<.08)return;
  const ax=v[0]/power,az=v[1]/power,dot=p.x*ax+p.z*az;
  const rail=Math.sqrt(Math.max(0,dot*dot+d.edge**2-p.x*p.x-p.z*p.z))-dot;
  const reach=globalThis.PartyCore.bubbleRange*Math.min(1,power);
  let length=reach,kind='open',seat=-1;
  if(rail<=length){length=Math.max(0,rail);kind='rail'}
  function check(q,r,j){
   if(!q||q===p||q.out)return;
   const dx=q.x-p.x,dz=q.z-p.z,along=dx*ax+dz*az,side=dx*az-dz*ax;
   if(along<=0||Math.abs(side)>=r)return;
   const t=Math.max(0,along-Math.sqrt(r*r-side*side));
   if(t>length)return;
   length=t;kind=j<0?'duck':'rival';seat=j
  }
  check(d.duck,1.23,-1);
  d.b.forEach((q,j)=>check(q,1.24,j));
  const x=p.x+ax*length,z=p.z+az*length;
  const mark=seat>=0?d.b[seat]:kind==='duck'?d.duck:{x:0,z:0};
  const r=Math.hypot(mark.x-x,mark.z-z)||1,nx=(mark.x-x)/r,nz=(mark.z-z)/r;
  const bounce=(kind==='duck'?1.82:1.8)*(nx*ax+nz*az);
  const dx=seat>=0?nx:ax-bounce*nx,dz=seat>=0?nz:az-bounce*nz;
  const m=Math.hypot(dx,dz)||1;
  const hit={x,z,length,kind,seat,dx:dx/m,dz:dz/m};
  if(kind==='rail'||kind==='duck'){
   // Estimate just one rebound, using the same loss of speed as the
   // simulation. Only visible, stationary targets enter this guide.
   const along=x*hit.dx+z*hit.dz;
   const limit=Math.sqrt(Math.max(0,along*along+d.edge*d.edge-x*x-z*z))-along;
   let travel=Math.min(limit,(reach-length)*m),target=-1;
   function stop(q,r,j){
    if(!q||q===p||q.out)return;
    const X=q.x-x,Z=q.z-z,a=X*hit.dx+Z*hit.dz,b=X*hit.dz-Z*hit.dx;
    if(a<=0||Math.abs(b)>=r)return;
    const t=Math.max(0,a-Math.sqrt(r*r-b*b));
    if(t<travel){travel=t;target=j}
   }
   if(kind==='rail')stop(d.duck,1.23,-1);
   d.b.forEach((q,j)=>stop(q,1.24,j));
   if(travel>.05)hit.bank={x:x+hit.dx*travel,z:z+hit.dz*travel,travel,target}
  }
  return hit
 }
 // Circle the likely first target, then show the push direction for a
 // rival or the bank direction for a duck or rail. Never shown on the TV.
 function preview(c,scene,d,hit){
  const {kind,seat,dx,dz}=hit;
  if(kind==='open')return '';
  const q=seat>=0?d.b[seat]:kind==='duck'?d.duck:hit;
  const [x,y,u]=scene.project(q.x,q.z),t=scene.tilt||.86;
  const hue=kind==='duck'?'#fff247':'#67fff0';
  c.save();c.lineJoin='round';c.lineCap='round';
  const stroke=()=>{
   const width=Math.max(2,u*.055);
   c.strokeStyle='#35114c';c.lineWidth=width+3;c.stroke();
   c.strokeStyle=hue;c.lineWidth=width;c.stroke()
  };
  c.beginPath();const r=(kind==='rail'?.25:.78)*u;c.ellipse(x,y,r,r*t,0,0,TAU);stroke();
  const start=seat>=0?q:hit,a=seat>=0?.81:.22,b=a+.58;
  const [sx,sy]=scene.project(start.x+dx*a,start.z+dz*a);
  const [tx,ty]=scene.project(start.x+dx*b,start.z+dz*b);
  if(hit.bank){
   const b=hit.bank;
   if(b.travel>1.15){
    const [bx,by]=scene.project(b.x,b.z);
    c.save();c.setLineDash([Math.max(3,u*.09),Math.max(4,u*.14)]);
    c.beginPath();c.moveTo(tx,ty);c.lineTo(bx,by);stroke();c.restore()
   }
   if(b.target>=0){
    const rival=d.b[b.target],[rx,ry,unit]=scene.project(rival.x,rival.z);
    c.beginPath();c.ellipse(rx,ry,.77*unit,.77*unit*t,0,0,TAU);stroke()
   }
  }
  c.translate(tx,ty);c.rotate(Math.atan2(ty-sy,tx-sx));
  c.beginPath();c.moveTo(-Math.hypot(tx-sx,ty-sy),0);c.lineTo(0,0);
  c.moveTo(-.2*u,-.15*u);c.lineTo(0,0);c.lineTo(-.2*u,.15*u);stroke();
  c.restore();
  if(hit.bank?.target>=0)return 'Bank to P'+(hit.bank.target+1);
  return kind==='rail'?'Rail bank':kind==='duck'?'Duck bank':'Bump P'+(seat+1)
 }
 function hud(c,s,d,scene,ms){
  globalThis.PartyMidway?.bubbles(c,s,d,scene,ms);
  if(s.phase==='run'&&!quiet){
   // Rim saves fan out toward the rail. Hits shower sparks all around
   // both bubbles as they separate.
   for(const p of d.b){
    if(p.out)continue;
    const bank=(p.bank||0)>(p.bonk||0),age=(d.tick-(bank?p.bank:p.bonk))/14;
    if(!(age>=0&&age<1))continue;
    const [x,y,u]=scene.project(p.x,p.z),a=Math.atan2(p.z,p.x);
    c.save();c.globalAlpha=1-age;c.lineCap='round';
    c.strokeStyle=bank?'#79ffef':'#fffdb4';c.lineWidth=Math.max(2,u*.072);
    for(let i=0;i<(bank?5:8);i++){
     const b=bank?a+(i-2)*.4:i*TAU/8,l=u*(.59+age*.34),r=l+u*(.07+.16*(1-age));
     c.beginPath();c.moveTo(x+l*Math.cos(b),y+l*Math.sin(b)*.87);
     c.lineTo(x+r*Math.cos(b),y+r*Math.sin(b)*.87);c.stroke()
    }
    c.restore()
   }
  }
  if(!d.duck)return;
  const [x,y,u]=scene.project(d.duck.x,d.duck.z);
  const aim=s.phase==='aim',age=(d.tick-d.duck.hit)/31,hit=age>=0&&age<1;
  c.save();
  if(!scene.match)flatDuck(c,x,y,u,hit&&!quiet?Math.sin(age*Math.PI):0);
  // An unfilled white bubble banks on the duck as it appears. Follow a
  // fixed tangent, never a real player's private launch direction.
  if(aim&&s.turn===3&&!quiet){
   const t=(ms-s.since)/1600;
   if(t>=0&&t<1){
    const a=.71+1.12*Math.abs(2*t-1),side=d.duck.x<0?1:-1;
    const tilt=scene.tilt||.86;
    const px=x+side*u*a,py=y+tilt*u*(t-.5)*1.64;
    c.save();c.globalAlpha=Math.min(1,8*t,6*(1-t));
    c.lineCap='round';c.lineJoin='round';c.strokeStyle='#60fdff';c.lineWidth=Math.max(2,.074*u);
    c.beginPath();c.moveTo(x+side*u*1.83,y-tilt*u*.82);c.lineTo(x+side*u*.71,y);
    c.lineTo(x+side*u*1.83,y+tilt*u*.82);c.stroke();
    c.beginPath();c.arc(px,py,.21*u,0,TAU);c.fillStyle='#5cc4ff';c.fill();
    c.strokeStyle='#fff';c.stroke();c.restore()
   }
  }
  if(aim||(hit&&!quiet)){
   const r=u*(aim?.7+(quiet?0:.056*Math.cos(ms*.006)):.68+.5*age);
   c.strokeStyle='#fff';c.lineWidth=Math.min(4,Math.max(1.6,u*.052));
   c.globalAlpha=aim?.9:1-age;c.beginPath();c.ellipse(x,y,r,r*(scene.tilt||.86),0,0,TAU);c.stroke();
   c.globalAlpha=1
  }
  if(aim||hit){
   const arrival=aim&&s.turn===3&&ms-s.since>=0&&ms-s.since<1600;
   const label=arrival?'DUCK +2!':aim?'+2':'QUACK!',font=Math.max(12,Math.min(26,u*(arrival?.55:.43)));
   const top=aim?y+.62*u:y-(.88+(quiet?0:.48*age))*u;
   c.font='900 '+font+'px system-ui';c.textAlign='center';c.textBaseline='middle';
   c.lineWidth=Math.max(4,font*.29);c.lineJoin='round';
   c.strokeStyle='#481258';c.fillStyle='#fff243';c.strokeText(label,x,top);c.fillText(label,x,top)
  }
  c.restore()
 }
 function hint(s,d){
  const p=d.b[s.me];
  if(s.phase==='aim'&&s.turn===1)return p?'Tap a rival · Last to pop +5!':'Survive longest before your first pop +5 · Ties +2';
  if(!p)return d.duck?'Duck +2 · Bump your rivals!':'Bump +1 · Pop +2';
  if(s.phase==='aim'){
   if(d.duck)return 'Tap the duck +2 or a rival';
   return p.firstLoss?'Back in! Bump +1 · Pop +2':'Tap a rival or drag to aim'
  }
  const gain=p.score-s.last.start[s.me].score;
  if(p.out&&p.firstLoss===(s.turn-1)*135+p.fell&&p.by>=0&&s.turn<5)return 'P'+(p.by+1)+' popped you · Back next shot!';
  if(p.out)return (s.turn<5?'Popped! Back next shot':'Popped!')+(gain?'  +'+gain:'');
  if(p.combo>=2)return p.combo+' rivals hit! · Shot +'+gain;
  if(p.quack)return gain>2?'Duck +2 · Shot total +'+gain:'Duck bounce!  +2';
  if(gain)return 'Nice bump!  +'+gain;
  if(p.bank&&d.tick-p.bank<32)return 'Safe bounce!';
  return p.firstLoss?'Bump +1 · Pop +2':'Keep your star · Last standing +5'
 }
 globalThis.PartyBubble={art,hud,hint,forecast,preview}
})();
