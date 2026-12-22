/* Direct clubhead tracing: address, backswing, reverse through impact, follow through. */
(function(root,factory){const E=typeof module==='object'?require('./golf-engine.js'):root.GolfSwing,V=factory(E);if(typeof module==='object')module.exports=V;else root.GolfGesture=V;})(typeof window==='object'?window:globalThis,E=>{
const radius=100,center={x:180,y:185},clamp=E.clamp;
function point(a,r=radius){return{x:center.x-r*1.4*Math.sin(a),y:center.y+r*1.4*Math.cos(a)};}
function input(e,b){return{x:((e.clientX-b.left)*360/b.width-center.x)/1.4,y:((e.clientY-b.top)*430/b.height-center.y)/1.4};}
class Swing{
 constructor(id='driver'){this.id=id;this.c=E.clubs[id];this.t=0;this.a=0;this.r=radius;this.peak=0;this.low=0;this.phase='back';this.hit=null;this.done=false;this.trace=[];this.lag=0;this.speed=0;this.headSpeed=0;this.backTime=0;this.current=E.pose(0,E.R,0);}
 cancel(reason='Released before contact — keep holding through the ball'){if(!this.hit){this.done=true;this.reason=reason;}}
 step(q){if(this.done)return;this.t+=E.dt;if(!Number.isFinite(q.a)||!Number.isFinite(q.r)){this.cancel('Invalid gesture');return;}const oldA=this.a,oldR=this.r;
 let a=clamp(q.a,-Math.PI,this.c.cap*E.rad),r=clamp(q.r,30,170);
 if(this.phase==='back'){if(a>this.peak){this.peak=a;this.backTime=this.t;}if(this.peak>5*E.rad&&a<this.peak-3*E.rad){this.phase='through';this.low=a;this.turnTime=this.t;}else a=Math.max(a,this.peak-3*E.rad);}
 else if(!this.hit){if(a>this.low+15*E.rad){this.cancel('One backswing, then sweep through');return;}this.low=Math.min(this.low,a);}
 this.a=a;this.r=r;const angular=(a-oldA)/E.dt,forward=Math.max(0,-angular*127);this.speed+=(forward-this.speed)*(1-Math.exp(-E.dt/.035));this.headSpeed=this.speed;this.current=E.pose(a,E.R+(r-radius)*.2,a);this.trace.push({a,r,t:this.t});
 if(!this.hit&&this.phase==='through'&&oldA>0&&a<=0){const fraction=oldA/(oldA-a),contactR=oldR+(r-oldR)*fraction,u=(contactR-radius)*.3;
 if(Math.abs(u)>E.W+E.ballRadius||this.speed<15){this.cancel('Miss — return through the ball');return;}
 const radial=clamp((r-oldR)/E.dt,-250,250),path=clamp(radial*.00045,-.12,.12),face=path*.6;
 const strike=E.strikeResponse(this.id,u,this.peak,this.speed,face,path),throughTime=this.t-(this.turnTime||0),rhythm=this.backTime/Math.max(.03,throughTime);
 this.hit={...strike,u,speed:this.speed,face,path,peak:this.peak,lag:0,t:this.t,pose:E.pose(0,E.R,0),rhythm,backswingPercent:this.peak/(this.c.cap*E.rad)*100};
 }
 if(this.t>8){this.done=true;if(!this.hit)this.reason='Swing timed out — try again';}return this.hit;
 }
}
function demo(deg=100,shape=0,id='driver',hz=120,tempo=.48){return E.demo(deg,0,id,hz,tempo).map(q=>({...q,r:radius+shape*10*Math.sin(q.a+.25)}));}
function replay(data,id='driver'){const s=new Swing(id);for(let t=E.dt;t<=data.at(-1).t+E.dt/2;t+=E.dt)s.step(E.at(data,t));return s;}
// Recommendation is simulated with the same contact, lie, bounce and roll model.
// A fixed reference tempo makes the mark useful without guaranteeing the result.
function guideTrace(deg,id,duration=id==='putter'?.22:id==='iron'?.20:.25){const out=[];for(let i=0;i<=Math.ceil((.65+duration)*240);i++){const t=i/240,a=t<.65?deg*E.rad*(1-Math.cos(Math.PI*t/.65))/2:deg*E.rad*(1-2*clamp((t-.65)/duration,0,1));out.push({t,a,r:radius});}return out;}
function recommend(id,options={}){const course=options.course;if(!course||!['approach','wedge','putt'].includes(course.mode))return null;let best=null,tempo=id==='putter'?.22:id==='iron'?.20:.25;const evaluate=deg=>{const swing=replay(guideTrace(deg,id,tempo),id);if(!swing.hit)return;const h=id==='putter'?swing.hit:E.challengeStrike(swing.hit),f=E.flight(h,id,{...options,aim:0,course:{...course,cup:false}});while(!f.ended)E.stepFlight(f);const error=Math.abs(f.x-course.target);if(!best||error<best.error)best={degrees:deg,error,distance:f.x,target:course.target,tempo,seconds:tempo/2,referenceSpeed:swing.hit.speed};};for(let deg=6;deg<=E.clubs[id].cap;deg+=2)evaluate(deg);evaluate(E.clubs[id].cap);const near=best.degrees;for(let deg=Math.max(6,near-2);deg<=Math.min(E.clubs[id].cap,near+2);deg+=.25)evaluate(deg);if(id==='iron'&&best.error>1){for(const faster of [.15,.10,.08]){tempo=faster;for(let deg=6;deg<=E.clubs[id].cap;deg+=.25)evaluate(deg);if(best.error<1)break;}}return best;}
// Target modes prioritize backswing length; tempo adds a small, bounded variation.
function guidedStrike(hit,id,guide,difficulty='normal'){if(!guide||!['iron','wedge'].includes(id))return E.challengeStrike(hit);
 const tolerance=E.difficulty.modes[E.difficulty.normalize(difficulty)].tolerance;
 const reference=guide.referenceSpeed*clamp(hit.peak/(guide.degrees*E.rad),.08,2.5);
 const speed=reference*clamp(Math.pow(Math.max(1,hit.speed)/reference,.08/tolerance),1-.015/tolerance,1+.035/tolerance);
 const base=E.strikeResponse(id,hit.u,hit.peak,speed,hit.face,hit.path);
 const efficiency=.80+.20*base.efficiency,ratio=efficiency/base.efficiency;
 return {...hit,...base,efficiency,velocity:base.velocity*ratio,ballMph:base.ballMph*ratio,smashFactor:E.clubs[id].smash*efficiency,gearCurve:base.gearCurve*.68,curve:base.deliveryCurve+base.gearCurve*.68,assisted:true,rawClubheadMph:hit.clubheadMph};
}
function draw(ctx,s,stage,guide=null,bounds={left:0,top:0,width:360,height:430},theme=null){
 const left=bounds.left,top=bounds.top,right=left+bounds.width,bottom=top+bounds.height;
 const circle=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();},line=(a,b,c,w=2)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();},label=(t,x,y,size=14,c='#e9f1df')=>{ctx.fillStyle=c;ctx.font=`500 ${size}px system-ui`;ctx.textAlign='center';ctx.fillText(t,x,y);},poly=(ps,c)=>{ctx.fillStyle=c;ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill();};
 const sky=ctx.createLinearGradient(0,0,0,290);sky.addColorStop(0,theme==='orbital'?'#17132d':theme==='tidal'?'#266582':theme==='redstone'?'#5d4350':'#344c60');sky.addColorStop(1,theme==='orbital'?'#354160':theme==='tidal'?'#8ab9b9':theme==='redstone'?'#c19065':'#8a8263');ctx.fillStyle=sky;ctx.fillRect(left,top,bounds.width,bounds.height);
 ctx.fillStyle=theme==='orbital'?'#303951':theme==='tidal'?'#226679':theme==='redstone'?'#805a3c':'#264c32';ctx.fillRect(left,268,bounds.width,bottom-268);
 if(!theme||theme==='heritage')for(let i=Math.floor(left/39);i<Math.ceil(right/39)+1;i++){const x=i*39-10,y=266+(i%3)*3;line({x,y:y+19},{x,y:y-18},'#4b4930',4);circle(x,y-12,23,'#143c2c');circle(x-6,y-17,19,'#295239');circle(x-12,y-24,11,'#446340');}
 if(theme==='orbital'){for(let i=0;i<64;i++)circle(left+(i*73.37)%bounds.width,top+(i*41.13)%Math.max(1,265-top),i%5?.7:1.5,i%3?'#e9e2ff':'#a6efdf');circle(290,70,25,'#77669e');ctx.strokeStyle='#b8a8d8';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(290,70,38,8,-.3,0,Math.PI*2);ctx.stroke();}if(theme==='redstone')for(let i=0;i<6;i++){const x=left+i*bounds.width/5;poly([[x-40,280],[x-27,230-i%3*12],[x+15,230-i%3*12],[x+35,280]],i%2?'#976746':'#714b39');}if(theme==='tidal'){for(const x of [left+30,right-28]){line({x,y:280},{x:x+10,y:233},'#75624b',4);for(const d of [-1,1])poly([[x+10,233],[x+d*29,241],[x+d*21,227],[x+10,230]],'#315d48');}}
 for(let i=0;i<5;i++){poly([[180+(i-2)*22,280],[180+(i-1)*22,280],[180+(i-1)*140*(bottom-280)/150,bottom],[180+(i-2)*140*(bottom-280)/150,bottom]],theme==='orbital'?(i%2?'#43516a':'#39465f'):theme==='redstone'?(i%2?'#6d8052':'#778a58'):theme==='tidal'?(i%2?'#3f856a':'#4b9375'):i%2?'#285638':'#305c3b');}
 line({x:0,y:302},{x:360,y:302},'#a6c3931c',1);
 ctx.fillStyle='#112e2670';ctx.beginPath();ctx.ellipse(180,331,54,12,0,0,Math.PI*2);ctx.fill();
 const cap=s.c.cap*E.rad,arc=(r,end,c,w,dash=[])=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.beginPath();ctx.arc(center.x,center.y,r,Math.PI/2,Math.PI/2+end,end<0);ctx.stroke();ctx.setLineDash([]);};
 arc(140,Math.PI*2,'#ccdfb510',25);arc(140,cap,'#e9d86b25',21);arc(140,Math.PI,'#bacec12b',1.5,[3,7]);arc(140,-Math.PI,'#b9d2c155',1.8,[3,7]);arc(140,cap,'#ead771',2.5);
 // Delicate outer guide and direction chevrons communicate a single sweep.
 arc(151,cap,'#79cbd27a',1.5);for(const a of [.9,-.9]){const p=point(a),d=a>0?-1:1;line({x:p.x-5,y:p.y+5*d},p,a>0?'#f1dc83':'#b9cfbd',2);line({x:p.x+5,y:p.y+5*d},p,a>0?'#f1dc83':'#b9cfbd',2);}
 for(let i=1;i<s.trace.length;i++){const a=s.trace[i-1],b=s.trace[i];line(point(a.a,a.r),point(b.a,b.r),b.t<(s.turnTime||Infinity)?'#ffe58f':'#86e4cb',3);}
 if(guide&&!s.hit){const a=guide.degrees*E.rad;line(point(a,91),point(a,110),'#11382f',7);line(point(a,91),point(a,110),'#83e6e8',3);}
 const head=point(s.a,s.r),hands={x:180+(head.x-180)*.34,y:245+(head.y-245)*.43};
 if(globalThis.GolfCharacters)globalThis.GolfCharacters.draw(ctx,{angle:s.a,hands,clubhead:head});
 const ball=point(0);if(!s.hit){circle(ball.x,ball.y,22,'#edd96916');circle(ball.x,ball.y,15,'#edd96925');circle(ball.x,ball.y,9,'#f5d963');circle(ball.x,ball.y,3,'#354534');}if(stage!=='ready'){circle(head.x,head.y,6,s.hit?'#93e3c8':'#f7e399');}
 ctx.save();ctx.translate(0,-Math.max(0,(bounds.safeBottom||0)-18));const phase=s.hit?3:s.phase==='through'?2:1;line({x:70,y:370},{x:290,y:370},'#8bbca44a',2);for(let i=1;i<=3;i++){const x=70+(i-1)*110;circle(x,370,15,i===phase?'#e5cc70':'#193c34');ctx.strokeStyle=i===phase?'#fae5a2':'#aac8b35c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,370,15,0,Math.PI*2);ctx.stroke();label(String(i),x,375,16,i===phase?'#263d32':'#dae9db');label(['Back','Top','Hit'][i-1],x,403,13,'#afc5b0');}
 ctx.restore();
 const title=stage==='ready'?(globalThis.GolfControls?.isMotion?'Tap Ready to swing':'Touch the ball to begin'):s.hit?(s.hit.rating||'Contact'):s.phase==='through'?'Sweep through the ball':'Take the club back';if(!s.hit&&globalThis.GolfControls?.isMotion){label(guide?'Phone backswing · '+Math.round(guide.degrees/s.c.cap*(s.id==='putter'?15:45))+'°':'Return through your starting position',180,106,11,'#d3ece2');}if(!s.hit&&!globalThis.GolfControls?.isMotion){ctx.fillStyle='#10262d80';ctx.beginPath();ctx.roundRect(94,122,172,38,9);ctx.fill();label(title,180,138,12);label(guide&&!s.hit?'Blue mark · '+Math.round(globalThis.GolfControls?.isMotion?guide.degrees/s.c.cap*(s.id==='putter'?15:45):guide.degrees)+'° backswing':stage==='ready'?'Back, then sweep through':Math.round(s.peak/E.rad)+'° backswing',180,152,10,'#c2dbd1');}
}

return{Swing,point,input,demo,replay,draw,recommend,guideTrace,guidedStrike,radius,center};});
