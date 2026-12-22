import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore,D=C.festival.games[44];
const make=n=>({people:Array.from({length:n},(_,char)=>({name:'P'+char,char})),input:{}});
const at=(w,delay=0)=>D.target(w.play,w.t-1-delay);
function simulate(n,seed){
 const s=make(n),w=C.world(s,44,1000);
 w.seed=seed;D.init(w);
 return s
}
// Twelve identical courses per run. Sampling every 100 ms with 200 ms
// of delay should be competitive. Fixed taps and random sweeps should not.
let smooth=0,late=0,arbitrary=0,frozen=0;
for(let seed=1;seed<=30;seed++){
 const s=simulate(12,seed*73),w=s.world;
 for(let k=0;k<20*23;k++){
  const press=k===0?'skill':null;
  const brushes=[at(w),at(w,.2),at(w,.4),C.festival.rand(seed*500+k)*2-1,0];
  for(let i=0;i<5;i++){
   if(i===1&&k%2)continue;
   C.drive(w,i,[0,brushes[i]],i===4?'skill':press)
  }
  // A neutral packet from a spectator does not start their brush.
  C.drive(w,5,[0,0]);
  // A very late start should recover without breaking gallery alignment.
  if(k>=240)C.drive(w,6,[0,at(w)],k===240?'skill':null);
  C.tick(s,w.at+50);
  if(k===61){
   const copy=JSON.parse(JSON.stringify(s));
   C.tick(copy,w.at+1000);
   const delayed=structuredClone(s);
   for(let n=0;n<20;n++)C.tick(delayed,delayed.world.at+50);
   assert.deepEqual(copy.world,delayed.world)
  }
 }
 assert(w.play.result);
 const scores=C.points(w);
 assert.equal(scores[0],100);assert.equal(scores[5],0);assert.equal(scores[6],50);
 assert.equal(w.b[5].started,false);assert.ok(w.b.every(p=>p.paint.length===220));
 assert.ok(w.b[6].paint.startsWith('.'.repeat(110)));
 assert.ok(w.b.every(p=>Number.isInteger(p.score)&&p.score<=100));
 smooth+=scores[1];late+=scores[2];arbitrary+=scores[3];frozen+=scores[4];
 C.tick(s,28000);assert.deepEqual(scores,C.points(w));
 assert.ok(w.b.every(p=>p.paint.length===220));
 assert.ok(JSON.stringify(w).length<10000)
}
assert(smooth/30>77&&smooth>late&&late>arbitrary&&arbitrary>frozen&&frozen/30<9);
// Public snapshots, TV gallery, practice bots, departures and idle score.
for(let n=1;n<=12;n++){
 const s=make(n);
 C.lobby(s,1000);assert(C.intro(s,44,1000));C.update(s,s.until);
 const w=s.world;
 assert.equal(s.phase,'action');assert.equal(s.until-s.since,27000);
 for(const [i,p] of s.people.entries())if(i>0&&i!==n-1)p.bot=true;
 C.drive(w,0,[0,0],'skill');C.tick(s,w.at+12000);
 const tv=C.snapshot(s,-1,false,w.at),phone=C.snapshot(s,0,true,w.at);
 assert.ok(!('seed' in tv.world));assert.equal(JSON.stringify(tv.world),JSON.stringify(phone.world));
 const copy=JSON.stringify(phone),forecast=C.motion();
 forecast.accept(phone,w.at,135,false);
 forecast.input(w.at+20,[0,-.71],1,'skill');
 assert.ok(forecast.frame(w.at+400).every(q=>Number.isFinite(q.x+q.z)));
 // The paper keeps scrolling when replies are more than 250 ms apart.
 // A touch, reversal or return to center follows the same geometry as a
 // server step immediately, including the last row of multi-column pages.
 const display=(i,v,ms)=>{
  const view={...phone.world,b:phone.world.b.slice()};
  if(i>=0)view.b[i]={...view.b[i]};
  D.preview(view,i,v,ms);
  return view
 };
 for(const i of new Set([0,n-1])){
  const p=phone.world.b[i];
  for(const ink of [-1,.84,0,-.41,1]){
   const view=display(i,ink,w.at+720),self=view.b[i];
   assert.equal(view.visualT,12.72);
   const next=structuredClone(s);
   next.people[i].bot=false;C.drive(next.world,i,[0,ink],'skill');
   C.tick(next,w.at+50);
   assert.equal(self.z,next.world.b[i].z);
   assert.equal(self.ink,ink);
   assert.equal(self.score,p.score);assert.equal(self.paint,p.paint);
   assert.equal(self.credit,p.credit);
   assert.equal(view.t,w.t);
  }
 }
 assert.deepEqual(display(-1,1,w.at+1260).b,phone.world.b);
 assert.equal(display(-1,undefined,w.at+1260).visualT,13.26);
 assert.equal(display(0,undefined,w.at-300).visualT,w.t);
 assert.equal(display(0,.5,w.at+14000).visualT,23);
 assert.equal(phone.world.play.result,false);
 assert.equal(JSON.stringify(phone),copy);
 if(n>=4)s.people[1].left=true;
 C.tick(s,s.until-3000);
 assert.equal(w.play.result,true);assert.ok(w.b.slice(1,n-1).every(p=>p.left||p.score>0));
 const gallery=structuredClone(w);
 D.preview(gallery,0,-1,w.at+400);
 assert.deepEqual(gallery,w);
 assert.ok(D.hint(w,-1)&&D.banner(w));
 if(n>1)assert.equal(w.b[n-1].score,0);
 const scores=C.points(w);
 C.update(s,s.until);
 assert.equal(s.phase,'done');assert.deepEqual(s.start.map(p=>p.score),scores)
}
// Run the actual Three stage with an offscreen math-only renderer. The
// touchpad and fallback must never send NaN positions to a 2D context.
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const noop=(...args)=>assert.ok(!args.some(x=>typeof x==='number'&&!Number.isFinite(x)));
const grad=()=>({addColorStop:noop});
const ctx=new Proxy({createLinearGradient:grad,createRadialGradient:grad},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const project=(x,z)=>[180+33*x,190+28*z,33];
const root=new THREE.Group(),frame=D.art(root,sandbox.PartyArt.arenaTools);
for(const n of [1,4,5,8,9,12]){
 const s=simulate(n,100+n),w=s.world;
 s.people.forEach((p,i)=>p.bot=i>0);
 for(let k=0;k<540;k++){
  C.drive(w,0,[0,at(w)],k===0?'skill':null);C.tick(s,w.at+50);
  if(k%23&&k!==539)continue;
  for(const me of [-1,0,n-1]){
   frame(w,w.t,me);
   D.hud(w,me,{ctx,project,people:s.people});
   D.fallback(ctx,w,project,me);
   if(me>=0){D.pad(w,me,ctx,340,130,null);D.pad(w,me,ctx,440,95,1)}
  }
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite));
   if(o.geometry?.drawRange.count<Infinity&&!o.geometry.index){
    const a=o.geometry.attributes.position;
    assert.ok(a.count>=o.geometry.drawRange.count);
    assert.ok(a.array.subarray(0,o.geometry.drawRange.count*3).every(Number.isFinite))
   }
  })
 }
}
console.log('Sloppy Strokes passed 1–12, 30 courses, forecast, idle, bounded replays, gallery, live Three geometry, pad and fallback.',
 [smooth,late,arbitrary,frozen].map(v=>Math.round(v/30)));
