const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const courts=require('./public/courts.js'),physics=require('./public/physics.js');
for(const court of courts.list.filter(c=>!c.precision))for(const t of [0,1,4,9]){
 const {hoops}=courts.layout(court.id,0,t);
 assert.deepEqual(hoops.map(h=>h.pts),court.id==='five'?[2,3,4,5,9]:[2,3,9]);
 for(const h of hoops){
  const b=physics.boardGeometry(h),hit=physics.backboardContact({x:h.x,y:b.y-.4,z:3.4},{x:h.x,y:b.y+.5,z:3.3},{x:0,y:10,z:-1},h);
  assert(hit&&hit.v.y<0,`${court.id}: working backboard ${h.pts}`);
  assert(physics.rimContact({x:h.x+h.r,y:h.y,z:h.z+.1},{x:0,y:0,z:-3},h),`${court.id}: rim rebound ${h.pts}`);
 }
}
assert.equal(Math.max(...Array.from({length:100},(_,i)=>courts.layout('firewall',0,i/10).defenders.length)),3);
assert.notDeepEqual(courts.layout('firewall',0,0).defenders,courts.layout('firewall',0,2).defenders);
assert(courts.layout('moving',0,0).hoops.every((h,i)=>h.x!==courts.layout('moving',0,1).hoops[i].x));
const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){}},addEventListener(){},getContext(){return{};}});return nodes.get(id);};
let s=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
s=s.replace('hud();requestAnimationFrame(frame);','globalThis.game={start,launch,advance,finish,inject:f=>flights.push(f),state:()=>({score,makes,B,lastHoop,sameHoopMakes,flights:flights.length,walls:flights.reduce((n,f)=>n+(f.wallHits||0),0)})};');
const ctx={document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},window:{},localStorage:{getItem:()=>0,setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},ArcadePhysics:physics,ArcadeCourts:courts};
vm.createContext(ctx);vm.runInContext(s,ctx);const g=ctx.game;
const gesture=(x,dx,up)=>[{x,y:480,t:0},{x:x+dx/2,y:480-up/2,t:50},{x:x+dx,y:480-up,t:100}];
ctx.window.ArcadeGame.select('bank');
for(const [score,up,x,dx] of [[2,80,80,0],[3,100,260,0],[9,150,360,0]]){
 g.start();g.launch(gesture(x,dx,up));let walls=0;
 for(let i=0;i<250&&g.state().flights;i++){g.advance(.01);walls=Math.max(walls,g.state().walls);}
 assert.equal(g.state().score,score,`Reachable wall bank ${score}`);assert(walls>0);
}
// A clean downward basket counts on ordinary courts, but bank mode requires a wall.
for(const court of courts.list.filter(c=>!c.precision)){
 ctx.window.ArcadeGame.select(court.id);g.start();const h=courts.layout(court.id,0,0).hoops[0];
 g.inject({age:0,spin:0,prev:{x:h.x,y:h.y,z:h.z+.01},rebound:{p:{x:h.x,y:h.y,z:h.z+.01},v:{x:0,y:0,z:-2}}});g.advance(.02);
 assert.equal(g.state().score,court.wallRequired?0:2,`${court.id}: scoring rule`);
 g.start();g.launch(gesture(120,20,100));g.launch(gesture(220,-15,110));
 assert.equal(g.state().flights,2,`${court.id}: rapid fire`);assert.equal(g.state().B.z,.62);assert.equal(g.state().B.x,(205-210)/80);
}
console.log('Passed: every court has rim/backboard contact, rapid fire and bottom reload; moving layouts; three blockers; all bank targets reachable; bank-only scoring enforced.');

ctx.window.ArcadeGame.select('five');
for(const h of courts.layout('five',0,0).hoops){
 let reachable=false;const x=210+80*h.x/(1+h.y/5);
 for(let up=30;up<=220&&!reachable;up+=2){g.start();g.launch(gesture(x,0,up));for(let i=0;i<300&&g.state().flights;i++)g.advance(.01);reachable=g.state().score===h.pts;}
 assert(reachable,`Five Alive ${h.pts}pt hoop must be reachable with a straight flick`);
}
for(const [id,r] of [['classic',.54],['moving',.56],['firewall',.57],['bank',.64],['deep',.49],['five',.56]])assert.equal(courts.layout(id,0,0).hoops.find(h=>h.pts===9).r,r*.92);
console.log('Passed: all five targets score from real gestures, and every 9pt rim is 8% smaller.');

assert.notEqual(courts.layout('five',0,0).hoops[2].x,courts.layout('five',0,1).hoops[2].x);
assert.notEqual(courts.layout('five',0,0).hoops[3].x,courts.layout('five',0,1).hoops[3].x);

// Score in landing order, including simultaneous shots; misses cannot refresh a depleted hoop.
ctx.window.ArcadeGame.select('five');g.start();
const targets=courts.layout('five',0,0).hoops;
function make(i){const before=g.state().score;g.finish({spin:0},true,targets[i],{x:0,y:0,z:3});return g.state().score-before;}
assert.deepEqual([make(1),make(1),make(1),make(1)],[3,3,6,2]);
g.finish({spin:0},false,null,{x:0,y:0,z:0});assert.equal(make(1),1);
assert.equal(make(0),4);assert.equal(make(1),10); // switch bonus is multiplied with streak
assert.equal(g.state().sameHoopMakes,1);
g.start();assert.equal(make(4),9);assert.equal(g.state().sameHoopMakes,1);
ctx.window.ArcadeGame.select('classic');assert.equal(g.state().lastHoop,null);
console.log('Passed: fourth make decays, misses do not refresh, switching restores and earns multiplied +2, restart and court selection reset.');

for(const [id,depths] of [['classic',[7,9.4,11]],['moving',[7.6,10.2,12]],['firewall',[8,10.4,12]],['bank',[8.2,10.2,12]],['deep',[10.2,14.2,16]],['five',[7.2,7.2,11.2,11.2,14]]]){
 for(let stage=0;stage<5;stage++)courts.layout(id,stage,3).hoops.forEach((h,i)=>assert(Math.abs(h.y-depths[i])<1e-8));
}
console.log('Passed: lower-value hoops farther on every stage, with all 9pt depths unchanged.');
