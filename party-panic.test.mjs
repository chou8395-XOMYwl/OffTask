import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-five.js';
const C=globalThis.PartyCore,F=C.festival,g=43,game=F.games[g];
const room=n=>({people:Array.from({length:n},(_,char)=>({char,name:'Guest '+char})),input:{}});
const at=(s,t)=>C.tick(s,s.world.born+Math.round(t*1000));
const tap=(w,i,side,waiting=false,beat=w.play.round)=>F.button(w,i,{vector:[side,0],beat,waiting});
let seed=361;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;

// A burst never changes an earlier bank. Press time, not arrival,
// determines value, even on the exact boundary between pumps.
{
 const s=room(12),w=C.world(s,g,1000),a=w.play;
 assert.equal(a.cue,0);
 assert.match(game.banner(w),/WAIT/);
 assert.equal(tap(w,0,1,true),true);
 at(s,a.go-.05);assert.equal(game.prompt(w,0),0);
 at(s,a.go);assert.equal(game.prompt(w,0),1);
 assert.equal(tap(w,1,1,true),true);assert(!w.b[1].pick);
 assert.equal(tap(w,2,0),false);
 const bank=(i,t,expected)=>{
  at(s,t);assert.equal(game.read(w).points,expected);
  assert(tap(w,i,1));assert.equal(w.b[i].prize,expected);
  assert.equal(w.b[i].score,expected);
  assert.match(game.hint(w,i),/banked/);
  assert.equal(game.prompt(w,i),0)
 };
 bank(0,a.go,1);bank(1,a.go+.45,1);bank(2,a.go+.5,2);
 bank(3,a.go+.95,2);bank(4,a.go+1,3);
 bank(5,a.warn,3);assert.match(game.banner(w),/DANGER/);
 bank(6,a.warn+.25,3);bank(7,a.warn+.3,4);
 bank(8,a.warn+.65,4);bank(9,a.warn+.7,5);
 tap(w,0,1);assert.equal(w.b[0].score,1);
 s.people[1].left=true;
 at(s,a.end);assert(a.result);assert.equal(a.safe,9);assert.equal(a.missed,2);
 assert(!tap(w,10,1));assert.equal(game.read(w).points,0);
 at(s,a.end+.10);
 const q={beat:1,vector:[1,0],pressedAt:w.born+Math.round(a.end*1000)-1};
 assert(F.button(w,10,q));assert(!F.button(w,10,q));
 assert.equal(w.b[10].score,5);
 assert.equal(a.safe,10);assert.equal(a.missed,1);
 at(s,a.end+.4);assert(w.b[11].stageY>1&&w.b[11].stageRoll!==0);
 assert.equal(w.b[10].stageRoll,0);
 const still=structuredClone(w);game.preview(still,true);
 assert(still.b.every(p=>!p.stageY&&!p.stageRoll));
 // A phone refreshing mid-round can receive a pre-balloon result with
 // a prize but no bank timestamp. It must still draw a stable avatar.
 delete still.play.warn;delete still.b[0].saved;
 game.preview(still,false);
 assert.equal(still.b[0].stageY,0);assert(Number.isFinite(still.b[0].stagePitch));
 at(s,a.next);assert.equal(a.round,2);assert(!a.cue);
 assert(!tap(w,11,1,false,1));
 at(s,a.go);tap(w,11,1);assert.equal(w.b[11].score,1,'eligible after being launched')
}

// Last safe red pays after the network window. A pair of equally
// late taps arriving 180 ms apart both beat a slightly earlier tap.
for(const mode of ['couch','remote']){
 const s=room(4);s.partyMode=mode;
 const w=C.world(s,g,1000),a=w.play;
 const seats=w.b.map(()=>({}));
 at(s,a.go);seats.forEach(seat=>game.offer(w,seat,w.at));
 const bank=(i,margin)=>F.button(w,i,{beat:1,vector:[1,0],pressedAt:w.born+Math.round(a.end*1000)-margin},w.at,mode==='remote'?seats[i]:null);
 at(s,a.end-.1);assert(bank(0,140));
 at(s,a.end-.05);assert(bank(1,50));
 at(s,a.end+.15);assert(bank(2,50));assert(!bank(2,50));
 at(s,a.end+.25);assert(!w.b.some(p=>p.nerve));
 at(s,a.end+.3);assert.deepEqual(w.b.map(p=>p.nerve),[0,1,1,0]);
 assert.match(game.banner(w),/2 tied.*\+1/);
 const scores=w.b.map(p=>p.score);
 assert.deepEqual(scores,[5,6,6,0]);
 const restored=JSON.parse(JSON.stringify(s));
 at(restored,a.end+.6);assert.deepEqual(restored.world.b.map(p=>p.score),scores)
}
// A legacy phone can keep echoing the old reaction cue. Neither the echo
// nor a reconnect should trigger extra writes or change first delivery.
{
 const s=room(2),w=C.world(s,g,1000),a=w.play,seat={};
 assert(!game.offer(w,seat,w.at));
 at(s,a.go);const offered=w.at;
 assert(game.offer(w,seat,offered));
 assert(!game.offer(w,seat,offered+130,1));
 assert(!game.offer(w,seat,offered+240));
 assert.deepEqual(seat.panic,{go:offered,sent:offered});
 at(s,a.go+.1);
 const press=pressedAt=>F.button(w,0,{beat:1,vector:[1,0],pressedAt},w.at,seat);
 assert(press(offered-1));assert(!w.b[0].pick);
 assert(press(offered+50));assert.equal(w.b[0].prize,1);
 at(s,a.next);at(s,a.go);assert(game.offer(w,seat,w.at));
 assert.equal(seat.panic.sent,w.at)
}

// Replay at all seat counts and resume mid-balloon. No scripted player
// needs to know the deadline to cash out at the safe third pump.
const fuses=new Set();let risky=0,possible=0;
for(let n=1;n<=12;n++){
 const s=room(n);
 C.lobby(s,100000);
 assert(C.intro(s,g,100000));
 C.update(s,s.until);
 assert.equal(s.phase,'action');assert.equal(s.until-s.since,34000);
 const w=s.world,a=w.play,asleep=structuredClone(s);
 let riskTotal=0;
 for(let r=1;r<=8;r++){
  assert.equal(a.round,r);assert(!a.result&&!a.cue);
  assert(w.b.every(p=>!p.out&&!p.pick&&!p.stageRoll&&p.home===p.x));
  for(let j=0;j<n;j++)for(let k=j+1;k<n;k++)
   assert(F.len(w.b[j],w.b[k])>=1.70,'contestants fit without overlap');
  assert(a.warn>=a.go+1-.001&&a.end-a.warn>=(a.fast?.349:.749)&&a.next-a.end>.89);
  const fuse=Math.round((a.end-a.warn)*1000);
  if(a.fast){
   assert(r>2&&fuse<=650);
   assert(game.read(w,a.warn-.4).rapid);
   assert(!game.read(w,a.warn).rapid);
   assert.match(game.banner({...w,visualT:a.warn-.4,play:{...a,cue:1}}),/Short fuse/);
  }
  fuses.add(fuse);if(fuse<=700)risky++;else possible++;
  at(s,a.go+1);tap(w,0,1);
  assert.equal(w.b[0].prize,3);
  at(s,a.warn);
  for(const i of [-1,0,n-1]){
   const v=C.snapshot(s,i,false,w.at);
   assert.equal(v.world.seed,undefined);
   assert.equal(v.world.play.cue,1);
   assert.equal(game.banner(v.world),game.banner(w));
   assert.equal(v.world.b[0].prize,3);
   assert.equal(game.read(v.world).danger,true)
  }
  if(n>=2){
   at(s,a.warn+.35);tap(w,1,1);
   const gain=fuse<=350?0:a.fourth>350?3:4;
   assert.equal(w.b[1].prize,gain);
   riskTotal+=gain+(gain?1:0)
  }
  if(r===5){
   const copy=JSON.parse(JSON.stringify(s));
   at(copy,a.end);at(s,a.end);assert.deepEqual(copy.world.b,w.b)
  }
  at(s,a.end);assert.equal(w.b[0].score,3*r);
  at(s,a.end+.35);if(n>=2)assert.equal(w.b[1].score,riskTotal);
  at(s,a.next)
 }
 assert.equal(a.next,game.seconds);
 C.update(s,s.until);assert.equal(s.phase,'done');
 assert.equal(s.start[0].score,24);
 if(n>=2)assert.equal(s.start[1].score,riskTotal);
 for(const p of s.start.slice(2,n))assert.equal(p.score,0);
 C.update(asleep,asleep.until);assert.equal(asleep.phase,'done');
 assert(asleep.start.slice(0,n).every(p=>p.score===0))
}
assert(fuses.size>=10&&risky>0&&possible>0,'the fifth pump is a gamble');

// Move only the display clock while an older poll is in flight. The alarm
// must land once, on the red frame, for the TV and for the paired phone.
for(const me of [-1,0]){
 const s=room(2),w=C.world(s,g,1000),a=w.play;
 const cue={classList:{toggle(k,v){cue[k]=v}}},sounds=[];
 const source=readFileSync('public/party.js','utf8');
 const paint=Function('C','cue','chime','handset',
  'let callout="",arenaScore="",arenaTick=-1;'+source.slice(source.indexOf('function arenaHUD('),source.indexOf('const duelRoot='))+
  'return arenaHUD')(C,cue,chord=>sounds.push(chord),{big:true});
 at(s,a.warn-.2);
 const draw=t=>{w.visualT=t;paint(w,{me},w.born+Math.round(t*1000))};
 draw(a.warn-.01);assert(!cue.dangerLight);assert.equal(sounds.length,0);
 draw(a.warn);assert(cue.dangerLight);assert.match(cue.textContent,/DANGER/);
 draw(a.warn+.12);draw(a.warn+.31);
 assert.equal(sounds.length,1);assert.match(cue.textContent,/\+4/);
 draw(a.end);assert(!cue.dangerLight);assert.match(cue.textContent,/POP/)
}

// Check the controller a player actually uses. A touch paints feedback
// immediately and cannot also count as a click or extra keyboard bank.
for(const mode of ['couch','remote']){
 const s=room(4),w=C.world(s,g,1000),a=w.play;
 Object.assign(s,{partyMode:mode,phase:'action',me:0});
 const packets=[],button={classList:{toggle(){}}};
 const skills={classList:{toggle(){},add(){}},querySelectorAll:()=>[button],querySelector:()=>null};
 const control=PartyFive.create({skills,state:()=>s,blocked:()=>false,chime:()=>{},tap:x=>packets.push(x)});
 assert(control.mount(s));assert.equal((skills.innerHTML.match(/<button/g)||[]).length,1);
 assert.doesNotMatch(skills.innerHTML,/Duck|Jump/);
 at(s,a.warn+.35);control.frame(w,s);
 assert.equal(button.textContent,'Bank +4');
 const e={button:0,preventDefault(){}};
 button.onpointerdown(e);assert.equal(button.textContent,'Saving…');
 button.onclick({detail:0});control.key(e,' ');
 assert.equal(packets.length,1);assert(F.button(w,0,packets[0]));
 control.frame(w,s);assert(button.disabled);assert.equal(button.textContent,'Safe +4');
 at(s,a.next);at(s,a.go+.5);control.frame(w,s);
 assert(!button.disabled);control.key(e,' ');assert.equal(packets.length,2);
 assert(F.button(w,0,packets[1]));assert.equal(w.b[0].score,7);
 control.reset()
}
{
 const s=room(12);
 for(const p of s.people)p.bot=true;
 const w=C.world(s,g,1000),copy=structuredClone(s);
 at(s,game.seconds);
 while(copy.world.t<game.seconds)C.tick(copy,copy.world.at+50);
 assert.deepEqual(copy.world.b,w.b);
 assert(w.b.every(p=>p.score>0&&!p.out));
 assert(new Set(w.b.map(p=>p.score)).size>2)
}
// Run the 3D stage, HUD and low-power 2D renderer from the actual room.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
const project=(x,z)=>[180+33*x,190+28*z,33];
for(const n of [1,5,12]){
 const s=room(n),w=C.world(s,g,1000),a=w.play;
 function check(t,pop){
  at(s,t);frame(w,t,-1);
  game.fallback(ctx,w,project);game.hud(w,-1,{ctx,project});
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
  const balloon=root.getObjectByName('Balloon');
  assert.equal(balloon.visible,!pop);
  assert.equal(root.getObjectByName('Burst').visible,pop);
  return balloon.scale.x
 }
 for(let j=0;j<8;j++){
  const start=check(a.go,false),full=check(a.warn,false);
  assert(start<full*.6);check(a.end,true);check(a.end+.41,true);
  at(s,a.next)
 }
}
console.log('Panic Button passed 1–12 seats, eight balloons, shared value, risk, latency, recovery, controller, 3D/2D, CPU and idle checks.');

// Crowd pressure is public but never predicts the hidden burst. The
// last holder can leave, and an old result must not survive the reset.
for(const n of [2,4,12]){
 const s=room(n),w=C.world(s,g,1000),a=w.play;
 at(s,a.go+.2);
 const signs=i=>{
  const text=[];game.hud(w,i,{ctx:{...ctx,save:noop,restore:noop,fillRect:noop,fillText:t=>text.push(t)},project});
  return text
 };
 assert.equal(signs(-1)[1],'BANK');
 for(let i=0;i<n-1;i++){
  tap(w,i,1);
  if(i<n-2)assert.equal(signs(-1)[1],(n-1-i)+' LEFT')
 }
 assert(signs(-1).includes('P'+n+' LAST'));
 assert(signs(0).includes('P'+n+' LAST'));
 assert(game.hint(w,0).includes('banked'));
 assert(game.banner(w).includes('P'+n+' still in!'));
 assert(!game.banner(w).includes('ms'));
 w.b[n-1].left=true;
 assert(!game.banner(w).includes('still in!'));
 w.b[n-1].left=false;
 tap(w,n-1,1);
 assert(signs(-1).includes('ALL SAFE'));assert(!game.banner(w).includes('still in!'));
 at(s,a.end);assert(signs(-1).includes(n+' SAFE'));
 at(s,a.next);assert(signs(-1).includes('READY?'))
}
console.log('Panic Button crowd counts, last hold, all safe, drop and reset passed.');
