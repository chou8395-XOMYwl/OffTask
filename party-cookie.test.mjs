import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival,game=F.games[40];
function start(n,seed=41){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,1000);assert.ok(C.intro(s,40,1000));C.update(s,s.until);
 assert.equal(s.phase,'action');assert.equal(s.until-s.since,game.seconds*1000);
 s.world.seed=seed;F.start(s,s.world);return s
}
const place=(p,f,dx=0,dz=0)=>Object.assign(p,{x:f.x+dx,z:f.z+dz,vx:0,vz:0});
const origin={x:0,z:0};
// Count everyone in green at impact once, regardless of their hole.
// A sleeping phone and a departed player get no free points.
{
 const s=start(5),w=s.world,a=w.play,[first,second,miss,idle,gone]=w.b;
 const [left,middle,right]=a.holes;
 for(const i of [0,1,2,4]){C.drive(w,i,[1,0]);C.drive(w,i,[0,0])}
 place(first,left,-.44);place(idle,left,.44);
 place(second,middle);place(miss,origin);place(gone,right);
 s.people[4].left=true;
 C.tick(s,s.since+4200);assert.ok(!a.result);assert.ok(w.b.every(p=>!p.score));
 C.tick(s,s.since+4250);assert.ok(a.result);assert.equal(a.safe,2);
 assert.deepEqual(w.b.map(p=>p.score),[19,20,0,0,0]);
 assert.ok(miss.squash&&miss.dizzy&&!miss.out);
 assert.equal(game.action(w,0),'+19');assert.equal(game.action(w,2),'Splat!');
 C.tick(s,s.since+4700);assert.ok(miss.air);
 C.tick(s,s.since+5150);
 assert.equal(a.round,2);assert.ok(!miss.dizzy&&!miss.squash&&!miss.air);
 place(miss,a.holes[0]);place(first,origin,-2);place(second,origin,2);place(idle,origin);
 C.tick(s,s.since+8950);assert.equal(miss.score,20)
}
// The bright ring rewards aim, never first arrival, input order or seat.
// A pair landing equally close on separate pads must get matching scores.
for(const offsets of [[0,.4,.8],[.8,.4,0],[.1,.1,.1],[.97,.97,.97]]){
 const s=start(5),w=s.world,a=w.play;
 const expected=offsets.map(d=>10+Math.round(10*(1-d*d)));
 for(const i of [2,1,0]){
  C.drive(w,i,[1,0]);C.drive(w,i,[0,0]);
  place(w.b[i],a.holes[i],offsets[i]*a.holes[i].r)
 }
 place(w.b[3],origin,-4,-3);place(w.b[4],origin,4,-3);
 C.tick(s,s.since+4200);
 assert.match(game.hint(w,-1),/center/);
 for(const i of [0,1,2])assert.ok(game.hint(w,i).includes('+'+expected[i]));
 C.tick(s,w.at+50);
 for(const i of [-1,0,2]){
  const v=C.snapshot(s,i,false,w.at);
  assert.deepEqual(C.points(v.world).slice(0,3),expected);
  assert.deepEqual(v.world.b.slice(0,3).map(p=>p.tag),expected.map(v=>'+'+v))
 }
}
// A single neutral tap guides feet to safety, even with neutral packets.
// Any deliberate steering takes over, including on the initial press.
for(const steer of ['never','later','now']){
 const s=start(2),w=s.world,p=w.b[0],f=w.play.holes[0];
 place(p,origin,-.7);place(w.b[1],w.play.holes[1]);
 assert.equal(game.action(w,0),'Dash');assert.match(game.hint(w,0),/Dash/);
 C.drive(w,0,steer==='now'?[1,0]:[0,0],'skill');
 C.tick(s,w.at+100);
 if(steer==='later')C.drive(w,0,[1,0]);
 else if(steer==='never')C.drive(w,0,[0,0]);
 C.tick(s,w.at+750);
 if(steer==='never'){
  assert.ok(F.len(p,f)<.35);assert.ok(game.safe(w,p));
  assert.equal(game.action(w,0),'Bump');assert.match(game.hint(w,0),/Safe/);
  C.tick(s,s.since+4250);assert.ok(p.score>=19&&p.score<=20)
 }else{
  assert.ok(!p.guideUntil&&p.x>0);assert.ok(!game.safe(w,p))
 }
}
// Bump has a cooldown and won't stack. Two players pressing together
// block, regardless of request ordering.
for(const order of [[0],[0,1],[1,0]]){
 const s=start(3),w=s.world,[a,b,c]=w.b,f=w.play.holes[0];
 place(a,f);place(b,f,.9);place(c,origin,3,0);
 for(const i of order)C.drive(w,i,[0,0],'skill');
 C.tick(s,s.since+50);const until=b.shoveUntil;
 C.drive(w,0,[0,0],'skill');
 assert.equal(b.shoveUntil,until);assert.ok(!a.puff);assert.ok(!c.shoveUntil);
 C.tick(s,s.since+300);
 assert.equal(a.x,f.x);
 if(order.length===1){
  assert.ok(until);assert.ok(Math.abs(b.x-f.x-2.48)<1e-6);assert.ok(b.guardUntil>w.t);
  assert.equal(game.action(w,1),'Dash')
 }else{
  assert.ok(!until);assert.equal(b.x,f.x+.9);assert.equal(game.action(w,1),'Bump')
 }
}
// A recovery tap during a slide starts the run as soon as control returns.
// A player caught by the press mid-slide stays at the resolved position.
for(const late of [false,true]){
 const s=start(2),w=s.world,[a,b]=w.b,f=w.play.holes[0];
 place(a,f);place(b,f,.9);
 C.drive(w,1,[1,0]);C.drive(w,1,[0,0]);
 if(late)C.tick(s,s.since+4050);
 C.drive(w,0,[0,0],'skill');C.tick(s,w.at+150);
 assert.ok(b.shoveUntil>w.t&&!game.safe(w,b));
 if(late){
  C.tick(s,w.at+50);
  const landed=[b.x,b.z];
  assert.ok(w.play.result);assert.equal(a.score,20);assert.equal(b.score,0);
  assert.equal(b.shoveUntil,undefined);
  C.tick(s,w.at+550);assert.deepEqual([b.x,b.z],landed)
 }else{
  C.drive(w,1,[0,0],'skill');assert.ok(b.guideUntil>w.t);
  C.tick(s,w.at+600);assert.ok(game.safe(w,b));
  C.tick(s,s.since+4250);assert.ok(b.score>=19&&b.score<=20)
 }
}
// Every sheet resolves the same way in a sleeping room and at full tick
// rate. The same clock drives the TV, phones, practice and the actual game.
for(let n=1;n<=12;n++){
 const s=start(n,n*193),w=s.world;
 const copy=structuredClone(s);C.tick(copy,s.until);
 let count=0,prior=10,old;
 while(w.at<s.until){
  C.tick(s,w.at+50);
  const a=w.play;
  if(a.result&&a.round>count){
   assert.equal(a.round,++count);assert.ok(a.span<prior);prior=a.span;
   assert.ok(a.holes.length>=1&&a.holes.length<=3);
   if(old)assert.ok(a.holes.every(f=>old.every(q=>F.len(f,q)>1.5)));
   old=a.holes;
   for(const f of a.holes){
    assert.ok(Math.abs(f.x)+f.r<4.91&&Math.abs(f.z)+f.r<3.76);
    assert.ok(a.holes.every(q=>q===f||F.len(q,f)>f.r+q.r))
   }
   if(count===8)assert.equal(a.holes.length,1);
   for(const i of [-1,0,n-1]){
    const snap=C.snapshot(s,i,false,w.at);
    assert.ok(game.banner(snap.world));assert.ok(game.hint(snap.world,i));
    assert.deepEqual(snap.world.play,a)
   }
  }
 }
 assert.equal(count,8);assert.deepEqual(copy.world,w);
 assert.equal(w.b[0].score,0)
}
// Run real Three.js scene graph transforms on the same reusable set, and
// check the canvas fallback for every batch. No WebGL driver is required.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
// On every display, height must fall before the scoring tick and the
// shadow must sweep toward the front without shading any green targets.
{
 const s=start(12),w=s.world,end=w.play.end;
 const pose=(age,me=-1)=>{
  w.visualT=end+age;frame(w,end+age,me);root.updateMatrixWorld(true);
  const plate=root.getObjectByName('Caramel press'),shadow=root.getObjectByName('Press shadow');
  const y=plate.getWorldPosition(new THREE.Vector3()).y;
  const floor=shadow.getWorldPosition(new THREE.Vector3()).y;
  const ray=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,5,z),new THREE.Vector3(0,-1,0));
  for(const h of w.play.holes){
   assert.equal(ray(h.x,h.z).intersectObject(shadow).length,0);
   assert.equal(ray(h.x,h.z).intersectObject(plate).length,0)
  }
  assert.equal(ray(-4.6,3.3).intersectObject(shadow).length,1);
  assert.ok(ray(-4.6,3.3).intersectObject(plate)[0].point.y-y>.23);
  // The real cutter follows the incline. Verify both ends of every
  // guide against the fixed landing below and the moving cut above.
  const guides=root.getObjectByName('Cutter guides');
  if(guides.visible){
   assert.equal(guides.count,4*w.play.holes.length);
   const m=new THREE.Matrix4();
   for(let i=0;i<guides.count;i++){
    guides.getMatrixAt(i,m);
    const f=w.play.holes[Math.floor(i/4)];
    const foot=new THREE.Vector3(0,-.5,0).applyMatrix4(m);
    const top=plate.worldToLocal(new THREE.Vector3(0,.5,0).applyMatrix4(m));
    assert(Math.abs(foot.y-.04)<1e-5&&Math.abs(F.len(f,foot)-f.r)<.001);
    assert(Math.abs(top.z)<1e-5&&Math.abs(Math.hypot(top.x-f.x,top.y+f.z)-f.r)<.001)
   }
  }
  const front=plate.localToWorld(new THREE.Vector3(0,-3.69,0));
  const back=plate.localToWorld(new THREE.Vector3(0,3.69,0));
  const rods=root.getObjectByName('Press pistons');
  assert.equal(rods.count,4);
  for(let j=0;j<4;j++){
   const m=new THREE.Matrix4();rods.getMatrixAt(j,m);
   const end=new THREE.Vector3(0,.5,0).applyMatrix4(m);
   const seat=plate.localToWorld(new THREE.Vector3(j<2?-4.897:4.897,j%2?-3.69:3.69,0));
   assert(end.distanceTo(seat)<1e-5)
  }
  plate.geometry.computeBoundingBox();
  const depth=plate.geometry.boundingBox.max.z-plate.geometry.boundingBox.min.z;
  assert(depth>.5,'thick slab');
  assert.equal(plate.material.depthWrite,false);
  const mask=shadow.material.alphaMap;
  return {y,floor,front:front.y,back:back.y,opacity:shadow.material.opacity,
   edge:(mask.offset.y-.05)/mask.repeat.y,spread:1/mask.repeat.y,
   clock:root.getObjectByName('Drop countdown').geometry.drawRange.count}
 };
 const high=pose(-2),middle=pose(-.56),low=pose(-.13),contact=pose(0);
 assert.ok(high.y>1.9&&high.y>middle.y&&middle.y>low.y&&low.y>contact.y&&contact.y<.1);
 assert.ok(high.opacity<middle.opacity&&middle.opacity<low.opacity&&low.opacity<contact.opacity);
 assert.ok(high.spread<middle.spread&&middle.spread<low.spread&&low.spread<contact.spread);
 assert.equal(high.floor,contact.floor);
 assert(high.front-high.back>1.4&&middle.front-middle.back<high.front-high.back);
 assert(Math.abs(contact.front-contact.back)<1e-5);
 assert(high.edge<middle.edge&&middle.edge<low.edge&&low.edge<contact.edge&&contact.edge-high.edge>1.5);
 assert(high.clock>middle.clock&&middle.clock>low.clock&&low.clock>0&&contact.clock===0);
 assert.deepEqual(pose(-.56,0),middle,'phone and TV show the same drop');
 assert.deepEqual(pose(0,11),contact,'same impact for the last seat');
 assert.equal(pose(.53).y,contact.y,'a delayed score cannot show an early rebound');
 C.tick(s,s.since+end*1000);
 assert.ok(pose(.60).y>1.67)
}
// Reduced motion keeps the full cue and drop, removing the tipping
// and secondary bounce without changing the deadline or floor cut.
{
 const media=globalThis.matchMedia;
 try{
  globalThis.matchMedia=()=>({matches:true});
  const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
  const s=start(4),w=s.world,a=w.play;
  const sample=age=>{
   w.visualT=a.end+age;frame(w,w.visualT,0);root.updateMatrixWorld(true);
   const press=root.getObjectByName('Caramel press').parent;
   assert.equal(press.rotation.x,0);
   return press.position.y
  };
  const high=sample(-1.5),low=sample(-.3),hit=sample(0);
  assert(high>low&&low>hit);
  C.tick(s,s.since+a.end*1000);assert.equal(sample(.14),hit);
  assert(sample(.62)>hit)
 }finally{
  if(media)globalThis.matchMedia=media;else delete globalThis.matchMedia
 }
}
let peak=0,frames=0;
for(const n of [12,2,7]){
 const s=start(n),w=s.world;
 s.people.forEach(p=>p.bot=true);
 for(let j=0;j<game.seconds*20;j++){
  C.tick(s,w.at+50);
  if(j%4&&w.t!==w.play.end)continue;
  const me=j%8===0?0:-1;
  frame(w,w.t,me);frames++;
  const project=(x,z)=>[180+33*x,190+28*z,33];
  game.fallback(ctx,w,project,me);
  game.hud(w,me,{ctx,project});
  root.updateMatrixWorld(true);let draws=0;
  root.traverseVisible(o=>{
   if(!o.isMesh)return;
   assert.ok(o.matrixWorld.elements.every(Number.isFinite));draws++;
   if(o.isInstancedMesh)assert.ok(o.count<=o.instanceMatrix.count)
  });
  // Raycast the actual falling plate. A visual hole that lands over
  // solid geometry is a bug even if the score was correct.
  if(w.t===w.play.end){
   let plate;
   root.traverseVisible(o=>{
    if(o.isMesh&&o.material.transparent&&o.geometry.type==='ExtrudeGeometry')plate=o
   });
   assert.ok(plate);
   const closed=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,4,z),new THREE.Vector3(0,-1,0)).intersectObject(plate).length;
   for(const f of w.play.holes){
    assert.equal(closed(f.x,f.z),0);
    // Include diagonal edges of each opening. Rules, actual cut and
    // status indicators must agree to within one percent of the radius.
    for(let k=0;k<13;k++)for(const r of [.99,1.01]){
     const angle=k*Math.PI*2/13;
     const x=f.x+Math.cos(angle)*r*f.r,z=f.z+Math.sin(angle)*r*f.r;
     assert.equal(!closed(x,z),r<1);
     assert.equal(game.safe({play:{holes:w.play.holes}},{x,z}),r<1)
    }
   }
   assert.ok(closed(-4.5,-3.52))
  }
  peak=Math.max(peak,draws);
  assert.ok(draws<50)
 }
 assert.ok(w.b.every(p=>p.score>0&&p.score<=160+10*Number(p.star)&&!p.out))
}

// The optional star settles for the last 550 ms. Its display and hit
// tests agree, and green landings still earn their normal points.
{
 const s=start(4),w=s.world,a=w.play;
 while(a.round<8)C.tick(s,w.at+50);
 C.tick(s,w.born+Math.round(a.end*1000)-100);
 const star=()=>{
  let answer;
  const record=new Proxy({ellipse(x,z,r){answer??={x,z,r}}},{get:(o,k)=>o[k]??noop});
  game.hud(w,-1,{ctx:record,project:(x,z)=>[x,z,1]});
  return answer
 };
 const gold=star(),f=a.holes[0];
 assert(F.len(gold,f)+gold.r<f.r);
 const [p,q,r,idle]=w.b;
 for(const i of [0,1,2]){C.drive(w,i,[1,0]);C.drive(w,i,[0,0])}
 place(p,gold);
 const angle=Math.atan2(gold.z-f.z,gold.x-f.x);
 place(q,f,-Math.cos(angle)*f.r*.7,-Math.sin(angle)*f.r*.7);
 place(r,{x:-4,z:-3});place(idle,{x:4,z:3});
 C.tick(s,w.at+50);assert.deepEqual(star(),gold);
 C.tick(s,w.at+50);
 assert.deepEqual(w.b.map(p=>p.prize),[29,15,0,0]);
 assert.equal(game.action(w,0),'+29');assert.match(game.hint(w,0),/Star/);
 const tv=C.snapshot(s,-1,false,w.at).world;
 assert.equal(game.hint(tv,-1),'2 saved · Best +29');
 assert.deepEqual(tv.b.map(p=>p.star),[true,false,false,false]);
 const icons=[];
 const record=new Proxy({fillText:t=>icons.push(t)},{get:(o,k)=>o[k]??noop});
 game.hud(tv,-1,{ctx:record,project:(x,z)=>[x,z,1]});
 assert.deepEqual(icons,['★']);
 C.tick(s,s.until);assert.deepEqual(w.b.map(p=>p.score),[29,15,0,0])
}

// A single human in Random/Vote gets proportional credit, not a full
// party win after one pad. Fresh Five ranks the players against bots.
for(const points of [0,10,20,85,153,170]){
 const s=start(1),w=s.world;
 s.series={round:1,rounds:1};
 C.tick(s,s.until-50);
 Object.assign(w.b[0],{started:true,score:points});
 C.update(s,s.until);
 assert.equal(s.people[0].earned,Math.round(points/17))
}
console.log('Cookie Crusher passed 1–12 seats, precision, squash, recovery, Dash, Bump, ties, late ticks and '+frames+' frames at '+peak+' peak scene meshes.')

// A Bump cue requires green, an available dash and a vulnerable opponent.
{
 const w=start(2).world,f=w.play.holes[0],[p,q]=w.b;
 place(p,f);place(q,f,.72);
 assert.equal(game.inRange(w,0),true);
 p.wait=.1;assert.equal(game.inRange(w,0),false);
 p.wait=0;q.guardUntil=w.t+.4;assert.equal(game.inRange(w,0),false);
 q.guardUntil=0;place(p,f,f.r+.1);place(q,f,f.r);
 assert.equal(game.inRange(w,0),false)
}
// The star lies on the actual projected ground plane at both camera pitches.
for(const n of [2,12]){
 const s=start(n),w=s.world;
 while(w.play.round<8)C.tick(s,w.at+50);
 let extent;
 const record=new Proxy({ellipse(x,y,rx,ry){extent??={rx,ry}}},{get:(o,k)=>o[k]??noop});
 const sine=Math.sin((n>7?62:55)*Math.PI/180);
 game.hud(w,-1,{ctx:record,project:(x,z)=>[32*x,32*sine*z,32]});
 assert.ok(Math.abs(extent.ry/extent.rx-sine)<1e-6)
}
