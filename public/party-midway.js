// The tabletop games have DOM or canvas stages. Match Spotlight's timing
// using the same room clock as their inputs. No new loop, canvas or timer.
(()=>{
 const quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const flash=new WeakMap(),boards=new WeakMap();
 function touch(el){
  if(!el?.animate||el.disabled)return;
  flash.get(el)?.cancel();
  const frames=quiet?[{outline:'3px solid #fff'},{outline:'3px solid transparent'}]:
   [{scale:'1'},{scale:'.91 .86',offset:.2},{scale:'1.04 1.06',offset:.62},{scale:'1'}];
  flash.set(el,el.animate(frames,{duration:170,easing:'ease-out'}))
 }
 function quick(root,s,p,ms){
  const g=s.game,q=s.quick;
  if(![11,15,27,28,29].includes(g))return;
  let state=boards.get(root);
  if(!state||state.turn!==s.turn||state.id!==g||state.open!==q.open||state.me!==s.me){
   state={turn:s.turn,id:g,open:q.open,me:s.me,phase:-1,score:p.score,at:p.at};
   boards.set(root,state);
   root.classList.remove('mwFinish','mwBonus','mwCrack','mwHit');
  }
  const active=ms>=q.open&&ms<q.end;
  const phase=active&&q.end-ms<=3000?1:0;
  if(phase!==state.phase){
   root.classList.toggle('mwFinish',!!phase);state.phase=phase
  }
  if(g===28&&q.rhythm){
   const k=globalThis.PartyCore.beats.slot(q,ms);
   const delta=ms-(q.first+k*q.beat);
   root.classList.toggle('mwCenter',active&&Math.abs(delta)<=q.center&&k>=0&&k<q.path.length)
  }else if(g===15&&q.hammer){
   const until=ms-q.hammer;
   const k=until>=0&&until<globalThis.PartyCore.taps.hammerMs;
   root.classList.toggle('mwStrike',k&&!p.slamAt&&p.at<=q.hammer-450&&ms-p.at>=500);
  }else if(g===27){
   const gold=q.gold?.find(a=>a.open>ms&&a.open-ms<=1050);
   root.classList.toggle('mwWarning',!!gold);
  }
  // Local hit feedback also appears for an accepted input predicted on
  // this frame. An authority echo with the same timestamp cannot fire twice.
  if(s.me<0)return;
  if(state.at!==p.at&&ms-p.at<400&&p.at>=q.open){
   state.at=p.at;
   state.until=ms+(g===15?105:186);
   state.kind=p.miss>=0?'mwCrack':p.score-state.score>1||p.express?'mwBonus':'mwHit';
   state.score=p.score;
   if(state.kind==='mwBonus')touch(root.querySelector('#raceScore'))
  }
  const show=ms<state.until?state.kind:'';
  if(state.show!==show){
   if(state.show)root.classList.remove(state.show);
   if(show)root.classList.add(show);
   state.show=show
  }
 }
 // Draw the local momentum arc only from the current replay frame.
 function bubbles(c,s,d,scene,ms){
  const aim=s.phase==='aim',tilt=scene.tilt||.86;
  if(!aim&&s.phase!=='run'||!(d.edge>0))return;
  for(const [i,p] of d.b.entries()){
   if(p.out||s.people[i]?.left)continue;
   const own=s.me===i;
   const danger=Math.hypot(p.x,p.z)>d.edge-.78;
   const [x,y,u]=scene.project(p.x,p.z);
   if(!Number.isFinite(x+y+u)||u<=0)continue;
   const fresh=d.tick-Math.max(p.bonk||-99,p.bank||-99);
   const hit=!aim&&fresh>=0&&fresh<18;
   if(!own&&!danger&&!hit)continue;
   const tint=hit?'#ffdf41':danger?'#ff5370':'#56ffe0';
   const angle=danger?Math.atan2(p.z,p.x):Math.PI*.5;
   const ripple=quiet?0:hit?fresh/18:.07*Math.sin(ms*.006);
   const radius=u*(.71+ripple*(hit?.47:1));
   c.save();c.lineCap='round';
   if(hit&&!quiet)c.globalAlpha=1-ripple;
   const arc=danger?1.18:hit?Math.PI:1.01;
   c.beginPath();c.ellipse(x,y,radius,radius*tilt,0,angle-arc,angle+arc);
   c.lineWidth=Math.max(4,u*.12);c.strokeStyle='#2b164e';c.stroke();
   c.lineWidth=Math.max(2,u*.064);c.strokeStyle=tint;c.stroke();c.restore()
  }
 }
 // Reward accurate strokes with a small cluster of flecks behind the
 // brush. The current mark and upcoming bends always remain unobstructed.
 function ink(c,tip,y,r,t,tint){
  c.save();c.lineCap='round';
  for(let j=0;j<4;j++){
   const f=quiet?.5:(Math.max(0,t)*2+j*.25)%1;
   const x=tip-r*(2.2+2.5*f),v=y+(j%2?1:-1)*r*(.55+Math.sin(f*Math.PI)*(1+.23*j));
   const k=(1-f)*r*.53;
   c.globalAlpha=.96*(1-f*f);
   c.beginPath();c.moveTo(x-k,v);c.lineTo(x+k,v);c.moveTo(x,v-k);c.lineTo(x,v+k);
   c.lineWidth=2.6;c.strokeStyle=j%2?tint:'#0b9670';c.stroke()
  }
  c.restore()
 }
 // Stamps on the drawing pad use the exact 100-square coordinate system
 // of the final TV drawing. Fit inside the page, preserving stroke breaks.
 function place(shape,x,y,scale){
  const xs=shape.map(a=>a%100),ys=shape.map(a=>Math.floor(a%10000/100));
  const cx=(Math.min(...xs)+Math.max(...xs))*.5,cy=(Math.min(...ys)+Math.max(...ys))*.5;
  const shift=(p,center,span)=>Math.min(98-(Math.max(...span)-center)*scale,Math.max(1+(center-Math.min(...span))*scale,p));
  const left=shift(x,cx,xs),top=shift(y,cy,ys);
  return shape.map((a,i)=>(a>=10000?10000:0)+Math.round(left+(xs[i]-cx)*scale)+100*Math.round(top+(ys[i]-cy)*scale))
 }
 function stamps(el,shape,refresh,commit){
  const row=el.previousElementSibling;
  if(!row?.classList.contains('stampRow'))return;
  for(const btn of row.querySelectorAll('[data-do^="stamp"]')){
   let drag=null,prevent=false;
   const k=Number(btn.dataset.do.slice(5));
   const end=(e,done)=>{
    if(!drag||e.pointerId!==drag.id)return;
    const shape=drag.placed;
    prevent=drag.moved;drag=null;
    if(!prevent)return;
    el.classList.remove('mwStamp');refresh();
    if(done&&shape){commit(k,shape);touch(btn)}
   };
   btn.onpointerdown=e=>{
    if(e.button>0||e.isPrimary===false)return;
    prevent=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    btn.setPointerCapture?.(e.pointerId)
   };
   btn.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||!el.isConnected)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10)return;
    drag.moved=true;
    const rect=el.getBoundingClientRect();
    const x=(e.clientX-rect.left)*100/rect.width,y=(e.clientY-rect.top)*100/rect.height;
    const valid=x>=0&&x<=100&&y>=0&&y<=100;
    drag.placed=null;refresh();el.classList.toggle('mwStamp',valid);
    if(!valid)return;
    const points=drag.placed=place(shape(k),x,y,k===3?.82:.51);
    const c=el.getContext('2d');c.save();c.strokeStyle='#06906e';c.lineWidth=6;
    c.lineJoin=c.lineCap='round';c.beginPath();
    for(const a of points)c[a>=10000?'moveTo':'lineTo'](3*(a%100),3*Math.floor(a%10000/100));
    c.stroke();c.restore()
   };
   btn.onpointerup=e=>end(e,true);
   btn.onpointercancel=btn.onlostpointercapture=e=>end(e,false);
   btn.onclick=e=>{
    if(!prevent||!e.detail)return;
    e.preventDefault();e.stopPropagation();prevent=false
   }
  }
 }
 globalThis.PartyMidway={quick,touch,bubbles,ink,place,stamps}
})();
