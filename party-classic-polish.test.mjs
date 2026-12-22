// Cross-screen rules where a neutral controller, crowd size or app lag used
// to change the meaning of a team win. Use real world ticks and snapshots.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
import './public/party-handset.js';
const C=globalThis.PartyCore;
let seed=169;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function start(game,n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{},partyMode:'couch'};
 C.lobby(s,10000);assert(C.intro(s,game,10100));
 s.series={round:1,rounds:1};
 C.update(s,s.until);return s
}
const view=(s,i=-1)=>C.snapshot(s,i,i===0,s.world?.at??s.since);
const step=s=>C.update(s,s.until);

// A never-targeted toy who tapped Wake up shares the win. An idle
// teammate connected to the room cannot earn that award by sending zeros.
for(const n of [4,8,12]){
 const s=start(8,n),w=s.world,k=w.lead,idle=(k+1)%n;
 for(let i=0;i<n;i++)if(i!==k){
  C.drive(w,i,[0,0]);
  assert.equal(w.b[i].started,false);
  if(i===idle)continue;
  C.use(w,i,'skill');
  assert.equal(w.b[i].started,true);assert.equal(w.b[i].wait,0);
  assert.equal(w.b[i].flash,'Ready!')
 }
 for(let grab=0;grab<5;grab++){
  C.drive(w,k,[0,0],'skill');
  C.update(s,w.at+C.clawTiming.drop+C.clawTiming.result)
 }
 assert.equal(s.phase,'done');
 assert.deepEqual(s.outcome,{claw:k,catches:0,misses:5});
 assert.deepEqual(s.people.map(p=>p.earned),s.people.map((_,i)=>i===k?1:i===idle?0:10))
}
// A toy can still dodge on its very first press when the target is red.
{
 const s=start(8,4),w=s.world,k=w.lead,j=(k+1)%4;
 Object.assign(w.b[j],{x:.4,z:0});
 C.drive(w,k,[0,0],'skill');C.drive(w,j,[0,0],'skill');
 assert.ok(w.b[j].boost>0);C.tick(s,w.at+C.clawTiming.drop);
 assert.equal(w.claw.misses,1)
}
// The bell number and turn direction change on the controller immediately
// after service. Personal points remain visible, even on a controller.
{
 const s=start(5,12),w=s.world;
 const bells=w.items.map((_,i)=>C.bellNumber(i));
 assert.deepEqual(bells,[4,5,6,1,2,3]);
 const labels={controlSeat:{},viewSwitch:{dataset:{}},myCounter:{},bellRoute:{}};
 globalThis.document={body:{classList:{toggle(){}}}};
 const pad=PartyHandset.create({$:key=>labels[key],face:()=>'',esc:v=>v,sheet:()=>null});
 const i=0,p=w.b[i],q={...view(s,i),screenOn:true,code:'CUPS'};
 pad.update(q);assert.ok(pad.big);pad.tick(w,q);
 const old=labels.bellRoute.textContent;
 assert.equal(old,'Bell 4 →');assert.equal(labels.myCounter.textContent,'0 pts');
 const dest=w.items[p.table];
 C.drive(w,i,[1,0]);Object.assign(p,{x:dest.x,z:dest.z});
 C.tick(s,w.at+50);pad.tick(w,q);
 assert.equal(labels.bellRoute.textContent,'Bell 2 ←');
 assert.equal(labels.myCounter.textContent,'3 pts');
 assert.ok(view(s).world.b.every((a,j)=>a.table===w.b[j].table));
 const memory=new Map();
 globalThis.sessionStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 pad.toggle(q);assert.equal(pad.big,false);
 const reload=PartyHandset.create({$:key=>labels[key],face:()=>'',esc:v=>v,sheet:()=>null});
 reload.update(q);assert.equal(reload.big,false);
 reload.update({...q,code:'BOWL'});assert.ok(reload.big);
 reload.update(q);assert.equal(reload.big,false);
 reload.toggle(q);assert.ok(reload.big);
 assert.equal(memory.size,0);
 delete globalThis.sessionStorage;
 delete globalThis.document
}
// Camera position is predictable from public state alone. The seed stays
// private and the middle stops still vary beyond the original four mirrors.
{
 const paths=new Set();
 for(let trial=0;trial<24;trial++){
  const s=start(7,4),w=s.world,v=view(s);
  assert.equal(v.world.seed,undefined);
  paths.add(w.photoPath.join(''));
  assert.equal(new Set(w.photoPath).size,7);
  assert.equal(w.photoPath[0],0);assert.equal(w.photoPath.at(-1),6);
  for(let i=1;i<7;i++){
   const {x,z}=w.items[0],next=w.born+w.flash*1000;
   C.tick(s,next);C.tick(v,next);
   assert.deepEqual(v.world.items[0],w.items[0]);
   const dist=Math.hypot(x-w.items[0].x,z-w.items[0].z);
   assert.ok(dist>2.25&&dist<=6.8)
  }
 }
 assert.ok(paths.size>=12)
}
console.log('Classic polish passed toy participation, paired bell directions and 24 camera paths.');
// Exercise TV and personalized overlays with the actual serialized room.
await import('./public/party-scenery.js');
await import('./public/party-karts.js');
function reactions(s,seat=-1,quiet=false){
 const v=view(s,seat),w=v.world,labels=[];
 const c=new Proxy({fillText:t=>labels.push(t)}, {get:(o,k)=>o[k]??(()=>{})});
 const project=(x,z,y=0)=>[640+x*53,360+z*45-y*20,53];
 if(w.g!==13)PartyScenery.hud(c,1280,720,v,w,w.at,{project},quiet);
 else if(seat<0)PartyKarts.tv(c,1280,720,w.b,project,false,w.born,v);
 else PartyKarts.local(c,1280,720,w.b[seat],seat+1,project,false,v);
 return labels
}
{
 const s=start(8,12),w=s.world,j=(w.lead+1)%12;
 assert.equal(reactions(s).filter(v=>v==='Zz').length,11);
 C.drive(w,j,[1,0]);assert.equal(w.b[j].awakeAt,w.t);
 assert(reactions(s,j,true).includes('✓'));
 C.tick(s,w.at+600);
 assert(!reactions(s).includes('✓'))
}
{
 const s=start(4,4),w=s.world,j=(w.lead+1)%4;
 Object.assign(w.b[w.lead],{x:0,z:0});Object.assign(w.b[j],{x:1,z:0});
 C.use(w,j,'skill');assert.equal(w.saveBell?.by,j);
 assert(reactions(s).includes('DING!'));
 assert(reactions(s,j,true).includes(C.icons[s.people[j].char]))
}
{
 const s=start(5,12),w=s.world;
 assert.deepEqual(reactions(s),w.b.map(p=>String(C.bellNumber(p.table))));
 assert.deepEqual(reactions(s,2),[String(C.bellNumber(w.b[2].table))])
}
{
 const s=start(6,4),w=s.world;
 Object.assign(w.b[0],{x:0,z:0});Object.assign(w.b[1],{x:1,z:0});
 C.use(w,0,'skill');
 assert(reactions(s).includes('BAM!'));assert(reactions(s,0,true).includes('+1'))
}
{
 const s=start(7,4),w=s.world;
 C.tick(s,w.born+w.flash*1000-50);
 Object.assign(w.b[0],{x:w.items[0].x,z:w.items[0].z,started:true});
 C.tick(s,w.at+50);assert.equal(w.highlight.center,0)
}
{
 const s=start(13,12),w=s.world;
 const labels=reactions(s);
 for(const player of s.people)assert(labels.includes(C.icons[player.char]));
 for(let t=0;t<400&&!w.pass;t++){
  w.b.forEach((p,k)=>{if((t+5*k)%51===0)C.drive(w,k,[0,0],'skill')});
  C.tick(s,w.at+50)
 }
 assert(w.pass);assert.notEqual(w.pass.by,w.pass.over);
 C.tick(s,w.at+200);
 assert(reactions(s).includes('↑'+w.pass.place));
 assert(reactions(s,w.pass.over).some(v=>v.includes('↓'+(w.pass.place+1))))
}
console.log('Shared arena feedback passed in TV, seat and reduced-motion views.');

// Converging runners must not displace the destination number. Check all
// six TV pins and the corresponding private pin after a route change.
{
 const s=start(5,12),w=s.world;
 const scene={project:(x,z)=>[640+x*93,360+z*76,93]};
 for(const p of w.b)Object.assign(p,{x:w.items[0].x,z:w.items[0].z,table:0});
 for(const seat of [-1,0]){
  const labels=[];
  const c=new Proxy({fillText:(...args)=>labels.push(args)}, {get:(o,k)=>o[k]??(()=>{})});
  PartyScenery.bellPins(c,1280,720,view(s,seat).world,seat,scene);
  assert.equal(labels.length,seat<0?6:1);
  labels.forEach(([name,x,y],i)=>{
   const bell=w.items[i],[a,b]=scene.project(bell.x,bell.z);
   assert.equal(name,String(C.bellNumber(i)));assert.equal(x,a);assert(y<b-35&&y>0)
  })
 }
}

// Exercise the same callouts that steer paired controllers and the shared
// screen during a crowded drop, a late dodge and a multi-target swing.
{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync('public/party.js','utf8');
 const cue=new Function('C',source.slice(source.indexOf('function clawHint('),source.indexOf('function clawSummary('))+';return clawHint')(C);
 const prompt=new Function('C',source.slice(source.indexOf('function inReach('),source.indexOf('function rules('))+';return job')(C);
 const s=start(8,4),w=s.world,k=w.lead,a=(k+1)%4,b=(k+2)%4;
 Object.assign(w.b[a],{x:.32,z:0});Object.assign(w.b[b],{x:.71,z:0});
 C.drive(w,k,[0,0],'skill');
 assert.equal(cue(view(s),w),'P'+(a+1)+' · Dash now!');
 w.b[a].x=2;
 assert.equal(cue(view(s),w),'P'+(b+1)+' · Dash now!');
 assert.equal(cue(view(s,b),w),'Dash now!');
 w.b[b].wait=.2;
 assert.equal(cue(view(s),w),'P'+(b+1)+' · Run clear!');
 w.b[b].x=2;
 assert.equal(cue(view(s),w),'Claw dropping!');
 const h=start(6,4),arena=h.world;
 arena.b.forEach((p,i)=>Object.assign(p,{x:[0,-1,1,4][i],z:0}));
 C.use(arena,0,'skill');
 assert.equal(prompt(view(h)),'P1 swept 2 rivals! +1');
 assert.equal(prompt(view(h,0)),'2 rivals in one swing! +1');
 assert.equal(arena.b[0].score,1);
 for(const g of [3,10]){
  const s=start(g,4),w=s.world;
  w.t=2;w.b[0].comboAt=1.88;
  for(const quiet of [true,false]){
   assert.equal(prompt(view(s,0)),'Landing bump +1!');
   assert(reactions(s,-1,quiet).includes('BUMP +1'))
  }
 }
}

// The TV and local players see the manager's alarm and the same rescuer,
// even after a JSON round trip. The private renderer also supports no motion.
for(const mode of ['couch','remote']){
 const s=start(4,12),w=s.world,j=(w.lead+1)%12;
 s.partyMode=mode;w.alarmUntil=w.t+1.25;
 const seats=[-1,w.lead,j,(j+1)%12];
 for(const i of seats){
  assert.equal(view(s,i).world.alarmUntil,w.alarmUntil);
  assert(reactions(s,i).includes('TEAM DING!'))
 }
 C.use(w,j,'skill');
 const reconnect=JSON.parse(JSON.stringify(s));
 for(const i of seats){
  assert.equal(view(reconnect,i).world.teamBell.by,j);
  const labels=reactions(reconnect,i,true);
  assert(labels.includes('TEAM DING!')&&labels.includes(C.icons[s.people[j].char]))
 }
 C.tick(s,w.at+950);assert(!reactions(s).includes('TEAM DING!'))
}
