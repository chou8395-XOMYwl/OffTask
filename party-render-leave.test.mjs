// Keep the actual Three.js models, name labels and 2D fallback in sync
// when the roster changes without renumbering the other players.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';

const C=globalThis.PartyCore,noop=()=>{};
const names=[],labels=[];
const gradient=()=>({addColorStop:noop});
const ctx=new Proxy({fillText:value=>names.push(value),createLinearGradient:gradient,createRadialGradient:gradient},
 {get:(o,k)=>o[k]??noop});
class Renderer{setSize(){}setPixelRatio(){}render(){}}
const sandbox={
 THREE:{...createRequire(import.meta.url)('./public/party-three.js'),WebGLRenderer:Renderer},
 PartyCore:C,matchMedia:()=>({matches:false}),devicePixelRatio:1,
 document:{createElement:()=>({style:{},classList:{toggle:noop},getContext:()=>ctx}),
  querySelector:()=>({append:el=>labels.push(el)})}
};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('return {match,race,','return {pool,match,race,'),sandbox);
const canvas={clientWidth:1280,clientHeight:720,insertBefore:noop};
const stage=sandbox.PartyArt.create(canvas),flat=sandbox.PartyFallback(canvas);
const people=Array.from({length:4},(_,i)=>({char:i,name:'Seat'+i,bot:i===3}));
// A cart can pick up an item before the very first frame. Its fallback
// label appends the current load to the player's name.
const named=i=>names.some(text=>text===people[i].name||String(text).startsWith(people[i].name+' · '));
function draw(game,world,b){
 const data={game,people,world,me:-1,now:2000,labels:true,arenaState:b?{b,f:[],edge:4.9}:null};
 stage.frame(2,data);
 names.length=0;flat.frame(2,data);
}
for(const game of [0,3,4,5,6,7,8,9,10,13,30]){
 const s={people};
 C.teams.prepare(s,game);C.world(s,game,1000);
 const w=s.world;
 C.tick(s,1100);
 const i=w.lead===1?2:1;
 draw(game,w,w.b);
 assert.ok(stage.pool[i].base.visible&&!labels[i].hidden);
 assert.ok(named(i));
 people[i].left=true;w.b[i].left=true;
 draw(game,w,w.b);
 assert.ok(!stage.pool[i].base.visible&&labels[i].hidden);
 assert.ok(!named(i)&&!names.includes(C.icons[i]));
 assert.ok(stage.pool[3].base.visible&&!labels[3].hidden&&named(3));
 delete people[i].left;
}
// Departed bubbles become CPU opponents until the next game.
const s={people};C.setup(s,1,1000);s.people[1].left=true;
draw(1,null,s.start);
assert.equal(labels[1].textContent,'CPU #2');
assert.ok(names.includes('CPU #2')&&!names.includes(people[1].name));
draw(1,null,null);
assert.ok(!stage.pool[1].base.visible&&labels[1].hidden&&!names.includes(people[1].name));
console.log('Verified departed seats, active CPU seats and Bubble Bump substitutions in both renderers.');

// Switch from the same room's TV to a player's phone, rotate it and swap
// scenes. A cropped fighter, a hidden label or a stale orthographic camera
// must never carry into the next game. No substitute projection in this test.
runInNewContext(readFileSync('public/party-director.js','utf8'),sandbox);
for(const count of [4,12]){
 const crew=Array.from({length:count},(_,char)=>({char,name:'Seat'+char,bot:true}));
 for(const [game,ms] of [[49,0],[49,5500],[47,1650],[46,900],[47,0]]){
  const room={people:crew,game,input:{}},w=C.world(room,game,10000);
  C.tick(room,w.born+ms);
  const venue=C.festival.games[game];
  for(const [width,height,me] of [[1280,720,-1],[320,568,0],[844,390,1],[390,844,2],[1920,1080,-1]]){
   Object.assign(canvas,{clientWidth:width,clientHeight:height});
   const opts={game,people:crew,me,world:w,phase:'action',now:w.at,labels:true,arenaState:{b:w.b,f:[],edge:5}};
   stage.frame(w.t,opts);
   flat.frame(w.t,opts);
   let shown=0;
   w.b.forEach((body,i)=>{
    const pose=venue.scenePose(w,body,i,me);
    assert.equal(stage.pool[i].base.visible,!pose.hidden);
    if(pose.hidden)return;
    shown++;
    if(game===46||pose.grouped||me>=0&&me!==i)assert.ok(labels[i].hidden);
    else if(!body.tripped)assert.ok(!labels[i].hidden);
    const {x,y,z}=pose;
    const [sx,sy]=stage.project(x,z,y),[fx,fy]=flat.project(x,z,y);
    assert.ok(Math.hypot(sx-fx,sy-fy)<.1,'Divergent TV and fallback coordinates for '+game);
    assert.ok(sx>0&&sx<width&&sy>0&&sy<height*(me>=0?.74:.93),JSON.stringify({game,width,height,me,sx,sy}));
   });
   assert.equal(shown,game===46&&me>=0?2:count);
  }
 }
}
console.log('Verified stage projections, TV labels, private bouts and orientation changes in both renderers.');

// When several people share a cutout, their number and the safe/miss
// symbol travel as one TV label. A phone keeps the precise foot marker.
{
 const crew=Array.from({length:12},(_,char)=>({char,name:'Tester'+char}));
 const room={people:crew,input:{}};
 C.lobby(room,10000);C.intro(room,40,10000);C.update(room,room.until);
 const w=room.world,def=C.festival.games[40];
 w.b.forEach((b,i)=>Object.assign(b,i%2?{x:-4,z:-3}:w.play.holes[0]));
 for(const me of [-1,0,-1]){
  const opts={game:40,people:crew,me,world:w,phase:'action',now:w.at,labels:true,arenaState:{b:w.b,f:[],edge:5}};
  stage.frame(w.t,opts);
  const ids=stage.labels.filter(x=>x.cookieSeat!=null).map(x=>x.cookieSeat);
  assert.equal(new Set(ids).size,me<0?12:0);
  if(me<0)w.b.forEach((b,i)=>assert.equal(labels[i].textContent,'P'+(i+1)+(def.safe(w,b)?' ✓':' ×')));
  let circles=0;
  const record=new Proxy({arc:()=>circles++},{get:(o,k)=>o[k]??noop});
  def.hud(w,me,{ctx:record,labels:stage.labels,project:stage.project});
  assert.equal(circles,me<0?0:1)
 }
}
