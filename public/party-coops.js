// Simultaneous team games. Only the room awards points, including near-simultaneous touches.
(()=>{
const F=globalThis.PartyCore.festival,{sin,cos,PI}=Math;
const berry=0xff2677,blue=0x0c8dff,colors=[berry,blue];
const names=['Berry','Blue'],cream=0xfff7d9,gold=0xffc21c;
const counts=w=>w.b.reduce((a,p)=>{if(!p.left)a[p.team]++;return a},[0,0]);
function place(w,fn){
 const next=[0,0],size=counts(w);
 for(const p of w.b){
  const k=p.team,j=next[k]++;
  Object.assign(p,fn(k,j,size[k]),{dx:k?-1:1,dz:0})
 }
}
// One batch per material for repeated moving details. The transforms are rewritten
// in-place, and never change the source materials used by the rest of the party.
function batch(root,A,geometry,n,glow=false){
 const {T,mat}=A,m=new T.InstancedMesh(geometry,mat(0xffffff,glow?-1:1),n);
 const part=new T.Object3D(),color=new T.Color();
 m.frustumCulled=false;root.add(m);
 return {put(i,c,x,y,z,sx,sy=sx,sz=sx,angle=0){
  part.position.set(x,y,z);part.scale.set(sx,sy,sz);
  part.rotation.y=angle;part.updateMatrix();m.setMatrixAt(i,part.matrix);
  m.setColorAt(i,color.setHex(c))
 },commit(){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
}
// Keep the flying food and duck arcs moving smoothly between room updates.
// This affects meshes only. Taps and catches always use room time.
function animationClock(){
 let last=-1,received=0,visual=0;
 return (w,t)=>{
  if(last!==w.t){
   if(w.t<last)visual=w.t;
   last=w.t;received=t
  }
  visual=Math.max(visual,w.t+F.clamp(t-received,0,.16));
  return visual
 }
}
function disc(ctx,project,p,r,c,edge){
 const [x,y,u]=project(p.x,p.z);
 ctx.beginPath();ctx.ellipse(x,y,u*r,u*r*.86,0,0,2*PI);
 ctx.fillStyle=c;ctx.fill();
 if(edge){ctx.lineWidth=2;ctx.strokeStyle=edge;ctx.stroke()}
}
function glyph(ctx,project,p,s){
 const [x,y,u]=project(p.x,p.z);
 ctx.font=Math.max(15,.82*u)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(s,x,y-u*.31)
}
const rows=4,cols=6,radius=1.13;
function tray(w){
 // The center pair of golden cakes is mirrored so neither starting side has an edge.
 const row=F.rand(w.seed+44)<.5?1:2;
 w.play.cakes=Array.from({length:rows*cols},(_,j)=>({
  x:(j%cols-2.5)*1.62,z:(Math.floor(j/cols)-1.5)*1.79,
  gold:j===row*cols+2||j===(rows-1-row)*cols+3,up:0,team:-1,by:-1
 }));
 w.play.bonus=[0,0];w.play.quake=null;
 place(w,(k,j,n)=>({x:(k?1:-1)*(3.84-(j%2)*1.23),z:(j+.5-n/2)*Math.min(1.8,6.4/n)}))
}
function closest(w,p){
 let best=null,d=Infinity;
 for(const cake of w.play.cakes){
  if(cake.up>w.t)continue;
  const dist=F.len(cake,p);
  if(dist<d){best=cake;d=dist}
 }
 return best
}
function reach(p,cake){return !!cake&&F.len(cake,p)<=radius}
// One local rival for ordinary actions. Gold cakes and winning catches
// splash out from the objective, so players can tell where to stand.
function challenger(w,p,r,ring){
 let best;
 for(const q of w.b){
  if(q.team===p.team||q.left||q.out||q.air||q.guardUntil>w.t)continue;
  if(ring&&F.len(q,ring)>radiusFor(w,q))continue;
  const d=F.len(p,q);
  if(d<=r){best=q;r=d}
 }
 return best
}
function splash(w,p,origin,r,distance,icing=false){
 for(const q of w.b){
  if(q.team===p.team||F.len(q,origin)>r)continue;
  if(F.shove(w,p,q,{dir:[q.x-origin.x,q.z-origin.z],distance,guard:1})&&icing)q.air=.42
 }
}
function bite(w,p,i,manual=true){
 const cake=closest(w,p);
 const eating=reach(p,cake);
 // Walking over an ordinary cupcake never spends a shove on the player's
 // behalf. A deliberate Bite can clear the plate even before it refills.
 if(manual&&(!eating||!cake.gold)){
  const rival=challenger(w,p,1.27);
  const bumped=rival&&F.shove(w,p,rival,{distance:1.30,guard:1.1});
  if(bumped&&!eating){p.wait=.4;return}
 }
 if(!eating){p.wait=.10;F.say(w,p,'Closer!',.28);return}
 const size=counts(w),k=p.team,value=cake.gold?3:1;
 // Keep integer scores, but carry partial compensation across bites. Leaving the
 // room can never increase or decrease points earned before the departure.
 // Large crews already collide over rush cakes. Taper only the extra
 // gold credit, keeping the full base value and ordinary bite bonus.
 const extra=Math.max(...size)/Math.max(1,size[k])-1;
 const weight=cake.gold?(size[k]===1?.89:.78):1;
 const credit=w.play.bonus[k]+value+value*extra*weight;
 const add=Math.floor(credit+1e-7);
 w.play.bonus[k]=credit-add;
 F.award(w,k,add);
 if(add>value)w.play.extraBite={k,at:w.t,added:add-value};
 // A gold bite shakes the entire tray, splashing nearby rivals away.
 if(cake.gold){
  w.play.quake={x:cake.x,z:cake.z,at:w.t,team:k};
  F.fx(w,p,'dance');
  splash(w,p,cake,2.16,1.85,true)
 }
 cake.by=i;cake.team=k;cake.at=w.t;
 // Busy rooms need faster refills to keep moving. Gold migrates on each refill.
 cake.up=w.t+Math.max(1.38,3.65-.19*(size[0]+size[1]));
 p.wait=.40;p.munch=w.t;
 p.bites=(p.bites||0)+1;
 p.giant=Math.min(1.33,1+.017*p.bites);
 const label=(cake.gold?'Gold ':'')+'+'+value;
 F.say(w,p,add>value?label+' · Bonus +'+(add-value):label,add>value?.68:.44)
}
const rushPlates=[1,4,8,15,19,22],rushAt=18;
function restock(w){
 const rush=w.t>=rushAt;
 if(rush&&!w.play.rush){
  // Two mirrored rows light up together, even if the room ate them all.
  w.play.rush=true;
  for(const i of rushPlates){
   const cake=w.play.cakes[i];
   cake.gold=true;cake.up=0
  }
 }
 let golden=w.play.cakes.filter(c=>c.gold&&!c.up).length;
 for(const cake of w.play.cakes)if(cake.up&&w.t>=cake.up){
  cake.gold=golden<(rush?6:3)&&F.rand(w.seed+ ++w.drops)<(rush?.33:.17);
  if(cake.gold)golden++;
  cake.up=0
 }
 // Running over a cupcake is enough. Manual Bite reaches farther.
 // Resolve auto-pickups by proximity, breaking exact ties with a rotating
 // seat priority. A refill never feeds a player who is standing still.
 const n=w.b.length,first=Math.round(w.t*20)%n,claims=[];
 for(let j=0;j<n;j++){
  const i=(first+j)%n,p=w.b[i];
  if(p.left||p.wait>.001||p.air||w.at-p.press>=760||Math.hypot(p.mx,p.mz)<.12)continue;
  const cake=closest(w,p);
  if(!cake)continue;
  const d=F.len(p,cake);
  if(d<=.69)claims.push({i,p,cake,d})
 }
 for(const {i,p,cake} of claims.sort((a,b)=>a.d-b.d))
  if(cake.up<=w.t&&!p.air)bite(w,p,i,false);
 F.separate(w,.55)
}
function bakery(root,A){
 const {T,group,box,oval,cyl,mesh,ring,batchParts,deck}=A;
 deck(root,0xffe6b0,0xbc4c69,0xff779a);
 const trim=group(root);
 for(let j=0;j<cols*rows;j++){
  const x=(j%cols-2.5)*1.62,z=(Math.floor(j/cols)-1.5)*1.79;
  box(trim,((j+Math.floor(j/cols))&1)?0xffd6af:0xffbba9,x,.013,z,1.59,.016,1.76);
  mesh(trim,cyl,0xd77b75,x,.035,z,.66,.03,.66);
  mesh(trim,cyl,cream,x,.068,z,.64,.045,.64);
  mesh(trim,cyl,0xffddcb,x,.094,z,.53,.018,.53)
 }
 for(const side of [-1,1]){
  for(let j=0;j<19;j++){
   const x=(j-9)*.48;
   oval(trim,j%2?0xfff0dd:0xff7999,x,.16,side*3.8,.28,.17,.20)
  }
  for(let j=0;j<15;j++)oval(trim,j%2?cream:0x94e8f2,4.91*side,.17,(j-7)*.46,.19,.18,.26)
 }
 batchParts(trim);
 const clock=animationClock();
 const cues=F.stageCues(root,A,32,48);
 const n=cols*rows,sphere=new T.SphereGeometry(1,12,8);
 // Flute the wrapper once for the full tray. Alternating folds catch
 // the key light without a separate object or texture per pleat.
 const wrapper=new T.CylinderGeometry(1,.77,1,24);
 const vertices=wrapper.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  if(Math.round(Math.atan2(x,z)*12/PI)%2)vertices.setXYZ(i,x*.86,vertices.getY(i),z*.86)
 }
 wrapper.computeVertexNormals();
 const paper=batch(root,A,wrapper,n);
 const tops=batch(root,A,sphere,n*4),drops=batch(root,A,sphere,n*3);
 const patches=batch(root,A,cyl,n),spark=batch(root,A,new T.OctahedronGeometry(1),n*3+12,true);
 const target=ring(root,A.mat(0x54ffff,-1),0,.126,0,.68,.07);
 const aimBase=ring(root,A.mat(0x6f233d,-1),0,.121,0,.68,.092);
 const ripple=ring(root,A.mat(0xfffa7e,-1),0,.15,0,1,.087);
 // Gold icing sprays outward to the same radius as the knockback. Batch
 // the drops with the other stars, so a full tray costs no extra draws.
 const goldHoops=Array.from({length:9},()=>ring(root,A.mat(0xffed49,-1),0,.14,0,.6,.058));
 return (w,t,me)=>{
  const time=clock(w,t);
  cues.begin();
  const cakes=w.play.cakes,focus=me<0?null:closest(w,w.b[me]);
  const quake=w.play.quake,age=quake?time-quake.at:1;
  ripple.visible=age<.47;
  if(ripple.visible){
   ripple.position.set(quake.x,.21,quake.z);
   ripple.scale.setScalar(.46+1.7*Math.sqrt(Math.max(0,age/.47)))
  }
  const spray=F.clamp(age/.48,0,1);
  for(let j=0;j<12;j++){
   const theta=j*PI/6,r=.41+1.75*spray,sz=spray>=1?0:.147*sin(PI*spray);
   spark.put(n*3+j,j%3?(colors[quake?.team]??0xffd30e):0xfffcd0,(quake?.x??0)+r*cos(theta),
    .35+(j%2?.65:1.1)*4*spray*(1-spray),(quake?.z??0)+r*sin(theta),sz,sz*1.8,sz)
  }
  let hoop=0;
  for(let j=0;j<cakes.length;j++){
   const c=cakes[j],owner=w.b[c.by],gone=c.up>w.t,age=time-(c.at??0);
   // The server clears c.up the instant the next cake becomes edible.
   // Show the wrapper descending BEFORE that instant, with no gold
   // prediction. Gold is only decided once it has landed.
   const refill=gone?F.clamp(1-(c.up-time)/.45,0,1):0;
   const rich=c.gold&&!refill,flight=gone&&!refill?F.clamp(age/.36,0,1):0;
   const scale=refill?Math.sqrt(refill):gone?1-flight*flight:rich?1.17+.05*sin(t*5):1;
   const x=c.x+flight*((owner?.x??0)-c.x),z=c.z+flight*((owner?.z??0)-c.z);
   const bounce=quake&&!gone?.24*Math.sin(PI*F.clamp((time-quake.at-F.len(c,quake)*.05)/.36,0,1)):0;
   const drop=refill?(cues.reduced?.45:1.51)*(1-refill*refill):0;
   const y=.17+drop+bounce+.68*sin(flight*PI)+flight*.61+.038*sin(t*4+j);
   const cast=(.52-.10*drop-.1*bounce)*(refill?.44+.56*scale:scale);
   cues.shadow(x,.122,z+.055,cast,cast*.91);
   const icing=rich?0xffd22e:[0xff72b3,0x64d7f5,0x73ebcc,0xba96ff][(j*3+Math.floor(j/cols))%4];
   const plate=gone?colors[c.team]:0xffddcb;
   patches.put(j,plate,c.x,.108,c.z,.535,.014,.535);
   paper.put(j,rich?0xf59a07:0xad4d35,x,y+.13*scale,z,.398*scale,.35*scale,.398*scale);
   tops.put(j*4,rich?0xffae05:0xfead65,x,y+.3*scale,z,.434*scale,.19*scale,.434*scale);
   tops.put(j*4+1,icing,x,y+.44*scale,z,.39*scale,.20*scale,.39*scale);
   tops.put(j*4+2,rich?0xfff36e:cream,x,y+.57*scale,z,.24*scale,.16*scale,.24*scale);
   tops.put(j*4+3,rich?0xf79700:0xf82b54,x,y+.72*scale,z,.133*scale);
   if(!gone&&rich&&hoop<goldHoops.length){
    const halo=goldHoops[hoop++];
    halo.visible=true;halo.position.set(x,.138,z);halo.scale.setScalar(1+.09*cos(t*7))
   }
   for(let k=0;k<3;k++){
    const angle=2*PI*k/3+j,r=.22+.16*k*.3;
    const blob=gone?.15+.05*k:0;
    drops.put(3*j+k,plate,c.x+r*cos(angle)*1.76,.113,c.z+r*sin(angle)*1.76,blob,.04,blob);
    const burst=gone&&age<.58?age/.58:0;
    const b=burst?.135*sin(PI*burst):!gone&&rich?.065*(1+.44*sin(t*6+j+k)):0;
    const d=burst?.33+burst*.5:.55;
    spark.put(3*j+k,burst&&c.gold?plate:k===1?0xfffaad:0xfff9ff,c.x+d*cos(angle),.79+.45*sin(PI*burst)+.125*sin(t*4+k),c.z+d*sin(angle),b,b*1.9,b)
   }
  }
  for(;hoop<goldHoops.length;hoop++)goldHoops[hoop].visible=false;
  aimBase.visible=target.visible=!!focus;
  if(focus){
   target.position.set(focus.x,.175,focus.z);
   target.material=A.mat(reach(w.b[me],focus)?0x6affe3:0xffffff,-1);
   target.scale.setScalar(1+.045*sin(t*8));
   aimBase.position.set(focus.x,.15,focus.z);aimBase.scale.copy(target.scale)
  }
  cues.finish();
  for(const a of [paper,tops,drops,patches,spark])a.commit()
 }
}
F.add(32,{
 title:'Cake Quake',short:'Eat cupcakes together. Bite bumps rivals. Gold clears the plate!',
 kind:'team',sides:names,seconds:26,action:'Bite!',
 lesson:()=>({goal:'Gobble the most cupcakes!',
  how:'Run over cakes. Tap Bite to reach farther and bump a rival. Gold bumps the crowd!',
  points:'Cakes score 1, gold scores 3. Smaller teams get bonus points to even it up.'}),
 banner(w){
  const bonus=w.play.extraBite;
  if(bonus&&w.t-bonus.at<.76){
   const k=bonus.k;
   return names[k]+' '+w.play.scores[k]+' · Team bonus +'+bonus.added
  }
  return w.play.rush?'Gold rush! ×3':w.t>=rushAt-3?'Gold rush in '+Math.ceil(rushAt-w.t):'Gold cakes ×3'
 },
 hint(w,i){
  if(!w.play.rush&&w.t>=rushAt-2)return 'Get to the marked plates for gold!';
  if(i<0)return 'Bite to bump · Gold knocks rivals back';
  const p=w.b[i],cake=closest(w,p);
  if(!p.wait&&reach(p,cake)&&cake.gold)return 'Bite gold! ×3 + knockback';
  if(!p.wait&&challenger(w,p,1.27))return 'Tap Bite to bump!';
  return !cake?'More cakes coming!':!reach(p,cake)?'Run over cupcakes!':cake.gold?'Grab gold! ×3':'Keep running or tap Bite!'
 },
 init:tray,skill:bite,step:restock,art:bakery,
 hud(w,i,{ctx,project}){
  const cue=F.courtCue(ctx,project),p=w.b[i],target=p&&closest(w,p);
  const focus=target&&reach(p,target)&&!p.wait;
  // Telegraph the exact six refills, including empty plates, so crews
  // can split up before the rush. Solid gold stars still mean edible now.
  if(!w.play.rush&&w.t>=rushAt-2){
   const pulse=F.clamp((rushAt-(w.visualT??w.t))/2,0,1);
   ctx.beginPath();
   for(const k of rushPlates){
    const plate=w.play.cakes[k];
    for(const sx of [-1,1])for(const sz of [-1,1]){
     const x=plate.x+sx*.69,z=plate.z+sz*.72,d=.21+.26*(1-pulse);
     cue.line(x-sx*d,z,true);cue.line(x,z);cue.line(x,z-sz*d)
    }
   }
   cue.stroke('#fff49a',.073,'#83303e',.068)
  }
  // Gold gets a distinctive four-point sugar sparkle. It stays readable
  // when several players stand on the same plate, even without color.
  for(const cake of w.play.cakes){
   if(cake.up>w.t||!cake.gold)continue;
   const [x,y,u]=project(cake.x+.34,cake.z,.96);
   ctx.beginPath();
   for(let k=0;k<8;k++){
    const r=u*(k%2?.087:.232),a=k*PI/4;
    const px=x+cos(a)*r,py=y+sin(a)*r*1.19;
    if(!k)ctx.moveTo(px,py);else ctx.lineTo(px,py)
   }
   ctx.closePath();ctx.fillStyle='#fff8b5';ctx.fill();
   cue.stroke('#ffd42f',.043,'#813134',.062)
  }
  if(focus){
   cue.ring(target,.62);
   cue.stroke('#79ffce',.079)
  }
 },
 bot(w,p,i){
  const target=closest(w,p);
  if(!target||(w.t+i*.7)%2.2<.51)return [0,0,false];
  return [target.x-p.x,target.z-p.z,reach(p,target)&&!p.wait&&w.t>(p.munch??0)+.81]
 },
 fallback(ctx,w,project){
  ctx.save();
  for(const cake of w.play.cakes){
   const gone=cake.up>w.t;
   disc(ctx,project,cake,.57,gone?(cake.team?'#008af2':'#ff2177'):cake.gold?'#ffad00':'#fff3d4','#fff');
   if(!gone)glyph(ctx,project,cake,cake.gold?'🌟':'🧁')
  }
  ctx.restore()
 }
});

// A single duck is visible to everyone. It never waits for a specific seat.
// Each flight moves the only active target, with enough airtime to intercept it.
const pads=Array.from({length:9},(_,i)=>({x:(i%3-1)*3.52,z:(Math.floor(i/3)-1)*2.54}));
function pond(w){
 w.play.duck={to:4,from:4,turn:0,land:0,sent:-2,by:-1,seed:w.seed,claims:[]};
 w.play.sizes=counts(w);
 place(w,(k,j,n)=>({x:(k?1:-1)*(2.3-.31*(j%2)),z:(j+.5-n/2)*Math.min(1.55,6.2/n)}))
}
const catchRadius=1.51,honkLead=.47,bonusReach=.16;
const catchOpen=w=>!!w.play.duck&&w.play.duck.land<=w.t+honkLead;
const soloChase=(w,p)=>w.play.sizes[p.team]===1&&w.play.sizes[1-p.team]>1;
function radiusFor(w,p){
 const n=w.play.sizes;
 return catchRadius+(n[p.team]<n[1-p.team]?bonusReach:0)
}
function ready(w,p){
 return F.len(p,pads[w.play.duck.to])<=radiusFor(w,p)
}
function inRange(w,i){
 const p=w.b[i];
 return !!p&&!p.left&&!p.out&&!(p.wait>0||p.dizzy>0)&&catchOpen(w)&&ready(w,p)&&
  !w.play.duck.claims.some(c=>c.i===i)
}
function pondHud(w,i,{ctx,project}){
 const d=w.play.duck;if(!d)return;
 const cue=F.courtCue(ctx,project),p=w.b[i],pad=pads[d.to];
 const radius=p?radiusFor(w,p):catchRadius,open=catchOpen(w),can=inRange(w,i);
 const color=can?'#76ffcb':open?'#fff391':'#ffc229';
 ctx.save();
 // Both teams see their actual reach. The TV gives a short, team-colored
 // extension to the smaller side, without overstating the other side's reach.
 const n=w.play.sizes;
 if(!p&&n[0]!==n[1]){
  ctx.setLineDash([.19*cue.unit,.22*cue.unit]);
  cue.ring(pad,catchRadius+bonusReach);
  cue.stroke(n[0]<n[1]?'#ff488f':'#67cbff',.058);
  ctx.setLineDash([])
 }
 cue.ring(pad,radius);
 cue.stroke(color,open?.091:.058,'#462058',.067);
 // Inward tips name the winning center. They only snap on for a valid
 // catch window, independent of the duck's bob and landing animation.
 if(open){
  ctx.beginPath();
  for(const sign of [-1,1]){
   for(const side of [-1,1]){
    cue.line(pad.x+sign*(radius-.13),pad.z+side*.17,true);
    cue.line(pad.x+sign*(radius-.34),pad.z)
   }
  }
  cue.stroke(can?'#55ffcd':'#fff',.093)
 }
 ctx.restore()
}
function honk(w,p,i){
 if(!w.play.duck)pond(w);
 const d=w.play.duck;
 p.wait=.14;
 if(!ready(w,p)){
  // A neutral Honk chases this landing only. Steering buys the best
  // position in a close contest. Neither a chase nor a turn change can
  // catch a duck without another press from the player.
  if(w.at-p.press>=760||Math.hypot(p.mx,p.mz)<=.10){
   p.guideUntil=w.t+2.1;p.chasing=d.turn;p.honkTurn=-1;
   return
  }
  if(F.len(p,pads[d.to])<radiusFor(w,p)+1.08){
   p.honkUntil=w.t+.25;p.honkTurn=d.turn
  }
  F.say(w,p,'Closer!',.28);return
 }
 p.guideUntil=0;p.honkTurn=-1;
 // A player waiting under a flying duck can make space once per hop.
 // As soon as catches open, every valid Honk goes to the claim queue.
 // The pending contest cannot be disturbed by another player's Honk.
 if(!catchOpen(w)){
  p.wait=Math.min(p.wait,d.land-w.t-honkLead);
  if(p.clearedTurn!==d.turn){
   const rival=challenger(w,p,1.95,pads[d.to]);
   if(rival&&F.shove(w,p,rival,{distance:1.55,guard:1.15})){
    p.clearedTurn=d.turn;return
   }
  }
  F.say(w,p,'Wait for Catch!',.38);return
 }
 if(!d.claims.length)d.claimAt=Math.max(d.land,w.t)+.145;
 // Lock each claim to its ring at tap time. A departure before the
 // verdict must not change the relative quality of either catch.
 if(!d.claims.some(c=>c.i===i))d.claims.push({i,dist:F.len(p,pads[d.to]),radius:radiusFor(w,p)});
 F.say(w,p,'Catch!',.27)
}
function scatter(w){
 const d=w.play.duck;
 F.separate(w,.62);
 // Accept a tap just before the player reaches the rim. Never carry an
 // unclaimed tap into a later hop or another round.
 for(const [i,p] of w.b.entries()){
  if(p.left||p.honkTurn!==d.turn||p.honkUntil<w.t||!ready(w,p))continue;
  p.honkTurn=-1;honk(w,p,i)
 }
 if(!d.claims.length||w.t<d.claimAt)return;
 // Give near-simultaneous clicks one short shared contest window. The deepest
 // catch inside its own ring wins. Exact ties favor the team that lost the last one.
 const favor=d.by>=0?1-w.b[d.by].team:Number(F.rand(d.seed)>.5);
 const claims=d.claims.filter(c=>!w.b[c.i].left);
 d.claims=[];
 if(!claims.length)return;
 const depth=c=>c.dist/(c.radius??radiusFor(w,w.b[c.i]));
 claims.sort((a,b)=>depth(a)-depth(b)||Number(w.b[b.i].team===favor)-Number(w.b[a.i].team===favor));
 const i=claims[0].i,p=w.b[i],here=pads[d.to];
 F.award(w,p.team);
 p.air=.72;p.wait=.42;
 F.say(w,p,'+1!',.61);F.fx(w,p,'dance');
 splash(w,p,here,1.93,1.05);
 // A close contest is different from honking before the ring opens.
 for(const other of claims)if(other.i!==i)F.say(w,w.b[other.i],'Slipped away!',.47)
 // No immediate backtracking or jumps diagonally across the entire pond.
 const choices=pads.flatMap((pad,j)=>j!==d.to&&j!==d.from&&F.len(pad,here)<6.5?[j]:[]);
 d.from=d.to;
 d.to=choices[Math.floor(F.rand(d.seed+97*++d.turn)*choices.length)];
 d.by=i;d.caughtRadius=claims[0].radius??radiusFor(w,p);d.sent=w.t;
 d.land=w.t+(w.t<10?1.16:w.t<20?1.01:.87)
}
function duckPlace(w,d,time=w.t){
 const a=pads[d.from],b=pads[d.to],progress=d.land>time?F.clamp((time-d.sent)/(d.land-d.sent),0,1):1;
 return {x:a.x+(b.x-a.x)*progress,z:a.z+(b.z-a.z)*progress,arc:sin(PI*progress)}
}
function makeDuck(g,A){
 const {oval,group,batchParts}=A,skin=0xffe635;
 const doll=group(g),body=group(doll),flippers=[];
 oval(body,gold,0,.05,-.08,.48,.32,.52,1);
 oval(body,skin,0,.35,.13,.434,.41,.42,1);
 oval(body,cream,0,.012,.20,.385,.235,.32);
 oval(body,skin,0,.16,-.49,.17,.15,.26).rotation.x=.51;
 for(const sign of [-1,1]){
  const fin=group(doll,sign*.39,.13,-.1);
  oval(fin,skin,sign*.08,0,0,.15,.13,.34);
  flippers.push(fin);
  oval(body,0x3d2140,sign*.178,.41,.501,.048,.067,.046);
  oval(body,0xffffff,sign*.178-.012,.438,.542,.018);
  oval(body,0xff7292,sign*.25,.30,.445,.066,.027,.037)
 }
 const beak=group(doll,0,.56,.304);
 // The lower bill opens when the catch window does, even in a still pond.
 beak.rotation.x=-.6;
 oval(beak,0xba472c,0,0,.021,.194,.059,.157);
 oval(beak,0xff981e,0,-.035,.029,.215,.058,.168,1);
 oval(body,0xffd341,0,.32,.586,.21,.057,.166,1);
 oval(body,skin,-.05,.76,.1,.056,.11,.08).rotation.z=.5;
 oval(body,skin,.035,.755,.09,.056,.115,.08).rotation.z=-.33;
 batchParts(body);
 body.rotation.x=-.6;doll.scale.setScalar(1.28);
 return {doll,flippers,beak}
}
function duckArt(root,A){
 const {group,box,oval,ring,mat,batchParts,deck}=A;
 deck(root,0x35b7cb,0x4056aa,0x5eefff);
 const water=group(root);
 for(let i=0;i<25;i++){
  const x=-4.7+F.rand(123+i)*9.4,z=-3.64+F.rand(i+2)*7.28;
  if(pads.some(p=>F.len({x,z},p)<1.01))continue;
  for(let j=0;j<3;j++)oval(water,0x8ffbe4,x+j*.116,.045,z+Math.sin(j*2)*.028,.088,.014,.026)
 }
 for(const p of pads){
  oval(water,0x11769d,p.x,.039,p.z+.115,.97,.04,.98);
  oval(water,0x1aaf86,p.x,.06,p.z,.935,.071,.934);
  oval(water,0x91e07b,p.x,.09,p.z,.849,.068,.87);
  for(let i=0;i<6;i++){
   const a=i*PI/3+.48;
   box(water,0x66c878,p.x+.462*cos(a),.153,p.z+.462*sin(a),.65,.008,.035).rotation.y=-a
  }
 }
 for(let j=0;j<10;j++){
  const x=(j%5-2)*2.13,z=j<5?-3.71:3.71;
  for(let i=0;i<5;i++){
   const a=i*.4*PI;
   oval(water,0xffe5eb,x+cos(a)*.147,.142,z+sin(a)*.147,.122,.083,.125)
  }
  oval(water,gold,x,.20,z,.103,.094,.1)
 }
 batchParts(water);
 const clock=animationClock();
 const cues=F.stageCues(root,A,33,16);
 const {doll,flippers,beak}=makeDuck(root,A);
 // Two short sets of comic sound lines stay attached to the face.
 const calls=group(doll);
 for(const side of [-1,1])for(let k=-1;k<=1;k++){
  box(calls,mat(cream,-1),side*(.79-.045*Math.abs(k)),.61+.18*k,.23,.24,.072,.065).rotation.z=side*k*.49
 }
 batchParts(calls);
 F.foregroundProp(doll);
 const white=mat(cream,-1),hue=mat(0xffd500,-1);
 const edge=ring(root,mat(0x422475,-1),0,.175,0,1,.126);
 const inner=ring(root,hue,0,.226,0,1,.083);
 const splash=ring(root,hue,0,.201,0,1,.051);
 const landing=ring(root,white,0,.23,0,1,.042);
 const bullseye=ring(root,mat(0x92ffbb,-1),0,.239,0,.52,.087);
 const marks=Array.from({length:7},()=>oval(root,white,0,.21,0,.088));
 const trail=Array.from({length:12},(_,j)=>oval(root,j%2?white:hue,0,.33,0,.093));
 return (w,t,me)=>{
  const d=w.play.duck,time=clock(w,t),p=duckPlace(w,d,time);
  const a=pads[d.from],b=pads[d.to],moving=time<d.land;
  const radius=me<0?catchRadius:radiusFor(w,w.b[me]);
  // The ring marks the exact reach. A second ring lands with the duck.
  const coasting=!catchOpen(w);
  cues.begin();
  const settle=F.clamp((time-d.land)/.36,0,1);
  const bob=d.turn>0&&!cues.reduced?.21*sin(PI*settle):0;
  doll.position.set(p.x,1.04+p.arc*1.15+.053*sin(5*t)-bob,p.z);
  const footprint=.70-.36*p.arc+bob*.46;
  cues.shadow(p.x,.18,p.z,footprint,footprint*.79);
  if(bob>0)for(let k=0;k<8;k++){
   const r=.47+.67*settle,theta=k*PI/4;
   cues.bead(0xe1fffa,p.x+cos(theta)*r,.2+bob*2,p.z+sin(theta)*r,bob*.48,bob*.78,bob*.48)
  }
  cues.finish();
  doll.rotation.z=.08*sin(t*6)+p.arc*(b.x>a.x?-.26:.26);
  doll.rotation.y=.15*sin(t*4);
  const call=coasting?0:.5+.5*cos((time-d.land+honkLead)*11);
  calls.visible=!coasting;
  calls.scale.setScalar(.95+.14*call);
  beak.position.y=.56-.115*call;
  beak.position.z=.304+.048*call;
  flippers.forEach((f,j)=>f.rotation.z=(j?-1:1)*(.4+.44*sin(t*(moving?20:5))));
  for(const part of [edge,inner]){
   part.position.x=b.x;part.position.z=b.z;part.scale.set(radius,radius,.20)
  }
  inner.material=inRange(w,me)?white:hue;
  bullseye.visible=!coasting;
  bullseye.position.set(b.x,.239,b.z);
  landing.visible=moving;
  if(moving){
   landing.position.set(b.x,.232,b.z);
   landing.scale.setScalar(radius*F.clamp((time-d.sent)/(d.land-d.sent),0,1));
   landing.material=coasting?white:hue
  }
  const dt=time-d.sent;
  splash.visible=dt<.46;
  if(splash.visible){
   splash.material=mat(colors[w.b[d.by].team],-1);
   splash.position.set(a.x,.21,a.z);
   splash.scale.setScalar((d.caughtRadius||catchRadius)*(.64+.36*F.clamp(dt/.19,0,1)))
  }
  marks.forEach((node,j)=>{
   node.visible=moving;
   if(!moving)return;
   // Trace the remaining flight, not a second decoy trail behind it.
   const u=(j+1)/8;
   node.visible=d.sent+(d.land-d.sent)*u>time;
   node.position.set(a.x+(b.x-a.x)*u,.22+.42*sin(PI*u),a.z+(b.z-a.z)*u)
  });
  trail.forEach((node,j)=>{
   node.visible=moving||dt<.45;
   if(!node.visible)return;
   // The first half of the flight throws a fan of team-colored
   // droplets from the last pad, showing who won the contest.
   if(d.by>=0&&dt<.45){
    const u=F.clamp(dt/.45,0,1),angle=j*PI/6,r=.33+1.5*u;
    node.material=j%2?white:splash.material;
    node.position.set(a.x+cos(angle)*r,.28+sin(PI*u)*(.5+j%3*.22),a.z+sin(angle)*r);
    return
   }
   node.material=j%2?white:hue;
   const u=j*PI/6+t*2;
   node.position.set(p.x+.88*cos(u),.58+p.arc*1.23+.17*sin(j*3+t*6),p.z+.64*sin(u))
  })
 }
}
F.add(33,{
 title:'Quack Attack',short:'Tap Honk to chase. Tap Catch in the ring!',
 kind:'team',sides:names,seconds:30,
 // A press outside the ring still starts a chase, even on a stationary
 // duck. Inside the ring, switch with the call on the same simulation tick.
 action:(w,i)=>catchOpen(w)&&w.b[i]&&ready(w,w.b[i])?'Catch!':'Honk!',
 lesson:()=>({goal:'Catch the golden duck!',
  how:'Tap Honk to chase. Inside the ring, tap Catch when the duck calls!',
  points:'Catch +1. Honk early to bump rivals. Deeper catches win ties.'}),
 banner(w){
  const d=w.play.duck;
  if(d.by>=0&&w.t-d.sent<Math.min(.65,d.land-d.sent-honkLead))return names[w.b[d.by].team]+' caught it! +1';
  if(catchOpen(w))return 'CATCH! Aim for the center';
  return w.t>=20?'Fast hops!':w.t<4?'One duck · Both teams':'Get to the gold ring!'
 },
 init:pond,skill:honk,step:scatter,call:catchOpen,inRange,hud:pondHud,
 guide(w,p){
  const d=w.play.duck;
  if(p.chasing===d.turn)return {...pads[d.to],stop:soloChase(w,p)?.2:.34}
 },
 bot(w,p,i){
  const d=w.play.duck,aim=pads[d.to];
  if(w.t-d.sent<.22+.38*F.rand(d.turn*7+i))return [0,0,false];
  const wait=.11+.52*F.rand(d.turn*941+i*27);
  return [aim.x-p.x,aim.z-p.z,w.t>=d.land+wait&&ready(w,p)]
 },
 before(w){
  // A room already playing the old relay can finish after a deployment.
  if(!w.play.duck){delete w.play.ducks;pond(w)}
  w.play.sizes=counts(w)
 },
 speed(w,p){
  const n=w.play.sizes;
  // A solo player needs to cross the whole pond while two opponents
  // can split the pads. Only boost a guided chase to the current pad.
  if(soloChase(w,p)&&p.guideUntil>w.t&&p.chasing===w.play.duck.turn)return 8.08;
  return n[p.team]<n[1-p.team]?5.15+(.68/n[p.team]):5.15
 },
 hint(w,i){
  const d=w.play.duck;
  if(i<0)return catchOpen(w)?'Tap Catch inside the gold ring!':'Honk early to bump!';
  if(d.claims.some(c=>c.i===i))return 'Catch in!';
  if(!ready(w,w.b[i]))return w.b[i].guideUntil>w.t&&w.b[i].chasing===d.turn?
   'Chasing! Tap Catch in the ring!':'Tap Honk to chase the ring!';
  if(catchOpen(w))return 'Tap Catch now! Center wins ties';
  const p=w.b[i];
  return p.clearedTurn!==d.turn&&challenger(w,p,1.95,pads[d.to])?'Honk to bump!':'Wait for the duck…'
 },
 art:duckArt,
 fallback(ctx,w,project,me){
  ctx.save();
  for(const p of pads)disc(ctx,project,p,.91,'#67d889','#1aae83');
  const d=w.play.duck,b=pads[d.to],a=duckPlace(w,d);
  if(d.by>=0&&w.t-d.sent<.46)
   disc(ctx,project,pads[d.from],d.caughtRadius||catchRadius,w.b[d.by].team?'#03a9ff66':'#ff227766','#fff');
  disc(ctx,project,b,me<0?catchRadius:radiusFor(w,w.b[me]),catchOpen(w)?'#fff570':'#ffd118','#fff');
  if(catchOpen(w))disc(ctx,project,b,.52,'#92ffbb','#245a57');
  if(d.land>w.t){
   const [x,y]=project(b.x,b.z),[u,v]=project(a.x,a.z);
   ctx.setLineDash([3,5]);ctx.strokeStyle='white';ctx.lineWidth=4;ctx.beginPath();
   ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([])
  }
  ctx.restore()
 },
 foreground(ctx,w,project){
  const d=w.play.duck,time=w.visualT??w.t;
  const pos=duckPlace(w,d,time),[x,y,u]=project(pos.x,pos.z);
  ctx.save();ctx.translate(x,y-u*(.56+pos.arc*.67));ctx.scale(u,u);
  function oval(x,y,a,b,color,outline=true){
   ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,2*PI);
   ctx.fillStyle=color;ctx.fill();
   if(outline){ctx.lineWidth=.057;ctx.strokeStyle='#461e50';ctx.stroke()}
  }
  oval(0,.18,.57,.36,'#ffd126');
  oval(0,-.14,.47,.45,'#ffeb4d');
  for(const sign of [-1,1]){
   oval(.186*sign,-.2,.049,.077,'#32173e',false);
   oval(.276*sign,-.055,.063,.031,'#ff7775',false)
  }
  oval(0,.029,.197,catchOpen(w)?.123:.073,'#ff942d');
  ctx.restore()
 }
})
})();
