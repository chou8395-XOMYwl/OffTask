// Run the real pointer listeners with two independent pointer IDs. No synthesized
// clicks are required on the second finger. The test uses no browser globals.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url);
const elements={},handlers={};
function element(id){
 return elements[id]={classList:{toggle(){}},style:{},children:[],firstElementChild:{style:{}},
  addEventListener(type,fn){handlers[id+type]=fn},getContext:()=>({}),
  append(){},replaceChildren(){},contains:el=>el===elements[id],setPointerCapture(){},setAttribute(){},close(){},
  getBoundingClientRect:()=>({x:0,y:0,width:120,height:120})}
}
const storage={getItem:k=>k==='party-mute'?'1':null,setItem(){}};
const project=(x,z)=>[150+x*32,210+z*32,30];
let clock=100000,render,draw;
const env={URLSearchParams,crypto,location:{search:''},localStorage:storage,sessionStorage:storage,
 document:{...element('doc'),body:{classList:{toggle(){}}},getElementById:id=>['count','ability','clock'].includes(id)?null:elements[id]||element(id)},
 window:{PointerEvent:true},Date:{now:()=>clock},requestAnimationFrame:fn=>render=fn,
 setTimeout(){},clearTimeout(){},removeEventListener(){},addEventListener(){},PartyArt:{create:()=>({frame:(_,data)=>draw=data,project})}};
const load=(name,context)=>{
 const code=readFileSync('public/'+name+'.js','utf8');
 runInNewContext(name==='party'?code.replace('sound();paint();','globalThis.inspectForTest=inspectDrawing;sound();paint();'):code,context)
};
for(const file of ['party-core','party-world','party-taps','party-teams','party-turf','party-hide','party-dodge','party-festival','party-weather','party-coops','party-ballpit','party-bigboss','party-putt','party-volley','party-cookie','party-feet','party-soup','party-panic','party-paint','party-show','party-guide','party-motion','party-standings','party-five','party-traffic','party'])load(file,env);
const action=name=>({closest:()=>({dataset:{do:name}})});
await handlers.docclick({target:action('cpu0')});
handlers.padpointerdown({pointerId:12,target:elements.pad,clientX:60,clientY:12});
const held=elements.pad.firstElementChild.style.transform;
assert.ok(held.includes('-58%'));
let lastZ=Infinity;
for(const skill of ['jump','dance','fart','punch']){
 clock+=75;
 const tap={pointerId:43,isPrimary:false,button:0,target:action('skill'+skill),preventDefault(){}};
 handlers.skillspointerdown(tap);
 elements.world.onpointerup(tap);
 elements.world.onpointercancel(tap);
 render(clock);
 const body=draw.arenaState.b[0];
 assert.equal(elements.pad.firstElementChild.style.transform,held);
 assert.ok(body.z<lastZ&&body.vz<0&&body.air>0,'still running and airborne during '+skill);
 assert.equal(draw.world.fx.filter(e=>e.by===0&&e.kind===skill).length,1);
 lastZ=body.z
}
// Losing the renderer must not lose a held stick or restart this round.
{
 let created=0,prevented=0,flatDraw;
 env.PartyFallback=world=>{
  assert.equal(world,elements.world);
  created++;
  return {frame:(_,data)=>flatDraw=data,project}
 };
 const lost=()=>handlers.stagewebglcontextlost({preventDefault(){prevented++}});
 lost();lost();
 assert.equal(created,1);assert.equal(prevented,2);
 assert.ok(elements.stage.hidden&&elements.labels.hidden);
 render(clock+=75);
 assert.ok(flatDraw.arenaState.b[0].z<lastZ);
 const z=flatDraw.arenaState.b[0].z;
 elements.fallback={remove(){delete elements.fallback}};
 handlers.stagewebglcontextrestored();
 assert.ok(!elements.fallback&&!elements.stage.hidden&&!elements.labels.hidden);
 render(clock+=75);
 assert.ok(draw.arenaState.b[0].z<z);
 assert.equal(elements.pad.firstElementChild.style.transform,held)
}
elements.world.onpointerup({pointerId:12});
assert.equal(elements.pad.firstElementChild.style.transform,'translate(0%,0%)');
const art={THREE:require('./public/party-three.js'),window:{},document:{createElement:()=>({getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})}};
load('party-art',art);
const {heading}=art.window.PartyArt;
const slot={};
let time=0;
for(const [vx,vz] of [[0,1],[0,-1],[-1,-1],[-1,0],[-1,1],[1,1],[1,0],[1,-1]]){
 const yaw=heading(slot,{vx,vz},-1,7,1,time+=.12);
 const alignment=(Math.sin(yaw)*vx+Math.cos(yaw)*vz)/Math.hypot(vx,vz);
 assert.ok(alignment>.99999,'must face '+[vx,vz]);
 assert.equal(heading(slot,{vx:0,vz:0},-1,7,1,time+=.02),yaw)
}
console.log('Party controls passed: two simultaneous pointers, four actions in motion, independent releases, eight headings and idle direction.');

// Use the actual solo room and inspect its accepted launch in the replay.
const {world}=elements,{snapshot}=env.PartyCore;
let room;
env.PartyCore.snapshot=(...args)=>room=snapshot(...args);
const left=17,top=38;
world.getBoundingClientRect=()=>({left,top});
for(const width of [320,375,393,425]){
 world.clientWidth=width;
 for(const drift of [0,7,10,24]){
  await handlers.docclick({target:action('play1')});
  assert.equal(room.phase,'intro');
  clock=room.until;
  await handlers.docclick({target:action('ready')});
  assert.equal(room.phase,'aim');
  // The opposite bubble is directly above us with a 24px hit radius.
  const rival=room.start[2],[x,y]=project(rival.x,rival.z);
  const pointer=dy=>({pointerId:9,clientX:x+left,clientY:y+top+dy});
  const gesture=(start,move,end)=>{
   world.onpointerdown(pointer(start));
   world.onpointermove(pointer(move));
   world.onpointerup(pointer(end))
  };
  gesture(28,18,18);
  assert.equal(room.phase,'aim','starting outside and wobbling inside must cancel');
  gesture(0,48,9);
  assert.equal(room.phase,'aim','dragging out and back must cancel');
  gesture(22,22+drift,22+drift);
  assert.equal(room.phase,'run','starting inside the rival should launch');
  const [dx,dz]=room.last.moves[0];
  assert.ok(Math.abs(dx)<1e-6);
  if(drift<=10)assert.equal(dz,-1,'target the initial touch at width '+width);
  else assert.ok(dz>0&&dz<1,'a deliberate downward drag should launch downward at partial power')
 }
}
env.PartyCore.snapshot=snapshot;
console.log('Bubble Bump taps, canceled shots and drags passed on four phone widths.');

// Inspecting a drawing must never spend the player's one guess.
{
 let timer,shown,stopped=0;
 env.setTimeout=fn=>{timer=fn};
 env.clearTimeout=()=>{timer=null};
 env.document.createElement=()=>({getContext:()=>new Proxy({},{get:()=>()=>{}}),remove:()=>{shown=null}});
 env.document.body.append=node=>{shown=node};
 const button={isConnected:true},event={button:0,isPrimary:true,detail:1,preventDefault(){},stopPropagation(){stopped++}};
 env.inspectForTest(button,[10210,2446]);
 button.onpointerdown(event);button.onpointerup();button.onclick(event);
 assert.equal(stopped,0);assert.equal(timer,null);
 button.onpointerdown(event);timer();
 assert.equal(shown.id,'artPreview');button.onpointerup();button.onclick(event);
 assert.equal(stopped,1);assert.equal(shown,null);
 button.onpointerdown(event);button.onpointercancel();assert.equal(timer,null);
 assert.equal(env.PartyStandings.points(11000,16),'$11,000');
 assert.equal(env.PartyStandings.points(11),'11 pts')
}
