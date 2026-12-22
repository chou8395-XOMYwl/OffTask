/* In-course planning. Pointer movement changes aim only; the swing still makes the shot. */
(()=>{'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const yardage=d=>d<10?(d*3).toFixed(1)+' ft':Math.round(d)+' yd';
// Reference full swing on level, open turf. Never changes the actual hole or shot.
const rangeCache=new Map();
function fullSwingRange(id,lie='fairway',difficulty='normal',shape=0){
 const D=DailyGolf,E=GolfSwing,A=GolfGesture,club=D.bag.find(c=>c.id===id),putt=club.base==='putter';shape=putt?0:shape;
 const key=[id,lie,difficulty,shape].join(':');if(rangeCache.has(key))return rangeCache.get(key);
 const turf={length:3000,width:5000,bend:0,elevation:0,slope:0,green:putt?5000:1,cup:{x:3000,y:0},hazards:[],objects:[],startLie:lie,difficulty};
 const result=D.simulate(turf,{x:0,y:0},{club:id,aim:0,shape,samples:A.guideTrace(E.clubs[club.base].cap,club.base)});
 const range={name:club.name,putt,carry:result.carry,total:result.total,lie};if(rangeCache.size>100)rangeCache.clear();rangeCache.set(key,range);return range;
}
function create({host,bar,get,setTarget,setShape,recalculate,drawMap,preview,onToggle}){
 let opened=false,drag=null,transform=null,lastKey='',pending=false;
 const panel=document.createElement('section');panel.id='shot-planner';panel.hidden=true;panel.setAttribute('aria-label','Plan your shot');
 panel.innerHTML='<div class="planner-heading"><div><b id="planner-hole"></b><span id="planner-source"></span></div><button type="button" id="planner-close">Swing view</button></div><div class="planner-distances"><div><small>To target</small><strong id="planner-distance"></strong></div><div><small>Target to pin</small><strong id="planner-left"></strong></div><div><small>Target lie</small><strong id="planner-lie"></strong></div></div><div class="planner-club-range"><div><b id="planner-range-title"></b><span id="planner-range-numbers"></span></div><span id="planner-range-status" role="status"></span><small>Clean full swing · level ground · distance varies</small></div><div class="planner-map-wrap"><canvas id="planner-map" tabindex="0" aria-label="Drag or tap to aim. Arrow keys move the target; Shift moves more precisely."></canvas><span class="planner-drag-hint">Drag target · tap anywhere</span></div><div class="planner-routes" aria-label="Suggested targets"></div><p id="planner-feedback" role="status"></p><details class="planner-info"><summary>Hole guide & map key</summary><p id="planner-tip"></p><p>Gold: aim target. Mint: expected finish at blue-mark power. White: distance left to the pin. Blue dotted arc: estimated full-swing carry (roll for putter), before hazards or slopes. Your swing determines the actual shot.</p></details>';
 host.append(panel);
 const shapeBar=document.createElement('section');shapeBar.className='inline-shot-shape';shapeBar.setAttribute('aria-label','Shot shape');shapeBar.innerHTML='<div class="inline-shape-options" role="group" aria-label="Shot shape"><button type="button" data-inline-shape="-35">Draw</button><button type="button" data-inline-shape="0">Straight</button><button type="button" data-inline-shape="35">Fade</button></div><label class="inline-curve" hidden><span>Curve <output></output></span><input type="range" min="1" max="100" step="1" value="35" aria-label="Curve strength"></label>';
 bar.after(shapeBar);
 const q=s=>panel.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),curve=shapeBar.querySelector('input'),curveLabel=shapeBar.querySelector('label');
 function refresh(){lastKey='';render();}
 function commit(){if(!pending)return;pending=false;recalculate();refresh();}
 function toggle(value=!opened){const state=get();if(value&&!state?.ready)return;commit();opened=value;panel.hidden=!opened;host.classList.toggle('planning',opened);q('.planner-info').open=false;onToggle?.(opened);refresh();if(opened)canvas.focus({preventScroll:true});}
 q('#planner-close').onclick=()=>toggle(false);
 function move(event){const state=get();if(!state?.ready||!transform)return;const rect=canvas.getBoundingClientRect(),x=clamp(event.clientX-rect.left,18,rect.width-18),y=clamp(event.clientY-rect.top,18,rect.height-18),point=transform.world(x,y);if(distance(point,state.ball)<1)return;setTarget(point,true);pending=true;refresh();}
 canvas.onpointerdown=e=>{if(!get()?.ready||drag!==null)return;e.preventDefault();drag=e.pointerId;canvas.setPointerCapture(drag);move(e);};
 canvas.onpointermove=e=>{if(e.pointerId!==drag)return;e.preventDefault();move(e);};
 const end=e=>{if(e.pointerId!==drag)return;if(e.type==='pointerup')move(e);drag=null;commit();};
 canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=e=>{if(drag!==null)end(e);};
 canvas.onkeydown=e=>{if(e.key==='Escape'){toggle(false);return;}const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta||!transform||!get()?.ready)return;e.preventDefault();const state=get(),p=transform.p(state.target.x,state.target.y),step=e.shiftKey?2:10,rect=canvas.getBoundingClientRect();setTarget(transform.world(clamp(p.x+delta[0]*step,18,rect.width-18),clamp(p.y+delta[1]*step,18,rect.height-18)),true);pending=true;commit();};
 shapeBar.querySelectorAll('[data-inline-shape]').forEach(button=>button.onclick=()=>{if(!get()?.ready)return;setShape(Number(button.dataset.inlineShape));refresh();});
 curve.oninput=()=>{const state=get();if(!state?.ready)return;setShape(Math.sign(state.shape)*Number(curve.value),true);pending=true;refresh();};curve.onchange=commit;curve.onblur=commit;
 window.addEventListener('blur',()=>{drag=null;commit();});
 function render(){const state=get();if(!state)return;if(!state.ready&&opened)toggle(false);shapeBar.hidden=!state.controlsVisible||!state.canShape;const shape=state.putt?0:state.shape;
 const key=JSON.stringify([opened,state.key,state.ready,state.target,state.club,shape,state.guide?.degrees,state.guide?.error,pending,host.clientWidth,host.clientHeight]);if(key===lastKey)return;lastKey=key;
 shapeBar.querySelectorAll('[data-inline-shape]').forEach(b=>{b.disabled=state.putt||!state.ready;b.setAttribute('aria-pressed',String(Math.sign(Number(b.dataset.inlineShape))===Math.sign(shape)));});curve.disabled=!state.ready;curveLabel.hidden=!shape;curve.value=Math.abs(shape)||35;shapeBar.querySelector('output').textContent=Math.abs(shape)+'%';
 if(!opened)return;
 q('#planner-hole').textContent=state.hole.name;q('#planner-source').textContent=state.hole.inspiration?(state.hole.inspiration.startsWith('Original · ')?state.hole.inspiration:state.hole.inspiration.startsWith('Classic course strategy · ')?state.hole.inspiration.replace('Classic course strategy · ','Original · '):'Inspired by '+state.hole.inspiration):'Plan the route, then make your swing';
 q('#planner-distance').textContent=yardage(distance(state.ball,state.target));q('#planner-left').textContent=yardage(distance(state.target,state.hole.cup));const lie=state.surface(state.target);q('#planner-lie').textContent=lie==='out'?'Out of bounds':lie==='water'&&state.hole.worldTheme==='orbital'?'Void':lie[0].toUpperCase()+lie.slice(1);q('#planner-lie').dataset.hazard=String(lie==='water'||lie==='out');
 const routes=q('.planner-routes');const routeKey=state.key;if(routes.dataset.key!==routeKey){routes.dataset.key=routeKey;routes.replaceChildren();const targets=[{label:'Pin',...state.hole.cup},...(state.hole.islands?.map(i=>({...i,label:i.points+' pts'}))||state.hole.routes||[])];for(const target of targets){const b=document.createElement('button');b.type='button';b.textContent=target.label;b.onclick=()=>{if(!get()?.ready)return;setTarget(target);refresh();};routes.append(b);}}
 q('#planner-tip').textContent=state.hole.tip||'Aim around hazards. Choose your club for the target distance.';
 const range=state.range(),targetDistance=distance(state.ball,state.target),short=targetDistance-range.total,rangeStatus=q('#planner-range-status'),format=n=>range.putt?Math.round(n*3)+' ft':Math.round(n)+' yd';
 q('#planner-range-title').textContent='Est. full swing';q('.planner-club-range').title=range.name+' · clean full swing on level ground; distance varies';q('#planner-range-numbers').textContent=range.putt?'Roll '+format(range.total):'Carry '+format(range.carry)+' · total '+format(range.total);rangeStatus.textContent=short>1?'Target ~'+format(short)+' beyond range':targetDistance>range.carry+1&&!range.putt?'Within range with roll':'Within estimated range';rangeStatus.dataset.beyond=String(short>1);
 const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(w<1||h<1)return;const d=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
 transform=drawMap(ctx,w,h,pending?null:preview(),state.target);
 // A distance reference, not a guarantee of clearing obstacles or holding a green.
 const bearing=Math.atan2(state.target.y-state.ball.y,state.target.x-state.ball.x),radius=range.putt?range.total:range.carry;ctx.save();ctx.strokeStyle='#87ceee';ctx.lineWidth=1.5;ctx.setLineDash([2,5]);ctx.beginPath();for(let i=0;i<=50;i++){const a=bearing-.65+i*1.3/50,p=transform.p(state.ball.x+Math.cos(a)*radius,state.ball.y+Math.sin(a)*radius);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.stroke();ctx.restore();
 const target=transform.p(state.target.x,state.target.y),pin=transform.p(state.hole.cup.x,state.hole.cup.y);ctx.save();ctx.strokeStyle='#eaf3e0';ctx.lineWidth=1.5;ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(target.x,target.y);ctx.lineTo(pin.x,pin.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#132d27b3';ctx.strokeStyle='#f5dd94';ctx.lineWidth=2;ctx.beginPath();ctx.arc(target.x,target.y,20,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(target.x,target.y,7,0,Math.PI*2);ctx.stroke();for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){ctx.beginPath();ctx.moveTo(target.x+dx*24,target.y+dy*24);ctx.lineTo(target.x+dx*29,target.y+dy*29);ctx.stroke();}ctx.restore();
 canvas.setAttribute('aria-label','Aim target '+yardage(distance(state.ball,state.target))+', '+yardage(distance(state.target,state.hole.cup))+' left to pin. '+lie+'. Drag or use arrow keys to move; Shift for fine aim.');
 const feedback=q('#planner-feedback');feedback.textContent=pending?'Release to update the recommended backswing':!state.guide?'Choose a club that can reach this target':state.guide.waterSafe===false?'Carry margin is tight. Change club or choose a safer target.':'Blue mark '+Math.round(state.guide.degrees)+'° · expected finish '+yardage(state.guide.error)+' from target';
 }
 return{toggle,render,refresh,commit,get open(){return opened;}};
}
window.GolfPlanner={create,distance,yardage,fullSwingRange};
})();
