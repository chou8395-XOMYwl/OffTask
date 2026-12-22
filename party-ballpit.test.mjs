import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
function start(game,n,practice=false){
 const s={people:C.names.slice(0,n).map((name,char)=>({char,name})),input:{},practice};
 C.lobby(s,10000);assert.ok(C.intro(s,game,10000));
 C.update(s,s.until);assert.equal(s.phase,'action');
 return s
}
{
 const g=34;
 const game=F.games[g];
 for(let n=2;n<=12;n++){
  const s=start(g,n),w=s.world;
  let earned=0;
  assert.equal(w.play.balls.length,n<5?1:n<9?2:3);
  for(let j=0;j<600;j++){
   for(const [i,p] of w.b.entries()){
    const [x,z,fire]=game.bot(w,p,i);
    C.drive(w,i,[x,z],fire?'skill':null)
   }
   C.tick(s,w.at+50);
   for(const p of w.b){
    assert.equal(p.score,w.play.scores[p.team]);
    assert.ok(Math.abs(p.x)<=4.65&&Math.abs(p.z)<=3.4)
   }
   if(j%20===0){
    const tv=C.snapshot(s,-1,false,w.at),phone=C.snapshot(s,0,true,w.at);
    assert.deepEqual(tv.world.play,phone.world.play);
    assert.ok(game.hint(w,0)&&game.hint(w,-1)&&game.banner(w));
    assert.doesNotMatch(JSON.stringify(w.play),/NaN|Infinity/)
   }
   const sum=w.play.scores[0]+w.play.scores[1];assert.ok(sum>=earned);earned=sum
  }
  C.update(s,s.until);assert.equal(s.phase,'done');assert.deepEqual(s.teamResult.values,w.play.scores)
 }
 const practice=start(g,1,true);
 assert.equal(practice.people.filter(p=>p.bot).length,3);
 const board=practice.world;
 C.tick(practice,practice.until-50);
 assert.ok(board.play.scores.some(Boolean),'practice opponents can score');
 const interrupted=start(g,4);interrupted.people.forEach((p,i)=>{if(interrupted.sides[i]===0)p.left=true});
 C.update(interrupted,interrupted.since+50);assert.equal(interrupted.phase,'done');assert.equal(interrupted.teamResult.winner,-1)
}
// A shorthanded player can reach a contested ball. The extra reach
// vanishes on the next room tick if the sides become equal again.
for(const n of [3,5,7,9,11]){
 const s=start(34,n),w=s.world;
 const small=w.b.find(p=>p.team===1),large=w.b.find(p=>!p.team);
 assert.ok(small.reach>large.reach&&small.reach<2.43);
 assert.equal(large.reach,1.56);
 s.people[w.b.indexOf(large)].left=true;
 C.tick(s,w.at+50);
 assert.equal(small.reach,1.56)
}
// A kick always aims at the opposing net and cannot score a second time on reset.
for(const side of [0,1]){
 const s=start(34,2),w=s.world,seat=w.sides.indexOf(side),p=w.b[seat],b=w.play.balls[0];
 C.tick(s,w.at+550);p.x=side?.9:-.9;p.z=0;
 C.drive(w,seat,[side?1:-1,0],'skill');assert.ok(side?b.vx<0:b.vx>0);
 C.tick(s,w.at+850);assert.equal(w.play.scores[side],1);assert.equal(b.x,0);
 C.tick(s,w.at+1000);assert.equal(w.play.scores[side],1)
}
// Lining up between your own net and the ball adds power in either direction.
// A side-on kick and a save from behind still reach the opponent's end.
for(const side of [0,1]){
 const dir=side?-1:1;
 for(const [x,z,aligned] of [[-1,0,true],[-1,1,false],[1,0,false]]){
  const s=start(34,2),w=s.world,i=w.sides.indexOf(side),p=w.b[i],b=w.play.balls[0];
  C.tick(s,w.at+550);
  Object.assign(p,{x:dir*x,z});
  assert.equal(F.games[34].hint(w,i).includes('Tap Power'),aligned);
  C.drive(w,i,[0,0],'skill');
  assert.equal(b.touch,i);assert.ok(dir*b.vx>0);
  assert.ok(Math.abs(Math.hypot(b.vx,b.vz)-(aligned?9.4:8.2))<1e-6);
  assert.equal(p.tag==='Power kick!',aligned);
  assert.equal(!!b.burst,aligned);
  if(aligned)for(const me of [-1,i]){
   const view=C.snapshot(s,me,false,w.at).world;
   assert.deepEqual(view.play.balls[0].burst,{at:w.t,x:0,z:0,seat:i,team:side});
   assert.ok(F.games[34].banner(view).includes('P'+(i+1)+' · Power kick!'))
  }
 }
}
// A ball just reaching the player's foot gets a brief grace period. A
// distant miss cannot clear defenders on a fast ball arriving later.
for(const [startX,ticks,connect] of [[1.63,2,true],[2.35,2,false],[2.70,4,false]]){
 const s=start(34,2),w=s.world,i=w.sides.indexOf(0),p=w.b[i],b=w.play.balls[0];
 C.tick(s,w.at+550);
 Object.assign(p,{x:0,z:0});Object.assign(w.b[1-i],{x:3.9,z:2});
 Object.assign(b,{x:startX,z:0,vx:-7,vz:0});
 C.drive(w,i,[0,0],'skill');
 assert.ok(p.guideUntil>w.t);assert.equal(b.touch,-1);
 C.tick(s,w.at+ticks*50);
 assert.equal(b.touch,connect?i:-1);assert.equal(b.vx>0,connect)
}
// The double-value ball enters a live rally without respawning regular balls.
for(const n of [2,5,12]){
 const s=start(34,n),w=s.world,q=w.play,initial=q.balls.length;
 C.tick(s,w.born+19950);
 assert.equal(q.balls.length,initial);
 C.tick(s,w.born+20600);
 assert.equal(q.balls.length,initial+1);
 const b=q.balls.at(-1);
 assert.ok(b.gold);Object.assign(b,{x:4.7,z:0,vx:2,vz:0});
 C.tick(s,w.born+20700);
 assert.deepEqual(q.scores,[2,0]);assert.equal(b.serve,1);
 C.tick(s,w.born+29950);
 assert.equal(q.balls.length,initial+1);
 assert.deepEqual(q.scores,[2,0])
}
// Just run into a ball. No aim or Kick input is needed.
for(const team of [0,1]){
 const s=start(34,2),w=s.world,i=w.sides.indexOf(team);
 C.tick(s,w.at+500);C.drive(w,i,[team?-1:1,0]);C.tick(s,w.at+1550);
 assert.equal(w.play.scores[team],1)
}
// The ball must actually be kicked. The shot clears opposing defenders
// around the ball, even if the shooter is farther away than those defenders.
for(const connected of [false,true]){
 const s=start(34,4),w=s.world,b=w.play.balls[0];
 C.tick(s,w.at+550);
 const [p,mate]=w.b.filter(p=>!p.team),[q,far]=w.b.filter(p=>p.team);
 const i=w.b.indexOf(p);
 Object.assign(p,{x:connected?-1.35:-2.8,z:0});
 Object.assign(mate,{x:-.32,z:1});
 Object.assign(q,{x:connected?.47:-2.25,z:.37});
 Object.assign(far,{x:3.7,z:-2.15});
 if(connected)assert.match(F.games[34].hint(w,i),/Power to bump/);
 C.drive(w,i,[0,0],'skill');
 assert.equal(b.touch,connected?i:-1);
 assert.equal(q.shoveBy,connected?i:undefined);
 assert.equal(mate.shoveBy,undefined);assert.equal(far.shoveBy,undefined);
 C.tick(s,w.at+250);
 if(connected)assert.ok(q.x>1.3&&q.guardUntil>w.t);
 assert.deepEqual(w.play.scores,[0,0])
}
// Tap Kick at kickoff to chase a ball. A shot releases the guide.
// Steering takes over immediately and a new serve cancels the chase.
for(const control of ['tap','steer','serve']){
 const s=start(34,2),w=s.world,p=w.b[0],b=w.play.balls[0];
 C.drive(w,0,[0,0],'skill');
 assert.ok(p.guideUntil>0);
 if(control==='tap'){
  C.tick(s,w.at+600);
  assert.equal(b.touch,0);assert.equal(p.guideUntil,0);
  C.tick(s,w.at+900);assert.equal(w.play.scores[p.team],1)
 }else{
  if(control==='steer')C.drive(w,0,[0,1]);else b.serve++;
  const before=p.x;C.tick(s,w.at+250);
  assert.equal(p.guideUntil,0);assert.equal(p.x,before)
 }
}
// Power is specific to a side, lane and ball. Check the label against the
// resulting shot speed, including the mirrored team and a three-ball court.
for(const team of [0,1])for(const n of [4,12]){
 for(const [side,lane,power] of [[1,0,true],[-1,0,false],[1,.77,false]]){
  const s=start(34,n),w=s.world,game=F.games[34];
  const i=w.b.findIndex(p=>p.team===team),p=w.b[i],ball=w.play.balls[0];
  const dir=team?-1:1;
  C.tick(s,w.at+500);
  Object.assign(p,{x:ball.x-dir*side,z:ball.z+lane});
  const remote=C.snapshot(s,i,true,w.at).world;
  assert.equal(game.action(remote,i),power?'Power!':'Kick');
  assert.equal(game.inRange(remote,i),power);
  C.drive(w,i,[0,0],'skill');
  assert.equal(ball.touch,i);
  assert.ok(Math.abs(Math.hypot(ball.vx,ball.vz)-(power?9.4:8.2))<1e-6);
  assert.equal(game.inRange(w,i),false,'a cooldown cannot show Power')
 }
}

console.log('Beachball Blitz passed at 2–12 seats, including power shots, TV, departures and practice.');
