// Sloppy Strokes. The room samples a single bounded brush coordinate.
// The paper, the phone pad and the closing gallery read the same route.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,rand}=F;
 const {sin,cos,PI,abs,min,max,round}=Math;
 const warm=1,seconds=22,rate=10,count=seconds*rate,end=warm+seconds;
 const inks=[0xe92782,0x68ac16,0xff6414,0x228afa,0x9d46ef,0x00ad96,0xff404f,0x005cd0,0xe5aa0a,0x6924c3,0x0aa44c,0xff5abb];
 const hex=c=>'#'+c.toString(16).padStart(6,'0');
 const colors=inks.map(hex),plum='#32124f';
 const tokens='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
 const decode=c=>tokens.indexOf(c)/31.5-1;
 const mix=(a,b,f)=>a+(b-a)*f;
 const ease=f=>f*f*(3-2*f);
 // Longer, gently rounded opening bends give way to small double-backs.
 // Store the knots, since the private server seed isn't available on a phone.
 function route(seed){
  const times=[0,2.2,4.4,6.4,8.15,9.8,11.5,13,14.4,15.8,17,18.1,19.1,20,21,22];
  let dir=rand(seed)<.5?-1:1;
  return times.map((t,i)=>{
   if(!i||t===seconds)return [t,0];
   let v=.46+.27*rand(seed+i*3);
   if(i===4||i===8||i===12)v*=.46;
   if(i===5||i===9||i===13)dir*=rand(seed+i)<.55?-1:1;
   dir*=-1;
   return [t,round(v*dir*100)/100]
  })
 }
 function target(a,t){
  if(t<=0||t>=seconds)return 0;
  for(let j=1;j<a.line.length;j++){
   const [b,y]=a.line[j];
   if(t<=b){
    const [k,x]=a.line[j-1];
    return mix(x,y,ease((t-k)/(b-k)))
   }
  }
  return 0
 }
 function lane(n,i){
  const cols=Math.ceil(n/4),rows=Math.ceil(n/cols),width=9.94/cols,height=7.65/rows;
  const row=Math.floor(i/cols),slots=min(cols,n-row*cols);
  const x=(i%cols-(slots-1)*.5)*width,z=(row-(rows-1)*.5)*height;
  const size=min(1.22,height*.36,width*.2),left=x-width*.461,right=x+width*.461;
  return {x,z,width,height,size,left,right,tip:mix(left,right,.35),y:z+height*.126,amp:height*.334}
 }
 function ride(p,l,result,t){
  const v=result?0:p.ink,prior=p.z;
  p.x=result?l.right-.38*l.size:l.tip-.56*l.size;
  p.z=l.y+l.amp*v;
  p.dx=result?0:.43;p.dz=1;
  p.stageRoll=result?0:clamp((p.z-prior)*-.85,-.33,.33);
  p.stageScale=l.size;
  p.stageY=.092+l.size*(.24+.026*sin(9*t));
 }
 function init(w){
  const a=w.play;
  a.line=route(w.seed);a.result=false;a.round=1;
  w.b.forEach((p,i)=>{
   Object.assign(p,{ink:0,started:false,lastWet:0,paint:'',credit:0,miss:false,splat:-1});
   ride(p,lane(w.b.length,i),false,0);p.stageRoll=0
  })
 }
 function bot(w,p,i){
  const lag=.25+.067*(i%5),t=w.t-warm;
  // The practice crowd hesitates on turns and occasionally overcorrects.
  const value=target(w.play,t-lag)+.17*sin(t*3.2+i)+.084*sin(t*8-i);
  return [0,value,!p.started&&t>-.2]
 }
 // Keep the latest touch for each of the last four 100 ms sample periods.
 // A later drive can carry a missed turn even if an earlier request stalls.
 function sample(trail,w,at,ink){
  const index=t=>Math.floor((t-w.born)/100);
  if(trail.length&&index(at)===index(trail.at(-1)[0]))trail.pop();
  trail.push([at,ink]);
  if(trail.length>4)trail.shift()
 }
 const token=ink=>tokens[round((ink+1)*31.5)];
 // Score the same quantized line that appears in the closing gallery.
 function precision(a,j,ch){
  if(ch==='.')return 0;
  const ink=decode(ch),goal=target(a,(j+1)/rate),near=target(a,j/rate);
  const err=max(0,min(goal,near)-ink,ink-max(goal,near));
  return clamp(1-(err-.115)/.315,0,1)
 }
 function leaders(w){
  w.play.best=max(0,...w.b.map(p=>p.left?0:p.score));
  for(const p of w.b)if(!p.left)p.pose=Number(p.score>0&&p.score===w.play.best)
 }
 // Reconcile at most three recent marks. Earlier ink, other players' work
 // and scores outside the short delivery allowance are never rewritten.
 function trace(w,i,trail,received=w.at){
  const p=w.b[i],a=w.play;
  if(!p?.started||p.left||!Array.isArray(trail)||!trail.length||trail.length>4)return;
  const finish=w.born+end*1000;
  let changed=false;
  for(const point of trail){
   if(!Array.isArray(point)||point.length!==2)continue;
   const [stamp,ink]=point;
   if(!Number.isSafeInteger(stamp)||stamp<received-250||stamp>received+50||
      stamp<w.born||stamp>=finish||!Number.isFinite(ink)||abs(ink)>1)continue;
   const time=min(stamp,received);
   if(time<=(p.inkAt??-1))continue;
   p.inkAt=time;
   const t=(time-w.born)/1000;
   if(!p.dipped||abs(ink-p.ink)>.008){
    p.lastWet=t;p.dipped=true
   }
   p.ink=ink;
   const start=max(0,p.paint.length-3,Math.floor((time-w.born-warm*1000)/100));
   for(let j=start;j<p.paint.length;j++){
    const wet=warm+(j+1)/rate-p.lastWet<2.55;
    const ch=wet?token(ink):'.';
    if(ch===p.paint[j])continue;
    const hit=precision(a,j,ch);
    p.credit+=hit-precision(a,j,p.paint[j]);
    p.paint=p.paint.slice(0,j)+ch+p.paint.slice(j+1);
    if(j===p.paint.length-1)p.miss=!wet||hit<.16;
    changed=true
   }
  }
  if(changed){
   p.score=round(100*p.credit/count);
   if(a.result)leaders(w)
  }
 }
 function step(w){
  const a=w.play,elapsed=w.t-warm;
  if(a.result)return;
  const sample=round(elapsed*20),mark=sample>0&&sample%2===0;
  if(elapsed>=15)a.round=3;
  else if(elapsed>=7)a.round=2;
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const ink=clamp(p.mz||0,-1,1);
   if(p.started&&(!p.dipped||abs(ink-p.ink)>.008)){
    p.dipped=true;p.lastWet=w.t
   }
   p.ink=ink;
   ride(p,lane(w.b.length,i),false,w.t);
   if(!mark)continue;
   const wet=p.started&&w.t-p.lastWet<2.55;
   // A short trailing target window tolerates mobile sampling jitter. Giving
   // partial credit near the edge lets shaky hands recover on the next bend.
   const ch=wet?token(ink):'.',hit=precision(a,p.paint.length,ch);
   p.credit+=hit;
   p.paint+=ch;
   if(p.paint.length%11===0)p.score=round(100*p.credit/count);
   if(wet&&hit<.16&&!p.miss&&w.t-p.splat>.53){
    p.splat=w.t;p.hit=.7
   }
   p.miss=!wet||hit<.16
  }
  if(w.t>=end){
   a.result=true;
   leaders(w);
   w.b.forEach((p,i)=>{
    if(p.left)return;
    ride(p,lane(w.b.length,i),true,w.t);
    p.stageY=.092;p.hit=0
   })
  }
 }
 // Derive the current streak from the confirmed paint string. Delayed
 // brush corrections and restored sessions therefore agree by construction.
 function cleanRun(a,p){
  let j=p.paint.length;
  while(j&&precision(a,j-1,p.paint[j-1])>=.94)j--;
  return p.paint.length-j
 }
 function hint(w,i){
  const p=w.b[i];
  if(w.play.result)return p?p.score+' of 100 · Look at those lines!':'Whose brush went wild?';
  if(!p)return 'Follow the gold line!';
  if(!p.started)return 'Slide up or down on the paper';
  if(w.t-p.lastWet>=2.55)return 'Slide to paint again!';
  const streak=cleanRun(w.play,p);
  if(streak>=8)return (streak/rate).toFixed(1)+'s on target! · Follow the gold line';
  return 'Slide up and down with the gold line'
 }
 const clock=w=>w.visualT??w.t;
 // The entire course is known at the start. Keep the paper and target
 // moving on the room clock even if the next snapshot is late. Only the
 // room can switch to the gallery or award marks on the completed line.
 function preview(w,i,value,ms){
  if(w.play.result)return;
  w.visualT=clamp((ms-w.born)/1000,w.t,end);
  const p=w.b[i];
  if(!p||p.left||!Number.isFinite(value))return;
  // This is the renderer's local player copy. The right pad and the
  // character on the left should follow the same touch in the same frame.
  const ink=clamp(value,-1,1);
  if(!p.started||abs(ink-p.ink)>.008)p.lastWet=w.visualT;
  p.started=true;p.ink=ink;
  ride(p,lane(w.b.length,i),false,w.visualT)
 }
 function banner(w){
  if(w.play.result)return 'The gallery · Best '+w.play.best+'/100';
  return ['','Slow curves','Big bends','Zigzags!'][w.play.round]+' · '+w.play.round+'/3'
 }
 // A print uses the exact samples the room scored. A dry patch lifts
 // the pen, including when a player started halfway through the round.
 function print(a,p,i){
  let path='',on=false;
  for(let j=0;j<(p?min(count,p.paint.length):count);j++){
   const ch=p?.paint[j];
   if(ch==='.'){on=false;continue}
   const value=p?decode(ch):target(a,(j+1)/rate);
   path+=(on?'L':'M')+(j+1)+' '+(50+46*value).toFixed(1);
   if(!on)path+='h0';
   on=true
  }
  return {path,color:p?colors[i]:'#edb418',width:count}
 }
 // Same upper/lower limits as the incoming pointer. The brush cursor is
 // offset to the left so fingers can rest anywhere without hiding the target.
 function pad(w,i,c,W,H,value){
  const a=w.play,p=w.b[i];
  if(!p||!W||!H)return;
  const time=clock(w)-warm,tip=W*.35,unit=W/4.6,y=v=>(v+1)*H*.5;
  const brush=value==null?p.ink:clamp(value,-1,1);
  const r=max(5,min(H*.067,12));
  c.save();c.lineCap='round';c.lineJoin='round';
  c.fillStyle='#fff6e0';c.fillRect(0,0,W,H);
  if(a.result){
   // Use the gallery's existing seconds. Put a solo run beside the
   // gold route, or the player's work beside the best active opponent.
   const other=w.b.reduce((best,q,j)=>j===i||q.left||!q.started?best:
    best<0||q.score>w.b[best].score?j:best,-1);
   c.textAlign='center';c.textBaseline='middle';
   const font=min(H*.165,W*.044),thick=clamp(H*.028,1.7,5);
   for(const [k,seat] of [i,other].entries()){
    const left=W*(k*.5+.028),wide=.444*W,b=w.b[seat];
    c.fillStyle=plum;c.font='900 '+font+'px system-ui';
    const title=seat<0?'TARGET':(seat===i?'YOU':'P'+(seat+1))+' · '+b.score+' / 100';
    c.fillText(title,left+wide*.5,H*.171,wide);
    const X=j=>left+wide*j/count,Y=v=>H*(.61+.286*v);
    c.beginPath();
    for(let j=0;j<=count;j+=2)c[j?'lineTo':'moveTo'](X(j),Y(target(a,j/rate)));
    c.lineWidth=2*thick;c.strokeStyle='#feb711';c.stroke();
    if(!b)continue;
    let on=false;c.beginPath();
    for(let j=0;j<b.paint.length;j++){
     const ch=b.paint[j];if(ch==='.'){on=false;continue}
     c[on?'lineTo':'moveTo'](X(j+1),Y(decode(ch)));on=true
    }
    c.lineWidth=thick;c.strokeStyle=colors[seat];c.stroke()
   }
   c.restore();return
  }
  c.strokeStyle='#ccdcde';c.lineWidth=1;c.beginPath();
  for(let j=1;j<6;j++){c.moveTo(0,H*j/6);c.lineTo(W,H*j/6)}
  c.stroke();
  const stroke=(color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke()};
  c.beginPath();c.moveTo(tip,0);c.lineTo(tip,H);stroke('#af99ca',2);
  c.beginPath();
  for(let j=0;j<=80;j++){
   const x=W*j/80,t=time+(x-tip)/unit;
   if(t>seconds)break;
   c[j?'lineTo':'moveTo'](x,y(target(a,t)))
  }
  stroke('#d07811',2*r+3);stroke('#ffcc25',2*r);stroke('#fff195',.56*r);
  c.beginPath();let on=false;
  for(let j=max(0,p.paint.length-23);j<p.paint.length;j++){
   if(p.paint[j]==='.'){on=false;continue}
   c[on?'lineTo':'moveTo'](tip+unit*((j+1)/rate-time),y(decode(p.paint[j])));on=true
  }
  if(on)c.lineTo(tip,y(brush));
  stroke(colors[i],r*.98);
  // Hollow target, solid live marker and optional directional nudge.
  const ring=(x,v,r,fill,edge,width)=>{
   c.beginPath();c.arc(x,y(v),r,0,PI*2);
   if(fill){c.fillStyle=fill;c.fill()}
   stroke(edge,width)
  };
  // Mark missed bends on the player's own paper without hiding the target
  // or the cursor. Use the exact same sample and threshold as the score.
  for(let j=max(0,p.paint.length-16);j<p.paint.length;j++){
   const x=tip+unit*((j+1)/rate-time),ch=p.paint[j];
   if(x<0||x>tip-2*r||ch==='.'||precision(a,j,ch)>=.16)continue;
   ring(x,decode(ch),r*.4,'#fff7dd','#a4163b',2)
  }
  const goal=target(a,time),hit=abs(brush-goal)<.156;
  // A brief warning keeps a steady hand from drying up without notice.
  if(p.started&&clock(w)-p.lastWet>1.9){
   c.textAlign='center';c.textBaseline='middle';
   c.font='900 '+min(15,H*.15,W*.05)+'px system-ui';
   c.fillStyle='#99254e';c.fillText('↕ SLIDE',W*.15,goal<0?H*.82:H*.18,W*.27)
  }
  if(hit&&p.started&&time>0&&clock(w)-p.lastWet<2.55)globalThis.PartyMidway?.ink(c,tip,y(brush),r,time,colors[i]);
  ring(tip,goal,r*1.7,null,hit&&p.started?'#0b9670':plum,3);
  ring(tip,brush,r*1.13,colors[i],plum,3.5);
  ring(tip,brush,r*.89,null,'#fff',2);
  if(abs(brush-goal)>.39){
   const sign=goal>brush?1:-1,cy=(y(goal)+y(brush))/2;
   c.beginPath();c.moveTo(tip-r*.65,cy-sign*r*.33);c.lineTo(tip,cy+sign*r*.33);
   c.lineTo(tip+r*.65,cy-sign*r*.33);stroke(plum,3)
  }
  if(!p.started&&value==null){
   c.textAlign='center';c.textBaseline='middle';
   c.font='900 '+min(17,H*.15,W*.054)+'px system-ui';
   c.fillStyle=plum;c.fillText('↕ SLIDE',W*.155,H*.5)
  }
  c.restore()
 }
 // Each lane has a changing window of the same course. In the gallery,
 // compress the ENTIRE run into the page and show off every wobble.
 function traces(w,l,p,i,stroke){
  const t=clock(w)-warm,final=w.play.result;
  const unit=(l.right-l.left)/(final?seconds:4.6);
  const x=final?l.left:l.tip-t*unit;
  const X=s=>x+s*unit,Y=v=>l.y+l.amp*v;
  const begin=max(0,(l.left-x)/unit),stop=min(seconds,(l.right-x)/unit);
  const path=[],r=l.size*(final?.061:.094);
  const steps=final?120:68;
  for(let k=0;k<=steps;k++){
   const at=mix(begin,stop,k/steps);path.push([X(at),Y(target(w.play,at))])
  }
  stroke(path,0xdea141,2.55*r,.082);
  stroke(path,0xffd540,1.75*r,.089);
  const line=[];
  function flush(){
   if(line.length>=2){
    stroke(line,0x451d67,1.54*r,.098);
    stroke(line,inks[i],1.02*r,.105)
   }
   line.length=0
  }
  const reveal=final?round(count*clamp((t-seconds)/.92,0,1)):count;
  for(let j=max(0,Math.ceil(begin*rate)-1);j<min(reveal,p.paint.length);j++){
   const ch=p.paint[j];
   if(ch==='.')flush();
   else line.push([X((j+1)/rate),Y(decode(ch))])
  }
  if(!final&&p.started&&w.t-p.lastWet<2.55)line.push([l.tip,p.z]);
  flush()
 }
 // Single draw call for the dynamic bevelled ribbons on all twelve pages.
 // The longest display draws two passes of 121 and 220 points per guest.
 function ribbons(root,T){
  const geo=new T.BufferGeometry(),slots=52000;
  const positions=new T.BufferAttribute(new Float32Array(slots*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(slots*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',positions);geo.setAttribute('color',colors);
  const paper=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  paper.frustumCulled=false;root.add(paper);
  const hue=new T.Color();
  let used=0;
  function vertex(x,y,z){
   positions.setXYZ(used,x,y,z);colors.setXYZ(used++,hue.r,hue.g,hue.b)
  }
  function stroke(path,color,width,y){
   hue.set(color);let x0,z0,x1,z1;
   for(let k=0;k<path.length;k++){
    const [u,v]=path[k],before=path[max(0,k-1)],after=path[min(path.length-1,k+1)];
    // Normal points along the paper, so steep turns stay thick.
    const dx=after[0]-before[0],dz=after[1]-before[1];
    const s=width*.5/(Math.hypot(dx,dz)||1),ax=u-dz*s,az=v+dx*s,bx=u+dz*s,bz=v-dx*s;
    if(k){
     vertex(x0,y,z0);vertex(x1,y,z1);vertex(ax,y,az);
     vertex(x1,y,z1);vertex(bx,y,bz);vertex(ax,y,az)
    }
    x0=ax;z0=az;x1=bx;z1=bz
   }
  }
  return w=>{
   used=0;
   w.b.forEach((p,i)=>traces(w,lane(w.b.length,i),p,i,stroke));
   geo.setDrawRange(0,used);
   for(const a of [positions,colors]){
    a.clearUpdateRanges?.();a.addUpdateRange?.(0,used*3);a.needsUpdate=true
   }
  }
 }
 function art(root,A){
  const {T,deck,group,box,oval,ring,mat,batchParts}=A;
  deck(root,0x4f2a9a,0x1c144d,0xff8d5d);
  const cues=F.stageCues(root,A,44,60);
  const draw=ribbons(root,T);
  const pages=inks.map((ink,i)=>{
   const page=group(root),sheet=group(page),rider=group(page),brush=group(rider);
   const acid=mat(ink,-1);
   // Raised sketchpad, folded corner and a strip of washi tape.
   box(sheet,0x331658,0,.006,0,.99,.04,.97);
   box(sheet,ink,0,.03,0,.98,.041,.945);
   box(sheet,mat(i%2?0xfff7df:0xfffbef,-1),0,.055,.004,.955,.027,.902);
   box(sheet,acid,.32,.072,-.438,.146,.012,.084).rotation.y=-.12;
   box(sheet,acid,-.32,.072,-.438,.146,.012,.084).rotation.y=.12;
   batchParts(sheet);
   // Lacquered handle, brass ferrule and bristles soaked in the rider's ink.
   oval(brush,0x40195b,-.22,.04,.02,.8,.047,.21);
   oval(brush,ink,-.25,.18,0,.79,.124,.162,1);
   oval(brush,0xfff6dc,-.87,.19,0,.104,.097,.137,1);
   box(brush,0xffaf25,.21,.17,0,.36,.22,.4,1);
   for(const x of [.062,.33])box(brush,0xffeec1,x,.176,0,.044,.256,.453,1);
   for(let k=-2;k<=2;k++){
    const tip=.52+.052*cos(k*1.6);
    oval(brush,0x8c462c,.435,.134,.093*k,.17,.097,.071);
    oval(brush,ink,tip,.136,.093*k,.145,.093,.071,1);
    oval(brush,0xffecbd,tip,.214,.093*k,.067,.012,.016)
   }
   batchParts(brush);
   const blob=group(rider);
   for(let k=0;k<9;k++){
    const a=k*2.4,d=.31+(k%3)*.132;
    oval(blob,k%2?ink:acid,d*sin(a),.156+(k%2)*.23,d*cos(a),.105,.106,.064)
   }
   batchParts(blob);
   const halo=ring(page,mat(0xffbc18,-1),0,.125,0,1,.092);
   const reticle=ring(page,mat(0x491047,-1),0,.124,0,1,.14);
   return {page,sheet,rider,brush,blob,halo,reticle}
  });
  let prev=NaN,birth,show;
  return (w,t,me)=>{
   const final=w.play.result,frame=Math.floor(min(end+1,clock(w))*30);
   if(frame!==prev||birth!==w.born||final!==show){draw(w);prev=frame;birth=w.born;show=final}
   cues.begin();
   pages.forEach(({page,sheet,rider,brush,blob,halo,reticle},i)=>{
    const p=w.b[i];page.visible=!!p;
    if(!p)return;
    const l=lane(w.b.length,i);
    sheet.position.set(l.x,0,l.z);sheet.scale.set(l.width,1,l.height);
    rider.visible=!final&&!p.left;
    rider.position.set(p.x,.093,p.z);rider.scale.setScalar(l.size);
    brush.rotation.y=-p.stageRoll*.7;
    // Press the bristles onto the page during a live stroke. When ink
    // dries, lift the brush so the gap is visible on the shared TV too.
    const now=clock(w),wet=p.started&&now-p.lastWet<2.55;
    brush.rotation.z=wet?-.16+.02*cos(7*t+i):.32;
    if(rider.visible){
     cues.shadow(p.x-.12*l.size,.109,p.z+.04*l.size,.94*l.size,.235*l.size,brush.rotation.y);
     cues.shadow(l.tip,.111,p.z,(wet?.255:.15)*l.size,.219*l.size);
     // The last samples glisten on the fresh stroke. Read the same
     // quantized path the scoreboard uses, without bridging dry gaps.
     for(let j=p.paint.length-1;j>=max(0,p.paint.length-4);j--){
      if(p.paint[j]==='.')continue;
      const x=l.tip+((j+1)/rate-now+warm)*(l.right-l.left)/4.6;
      if(x<l.left||x>l.tip+.01)continue;
      const z=l.y+l.amp*decode(p.paint[j]);
      const r=(.078-.011*(p.paint.length-1-j))*l.size;
      cues.bead(inks[i],x,.115,z,r,.068*l.size,r)
     }
    }
    const age=clock(w)-p.splat;
    blob.visible=age>=0&&age<.58;
    if(blob.visible){
     blob.position.set(.46,.64*sin(PI*age/.58),0);
     blob.scale.setScalar(.3+.95*age/.58);blob.rotation.y=age*5
    }
    halo.visible=reticle.visible=!p.left&&i===me;
    if(i===me){
     const wave=final?.49:.295;
     const x=final?p.x:l.tip,z=final?p.z:l.y+l.amp*target(w.play,clock(w)-warm);
     for(const circle of [halo,reticle]){
      circle.position.x=x;circle.position.z=z;circle.scale.setScalar(wave*l.size)
     }
     halo.material=mat(final||p.miss?0xffcc21:0x00efb4,-1)
    }
   });
   cues.finish()
  }
 }
 function fallback(c,w,project,me){
  const u=project(0,0)[2];
  c.lineJoin='round';c.lineCap='round';
  function stroke(points,color,width){
   c.beginPath();
   for(let k=0;k<points.length;k++){
    const [x,y]=project(...points[k]);c[k?'lineTo':'moveTo'](x,y)
   }
   c.lineWidth=max(1,width*u);c.strokeStyle=hex(color);c.stroke()
  }
  w.b.forEach((p,i)=>{
   const l=lane(w.b.length,i);
   const [x,y]=project(l.x-l.width*.478,l.z-l.height*.459),[x2,y2]=project(l.x+l.width*.478,l.z+l.height*.459);
   c.fillStyle='#fff8de';c.fillRect(x,y,x2-x,y2-y);
   c.strokeStyle=i===me?'#ffe11b':colors[i];c.lineWidth=max(2,u*.073);c.strokeRect(x,y,x2-x,y2-y);
   traces(w,l,p,i,stroke);
   if(w.play.result||p.left)return;
   const [cx,cy]=project(p.x,p.z);
   c.save();c.translate(cx,cy);c.scale(l.size*u,l.size*u);
   c.fillStyle=colors[i];c.fillRect(-.92,-.12,1.44,.24);
   c.fillStyle='#ffbe39';c.fillRect(.16,-.17,.21,.34);
   for(let k=-2;k<=2;k++){c.fillStyle=colors[i];c.fillRect(.35,k*.08-.037,.33+.05*cos(k*2),.07)}
   c.restore()
  })
 }
 function hud(w,me,{ctx:c,project,people}){
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const final=w.play.result;
  const best=max(0,...w.b.map(p=>p.left?0:p.score));
  w.b.forEach((p,i)=>{
   const l=lane(w.b.length,i),meHere=i===me;
   const [x,y,u]=project(l.x+l.width*.16,l.z-l.height*.314,.11);
   const leader=p.score>0&&p.score===best&&!p.left;
   const laneName=String(people?.[i]?.name||'P'+(i+1));
   const label=meHere?'YOU':laneName.slice(0,l.width*u<125?4:l.width*u<170?6:8);
   const name=p.left?'Gone':(leader?'★ ':'')+label+' · '+p.score;
   const font=clamp(u*min(.42,l.height*.142),10,23);
   c.font='1000 '+font+'px system-ui';
   const width=min(l.width*u*.6,font*(name.length*.63+.98)),h=font*1.38;
   c.beginPath();
   c.moveTo(x-width*.5+h/2,y);c.lineTo(x+width*.5-h/2,y);
   c.strokeStyle=meHere?'#ffb60d':leader?'#ffd924':colors[i];
   c.lineCap='round';c.lineWidth=h+3;c.stroke();c.strokeStyle=plum;c.lineWidth=h;c.stroke();
   c.fillStyle=meHere||leader?'#ffec7d':'#fff';c.fillText(name,x,y,width-h*.47);
   if(final&&leader){
    // A little blast of paper flecks from every winning print, ties included.
    const fade=clamp((clock(w)-end-.85)/1.4,0,1);
    if(fade>0&&fade<1){
     const [a,b]=project(l.x,l.y);
     c.save();c.globalAlpha=(1-fade*fade);
     for(let k=0;k<16;k++){
      const x=a+l.width*u*.42*(rand(k*4)-.5)*2*fade;
      const y=b-l.height*u*(.15+.46*rand(k))*sin(PI*fade)+fade*l.height*u*.22;
      c.save();c.translate(x,y);c.rotate(k+fade*7);
      c.fillStyle=[colors[i],'#ffad18','#912dff','#19e8b8'][k%4];
      const size=max(2,u*.08);c.fillRect(-size*.54,-size*.87,size,size*1.74);
      c.restore()
     }
     c.restore()
    }
   }
   // A small seal beside the best live stroke stays visible on a TV
   // even when the host and all eleven guests are painting together.
   if(!final&&p.started&&!p.left&&!p.miss&&p.paint.length>=5&&p.paint.length%5<2&&
      precision(w.play,p.paint.length-1,p.paint.at(-1))>.94){
    const [X,Y]=project(l.tip,l.y+p.ink*l.amp,.146);
    c.save();c.strokeStyle='#0b9670';c.fillStyle='#fffc99';c.lineWidth=1.5;
    c.beginPath();c.arc(X,Y,clamp(font*.24,2,6),0,2*PI);c.fill();c.stroke();c.restore()
   }
   if(!meHere||final)return;
   const [cx,cy]=project(l.tip,l.y+target(w.play,clock(w)-warm)*l.amp,.123);
   const r=clamp(u*l.size*.22,6,17);
   c.beginPath();c.arc(cx,cy,r,0,2*PI);c.lineWidth=4;c.strokeStyle=plum;c.stroke();
   c.lineWidth=2;c.strokeStyle=p.miss?'#ffbf22':'#07efb3';c.stroke()
  });
  c.restore()
 }
 F.add(44,{
  title:'Sloppy Strokes',kind:'solo',action:'Paint',seconds:end+4,short:'Slide your brush up and down to trace the gold line!',
  lesson:()=>({goal:'Follow the gold line!',how:'Drag up or down anywhere on the paper. Keep the dot inside the moving ring.',points:'Closer strokes score more, up to 100 points. A slip only costs that bit.'}),
  speed:()=>0,ready:()=>true,skill(w,p){p.wait=0},
  init,step,bot,hint,banner,art,fallback,hud,pad,target,sample,trace,preview,print
 });
})();
