const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,{textContent:'',style:{},classList:{toggle(){}},hidden:false,addEventListener(){},getContext(){return{};}});return nodes.get(id);}
let script=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
script=script.replace('hud();requestAnimationFrame(frame);','globalThis.testGame={start,launch,advance,end,state:()=>({rest:{...B},banks:flights.reduce((n,f)=>n+(f.boardHits||0),0),rebounds:flights.reduce((n,f)=>n+(f.rimHits||0),0),flights:flights.length,shots,score,makes,time,playing})};');
const ctx={document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:()=>0,setItem(){}},performance:{now:()=>0},requestAnimationFrame(){},ArcadeCourts:require('./public/courts.js'),ArcadePhysics:require('./public/physics.js'),window:{}};
vm.createContext(ctx);vm.runInContext(script,ctx);const game=ctx.testGame;game.start();
function flick(x,up,ms,dx=0){return [{x,y:480,t:0},{x:x+dx/2,y:480-up/2,t:ms/2},{x:x+dx,y:480-up,t:ms}];}
const deep=flick(210,180,100);
for(let i=0;i<3;i++)game.launch(deep);
assert.equal(game.state().flights,3);assert.equal(game.state().shots,3);
for(let i=0;i<140;i++)game.advance(.01);
assert.equal(game.state().makes,3);assert.equal(game.state().score,36);assert.equal(game.state().flights,0);
game.launch(deep);game.start();assert.equal(game.state().flights,0);assert.equal(game.state().shots,0);
game.launch(deep);game.end();assert.equal(game.state().flights,0);game.launch(deep);assert.equal(game.state().flights,0);
for(const [targetX,depth,pts,up] of [[-2.65,7,2,85],[3.25,9.4,3,140],[0,11,9,180]]){
 for(const startX of [50,210,370])for(const ms of [80,100,140]){
  game.start();const origin=(startX-210)/80,dx=(targetX-origin*(1+depth/5))/((1+depth/5)/80+depth*.62/up);
  game.launch(flick(startX,up,ms,dx));for(let i=0;i<140;i++)game.advance(.01);
  assert.equal(game.state().score,pts,`${pts}pts from x=${startX}, ${ms}ms`);
 }
}
console.log('Passed: all 3 hoops from left/center/right at 3 flick speeds; concurrent shots, scoring, restart and game-over.');

game.start();const edgeDx=.5/((1+11/5)/80+11*.62/180);game.launch(flick(210,180,100,edgeDx));let rebounds=0;for(let i=0;i<400;i++){game.advance(.01);rebounds=Math.max(rebounds,game.state().rebounds);}assert(rebounds>0,'Rim grazing shot must rebound before resolving');assert.equal(game.state().flights,0);console.log('Passed: rim-grazing shot rebounds in the live game loop and eventually resolves.');

// Side shots must never be pulled into the center 9-point hoop.
for(const x of [60,100,320,360]){game.start();game.launch(flick(x,180,100));for(let i=0;i<400;i++)game.advance(.01);assert.notEqual(game.state().score,9,'Straight side shot scored center basket');}
// Straight flicks under the visible side hoops are now sufficient to score them.
for(const [worldX,depth,up,points] of [[-2.65,7,85,2],[3.25,9.4,140,3]]){game.start();const screenX=210+worldX*400/(depth+5);game.launch(flick(screenX,up,100));for(let i=0;i<200;i++)game.advance(.01);assert.equal(game.state().score,points);}
console.log('Passed: side shots miss center; straight flicks beneath each side hoop score correctly.');

for(const [x,up] of [[100,100],[140,100],[105,120],[290,120],[315,120]]){game.start();game.launch(flick(x,up,100));let banks=0;for(let i=0;i<400;i++){game.advance(.01);banks=Math.max(banks,game.state().banks);}assert(banks>0,'Shot must contact the backboard');assert.equal(game.state().score,x<210?2:3,'Bank shot should score in its own side hoop');}

console.log('Passed: five stronger side flicks bank off the boards and score 2 or 3 points.');

game.start();
for(const [x,up,dx] of [[120,60,20],[300,110,-25],[180,180,15]]){
 const gesture=flick(x,up,100,dx);game.launch(gesture);
 const expected={...ctx.ArcadePhysics.heldPosition(gesture[gesture.length-1]),z:.62};
 for(const axis of ['x','y','z'])assert.equal(game.state().rest[axis],expected[axis]);
 game.advance(.02);
 for(const axis of ['x','y','z'])assert.equal(game.state().rest[axis],expected[axis]);
}
assert.equal(game.state().flights,3,'Moving the resting ball must preserve rapid-fire shots');
console.log('Passed: next ball keeps each flick endpoint horizontally and resets to the bottom while earlier shots fly.');
