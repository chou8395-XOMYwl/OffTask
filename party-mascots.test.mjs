import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-mascots.js';

// Replay the drawing commands without needing a GPU or DOM in worker CI.
let paths=0;
class RecordedPath {
 constructor(d=''){
  paths++;
  assert.doesNotMatch(d,/NaN|undefined|Infinity/);
  this.d=d
 }
 addPath(p){this.d+=p.d}
}
globalThis.Path2D=RecordedPath;
function render(index,r=9,local=false,time=1,player=null,reduced=false){
 const log=[],stack=[];
 const c={
  globalAlpha:.7,
  save(){stack.push({...this})},
  restore(){assert(stack.length);Object.assign(this,stack.pop())},
  scale(x,y){log.push(['scale',x,y])},
  translate(x,y){assert(Number.isFinite(x+y));log.push(['move',x,y])},
  fill(p){log.push(['fill',p.d,this.fillStyle,this.globalAlpha])},
  stroke(p){log.push(['stroke',p.d,this.strokeStyle,this.lineWidth])}
 };
 PartyMascots.draw(c,index,r,'#ff1144',local,time,player,reduced);
 assert.equal(c.globalAlpha,.7);
 assert.equal(stack.length,0);
 return log
}
const looks=new Set();
assert.equal(PartyCore.icons.length,20);
for(const k of PartyCore.icons.keys()){
 const small=render(k),before=paths;
 looks.add(small[1][1]);
 assert(small.some(([mode,,color])=>mode==='fill'&&color==='#ff1144'));
 assert.equal(small[1][2],'#fff');
 assert(render(k,9,true)[1][3]>small[1][3]);
 assert.deepEqual(render(k,21,false,.1,{vx:3},true),render(k,21,false,2,null,true));
 assert.notDeepEqual(render(k,20),render(k,20,false,1,{vz:3}));
 assert.notDeepEqual(small,render(k,9,false,18.05-.673*k));
 assert.equal(paths,before,'A frame should reuse existing paths');
}
assert.equal(looks.size,20);
assert.deepEqual(render(-1),render(0));
assert.deepEqual(render(8,0),[]);
console.log('Verified 20 distinct mascot silhouettes, player trim, reduced motion, stride, blink and path reuse.');
