import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
const C=globalThis.PartyCore;
const game=n=>{
 const s={people:Array.from({length:n},(_,i)=>({char:i,name:'Player '+i}))};
 C.lobby(s,10);assert(C.intro(s,n===1?45:26,20));assert(C.update(s,s.until));
 return s
};
const view=(s,i=-1)=>C.snapshot(s,i,false,s.since).duel;
assert(!C.pool(1).includes(26));
assert(C.pool(2).includes(26)&&C.pool(2).includes(45));
const solo=game(1);
assert.equal(solo.phase,'quick');
for(let n=2;n<=12;n++){
 let s=game(n);
 const boss=s.lead,crew=s.people.flatMap((_,i)=>i===boss?[]:[i]),needed=2*(n-1);
 // The host, both roles and the TV all learn the same goal before play.
 for(const i of [-1,boss,crew[0]]){
  const snapshot=C.snapshot(s,i,i===boss,s.since);
  const intro={...snapshot,phase:'intro',duel:null};
  assert.ok(C.lesson(intro).points.startsWith('Boss needs '+needed+' trip'));
  assert.equal(C.lesson(snapshot).points,C.lesson(intro).points)
 }
 for(let round=1;round<=8;round++){
  const key=round%2,misses=round===1?crew.length:round===2?crew.length-1:0;
  assert.equal(s.leg,round);
  assert.equal(view(s).target,needed);
  assert.equal(view(s).stage,'pick');
  assert(!C.accept(s,crew[0],key,s.since+100));
  assert(!C.accept(s,boss,2,s.since+100));
  assert(C.accept(s,boss,key,s.since+100));
  assert(!C.accept(s,boss,1-key,s.since+110));
  assert.equal(view(s).mine,null);
  assert.equal(view(s).kind,null);
  assert.equal(view(s,boss).mine,key);
  assert(!C.update(s,s.since+500));
  assert(C.update(s,s.since+665));
  assert.equal(view(s).kind,key);
  assert.equal(view(s).stage,'dodge');
  assert(!C.accept(s,boss,key,s.since+250));
  assert(!C.accept(s,crew[0],key,s.until));
  assert(!C.accept(s,-1,key,s.since+300));
  if(round===8)assert.equal(s.until-s.since,1055);
  crew.forEach((i,j)=>{
   const move=j<misses?1-key:key;
   assert(C.accept(s,i,move,s.since+440));
   assert(!C.accept(s,i,key,s.since+650));
   assert.equal(view(s,i).mine,move);
   assert.equal(view(s).mine,null);assert.equal(view(s).moves,undefined)
  });
  s=JSON.parse(JSON.stringify(s));
  assert(C.update(s,s.until));assert.equal(view(s).stage,'result');
  const total=round===1?crew.length:needed-1;
  assert.equal(view(s).bossWon,round===8?false:null);
  assert.equal(view(s).trips,misses);
  for(const i of [-1,boss,...crew]){
   assert.equal(view(s,i).totalTrips,total);
   assert.equal(view(s,i).target,needed)
  }
  assert.equal(s.start[boss].score,3*total);
  assert(!C.update(s,s.since+660));
  assert(!C.accept(s,boss,key,s.since+750));
  crew.forEach(i=>assert.equal(s.start[i].score,round*crew.length-total));
  assert(C.update(s,s.until))
 }
 assert.equal(s.phase,'done');
 assert.equal(s.teamResult.winner,1)
}
// Two big hits in the first two throws are enough to fill the meter.
// A 25% tie on the eight-wave points board is broken by the full meter.
for(let n=2;n<=12;n++){
 const s=game(n),boss=s.lead;
 s.series={round:1,rounds:1};
 for(let round=0;round<8;round++){
  assert(C.accept(s,boss,1,s.since+50));C.update(s,s.since+680);
  s.people.forEach((_,i)=>{if(i!==boss)assert(C.accept(s,i,Number(round>=2),s.since+400))});
  C.update(s,s.until);
  if(round===7)assert.equal(view(s).bossWon,true);
  C.update(s,s.until)
 }
 assert.equal(s.teamResult.winner,0);
 assert.deepEqual(s.teamResult.values,[6*(n-1)+1,6*(n-1)]);
 assert.equal(s.people[boss].earned,10)
}
// An absent side ends the match immediately. A departure within a wave
// leaves earlier throws intact and shrinks only the remaining chances.
{
 const s=game(6),boss=s.lead,other=s.people.findIndex((p,i)=>i!==boss);
 assert.equal(view(s).target,10);
 assert(C.accept(s,boss,1,s.since+130));C.update(s,s.until);C.update(s,s.until);
 assert.equal(view(s).totalTrips,5);C.update(s,s.until);
 assert(C.accept(s,boss,0,s.since+130));C.update(s,s.until);
 s.people[other].left=true;
 assert.equal(view(s).target,Math.ceil((5+7*4)/4));
 C.update(s,s.until);
 assert.equal(view(s).totalTrips,9);assert.equal(view(s).target,9);
 s.people[boss].left=true;assert(C.update(s,s.since+20));
 assert.equal(s.phase,'done');assert(s.outcome.abandoned);
 const alone=game(3);
 for(let i=0;i<3;i++)if(i!==alone.lead)alone.people[i].left=true;
 assert(C.update(alone,alone.since+20));assert(alone.outcome.abandoned)
}
console.log('Bumper Blitz passed all 2–12-seat waves, timing, private inputs, thresholds, solo, timeouts and exits.');
// Gold power throws accelerate the existing cue. A timely rescue requires
// two active runners. It only catches a timeout, never an incorrect move.
function launch(n,charged=true){
 const s=game(n);
 s.leg=2;
 for(let j=0;j<3;j++)C.update(s,s.until);
 assert.equal(s.leg,3);
 const gold=view(s,s.lead).gold;
 assert.ok(gold>s.since+650&&gold+485<s.until);
 s.extra.history=[false,true];
 assert(C.accept(s,s.lead,1,charged?gold+100:gold-100));
 assert.equal(view(s).kind,null);
 assert.equal(view(s).charged,false);
 C.update(s,gold+150);
 assert.equal(view(s).charged,charged);
 assert.equal(view(s).kind,1);
 assert.equal(s.until-s.since,charged?1490:1630);
 return s
}
for(let n=2;n<=12;n++){
 launch(n,false);
 for(const scenario of ['late','wrong','slow','left']){
  const s=launch(n),crew=s.people.flatMap((_,i)=>i===s.lead?[]:[i]);
  for(const [j,i] of crew.entries()){
   if(j===0&&scenario!=='wrong')continue;
   assert(C.accept(s,i,Number(j!==0),s.since+(scenario==='slow'?1000:300)));
   assert.equal(view(s).fast,undefined);
   assert.equal(view(s).moves,undefined);
  }
  if(scenario==='left')for(const i of crew.slice(2))s.people[i].left=true;
  C.update(s,s.until);
  const verdict=view(s);
  const rescued=scenario==='late'&&n>=4;
  assert.equal(verdict.saved,rescued?crew[0]:-1);
  assert.equal(verdict.trips,rescued?0:1);
  assert.equal(verdict.totalTrips,verdict.trips);
  assert.equal(verdict.bossWon,null);
  C.update(s,s.until);
  assert.equal(view(s).saved,undefined);
  assert.equal(view(s).charged,false);
 }
}
console.log('Power throw and team rescue passed at every room size, including late taps, departures, and blocked double credit.');

// A fully charged roll against an undefeated team still gives its
// slowest runner over a second to read and tap the highlighted action.
for(let n=2;n<=12;n++){
 const s=game(n);
 for(let leg=1;leg<=8;leg++){
  const now=s.extra.gold??s.since+650;
  assert(C.accept(s,s.lead,0,now));
  assert(C.update(s,now+50));
  assert(s.until-s.since>=1050);
  if(leg===8)assert.equal(s.until-s.since,1050);
  for(let i=0;i<n;i++)if(i!==s.lead)assert(C.accept(s,i,0,s.since+1040));
  assert(C.update(s,s.until));
  assert.equal(view(s).bossWon,leg===8?false:null);
  assert(C.update(s,s.until));
 }
}

// An untouched room cannot hand all eight waves to the boss. A human
// throw or a human response to an automatic roller still counts.
for(const n of [2,4,12]){
 const s=game(n);
 for(let i=0;i<8;i++){
  C.update(s,s.until);C.update(s,s.until);
  assert.equal(view(s).bossWon,null);assert.equal(view(s).history[i],null);
  C.update(s,s.until)
 }
 assert.deepEqual(s.teamResult.values,[0,0]);
 const active=game(n);
 assert(C.accept(active,active.lead,0,active.since+100));
 C.update(active,active.until);C.update(active,active.until);
 assert.equal(active.start[active.lead].score,3*(n-1));
 C.update(active,active.until);C.update(active,active.until);
 for(let i=0;i<n;i++)if(i!==active.lead)assert(C.accept(active,i,active.extra.kind,active.since+400));
 C.update(active,active.until);
 assert.equal(active.start[active.lead?0:1].score,n-1)
}

// An automatic roller cannot award the untouched boss points, even if
// everyone guesses wrong. A runner who never taps gets no party payout.
for(const n of [2,5,6,12]){
 const s=game(n),boss=s.lead;
 s.series={round:1,rounds:1};
 for(let round=0;round<8;round++){
  C.update(s,s.until);
  const key=1-view(s).kind;
  for(let i=0;i<n;i++)if(i!==boss&&(n===2||i!==(boss+1)%n))assert(C.accept(s,i,key,s.since+300));
  C.update(s,s.until);
  assert(view(s).auto);assert.equal(view(s).trips,0);assert.equal(view(s).totalTrips,0);
  C.update(s,s.until)
 }
 assert.equal(s.teamResult.winner,1);
 assert.equal(s.people[boss].earned,0);
 if(n>2)assert.equal(s.people[(boss+1)%n].earned,0)
}
console.log('Cumulative trips, exact targets, eight-wave wins and inactive seats verified.');

// The same two buttons and matching colors occupy the same sides as
// Panic Button. Simulate a phone on each side, plus a read-only TV.
for(const key of [0,1]){
 const s=game(12),boss=s.lead,runners=s.people.map((_,i)=>i).filter(i=>i!==boss);
 const noop=()=>{};
 const node=()=>{
  const classes=new Set();
  return {style:{setProperty:noop},classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)},
   querySelector:()=>({}),clientWidth:400,clientHeight:300};
 };
 function phone(i){
  const map={},sent=[];
  const root={querySelector:k=>k in map?map[k]:(map[k]=node()),set innerHTML(html){
   map['.dbLanes']={...node(),children:Array.from(html.matchAll(/data-runner="/g),node)};
   map['.dbTeam']={children:runners.map(node)};
   if(i<0){assert(!html.includes('data-roller'));map['.dbControls']=null;return}
   const controls=[...html.matchAll(/data-roller="(\d)"><b>([^<]+)<\/b>/g)];
   assert.deepEqual(controls.map(m=>m[2]),i===boss?['Roll high','Roll low']:['↓ Duck','↑ Jump']);
   map['.dbControls']={children:controls.map(m=>({...node(),dataset:{roller:m[1]}}))};
  }};
  const ui=C.dodge.create({root,face:()=>'',esc:x=>x,chime:noop,press:v=>sent.push(v)});
  const frame=ms=>ui.frame(C.snapshot(s,i,false,ms),ms);
  frame(s.since+50);
  const buttons=map['.dbControls']?.children;
  const tap=idx=>map['.dbControls'].onpointerdown({target:{closest:()=>buttons[idx]},button:0,preventDefault:noop});
  return {frame,sent,tap,buttons,map}
 }
 const tv=phone(-1),thrower=phone(boss),runner=phone(runners[0]);
 runner.tap(0);assert.deepEqual(runner.sent,[]);
 thrower.tap(1-key);assert.deepEqual(thrower.sent,[key]);
 C.accept(s,boss,thrower.sent[0],s.since+100);C.update(s,s.since+660);
 runner.frame(s.since+50);tv.frame(s.since+50);
 assert(runner.buttons[1-key].classList.contains('dbHot'));
 assert(!runner.buttons[key].classList.contains('dbHot'));
 runner.tap(1-key);runner.tap(key);assert.deepEqual(runner.sent,[key]);
 for(const i of runners.slice(0,-1))C.accept(s,i,key,s.since+240);
 runner.frame(s.since+300);tv.frame(s.since+300);
 const local=runner.map['.dbLanes'].children[0],onTV=tv.map['.dbLanes'].children[0];
 assert.equal(local.classList.contains('dbBrace'),key===0);
 assert(!onTV.classList.contains('dbBrace')&&!onTV.classList.contains('dbUp')&&!onTV.classList.contains('dbDown'));
 runner.frame(s.until-190);assert(!local.classList.contains('dbBrace'));
 assert.equal(local.classList.contains('dbUp'),key===0);
 const friend=runner.map['.dbTeam'].children[0];
 assert(friend.classList.contains('dbIn')&&!friend.classList.contains('dbSafe'));
 C.update(s,s.until);tv.frame(s.since+10);runner.frame(s.since+10);
 assert(friend.classList.contains('dbSafe')&&friend.classList.contains('dbPal'));
 assert(tv.map['.dbLanes'].children.at(-1).classList.contains('dbLifeline'));
 assert.match(runner.map['.dbTip'].textContent,/You helped save/);
}
console.log('Phone controls, team feedback and TV rescues agree for blue Duck and pink Jump.');

// Near the late cutoff, 20 ms can decide one dodge, never three.
for(const delay of [1040,1060]){
 const s=game(2),runner=1-s.lead,windows=[];
 let cleared=0;
 for(let leg=1;leg<=8;leg++){
  const at=s.extra.gold??s.since+650;
  assert(C.accept(s,s.lead,leg%2,at));
  assert(C.update(s,at+50));
  windows.push(s.until-s.since);
  if(C.accept(s,runner,leg%2,s.since+delay))cleared++;
  C.update(s,s.until);
  if(leg===8)assert.equal(view(s).bossWon,false);
  C.update(s,s.until)
 }
 assert.equal(cleared,delay===1040?8:7);
 assert.ok(windows.every((x,i)=>!i||x<windows[i-1]))
}
