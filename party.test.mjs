import {restoreBriefing} from './scripts/party-legacy-room.mjs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){const q=db.prepare(sql);return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}}}};
let code,clock=Date.now();
Date.now=()=>clock;
const keys=Array.from({length:16},()=>crypto.randomUUID());
async function call(j,action,data={},expected=200){
 const r=await api(new Request('https://example.com/api/party',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:keys[j],code,action,...data})}),env);
 const body=await r.json();assert.equal(r.status,expected,JSON.stringify(body));assert.ok(!JSON.stringify(body).includes(keys[j]));return body;
}
const tv=await call(0,'create',{tv:true});code=tv.code;
assert.match(code,/^[A-Z0-9]{4}$/);assert.equal(tv.me,-1);
assert.equal((await call(1,'join',{char:0,name:'Duck'})).host,true);
await Promise.all([2,3,4].map(i=>call(i,'join',{name:'Player '+i,char:i-1})));
assert.equal((await call(2,'join')).people.length,4);
await call(3,'start',{game:0},403);
const move=(j,phase,value,turn=1,status)=>call(j,'move',{turn,phase,value},status);
// Old phone menus cannot launch a removed round, even via the direct start shortcut.
for(const game of [2,12,16,17,19,20,23,37])for(const intro of [true,false]){
 const result=await call(1,'start',{game,intro},400);
 assert.match(result.error,/no longer available/);
 assert.equal((await call(0,'poll')).phase,'lobby')
}
// The remaining drawing vote still hides the artists and rejects self-votes.
const brief=await call(1,'start',{game:22,intro:true});
clock=brief.until;
const drawing=await call(1,'poll');assert.equal(drawing.phase,'draw');
await move(1,'draw',[12345,4242],drawing.turn);
assert.ok(!JSON.stringify(await call(0,'poll')).includes('[12345,4242]'));
await Promise.all([2,3,4].map(j=>move(j,'draw',[11234,1200+j],drawing.turn)));
const v=await call(1,'poll');assert.equal(v.phase,'vote');
assert.ok(v.choices.every(c=>!('author' in c)));assert.equal(v.choices.filter(c=>c.mine).length,1);
const own=v.choices.findIndex(c=>c.mine);
await move(1,'vote',own,v.turn,409);
await move(1,'vote',(own+1)%4,v.turn);
for(const j of [2,3,4])await move(j,'vote',own,v.turn);
const reveal=await call(0,'poll');assert.equal(reveal.choices[own].author,0);
assert.equal(reveal.choices[own].count,3-Number(reveal.oddArtist!==0));
clock=reveal.until;assert.equal((await call(0,'poll')).phase,'done');
for(const game of [1]){
 let s=await call(1,'start',{game}),launches=0;
 await call(9,'join',{},409);
 while(s.phase!=='done'){
  assert.equal(s.phase,'aim');launches++;assert.equal(s.turn,launches);assert.ok(s.start.every(p=>!p.out));
  let submitted=await Promise.all([1,2,3,4].map(i=>move(i,'aim',[.7,-.7],s.turn)));
  const result=await call(0,'poll');assert.equal(result.phase,'run');
  const end=PartyCore.simulate(game,result.turn,result.last.start,result.last.moves,true).end;
  assert.deepEqual(end.map(p=>p.x),result.start.map(p=>p.x));
  clock+=4000;s=await call(1,'poll');
 }
 assert.equal(launches,5);assert.ok(s.start.every(p=>Number.isFinite(p.score)));
}
await call(1,'lobby');await call(1,'leave');assert.equal((await call(2,'poll')).host,true);
for(let j=5;j<14;j++)await call(j,'join');
await call(14,'join',{},409);
const C=PartyCore;
const twelve=await call(0,'poll');
assert.equal(new Set(twelve.people.map(p=>p.char)).size,12);
await call(3,'swap',{char:twelve.people[0].char},409);
assert.equal((await call(2,'seats')).taken.length,12);
for(let j=0;j<8;j++)await call(j+2,'swap',{char:12+j});
assert.deepEqual((await call(0,'poll')).people.slice(0,8).map(p=>p.char),[12,13,14,15,16,17,18,19]);
await call(3,'series',{rounds:8,mode:'vote'},403);
const closed=await call(2,'gate',{value:2});
assert.deepEqual(closed.offers,[]);assert.deepEqual(closed.votes,[]);
assert.equal(closed.world.b[0].gate,-1);
assert.equal(closed.world.gateCount,0);
let room=await call(2,'series',{rounds:8,mode:'vote'});
assert.equal(room.phase,'ballot');assert.deepEqual(room.votes,[0,0,0]);
assert.equal(room.world.gateCount,3);
assert.deepEqual((await call(2,'gate',{value:2,turn:closed.turn})).votes,[0,0,0]);
room=await call(2,'gate',{value:2,turn:room.turn});assert.equal(room.votes[2],1);
await Promise.all(Array.from({length:11},(_,i)=>call(i+3,'gate',{value:1})));
room=await call(0,'poll');assert.equal(room.votes[1],11);
assert.equal((await call(2,'choose')).game,room.offers[1]);
await call(2,'lobby');
assert.equal((await call(2,'start',{game:0})).phase,'intro');
clock+=18100;
let cart=await call(2,'poll');assert.equal(cart.phase,'action');
await Promise.all(Array.from({length:12},(_,i)=>call(i+2,'drive',{phase:'action',vector:[1,-1],skill:'skill'})));
clock+=500;let moved=await call(0,'poll');
assert.notEqual(cart.world.b[0].x,moved.world.b[0].x);
assert.equal(moved.world.b.length,12);
clock+=30000;assert.equal((await call(0,'poll')).phase,'done');
await call(2,'lobby');await call(2,'leave');
await call(14,'join',{strict:true,char:13},409);
clock+=7300000;await call(3,'poll',{},404);
function players(n){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char}))};
 C.lobby(s,clock);return s
}
const mates=players(2),[one,two]=mates.world.b;
C.drive(mates.world,0,[1,0],'punch');assert.ok(two.vx>0);
C.update(mates,clock+=650);
Object.assign(two,{x:one.x+.3,z:one.z});
C.drive(mates.world,0,[0,0],'fart');assert.ok(two.dizzy>0);
Object.assign(one,{...C.gate(1),z:-1.52});
C.drive(mates.world,0,[0,-1]);C.update(mates,clock+=300);
assert.equal(one.gate,-1,'closed castles do not take votes');
C.startSeries(mates,{mode:'vote',rounds:1},clock);
C.drive(mates.world,0,[0,-1]);C.update(mates,clock+=300);
assert.equal(mates.world.b[0].gate,1);
assert.equal(C.names.length,20);assert.equal(new Set(C.names).size,20);assert.equal(C.icons.length,20);assert.equal(C.menu.length,51);assert.deepEqual(C.menu.filter(g=>[2,9,12,16,17,19,20,23,24,25,37].includes(g)),[]);
function finish(s,n,active){
 let played=[],k=0;
 while(s.phase!=='done'&&++k<500){
  const phase=s.phase,g=s.game;
  const tv=C.snapshot(s,-1,false,clock);assert.equal(tv.card,null);
  if(phase==='intro')played.push(g);
  if(phase==='action'){
   let w=s.world;
   while(s.phase==='action'){
    if(active)for(let i=0;i<n;i++)C.drive(w,i,[Math.cos(w.t+i),Math.sin(w.t-i)],'skill');
    C.update(s,clock+=250);
    assert.ok(w.b.every(p=>[p.x,p.z,p.score].every(Number.isFinite)),g+' position')
   }
   continue;
  }
  if(active)for(let i=0;i<n;i++){
   const view=C.snapshot(s,i,i===0,clock);
   assert.ok(!view.card||!('correct' in view.card));
   let value;
   if(phase==='aim'&&!s.start[i].out)value=[.4,-.52];
   assert.notEqual(phase,'write');
   if(phase==='draw')value=[10005,4581,9983,9181];
   if(phase==='vote')value=s.choices.findIndex(c=>c.i!==i);
   if(phase==='bet'||phase==='guess')value=0;
   if(phase==='team')value=g===12?{body:i%3,boost:1,at:view.jet.red-250}:0;
   if(value!==undefined){
    const at=phase==='team'&&g===12?value.at:clock;
    assert.ok(C.accept(s,i,value,at),g+' '+phase);
    assert.ok(!C.accept(s,i,value,at));
    if(phase==='write'||phase==='draw')assert.equal(C.snapshot(s,-1,false,clock).choices.length,0)
   }
  }
  clock=Math.max(s.until+1,clock+50);C.update(s,clock);
 }
 assert.equal(s.phase,'done','stuck in game '+s.game);
 assert.ok(s.start.every(p=>Number.isFinite(p.score)));
 return played
}
for(const n of [1,2,3,5,12])for(let g of C.pool(n)){
 for(const active of [true,false]){
  let s=players(n);assert.ok(C.intro(s,g,clock));assert.deepEqual(finish(s,n,active),[g]);
 }
}
for(const mode of ['random','vote'])for(const n of [1,3,12])for(const rounds of [8,28,36,38,43,45,51]){
 const s=players(n);C.startSeries(s,{rounds,mode},clock);
 const games=finish(s,n,true);
 assert.equal(games.length,rounds);
 assert.equal(new Set(games).size,Math.min(C.pool(n).length,rounds));
 assert.ok(s.people.slice(0,n).every(p=>Number.isFinite(p.total)&&p.total<=rounds*10));
}
console.log('Party passed: all 51 games, 8/28/36/38/43/45/51-game series in both modes, solo, 12 simultaneous seats, room controls, privacy, host transfer, replay, expiry, portal voting and knockback.');
// A bridge of your own. No partner is required to reach the other bank.
for(const n of [1,3,12]){
 const room=players(n);
 C.startSeries(room,{mode:'instant'},clock);
 assert.deepEqual(finish(room,n,false),[27,15,14,28,21,45,11,29])
}

// Exercise the animation that a phone shows while the server reply is in flight.
await import('./public/party-motion.js');
{
 const {code:roomCode}=await call(0,'create',{name:'Runner'});code=roomCode;
 const initial=await call(0,'poll'),motion=C.motion(),origin=initial.world.b[0].x;
 motion.accept(initial,0,240,false);
 motion.frame(90);
 motion.input(100,[1,0],1);
 const early=motion.frame(155)[0];
 assert.ok(early.x>origin,'a new direction should be visible before a reply');
 let x=early.x;
 for(let t=165;t<=425;t+=10){
  const p=motion.frame(t)[0];
  assert.ok(p.x>x,'held stick must not freeze after 220ms');x=p.x
 }
 motion.input(425,[-1,0],2);
 const turn=motion.frame(475)[0].x;
 assert.ok(motion.frame(545)[0].x<turn,'reverse while the first drive is in flight');
 motion.input(545,[0,0],3);
 const rest=motion.frame(605)[0].x;
 assert.equal(motion.frame(750)[0].x,rest);
 assert.equal(initial.world.b[0].x,origin);
 // First movement after a quiet room must not inherit the preceding idle time.
 clock+=920;
 const go=await call(0,'drive',{phase:'lobby',vector:[1,0],seq:1});
 assert.equal(go.world.at,clock);
 clock+=500;
 const stop=await call(0,'drive',{phase:'lobby',vector:[0,0],seq:3});
 const stopped=stop.world.b[0].x;
 assert.ok(stopped-origin>3.25&&stopped-origin<3.4);
 clock+=70;
 await call(0,'drive',{phase:'lobby',vector:[-1,0],seq:2});
 clock+=350;
 const after=await call(0,'poll');
 assert.equal(after.world.b[0].x,stopped,'stale drive cannot undo a stop');
 assert.equal(after.world.b[0].seq,3);
}
for(const g of [-1,...C.live]){
 const s=players(12);
 if(g!==-1){C.intro(s,g,clock);clock+=18200;C.update(s,clock)}
 const r=C.snapshot(s,1,false,clock),before=JSON.stringify(r);
 for(const me of [1,-1]){
  const m=C.motion();m.accept({...r,me},0,275,false);
  if(me>=0)m.input(5,[.7,.5],1);
  for(let time=0;time<750;time+=16){
   const poses=m.frame(time);
   assert.ok(poses.every(p=>Number.isFinite(p.x+p.z+p.vx+p.vz)));
   assert.equal(poses.length,12)
  }
  assert.equal(JSON.stringify(r),before,'rendering must not mutate room state')
 }
}
console.log('Party motion passed: delayed input, reversals, release, stale packet, idle restart, 12-player phone and TV forecasts.');

// A movement update that arrives before the action packet must not erase it.
// All four actions should work within a single run (including while airborne).
{
 const room=await call(0,'create',{name:'Acrobat'});code=room.code;
 const drive=(seq,skill,vector=[1,0])=>call(0,'drive',{phase:'lobby',vector,seq,skill});
 const initial=room.world.b[0].x;
 await drive(1,'jump');
 clock+=100;
 await drive(4,'dance');
 await drive(2,'fart',[0,-1]);
 const latest=await drive(3,'punch');
 const p=latest.world.b[0];
 assert.deepEqual([p.mx,p.mz,p.seq],[1,0,4]);
 assert.ok(p.air>0&&p.x>initial);
 assert.deepEqual(latest.world.fx.map(e=>e.kind),['jump','dance','fart','punch']);
 assert.equal((await drive(5,'fart')).world.fx.length,4);
 await drive(6,'',[0,0]);
 clock+=550;
 const rest=await drive(3,'punch');
 assert.equal(rest.world.fx.length,4,'no replay after the punch cooldown');
 assert.equal(rest.world.b[0].vx,0);
}
await import('./party-controls.test.mjs');

// A synchronized pileup used to throw eleven of twelve off the opening shot.
await import('./public/party-guide.js');
for(const count of [4,8,12]){
 const s=players(count);C.intro(s,1,clock);
 for(let j=0;j<count;j++){
  assert.ok(C.accept(s,j,true));
  C.update(s,clock);
  if(j<count-1)assert.equal(s.until-clock,18000)
 }
 assert.equal(s.until-clock,5000);
 C.update(s,clock+=4999);assert.equal(s.phase,'intro');
 C.update(s,++clock);
 for(let round=1;round<=5;round++){
  assert.equal(s.phase,'aim');
  assert.equal(s.turn,round);
  assert.ok(s.start.every(p=>!p.out));
  const before=s.start.map(p=>p.score);
  for(const [i,p] of s.start.entries()){
   const r=Math.hypot(p.x,p.z);
   assert.ok(C.accept(s,i,[-p.x/r,-p.z/r]))
  }
  C.update(s,clock);
  const replay=C.simulate(1,round,s.last.start,s.last.moves,true);
  assert.deepEqual(replay.end,s.start);
  if(round===1){
   assert.ok(s.start.filter(p=>p.out).length<=count/3);
   assert.ok(s.start.some(p=>p.score>0))
  }
  assert.ok(s.start.every((p,i)=>p.score>=before[i]));
  C.update(s,clock+=3601)
 }
 assert.equal(s.phase,'done')
}
{
 const r=C.simulate(1,1,[{x:3,z:0,score:0}],[[1,0]],true);
 assert.equal(r.end[0].out,false);
 assert.ok(r.end[0].x<r.edge);
 const s=players(5);C.intro(s,3,clock);C.update(s,clock+=18000);
 const p=s.world.b[0];
 Object.assign(p,{x:4.4,z:0,score:6});
 C.update(s,clock+=50);
 assert.equal(p.score,6);assert.ok(!p.out&&Math.hypot(p.x,p.z)<=3.481);
 C.update(s,clock+=1950);
 Object.assign(p,{x:1,z:0,score:6});
 C.update(s,clock+=50);
 assert.equal(p.score,6);assert.ok(p.safe>s.world.t&&p.dizzy>0);
 for(let i=0;i<109;i++){
  C.update(s,clock+=250);assert.equal(s.phase,'action');
  assert.ok(s.world.b.every(b=>!b.out));
  assert.equal(s.world.items.filter(a=>a.kind==='star').length,3);
  assert.equal(s.world.gone.length,0)
 }
}
for(const g of C.menu){
 const s=players(5);C.intro(s,g,clock);
 for(const me of [-1,0,1,2,3,4]){
  const rule=C.lesson(C.snapshot(s,me,false,clock));
  for(const key of ['goal','how','points','label'])assert.ok(rule[key]&&!rule[key].includes('undefined'))
 }
}
for(const g of [12,20,23]){
 const s=players(3);restoreBriefing(s,g,clock);C.update(s,clock+=18000);
 for(let k=1;k<=(g===23?1:g===12?2:3);k++){
  assert.equal(s.phase,'team');assert.equal(s.leg,k);
  if(g===20||g===23)for(let j=0;j<3;j++)assert.ok(C.accept(s,j,0));
  C.update(s,clock=s.until+1);assert.equal(s.phase,'reveal');
  C.update(s,clock=s.until+1)
 }
 assert.equal(s.phase,'done');
 if(g===20)assert.equal(s.start[0].score,9);
 if(g===23)assert.ok(s.start.every(p=>p.score===3))
}
console.log('Party pacing passed: all rules, synchronized launches, five returns, no self-elimination, pizza recovery, ready timer and multi-round scoring.');
{
 const host=await call(0,'create');code=host.code;
 await call(1,'join');
 const intro=await call(0,'start',{game:1,intro:true});
 assert.equal(intro.phase,'intro');
 clock+=7000;
 const first=await move(0,'intro',true,intro.turn);
 assert.equal(first.phase,'intro');assert.equal(first.people[0].ready,true);
 const all=await move(1,'intro',true,intro.turn);
 assert.equal(all.until-clock,5000);
 clock+=4900;
 assert.equal((await call(0,'poll')).phase,'intro');
 clock+=150;
 let shot=await call(1,'poll');
 for(let i=1;i<=5;i++){
  assert.equal(shot.phase,'aim');assert.equal(shot.turn,i);
  await move(0,'aim',[.3,-.8],i);
  const replay=await move(1,'aim',[.8,.3],i);
  assert.equal(replay.phase,'run');
  clock+=3650;shot=await call(1,'poll')
 }
 assert.equal(shot.phase,'done')
}
console.log('Party room API passed: two ready phones, three-second replays and all five Bubble Bump turns.');

// Test real objectives, including the first inputs a new player is likely to try.
function liveGame(game,n=5){
 const s=players(n);
 assert.ok(C.intro(s,game,clock));
 C.update(s,clock=s.until);
 assert.equal(s.phase,'action');
 return s
}
for(let track=0;track<C.tracks.length;track++){
 const s=liveGame(13),w=s.world,p=w.b[0],mate=w.b[1];
 w.track=track;
 assert.equal(C.snapshot(s,-1,false,clock).world.track,track);
 assert.ok(C.raceGates(w).every(q=>C.onRoad(q,C.raceGates(w))));
 assert.equal(w.b.length,5);
 assert.ok(!mate.started);
 let gate=0,steps=0;
 while(!p.laps&&steps++<120){
  const target=C.raceGates(w)[p.next],dx=target.x-p.x,dz=target.z-p.z;
  C.drive(w,0,[dx,dz],steps===1?'skill':null);
  C.update(s,clock+=100);
  if(steps===1)assert.ok(p.boost>0&&p.vx>5);
  if(gate!==p.next){
   assert.equal(p.next,(gate+1)%C.raceGates(w).length);
   assert.ok(p.score>0&&p.score<=1100,'On lap 1 or crossing the stripe');
   if(!p.next)assert.ok(p.toStripe||p.laps===1);
   gate=p.next
  }
 }
 assert.equal(p.laps,1);
 assert.equal(mate.score,0);
 assert.ok(!mate.started&&Math.hypot(mate.vx,mate.vz)===0);
 // Artificially steer away from a gate and let go. Autopilot must resume.
 const before=p.score;
 for(let n=0;n<9;n++){C.drive(w,0,[0,1]);C.update(s,clock+=100)}
 assert.ok(p.vz>1);
 C.drive(w,0,[0,0]);for(let k=0;k<32;k++)C.update(s,clock+=100);
 assert.ok(p.score>before&&Math.hypot(p.vx,p.vz)>1)
}
{
 const s=liveGame(3,12),w=s.world,p=w.b[0],star=w.items[0];
 assert.equal(w.items.length,6);
 Object.assign(p,{x:star.x,z:star.z,started:true});C.update(s,clock+=50);
 assert.equal(p.score,3);assert.ok(star.readyAt>w.t);
 Object.assign(p,{x:star.x,z:star.z});C.update(s,clock+=50);
 assert.equal(p.score,3);
 C.update(s,clock+=1900);
 Object.assign(p,{x:1,z:0,score:6});
 C.drive(w,0,[0,1],'skill');C.update(s,clock+=50);
 assert.ok(p.air>0&&p.z>0&&p.score>=6);
 assert.ok(!p.safe)
}
{
 const s=liveGame(0),w=s.world,p=w.b[0];
 Object.assign(p,{x:0,z:1,started:true});
 const item=w.items.find(a=>a.kind==='coin');
 w.items=[item];
 for(const [kind,count,score] of [['coin',1,3],['apple',2,4],['apple',0,8]]){
  Object.assign(item,{kind,x:p.x,z:p.z,readyAt:w.t});
  C.update(s,clock+=50);
  assert.equal(p.bag,count);assert.equal(p.score,score)
 }
 w.items=[];C.update(s,clock+=300);assert.equal(p.score,8)
}
for(const g of [11,14,15,21,26]){
 const s=players(1);
 // Older Gate Rush and cone races already in progress can finish.
 if(g===26||g===14){
  if(g===26)assert.equal(C.intro(s,g,clock),false);
  s.world=null;s.game=g;C.taps.start(s,clock)
 }
 else{C.intro(s,g,clock);C.update(s,clock=s.until)}
 const q=s.extra;
 assert.equal(s.phase,'quick');assert.equal(s.world,null);
 const hit=(i,key,t)=>C.taps.submit(s,i,s.turn,[[s.start[i].seq+1,key,t]],t);
 hit(0,0,q.open-1);assert.equal(s.start[0].score,0);
 if(g===11){
  hit(0,q.deck[0],q.open+50);assert.equal(s.start[0].score,2);
  hit(0,q.deck[1],q.open+320);
  hit(0,q.cargo[2].indexOf('r'),q.open+600);
  assert.equal(s.start[0].score,7);
  hit(0,q.cargo[3].indexOf('b'),q.open+880);
  const p=s.start[0];
  hit(0,q.deck[4],q.open+1020);
  assert.equal(p.score,6);assert.equal(p.tray,4);
  for(let k=4;k<40;k++)hit(0,q.deck[k],q.open+1700+260*(k-4));
  assert.equal(p.pos,39);assert.equal(p.score,78)
 }else if(g===26){
  hit(0,0,q.open+5);assert.equal(s.start[0].score,0);
  for(const t of q.hurdles)hit(0,0,t-320);
  assert.equal(s.start[0].score,12);
 }else{
  if(g!==15){
   hit(0,(q.deck[0]+1)%q.count,q.open+12);hit(0,q.deck[0],q.open+100);
   assert.equal(s.start[0].score,0);

  }
  if(g===15)for(let j=1;j<=q.target;j++)hit(0,0,q.open+j*210);
  else for(let k=0;k<36;k++){
   if(g===14&&k%9===0)assert.equal(new Set(q.deck.slice(k,k+9)).size,9);
   hit(0,q.deck[k],q.open+500+190*k)
  }
  assert.equal(s.start[0].pos,g===15?64:36);
  if(g===15){assert.ok(s.start[0].done);assert.equal(s.start[0].score,64)}
 }
 C.update(s,clock=s.until);assert.equal(s.phase,'done');
 assert.ok(s.start[0].score>0)
}
{
 const host=await call(0,'create');code=host.code;
 await call(1,'join');
 const intro=await call(0,'start',{game:3,intro:true});
 clock=intro.until+10;
 const drive=(seq,skill,vector)=>call(0,'drive',{phase:'action',seq,skill,vector});
 await drive(3,'',[0,1]);
 const tap=await drive(2,'skill',[1,0]);
 assert.equal(tap.world.b[0].mz,1);
 assert.ok(tap.world.b[0].air>0);
 clock+=1200;
 const replay=await drive(2,'skill',[1,0]);
 assert.equal(replay.world.b[0].air,0)
}
console.log('Party objectives passed: independent karts, ordered track, checkered line, release, jumps, pickups, cart bonus, parcel snatching, bridges and delayed taps.');

// The board and survival race persist across launches and serialized room reads.
{
 let s=players(4);
 C.intro(s,1,clock);C.update(s,clock=s.until);
 s.start=[[1.2,0],[3.3,0],[-2,2],[-2,-2]].map(([x,z])=>({x,z,score:0,out:false}));
 for(let i=0;i<4;i++)assert.ok(C.accept(s,i,i===0?[1,0]:[0,0]));
 C.update(s,clock);
 const end=s.start;
 assert.ok(end[1].out&&end[1].firstLoss>0);
 assert.equal(end[0].score,3);
 assert.equal(end[0].bonus,undefined);
 s=JSON.parse(JSON.stringify(s));
 C.update(s,clock=s.until);
 assert.equal(s.turn,2);
 assert.equal(s.start[1].out,false);
 assert.equal(s.start[1].firstLoss,end[1].firstLoss);
 assert.deepEqual(s.start[0],end[0]);
 assert.ok(s.start.every((q,i)=>i===1||Math.hypot(q.x-s.start[1].x,q.z-s.start[1].z)>=1.24));
 assert.ok(C.accept(s,1,[.4,.5]));
 const snap=C.snapshot(s,-1,false,clock);
 assert.deepEqual(C.survivors(snap.people,snap.start),[0,2,3]);
 for(let launch=2;launch<=5;launch++){
  C.update(s,clock=s.until);
  assert.equal(s.phase,'run');
  assert.ok(s.start.every(p=>!p.bonus));
  C.update(s,clock=s.until)
 }
 assert.equal(s.phase,'done');
 assert.equal(s.start[1].firstLoss,end[1].firstLoss);
 const final=JSON.stringify(s.start);
 C.update(s,clock+=1000);
 assert.equal(JSON.stringify(s.start),final)
}
for(const [losses,bonus] of [
 [[100,300,200,null],[0,0,0,5]],[[10,15,25,20],[0,0,5,0]],
 [[1,2,null,null],[0,0,2,2]],[[1,3,3,2],[0,2,2,0]]
]){
 const s=players(4);
 s.game=1;s.phase='run';s.turn=5;s.until=clock;
 s.start=losses.map(firstLoss=>({firstLoss,score:3}));
 C.update(s,clock);
 assert.deepEqual(s.start.map(p=>p.score-3),bonus);
 C.awardSurvival(s);assert.deepEqual(s.start.map(p=>p.score-3),bonus);
 C.intro(s,1,clock);C.update(s,clock=s.until);
 assert.ok(s.start.every(p=>!p.bonus&&!p.firstLoss&&p.score===0))
}
{
 const s=players(4);
 C.startSeries(s,{rounds:2,mode:'vote'},clock);C.intro(s,1,clock);C.update(s,clock=s.until);
 s.turn=5;s.phase='run';s.start=[{firstLoss:25,score:3},{score:0},{firstLoss:1,score:1},{score:99}];
 s.people[3].left=true;
 C.update(s,clock=s.until);
 assert.equal(s.phase,'break');assert.equal(s.start[1].score,5);
 assert.deepEqual(s.people.map(p=>p.total),[6,10,1,0]);
 C.update(s,clock+=1000);assert.equal(s.people[1].total,10)
}
{
 // A pre-update room can still finish its final fuse.
 const s=players(4);s.game=24;C.world(s,24,clock);C.phase(s,'action',clock,30);
 const w=s.world,first=w.carrier;
 for(let round=1;round<=5;round++){
  C.update(s,clock+=5950);
  assert.equal(w.pops,round-1);assert.equal(w.fuse,1);
  C.update(s,clock+=50);assert.equal(w.pops,round)
 }
 assert.equal(s.phase,'done');
 assert.equal(s.start[first].firstLoss,6000);
 assert.equal(s.start[(first+3)%4].bonus,5);
 assert.equal(s.start.reduce((a,p)=>a+p.score,0),20)
}
{
 const s=liveGame(3,4),w=s.world;
 w.b.forEach((_,i)=>C.drive(w,i,[0,0],'skill'));
 C.update(s,clock=s.until);
 assert.equal(s.phase,'done');
 assert.ok(Math.abs(w.sweep-10*Math.PI)<1e-7);
 assert.ok(w.b.every(p=>p.firstLoss>0));
 assert.equal(s.start.filter(p=>p.bonus===5).length,1);
 for(const [i,p] of s.start.entries())assert.equal(p.score,w.b[i].score+(p.bonus||0))
}
console.log('Five-round survival passed: saved board, safe returns, TV state, first losses, ties, bonus timing, party ranks, five fuses and five sweeps.');

// A correction during descent can reach a toy outside the original circle.
for(const dash of [false,true]){
 const s=liveGame(8,4),w=s.world,k=w.lead,j=(k+1)%4;
 for(let i=0;i<4;i++)if(i!==k)Object.assign(w.b[i],{x:-3,z:i-2});
 Object.assign(w.b[j],{x:2.1,z:0});
 C.drive(w,k,[0,0],'skill');C.update(s,clock+=200);
 const deadline=w.claw.end;
 C.drive(w,k,[1,0],'skill');C.update(s,clock+=250);
 assert.ok(w.b[k].x>.45);assert.equal(w.claw.end,deadline);
 if(dash)C.drive(w,j,[1,0],'skill');
 C.update(s,clock+=C.clawTiming.drop-450);
 assert.equal(w.claw.caught,dash?-1:j)
}
{
 const s=liveGame(5,4),w=s.world,p=w.b[0];
 const aim=()=>[w.items[p.table].x-p.x,w.items[p.table].z-p.z];
 const drive=(ms,skill)=>{C.drive(w,0,aim(),skill);C.update(s,clock+=ms)};
 drive(600);drive(450);assert.equal(p.tilt,0);
 drive(50,'skill');assert.ok(p.boost>0);assert.equal(p.tilt,0);
 for(let i=0;i<12&&!p.score;i++)drive(100);
 assert.equal(p.score,3);assert.equal(p.table,4);assert.equal(p.bag,1);
 drive(500);drive(500);drive(500);assert.equal(p.dizzy,0);assert.equal(p.bag,1);
 for(let i=0;i<12&&p.served<2;i++)drive(100);
 C.drive(w,0,[0,0]);C.update(s,clock+=750);assert.equal(p.bag,1);assert.equal(p.score,6)
}
{
 const s=players(1);C.intro(s,29,clock);C.update(s,clock=s.until);
 const q=s.extra,play=delay=>{
  const p={...s.start[0]};
  q.path.forEach((v,j)=>assert.ok(C.taps.tap(q,p,v,q.open+delay*(j+1))));
  assert.equal(p.score,q.path.length+p.memoryBonus+p.bonus);return p.bonus
 };
 assert.ok(play(150)>play(750));assert.equal(C.taps.retryMs,620)
}
// Clawfather uses one shared score per side, with exactly one point per drop.
{
 const s=liveGame(8,4),w=s.world,k=w.lead,j=(k+1)%4,p=w.b[j];
 const advance=ms=>C.update(s,clock+=ms);
 const view=i=>C.snapshot(s,i,false,clock);
 assert.match(C.lesson(view(k)).how,/Grab/);
 assert.match(C.lesson(view(j)).how,/Dash/);
 assert.match(C.lesson(view(-1)).label,/is the claw/);
 assert.equal(C.clawTarget(w),-1);
 Object.assign(p,{x:.9*w.claw.radius,z:0});
 assert.equal(C.clawTarget(w),j);
 assert.equal(C.clawTarget(w,true),-1);
 for(let turn=1;turn<=5;turn++){
  assert.equal(w.claw.round,turn);
  assert.equal(w.claw.phase,'aim');
  assert.equal(p.wait,0);
  Object.assign(p,{x:.55,z:0,vx:0,vz:0,mx:0,mz:0});
  assert.equal(C.clawTarget(w,true),j);
  C.drive(w,k,[0,0],'skill');
  assert.equal(w.claw.phase,'drop');
  advance(300);
  C.drive(w,k,[0,0],'skill');
  if(turn<=2)C.drive(w,j,turn===1?[1,0]:[0,0],'skill');
  advance(C.clawTiming.drop-300);
  assert.equal(w.b[k].x,0);
  assert.equal(w.b[k].z,0);
  assert.equal(w.claw.phase,'result');
  assert.equal(w.claw.caught,turn<=2?-1:j);
  assert.equal(w.claw.catches+w.claw.misses,turn);
  assert.equal(view(-1).world.claw.catches,Math.max(0,turn-2));
  advance(C.clawTiming.result)
 }
 assert.equal(s.phase,'done');
 assert.deepEqual(s.outcome,{claw:k,catches:3,misses:2});
 assert.equal(s.start[k].score,3);
 assert.equal(s.start[j].score,2)
}
{
 const s=liveGame(8,12),k=s.world.lead;
 s.series={round:1,rounds:2};
 C.update(s,clock=s.until);
 assert.equal(s.phase,'break');
 assert.deepEqual(s.outcome,{claw:k,catches:0,misses:0});
 s.people.forEach(p=>assert.equal(p.earned,0))
}
console.log('Clawfather passed: roles, mid-drop steering, directed and automatic dash, repeat input, five drops, timeouts and team awards.');

// All three direct-touch games share a server clock, independent progress and one scoreboard.
{
 const s=players(1);
 C.startSeries(s,{mode:'quick'},clock);
 let total=0;
 for(const game of [28,27,29]){
  assert.equal(s.game,game);
  assert.equal(s.phase,'intro');
  C.update(s,clock=s.until);
  for(let level=1;level<=(game===27?1:game===29?3:5);level++){
   const q=s.extra,p=s.start[0],turn=s.turn;
   assert.equal(s.phase,'quick');assert.equal(q.level,level);
   const press=(key,time)=>C.taps.submit(s,0,turn,[[p.seq+1,key,time]],clock=time);
   const first=C.taps.expected(q,p),bad=(first+1)%3;
   assert.ok(!C.taps.submit(s,0,turn,[[1,10,clock]],clock));
   assert.ok(!C.taps.submit(s,0,turn-1,[[1,first,clock]],clock));
   press(first,q.open-50);
   assert.equal(p.pos,0,'no points during the preview');
   press(bad,q.open+50);
   if(game===28){
    assert.equal(p.miss,bad);
    assert.equal(q.path.length,level+5);
    assert(q.rhythm&&q.first>q.open);
    press(first,q.first);
    assert.equal(p.pos,0,'cannot retry the same strike');
    for(let j=1;j<q.path.length;j++){
     assert.ok(q.path[j]>=0&&q.path[j]<4);
     if(level<=2)assert.notEqual(q.path[j],q.path[j-1]);
     if(j>=2)assert.ok(q.path[j]!==q.path[j-1]||q.path[j]!==q.path[j-2]);
     press(q.path[j],q.first+q.beat*j)
    }
    assert.ok(p.done&&p.bonus===2&&p.gain===4&&p.pos===q.path.length-1);
    assert.ok(!C.taps.submit(s,0,turn,[[p.seq,first,clock]],clock));
    C.update(s,clock=s.until);continue
   }
   const lock=p.lock;
   assert.equal(p.miss,bad);
   press(first,lock-50);
   assert.equal(p.pos,0);
   press(first,lock+30);
   assert.equal(p.pos,1);
   assert.equal(p.miss,-1);
   assert.ok(!C.taps.submit(s,0,turn,[[p.seq,first,clock]],clock));
   if(game===27){
    assert.deepEqual(q.whacks[0].map(([seq,,key,pos,hit])=>[seq,key,pos,hit]),[[2,bad,0,false],[4,first,1,true]]);
    assert.ok(q.deck.every((k,i)=>k>=0&&k<9&&k!==q.deck[i-1]));
    for(let i=1;i<30;i++)press(q.deck[i],clock+130);
    assert.equal(p.score,33);
    assert.equal(q.whacks[0].length,8);
    assert.deepEqual(q.whacks[0].at(-1),[p.seq,clock,q.deck[29],30,true]);
    const before=q.whacks[0].slice();
    press(q.deck[30],q.end+1);
    assert.deepEqual(q.whacks[0],before);
    assert.equal(p.score,33)
   }else{
    assert.equal(q.path.length,[5,7,9][level-1]);
    for(let j=1;j<q.path.length;j++){
     const d=Math.abs(q.path[j]-q.path[j-1]);
     assert.ok(d<=(game===29?2:3));
     if(level<=2)assert.ok(d>0);
     if(j>=2)assert.ok(d>0||q.path[j-2]!==q.path[j]);
     press(q.path[j],clock+200)
    }
    assert.ok(p.done&&p.bonus>0);
    if(game===29){
     assert.equal(p.memoryBonus,p.recalled||0);
     assert.ok(p.recalled<=q.path.length-1,'a corrected fall cannot earn recall');
     assert.equal(p.bonus,2+C.taps.speedBonus(q,p.at,p))
    }else assert.equal(p.bonus,1);
    const score=p.score;press(first,clock+100);assert.equal(p.score,score);
    C.update(s,clock)
   }
   C.update(s,clock=s.until)
  }
  total+=s.start[0].score;
  assert.equal(s.people[0].total,total);
  if(game!==29)C.update(s,clock=s.until)
 }
 assert.equal(s.phase,'done')
}
{
 const screen=await call(0,'create',{tv:true});code=screen.code;
 for(let j=1;j<=12;j++)await call(j,'join',{char:j-1});
 let room=await call(1,'series',{mode:'quick'});
 for(const g of [28,27,29]){
  assert.equal(room.game,g);assert.equal(room.phase,'intro');
  clock=room.until;room=await call(0,'poll');
  for(let level=1;level<=(g===27?1:g===29?3:5);level++){
   const q=room.quick,turn=room.turn;
   const pattern=g===27?q.deck.slice(0,3):q.path;
   clock=q.open+100;
   for(let j=0;j<pattern.length;j++){
    if(g===28)clock=q.first+q.beat*j;
    const batch=[[j+1,pattern[j],clock]];
    clock+=120;
    const views=await Promise.all(Array.from({length:12},(_,i)=>call(i+1,'taps',{turn,batch})));
    assert.ok(views.every((v,i)=>v.start[i].pos===j+1));
    assert.equal((await call(1,'taps',{turn,batch})).start[0].pos,j+1)
   }
   const tv=await call(0,'poll');
   if(g===27){
    assert.equal((await call(4,'poll')).quick.whacks,undefined);
    for(let i=0;i<12;i++){
     assert.deepEqual(tv.quick.whacks[i].map(([seq,,key,pos,hit])=>[seq,key,pos,hit]),
      pattern.map((key,j)=>[j+1,key,j+1,true]))
    }
   }
   assert.deepEqual((await call(4,'join')).start,tv.start);
   assert.ok(tv.start.every(p=>p.score===tv.start[0].score));
   clock=tv.until;room=await call(0,'poll')
  }
  assert.equal(room.phase,g===29?'done':'break');
  for(let j=1;j<=12;j++)assert.deepEqual((await call(j,'poll')).start,room.start);
  if(g!==29){clock=room.until;room=await call(1,'poll')}
 }
 assert.ok(room.people.every(p=>p.total===25),'Two individual wins and five points for tying the drum battle')
}
console.log('Tap games passed: sequence previews, falling and retrying, speed bonuses, 12 phones, TV, reconnects, stale and duplicate taps, all eight tap games.');

// A safe step pays equally across a shared crack, even with delayed packets.
{
 const s=players(3);C.intro(s,29,clock);C.update(s,clock=s.until);
 const q=s.extra,a=q.open+300,safe=q.path[0],bad=(safe+1)%3;
 const hit=(i,key,t,now=t)=>C.taps.submit(s,i,s.turn,[[s.start[i].seq+1,key,t]],now);
 hit(0,bad,a);
 assert.equal(C.snapshot(s,1,false,a).quick.broken[0],1<<bad);
 hit(1,bad,a+30);
 assert.equal(s.start[1].miss,-1,'a shared crack cannot cause a second fall');
 hit(1,safe,a+180);
 assert.equal(s.start[1].score,2);
 hit(2,safe,a+50,a+210);
 assert.equal(s.start[1].score,2,'late packets never take away step credit');
 assert.equal(s.start[2].score,2);
 hit(0,safe,a+851);
 assert.equal(s.start[0].score,1);
 for(let i=0;i<3;i++)hit(i,q.path[1],a+1050+95*i);
 assert.equal(q.front,2);
 assert.deepEqual(s.start.map(p=>p.score),[3,4,4]);
 assert.equal(C.taps.submit(s,0,s.turn,[[s.start[0].seq,q.path[1],a+1350]],a+1350),false);
 assert.equal(s.start[0].score,3);
 clock=a+1500
}
{
 const s=players(3);C.intro(s,28,clock);C.update(s,clock=s.until);
 const q=s.extra,t=q.first;
 assert.deepEqual(q.bands,[0,1,0]);
 const hit=(i,key,at)=>C.taps.submit(s,i,s.turn,[[s.start[i].seq+1,key,at]],at);
 for(let i=0;i<3;i++)hit(i,q.path[0],t);
 assert.equal(C.taps.battle(q,s.start,s.people).winner,-1,'odd bands use average power');
 hit(1,(q.path[1]+1)%4,t+300);
 assert.deepEqual(C.taps.battle(q,s.start,s.people).values,[2,2]);
 for(let i=0;i<3;i++)hit(i,q.path[1],t+q.beat+(i===1?q.center+1:0));
 assert.equal(C.taps.battle(q,s.start,s.people).winner,0);
 C.update(s,clock=q.end+380);
 assert.deepEqual(s.start.map(v=>v.score),[4,3,4]);
 C.update(s,clock+=150);assert.deepEqual(s.start.map(v=>v.score),[4,3,4]);
 C.update(s,clock=s.until);assert.equal(s.leg,2);
 assert.deepEqual(s.extra.bands,q.bands);assert.equal(s.extra.result,undefined);
 assert.deepEqual(s.start.map(v=>v.score),[4,3,4]);
 s.people[1].left=true;
 C.update(s,clock=s.until);
 assert.deepEqual(s.extra.bands,[0,1,0],'One band leaving must never turn teammates against each other');
 assert.deepEqual(s.start.map(v=>v.score),[4,3,4])
}
console.log('Party contests passed: broken glass, retries, latency, shared progress, team size, mistakes, carryover and exits.');

// Glass Dash counts playable steps, with three panes at every step.
{
 const s=players(12);
 C.intro(s,29,clock);C.update(s,clock=s.until);
 for(const [index,duration] of [3100,2975,2850].entries()){
  const q=s.extra,n=5+2*index,begin=s.since+950;
  assert.equal(q.path.length,n);
  assert.equal(q.broken.length,n);
  assert.ok(q.path.every(lane=>[0,1,2].includes(lane)));
  assert.ok(n<=C.taps.maxRows);
  assert.equal(q.open-begin,duration);
  const tv=C.snapshot(s,-1,false,begin);
  for(let i=0;i<12;i++){
   const phone=C.snapshot(s,i,false,begin);
   assert.deepEqual(phone.quick.path,tv.quick.path);
   assert.equal(phone.quick.open,tv.quick.open);
   assert.equal(C.taps.tap(q,{...s.start[i]},q.path[0],q.open-1),false);
   assert.equal(C.taps.tap(q,{...s.start[i]},q.path[0],q.open),true)
  }
  for(let step=0;step<n;step++){
   const at=q.open+250+step*500;
   for(let i=0;i<12;i++){
    assert.ok(C.taps.submit(s,i,s.turn,[[step+1,q.path[step],at]],at+100));
    assert.equal(s.start[i].pos,step+1)
   }
  }
  assert.equal(q.front,n);
  assert.ok(s.start.every(p=>p.done&&p.pos===n&&p.cleanBonus===2&&p.memoryBonus===n&&p.bonus===4+C.taps.speedBonus(q,p.at,p)));
  C.update(s,clock=s.until)
 }
 assert.equal(s.phase,'done')
}
console.log('Glass Dash passed: three bridges of 5–9 steps, three lanes, decreasing preview, synchronized GO, and 12 finishers.');

// Every viewer sees the same competition rank. Game results and party totals
// can have different winners, and a tied rank skips the following position.
await import(process.cwd()+'/public/party-standings.js');
{
 const {rank,time,points}=globalThis.PartyStandings;
 assert.deepEqual([0,1,2].map(points),['0 pts','1 pt','2 pts']);
 const people=Array.from({length:12},(_,i)=>({name:'Player '+i,total:i,bot:i===6,left:i===9}));
 const s={people,series:{round:2},start:[6,10,10,1,0,8,99,2,5,92,3,4].map(score=>({score}))};
 for(let me=-1;me<12;me++){
  const view={...s,me};
  assert.deepEqual(rank(view).slice(0,3).map(p=>[p.i,p.rank,p.score]),[[1,1,10],[2,1,10],[5,3,8]]);
  assert.deepEqual(rank(view,null,true).slice(0,3).map(p=>p.i),[11,10,8]);
  assert.equal(rank(view,[20])[0].i,0);
  assert.equal(rank({...view,series:null})[0].i,6)
 }
 const el={dataset:{},style:{setProperty(){}},classList:{toggle(k,v){el[k]=v}}};
 time(el,5001,10000);assert.equal(el.textContent,'6s');assert.equal(el.urgentTime,false);
 time(el,5000,10000);assert.equal(el.urgentTime,true);assert.equal(el.dataset.part,'50');
 time(el,2100,2150,true);assert.equal(el.urgentTime,false);assert.equal(el.previewTime,true);
 time(el,-90,1000);assert.equal(el.textContent,'0s');assert.equal(el.dataset.part,'0');
 time(el,4096,9500,false,'✓');assert.equal(el.textContent,'✓');assert.equal(el.urgentTime,false)
}
console.log('Standings passed: tied scores, game vs party winners, inactive players, CPU seats, shared ranks and clock warnings.');
