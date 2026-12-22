import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival,game=F.games[39];
function start(n,seed=138){
 const s={people:C.names.slice(0,n).map((name,char)=>({char,name})),input:{},practice:n===1};
 C.lobby(s,10000);assert.ok(C.intro(s,39,10000));C.update(s,s.until);
 // Fixed seats and serve for deterministic movement and coverage checks.
 s.sides=s.people.map((_,i)=>i%2);
 s.world.seed=seed;F.start(s,s.world);
 assert.equal(s.phase,'action');return s
}
for(const k of [0,1]){
 const s=start(2,214+k),w=s.world,b=w.play.balls[0],p=w.b[k];
 assert.equal(b.side,k);assert.ok(F.len(b,p)>b.r);
 Object.assign(b,{x:p.x,z:2});
 C.drive(w,k,[0,0],'skill');assert.ok(p.boost>0);
 C.tick(s,w.at+500);assert.ok(F.len(b,p)<b.r,'dash from rest stops in the target');
 const first=b.end;C.tick(s,w.born+first*1000);
 assert.equal(b.rally,1);assert.equal(b.side,1-k);assert.ok(p.air>0);assert.equal(p.tag,'Bump!');
 assert.deepEqual(w.play.scores,[0,0]);
 const end=b.end;C.tick(s,w.born+end*1000-50);assert.equal(b.rally,1);
 C.tick(s,w.born+end*1000);assert.equal(b.rally,0);assert.equal(b.side,k);
 assert.equal(w.play.scores[k],1);assert.equal(p.score,1);
 C.tick(s,w.at+300);assert.ok(w.t>=b.start);assert.equal(p.score,1);
 C.drive(w,k,[k?-1:1,0]);C.tick(s,w.at+700);assert.equal(Math.abs(p.x),.56)
}
// Long rallies are celebrated on both screens with no scoring multiplier.
{
 const s=start(2),w=s.world,b=w.play.balls[0];
 C.drive(w,0,[1,0]);C.drive(w,0,[0,0]);
 for(let j=0;j<5;j++){
  const p=w.b[b.side];
  Object.assign(p,{x:b.x,z:b.z});
  C.tick(s,w.born+b.end*1000)
 }
 assert.equal(w.play.best,5);assert.match(game.banner(w),/Best rally! ×5/);
 Object.assign(w.b[b.side],{z:b.z>0?-3:3});
 C.tick(s,w.born+b.end*1000);
 assert.match(game.banner(w),/5 returns/);
 assert.equal(w.play.scores[0]+w.play.scores[1],1)
}
// A second balloon joins a scoreless small game after a visible countdown.
for(const n of [2,3]){
 const s=start(n),w=s.world,b=w.play.balls[0];
 C.drive(w,0,[0,1]);C.drive(w,0,[0,0]);
 while(w.t<19.95){
  const p=w.b[b.side];p.x=b.x;p.z=b.z;
  C.tick(s,w.at+50);
  if(w.t===17)assert.match(game.banner(w),/balloon in 3/)
 }
 assert.deepEqual(w.play.scores,[0,0]);assert.equal(w.play.balls.length,1);
 C.tick(s,w.at+50);assert.match(game.banner(w),/Two balloons/);
 assert.equal(w.play.balls.length,2);
 const second=w.play.balls[1];
 assert.ok(second.side!==b.side||second.end>=b.end+1);
 C.tick(s,w.born+29000);assert.ok(w.play.scores.some(Boolean));assert.equal(w.play.balls.length,2);
 const scored=start(n);C.tick(scored,scored.since+20500);
 assert.equal(scored.world.play.balls.length,1)
}
// Headless Three.js test with the shipped helpers, including reuse of the
// same three balloon rigs for a subsequent smaller room.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
const project=(x,z)=>[180+33*x,190+28*z,33];
for(const n of [12,2,3,4,5,6,7,8,9,10,11]){
 const s=start(n),w=s.world,q=w.play,contacts=new Set();
 assert.equal(q.balls.length,n<4?1:n<8?2:3);
 let longest=0;
 for(let j=0;j<600;j++){
  for(const [i,p] of w.b.entries()){
   const [x,z,fire]=game.bot(w,p,i);C.drive(w,i,[x,z],fire?'skill':null)
  }
  C.tick(s,w.at+50);
  for(const [i,p] of w.b.entries()){
   assert.equal(p.score,q.scores[p.team]);
   assert.ok(p.x*(p.team?1:-1)>=.56&&Math.abs(p.z)<=3.4);
   if(p.tag==='Bump!')contacts.add(i)
  }
  for(const b of q.balls){
   assert.ok(b.x*(b.side?1:-1)>b.r&&Math.abs(b.x)+b.r<=5.12&&Math.abs(b.z)+b.r<=4);
   assert.ok(b.end>w.t&&b.end>b.start);longest=Math.max(longest,b.rally)
  }
  if(j%7)continue;
  const tv=C.snapshot(s,-1,false,w.at),phone=C.snapshot(s,0,true,w.at);
  assert.deepEqual(tv.world.play,phone.world.play);
  for(const {world,me} of [tv,phone]){
   assert.ok(game.hint(world,me)&&game.banner(world));
   frame(world,w.t,me);game.hud(world,me,{ctx,project});game.fallback(ctx,world,project,me)
  }
  root.updateMatrixWorld(true);
  let draws=0;
  root.traverseVisible(o=>{if(o.isMesh){draws++;assert.ok(o.matrixWorld.elements.every(Number.isFinite))}});
  assert.ok(draws<55,'shared scene draw count '+draws)
 }
 assert.ok(longest>=3,'a real rally');assert.equal(contacts.size,n,'every seat can bump');
 C.update(s,s.until);assert.equal(s.phase,'done');assert.deepEqual(s.teamResult.values,q.scores)
}
{
 const s=start(1);assert.equal(s.people.filter(p=>p.bot).length,3);
 C.update(s,s.until);assert.ok(s.teamResult.values.every(p=>p>0));
 const thinned=start(8);thinned.people[0].left=true;
 C.update(thinned,thinned.since+3500);assert.equal(thinned.world.play.balls.length,2);
 thinned.people[2].left=thinned.people[4].left=true;
 C.update(thinned,thinned.since+6500);assert.equal(thinned.world.play.balls.length,1);
 const room=start(5);room.people.forEach((p,i)=>p.left=room.sides[i]===1);
 C.update(room,room.since+50);assert.equal(room.phase,'done');assert.equal(room.teamResult.winner,-1)
}
// A neutral dash can cross a long landing and doesn't chase another
// balloon when the original one has already bounced.
{
 const s=start(2,214),w=s.world,b=w.play.balls[0],p=w.b[0];
 Object.assign(b,{x:p.x,z:2.36});p.z=-2.36;
 C.drive(w,0,[0,0],'skill');C.tick(s,w.at+200);
 C.drive(w,0,[0,0]);C.tick(s,w.at+700);
 assert.ok(F.len(p,b)<b.r);
 C.tick(s,w.born+b.end*1000);assert.equal(b.rally,1)
}
// Two teammates tapping Dash together split the court instead of
// abandoning the second balloon. Empty taps don't waste the next save.
{
 const s=start(4),w=s.world,[a,b]=w.play.balls;
 Object.assign(a,{side:0,start:0,x:-2,z:2.25,end:1.6});
 Object.assign(b,{side:0,start:0,x:-4,z:-2.25,end:1.6});
 Object.assign(w.b[0],{x:-2,z:.25});Object.assign(w.b[2],{x:-2,z:.2});
 for(const i of [0,2,1])C.drive(w,i,[0,0],'skill');
 assert.equal(w.b[0].landing,0);assert.equal(w.b[2].landing,1);
 assert.ok(w.b[1].wait<=.1);assert.equal(w.b[1].boost||0,0);
 C.tick(s,w.at+1600);
 assert.equal(a.rally,1);assert.equal(b.rally,1)
}
// A single flight needs one guided defender. If that defender aborts,
// a teammate can take over without having burned their own dash.
{
 const s=start(4),w=s.world,[a,b]=w.play.balls;
 Object.assign(a,{side:0,start:0,x:-2,z:2.25,end:1.6});
 Object.assign(b,{side:1,start:0,x:2,z:-2.25,end:1.6});
 Object.assign(w.b[0],{x:-2,z:-2});Object.assign(w.b[2],{x:-2,z:.2});
 for(const i of [0,2])C.drive(w,i,[0,0],'skill');
 assert.equal(w.b[0].landing,0);assert.equal(w.b[2].landing,undefined);
 assert.match(game.hint(w,2),/Teammate/);
 C.drive(w,0,[-1,0]);C.tick(s,w.at+150);
 C.drive(w,2,[0,0],'skill');assert.equal(w.b[2].landing,0);
 C.tick(s,w.born+1600);assert.equal(a.rally,1)
}
console.log('Bouncy Volley passed 2–12 seats, scoring, dashes, practice, departures, TV, phone and Three.js scene checks.');
// Unattended serves cannot decide a match or trigger a second balloon.
for(const n of [2,4,12]){
 const s=start(n),w=s.world,count=w.play.balls.length;
 for(let i=0;i<n;i++)C.drive(w,i,[0,0]);
 C.tick(s,s.until);
 assert.deepEqual(w.play.scores,[0,0]);
 assert.equal(w.play.balls.length,count)
}
// A first save gets a longer glide. Tapping again on a covered landing
// cannot burn Dash before the next flight. Steering cancels a live guide.
{
 const s=start(2,214),w=s.world,b=w.play.balls[0],p=w.b[0];
 Object.assign(b,{x:p.x,z:2.6});p.z=-2.6;
 C.drive(w,0,[0,0],'skill');
 assert.ok(p.guideUntil>=1&&p.boost>.36);
 C.tick(s,w.at+1050);
 assert.ok(F.len(b,p)<b.r);
 C.drive(w,0,[0,0],'skill');assert.ok(!p.boost&&p.wait<=.10);
 C.tick(s,w.born+b.end*1000);assert.equal(b.rally,1);
 C.drive(w,1,[0,0],'skill');C.drive(w,1,[0,1]);C.tick(s,w.at+100);
 assert.equal(w.b[1].guideUntil,0)
}
// Both teams can send a fast return while trailing, with no score
// multiplier. The accelerated balloon still honours the travel floor.
for(const k of [0,1]){
 const normal=start(2,214+k).world;
 const fast=structuredClone(normal);
 fast.play.scores[1-k]=1;
 const times=[normal,fast].map(w=>{
  const b=w.play.balls[0];
  w.t=6;w.at=w.born+6000;b.end=w.t;
  Object.assign(w.b[k],{x:b.x,z:b.z});
  game.step(w);
  assert.equal(b.rally,1);assert.equal(b.side,1-k);
  assert.ok(b.end-b.start>=(F.len(b,w.b[1-k])-b.r)/6.25+.27);
  return b.end-b.start
 });
 assert.equal(normal.play.balls[0].fast,false);
 assert.equal(fast.play.balls[0].fast,true);
 assert.ok(times[1]<times[0]);assert.match(game.banner(fast),/Fast return/);
 assert.equal(fast.play.scores[k],0);assert.equal(fast.play.scores[1-k],1)
}

// Equal scores under pressure can add the third balloon. The live room
// never exceeds three and a lead is never penalized with an extra serve.
for(const [n,score,wanted] of [[4,[2,2],3],[4,[2,1],2],[12,[2,2],3]]){
 const s=start(n),w=s.world;
 Object.assign(w.play,{scores:score});
 w.b[0].started=true;w.t=20;
 for(const ball of w.play.balls)ball.end=21;
 game.step(w);
 assert.equal(w.play.balls.length,wanted);
 if(n===4&&wanted===3)assert.match(game.banner(w),/Three balloons/)
}

// The last landing on the regulation buzzer can win the game, or
// make a tie that clears all existing flights for the decider.
for(const [score,expected] of [[[0,0],false],[[1,0],true]]){
 const s=start(8),w=s.world,q=w.play;
 w.b[0].started=true;
 q.scores=score;for(const p of w.b)p.score=score[p.team];
 for(const b of q.balls)b.end=31;
 Object.assign(q.balls[0],{end:30,side:0,x:-1,z:3.4});
 w.t=30;w.at=w.born+30000;game.step(w);
 assert.equal(!!q.golden,expected);assert.equal(!!q.finished,!expected);
 if(!expected)continue;
 assert.equal(q.balls.length,1);assert.deepEqual(q.scores,[1,1]);
 assert.match(game.banner(w),/Golden balloon/);
 assert.deepEqual(C.snapshot(s,-1,false,w.at).world.play,C.snapshot(s,3,false,w.at).world.play);
 frame(w,w.t,-1);game.hud(w,-1,{ctx,project});
 const copy=structuredClone(w),b=q.balls[0],k=b.side;
 for(const p of w.b)p.z=b.z<0?3.3:-3.3;
 w.t=b.end;game.step(w);
 assert.ok(q.finished);assert.equal(q.scores[1-k],2);
 const last=structuredClone(q.scores);
 for(;w.t<38;w.t+=.05)game.step(w);
 assert.deepEqual(q.scores,last);
 // Both defending sides can sustain the rally until the hard cap.
 for(let i=601;i<=760;i++){
  const b=copy.play.balls[0];
  Object.assign(copy.b[b.side],{x:b.x,z:b.z});
  copy.t=i/20;game.step(copy)
 }
 assert.equal(copy.play.finished,true);assert.deepEqual(copy.play.scores,[1,1])
}

// Closest save compares equal chances. A final unpaired return cannot
// steal the point and an actual drop on the horn still wins outright.
for(const seed of [214,215])for(const drop of [true,false]){
 const w=start(2,seed).world,q=w.play;
 w.b[0].started=true;w.t=30;q.balls[0].end=31;game.step(w);
 const b=q.balls[0],first=b.side,initial=b.r;
 for(const [j,gap] of [.24,.16,drop?.04:.18,.28,0].entries()){
  assert.ok(Math.abs(b.r-initial*(1-.20*Math.floor(j/2)))<1e-6);
  const p=w.b[b.side];
  Object.assign(p,{x:b.x,z:b.z+(j===4&&drop?1.5:gap)});
  w.t=b.end=j===4?38:31+j;game.step(w);
  if(j===1)assert.match(game.banner(w),/Closest save/);
  if(j===3)assert.equal(q.closest[first],drop?40:180)
 }
 assert(q.finished);
 assert.equal(q.winner,1-first);
 assert.equal(q.scores[q.winner],1);assert.equal(q.scores[1-q.winner],0);
 assert.equal(!!q.bySave,!drop);
 assert.equal(game.banner(w).includes('Closest save!'),!drop)
}

// A room already in overtime when upgraded has no precision history.
// Resume on the next complete pair, never invent a winner at the horn.
{
 const w=start(2).world,q=w.play;
 w.b[0].started=true;w.t=30;q.balls[0].end=31;game.step(w);
 delete q.closest;delete q.pending;
 assert.match(game.banner(w),/Golden balloon/);
 const b=q.balls[0];
 Object.assign(w.b[b.side],{x:b.x,z:b.z});w.t=b.end=38;game.step(w);
 assert(q.finished);assert.deepEqual(q.scores,[0,0])
}

// A well-directed last-second dive reaches a little beyond the circle.
// Turning away or dashing early never widens the save zone.
for(const [delay,vector,expectSave] of [[.05,[0,0],true],[.05,[0,1],true],[.05,[0,-1],false],[.45,[0,0],false]]){
 const s=start(2,214),w=s.world,q=w.play,b=q.balls[0],p=w.b[b.side];
 Object.assign(b,{end:delay,x:p.x,z:p.z+b.r+.4});
 C.drive(w,b.side,vector,'skill');
 assert.equal(p.diveEnd===delay,expectSave);
 if(delay>.35)continue;
 C.tick(s,w.at+50);
 assert.equal(b.rally,Number(expectSave));
 assert.equal(q.scores[0]+q.scores[1],Number(!expectSave));
 if(expectSave){
  assert.equal(p.flash,'Diving save!');
  for(const i of [-1,0,1]){
   const v=C.snapshot(s,i,false,w.at).world;
   assert.match(game.banner(v),/Diving save/);
   assert.equal(v.play.diver,0)
  }
 }
}
