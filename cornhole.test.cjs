const assert=require('node:assert/strict'),C=require('./public/cornhole.js');
const swipe=up=>[{x:210,y:530,t:0},{x:210,y:530-up,t:120}];
function settle(r){for(let i=0;i<4000&&r.flights.length;i++)r.step(.008);assert.equal(r.flights.length,0);}
for(const [up,score] of [[50,0],[90,1],[110,3],[129,3],[160,0]]){const r=new C.Round();assert(r.throw(swipe(up)));settle(r);assert.equal(r.score,score);if(score===1){const p={...r.resting[0].p};r.step(2);assert.deepEqual(r.resting[0].p,p,'Static fabric friction holds the bag');}if(up===110)assert(r.events.some(e=>e.text?.includes('SLIDING')));}
const r=new C.Round();for(let i=0;i<8;i++){r.throw(swipe(50));settle(r);}for(let i=0;i<3;i++){r.throw(swipe(129));settle(r);}assert.equal(r.shots,11);assert.equal(r.budget,12);assert(!r.finished);r.throw(swipe(50));settle(r);assert(r.finished);assert.equal(r.score,9);assert(!r.throw(swipe(129)));
const perfect=new C.Round();while(!perfect.finished){assert(perfect.throw(swipe(129)));settle(perfect);}assert.equal(perfect.shots,16);assert.equal(perfect.holes,16);assert.equal(perfect.budget,16);assert.equal(perfect.events.filter(e=>e.type==='rack').length,5);
function bag(x,y,vy,state='slide'){return {id:1,p:{x,y,z:C.height(y)+.1},v:{x:0,y:vy,z:0},state,age:1,spin:0,angle:0,trail:[]};}
const push=new C.Round();push.bags=[bag(0,10.18,0,'rest'),bag(0,9.72,3)];push.recount();assert.equal(push.score,1);settle(push);assert(push.holes>=1,'A sliding bag can push a resting bag into the hole');assert.equal(push.score,push.holes*3+push.resting.length);
const edge=new C.Round();edge.bags=[bag(1.4,9,0,'rest'),bag(.96,9,0)];edge.bags[1].v.x=3;edge.recount();settle(edge);assert(edge.bags.some(b=>b.state==='out'),'Collision can push a bag off the side');assert.equal(edge.score,edge.resting.length);
console.log('Passed: fabric impact, board slide/rest, direct and sliding holes, edge knock-off and hole knock-in, 11 bags, last-shot bonus, repeated bonuses, final scoring.');
