import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {room} from './scripts/spot-check.mjs';
const C=globalThis.PartyCore,{charge}=C.festival;
function game(g){
 const {s,done}=room(g,4);done();
 for(const p of s.people)p.bot=false;
 const w=s.world;
 s.lead=w.lead;
 return {s,w,p:w.b[0]}
}
// One early press is available to a runner, never to an opponent who
// gets only a single action each wave. It cannot refill before release.
for(const g of [35,36]){
 const {w}=game(g);
 if(g===36)w.play.stage='go';
 const runner=(w.lead+1)%w.b.length;
 for(const i of [w.lead,runner]){
  w.b[i].wait=.1;
  assert.equal(charge(w,i,w.at).ready,i===runner);
  C.drive(w,i,[1,0],'skill');
  assert.equal(!!w.b[i].courtTap,i===runner);
  assert.equal(charge(w,i,w.at).ready,false)
 }
}
for(const g of [0,3,4,5,6,7,8,10,13,30,31,32,33,34,39,40,42]){
 const {w,p}=game(g);
 p.wait=.1;
 assert.equal(charge(w,0,w.at).ready,true,'early tap '+g);
 C.drive(w,0,[1,0],'skill');
 assert.equal(charge(w,0,w.at).ready,false,'duplicate tap '+g);
 assert.equal(charge(w,0,w.at+100).ready,false,'await release '+g)
}
// Display a real action for its complete duration, including late-round
// changes and recharge already elapsed before the phone joined the room.
for(const [g,start,span] of [[32,0,.4],[35,0,4],[36,0,5],[52,0,1.28],[54,0,1.23],[55,0,1.19],[56,0,.86],[57,0,1.03],[57,23,.86],[58,0,1.55],[58,25,1.1],[60,0,1.22]]){
 const {s,w,p}=game(g);
 w.t=start;w.at=w.born+start*1000;
 if(g===32){const cake=w.play.cakes[0];p.x=cake.x;p.z=cake.z}
 if(g===36)w.play.stage='go';
 C.drive(w,0,[0,0],'skill');
 assert.equal(p.wait,span,'skill span '+g);
 assert.equal(charge(w,0,w.at).level,0);
 const ms=Math.floor(span*10)*50,level=Math.round(ms/(10*span));
 assert.equal(charge(w,0,w.at+ms).level,level,'local recharge '+g);
 w.t+=ms*.001;w.at+=ms;p.wait-=ms*.001;
 const view=C.snapshot(s,0,true,w.at).world,before=JSON.stringify(view);
 assert.equal(charge(view,0,w.at).level,level,'mid-recharge snapshot '+g);
 assert.equal(JSON.stringify(view),before,'mutated room '+g)
}
{
 const {s,w,p}=game(32),cake=w.play.cakes[0];
 p.x=cake.x;p.z=cake.z;
 C.drive(w,0,[1,0]);
 C.tick(s,w.at+250);
 assert.equal(p.stamp,undefined);
 assert.equal(charge(w,0,w.at).level,50,'automatic bite')
}
{
 const {s,w,p}=game(35);
 C.drive(w,0,[1,0]);
 for(let ms=50;ms<=3050;ms+=50)C.tick(s,w.born+ms);
 assert.equal(p.stamp,undefined);
 assert.equal(charge(w,0,w.at).level,50,'automatic stomp')
}
{
 const {w,p}=game(4);
 w.sides=[0,1,1,1];
 C.drive(w,0,[0,0],'skill');
 assert.equal(p.wait,1.75);
 assert.equal(charge(w,0,w.at+700).level,40,'manager burst');
 Object.assign(w.b[2],{bag:1,x:w.b[1].x,z:w.b[1].z,guard:0});
 C.drive(w,1,[0,0],'skill');
 assert.equal(charge(w,1,w.at).level,22,'escort rebate')
}
{
 const {w,p}=game(55);
 p.rescue=true;
 assert.equal(charge(w,0,w.at).ready,false);
 p.rescue=false;p.coast=true;
 assert.equal(charge(w,0,w.at).ready,false)
}
// Exercise both browser paths, particularly the claw HUD which bypasses
// livePrompt. Use the real label, CSS variable and class transitions.
const source=readFileSync(new URL('./public/party.js',import.meta.url),'utf8');
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
const classes=new Set();
const button={classList:{toggle:(key,on)=>on?classes.add(key):classes.delete(key)},
 style:{setProperty:(k,v)=>{button[k]=v}}};
const {livePrompt,drawClaw}=Function('C','button',`
 const $=id=>id==='ability'?button:id==='board'?{children:[]}:null;
 const handset={big:true},hint={classList:{toggle(){}}},clawHint=()=>'',job=()=>'',analogSpotlight=g=>C.directional(g),chime=()=>{};
 ${section('function buttonText(','function clawHint(')}
 ${section('function drawClaw(','function bumpGuide(')}
 ${section('let lastTeamBell=','let last=0,lastHit=')}
 return {livePrompt,drawClaw}
`)(C,button);
for(const g of [52,54,55,56,57,58,60]){
 const {s,w,p}=game(g);
 const strict=[52,56,57,58].includes(g);
 p.wait=.15;p.stamp=w.at-850;
 for(const ms of [0,49,50,100,149,150]){
  livePrompt(w,s,w.at+ms);
  assert.equal(classes.has('waiting'),ms<(strict?150:50),'timing '+g+' at '+ms+'ms')
 }
}
{
 const {s,w}=game(8);
 s.me=1;
 C.drive(w,1,[1,0],'skill');
 drawClaw(w,s,w.at+100);
 assert.equal(button.textContent,'Dash');
 assert.equal(button['--meter'],'5%');
 assert.ok(classes.has('waiting')&&!classes.has('noMeter'));
 drawClaw(w,s,w.at+1000);assert.equal(button['--meter'],'50%');
 drawClaw(w,s,w.at+1900);assert.ok(!classes.has('waiting'));
 w.claw.phase='drop';s.me=w.lead;
 drawClaw(w,s,w.at);
 assert.equal(button.textContent,'Steer!');
 assert.ok(classes.has('waiting')&&classes.has('noMeter'))
}
{
 const {s,w}=game(4);
 s.me=1;w.alarmUntil=w.t+1;
 livePrompt(w,s,w.at);
 assert.equal(button.textContent,'Team Ding!');
 assert.ok(classes.has('wideLabel'));
 w.alarmUntil=0;
 livePrompt(w,s,w.at);
 assert.equal(button.textContent,'Ding!');
 assert.ok(!classes.has('wideLabel'))
}
{
 const {s,w,p}=game(5);
 w.sides=[0,0,1,1];p.team=0;
 Object.assign(w.b[1],{team:0,table:p.table,x:0,z:p.z,started:true,shoveAt:w.t});
 p.x=0;
 livePrompt(w,s,w.at);
 assert.equal(button.textContent,'Sprint x2!');
 assert.ok(classes.has('wideLabel'))
}
console.log('Directional button timing passed for 26 games, including queues, variable recharge, paired phones and the Clawfather HUD.');
