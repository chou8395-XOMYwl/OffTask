// Drive the public TV snapshots through the same camera, model pool and
// instanced stroke geometry as the live game. Only DOM + GPU I/O are stubbed.
import {restoreBriefing} from './scripts/party-legacy-room.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
const T=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},gradient=()=>({addColorStop:noop});
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
const classes=new Set(),labels=[],props={};
function element(){
 return {style:{setProperty:(key,value)=>props[key]=value},classList:{
  add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),
  toggle:(k,on)=>on?classes.add(k):classes.delete(k)
 },getContext:()=>ctx,append:t=>labels.push(t),querySelector:()=>null}
}
const main=Object.assign(element(),{clientWidth:1280,clientHeight:720,getBoundingClientRect:()=>({top:0,left:0})});
const header={offsetTop:0,offsetHeight:69},bar={offsetTop:670};
const track={getBoundingClientRect:()=>({top:151,left:110,width:1060,height:357})};
const panel=Object.assign(element(),{parentElement:main,clientHeight:181,offsetHeight:181,scrollHeight:181});
const ids={gameHeader:header,bar,labels:element()};
const canvas={clientWidth:1280,clientHeight:380};
let scene,cam,frames=0;
class Renderer{
 setSize(){}setPixelRatio(){}
 render(s,c){
  scene=s;cam=c;scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
  scene.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));frames++
 }
}
const sandbox={window:null,THREE:{...T,WebGLRenderer:Renderer},PartyCore:C,
 matchMedia:()=>({matches:false}),devicePixelRatio:1,document:{body:element(),createElement:element,
  getElementById:k=>ids[k],querySelector:()=>ids.labels}};
sandbox.window=sandbox;
for(const script of ['party-theater','party-studio','party-art'])
 runInNewContext(readFileSync('public/'+script+'.js','utf8'),sandbox,{filename:script+'.js'});
const studio=sandbox.PartyStudio,stage=sandbox.PartyArt.create(canvas);
function show(view,t,overflow=false){
 const run=['bet','race'].includes(view.phase);
 classes.clear();
 panel.scrollHeight=panel.clientHeight+Number(overflow)*30;
 panel.querySelector=k=>k==='#race'&&run?track:k==='.crowd'&&!run?element():null;
 studio.style(view,panel);
 const web=classes.has('studioSprint');
 canvas.clientWidth=web?parseFloat(props['--sprintWidth']):main.clientWidth;
 canvas.clientHeight=parseFloat(props[web?'--sprintHeight':'--studioHeight']);
 if(run){
  const elapsed=t-view.since;
  assert.equal(studio.sprint(view,elapsed/1000,C.boostGold(elapsed)),!overflow);
  assert.equal(web,!overflow)
 }
 stage.frame(t/1000,{game:view.game,me:view.me,phase:view.phase,people:view.people,now:t})
}
function start(n,g){
 const room={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char})),input:{}};
 C.lobby(room,10000);assert.ok(restoreBriefing(room,g,10001));C.update(room,room.until);
 return room
}
for(const g of [12,18,20,22,23]){
 const s=start(12,g),tv=C.snapshot(s,-1,false,s.since);
 assert.equal(tv.card,null);
 show(tv,tv.since);
 assert.equal(labels.filter(el=>!el.hidden&&el.className.startsWith('studioName')).length,12);
 for(const p of tv.people)p.ready=true;
 for(let i=0;i<=6;i++){
  if(g===12)for(const p of tv.people){p.fitted=Math.min(4,i);if(i>=4)p.ignition=tv.since+800}
  show(tv,tv.since+i*200)
 }
 assert.equal(labels.filter(el=>!el.hidden&&el.className.includes('locked')).length,12)
}
// Fly four rockets, including a late launch, and leave two on the pad.
{
 const s=start(6,12),{red}=s.extra.jet;
 for(let i=0;i<4;i++){
  const at=red-1-i*1000;
  assert(C.accept(s,i,{body:i%3,boost:2,at},at))
 }
 C.update(s,s.until);
 const tv=C.snapshot(s,-1,false,s.since);
 assert.equal(tv.people.filter(p=>p.boom).length,2);
 for(const age of [0,180,340,710,930])show(tv,tv.since+age)
}
const stroke=[10425,232,630,6387,7862,8167,8590,3847,19106,4545];
const pt=new T.Vector3(),joint=new T.Matrix4();
for(const n of [3,8,12]){
 const s=start(n,18);
 for(let i=0;i<n;i++)assert.ok(C.accept(s,i,stroke,s.since+300));
 C.update(s,s.until);assert.equal(s.phase,'bet');
 const bet=C.snapshot(s,-1,false,s.since);
 assert.ok(bet.race.every(o=>o.speed===undefined));
 show(bet,s.since+50,true);show(bet,s.since+50);
 const head=scene.getObjectByName('sprintPart0_0');
 const body=scene.getObjectByName('sprintPart0_1');
 assert.notEqual(head.children[1].material,body.children[1].material);
 assert(body.scale.x<1);show(bet,s.since+800);
 assert.equal(body.scale.x,1);assert(Math.abs(body.position.x)<1e-6);
 for(let i=0;i<n;i++)assert.ok(C.accept(s,i,i%bet.race.length,s.since+300));
 C.update(s,s.until);assert.equal(s.phase,'race');
 // Exercise a sole winner and simultaneous two- and three-way ties.
 for(const seat of n===3?[0]:s.people.map((_,i)=>i))Object.assign(s.people[seat],{stamp:s.since+900,emote:2});
 C.update(s,s.since+900);
 const tv=C.snapshot(s,-1,false,s.since);
 // Light every lane and carry the actual drawings over all three obstacles.
 const clears=tv.race.map((_,j)=>C.sprintObstacle(j,0).close);
 for(let j=0;j<clears.length;j++){
  const gate=C.sprintObstacle(j,0);
  show(tv,s.since+gate.open-1);
  const cue=scene.getObjectByName('jumpCue'+j);
  assert(!cue.visible);
  show(tv,s.since+gate.open);assert(cue.visible);
  const lit=cue.children[1].material;
  pt.setFromMatrixPosition(cue.matrixWorld).project(cam);
  assert(Math.abs(pt.x)<.96&&Math.abs(pt.y)<.98,'jump cue is on the track');
  tv.jumps[tv.backers[j][0]]=1;
  show(tv,s.since+gate.open+70);
  assert.notEqual(cue.children[1].material,lit,'first clear gets immediate light');
  show(tv,s.since+gate.close);
  assert(!cue.visible);
  tv.jumps.fill(0)
 }
 for(const elapsed of [0,750,1350,1820,2700,4350,6000,...clears,8500]){
  tv.jumps.fill(elapsed>6000?1:0);
  show(tv,s.since+elapsed);
  const boxes=[];
  scene.traverseVisible(o=>{
   if(!o.isInstancedMesh)return;
   boxes.push(o.count);
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,joint);pt.setFromMatrixPosition(joint).applyMatrix4(o.matrixWorld).project(cam);
    assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y),Math.abs(pt.z))<1,'drawn parts must stay on the track')
   }
  });
  assert.equal(boxes.length,tv.race.reduce((v,r)=>v+4*r.pieces.filter(p=>p.length).length,0));
  assert.ok(boxes.every(n=>n>0&&n<=260))
 }
 const order=tv.race.map((roster,j)=>sandbox.PartyTheater.progress(C.sprintFinishMs/1000,roster.speed,Math.max(...tv.race.map(v=>v.speed)),j,C.sprintFinishMs/1000));
 const first=order.flatMap((x,i)=>x===1?[i]:[]);
 assert.deepEqual(first,n===3?[0]:n===8?[0,1]:[0,1,2]);
 assert.deepEqual(first,tv.winners);
 assert.equal(tv.winner,n===3?0:-1)
}
console.log('Verified all nine social stages, private submissions, public 3D drawings, fitting and fallback in',frames,'frames');

// At the first playable frame even the fastest sled and latest spring
// have separate silhouettes. At the end both renderers reach contact.
for(let j=0;j<3;j++){
 const {open,close}=C.sprintObstacle(j,0);
 const d=sandbox.PartyTheater.progress(open/1000,1,1,j,C.sprintFinishMs/1000);
 const gate=C.sprintObstacle(j,open);
 assert(gate.lit&&!C.sprintObstacle(j,open-1).lit);
 for(const width of [544,701,1376]){
  const x=119+d*(width-235);
  assert(gate.travel*Math.min(250,width-x-68)>41+18+10,'3D obstacle clear of sled');
 }
 const x=103+380*d;
 assert(gate.travel*Math.min(216,490-x)>32+15+4,'2D obstacle clear of sketch');
 assert.equal(C.sprintObstacle(j,close).travel,0);
 assert(!C.sprintObstacle(j,close).lit)
}
console.log('Drawn Together camera and obstacle clearance passed in every lane.');
