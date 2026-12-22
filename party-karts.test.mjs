import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-standings.js';
import './public/party-world.js';
import './public/party-taps.js';
import './public/party-guide.js';
import './public/party-karts.js';
import './public/party-motion.js';
const C=globalThis.PartyCore,K=globalThis.PartyKarts;
const people=Array.from({length:12},(_,char)=>({name:'Racer '+char,char}));
function camera(W,H){
 const u=Math.min(H/9.9,W/10.65);
 return (x,z,h=0)=>[W*.5+x*u,H*.5+z*.86*u-.47*h*u,u]
}
const labels=[],rings=[];
const c=new Proxy({
 fillText(...args){labels.push(args)},
 arc(...args){rings.push(args)}
},{get:(target,k)=>target[k]??(()=>{})});
let frames=0;
for(let track=0;track<C.tracks.length;track++){
 const room={people,game:13};
 // Seed the grid rotation, then let the authoritative race run.
 const random=Math.random;
 try{Math.random=()=>(track+20.25)/100000;C.world(room,13,50000)}
 finally{Math.random=random}
 const w=room.world;
 assert.equal(w.track,track);
 for(const me of people.keys()){
  assert.match(C.lesson({...room,me}).label,new RegExp('#'+(me+1)+' '));
 }
 let last=[];
 for(let t=0;t<480;t++){
  w.b.forEach((p,k)=>{if((t+5*k)%51===0)C.drive(w,k,[0,0],'skill')});
  C.tick(room,w.at+50);
  if(t%4)continue;
  const [W,H]=[[320,568],[390,844],[430,932]][t%3],project=camera(W,H);
  for(const [me,p] of w.b.entries()){
   const flat=!!(t%8),[x,y,u]=project(p.x,p.z,.43);
   const tag=['Draft!','Turbo!','Bonk!','Final lap!'][(t/4)%4];
   labels.length=rings.length=0;
   K.local(c,W,H,{...p,tag},me+1,project,flat);
   assert.equal(labels.length,1);
   const [[txt,a,b,width]]=labels;
   assert.equal(txt,'YOU #'+(me+1));
   assert.ok(a>=width/2&&a+width/2<=W&&b>10&&b<H-10);
   assert.equal(rings.length,1);
   assert.equal(rings[0][0],x);
   assert.equal(rings[0][1],y-(flat?0:u*.035));
   frames++
  }
  const slots=K.tvLayout(1256,706,w.b,camera(1256,706),false,last);
  assert.deepEqual(slots.map(p=>p.i),[...people.keys()]);
  for(const p of slots){
   assert.ok(p.a>=p.half&&p.a+p.half<=1256&&p.b>70&&p.b<625);
   for(const q of slots.slice(0,p.i))assert.ok(Math.abs(p.a-q.a)>=2*p.half||Math.abs(p.b-q.b)>=p.h,'overlapping numbers')
  }
  last=slots
 }
 // Someone leaving must not renumber the next car.
 const drivers=w.b.map((p,i)=>({...p,left:i===1}));
 labels.length=0;
 K.tv(c,1256,706,drivers,camera(1256,706),false,w.seed);
 assert.deepEqual(labels.map(row=>row[0]),people.flatMap((_,i)=>i===1?[]:['#'+(i+1)]))
}
console.log('Checked '+frames+' local kart markers and 12-seat TV layouts across '+C.tracks.length+' tracks.');

// A near miss at a lit gate can be recovered for 250 ms, at most once.
// A late Boost already spent on this gate cannot claim a second gate.
for(const lag of [0,100,250,300]){
 const s={people:[{char:0}]};
 C.world(s,13,50000);
 const w=s.world,p=w.b[0];w.track=0;
 const goal=C.raceGates(w)[0];
 Object.assign(p,{x:goal.x-1.11,z:goal.z,launch:1});
 C.drive(w,0,[1,0]);
 C.tick(s,w.at+50);
 assert.ok(p.score>=Math.floor(1000/(C.raceGates(w).length+1))&&p.score<2000/(C.raceGates(w).length+1));
 assert.equal(p.next,1);
 C.tick(s,w.at+lag);
 const position=p.score;
 C.drive(w,0,[0,0],'skill');
 assert.equal(p.score,position,'Boost cannot add race points');
 assert.equal(!!p.turbo,lag<=250);
 if(lag<=250){
  assert.equal(p.timedGate,-1);assert.ok(p.wait<2&&p.turbo>0);
  C.drive(w,0,[0,0],'skill');
  assert.equal(p.score,position);
  C.tick(s,w.at+500);
  assert.ok(p.score>position)
 }
}
// Don't advertise a vanishing bonus if the ability is still recharging.
{
 const s={people:[{char:0}]};
 C.world(s,13,50000);
 const w=s.world,p=w.b[0],goal=C.raceGates(w)[0];
 Object.assign(p,{x:goal.x-2.3,z:goal.z,launch:1,wait:.16,started:true});
 C.tick(s,w.at+200);
 assert.ok(!p.wait&&!C.boostZone(w,p));
 C.tick(s,w.at+200);
 assert.equal(p.next,1);assert.ok(p.lateUntil<w.at);
 assert.ok(p.score>0&&!p.turbo)
}
console.log('Checked speed-only turbo, quarter-second grace and late recharge cue suppression.');
// The local target should follow the predicted position through a gate,
// but neither a rejoin snapshot nor a forecast may double-award the score.
{
 const s={people:[{char:0}],me:0,now:50000};
 C.world(s,13,s.now);
 const w=s.world,p=w.b[0],goal=C.raceGates(w)[0];
 Object.assign(p,{x:goal.x-1.31,z:goal.z,launch:1,started:true});
 const saved=JSON.stringify(w),forecast=C.motion();
 forecast.accept(s,0,200,false);
 const predicted=forecast.frame(0)[0];
 assert.equal(predicted.next,1);assert.equal(predicted.score,undefined);
 forecast.input(0,[0,0],1,'skill');
 const tap=forecast.frame(105)[0];
 assert.ok(tap.wait>1);assert.equal(tap.score,undefined);
 assert.equal(JSON.stringify(w),saved)
}
console.log('Checked local kart cues after a delayed gate crossing without predicting scores.');

// A whole race works with Boost alone on every course. The room is the
// clock, including across a mid-race serialized reconnect and a late poll.
const race=C.kartRace,board=globalThis.PartyStandings;
function raceRoom(seed,n=1){
 const s={people:people.slice(0,n).map(p=>({...p})),input:{}};
 const random=Math.random;
 try{
  Math.random=()=>((seed*2371+17)%100000+.1)/1e5;
  C.lobby(s,100000);assert.ok(C.intro(s,13,100000));C.update(s,s.until);
 }finally{Math.random=random}
 return s
}
function raceReplay(seed,timed){
 let s=raceRoom(seed);
 const course=s.world.track;
 for(let i=0;s.phase==='action'&&i<130;i++){
  if(i===29)s=JSON.parse(JSON.stringify(s));
  const w=s.world,p=w.b[0];
  if(!timed||!p.started||C.boostZone(w,p))C.drive(w,0,[0,0],'skill');
  const phone=C.snapshot(s,0,true,w.at),tv=C.snapshot(s,-1,false,w.at);
  assert.deepEqual(C.points(phone.world),C.points(tv.world));
  assert.match(board.score(p.score,13),/^(L[1-4]\/4|\d+\.\d{2}s)$/);
  C.update(s,w.at+250)
 }
 assert.equal(s.phase,'done');
 const rows=board.rank(s),self=rows.find(p=>p.i===0);
 assert.equal(rows.length,4);
 assert.match(board.points(self.score,13),/^\d+\.\d{2}s$/);
 assert.ok(!board.points(self.score,13).includes('pt'));
 return {course,won:self.rank===1}
}
let timedWins=0,blindWins=0;
const courses=new Set();
for(let seed=0;seed<20;seed++){
 const a=raceReplay(seed,true),b=raceReplay(seed,false);
 courses.add(a.course);assert.equal(b.course,a.course);
 timedWins+=Number(a.won);blindWins+=Number(b.won)
}
assert.equal(courses.size,C.tracks.length);
assert.ok(timedWins>=10&&blindWins<timedWins/2,'A well-timed boost should beat repeatedly tapping');
{
 const s=raceRoom(0,4),w=s.world;
 // Crossing the stripe on the opening straight can never skip a lap.
 const [a,b,c,d]=w.b;
 Object.assign(a,{x:race.stripeX-.04,z:-2.5,vx:4,launch:1,started:true});
 C.tick(s,w.at+50);assert.equal(a.laps,0);
 w.at=w.born+16000;
 for(const [i,p] of [a,b].entries()){
  Object.assign(p,{x:race.stripeX-(i?.125:.027),z:-2.5+i*.8,vx:4,started:true,
   toStripe:true,laps:3,next:0,launch:1});
  C.drive(w,i,[1,0])
 }
 Object.assign(c,{started:true,x:-3.6,z:-2.5,laps:1,next:0,launch:1});
 s.series={round:1,rounds:1,used:[13]};
 C.update(s,w.at+50);
 assert.ok(a.finishMs<b.finishMs&&a.score>b.score);
 assert.equal(a.score,race.finishKey(a.finishMs));
 assert.equal(board.points(a.score,13),(a.finishMs/1000).toFixed(2)+'s');
 const final=a.score;
 assert.equal(s.until,w.born+a.finishMs+race.grace);
 C.drive(w,0,[0,0],'skill');assert.equal(a.boost,0);
 C.update(s,s.until+1000);
 assert.equal(s.phase,'done');assert.equal(s.start[0].score,final);
 assert.deepEqual(s.people.map(p=>p.earned),[10,7,4,0]);
 assert.match(board.points(c.score,13),/^\d+%$/);
 assert.equal(d.score,0);
 assert.ok(!race.finished(3999)&&race.finished(race.finishKey(race.limit)))
}
console.log('Checked timed four-lap races, close finishes, grace period, standings and solo CPUs. Timed wins',timedWins,'vs blind',blindWins,'of 20.');

// The same button offers a safe burst or a stronger gold burst. A driver's
// alert plays once per bend, even when an out-of-date snapshot arrives.
{
 const s={people:[{char:0}],me:0},w=C.world(s,13,82000),p=w.b[0];
 w.track=0;
 const f=C.raceGates(w)[0];
 assert.equal(K.choice(w,p),'idle');
 assert.equal(K.signal(w,-1),false);
 Object.assign(p,{x:f.x-4.2,z:f.z,launch:1,laps:1,started:true});
 assert.equal(K.choice(w,p),'safe');assert.equal(K.signal(w,0),false);
 const safe=structuredClone(s),a=safe.world.b[0];
 C.drive(safe.world,0,[0,0],'skill');C.tick(safe,safe.world.at+50);
 assert.equal(a.timedGate,-1);
 p.x=f.x-3.15;
 assert.equal(K.choice(w,p),'gold');
 assert.equal(K.signal(w,0),true);
 assert.equal(K.signal(structuredClone(w),0),false);
 p.wait=.15;assert.equal(K.choice(w,p),'cooling');
 p.wait=0;assert.equal(K.signal(w,0),false);
 const before=p.score;
 C.drive(w,0,[0,0],'skill');assert.equal(p.score,before);
 C.tick(s,w.at+50);assert.ok(p.vx>a.vx);
 C.tick(s,w.at+450);assert.ok(p.turbo>0&&p.wait<a.wait-.45);
 const lines=[],paint=new Proxy({lineTo(...v){lines.push(v)}},{get:(target,k)=>target[k]??(()=>{})});
 K.local(paint,390,844,p,1,camera(390,844),true,s);
 const moving=lines.length;lines.length=0;
 K.local(paint,390,844,{...p,vx:0,vz:0},1,camera(390,844),true,s);
 assert.ok(moving>lines.length,'velocity streaks only while moving fast');
 Object.assign(p,{laps:3,toStripe:true,wait:0});
 assert.equal(K.choice(w,p),'sprint');
 p.finishMs=23350;assert.equal(K.choice(w,p),'finish')
}
console.log('Checked safe vs gold boost speed, speed streaks, local-only single chime and final sprint.');

// The same start, speed and heading give a measurable extra refill
// only in the wake of another car. No points are awarded for it.
{
 const s=raceRoom(0,4),w=s.world;
 for(const [i,p] of w.b.entries())Object.assign(p,{x:-4+1.5*i,z:-2.4,launch:1,started:true,wait:2,vx:4,vz:0});
 C.tick(s,w.at+50);
 const [back,front]=w.b.slice(-2);
 assert(back.draft&&!front.draft);
 C.tick(s,w.at+100);
 assert(back.wait<front.wait-.03);
 assert(front.score>back.score);
 const strokes=[];
 const brush=new Proxy({lineTo(...args){strokes.push(args)}},{get:(o,k)=>o[k]??(()=>{})});
 const draw=draft=>{
  strokes.length=0;K.tv(brush,1280,720,[{...back,draft,vx:3.5,vz:0}],camera(1280,720),false,w.born,s);
  return strokes.length
 };
 assert(draw(true)>draw(false))
}
